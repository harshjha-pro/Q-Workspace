import { useEffect, useState } from 'react';
import { ArrowDownAZ } from 'lucide-react';
import { Button, Field, Input, Select, Switch, Textarea } from './ui';
import { Modal, toast } from './overlay';
import { store } from '../lib/store';
import { inputListFor, inputUsage } from '../lib/data';
import { cleanInputName, cleanOptions } from '../../shared/variables';
import { INPUT_OPTIONS_MAX, INPUT_OPTION_LEN, type InputList, type VariableMeta } from '../../shared/schema';

/** Options typed in the editor: one per line (a single line with semicolons is split too). */
export function optionsFromText(text: string): string[] {
  let parts = text.split(/\r?\n/);
  if (parts.filter((p) => p.trim()).length === 1 && parts.join('').includes(';')) parts = parts.join('').split(';');
  return cleanOptions(parts.map((p) => p.replace(/^\s*(?:[-*•·]|\d+[.)])\s+/, '')), INPUT_OPTIONS_MAX + 1, INPUT_OPTION_LEN);
}

/** Create or edit an Input Library entry (title + the choices of its drop-down). */
export function InputListModal({ open, onClose, list, defaultName, onSaved }: { open: boolean; onClose: () => void; list?: InputList; defaultName?: string; onSaved?: (l: InputList) => void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [text, setText] = useState('');
  const [allow, setAllow] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    setName(list?.name ?? cleanInputName(defaultName ?? ''));
    setDescription(list?.description ?? '');
    setText((list?.options ?? []).join('\n'));
    setAllow(list?.allow_custom ?? true);
    setErr(null);
  }, [open, list, defaultName]);
  const options = optionsFromText(text);
  const used = name.trim() ? inputUsage(name) : 0;
  const save = () => {
    const n = cleanInputName(name);
    if (!n) { setErr('Give the input a title'); return; }
    if (n.length > 64) { setErr('Keep the title under 64 characters'); return; }
    const clash = inputListFor(n);
    if (clash && clash.id !== list?.id) { setErr(`“${clash.name}” already exists in the Input Library`); return; }
    if (!options.length) { setErr('Add at least one option'); return; }
    if (options.length > INPUT_OPTIONS_MAX) { setErr(`An input can have at most ${INPUT_OPTIONS_MAX} options`); return; }
    const data = { name: n, description: description.trim(), options, allow_custom: allow };
    let saved: InputList;
    if (list) {
      const patch = Object.fromEntries(Object.entries(data).filter(([k, v]) => JSON.stringify((list as any)[k]) !== JSON.stringify(v)));
      if (Object.keys(patch).length) store.update('input_lists', list.id, patch);
      saved = { ...list, ...data };
      toast.success('Input saved');
    } else {
      saved = store.create('input_lists', data);
      toast.success(`“${n}” added to the Input Library`);
    }
    onSaved?.(saved);
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title={list ? `Edit input · ${list.name}` : 'New input'}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>{list ? 'Save changes' : 'Add input'}</Button></>}>
      <form className="col gap-16" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="Input title" required error={err && /title|exists/.test(err) ? err : null}
          hint={used ? `Used by ${used} prompt${used === 1 ? '' : 's'} — they get this drop-down.` : 'Prompts whose input has this title (e.g. {Industry}) show these options as a drop-down. Capital letters do not matter.'}>
          <Input autoFocus value={name} maxLength={80} placeholder="e.g. Industry" onChange={(e) => { setName(e.target.value); setErr(null); }} />
        </Field>
        <Field label="Options" required error={err && /option/i.test(err) ? err : null}
          hint={`One option per line${options.length ? ` · ${options.length} option${options.length === 1 ? '' : 's'}` : ''}. Repeated options are removed.`}
          action={options.length > 1 ? <Button size="sm" variant="ghost" icon={<ArrowDownAZ />} onClick={() => setText([...options].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })).join('\n'))}>Sort A–Z</Button> : undefined}>
          <Textarea rows={8} value={text} onChange={(e) => { setText(e.target.value); setErr(null); }} placeholder={'SaaS\nRetail\nHealthcare\nFinancial services'} />
        </Field>
        <Field label="Help text"><Input value={description} maxLength={500} placeholder="Optional — shown under the input" onChange={(e) => setDescription(e.target.value)} /></Field>
        <Switch checked={allow} onChange={setAllow} label="Allow other values" hint={allow ? 'The drop-down ends with “Other…”, so a value that is not in the list can still be typed.' : 'Only the options in the list can be chosen.'} />
      </form>
    </Modal>
  );
}

const OTHER = '\u0000other';

/** A prompt input that has an Input Library entry: a drop-down of its options (plus “Other…” when allowed). */
export function InputChoice({ id, meta, list, value, onChange }: { id: string; meta: VariableMeta; list: InputList; value: string; onChange: (v: string) => void }) {
  const inList = list.options.includes(value);
  const [other, setOther] = useState(!!value && !inList && list.allow_custom);
  useEffect(() => { if (value && !list.options.includes(value) && list.allow_custom) setOther(true); }, [value, list]);
  const typing = other && list.allow_custom;
  const stray = !list.allow_custom && value && !inList ? value : null; // saved earlier, no longer in the list
  return (
    <div className="col gap-8">
      <Select id={id} value={typing ? OTHER : value}
        onChange={(e) => { const v = e.target.value; if (v === OTHER) { setOther(true); if (inList) onChange(''); } else { setOther(false); onChange(v); } }}>
        <option value="">{meta.required ? 'Choose… (required)' : 'Choose… (optional)'}</option>
        {list.options.map((o) => <option key={o} value={o}>{o}</option>)}
        {stray && <option value={stray}>{stray} (not in the list)</option>}
        {list.allow_custom && <option value={OTHER}>Other — type a value…</option>}
      </Select>
      {typing && <Input aria-label={`Other value for ${meta.name}`} value={value} placeholder="Type a value" onChange={(e) => onChange(e.target.value)} autoFocus={!value} />}
    </div>
  );
}
