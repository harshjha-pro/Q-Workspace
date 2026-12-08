import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ListChecks, Plus, Upload, Pencil, Trash2, MoreVertical, FileSpreadsheet, FileUp, ClipboardPaste, AlertCircle, CheckCircle2, CloudOff, ChevronLeft, ShieldCheck, Sparkles } from 'lucide-react';
import { store, useStoreVersion } from '../lib/store';
import { inputLists, inputListFor, inputUsage, inputsWithoutList } from '../lib/data';
import { api, downloadUrl, uploadParts, getTransferChunk } from '../lib/api';
import { cx, matches, plural, useIsMobile, useOnline } from '../lib/util';
import { cleanOptions } from '../../shared/variables';
import { INPUT_OPTIONS_MAX, type InputList } from '../../shared/schema';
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
  const lists = all.filter((l) => !q || matches(q, l.name, l.description, l.options));
  const missing = inputsWithoutList();
  const remove = async (l: InputList) => {
    const used = inputUsage(l.name);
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
              const used = inputUsage(l.name);
              return (
                <div key={l.id} className="card card-pad col gap-12 clickable" role="button" tabIndex={0} onClick={() => setModal({ list: l })} onKeyDown={(e) => { if (e.key === 'Enter') setModal({ list: l }); }}>
                  <div className="row between gap-8">
                    <div className="row gap-8" style={{ minWidth: 0 }}><span className="icon-tile sm tone-green"><ListChecks /></span><span className="strong truncate">{l.name}</span></div>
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
interface PreviewRow { row: number; name: string; description: string; allowCustom: boolean | null; options: string[]; status: 'ok' | 'error'; errors: string[]; warnings: string[] }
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
  const missing = useMemo(() => inputsWithoutList().map((m) => m.name), [store.version]);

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

  const plan = useMemo(() => (preview?.rows ?? []).map((r) => {
    if (r.status === 'error') return { r, action: 'error' as const, added: 0 };
    const cur = inputListFor(r.name);
    if (!cur) return { r, action: 'new' as const, added: r.options.length };
    if (existing === 'skip') return { r, cur, action: 'skip' as const, added: 0 };
    const merged = existing === 'merge' ? cleanOptions([...cur.options, ...r.options], INPUT_OPTIONS_MAX) : r.options;
    return { r, cur, action: existing, added: merged.filter((o) => !cur.options.includes(o)).length, merged };
  }), [preview, existing, store.version]);
  const counts = { new: plan.filter((p) => p.action === 'new').length, update: plan.filter((p) => p.action === 'merge' || p.action === 'replace').length, skip: plan.filter((p) => p.action === 'skip').length, error: plan.filter((p) => p.action === 'error').length, existing: plan.filter((p) => p.cur).length };

  const commit = () => {
    let created = 0, updated = 0;
    for (const p of plan) {
      const { r } = p;
      if (p.action === 'new') {
        store.create('input_lists', { name: r.name, description: r.description, options: r.options, allow_custom: r.allowCustom ?? true });
        created++;
      } else if ((p.action === 'merge' || p.action === 'replace') && p.cur) {
        const patch: Partial<InputList> = {};
        if (JSON.stringify(p.merged) !== JSON.stringify(p.cur.options)) patch.options = p.merged;
        if (r.description && (p.action === 'replace' || !p.cur.description) && r.description !== p.cur.description) patch.description = r.description;
        if (r.allowCustom !== null && r.allowCustom !== p.cur.allow_custom) patch.allow_custom = r.allowCustom;
        if (Object.keys(patch).length) { store.update('input_lists', p.cur.id, patch); updated++; }
      }
    }
    toast.success(created || updated ? `Imported: ${plural(created, 'new input')}${updated ? `, ${plural(updated, 'input')} updated` : ''}` : 'Nothing to change — everything was already in the Input Library');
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
            <span className="hint">Columns: Input Title, Description, Allow Other Value, Options. Put each option on its own line in the Options cell (or separate them with semicolons). Only Input Title and Options are required.</span>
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
                        : <Badge tone="primary">{p.action === 'merge' ? `Exists · +${plural(p.added, 'new option')}` : `Exists · replace with ${plural(p.r.options.length, 'option')}`}</Badge>}
                    </div>
                    {p.r.options.length > 0 && <div className="row row-wrap gap-4 mt-4">{p.r.options.slice(0, 12).map((o) => <span key={o} className={cx('opt-chip', p.cur && !p.cur.options.includes(o) && 'new')}>{o}</span>)}{p.r.options.length > 12 && <span className="opt-chip more">+{p.r.options.length - 12} more</span>}</div>}
                    {p.r.description && <div className="small muted mt-4">{p.r.description}</div>}
                    {p.r.allowCustom === false && <div className="tiny muted mt-4">Only the listed options can be chosen.</div>}
                    {p.r.errors.map((e) => <div key={e} className="small danger-text mt-4">{e}</div>)}
                    {p.r.warnings.map((w) => <div key={w} className="small muted mt-4">⚠ {w}</div>)}
                  </div>
                ))}
              </div>
            )}
            <div className="alert ok"><ShieldCheck />Prompts are not changed. Inputs are matched to your prompts by title.</div>
            <div className="row between gap-8 row-wrap">
              <Button icon={<ChevronLeft />} onClick={() => setPreview(null)}>Back</Button>
              <Button variant="primary" icon={<CheckCircle2 />} disabled={!counts.new && !counts.update} onClick={commit}>
                Import {[counts.new && plural(counts.new, 'new input'), counts.update && `update ${counts.update}`].filter(Boolean).join(', ') || 'nothing'}
              </Button>
            </div>
            {counts.error > 0 && <div className="small muted">{plural(counts.error, 'row')} with errors will be left out.</div>}
          </div>
        </Card>
      )}
    </>
  );
}
