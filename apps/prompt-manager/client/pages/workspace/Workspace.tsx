import { useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useParams, useOutletContext, useLocation, Link, Navigate } from 'react-router-dom';
import { LayoutDashboard, Layers, FileText, ListOrdered, BookMarked, Paperclip, Bot, CheckSquare, StickyNote, History, Upload, Pin, FolderX, PackageOpen, Plus } from 'lucide-react';
import { store, useStoreVersion } from '../../lib/store';
import { getProject, parentOf, projectCounts, subprojectsOf, promptsOf, collectionsOf, filesOf, tasksOf, notesOf, touchProject } from '../../lib/data';
import { useIsMobile } from '../../lib/util';
import { Card, EmptyState, ButtonLink, StatusBadge, Tags, FavStar, IconButton, Button } from '../../components/ui';
import { ActionMenu } from '../../components/overlay';
import { ProjectIcon, CodeChip } from '../../components/domain';
import { ProjectMenu } from '../../components/projectActions';
import { usePageMeta } from '../../layout/AppShell';
import { STATUS_LABEL, type Project, type Status } from '../../../shared/schema';

export interface WsCtx { project: Project; parent?: Project; base: string }
export const useWs = () => useOutletContext<WsCtx>();

export default function Workspace() {
  useStoreVersion();
  const { id } = useParams();
  const nav = useNavigate();
  const loc = useLocation();
  const mobile = useIsMobile();
  const project = getProject(id);
  const parent = parentOf(project);
  useEffect(() => { if (id && project) touchProject(id); }, [id, !!project]);
  usePageMeta(project?.name ?? 'Project', parent ? `/p/${parent.id}` : '/projects');

  if (!project) {
    return <Card><EmptyState icon={<FolderX />} title={store.status.loaded ? 'Project not found' : 'Loading…'} action={<ButtonLink to="/projects" variant="primary">Back to projects</ButtonLink>}>It may have been deleted or moved to the trash.</EmptyState></Card>;
  }
  const base = `/p/${project.id}`;
  const c = projectCounts(project.id);
  const own = { prompts: promptsOf(project.id).length, collections: collectionsOf(project.id).length, ref: filesOf(project.id, 'reference').length, add: filesOf(project.id, 'additional').length, out: filesOf(project.id, 'output').length, tasks: tasksOf(project.id).filter((t) => !t.done).length, notes: notesOf(project.id).length };
  const tabs = [
    { to: base, label: 'Overview', icon: <LayoutDashboard />, end: true },
    ...(!project.parent_id ? [{ to: `${base}/subprojects`, label: 'Subprojects', icon: <Layers />, count: c.subprojects }] : []),
    { to: `${base}/prompts`, label: 'Prompts', icon: <FileText />, count: own.prompts },
    { to: `/import?dest=${project.id}`, label: 'Bulk Import', icon: <Upload />, external: true },
    { to: `${base}/collections`, label: 'Collections', icon: <ListOrdered />, count: own.collections },
    { to: `${base}/files/reference`, label: 'Reference Files', icon: <BookMarked />, count: own.ref },
    { to: `${base}/files/additional`, label: 'Additional Files', icon: <Paperclip />, count: own.add },
    { to: `${base}/files/output`, label: 'AI Outputs', icon: <Bot />, count: own.out },
    { to: `${base}/tasks`, label: 'Tasks', icon: <CheckSquare />, count: own.tasks },
    { to: `${base}/notes`, label: 'Notes', icon: <StickyNote />, count: own.notes },
    { to: `${base}/activity`, label: 'Activity', icon: <History /> },
  ];
  // Detail screens (editor, file viewer, pack) get the full width without the header on mobile.
  const detail = /\/(prompts\/[^/]+|file\/|pack|collections\/[^/]+)/.test(loc.pathname.slice(base.length));

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/">Dashboard</Link><span>›</span><Link to="/projects">Projects</Link>
        {parent && <><span>›</span><Link to={`/p/${parent.id}`}>{parent.name}</Link></>}
        <span>›</span><Link to={base} className={detail ? '' : 'current'}>{project.name}</Link>
        {tabs.filter((t) => !t.end && !t.external && loc.pathname.startsWith(t.to)).slice(0, 1).map((t) => <span key={t.to} className="row gap-4"><span>›</span><span className="current">{t.label}</span></span>)}
      </nav>
      {!(mobile && detail) && (
        <div className="ws-header">
          <ProjectIcon project={project} size="lg" />
          <div className="grow">
            {parent && <Link to={`/p/${parent.id}`} className="small muted">{parent.name} ›</Link>}
            <div className="row gap-4 row-wrap"><h1 className="truncate" style={{ fontSize: mobile ? 21 : 26 }}>{project.name}</h1><CodeChip code={project.code} copy title="Project ID (prompt IDs start with PR + this)" />{project.archived && <span className="badge">Archived</span>}</div>
            <div className="row row-wrap mt-8">
              <ActionMenu title="Status" items={(['not_started', 'in_progress', 'completed'] as Status[]).map((s) => ({ label: STATUS_LABEL[s], onClick: () => store.update('projects', project.id, { status: s }) }))}
                trigger={(t) => <button {...t} style={{ border: 0, background: 'none', padding: 0, cursor: 'pointer' }} aria-label="Change status"><StatusBadge status={project.status} /></button>} />
              <Tags tags={project.tags} max={4} />
            </div>
            {project.description && <p className="muted mt-8" style={{ maxWidth: 760 }}>{project.description}</p>}
          </div>
          <div className="row">
            <FavStar on={project.favourite} onToggle={() => store.update('projects', project.id, { favourite: !project.favourite })} />
            <IconButton size="sm" label={project.pinned ? 'Unpin from dashboard' : 'Pin to dashboard'} icon={<Pin className={project.pinned ? 'star' : ''} fill={project.pinned ? 'currentColor' : 'none'} />} onClick={() => store.update('projects', project.id, { pinned: !project.pinned })} />
            {!mobile && <Button size="sm" variant="soft" icon={<PackageOpen />} onClick={() => nav(`${base}/pack`)}>Generate Prompt Pack</Button>}
            <ProjectMenu project={project} onDeleted={() => nav(parent ? `/p/${parent.id}` : '/projects')} />
          </div>
        </div>
      )}
      {!(mobile && detail) && (
        <div className="ws-tabs">
          <div className="tabs" role="tablist">
            {tabs.map((t) => (
              <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `tab${isActive && !t.external ? ' active' : ''}`}>
                {t.icon}{t.label}{t.count !== undefined && t.count > 0 && <span className="count">{t.count}</span>}
              </NavLink>
            ))}
          </div>
        </div>
      )}
      <Outlet context={{ project, parent, base } satisfies WsCtx} />
    </>
  );
}

export function SubprojectsTab() {
  useStoreVersion();
  const { project, base } = useWs();
  const nav = useNavigate();
  const subs = subprojectsOf(project.id);
  usePageMeta(project.name, '/projects');
  if (project.parent_id) return <Navigate to={base} replace />;
  return <SubprojectList project={project} subs={subs} />;
}

import { useState } from 'react';
import { ProjectFormModal } from '../../components/domain';
import { ProgressBar, Select } from '../../components/ui';
import { ArrowUp, ArrowDown, ArrowUpDown, GripVertical, CheckCircle2 } from 'lucide-react';
import { usePrefs, setPrefs } from '../../lib/prefs';
import { toast } from '../../components/overlay';
import { cx } from '../../lib/util';
import { taskProgress } from '../../lib/data';
import { plural, timeAgo } from '../../lib/util';

export type SubSort = 'custom' | 'name' | 'name_desc' | 'created' | 'created_asc' | 'updated' | 'updated_asc' | 'accessed' | 'status';
export const SUB_SORTS: { value: SubSort; label: string }[] = [
  { value: 'custom', label: 'Custom order' },
  { value: 'name', label: 'Name (A → Z)' },
  { value: 'name_desc', label: 'Name (Z → A)' },
  { value: 'created', label: 'Date created (newest first)' },
  { value: 'created_asc', label: 'Date created (oldest first)' },
  { value: 'updated', label: 'Last modified (newest first)' },
  { value: 'updated_asc', label: 'Last modified (oldest first)' },
  { value: 'accessed', label: 'Recently opened' },
  { value: 'status', label: 'Status' },
];
const STATUS_ORDER: Record<Status, number> = { in_progress: 0, not_started: 1, completed: 2 };
const byName = (a: Project, b: Project) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
export function sortSubprojects(subs: Project[], sort: SubSort): Project[] {
  const list = [...subs];
  switch (sort) {
    case 'name': return list.sort(byName);
    case 'name_desc': return list.sort((a, b) => byName(b, a));
    case 'created': return list.sort((a, b) => b.created_at.localeCompare(a.created_at));
    case 'created_asc': return list.sort((a, b) => a.created_at.localeCompare(b.created_at));
    case 'updated': return list.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    case 'updated_asc': return list.sort((a, b) => a.updated_at.localeCompare(b.updated_at));
    case 'accessed': return list.sort((a, b) => (b.last_accessed_at || '').localeCompare(a.last_accessed_at || '') || byName(a, b));
    case 'status': return list.sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || byName(a, b));
    default: return list; // already in custom (sort field) order
  }
}

function SubprojectList({ project, subs: custom }: { project: Project; subs: Project[] }) {
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  const mobile = useIsMobile();
  const prefs = usePrefs();
  const sort = (SUB_SORTS.some((o) => o.value === prefs.subprojectSort[project.id]) ? prefs.subprojectSort[project.id] : 'custom') as SubSort;
  const setSort = (v: SubSort) => setPrefs({ subprojectSort: { ...prefs.subprojectSort, [project.id]: v } });
  const [reorder, setReorder] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const subs = reorder ? custom : sortSubprojects(custom, sort);
  const applyOrder = (ids: string[]) => ids.forEach((id, i) => { const p = store.get('projects', id); if (p && p.sort !== i + 1) store.update('projects', id, { sort: i + 1 }); });
  const move = (id: string, dir: -1 | 1) => {
    const ids = custom.map((s) => s.id); const i = ids.indexOf(id); const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]]; applyOrder(ids);
  };
  const drop = (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    const ids = custom.map((s) => s.id).filter((x) => x !== dragId);
    const from = custom.findIndex((s) => s.id === dragId); const to = custom.findIndex((s) => s.id === targetId);
    ids.splice(ids.indexOf(targetId) + (from < to ? 1 : 0), 0, dragId);
    applyOrder(ids);
  };
  const startReorder = () => { setSort('custom'); setReorder(true); };
  const saveAsCustom = () => { applyOrder(subs.map((s) => s.id)); setSort('custom'); toast.success('Saved as your custom order'); };
  const sortLabel = SUB_SORTS.find((o) => o.value === sort)!.label;
  return (
    <>
      <div className="row between gap-8 row-wrap" style={{ marginBottom: 12 }}>
        <h2>Subprojects</h2>
        <div className="row gap-8 row-wrap">
          {subs.length > 1 && !reorder && (
            <Select aria-label="Sort subprojects" value={sort} onChange={(e) => setSort(e.target.value as SubSort)} style={{ width: mobile ? 190 : 240 }}>
              {SUB_SORTS.map((o) => <option key={o.value} value={o.value}>{o.value === 'custom' ? o.label : `Sort: ${o.label}`}</option>)}
            </Select>
          )}
          {subs.length > 1 && (reorder
            ? <Button variant="primary" icon={<CheckCircle2 />} onClick={() => setReorder(false)}>Done</Button>
            : <Button variant="ghost" icon={<ArrowUpDown />} onClick={startReorder}>Reorder</Button>)}
          {!mobile && !reorder && <Button variant="primary" icon={<Plus />} onClick={() => setOpen(true)}>Add subproject</Button>}
        </div>
      </div>
      {subs.length > 1 && !reorder && sort !== 'custom' && (
        <div className="row between gap-8 row-wrap small muted" style={{ marginBottom: 12 }}>
          <span>Sorted by {sortLabel}. Your custom order is still used on the Projects page, the Overview and in prompt packs.</span>
          <Button size="sm" variant="ghost" onClick={saveAsCustom}>Use this as custom order</Button>
        </div>
      )}
      {reorder && <div className="small muted" style={{ marginBottom: 12 }}>{mobile ? 'Use the arrows to move subprojects.' : 'Drag cards, or use the arrows, to set the order.'} The order is saved straight away and used everywhere.</div>}
      {subs.length === 0 ? (
        <Card><EmptyState icon={<Layers />} title="No subprojects yet" action={<Button variant="primary" icon={<Plus />} onClick={() => setOpen(true)}>Add subproject</Button>}>Split {project.name} into focused streams — each subproject has its own prompts, collections, files, outputs, tasks and notes.</EmptyState></Card>
      ) : reorder ? (
        <div className="col gap-8">
          {subs.map((s, i) => (
            <div key={s.id} className={cx('card row gap-12 sub-reorder', dragId === s.id && 'dragging', overId === s.id && 'drop-target')} style={{ padding: '10px 12px' }}
              draggable={!mobile} onDragStart={() => setDragId(s.id)} onDragOver={(e) => { if (dragId) { e.preventDefault(); setOverId(s.id); } }}
              onDragEnd={() => { setDragId(null); setOverId(null); }} onDrop={(e) => { e.preventDefault(); drop(s.id); setDragId(null); setOverId(null); }}>
              {!mobile && <span className="drag-handle" aria-hidden><GripVertical style={{ width: 16 }} /></span>}
              <span className="tiny muted" style={{ width: 20, textAlign: 'right' }}>{i + 1}</span>
              <ProjectIcon project={s} size="sm" />
              <span className="col grow" style={{ minWidth: 0 }}><span className="strong truncate">{s.name}</span><span className="tiny muted">{STATUS_LABEL[s.status]}{s.archived ? ' · Archived' : ''}</span></span>
              <IconButton size="sm" label={`Move ${s.name} up`} icon={<ArrowUp />} disabled={i === 0} onClick={() => move(s.id, -1)} />
              <IconButton size="sm" label={`Move ${s.name} down`} icon={<ArrowDown />} disabled={i === subs.length - 1} onClick={() => move(s.id, 1)} />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cards">
          {subs.map((s) => {
            const c = projectCounts(s.id); const t = taskProgress(s.id);
            return (
              <Link key={s.id} to={`/p/${s.id}`} className="card card-pad col gap-12" style={{ color: 'inherit', textDecoration: 'none' }}>
                <div className="row between"><ProjectIcon project={s} /><span onClick={(e) => e.preventDefault()} className="row"><FavStar on={s.favourite} onToggle={() => store.update('projects', s.id, { favourite: !s.favourite })} /><ProjectMenu project={s} /></span></div>
                <div><div className="row gap-4"><span className="strong truncate">{s.name}</span>{s.archived && <span className="badge">Archived</span>}</div><div className="small muted clamp-2">{s.description || '—'}</div></div>
                <div className="row between"><StatusBadge status={s.status} /><span className="tiny muted">{plural(c.prompts, 'prompt')} · {plural(c.files, 'file')}</span></div>
                <div>{t.total > 0 && <ProgressBar value={t.pct} size="sm" />}<div className="tiny muted mt-4">{t.total > 0 ? `${t.done}/${t.total} tasks · ` : ''}{sort === 'created' || sort === 'created_asc' ? `created ${timeAgo(s.created_at)}` : sort === 'accessed' ? (s.last_accessed_at ? `opened ${timeAgo(s.last_accessed_at)}` : 'not opened yet') : `updated ${timeAgo(s.updated_at)}`}</div></div>
              </Link>
            );
          })}
        </div>
      )}
      {mobile && !reorder && <button className="fab" aria-label="Add subproject" onClick={() => setOpen(true)}><Plus /></button>}
      <ProjectFormModal open={open} onClose={() => setOpen(false)} parentId={project.id} onSaved={(s) => nav(`/p/${s.id}`)} />
    </>
  );
}
