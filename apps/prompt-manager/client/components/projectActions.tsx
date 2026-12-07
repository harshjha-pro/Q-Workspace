import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { MoreVertical, Pencil, Copy, Archive, ArchiveRestore, Trash2, Pin, PinOff, Star, StarOff, FolderPlus, PackageOpen, Download, Type, Info, MessageSquareText, Paperclip } from 'lucide-react';
import { ActionMenu, Modal, confirmDialog, promptDialog, toast } from './overlay';
import { Button, Field, IconButton, Input } from './ui';
import { ProjectFormModal } from './domain';
import { store } from '../lib/store';
import { api, downloadUrl } from '../lib/api';
import { subprojectsOf, projectCounts } from '../lib/data';
import type { Project } from '../../shared/schema';

type CopyPart = 'details' | 'prompts' | 'files';

/** "Create a copy": pick what to carry over — project details, prompts, attachments (each yes / no). */
export function CopyProjectModal({ project: p, open, onClose }: { project: Project; open: boolean; onClose: () => void }) {
  const nav = useNavigate();
  const [name, setName] = useState('');
  const [parts, setParts] = useState<Record<CopyPart, boolean>>({ details: true, prompts: true, files: true });
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setName(`${p.name} (copy)`); setParts({ details: true, prompts: true, files: true }); } }, [open, p.name]);
  const c = projectCounts(p.id);
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const options: { key: CopyPart; icon: ReactNode; title: string; hint: string }[] = [
    { key: 'details', icon: <Info />, title: 'Project details', hint: `Description, icon / picture, colour, status, tags, saved inputs, ${plural(c.notes, 'note')} and ${plural(c.tasks, 'task')}` },
    { key: 'prompts', icon: <MessageSquareText />, title: 'Prompts', hint: `${plural(c.prompts, 'prompt')} with fresh version history, plus ${plural(c.collections, 'collection')}` },
    { key: 'files', icon: <Paperclip />, title: 'Attachments', hint: `${plural(c.files, 'file')} with all versions — storage is shared with the original, so no extra space is used` },
  ];
  const kind = p.parent_id ? 'subproject' : 'project';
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
        <div className="col gap-8" role="group" aria-label="What to copy">
          <div className="strong">What do you want to copy?</div>
          {options.map((o) => (
            <label key={o.key} className={`copy-opt${parts[o.key] ? ' on' : ''}`}>
              <input type="checkbox" checked={parts[o.key]} onChange={(e) => setParts({ ...parts, [o.key]: e.target.checked })} />
              <span className="icon-tile sm">{o.icon}</span>
              <span className="col gap-4 grow"><span className="strong">{o.title}</span><span className="small muted">{o.hint}</span></span>
              <span className={`copy-yn${parts[o.key] ? ' yes' : ''}`}>{parts[o.key] ? 'Yes' : 'No'}</span>
            </label>
          ))}
          {c.subprojects > 0 && <div className="hint">The {plural(c.subprojects, 'subproject')} are copied too, with the same choices.</div>}
          {!parts.details && !parts.prompts && !parts.files && <div className="hint">Nothing selected — you will get an empty {kind} with just the name.</div>}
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
        { label: 'Export prompts (JSON)', icon: <Download />, onClick: () => downloadUrl(`/api/projects/${p.id}/export-prompts?format=json`) },
        { label: 'Export prompts (CSV)', icon: <Download />, onClick: () => downloadUrl(`/api/projects/${p.id}/export-prompts?format=csv`) },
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
