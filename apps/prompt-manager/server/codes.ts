import { q, patchRow, fromDb } from './db';
import { forUpdate } from './sql';
import type { VariableMeta, EntityName } from '../shared/schema';
import { inputKey } from '../shared/variables';
import { projectCodeAt, projectCodeIndex, promptCode, templateCode, inputListCode, inputIdAt, inputIdNumber, codeNumber } from '../shared/codes';

// Human-readable, permanent identifiers:
//   project / subproject  AA, AB … ZZ, AAA …        (one sequence for all projects)
//   prompt                PR + project code + 01    (per project, e.g. PRAA01)
//   prompt input          I01, I02 …                (per prompt; full id PRAA01@I01)
//   library template      TP001                      (template inputs: TP001@I01)
//   Input Library entry   IN001
// Numbers are never reused: counters only move forward, also after deletes, and never fall
// below what the stored codes already use (e.g. after restoring a backup).

/** Reserve the next number of a counter. `floor` = highest number already in use. */
async function nextSeq(key: string, floor: number): Promise<number> {
  return q.tx(async () => {
    const r = await q.get<{ v: string }>(`SELECT v FROM meta WHERE k = ?${forUpdate()}`, key);
    const n = Math.max(Number(r?.v ?? 0) || 0, floor) + 1;
    if (r) await q.run(`UPDATE meta SET v = ? WHERE k = ?`, String(n), key);
    else await q.run(`INSERT INTO meta (k, v) VALUES (?, ?)`, key, String(n));
    return n;
  });
}

const maxOf = (nums: number[]) => nums.reduce((m, n) => (n > m ? n : m), 0);

export async function nextProjectCode(): Promise<string> {
  const used = await q.all<{ code: string }>(`SELECT code FROM projects WHERE code IS NOT NULL`);
  const n = await nextSeq('seq:project', maxOf(used.map((r) => projectCodeIndex(r.code) + 1)));
  return projectCodeAt(n - 1);
}

/** The project's code, giving it one first if it has none yet. */
export async function ensureProjectCode(projectId: string): Promise<string> {
  const p = await q.get<{ code: string | null }>(`SELECT code FROM projects WHERE id=?`, projectId);
  if (p?.code) return p.code;
  const code = await nextProjectCode();
  await patchRow('projects', projectId, { code }, false);
  return code;
}

export async function nextPromptCode(projectId: string): Promise<string> {
  const pc = await ensureProjectCode(projectId);
  const used = await q.all<{ code: string }>(`SELECT code FROM prompts WHERE code LIKE ?`, `PR${pc}%`);
  const n = await nextSeq(`seq:prompt:${projectId}`, maxOf(used.map((r) => codeNumber(r.code, `PR${pc}`))));
  return promptCode(pc, n);
}

export async function nextTemplateCode(): Promise<string> {
  const used = await q.all<{ code: string }>(`SELECT code FROM templates WHERE code IS NOT NULL`);
  return templateCode(await nextSeq('seq:template', maxOf(used.map((r) => codeNumber(r.code, 'TP')))));
}

export async function nextInputListCode(): Promise<string> {
  const used = await q.all<{ code: string }>(`SELECT code FROM input_lists WHERE code IS NOT NULL`);
  return inputListCode(await nextSeq('seq:input_list', maxOf(used.map((r) => codeNumber(r.code, 'IN')))));
}

/**
 * Give every input of a prompt / template a permanent id (I01, I02 …) and link it to the Input
 * Library entry with the same title when it has no link yet. Ids already present are kept;
 * duplicated or invalid ids are replaced.
 */
export async function assignInputIds(ownerId: string, vars: VariableMeta[]): Promise<VariableMeta[]> {
  const seen = new Set<string>();
  const out = vars.map((v) => {
    const id = v.id && /^I\d{2,4}$/.test(v.id) && !seen.has(v.id) ? v.id : undefined;
    if (id) seen.add(id);
    return { ...v, id };
  });
  const missing = out.filter((v) => !v.id);
  if (missing.length) {
    const floor = maxOf(out.map((v) => (v.id ? inputIdNumber(v.id) : 0)));
    for (const v of missing) v.id = inputIdAt(await nextSeq(`seq:input:${ownerId}`, floor));
  } else if (out.length) {
    // Keep the counter ahead of ids that arrived from elsewhere (copies, imports).
    const floor = maxOf(out.map((v) => inputIdNumber(v.id!)));
    const r = await q.get<{ v: string }>(`SELECT v FROM meta WHERE k = ?`, `seq:input:${ownerId}`);
    if (Number(r?.v ?? 0) < floor) await q.run(r ? `UPDATE meta SET v = ? WHERE k = ?` : `INSERT INTO meta (v, k) VALUES (?, ?)`, String(floor), `seq:input:${ownerId}`);
  }
  if (out.some((v) => !v.list_id)) {
    const lists = await q.all<{ id: string; name: string }>(`SELECT id, name FROM input_lists WHERE deleted=0`);
    const byKey = new Map(lists.map((l) => [inputKey(l.name), l.id]));
    for (const v of out) if (!v.list_id) { const l = byKey.get(inputKey(v.name)); if (l) v.list_id = l; }
  }
  return out;
}

/** Give ids to everything created before ids existed (runs with the schema upgrade; safe to repeat). */
export async function backfillCodes() {
  const touched: [EntityName, string][] = [];
  for (const p of await q.all<{ id: string }>(`SELECT id FROM projects WHERE code IS NULL ORDER BY created_at, id`)) {
    await patchRow('projects', p.id, { code: await nextProjectCode() }, false);
    touched.push(['projects', p.id]);
  }
  for (const p of await q.all<{ id: string; project_id: string }>(`SELECT id, project_id FROM prompts WHERE code IS NULL ORDER BY created_at, id`)) {
    await patchRow('prompts', p.id, { code: await nextPromptCode(p.project_id) }, false);
    touched.push(['prompts', p.id]);
  }
  for (const t of await q.all<{ id: string }>(`SELECT id FROM templates WHERE code IS NULL ORDER BY created_at, id`)) {
    await patchRow('templates', t.id, { code: await nextTemplateCode() }, false);
    touched.push(['templates', t.id]);
  }
  for (const l of await q.all<{ id: string }>(`SELECT id FROM input_lists WHERE code IS NULL ORDER BY created_at, id`)) {
    await patchRow('input_lists', l.id, { code: await nextInputListCode() }, false);
  }
  for (const entity of ['prompts', 'templates'] as const) {
    for (const raw of await q.all<any>(`SELECT * FROM ${entity}`)) {
      const row = fromDb<{ id: string; variables: VariableMeta[] }>(entity, raw)!;
      if (!row.variables.length || row.variables.every((v) => v.id)) continue;
      await patchRow(entity, row.id, { variables: await assignInputIds(row.id, row.variables) }, false);
    }
  }
  // Make the new ids searchable.
  const { reindex } = await import('./search');
  for (const [e, id] of touched) await reindex(e, id);
}
