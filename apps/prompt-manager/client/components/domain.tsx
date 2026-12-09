import { useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { diffWords, diffLines } from 'diff';
import {
  Folder, Briefcase, BarChart3, Rocket, Lightbulb, Target, BookOpen, Megaphone, DollarSign, Users, FlaskConical, Globe, Layers, Sparkles,
  FileText, FileSpreadsheet, Presentation, Image as ImageIcon, FileType2, FileCode2, X, Plus, Check, Upload, Trash2, ListChecks, Copy as CopyIcon,
} from 'lucide-react';
import { Button, Field, Input, Textarea, Select, Segmented, Switch, Chip } from './ui';
import { Modal, toast } from './overlay';
import { cx } from '../lib/util';
import { allTags, registerTags, topProjects, subprojectsOf, inputListOf, inputLists } from '../lib/data';
import { fullInputId } from '../../shared/codes';
import { store, useStoreVersion } from '../lib/store';
import { InputChoice, InputListModal } from './inputLists';
import { humanizeVariable } from '../../shared/variables';
import type { Project, Status, VariableMeta, InputList } from '../../shared/schema';

export const PROJECT_ICONS: Record<string, (p: { className?: string }) => ReactNode> = {
  folder: (p) => <Folder {...p} />, briefcase: (p) => <Briefcase {...p} />, chart: (p) => <BarChart3 {...p} />, rocket: (p) => <Rocket {...p} />,
  lightbulb: (p) => <Lightbulb {...p} />, target: (p) => <Target {...p} />, book: (p) => <BookOpen {...p} />, megaphone: (p) => <Megaphone {...p} />,
  dollar: (p) => <DollarSign {...p} />, users: (p) => <Users {...p} />, flask: (p) => <FlaskConical {...p} />, globe: (p) => <Globe {...p} />,
  layers: (p) => <Layers {...p} />, sparkles: (p) => <Sparkles {...p} />,
};
export const TONES = ['black', 'green', 'blue', 'indigo', 'teal', 'amber', 'red', 'pink', 'violet', 'slate'];

export function ProjectIcon({ project, size }: { project?: Pick<Project, 'icon' | 'color'> & { avatar?: string }; size?: 'sm' | 'lg' }) {
  if (project?.avatar) return <span className={cx('icon-tile has-img', size)} aria-hidden><img src={project.avatar} alt="" draggable={false} /></span>;
  const I = PROJECT_ICONS[project?.icon || 'folder'] ?? PROJECT_ICONS.folder;
  return <span className={cx('icon-tile', size, `tone-${project?.color || 'indigo'}`)} aria-hidden><I /></span>;
}

/** Square-crop and shrink a picture to a small data URL suitable for a project avatar. */
export async function imageToAvatar(file: File, size = 256): Promise<string> {
  if (!/^image\/(png|jpe?g|webp|gif|bmp|avif)$/i.test(file.type)) throw new Error('Choose a PNG, JPEG or WebP picture.');
  if (file.size > 25 * 1024 * 1024) throw new Error('That picture is too large (max 25 MB).');
  const bmp = await createImageBitmap(file).catch(() => { throw new Error('This picture could not be read.'); });
  const s = Math.min(bmp.width, bmp.height);
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, size, size);
  bmp.close?.();
  let url = c.toDataURL('image/webp', 0.85);
  if (!url.startsWith('data:image/webp')) url = c.toDataURL('image/jpeg', 0.85);
  return url;
}

const IMG = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif']);
export function FileGlyph({ ext, size = 28 }: { ext: string; size?: number }) {
  const s = { width: size, height: size };
  if (ext === 'pdf') return <FileText style={{ ...s, color: '#D64545' }} />;
  if (['doc', 'docx'].includes(ext)) return <FileType2 style={{ ...s, color: '#2F6BD8' }} />;
  if (['xls', 'xlsx', 'csv'].includes(ext)) return <FileSpreadsheet style={{ ...s, color: '#1F8A4C' }} />;
  if (['ppt', 'pptx'].includes(ext)) return <Presentation style={{ ...s, color: '#D9701E' }} />;
  if (IMG.has(ext)) return <ImageIcon style={{ ...s, color: '#7646C8' }} />;
  if (['json', 'md', 'markdown'].includes(ext)) return <FileCode2 style={{ ...s, color: '#4A5470' }} />;
  return <FileText style={{ ...s, color: '#4A5470' }} />;
}
export const ExtBadge = ({ ext }: { ext: string }) => <span className={cx('ext-badge', IMG.has(ext) ? 'ext-img' : `ext-${ext}`)}>{ext}</span>;
export const isImage = (ext: string) => IMG.has(ext);

export function TagInput({ value, onChange, placeholder = 'Add tag…' }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [text, setText] = useState('');
  const suggestions = useMemo(() => allTags().filter((t) => !value.includes(t)), [value]);
  const add = (raw: string) => {
    const parts = raw.split(',').map((t) => t.trim()).filter(Boolean);
    if (!parts.length) return;
    onChange([...new Set([...value, ...parts])].slice(0, 50));
    setText('');
  };
  const listId = useMemo(() => 'tags-' + Math.random().toString(36).slice(2), []);
  return (
    <div className="tag-input" onClick={(e) => (e.currentTarget.querySelector('input') as HTMLInputElement)?.focus()}>
      {value.map((t) => <span key={t} className="tag">{t}<button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((x) => x !== t))}><X /></button></span>)}
      <input value={text} list={listId} placeholder={value.length ? '' : placeholder} aria-label="Add tag" maxLength={50}
        onChange={(e) => { const v = e.target.value; if (v.endsWith(',')) add(v); else setText(v); }}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); add(text); } if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1)); }}
        onBlur={() => add(text)} />
      <datalist id={listId}>{suggestions.map((t) => <option key={t} value={t} />)}</datalist>
    </div>
  );
}

/** Render prompt text with {variables} highlighted (filled ones shown with their values). */
export function PromptText({ content, values, className }: { content: string; values?: Record<string, string>; className?: string }) {
  const parts = useMemo(() => {
    const out: ReactNode[] = [];
    const re = /(?<!\{)\{([A-Za-z_][A-Za-z0-9_ .-]{0,63}?)\s*\}(?!\})/g;
    const norm = (k: string) => k.trim().toLowerCase().replace(/\s+/g, ' ');
    const vals = new Map(Object.entries(values || {}).map(([k, v]) => [norm(k), v]));
    let last = 0; let m: RegExpExecArray | null; let i = 0;
    while ((m = re.exec(content))) {
      out.push(content.slice(last, m.index));
      const v = vals.get(norm(m[1]));
      out.push(v ? <span key={i++} className="var filled" title={`{${m[1]}}`}>{v}</span> : <span key={i++} className="var">{m[0]}</span>);
      last = m.index + m[0].length;
    }
    out.push(content.slice(last));
    return out;
  }, [content, values]);
  return <div className={cx('prompt-text', className)}>{parts}</div>;
}

/** Tick box marking a prompt done (progress tracking; does not change the prompt or its versions). */
export function PromptDoneBox({ prompt, label }: { prompt: { id: string; title: string; done: boolean }; label?: boolean }) {
  const toggle = (done: boolean) => { store.update('prompts', prompt.id, { done }); toast.success(done ? `Done: ${prompt.title}` : `Marked not done: ${prompt.title}`); };
  return (
    <label className={cx('done-box', prompt.done && 'on', label && 'labelled')} onClick={(e) => e.stopPropagation()} title={prompt.done ? 'Done — click to mark not done' : 'Mark as done'}>
      <input type="checkbox" checked={prompt.done} aria-label={`Mark “${prompt.title}” ${prompt.done ? 'not done' : 'done'}`} onChange={(e) => toggle(e.target.checked)} onKeyDown={(e) => e.stopPropagation()} />
      {label && <span>{prompt.done ? 'Done' : 'Mark as done'}</span>}
    </label>
  );
}

/** A permanent ID (PRAA01, TP001, IN003, AA) as a small chip; with `copy`, clicking copies it. */
export function CodeChip({ code, copy, title }: { code: string | null | undefined; copy?: boolean; title?: string }) {
  if (!code) return null;
  if (!copy) return <span className="code-chip" title={title ?? 'Permanent ID'}>{code}</span>;
  return (
    <button type="button" className="code-chip copyable" title={`${title ?? 'Permanent ID'} — click to copy`}
      onClick={(e) => { e.stopPropagation(); e.preventDefault(); void navigator.clipboard?.writeText(code).then(() => toast.success(`Copied ${code}`), () => toast.error('Could not copy')); }}>
      {code}<CopyIcon aria-hidden />
    </button>
  );
}

export function VariableForm({ meta, values, onChange, compact }: { meta: VariableMeta[]; values: Record<string, string>; onChange: (v: Record<string, string>) => void; compact?: boolean }) {
  const uid = useId();
  useStoreVersion(); // drop-downs follow Input Library edits
  if (!meta.length) return <p className="small muted">This prompt has no inputs. Edit it to add inputs such as “Company name”, or type <span className="var-chip">{'{Company name}'}</span> in the text.</p>;
  return (
    <div className={cx('grid', !compact && 'grid-2')} style={{ gap: 12 }}>
      {meta.map((m) => {
        const long = (values[m.name] || '').length > 60;
        const list = inputListOf(m);
        const id = `${uid}-${m.name}`;
        const set = (v: string) => onChange({ ...values, [m.name]: v });
        return (
          <Field key={m.name} label={humanizeVariable(m.name)} required={m.required} hint={m.description || list?.description || (m.declared ? 'Added at the end of the prompt unless placed in the text' : `{${m.name}}`)} htmlFor={id}>
            {list && list.options.length ? <InputChoice id={id} meta={m} list={list} value={values[m.name] ?? ''} onChange={set} />
              : long ? <Textarea id={id} rows={3} value={values[m.name] ?? ''} onChange={(e) => set(e.target.value)} />
              : <Input id={id} value={values[m.name] ?? ''} placeholder={m.required ? 'Required' : 'Optional'} onChange={(e) => set(e.target.value)} />}
          </Field>
        );
      })}
    </div>
  );
}

/**
 * Inputs editor. Inputs can be added by title (e.g. "Company name") or come from {placeholders} in the text.
 * Declared inputs not placed in the text are appended to the end of the completed prompt.
 */
export function VariableMetaEditor({ meta, onChange, onInsert, ownerCode }: { meta: VariableMeta[]; onChange: (m: VariableMeta[]) => void; onInsert?: (name: string) => void; ownerCode?: string | null }) {
  const [draft, setDraft] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const add = () => {
    const name = draft.replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
    if (!name) return;
    if (name.length > 64) { setErr('Keep the input title under 64 characters'); return; }
    if (meta.some((m) => m.name.toLowerCase() === name.toLowerCase())) { setErr('That input already exists'); return; }
    onChange([...meta, { name, required: true, description: '', declared: true }]);
    setDraft(''); setErr(null);
  };
  const set = (i: number, patch: Partial<VariableMeta>) => onChange(meta.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const [listModal, setListModal] = useState<{ list?: InputList; name: string; index: number } | null>(null);
  const dl = useId();
  useStoreVersion();
  const library = inputLists();
  return (
    <div className="col gap-12">
      {meta.length === 0 && <p className="small muted">No inputs yet. Add one below (for example “Company name”, “Industry”), or type <span className="var-chip">{'{Company name}'}</span> in the prompt to fill it in place.</p>}
      {meta.map((m, i) => (
        <div key={m.name} className="input-row">
          <div className="col" style={{ minWidth: 0, alignItems: 'flex-start' }}>
            <div className="row gap-8" style={{ minWidth: 0, maxWidth: '100%' }}>
              <span className="strong truncate">{humanizeVariable(m.name)}</span>
              <span className="badge">{m.declared ? 'Input' : 'In text'}</span>
            </div>
            <span className="tiny faint mono" title={m.id ? 'Permanent ID of this input' : 'The ID is given when the prompt is saved'}>{fullInputId(ownerCode, m.id) || m.id || 'New input'}</span>
            {(() => {
              const l = inputListOf(m);
              return (
                <div className="row gap-4 input-dd-row">
                  <Select className="input-dd-select" aria-label={`Drop-down for ${m.name}`} value={l ? l.id : 'none'}
                    onChange={(e) => { const v = e.target.value; if (v === '__new') setListModal({ name: m.name, index: i }); else set(i, { list_id: v }); }}>
                    <option value="none">No drop-down</option>
                    {library.map((x) => <option key={x.id} value={x.id}>{x.code ? `${x.code} · ` : ''}{x.name} ({x.options.length})</option>)}
                    <option value="__new">+ New drop-down…</option>
                  </Select>
                  {l && <Button size="sm" variant="ghost" className="input-dd" icon={<ListChecks />} title={`Edit the options of “${l.name}” (Input Library)`} aria-label={`Edit options of ${l.name}`} onClick={() => setListModal({ list: l, name: l.name, index: i })} />}
                </div>
              );
            })()}
          </div>
          <Input className="grow" style={{ flex: '1 1 180px' }} placeholder="Help text (optional)" value={m.description || ''} onChange={(e) => set(i, { description: e.target.value })} />
          <div className="row gap-4">
            <Segmented label="Required" value={m.required ? 'req' : 'opt'} onChange={(v) => set(i, { required: v === 'req' })} options={[{ value: 'req', label: 'Required' }, { value: 'opt', label: 'Optional' }]} />
            {onInsert && m.declared && <Button size="sm" variant="ghost" title="Place this input in the prompt text" onClick={() => onInsert(m.name)}>Insert</Button>}
            {m.declared && <Button size="sm" variant="ghost" icon={<X />} aria-label={`Remove ${m.name}`} onClick={() => onChange(meta.filter((_, j) => j !== i))} />}
          </div>
        </div>
      ))}
      <div className="row gap-8">
        <Input className="grow" list={library.length ? dl : undefined} value={draft} maxLength={64} placeholder="New input title, e.g. Company name" aria-label="New input title" onChange={(e) => { setDraft(e.target.value); setErr(null); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); add(); } }} />
        <Button icon={<Plus />} onClick={add} disabled={!draft.trim()}>Add input</Button>
      </div>
      {library.length > 0 && <datalist id={dl}>{library.map((l) => <option key={l.id} value={l.name}>{`${l.options.length} options`}</option>)}</datalist>}
      {err && <p className="tiny danger-text">{err}</p>}
      <p className="tiny faint">Inputs written in the text as {'{Title}'} are filled in place. Other inputs are added at the end of the completed prompt as an “Inputs” list. Choose a drop-down from the Input Library to pick the value from a list; inputs with the same title as a library entry use it automatically.</p>
      <InputListModal open={!!listModal} onClose={() => setListModal(null)} list={listModal?.list} defaultName={listModal?.name}
        onSaved={(l) => { if (listModal && !listModal.list) set(listModal.index, { list_id: l.id }); }} />
    </div>
  );
}

export function DiffView({ before, after, beforeLabel, afterLabel, granularity = 'words' }: { before: string; after: string; beforeLabel: ReactNode; afterLabel: ReactNode; granularity?: 'words' | 'lines' }) {
  const [mode, setMode] = useState<'side' | 'unified' | 'before' | 'after'>(window.matchMedia('(max-width: 860px)').matches ? 'unified' : 'side');
  const parts = useMemo(() => {
    if (before.length + after.length > 400_000) return diffLines(before, after);
    return granularity === 'lines' ? diffLines(before, after) : diffWords(before, after);
  }, [before, after, granularity]);
  const stats = useMemo(() => ({ add: parts.filter((p) => p.added).reduce((s, p) => s + p.value.length, 0), del: parts.filter((p) => p.removed).reduce((s, p) => s + p.value.length, 0) }), [parts]);
  const left = parts.map((p, i) => (p.added ? null : p.removed ? <del key={i}>{p.value}</del> : <span key={i}>{p.value}</span>));
  const right = parts.map((p, i) => (p.removed ? null : p.added ? <ins key={i}>{p.value}</ins> : <span key={i}>{p.value}</span>));
  const unified = parts.map((p, i) => (p.added ? <ins key={i}>{p.value}</ins> : p.removed ? <del key={i}>{p.value}</del> : <span key={i}>{p.value}</span>));
  return (
    <div className="col gap-12">
      <div className="row between row-wrap gap-12">
        <Segmented label="Comparison view" value={mode} onChange={setMode} options={[{ value: 'side', label: 'Side by side' }, { value: 'unified', label: 'Changes' }, { value: 'before', label: 'Before' }, { value: 'after', label: 'After' }]} />
        <div className="diff-legend"><span><i style={{ background: 'var(--diff-add)' }} />Added ({stats.add.toLocaleString()} chars)</span><span><i style={{ background: 'var(--diff-del)' }} />Removed ({stats.del.toLocaleString()} chars)</span></div>
      </div>
      {stats.add === 0 && stats.del === 0 && <div className="alert info">The two versions have identical text.</div>}
      {mode === 'side' ? (
        <div className="diff-cols">
          <div className="diff-col"><div className="diff-col-head">{beforeLabel}</div><div className="diff-col-body diff">{left}</div></div>
          <div className="diff-col"><div className="diff-col-head">{afterLabel}</div><div className="diff-col-body diff">{right}</div></div>
        </div>
      ) : (
        <div className="diff-col">
          <div className="diff-col-head">{mode === 'before' ? beforeLabel : mode === 'after' ? afterLabel : <span>Changes from {beforeLabel} to {afterLabel}</span>}</div>
          <div className="diff-col-body diff">{mode === 'before' ? before : mode === 'after' ? after : unified}</div>
        </div>
      )}
    </div>
  );
}

/** Grouped picker for projects and subprojects. */
export function ProjectSelect({ value, onChange, includeEmpty, id }: { value: string; onChange: (v: string) => void; includeEmpty?: string; id?: string }) {
  const tops = topProjects(true).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <Select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      {includeEmpty !== undefined && <option value="">{includeEmpty}</option>}
      {tops.map((p) => (
        <optgroup key={p.id} label={p.name}>
          <option value={p.id}>{p.name} (project)</option>
          {subprojectsOf(p.id).map((s) => <option key={s.id} value={s.id}>↳ {s.name}</option>)}
        </optgroup>
      ))}
    </Select>
  );
}

export function StatusSelect({ value, onChange }: { value: Status; onChange: (s: Status) => void }) {
  return <Segmented label="Status" value={value} onChange={onChange} options={[{ value: 'not_started', label: 'Not Started' }, { value: 'in_progress', label: 'In Progress' }, { value: 'completed', label: 'Completed' }]} />;
}

/** Create / edit project or subproject. */
type ProjectFormProps = { open: boolean; onClose: () => void; project?: Project; parentId?: string | null; onSaved?: (p: Project) => void };
/** Mounted only while open so its form state always starts from the given project. */
export function ProjectFormModal(props: ProjectFormProps) { return props.open ? <ProjectFormInner {...props} /> : null; }
function ProjectFormInner({ open, onClose, project, parentId, onSaved }: ProjectFormProps) {
  const editing = !!project;
  const isSub = !!(project?.parent_id ?? parentId);
  const [name, setName] = useState(project?.name ?? '');
  const [description, setDescription] = useState(project?.description ?? '');
  const [tags, setTags] = useState<string[]>(project?.tags ?? []);
  const [status, setStatus] = useState<Status>(project?.status ?? 'not_started');
  const [icon, setIcon] = useState(project?.icon ?? (isSub ? 'layers' : 'folder'));
  const [color, setColor] = useState(project?.color ?? 'black');
  const [avatar, setAvatar] = useState(project?.avatar ?? '');
  const pickRef = useRef<HTMLInputElement>(null);
  const onPick = async (f?: File) => {
    if (!f) return;
    try { setAvatar(await imageToAvatar(f)); } catch (e) { toast.error((e as Error).message); }
  };
  const [pinned, setPinned] = useState(project?.pinned ?? false);
  const [favourite, setFavourite] = useState(project?.favourite ?? false);
  const [error, setError] = useState<string | null>(null);
  const save = () => {
    if (!name.trim()) { setError('Enter a name'); return; }
    registerTags(tags);
    const data = { name: name.trim(), description: description.trim(), tags, status, icon, avatar, color, pinned, favourite };
    let saved: Project;
    if (editing) { store.update('projects', project!.id, data); saved = { ...project!, ...data }; toast.success(`${isSub ? 'Subproject' : 'Project'} updated`); }
    else {
      const siblings = parentId ? subprojectsOf(parentId) : topProjects(true);
      saved = store.create('projects', { ...data, parent_id: parentId ?? null, sort: siblings.length + 1 });
      toast.success(`${isSub ? 'Subproject' : 'Project'} created`);
    }
    onSaved?.(saved);
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title={editing ? `Edit ${isSub ? 'subproject' : 'project'}` : `New ${isSub ? 'subproject' : 'project'}`}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save} icon={<Check />}>{editing ? 'Save changes' : 'Create'}</Button></>}>
      <form className="col gap-16" onSubmit={(e) => { e.preventDefault(); if ((document.activeElement as HTMLElement | null)?.closest('.tag-input')) return; save(); }}>
        <Field label="Name" required error={error}><Input autoFocus value={name} maxLength={200} onChange={(e) => { setName(e.target.value); setError(null); }} placeholder={isSub ? 'e.g. Market Research' : 'e.g. Business Development'} /></Field>
        <Field label="Description"><Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is this workspace for?" /></Field>
        <Field label="Tags" hint="Press Enter or comma to add"><TagInput value={tags} onChange={setTags} /></Field>
        <Field label="Status"><StatusSelect value={status} onChange={setStatus} /></Field>
        <Field label="Display picture" hint="Optional. Shown instead of the icon.">
          <div className="row gap-12 row-wrap">
            <ProjectIcon project={{ icon, color, avatar }} size="lg" />
            <input ref={pickRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => { void onPick(e.target.files?.[0]); e.target.value = ''; }} />
            <Button size="sm" icon={<Upload />} onClick={() => pickRef.current?.click()}>{avatar ? 'Change picture' : 'Upload picture'}</Button>
            {avatar && <Button size="sm" variant="ghost" icon={<Trash2 />} onClick={() => setAvatar('')}>Use icon instead</Button>}
          </div>
        </Field>
        {!avatar && <>
          <Field label="Icon">
            <div className="row row-wrap gap-4">
              {Object.keys(PROJECT_ICONS).map((k) => (
                <button key={k} type="button" aria-label={k} aria-pressed={icon === k} onClick={() => setIcon(k)} className="btn btn-ghost btn-icon" style={{ outline: icon === k ? '2px solid var(--text)' : undefined }}>
                  <ProjectIcon project={{ icon: k, color }} size="sm" />
                </button>
              ))}
            </div>
          </Field>
          <Field label="Colour">
            <div className="row row-wrap gap-8">{TONES.map((t) => <button key={t} type="button" aria-label={t} title={t[0].toUpperCase() + t.slice(1)} aria-pressed={color === t} onClick={() => setColor(t)} className={cx('swatch', `tone-${t}`)}>{color === t && <Check />}</button>)}</div>
          </Field>
        </>}
        <div className="col gap-12">
          <Switch label="Pin to dashboard" checked={pinned} onChange={setPinned} />
          <Switch label="Favourite" checked={favourite} onChange={setFavourite} />
        </div>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

export function NewMenuChips({ items }: { items: { label: string; icon: ReactNode; onClick: () => void }[] }) {
  return <div className="chips">{items.map((i) => <Chip key={i.label} icon={i.icon} onClick={i.onClick}>{i.label}</Chip>)}</div>;
}

export { Plus };
