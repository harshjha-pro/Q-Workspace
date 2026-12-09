import type { FastifyInstance } from 'fastify';
import { q, uuid, UUID_RE, getRow, insertRow, fromDb, getSettings, setSetting, SETTING_DEFAULTS, now, type Settings } from './db';
import { createRecord, updateRecord, MutationError } from './sync';
import { logActivity } from './activity';
import { reindex } from './search';
import { fillVariables, inputKey } from '../shared/variables';
import { fullInputId } from '../shared/codes';
import { promptWorkbook, TEMPLATE_HELP } from './import';
import { ENTITIES, ENTITY_NAMES, type Prompt, type Project, type Template, type FileRec, type FileVersion, type VariableMeta } from '../shared/schema';
import { storageInfo, startMigration } from './storage';
import { config, s3Configured } from './config';

const pick = (o: any, keys: string[]) => Object.fromEntries(keys.filter((k) => k in o).map((k) => [k, o[k]]));

/** What a project copy carries over — one switch per project section (tab). */
export interface CopyParts {
  /** Overview: description, icon / picture, colour, status, tags, saved input values. */
  overview: boolean;
  /** Subprojects (top-level projects only); each is copied with the same choices. */
  subprojects: boolean;
  /** Prompts, with a fresh version history. */
  prompts: boolean;
  /** Collections (workflows). Their steps point at prompts, so this needs prompts too. */
  collections: boolean;
  /** Files per category, with all versions (storage is shared with the original). */
  reference: boolean;
  additional: boolean;
  output: boolean;
  tasks: boolean;
  notes: boolean;
}
const PART_KEYS: (keyof CopyParts)[] = ['overview', 'subprojects', 'prompts', 'collections', 'reference', 'additional', 'output', 'tasks', 'notes'];

/** Reads the request body; anything not switched off is copied. Accepts the older details / files / includeFiles flags. */
export function copyPartsFrom(body: Record<string, unknown>): CopyParts {
  const on = (k: string, fallback?: unknown) => (body[k] ?? fallback) !== false;
  const files = body.files ?? body.includeFiles;
  return {
    overview: on('overview', body.details), subprojects: on('subprojects'), prompts: on('prompts'), collections: on('collections'),
    reference: on('reference', files), additional: on('additional', files), output: on('output', files),
    tasks: on('tasks', body.details), notes: on('notes', body.details),
  };
}

async function duplicateProject(srcId: string, parentId: string | null, name: string, parts: CopyParts): Promise<string> {
  const src = (await getRow<Project>('projects', srcId))!;
  const newId = uuid();
  const base = parts.overview ? pick(src, ENTITIES.projects.writable) : {};
  await createRecord('projects', newId, { ...base, sort: src.sort, parent_id: parentId, name, favourite: false, pinned: false, archived: false, last_accessed_at: null }, { silent: true });
  const promptMap = new Map<string, string>();
  if (parts.prompts) for (const p of (await q.all(`SELECT * FROM prompts WHERE project_id=? AND deleted=0 ORDER BY sort`, srcId)).map((r: any) => fromDb<Prompt>('prompts', r)!)) {
    const id = uuid(); promptMap.set(p.id, id);
    await createRecord('prompts', id, { ...pick(p, ENTITIES.prompts.writable), project_id: newId, done: false }, { silent: true, note: `Duplicated from “${src.name}”` });
  }
  if (parts.prompts && parts.collections) for (const c of await q.all<any>(`SELECT * FROM collections WHERE project_id=? AND deleted=0`, srcId)) {
    const cid = uuid();
    await createRecord('collections', cid, { project_id: newId, name: c.name, description: c.description, sort: c.sort }, { silent: true });
    for (const s of await q.all<any>(`SELECT * FROM collection_steps WHERE collection_id=? AND deleted=0 ORDER BY sort`, c.id)) {
      const pid = promptMap.get(s.prompt_id);
      if (pid) await createRecord('collection_steps', uuid(), { collection_id: cid, prompt_id: pid, sort: s.sort, instructions: s.instructions }, { silent: true });
    }
  }
  if (parts.tasks) for (const t of await q.all<any>(`SELECT * FROM tasks WHERE project_id=? AND deleted=0`, srcId)) {
    await createRecord('tasks', uuid(), { project_id: newId, title: t.title, description: t.description, priority: t.priority, due_date: t.due_date, sort: t.sort, done: false }, { silent: true });
  }
  if (parts.notes) for (const n of await q.all<any>(`SELECT * FROM notes WHERE project_id=? AND deleted=0`, srcId)) {
    await createRecord('notes', uuid(), { project_id: newId, title: n.title, body: n.body, pinned: !!Number(n.pinned), sort: n.sort }, { silent: true });
  }
  const cats = (['reference', 'additional', 'output'] as const).filter((c) => parts[c]);
  if (cats.length) {
    // File records are copied; content blobs are shared (reference-counted), so no extra storage is used.
    for (const f of (await q.all(`SELECT * FROM files WHERE project_id=? AND deleted=0 AND category IN (${cats.map(() => '?').join(',')})`, srcId, ...cats)).map((r: any) => fromDb<FileRec>('files', r)!)) {
      const fid = uuid();
      const versions = (await q.all(`SELECT * FROM file_versions WHERE file_id=? AND deleted=0 ORDER BY major, minor`, f.id)).map((r: any) => fromDb<FileVersion>('file_versions', r)!);
      await insertRow('files', { ...f, id: fid, project_id: newId, prompt_ids: f.prompt_ids.map((x) => promptMap.get(x)).filter(Boolean), latest_version_id: null });
      let latest: string | null = null;
      for (const v of versions) {
        const vid = uuid();
        await insertRow('file_versions', { ...v, id: vid, file_id: fid });
        const key = (await q.get<any>(`SELECT storage_key FROM version_blobs WHERE version_id=?`, v.id))?.storage_key;
        if (key) await q.run(`INSERT INTO version_blobs (version_id, storage_key) VALUES (?,?)`, vid, key);
        const dt = await q.get<any>(`SELECT text, preview FROM doc_text WHERE version_id=?`, v.id);
        if (dt) await q.run(`INSERT INTO doc_text (version_id, file_id, text, preview) VALUES (?,?,?,?)`, vid, fid, dt.text, dt.preview);
        if (v.id === f.latest_version_id) latest = vid;
      }
      await q.run(`UPDATE files SET latest_version_id=? WHERE id=?`, latest, fid);
      await reindex('files', fid);
    }
  }
  if (!parentId && parts.subprojects) for (const sub of await q.all<any>(`SELECT id, name FROM projects WHERE parent_id=? AND deleted=0 ORDER BY sort`, srcId)) await duplicateProject(sub.id, newId, sub.name, parts);
  return newId;
}

const SETTINGS_VALIDATORS: { [K in keyof Settings]?: (v: unknown) => Settings[K] } = {
  session_idle_minutes: (v) => { const n = Number(v); if (!Number.isInteger(n) || n < 5 || n > 1440) throw new MutationError('Idle timeout must be 5–1440 minutes'); return n; },
  session_max_days: (v) => { const n = Number(v); if (!Number.isInteger(n) || n < 1 || n > 90) throw new MutationError('Session lifetime must be 1–90 days'); return n; },
  upload_max_mb: (v) => { const n = Number(v); if (!Number.isInteger(n) || n < 1 || n > 1024) throw new MutationError('Upload limit must be 1–1024 MB'); return n; },
  sync_interval_seconds: (v) => { const n = Number(v); if (!Number.isInteger(n) || n < 10 || n > 3600) throw new MutationError('Sync interval must be 10–3600 seconds'); return n; },
  backup_schedule: (v) => { if (!['off', 'daily', 'weekly'].includes(v as string)) throw new MutationError('Invalid schedule'); return v as Settings['backup_schedule']; },
  backup_keep: (v) => { const n = Number(v); if (!Number.isInteger(n) || n < 1 || n > 100) throw new MutationError('Keep 1–100 backups'); return n; },
  ocr_enabled: (v) => !!v,
  stay_signed_in: (v) => !!v,
  encrypt_files: (v) => !!v,
  trash_retention_days: (v) => { const n = Number(v); if (!Number.isInteger(n) || n < 1 || n > 365) throw new MutationError('Trash retention must be 1–365 days'); return n; },
  app_prefs: (v) => { if (typeof v !== 'object' || !v || Array.isArray(v)) throw new MutationError('Invalid preferences'); return { ...SETTING_DEFAULTS.app_prefs, ...(v as object) }; },
};

export async function projectRoutes(app: FastifyInstance) {
  app.post('/api/projects/:id/duplicate', async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = (req.body || {}) as Record<string, unknown> & { name?: string };
    const src = await getRow<Project>('projects', id);
    if (!src || src.deleted) return reply.code(404).send({ error: 'Project not found' });
    const name = (body.name || `${src.name} (copy)`).trim().slice(0, 200);
    const parts = copyPartsFrom(body);
    const newId = await q.tx(() => duplicateProject(id, src.parent_id, name, parts));
    const what = PART_KEYS.filter((k) => parts[k] && (k !== 'subprojects' || !src.parent_id) && (k !== 'collections' || parts.prompts)).join(', ') || 'name only';
    await logActivity(newId, 'projects', newId, 'created', `${src.parent_id ? 'Subproject' : 'Project'} copied from “${src.name}” (${what})`);
    return { id: newId };
  });

  app.post('/api/templates/:id/insert', async (req, reply) => {
    const { id } = req.params as { id: string };
    const b = req.body as { project_id: string; values?: Record<string, string>; fill?: boolean; title?: string; type?: 'mandatory' | 'optional'; prompt_id?: string };
    const t = await getRow<Template>('templates', id);
    if (!t || t.deleted) return reply.code(404).send({ error: 'Template not found' });
    if (!b.project_id || !UUID_RE.test(b.project_id)) return reply.code(400).send({ error: 'Choose a project or subproject' });
    const values = b.values || {};
    const content = b.fill ? fillVariables(t.content, values) : t.content;
    const pid = b.prompt_id && UUID_RE.test(b.prompt_id) ? b.prompt_id : uuid();
    try {
      const row = await q.tx(async () => {
        const p = await createRecord('prompts', pid, {
          project_id: b.project_id, title: (b.title || t.title).slice(0, 300), content, description: t.description, purpose: t.purpose,
          type: b.type || t.type, tags: t.tags, instructions: b.fill ? fillVariables(t.instructions, values) : t.instructions, variables: t.variables, source_template_id: t.id,
        }, { note: `Created from template “${t.title}”` });
        // Remember filled values on the project so prompt packs reuse them.
        const proj = (await getRow<Project>('projects', b.project_id))!;
        const filled = Object.fromEntries(Object.entries(values).filter(([, v]) => v && v.trim()));
        if (Object.keys(filled).length) await updateRecord('projects', proj.id, { variable_values: { ...proj.variable_values, ...filled } });
        return p;
      });
      return { prompt: row };
    } catch (e) {
      if (e instanceof MutationError) return reply.code(400).send({ error: e.message });
      throw e;
    }
  });

  app.post('/api/prompts/:id/save-as-template', async (req, reply) => {
    const p = await getRow<Prompt>('prompts', (req.params as any).id);
    if (!p || p.deleted) return reply.code(404).send({ error: 'Prompt not found' });
    const tid = uuid();
    const t = await createRecord('templates', tid, { ...pick(p, ['title', 'content', 'description', 'purpose', 'type', 'tags', 'instructions', 'variables']) });
    await logActivity(p.project_id, 'templates', tid, 'created', `Saved “${p.title}” as a reusable template`);
    return { template: t };
  });

  app.post('/api/prompts/:id/restore', async (req, reply) => {
    const { id } = req.params as { id: string };
    const { version_no } = req.body as { version_no: number };
    const v = await q.get<any>(`SELECT * FROM prompt_versions WHERE prompt_id=? AND version_no=?`, id, version_no);
    if (!v) return reply.code(404).send({ error: 'Version not found' });
    const vr = fromDb<any>('prompt_versions', v)!;
    try {
      const r = await q.tx(() => updateRecord('prompts', id, pick(vr, ['title', 'content', 'description', 'purpose', 'type', 'tags', 'instructions']), undefined, `Restored from version ${version_no}`));
      return { prompt: r.row };
    } catch (e) {
      if (e instanceof MutationError) return reply.code(400).send({ error: e.message });
      throw e;
    }
  });

  // ---------- Settings ----------
  app.get('/api/settings', async () => getSettings());
  app.patch('/api/settings', async (req, reply) => {
    const body = (req.body || {}) as Record<string, unknown>;
    try {
      for (const [k, v] of Object.entries(body)) {
        const val = SETTINGS_VALIDATORS[k as keyof Settings];
        if (!val) continue; // storage_mode / blob_driver go through /api/storage/mode
        await setSetting(k as keyof Settings, val(v) as never);
      }
    } catch (e) {
      if (e instanceof MutationError) return reply.code(400).send({ error: e.message });
      throw e;
    }
    return getSettings();
  });

  app.get('/api/storage', async () => storageInfo());
  app.post('/api/storage/mode', async (req, reply) => {
    const { mode, confirm } = req.body as { mode: Settings['storage_mode']; confirm?: boolean };
    if (!['local', 'self_hosted', 'cloud'].includes(mode)) return reply.code(400).send({ error: 'Unknown storage mode' });
    if (config.serverless) return reply.code(400).send({ error: 'This deployment keeps all data in its database; the storage mode is fixed.' });
    const s = await getSettings();
    if (mode === 'cloud' && !s3Configured()) return reply.code(400).send({ error: 'Private cloud storage is not configured. Set the PPM_S3_* variables on the server first (see the installation guide).' });
    const targetDriver = mode === 'cloud' ? 's3' : 'disk';
    const pendingOnOther = Number((await q.get<{ n: number }>(`SELECT COUNT(*) AS n FROM blobs WHERE driver<>?`, targetDriver))?.n ?? 0);
    if (!confirm) return { needsConfirm: true, migrate: pendingOnOther > 0, files: pendingOnOther, from: s.blob_driver, to: targetDriver };
    await setSetting('storage_mode', mode);
    let jobId: string | null = null;
    if (pendingOnOther > 0) jobId = await startMigration(targetDriver);
    else await setSetting('blob_driver', targetDriver);
    await logActivity(null, 'settings', 'storage', 'updated', `Storage mode changed to ${mode.replace('_', '-')}`);
    return { ok: true, jobId };
  });
  app.post('/api/storage/retry', async () => ({ jobId: await startMigration((await getSettings()).storage_mode === 'cloud' ? 's3' : 'disk') }));

  // ---------- Export ----------
  app.get('/api/export', async (req, reply) => {
    const out: Record<string, unknown> = { app: 'prompt-manager', exported_at: now(), schema: 1 };
    for (const e of ENTITY_NAMES) out[e] = (await q.all(`SELECT * FROM ${ENTITIES[e].table} WHERE deleted=0`)).map((r) => fromDb(e, r));
    reply.header('Content-Type', 'application/json').header('Content-Disposition', `attachment; filename="prompt-manager-export-${now().slice(0, 10)}.json"`).header('Cache-Control', 'no-store');
    return reply.send(JSON.stringify(out, null, 2));
  });

  /** Export a project's prompts in the bulk-import format (round-trippable). */
  app.get('/api/projects/:id/export-prompts', async (req, reply) => {
    const { id } = req.params as { id: string };
    const format = (req.query as any).format === 'json' ? 'json' : 'xlsx';
    const project = await getRow<Project>('projects', id);
    if (!project) return reply.code(404).send({ error: 'Not found' });
    const prompts = (await q.all(`SELECT * FROM prompts WHERE project_id=? AND deleted=0 ORDER BY sort`, id)).map((r: any) => fromDb<Prompt>('prompts', r)!);
    const stepInfo = new Map<string, { c: string; s: number }>();
    for (const c of await q.all<any>(`SELECT id, name FROM collections WHERE project_id=? AND deleted=0`, id)) {
      (await q.all<any>(`SELECT prompt_id FROM collection_steps WHERE collection_id=? AND deleted=0 ORDER BY sort`, c.id)).forEach((s, i) => { if (!stepInfo.has(s.prompt_id)) stepInfo.set(s.prompt_id, { c: c.name, s: i + 1 }); });
    }
    const lists = new Map((await q.all<any>(`SELECT id, name, options, allow_custom FROM input_lists WHERE deleted=0`)).map((l) => [l.id, l]));
    const byName = new Map([...lists.values()].map((l) => [inputKey(l.name), l]));
    const listOf = (v: VariableMeta) => (v.list_id === 'none' ? undefined : (v.list_id && lists.get(v.list_id)) || byName.get(inputKey(v.name)));
    const optionsOf = (l: any): string[] => { try { return l ? JSON.parse(l.options || '[]') : []; } catch { return []; } };
    const rows = prompts.map((p) => ({
      id: p.code, title: p.title, content: p.content, type: p.type, description: p.description, tags: p.tags, collection: stepInfo.get(p.id)?.c ?? '', sequence: stepInfo.get(p.id)?.s ?? null,
      inputs: p.variables.map((v) => { const l = listOf(v); return { id: fullInputId(p.code, v.id) || null, title: v.name, required: v.required, description: v.description || '', in_text: !v.declared, options: optionsOf(l), allow_other_value: l ? !!Number(l.allow_custom) : null, input_library_id: l?.code ?? null }; }),
    }));
    const safe = project.name.replace(/[^\w-]+/g, '-').slice(0, 60);
    if (format === 'xlsx') {
      const yn = (b: boolean | null) => (b == null ? '' : b ? 'Yes' : 'No');
      const body = await promptWorkbook(
        rows.map((r) => [r.id ?? '', r.title, r.content, r.type === 'mandatory' ? 'Mandatory' : 'Optional', r.description, r.tags.join(','), r.collection, r.sequence ?? '']),
        rows.flatMap((r) => r.inputs.map((i) => [r.id ?? '', i.title, yn(i.required), i.description, i.options.join('\n'), i.options.length ? yn(i.allow_other_value) : ''])),
        [`Prompts of "${project.name}"${project.code ? ` (project ${project.code})` : ''}, exported ${now().slice(0, 10)}.`, 'Edit and import this file again (Bulk import) to update these prompts: rows keep their Prompt ID, and during import you choose to update or skip each one.', '', ...TEMPLATE_HELP],
      );
      reply.header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').header('Content-Disposition', `attachment; filename="${safe}-prompts.xlsx"`);
      return reply.send(body);
    }
    reply.header('Content-Type', 'application/json').header('Content-Disposition', `attachment; filename="${safe}-prompts.json"`);
    return reply.send(JSON.stringify({ prompts: rows }, null, 2));
  });

  app.get('/api/about', async () => ({ version: '1.1.0', node: process.version, basePath: config.basePath, serverless: config.serverless, database: config.databaseUrl ? 'mysql' : 'sqlite' }));
}
