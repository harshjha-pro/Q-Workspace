import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ListChecks, Plus, Upload, Pencil, Trash2, MoreVertical, FileSpreadsheet, FileUp, ClipboardPaste, AlertCircle, CheckCircle2, CloudOff, ChevronLeft, ShieldCheck, Sparkles } from 'lucide-react';
import { store, useStoreVersion } from '../lib/store';
import { inputLists, inputListFor, inputListOf, inputUsage, inputsWithoutList, promptByCode } from '../lib/data';
import { INPUT_CODE_RE, fullInputId } from '../../shared/codes';
import { CodeChip } from '../components/domain';
import { api, downloadUrl, uploadParts, getTransferChunk } from '../lib/api';
import { cx, matches, plural, useIsMobile, useOnline } from '../lib/util';
import { cleanOptions, inputKey, humanizeVariable } from '../../shared/variables';
import { INPUT_OPTIONS_MAX, type InputList, type VariableMeta, type Prompt, type Template } from '../../shared/schema';
import { Button, ButtonLink, Card, CardHead, EmptyState, Field, IconButton, PageHead, SearchBox, Segmented, Textarea, Badge } from '../components/ui';
import { ActionMenu, confirmDialog, toast } from '../components/overlay';
import { InputListModal } from '../components/inputLists';
import { AiInputsHelper } from '../components/AiTemplateHelper';
import { usePageMeta } from '../layout/AppShell';

const OPTIONS_SHOWN = 8;

export default function InputLibraryPage() {
  useStoreVersion();
  usePageMeta('Input Library');
  const [q, setQ] = useState('');
  const [modal, setModal] = useState<{ list?: InputList; name?: string } | null>(null);
  const all = inputLists();
  const lists = all.filter((l) => !q || matches(q, l.code ?? '', l.name, l.description, l.options));
  const missing = inputsWithoutList();
  const remove = async (l: InputList) => {
    const used = inputUsage(l);
    const ok = await confirmDialog({ title: `Delete “${l.name}”?`, danger: true, confirmLabel: 'Move to trash', message: `${used ? `${plural(used, 'prompt')} will show a normal text box for this input again. ` : ''}Prompts and values you already filled in are not changed. You can restore it from Settings → Trash.` });
    if (!ok) return;
    store.remove('input_lists', l.id);
    toast.success('Moved to trash');
  };
  return (
    <>
      <PageHead title="Input Library" sub="Drop-down choices for prompt inputs. Any prompt input with the same title — for example {Industry} — is filled by picking from the list."
        actions={<><ButtonLink to="/inputs/import" icon={<Upload />}>Bulk import</ButtonLink><Button variant="primary" icon={<Plus />} onClick={() => setModal({})}>New input</Button></>} />
      {all.length === 0 ? (
        <Card><EmptyState icon={<ListChecks />} title="No inputs with drop-downs yet"
          action={<div className="row gap-8 row-wrap" style={{ justifyContent: 'center' }}><Button variant="primary" icon={<Plus />} onClick={() => setModal({})}>New input</Button><ButtonLink to="/inputs/import" icon={<Sparkles />}>Bulk import or create with AI</ButtonLink></div>}>
          Add an input such as “Industry” with its options (SaaS, Retail, Healthcare…). Every prompt that asks for {'{Industry}'} then offers those options as a drop-down.
        </EmptyState></Card>
      ) : (
        <>
          <div className="row gap-8" style={{ marginBottom: 12 }}><SearchBox value={q} onChange={setQ} placeholder="Search inputs and options…" className="grow" /></div>
          {lists.length === 0 && <p className="muted">No inputs match “{q}”.</p>}
          <div className="grid grid-cards">
            {lists.map((l) => {
              const used = inputUsage(l);
              return (
                <div key={l.id} className="card card-pad col gap-12 clickable" role="button" tabIndex={0} onClick={() => setModal({ list: l })} onKeyDown={(e) => { if (e.key === 'Enter') setModal({ list: l }); }}>
                  <div className="row between gap-8">
                    <div className="row gap-8" style={{ minWidth: 0 }}><span className="icon-tile sm tone-green"><ListChecks /></span><span className="strong truncate">{l.name}</span><CodeChip code={l.code} /></div>
                    <span onClick={(e) => e.stopPropagation()}>
                      <ActionMenu title={l.name} items={[
                        { label: 'Edit', icon: <Pencil />, onClick: () => setModal({ list: l }) },
                        { label: 'Delete', icon: <Trash2 />, danger: true, onClick: () => void remove(l) },
                      ]} trigger={(t) => <IconButton size="sm" label={`Actions for ${l.name}`} icon={<MoreVertical />} {...t} />} />
                    </span>
                  </div>
                  {l.description && <div className="small muted clamp-2">{l.description}</div>}
                  <div className="row row-wrap gap-4">
                    {l.options.slice(0, OPTIONS_SHOWN).map((o) => <span key={o} className="opt-chip">{o}</span>)}
                    {l.options.length > OPTIONS_SHOWN && <span className="opt-chip more">+{l.options.length - OPTIONS_SHOWN} more</span>}
                  </div>
                  <div className="row between tiny muted"><span>{plural(l.options.length, 'option')}{l.allow_custom ? ' · other values allowed' : ' · list only'}</span><span>{used ? `Used by ${plural(used, 'prompt')}` : 'Not used by any prompt yet'}</span></div>
                </div>
              );
            })}
          </div>
        </>
      )}
      {missing.length > 0 && (
        <Card className="mt-16">
          <CardHead title="Inputs your prompts use without a drop-down" sub="Tap one to give it options, or let AI suggest options for all of them at once." />
          <div className="card-body row row-wrap gap-8">
            <ButtonLink size="sm" variant="primary" to="/inputs/import" icon={<Sparkles />}>Create with AI</ButtonLink>
            {missing.slice(0, 60).map((m) => <button key={m.name} type="button" className="chip" onClick={() => setModal({ name: m.name })}><Plus style={{ width: 14 }} />{m.name}<span className="tiny muted">· {m.prompts}</span></button>)}
            {missing.length > 60 && <span className="small muted">+{missing.length - 60} more</span>}
          </div>
        </Card>
      )}
      <InputListModal open={!!modal} onClose={() => setModal(null)} list={modal?.list} defaultName={modal?.name} />
    </>
  );
}

// ---------- Bulk import ----------
interface PreviewRow { row: number; name: string; description: string; allowCustom: boolean | null; options: string[]; links: string[]; required: boolean | null; status: 'ok' | 'error'; errors: string[]; warnings: string[] }
/** What a row does to one prompt: add the input, link an input it already has to the drop-down, or nothing. */
interface LinkStep { link: string; entity: 'prompts' | 'templates'; owner: Prompt | Template; varId?: string; varName: string; kind: 'add' | 'link' | 'same' }

function resolveLinks(r: PreviewRow): { steps: LinkStep[]; unknown: string[] } {
  const steps: LinkStep[] = []; const unknown: string[] = [];
  const willHaveList = r.options.length > 0 || !!inputListFor(r.name);
  for (const link of r.links) {
    const m = INPUT_CODE_RE.exec(link);
    const hit = promptByCode(m ? m[1] : link);
    if (!hit) { unknown.push(link); continue; }
    const vars = hit.row.variables;
    const v = m ? vars.find((x) => x.id === m[2]) : vars.find((x) => inputKey(x.name) === inputKey(r.name));
    if (m && !v) { unknown.push(link); continue; }
    if (steps.some((s) => s.owner.id === hit.row.id && (v ? s.varId === v.id : s.kind === 'add'))) continue;
    if (!v) steps.push({ link, entity: hit.entity, owner: hit.row, varName: r.name, kind: 'add' });
    else steps.push({ link, entity: hit.entity, owner: hit.row, varId: v.id, varName: v.name, kind: willHaveList && inputListOf(v)?.name !== (inputListFor(r.name)?.name ?? r.name) ? 'link' : 'same' });
  }
  return { steps, unknown };
}
interface Preview { filename: string; structureErrors: string[]; rows: PreviewRow[]; summary: { total: number; valid: number; errors: number } }
type Existing = 'merge' | 'replace' | 'skip';

export function InputImportPage() {
  useStoreVersion();
  usePageMeta('Bulk import inputs', '/inputs');
  const nav = useNavigate();
  const mobile = useIsMobile();
  const online = useOnline();
  const [mode, setMode] = useState<'file' | 'paste'>('file');
  const [file, setFile] = useState<File | null>(null);
  const [paste, setPaste] = useState('');
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [existing, setExisting] = useState<Existing>('merge');
  const inputRef = useRef<HTMLInputElement>(null);
  const missing = useMemo(() => inputsWithoutList().map((m) => ({
    name: m.name,
    prompts: [...store.all('prompts'), ...store.all('templates')].filter((p) => p.code && p.variables.some((v) => v.list_id !== 'none' && inputKey(v.name) === inputKey(m.name))).map((p) => p.code!).slice(0, 40),
  })), [store.version]);

  const pickFile = (f?: File | null) => {
    if (!f) return;
    if (!/\.xlsx$/i.test(f.name)) { toast.error('Upload the Excel template (.xlsx). Save the file as an Excel Workbook first.'); return; }
    setFile(f); setError(null); setPreview(null);
  };
  const runPreview = async () => {
    setBusy(true); setError(null);
    try {
      let p: Preview;
      if (mode === 'file') {
        if (!file) throw new Error('Choose the filled Excel file first.');
        if (getTransferChunk()) p = await api<Preview>('/api/inputs/import/preview', { body: { filename: file.name, ...(await uploadParts(file)) } });
        else { const form = new FormData(); form.append('file', file); p = await api<Preview>('/api/inputs/import/preview', { body: form }); }
      } else {
        if (!paste.trim()) throw new Error('Paste at least one input.');
        p = await api<Preview>('/api/inputs/import/preview', { body: { paste } });
      }
      setPreview(p);
      setTimeout(() => document.getElementById('input-preview')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };

  type Plan = { r: PreviewRow; action: 'error' | 'new' | 'skip' | 'merge' | 'replace' | 'none'; cur?: InputList; added: number; merged?: string[]; steps: LinkStep[]; unknown: string[] };
  const plan = useMemo<Plan[]>(() => (preview?.rows ?? []).map((r) => {
    if (r.status === 'error') return { r, action: 'error', added: 0, steps: [], unknown: [] };
    const { steps, unknown } = resolveLinks(r);
    const cur = inputListFor(r.name);
    if (!r.options.length) return { r, cur, action: 'none', added: 0, steps, unknown };
    if (!cur) return { r, action: 'new', added: r.options.length, steps, unknown };
    if (existing === 'skip') return { r, cur, action: 'skip', added: 0, steps, unknown };
    const merged = existing === 'merge' ? cleanOptions([...cur.options, ...r.options], INPUT_OPTIONS_MAX) : r.options;
    const added = merged.filter((o) => !cur.options.includes(o)).length;
    const unchanged = JSON.stringify(merged) === JSON.stringify(cur.options) && (r.allowCustom === null || r.allowCustom === cur.allow_custom) && !(r.description && r.description !== cur.description && (existing === 'replace' || !cur.description));
    if (unchanged) return { r, cur, action: 'none', added: 0, steps, unknown };
    return { r, cur, action: existing, added, merged, steps, unknown };
  }), [preview, existing, store.version]);
  const linkCount = plan.reduce((n, p) => n + p.steps.filter((s) => s.kind !== 'same').length, 0);
  const counts = { new: plan.filter((p) => p.action === 'new').length, update: plan.filter((p) => p.action === 'merge' || p.action === 'replace').length, skip: plan.filter((p) => p.action === 'skip').length, error: plan.filter((p) => p.action === 'error').length, existing: plan.filter((p) => p.cur && p.action !== 'none').length, links: linkCount, unknown: plan.reduce((n, p) => n + p.unknown.length, 0) };

  const commit = () => {
    let created = 0, updated = 0;
    const listIdOf = new Map<number, string>(); // preview row → Input Library entry
    for (const p of plan) {
      const { r } = p;
      if (p.action === 'new') {
        listIdOf.set(r.row, store.create('input_lists', { name: r.name, description: r.description, options: r.options, allow_custom: r.allowCustom ?? true }).id);
        created++;
      } else if (p.cur) {
        listIdOf.set(r.row, p.cur.id);
        if (p.action !== 'merge' && p.action !== 'replace') continue;
        const patch: Partial<InputList> = {};
        if (JSON.stringify(p.merged) !== JSON.stringify(p.cur.options)) patch.options = p.merged;
        if (r.description && (p.action === 'replace' || !p.cur.description) && r.description !== p.cur.description) patch.description = r.description;
        if (r.allowCustom !== null && r.allowCustom !== p.cur.allow_custom) patch.allow_custom = r.allowCustom;
        if (Object.keys(patch).length) { store.update('input_lists', p.cur.id, patch); updated++; }
      }
    }
    // Add / link the inputs on their prompts, one save per prompt.
    const byOwner = new Map<string, { entity: 'prompts' | 'templates'; vars: VariableMeta[] }>();
    let added = 0, linked = 0;
    for (const p of plan) for (const st of p.steps) {
      if (st.kind === 'same') continue;
      const o = byOwner.get(st.owner.id) ?? { entity: st.entity, vars: (store.get(st.entity, st.owner.id)?.variables ?? st.owner.variables).map((v) => ({ ...v })) };
      byOwner.set(st.owner.id, o);
      const list_id = listIdOf.get(p.r.row);
      if (st.kind === 'add') {
        if (o.vars.some((v) => inputKey(v.name) === inputKey(p.r.name))) continue;
        o.vars.push({ name: p.r.name, required: p.r.required ?? true, description: p.r.description, declared: true, ...(list_id ? { list_id } : {}) });
        added++;
      } else if (list_id) {
        const v = o.vars.find((x) => x.id === st.varId);
        if (v) { v.list_id = list_id; linked++; }
      }
    }
    for (const [id, o] of byOwner) store.update(o.entity, id, { variables: o.vars }, { note: 'Inputs added from bulk import' });
    const parts = [created && plural(created, 'new input'), updated && `${plural(updated, 'input')} updated`, added && `${plural(added, 'input')} added to prompts`, linked && `${plural(linked, 'prompt input')} linked`].filter(Boolean);
    toast.success(parts.length ? `Imported: ${parts.join(', ')}` : 'Nothing to change — everything was already in place');
    nav('/inputs');
  };

  return (
    <>
      <PageHead title="Bulk import inputs" sub="Add drop-down options for many inputs at once: from the Excel template, pasted text, or an AI that fills the template for you."
        crumbs={[{ label: 'Input Library', to: '/inputs' }, { label: 'Bulk import' }]} />
      {!online && <div className="alert warn"><CloudOff />You are offline. Bulk import reads the file on the server, so it needs a connection.</div>}
      <Card>
        <CardHead title="Add your inputs" />
        <div className="card-body col gap-16">
          <Field label="1. Get the Excel template">
            <div className="row row-wrap gap-8"><Button size="sm" variant="soft" icon={<FileSpreadsheet />} onClick={() => downloadUrl('/api/inputs/import/template')}>Download Excel template</Button></div>
            <span className="hint">Columns: Input Title, Link to Prompt IDs, Required, Description, Options, Allow Other Value. Put each option on its own line in the Options cell (or separate with semicolons). Link to Prompt IDs (e.g. PRAA01, PRAB03) adds the input to those prompts and links its drop-down; use an input ID such as PRAA01@I02 to link one specific input.</span>
          </Field>
          <AiInputsHelper missing={missing} onUploadFile={() => { setMode('file'); setTimeout(() => inputRef.current?.click(), 50); }} />
          <Field label="2. Add your inputs">
            <Segmented label="Import from" value={mode} onChange={(m) => { setMode(m); setPreview(null); }} options={[{ value: 'file', label: 'Upload Excel file', icon: <Upload style={{ width: 14 }} /> }, { value: 'paste', label: 'Paste a list', icon: <ClipboardPaste style={{ width: 14 }} /> }]} />
          </Field>
          {mode === 'file' ? (
            <div className={cx('dropzone', over && 'over')} onClick={() => inputRef.current?.click()} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click(); }}
              onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); pickFile(e.dataTransfer.files[0]); }}>
              <span className="icon-tile lg"><FileUp /></span>
              {file ? <><div className="strong">{file.name}</div><div className="small muted">{(file.size / 1024).toFixed(1)} KB · tap to choose a different file</div></> : <><div className="strong">Drag & drop your Excel file here</div><div className="small muted">or <span style={{ color: 'var(--primary)', fontWeight: 600 }}>choose file</span> · Excel (.xlsx)</div></>}
              <input ref={inputRef} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ''; }} />
            </div>
          ) : (
            <Field hint={<>One input per line as <code>Title: option; option; option</code>, or a title line followed by one option per line (blank line between inputs). Rows copied from the Excel template work too.</>}>
              <Textarea rows={mobile ? 10 : 12} className="code" value={paste} onChange={(e) => { setPaste(e.target.value); setPreview(null); }} placeholder={'Industry: SaaS; Retail; Healthcare; Manufacturing\n\nRegion\nNorth America\nEurope\nAsia Pacific'} />
            </Field>
          )}
          {error && <div className="alert err" role="alert"><AlertCircle />{error}</div>}
          <div className="row gap-8"><Button variant="primary" loading={busy} disabled={!online || (mode === 'file' ? !file : !paste.trim())} onClick={runPreview}>Preview</Button></div>
        </div>
      </Card>

      {preview && (
        <Card className="mt-16" id="input-preview">
          <CardHead title={`Preview · ${preview.filename}`} sub={`${plural(preview.summary.total, 'input')} found · nothing is saved until you import`} />
          <div className="card-body col gap-16">
            {preview.structureErrors.map((e, i) => <div key={i} className="alert err"><AlertCircle />{e}</div>)}
            {counts.existing > 0 && (
              <Field label={`${plural(counts.existing, 'input')} already in your Input Library`} hint={existing === 'merge' ? 'Keeps the current options and adds the new ones at the end.' : existing === 'replace' ? 'Uses only the options from this import.' : 'Leaves those inputs exactly as they are.'}>
                <Segmented label="When an input already exists" value={existing} onChange={setExisting} options={[{ value: 'merge', label: 'Add new options' }, { value: 'replace', label: 'Replace options' }, { value: 'skip', label: 'Skip' }]} />
              </Field>
            )}
            {plan.length > 0 && (
              <div className="col gap-8">
                {plan.map((p) => (
                  <div key={p.r.row} className="card" style={{ padding: 12, borderColor: p.action === 'error' ? 'var(--danger)' : undefined }}>
                    <div className="row between gap-8 row-wrap">
                      <div className="row gap-8" style={{ minWidth: 0 }}><span className="tiny muted">Row {p.r.row}</span><span className="strong truncate">{p.r.name || '(no title)'}</span></div>
                      {p.action === 'error' ? <Badge tone="danger">Error</Badge>
                        : p.action === 'new' ? <Badge tone="success">New · {plural(p.r.options.length, 'option')}</Badge>
                        : p.action === 'skip' ? <Badge>Exists · skipped</Badge>
                        : p.action === 'none' ? <Badge>{p.cur ? (p.r.options.length ? 'Exists · no change' : `Uses drop-down ${p.cur.code ?? ''}`) : 'No drop-down'}</Badge>
                        : <Badge tone="primary">{p.action === 'merge' ? `Exists · +${plural(p.added, 'new option')}` : `Exists · replace with ${plural(p.r.options.length, 'option')}`}</Badge>}
                    </div>
                    {p.r.options.length > 0 && <div className="row row-wrap gap-4 mt-4">{p.r.options.slice(0, 12).map((o) => <span key={o} className={cx('opt-chip', p.cur && !p.cur.options.includes(o) && 'new')}>{o}</span>)}{p.r.options.length > 12 && <span className="opt-chip more">+{p.r.options.length - 12} more</span>}</div>}
                    {p.r.description && <div className="small muted mt-4">{p.r.description}</div>}
                    {p.r.allowCustom === false && <div className="tiny muted mt-4">Only the listed options can be chosen.</div>}
                    {p.steps.length > 0 && <div className="col gap-4 mt-8">{p.steps.map((st) => (
                      <div key={st.owner.id + (st.varId ?? '+')} className="row gap-8 row-wrap small">
                        <CodeChip code={st.varId ? fullInputId(st.owner.code, st.varId) : st.owner.code} />
                        <span className="truncate" style={{ maxWidth: 260 }}>{st.owner.title}</span>
                        <span className={st.kind === 'same' ? 'muted' : 'strong'}>{st.kind === 'add' ? `→ adds input “${humanizeVariable(p.r.name)}”${(p.r.required ?? true) ? '' : ' (optional)'}` : st.kind === 'link' ? `→ links “${humanizeVariable(st.varName)}” to this drop-down` : '· already has it'}</span>
                      </div>))}</div>}
                    {p.unknown.length > 0 && <div className="small danger-text mt-4">Not found in the app: {p.unknown.join(', ')} — check the Prompt ID (shown next to each prompt).</div>}
                    {p.r.errors.map((e) => <div key={e} className="small danger-text mt-4">{e}</div>)}
                    {p.r.warnings.map((w) => <div key={w} className="small muted mt-4">⚠ {w}</div>)}
                  </div>
                ))}
              </div>
            )}
            <div className="alert ok"><ShieldCheck />{counts.links ? `${plural(counts.links, 'prompt input')} will be added or linked. Prompt text is not changed.` : 'Prompts are not changed. Inputs are matched to your prompts by title.'}</div>
            <div className="row between gap-8 row-wrap">
              <Button icon={<ChevronLeft />} onClick={() => setPreview(null)}>Back</Button>
              <Button variant="primary" icon={<CheckCircle2 />} disabled={!counts.new && !counts.update && !counts.links} onClick={commit}>
                Import {[counts.new && plural(counts.new, 'new input'), counts.update && `update ${counts.update}`, counts.links && `${plural(counts.links, 'prompt link')}`].filter(Boolean).join(', ') || 'nothing'}
              </Button>
            </div>
            {counts.error > 0 && <div className="small muted">{plural(counts.error, 'row')} with errors will be left out.</div>}
          </div>
        </Card>
      )}
    </>
  );
}
