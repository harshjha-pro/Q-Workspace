import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { MoreVertical, Pencil, Copy, Archive, ArchiveRestore, Trash2, Pin, PinOff, Star, StarOff, FolderPlus, PackageOpen, Download, Type, Paperclip, LayoutDashboard, Layers, FileText, Upload, ListOrdered, BookMarked, Bot, CheckSquare, StickyNote } from 'lucide-react';
import { ActionMenu, Modal, confirmDialog, promptDialog, toast } from './overlay';
import { Button, Field, IconButton, Input } from './ui';
import { ProjectFormModal } from './domain';
import { store } from '../lib/store';
import { api, downloadUrl } from '../lib/api';
import { subprojectsOf, projectCounts, promptsOf, collectionsOf, filesOf, tasksOf, notesOf } from '../lib/data';
import type { Project, FileCategory } from '../../shared/schema';

type CopyPart = 'overview' | 'subprojects' | 'prompts' | 'collections' | 'reference' | 'additional' | 'output' | 'tasks' | 'notes';
const ALL_ON: Record<CopyPart, boolean> = { overview: true, subprojects: true, prompts: true, collections: true, reference: true, additional: true, output: true, tasks: true, notes: true };

/** "Create a copy": one yes / no per project section (the project's tabs), in tab order. */
export function CopyProjectModal({ project: p, open, onClose }: { project: Project; open: boolean; onClose: () => void }) {
  const nav = useNavigate();
  const [name, setName] = useState('');
  const [parts, setParts] = useState<Record<CopyPart, boolean>>(ALL_ON);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setName(`${p.name} (copy)`); setParts(ALL_ON); } }, [open, p.name]);
  const isTop = !p.parent_id;
  const kind = isTop ? 'project' : 'subproject';
  const subs = isTop ? subprojectsOf(p.id).length : 0;
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const files = (c: FileCategory) => plural(filesOf(p.id, c).length, 'file') + ' with all versions';
  type Opt = { key: CopyPart | null; label: string; icon: ReactNode; hint: string; disabled?: string };
  const options: Opt[] = [
    { key: 'overview', label: 'Overview', icon: <LayoutDashboard />, hint: 'Description, icon / picture, colour, status, tags and saved input values' },
    ...(isTop ? [{ key: 'subprojects' as const, label: 'Subprojects', icon: <Layers />, hint: subs ? `${plural(subs, 'subproject')}, each copied with the sections you pick here` : 'No subprojects yet' }] : []),
    { key: 'prompts', label: 'Prompts', icon: <FileText />, hint: `${plural(promptsOf(p.id).length, 'prompt')}, with a fresh version history` },
    { key: null, label: 'Bulk Import', icon: <Upload />, hint: 'The import tool. It stores nothing of its own: prompts you imported are copied with Prompts.' },
    { key: 'collections', label: 'Collections', icon: <ListOrdered />, hint: plural(collectionsOf(p.id).length, 'collection'), disabled: parts.prompts ? undefined : 'Needs Prompts — collections are built from them' },
    { key: 'reference', label: 'Reference Files', icon: <BookMarked />, hint: files('reference') },
    { key: 'additional', label: 'Additional Files', icon: <Paperclip />, hint: files('additional') },
    { key: 'output', label: 'AI Outputs', icon: <Bot />, hint: files('output') },
    { key: 'tasks', label: 'Tasks', icon: <CheckSquare />, hint: `${plural(tasksOf(p.id).length, 'task')} (copied as not done)` },
    { key: 'notes', label: 'Notes', icon: <StickyNote />, hint: plural(notesOf(p.id).length, 'note') },
  ];
  const keys = options.map((o) => o.key).filter((k): k is CopyPart => !!k);
  const isOn = (k: CopyPart) => parts[k] && !(k === 'collections' && !parts.prompts);
  const chosen = keys.filter(isOn).length;
  const setAll = (v: boolean) => setParts(Object.fromEntries(Object.keys(ALL_ON).map((k) => [k, v])) as Record<CopyPart, boolean>);
  const submit = async () => {
    const n = name.trim();
    if (!n) { toast.error('Give the copy a name'); return; }
    if (!navigator.onLine) { toast.error('Copying needs a connection to the server.'); return; }
    setBusy(true);
    try {
      const r = await api<{ id: string }>(`/api/projects/${p.id}/duplicate`, { body: { name: n, ...parts } });
      await store.sync();
      toast.success(`Copy of “${p.name}” created`);
      onClose();
      nav(`/p/${r.id}`);
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={() => !busy && onClose()} title={`Create a copy of this ${kind}`}
      footer={<><Button onClick={onClose} disabled={busy}>Cancel</Button><Button variant="primary" icon={<Copy />} loading={busy} onClick={submit}>Create copy</Button></>}>
      <form className="col gap-16" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <Field label="Name of the copy" required><Input autoFocus value={name} maxLength={200} onChange={(e) => setName(e.target.value)} /></Field>
        <div className="col gap-8" role="group" aria-label="Sections to copy">
          <div className="row between gap-8 row-wrap">
            <div><div className="strong">What do you want to copy?</div><div className="small muted">{chosen} of {keys.length} sections selected</div></div>
            <div className="row gap-4"><Button size="sm" variant="ghost" onClick={() => setAll(true)}>Select all</Button><Button size="sm" variant="ghost" onClick={() => setAll(false)}>Clear all</Button></div>
          </div>
          {options.map((o) => {
            if (!o.key) return (
              <div key={o.label} className="copy-opt info">
                <span className="copy-box" aria-hidden />
                <span className="icon-tile sm">{o.icon}</span>
                <span className="col grow"><span className="strong">{o.label}</span><span className="small muted">{o.hint}</span></span>
                <span className={`copy-yn${parts.prompts ? ' yes' : ''}`}>{parts.prompts ? 'With prompts' : 'No'}</span>
              </div>
            );
            const k = o.key; const on = isOn(k);
            return (
              <label key={k} className={`copy-opt${on ? ' on' : ''}${o.disabled ? ' disabled' : ''}`}>
                <input type="checkbox" checked={on} disabled={!!o.disabled} onChange={(e) => setParts({ ...parts, [k]: e.target.checked })} />
                <span className="icon-tile sm">{o.icon}</span>
                <span className="col grow"><span className="strong">{o.label}</span><span className="small muted">{o.disabled ?? o.hint}</span></span>
                <span className={`copy-yn${on ? ' yes' : ''}`}>{on ? 'Yes' : 'No'}</span>
              </label>
            );
          })}
          {chosen === 0 && <div className="hint">Nothing selected — you will get an empty {kind} with just the name.</div>}
          <div className="hint">Activity history is not copied; the copy starts its own.</div>
        </div>
      </form>
    </Modal>
  );
}

export async function deleteProject(p: Project, after?: () => void) {
  const c = projectCounts(p.id);
  const ok = await confirmDialog({
    title: `Delete “${p.name}”?`, danger: true, confirmLabel: 'Move to trash',
    message: <>This moves the {p.parent_id ? 'subproject' : 'project'}{c.subprojects ? `, its ${c.subprojects} subproject${c.subprojects === 1 ? '' : 's'}` : ''} and everything inside ({c.prompts} prompts, {c.files} files, {c.notes} notes, {c.tasks} tasks) to the trash. You can restore it from Settings → Trash.</>,
  });
  if (!ok) return;
  store.remove('projects', p.id);
  toast.success('Moved to trash', { label: 'Undo', onClick: () => void restoreLatest(p.id) });
  after?.();
}

async function restoreLatest(id: string) {
  try {
    await store.sync();
    const trash = await api<{ id: string; batch: string }[]>('/api/trash');
    const t = trash.find((x) => x.id === id);
    if (t) { await api(`/api/trash/${t.batch}/restore`, { method: 'POST' }); await store.sync(); toast.success('Restored'); }
  } catch (e) { toast.error((e as Error).message); }
}

export function ProjectMenu({ project, onDeleted, size = 'sm' }: { project: Project; onDeleted?: () => void; size?: 'sm' | 'md' }) {
  const nav = useNavigate();
  const [edit, setEdit] = useState(false);
  const [newSub, setNewSub] = useState(false);
  const [copy, setCopy] = useState(false);
  const p = project;
  const rename = async () => {
    const name = await promptDialog({ title: 'Rename', label: 'Name', defaultValue: p.name, confirmLabel: 'Rename' });
    if (name && name !== p.name) { store.update('projects', p.id, { name }); toast.success('Renamed'); }
  };
  return (
    <>
      <ActionMenu title={p.name} items={[
        { label: 'Edit details', icon: <Pencil />, onClick: () => setEdit(true) },
        { label: 'Rename', icon: <Type />, onClick: rename },
        { label: 'Add subproject', icon: <FolderPlus />, onClick: () => setNewSub(true), hidden: !!p.parent_id },
        { label: p.pinned ? 'Unpin from dashboard' : 'Pin to dashboard', icon: p.pinned ? <PinOff /> : <Pin />, onClick: () => store.update('projects', p.id, { pinned: !p.pinned }) },
        { label: p.favourite ? 'Remove from favourites' : 'Add to favourites', icon: p.favourite ? <StarOff /> : <Star />, onClick: () => store.update('projects', p.id, { favourite: !p.favourite }) },
        { label: 'Generate prompt pack', icon: <PackageOpen />, onClick: () => nav(`/p/${p.id}/pack`) },
        { label: 'Export prompts (Excel)', icon: <Download />, onClick: () => downloadUrl(`/api/projects/${p.id}/export-prompts?format=xlsx`) },
        { label: 'Export prompts (JSON)', icon: <Download />, onClick: () => downloadUrl(`/api/projects/${p.id}/export-prompts?format=json`) },
        { label: 'Create a copy…', icon: <Copy />, onClick: () => setCopy(true) },
        { label: p.archived ? 'Unarchive' : 'Archive', icon: p.archived ? <ArchiveRestore /> : <Archive />, onClick: () => { store.update('projects', p.id, { archived: !p.archived }); toast.success(p.archived ? 'Unarchived' : 'Archived — hidden from lists and the dashboard'); } },
        { divider: true, label: '' },
        { label: 'Delete', icon: <Trash2 />, danger: true, onClick: () => void deleteProject(p, onDeleted) },
      ]} trigger={(t) => <IconButton size={size} label="Project actions" icon={<MoreVertical />} {...t} />} />
      <CopyProjectModal open={copy} onClose={() => setCopy(false)} project={p} />
      <ProjectFormModal open={edit} onClose={() => setEdit(false)} project={p} />
      <ProjectFormModal open={newSub} onClose={() => setNewSub(false)} parentId={p.id} onSaved={(s) => nav(`/p/${s.id}`)} />
    </>
  );
}

export { subprojectsOf };
