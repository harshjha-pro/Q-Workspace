import type { FastifyInstance } from 'fastify';
import Papa from 'papaparse';
import { q, uuid, UUID_RE, getRow, insertRow, now } from './db';
import { createRecord, updateRecord } from './sync';
import { logActivity } from './activity';
import { assembleUpload } from './files';
import fsp from 'node:fs/promises';
import { detectVariables, cleanInputName, cleanOptions, inputKey } from '../shared/variables';
import { normCode, PROMPT_CODE_RE } from '../shared/codes';
import { INPUT_OPTIONS_MAX, INPUT_OPTION_LEN } from '../shared/schema';

type PType = 'mandatory' | 'optional';
interface RawRec { ref?: unknown; title?: unknown; content?: unknown; type?: unknown; description?: unknown; tags?: unknown; collection?: unknown; sequence?: unknown; variables?: unknown; inputs?: unknown }
export interface PreviewInput { name: string; required: boolean; description?: string; declared?: boolean; options?: string[]; allowCustom?: boolean | null }
export interface PreviewRow {
  row: number; title: string; content: string; type: PType; typeFromFile: boolean; description: string; tags: string[];
  collection: string; sequence: number | null; variables: PreviewInput[];
  /** Prompt ID as written in the file (P01, PRAA01, …; empty when not given). */
  ref: string;
  /** 'existing' = the Prompt ID belongs to a prompt that is already in the destination (update or skip). */
  status: 'ok' | 'error' | 'duplicate' | 'existing'; errors: string[]; warnings: string[]; duplicateOf?: string;
  existingId?: string; existingTitle?: string;
}
/** One row of the "Inputs" sheet. */
interface RawInput { row: number; refs: string[]; name: unknown; required: unknown; description: unknown; options: string[]; allow: unknown }

const ALIASES: Record<keyof RawRec, string[]> = {
  ref: ['promptid', 'id', 'promptcode', 'code', 'ref', 'templateid', 'promptref'],
  title: ['prompttitle', 'title', 'name', 'promptname'],
  content: ['promptcontent', 'content', 'prompt', 'text', 'body', 'prompttext'],
  type: ['prompttype', 'type', 'classification', 'class'],
  description: ['description', 'desc', 'purpose'],
  tags: ['tags', 'tag', 'labels'],
  collection: ['collection', 'collectionname', 'workflow'],
  sequence: ['sequence', 'sequencenumber', 'seq', 'order', 'step', 'sequenceno'],
  variables: ['variables', 'vars', 'variable'],
  inputs: ['inputs', 'inputtitles', 'inputnames', 'fields'],
};
const norm = (h: string) => h.toLowerCase().replace(/[^a-z0-9]/g, '');
/** "Input 1 Title", "Input 2", "Input Title 3", "Input 1 Name" → numbered input columns. */
const INPUT_COL = /^(?:input|field|variable)(?:title|name)?(\d{1,2})(?:title|name)?$/;
function inputColumns(headers: string[]) {
  return headers.map((h, i) => ({ i, m: norm(h).match(INPUT_COL) })).filter((x) => x.m).sort((a, b) => Number(a.m![1]) - Number(b.m![1])).map((x) => x.i);
}
function mapHeaders(headers: string[]) {
  const map: Partial<Record<keyof RawRec, number>> = {};
  headers.forEach((h, i) => {
    const n = norm(h);
    if (INPUT_COL.test(n)) return;
    for (const [k, list] of Object.entries(ALIASES) as [keyof RawRec, string[]][]) if (list.includes(n) && map[k] === undefined) map[k] = i;
  });
  return map;
}

/** The one import template (Excel): a "Prompts" sheet and an "Inputs" sheet joined by Prompt ID. */
export const TEMPLATE_HEADERS = ['Prompt ID', 'Prompt Title', 'Prompt Content', 'Prompt Type', 'Description', 'Tags', 'Collection', 'Sequence'];
export const TEMPLATE_INPUT_HEADERS = ['Prompt ID', 'Input Title', 'Required', 'Description', 'Options', 'Allow Other Value'];
export const TEMPLATE_FILE = 'prompt-import-template.xlsx';
const TEMPLATE_SAMPLE = [
  ['P01', 'Market Research', 'Conduct detailed market research for {Company name} in the {Industry} industry. Cover market size, growth and key customer segments.', 'Mandatory', 'Market analysis', 'research,market', 'Business Research', 1],
  ['P02', 'Competitor Analysis', 'Identify and compare the five most important competitors of {Company name}. Summarise each in a table.', 'Mandatory', 'Competitor research', 'competitors,research', 'Business Research', 2],
  ['P03', 'SWOT Analysis', 'Prepare a SWOT analysis for {Company name}.\nInclude:\n- Strengths\n- Weaknesses\n- Opportunities\n- Threats', 'Optional', 'Strategic analysis', 'strategy,swot', 'Business Research', 3],
];
const TEMPLATE_INPUT_SAMPLE = [
  ['P01', 'Company name', 'Yes', 'Legal or brand name', '', ''],
  ['P01', 'Industry', 'Yes', '', 'SaaS\nRetail\nHealthcare\nFinancial services', 'Yes'],
  ['P01', 'Region', 'No', 'Leave empty for a global view', 'North America; Europe; Asia Pacific', 'Yes'],
  ['P02', 'Company name', 'Yes', '', '', ''],
  ['P03', 'Company name', 'Yes', '', '', ''],
  ['P03', 'Time horizon', 'No', '', '1 year; 3 years; 5 years', 'No'],
];

function styleSheet(ws: any, widths: number[]) {
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF000000' } };
  widths.forEach((w, i) => { const c = ws.getColumn(i + 1); c.width = w; c.alignment = { wrapText: true, vertical: 'top' }; });
  ws.views = [{ state: 'frozen', ySplit: 1 }];
}

/** Write the Prompts + Inputs workbook (the import template, and the project export which can be re-imported). */
export async function promptWorkbook(prompts: unknown[][], inputs: unknown[][], help: string[]): Promise<Buffer> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Prompts');
  ws.addRow(TEMPLATE_HEADERS);
  prompts.forEach((r) => ws.addRow(r));
  styleSheet(ws, [12, 28, 70, 14, 24, 20, 20, 10]);
  (ws as any).dataValidations?.add?.('D2:D5000', { type: 'list', allowBlank: true, formulae: ['"Mandatory,Optional"'] });
  const wi = wb.addWorksheet('Inputs');
  wi.addRow(TEMPLATE_INPUT_HEADERS);
  inputs.forEach((r) => wi.addRow(r));
  styleSheet(wi, [14, 26, 11, 36, 44, 18]);
  (wi as any).dataValidations?.add?.('C2:C20000', { type: 'list', allowBlank: true, formulae: ['"Yes,No"'] });
  (wi as any).dataValidations?.add?.('F2:F20000', { type: 'list', allowBlank: true, formulae: ['"Yes,No"'] });
  const hs = wb.addWorksheet('How to use');
  help.forEach((l) => hs.addRow([l]));
  hs.getColumn(1).width = 120;
  return Buffer.from(await wb.xlsx.writeBuffer());
}

export const TEMPLATE_HELP = [
  'PROMPTS sheet: one prompt per row. Keep the header row. Delete the example rows.',
  'Required: Prompt Title and Prompt Content. Every other column can be left empty. Line breaks inside a cell are kept.',
  'Prompt ID: a short reference of your choice for each NEW prompt, e.g. P01, P02, P03. It links the prompt to its rows on the Inputs sheet. The app gives every imported prompt its permanent ID (e.g. PRAA01 = prompt 01 of project AA).',
  'To update a prompt that is already in the app, put its permanent ID (e.g. PRAA01) in Prompt ID. During import you choose to update it (a new version is saved) or skip it.',
  'To fill an input inside the text, write its title in braces, e.g. {Company name}. Inputs not written in the text are added at the end of the completed prompt.',
  'Prompt Type: Mandatory or Optional. Leave blank to use the default you choose during import.',
  'Tags: separate with commas. Collection: prompts with the same collection name are grouped into a workflow. Sequence: a whole number setting the order inside the collection.',
  '',
  'INPUTS sheet: one input per row. Prompt ID says which prompt it belongs to (the same reference as on the Prompts sheet). Several prompts can share an input: add one row per prompt, or list several Prompt IDs separated by commas.',
  'Input Title: e.g. "Company name". Use the same title as {Company name} in the prompt text.',
  'Required: Yes or No (empty = Yes).',
  'Description: optional help text shown under the input.',
  'Options (optional): the choices of a drop-down, one per line inside the cell (Alt+Enter, or Ctrl+Option+Enter on a Mac) or separated by semicolons ( ; ). They are saved to your Input Library and the input is linked to them.',
  'Allow Other Value: Yes lets you type a value that is not in the list; No limits the input to the list (empty = Yes).',
  'Each input gets a permanent ID after import, e.g. PRAA01@I01 (input 01 of prompt PRAA01).',
  '',
  'Existing prompts are never overwritten without your choice. Duplicates are shown for review before import.',
];

async function buildTemplate(): Promise<{ body: Buffer; mime: string; name: string }> {
  return { body: await promptWorkbook(TEMPLATE_SAMPLE, TEMPLATE_INPUT_SAMPLE, TEMPLATE_HELP), mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', name: TEMPLATE_FILE };
}

// ---------- Inputs sheet ----------
const INPUT_SHEET_HEADERS: Record<'refs' | 'name' | 'required' | 'description' | 'options' | 'allow', string[]> = {
  refs: ['promptid', 'promptids', 'prompt', 'promptcode', 'linktopromptids', 'linktoprompts', 'linkedprompts', 'prompts', 'promptref', 'id'],
  name: ['inputtitle', 'input', 'inputname', 'title', 'name', 'field', 'variable'],
  required: ['required', 'mandatory', 'isrequired'],
  description: ['description', 'helptext', 'help', 'hint', 'notes'],
  options: ['options', 'values', 'choices', 'dropdownoptions', 'dropdownvalues', 'dropdown', 'list'],
  allow: ['allowothervalue', 'allowothervalues', 'allowother', 'allowcustom', 'allowcustomvalue'],
};
export const splitRefs = (v: unknown) => String(v ?? '').split(/[\s,;|]+/).map(normCode).filter(Boolean);
const splitOptionCell = (v: unknown) => String(v ?? '').split(/\r?\n|;|\|/).map((x) => x.replace(/^\s*(?:[-*•·]|\d+[.)])\s+/, '').trim()).filter(Boolean);
export function yesNo(v: unknown): boolean | null {
  const t = String(v ?? '').trim().toLowerCase();
  if (!t) return null;
  if (/^(y|yes|true|1|required|mandatory|allow|allowed|on)$/.test(t)) return true;
  if (/^(n|no|false|0|optional|off)$/.test(t)) return false;
  return null;
}

/** Rows of an Inputs sheet (null when the rows do not look like one). */
function inputSheet(rows: unknown[][]): RawInput[] | null {
  const idx = rows.findIndex((r) => r.some((c) => String(c ?? '').trim()));
  if (idx < 0) return null;
  const headers = rows[idx].map((c) => norm(String(c ?? '')));
  const col: Partial<Record<keyof typeof INPUT_SHEET_HEADERS, number>> = {};
  for (const [k, names] of Object.entries(INPUT_SHEET_HEADERS) as [keyof typeof INPUT_SHEET_HEADERS, string[]][]) {
    const i = headers.findIndex((h) => names.includes(h));
    if (i >= 0) col[k] = i;
  }
  if (col.refs === undefined || col.name === undefined || headers.includes('promptcontent')) return null;
  const out: RawInput[] = [];
  rows.slice(idx + 1).forEach((r, i) => {
    if (!r.some((c) => String(c ?? '').trim())) return;
    const g = (k: keyof typeof INPUT_SHEET_HEADERS) => (col[k] !== undefined ? r[col[k]!] : '');
    out.push({ row: idx + i + 2, refs: splitRefs(g('refs')), name: g('name'), required: g('required'), description: g('description'), options: splitOptionCell(g('options')), allow: g('allow') });
  });
  return out;
}

// ---------- Parsing ----------
function fromTable(rows: unknown[][]): { recs: RawRec[]; structure: string[] } {
  const nonEmpty = rows.filter((r) => r.some((c) => String(c ?? '').trim()));
  if (!nonEmpty.length) return { recs: [], structure: ['The file has no rows.'] };
  const headers = nonEmpty[0].map((c) => String(c ?? ''));
  const map = mapHeaders(headers);
  if (map.title === undefined || map.content === undefined) {
    return { recs: [], structure: [`Missing required columns. Expected "Prompt Title" and "Prompt Content" in the first row; found: ${headers.filter(Boolean).join(', ') || 'nothing'}.`] };
  }
  const inCols = inputColumns(headers);
  const recs = nonEmpty.slice(1).map((r) => {
    const o: RawRec = {};
    for (const [k, i] of Object.entries(map) as [keyof RawRec, number][]) o[k] = r[i];
    if (inCols.length) o.inputs = [...splitList(o.inputs), ...inCols.map((i) => String(r[i] ?? '').trim()).filter(Boolean)];
    return o;
  });
  return { recs, structure: [] };
}

/** Every sheet of an .xlsx file as rows of cell text (null when the file is not a readable workbook). */
export async function readWorkbook(buf: Buffer): Promise<{ name: string; rows: unknown[][] }[] | null> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  try { await wb.xlsx.load(buf as any); } catch { return null; }
  return wb.worksheets.map((ws) => {
    const rows: unknown[][] = [];
    ws.eachRow({ includeEmpty: false }, (row: any) => {
      rows.push(Array.from((row.values as unknown[]).slice(1), (v: any) => {
        if (v == null) return '';
        if (typeof v === 'object') return v.richText ? v.richText.map((r: any) => r.text).join('') : v.text ?? v.result ?? (v instanceof Date ? v.toISOString() : '');
        return v;
      }));
    });
    return { name: ws.name, rows };
  });
}

async function parseXlsx(buf: Buffer) {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  try { await wb.xlsx.load(buf as any); } catch { return { recs: [], structure: ['This is not a valid Excel (.xlsx) file.'] }; }
  if (!wb.worksheets.length) return { recs: [], structure: ['The workbook has no sheets.'] };
  const read = (ws: any) => {
    const rows: unknown[][] = [];
    ws.eachRow({ includeEmpty: false }, (row: any) => {
      rows.push((row.values as unknown[]).slice(1).map((v: any) => {
        if (v == null) return '';
        if (typeof v === 'object') return v.richText ? v.richText.map((r: any) => r.text).join('') : v.text ?? v.result ?? (v instanceof Date ? v.toISOString() : '');
        return v;
      }));
    });
    return rows;
  };
  // Prefer the "Prompts" sheet, otherwise the first sheet that has Prompt Title + Prompt Content columns
  // (AI tools sometimes rename or reorder sheets).
  const sheets = [wb.getWorksheet('Prompts'), ...wb.worksheets].filter(Boolean);
  let rows: unknown[][] = read(sheets[0]);
  for (const ws of sheets) {
    const r = read(ws);
    const head = r.find((x) => x.some((c) => String(c ?? '').trim()));
    const m = mapHeaders((head ?? []).map((c) => String(c ?? '')));
    if (m.title !== undefined && m.content !== undefined) { rows = r; break; }
  }
  // The inputs: the "Inputs" sheet, otherwise any sheet with Prompt ID + Input Title columns.
  let inputs: RawInput[] = [];
  for (const ws of [wb.getWorksheet('Inputs'), ...wb.worksheets].filter(Boolean)) {
    const found = inputSheet(read(ws));
    if (found) { inputs = found; break; }
  }
  return { ...fromTable(rows), inputs };
}

function parseJson(text: string): { recs: RawRec[]; structure: string[]; inputs?: RawInput[] } {
  let data: any;
  try { data = JSON.parse(text.replace(/^﻿/, '')); } catch (e) { return { recs: [], structure: [`Invalid JSON: ${(e as Error).message}`] }; }
  const list = Array.isArray(data) ? data : Array.isArray(data?.prompts) ? data.prompts : null;
  if (!list) return { recs: [], structure: ['JSON must be an array of prompts or an object with a "prompts" array.'] };
  const recs: RawRec[] = list.map((p: any) => {
    if (!p || typeof p !== 'object') return {};
    const g = (...keys: string[]) => { for (const k of Object.keys(p)) if (keys.includes(norm(k))) return p[k]; return undefined; };
    const numbered = Object.keys(p).map((k) => ({ k, m: norm(k).match(INPUT_COL) })).filter((x) => x.m).sort((a, b) => Number(a.m![1]) - Number(b.m![1])).map((x) => p[x.k]);
    const listed = g(...ALIASES.inputs);
    const inputs = [...(Array.isArray(listed) ? listed : listed != null ? [listed] : []), ...numbered];
    return { ref: g(...ALIASES.ref), title: g(...ALIASES.title), content: g(...ALIASES.content), type: g(...ALIASES.type), description: g(...ALIASES.description), tags: g(...ALIASES.tags), collection: g(...ALIASES.collection), sequence: g(...ALIASES.sequence), variables: g(...ALIASES.variables), inputs };
  });
  return { recs, structure: [] };
}

function parseCsv(text: string, delimiter?: string) {
  const r = Papa.parse<string[]>(text.replace(/^﻿/, ''), { skipEmptyLines: 'greedy', delimiter });
  if (r.errors.length && !r.data.length) return { recs: [], structure: [`Could not read the CSV: ${r.errors[0].message}`] };
  const out = fromTable(r.data);
  const bad = r.errors.filter((e) => e.type === 'Quotes');
  if (bad.length) out.structure.push(`Row ${bad[0].row! + 1}: unclosed quotes. Wrap content containing commas or line breaks in double quotes.`);
  return out;
}

/** Pasted text: spreadsheet copy (tab separated) or blocks separated by '---'. */
function parsePaste(text: string) {
  let t = text.replace(/\r\n?/g, '\n').trim();
  // AI answers often wrap the result in a ``` code block, sometimes with a sentence around it.
  const fence = t.match(/```[a-zA-Z]*\n([\s\S]*?)\n```/);
  if (fence) t = fence[1].trim();
  if (!t) return { recs: [], structure: ['Paste at least one prompt.'] };
  if (/^[[{]/.test(t)) return parseJson(t);
  const firstLine = t.split('\n')[0];
  if (!firstLine.includes('\t') && /,|;/.test(firstLine)) {
    const delim = firstLine.split(';').length > firstLine.split(',').length ? ';' : ',';
    const hm = mapHeaders(Papa.parse<string[]>(firstLine, { delimiter: delim }).data[0] || []);
    if (hm.title !== undefined && hm.content !== undefined) return parseCsv(t, delim);
  }
  if (firstLine.includes('\t')) {
    const r = Papa.parse<string[]>(t, { delimiter: '\t', skipEmptyLines: 'greedy' });
    const map = mapHeaders(r.data[0] || []);
    if (map.title !== undefined && map.content !== undefined) return fromTable(r.data);
    return { recs: r.data.map((row) => ({ title: row[0], content: row.slice(1).join('\t') })), structure: [] };
  }
  const blocks = t.split(/\n\s*-{3,}\s*\n/).map((b) => b.trim()).filter(Boolean);
  return {
    recs: blocks.map((b) => {
      const lines = b.split('\n');
      const title = lines[0].replace(/^#+\s*/, '').replace(/^title\s*:\s*/i, '').trim();
      return { title, content: lines.slice(1).join('\n').replace(/^content\s*:\s*/i, '').trim() };
    }),
    structure: [],
  };
}

// ---------- Validation ----------
const normText = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const splitList = (v: unknown): string[] => Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : String(v ?? '').split(/[,;]/).map((x) => x.trim()).filter(Boolean);

async function validate(recs: RawRec[], defaultType: PType, destination: 'library' | 'project', projectId: string | null, inputs: RawInput[] = [], notices: string[] = []): Promise<PreviewRow[]> {
  const existing = destination === 'library'
    ? await q.all<{ id: string; code: string | null; title: string; content: string }>(`SELECT id, code, title, content FROM templates WHERE deleted=0`)
    : await q.all<{ id: string; code: string | null; title: string; content: string }>(`SELECT id, code, title, content FROM prompts WHERE project_id=? AND deleted=0`, projectId);
  const exTitles = new Map(existing.map((e) => [normText(e.title), e]));
  const exContent = new Map(existing.map((e) => [normText(e.content), e]));
  const exByCode = new Map(existing.filter((e) => e.code).map((e) => [e.code!, e]));
  // Attach the Inputs sheet rows to their prompts by Prompt ID.
  const recRefs = recs.slice(0, 5000).map((r) => normCode(r.ref));
  const firstByRef = new Map<string, number>();
  recRefs.forEach((ref, i) => { if (ref && !firstByRef.has(ref)) firstByRef.set(ref, i); });
  const extraInputs = new Map<number, unknown[]>();
  const unknownRefs = new Map<string, number[]>();
  for (const inp of inputs) {
    if (!inp.refs.length) { notices.push(`Inputs sheet row ${inp.row}: Prompt ID is empty, so the input was not added to any prompt.`); continue; }
    for (const ref of inp.refs) {
      const i = firstByRef.get(ref);
      if (i === undefined) { unknownRefs.set(ref, [...(unknownRefs.get(ref) ?? []), inp.row]); continue; }
      extraInputs.set(i, [...(extraInputs.get(i) ?? []), { title: inp.name, required: yesNo(inp.required) ?? true, requiredRaw: inp.required, description: inp.description, options: inp.options, allow: inp.allow, sheetRow: inp.row }]);
    }
  }
  for (const [ref, rows] of unknownRefs) notices.push(`Inputs sheet row${rows.length > 1 ? 's' : ''} ${rows.slice(0, 5).join(', ')}${rows.length > 5 ? ' …' : ''}: Prompt ID "${ref}" is not on the Prompts sheet, so ${rows.length > 1 ? 'these inputs were' : 'this input was'} not added. (To add inputs to prompts already in the app, use Input Library → Bulk import.)`);
  const seenTitles = new Map<string, number>();
  const seenContent = new Map<string, number>();
  const seqSeen = new Map<string, Set<number>>();
  return recs.slice(0, 5000).map((r, i) => {
    const row = i + 2; // header is row 1
    const errors: string[] = []; const warnings: string[] = [];
    const ref = recRefs[i];
    if (ref && firstByRef.get(ref) !== i) warnings.push(`Prompt ID "${ref}" is also used on row ${firstByRef.get(ref)! + 2}; its inputs from the Inputs sheet go to that row`);
    if (ref.length > 40) errors.push('Prompt ID is longer than 40 characters');
    const match = ref ? exByCode.get(ref) : undefined;
    if (ref && !match && PROMPT_CODE_RE.test(ref)) warnings.push(`Prompt ID ${ref} is not in this ${destination === 'library' ? 'library' : 'project'}; it will be imported as a new prompt with a new ID`);
    const title = String(r.title ?? '').replace(/\r\n?/g, '\n').trim();
    const content = String(r.content ?? '').replace(/\r\n?/g, '\n').replace(/^\n+|\s+$/g, '');
    if (!title) errors.push('Missing prompt title');
    else if (title.length > 300) errors.push('Prompt title is longer than 300 characters');
    if (!content.trim()) errors.push('Empty prompt content');
    let type = defaultType; let typeFromFile = false;
    const rawType = String(r.type ?? '').trim().toLowerCase();
    if (rawType) {
      if (['mandatory', 'm', 'required'].includes(rawType)) { type = 'mandatory'; typeFromFile = true; }
      else if (['optional', 'o'].includes(rawType)) { type = 'optional'; typeFromFile = true; }
      else errors.push(`Invalid classification "${String(r.type)}" (use Mandatory or Optional)`);
    }
    const collection = String(r.collection ?? '').trim().slice(0, 200);
    let sequence: number | null = null;
    const rawSeq = String(r.sequence ?? '').trim();
    if (rawSeq) {
      const n = Number(rawSeq);
      if (!Number.isInteger(n) || n < 1 || n > 100000) errors.push(`Incorrect sequence "${rawSeq}" (use a whole number from 1)`);
      else {
        sequence = n;
        const key = collection.toLowerCase();
        const set = seqSeen.get(key) ?? new Set<number>();
        if (set.has(n)) warnings.push(`Sequence ${n} is used more than once${collection ? ` in "${collection}"` : ''}; row order will break the tie`);
        set.add(n); seqSeen.set(key, set);
      }
    }
    const detected = detectVariables(content);
    const k = (x: string) => x.trim().toLowerCase().replace(/\s+/g, ' ');
    const listed = splitList(r.variables).map((v) => v.replace(/^\{|\}$/g, ''));
    const declared: PreviewRow['variables'] = [];
    for (const raw of [...(Array.isArray(r.inputs) ? r.inputs : splitList(r.inputs)), ...(extraInputs.get(i) ?? [])]) {
      const item = raw && typeof raw === 'object' ? raw as any : { title: raw };
      const at = item.sheetRow ? `Inputs sheet row ${item.sheetRow}: ` : '';
      const rawTitle = String(item.title ?? item.name ?? '').trim();
      const name = cleanInputName(rawTitle).slice(0, 64);
      if (!name) { if (item.sheetRow) warnings.push(`${at}Input Title is missing`); continue; }
      const optional = rawTitle.endsWith('?') || item.required === false || yesNo(item.required) === false;
      if (!name) continue;
      if (item.requiredRaw !== undefined && String(item.requiredRaw).trim() && yesNo(item.requiredRaw) === null) warnings.push(`${at}Required should be Yes or No (got "${String(item.requiredRaw).slice(0, 20)}"); used Yes`);
      const rawOptions = Array.isArray(item.options) ? item.options.map(String) : splitOptionCell(item.options);
      let options = cleanOptions(rawOptions, INPUT_OPTIONS_MAX, INPUT_OPTION_LEN);
      if (rawOptions.length > INPUT_OPTIONS_MAX) warnings.push(`${at}"${name}" keeps only the first ${INPUT_OPTIONS_MAX} options`);
      const allowRaw = item.allow ?? item.allowCustom ?? item.allow_other_value;
      const allowCustom = typeof allowRaw === 'boolean' ? allowRaw : yesNo(allowRaw);
      if (allowRaw != null && String(allowRaw).trim() && allowCustom === null) warnings.push(`${at}Allow Other Value should be Yes or No (got "${String(allowRaw).slice(0, 20)}")`);
      const description = String(item.description ?? '').trim().slice(0, 500);
      const prev = declared.find((d) => k(d.name) === k(name));
      if (prev) {
        // Listed twice (e.g. an "Input N Title" column and the Inputs sheet): combine.
        if (options.length) prev.options = cleanOptions([...(prev.options ?? []), ...options], INPUT_OPTIONS_MAX, INPUT_OPTION_LEN);
        if (description && !prev.description) prev.description = description;
        if (item.sheetRow) prev.required = !optional;
        if (allowCustom !== null) prev.allowCustom = allowCustom;
        continue;
      }
      if (!options.length) options = [];
      declared.push({ name, required: !optional, description, declared: true, ...(options.length ? { options, allowCustom } : {}) });
    }
    if (declared.length > 50) { warnings.push('Only the first 50 inputs are kept'); declared.length = 50; }
    const variables = [
      ...declared,
      ...detected.filter((n) => !declared.some((d) => k(d.name) === k(n))).map((name) => ({ name, required: !listed.some((l) => k(l) === k(name) + '?'), description: '', declared: false })),
    ];
    for (const l of listed) { const n = l.replace(/\?$/, ''); if (n && !detected.some((d) => k(d) === k(n)) && !declared.some((d) => k(d.name) === k(n))) warnings.push(`Variable "${n}" is listed but not used in the content`); }
    const tags = splitList(r.tags).slice(0, 50).map((t) => t.slice(0, 50));
    let status: PreviewRow['status'] = errors.length ? 'error' : 'ok';
    let duplicateOf: string | undefined;
    if (!errors.length && match) status = 'existing';
    if (!errors.length) {
      const nt = normText(title), nc = normText(content);
      const other = (e?: { id: string }) => !!e && e.id !== match?.id;
      if (other(exTitles.get(nt))) duplicateOf = `Same title as existing “${exTitles.get(nt)!.title}”${exTitles.get(nt)!.code ? ` (${exTitles.get(nt)!.code})` : ''}`;
      else if (other(exContent.get(nc))) duplicateOf = `Same content as existing “${exContent.get(nc)!.title}”${exContent.get(nc)!.code ? ` (${exContent.get(nc)!.code})` : ''}`;
      else if (seenTitles.has(nt)) duplicateOf = `Same title as row ${seenTitles.get(nt)} in this file`;
      else if (seenContent.has(nc)) duplicateOf = `Same content as row ${seenContent.get(nc)} in this file`;
      if (duplicateOf && status === 'existing') { warnings.push(duplicateOf); duplicateOf = undefined; }
      if (duplicateOf) status = 'duplicate';
      if (!seenTitles.has(nt)) seenTitles.set(nt, row);
      if (!seenContent.has(nc)) seenContent.set(nc, row);
    }
    return { row, ref, title, content, type, typeFromFile, description: String(r.description ?? '').trim().slice(0, 5000), tags, collection, sequence, variables, status, errors, warnings, duplicateOf, ...(match && status === 'existing' ? { existingId: match.id, existingTitle: match.title } : {}) };
  });
}

/**
 * Inputs that come with drop-down options are saved to the Input Library (one entry per title,
 * shared by every prompt) and linked to it. Options of an existing entry are extended, never removed.
 */
export async function inputListLinker() {
  const byKey = new Map<string, { id: string; options: string[]; allow_custom: boolean; description: string }>();
  for (const l of await q.all<any>(`SELECT id, name, options, allow_custom, description FROM input_lists WHERE deleted=0`)) {
    byKey.set(inputKey(l.name), { id: l.id, options: (() => { try { return JSON.parse(l.options || '[]'); } catch { return []; } })(), allow_custom: !!Number(l.allow_custom), description: l.description || '' });
  }
  let created = 0, extended = 0;
  return {
    async link(vars: PreviewInput[]) {
      const out: { name: string; required: boolean; description?: string; declared?: boolean; list_id?: string }[] = [];
      for (const v of vars) {
        const { options, allowCustom, ...meta } = v;
        if (options?.length) {
          const key = inputKey(v.name);
          const cur = byKey.get(key);
          if (cur) {
            const merged = cleanOptions([...cur.options, ...options], INPUT_OPTIONS_MAX, INPUT_OPTION_LEN);
            const patch: Record<string, unknown> = {};
            if (merged.length !== cur.options.length) patch.options = merged;
            if (allowCustom != null && allowCustom !== cur.allow_custom) patch.allow_custom = allowCustom;
            if (Object.keys(patch).length) { await updateRecord('input_lists', cur.id, patch); extended++; Object.assign(cur, patch); }
            out.push({ ...meta, list_id: cur.id });
          } else {
            const id = uuid();
            await createRecord('input_lists', id, { name: v.name, description: v.description || '', options, allow_custom: allowCustom ?? true }, { silent: true });
            byKey.set(key, { id, options, allow_custom: allowCustom ?? true, description: v.description || '' });
            created++;
            out.push({ ...meta, list_id: id });
          }
        } else out.push(meta);
      }
      return out;
    },
    summary: () => ({ created, extended }),
  };
}

// ---------- Routes ----------
export async function importRoutes(app: FastifyInstance) {
  app.get('/api/import/template', async (req, reply) => {
    const t = await buildTemplate();
    reply.header('Content-Type', t.mime).header('Content-Disposition', `attachment; filename="${t.name}"`).header('Cache-Control', 'no-store');
    return reply.send(t.body);
  });

  app.post('/api/import/preview', { bodyLimit: 12 * 1024 * 1024 }, async (req, reply) => {
    let fields: Record<string, string> = {};
    let parsed: { recs: RawRec[]; structure: string[]; inputs?: RawInput[] };
    let filename = 'Pasted prompts';
    let format = 'paste';
    if (req.isMultipart()) {
      const part = await req.file({ limits: { fileSize: 10 * 1024 * 1024, files: 1 } });
      if (!part) return reply.code(400).send({ error: 'No file received' });
      fields = Object.fromEntries(Object.entries(part.fields).filter(([, v]: any) => v?.type === 'field').map(([k, v]: any) => [k, String(v.value)]));
      const buf = await part.toBuffer();
      if (part.file.truncated) return reply.code(413).send({ error: 'Import files are limited to 10 MB.' });
      filename = part.filename.replace(/[\u0000-\u001f]/g, '').slice(0, 200);
      const ext = (filename.split('.').pop() || '').toLowerCase();
      format = ext;
      if (ext === 'xlsx') parsed = await parseXlsx(buf);
      else return reply.code(415).send({ error: 'Upload the filled Excel template (.xlsx). In Excel or Google Sheets use File → Download / Save As → Excel Workbook (.xlsx).' });
    } else if ((req.body as any)?.upload_id) {
      // File sent in parts (platforms that cap request size).
      fields = req.body as Record<string, string>;
      if (!UUID_RE.test(String(fields.upload_id))) return reply.code(400).send({ error: 'Invalid upload' });
      const a = await assembleUpload(String(fields.upload_id), Number(fields.parts), 25 * 1024 * 1024);
      try {
        filename = String(fields.filename || 'import').replace(/[\u0000-\u001f]/g, '').slice(0, 200);
        const ext = (filename.split('.').pop() || '').toLowerCase();
        format = ext;
        const buf = await fsp.readFile(a.file);
        if (ext === 'xlsx') parsed = await parseXlsx(buf);
        else return reply.code(415).send({ error: 'Upload the filled Excel template (.xlsx). In Excel or Google Sheets use File → Download / Save As → Excel Workbook (.xlsx).' });
      } finally { await fsp.rm(a.file, { force: true }); }
    } else {
      fields = (req.body as Record<string, string>) || {};
      parsed = parsePaste(String(fields.paste || '').slice(0, 2_000_000));
    }
    const destination = fields.destination === 'library' ? 'library' : 'project';
    const projectId = destination === 'project' ? fields.project_id : null;
    if (destination === 'project') {
      const p = projectId && UUID_RE.test(projectId) ? await getRow<any>('projects', projectId) : null;
      if (!p || p.deleted) return reply.code(400).send({ error: 'Choose a project or subproject to import into.' });
    }
    const defaultType: PType = fields.default_type === 'mandatory' ? 'mandatory' : 'optional';
    const notices: string[] = [];
    const rows = parsed.structure.length && !parsed.recs.length ? [] : await validate(parsed.recs, defaultType, destination, projectId, parsed.inputs, notices);
    if (!parsed.structure.length && !rows.length) parsed.structure.push('No prompts were found in the file.');
    if (parsed.recs.length > 5000) parsed.structure.push(`Only the first 5,000 of ${parsed.recs.length} records are shown.`);
    const id = uuid();
    await q.run(`DELETE FROM import_previews WHERE created_at < ?`, Date.now() - 24 * 3600_000);
    await q.run(`INSERT INTO import_previews (id, payload, created_at) VALUES (?,?,?)`, id, JSON.stringify({ rows, destination, projectId, defaultType, filename, format }), Date.now());
    const summary = { total: rows.length, valid: rows.filter((r) => r.status === 'ok').length, duplicates: rows.filter((r) => r.status === 'duplicate').length, existing: rows.filter((r) => r.status === 'existing').length, errors: rows.filter((r) => r.status === 'error').length, inputs: rows.reduce((n, r) => n + r.variables.length, 0) };
    return { previewId: id, filename, format, destination, projectId, defaultType, structureErrors: parsed.structure, notices, rows, summary };
  });

  app.post('/api/import/commit', async (req, reply) => {
    const body = req.body as { previewId: string; decisions?: Record<string, 'import' | 'skip' | 'rename' | 'update'>; renames?: Record<string, string>; overrides?: Record<string, { type?: PType }> };
    const p = await q.get<{ payload: string }>(`SELECT payload FROM import_previews WHERE id=?`, body.previewId);
    if (!p) return reply.code(410).send({ error: 'This preview has expired. Upload the file again.' });
    const { rows, destination, projectId, defaultType, filename, format } = JSON.parse(p.payload) as { rows: PreviewRow[]; destination: 'library' | 'project'; projectId: string | null; defaultType: PType; filename: string; format: string };
    const decisions = body.decisions || {}; const renames = body.renames || {}; const overrides = body.overrides || {};
    const jobId = uuid();
    const result = await q.tx(async () => {
      let imported = 0, skipped = 0, failed = 0, duplicates = 0, updated = 0;
      const codes: { row: number; ref: string; code: string | null; title: string; action: 'created' | 'updated' }[] = [];
      const lists = await inputListLinker();
      const records: { row: number; status: string; title: string; reason: string; prompt_id: string | null; raw: string }[] = [];
      const collCache = new Map<string, string>();
      const stepsToAdd: { coll: string; promptId: string; seq: number | null; row: number }[] = [];
      const ordered = [...rows].sort((a, b) => (a.sequence ?? 1e9) - (b.sequence ?? 1e9) || a.row - b.row);
      for (const r of ordered) {
        const raw = JSON.stringify({ title: r.title, content: r.content.slice(0, 2000) });
        if (r.status === 'error') { failed++; records.push({ row: r.row, status: 'failed', title: r.title, reason: r.errors.join('; '), prompt_id: null, raw }); continue; }
        const d = decisions[r.row] ?? (r.status === 'duplicate' || r.status === 'existing' ? 'skip' : 'import');
        if (r.status === 'duplicate') duplicates++;
        if (d === 'skip') { skipped++; records.push({ row: r.row, status: r.status === 'duplicate' ? 'skipped_duplicate' : 'skipped', title: r.title, reason: r.duplicateOf || (r.status === 'existing' ? `Already in the app as ${r.ref}` : 'Skipped by user'), prompt_id: null, raw }); continue; }
        const title = d === 'rename' ? (renames[r.row] || `${r.title} (imported)`).trim().slice(0, 300) : r.title;
        const type = overrides[r.row]?.type ?? r.type;
        const id = uuid();
        try {
          const variables = await lists.link(r.variables);
          if (d === 'update' && r.status === 'existing' && r.existingId) {
            const entity = destination === 'library' ? 'templates' : 'prompts';
            const patch: Record<string, unknown> = { title: r.title, content: r.content, type, description: r.description, tags: destination === 'library' ? [...new Set([...r.tags, ...(r.collection ? [r.collection] : [])])] : r.tags, variables };
            const res = await updateRecord(entity, r.existingId, patch, undefined, `Updated from ${filename}`);
            if (res.conflictId) throw new Error('It was deleted in the app; restore it from Trash first');
            if (destination === 'project' && r.collection) stepsToAdd.push({ coll: r.collection, promptId: r.existingId, seq: r.sequence, row: r.row });
            updated++;
            codes.push({ row: r.row, ref: r.ref, code: res.row.code, title: r.title, action: 'updated' });
            records.push({ row: r.row, status: 'updated', title: r.title, reason: '', prompt_id: r.existingId, raw });
            continue;
          }
          let created: any;
          if (destination === 'library') {
            const tags = [...new Set([...r.tags, ...(r.collection ? [r.collection] : [])])];
            created = await createRecord('templates', id, { title, content: r.content, type, description: r.description, tags, variables }, { silent: true, extra: { import_job_id: jobId } });
          } else {
            created = await createRecord('prompts', id, { project_id: projectId, title, content: r.content, type, description: r.description, tags: r.tags, variables }, { silent: true, note: `Imported from ${filename}`, extra: { import_job_id: jobId } });
            if (r.collection) stepsToAdd.push({ coll: r.collection, promptId: id, seq: r.sequence, row: r.row });
          }
          imported++;
          codes.push({ row: r.row, ref: r.ref, code: created.code, title, action: 'created' });
          records.push({ row: r.row, status: 'imported', title, reason: '', prompt_id: id, raw });
        } catch (e) {
          failed++;
          records.push({ row: r.row, status: 'failed', title, reason: (e as Error).message, prompt_id: null, raw });
        }
      }
      for (const s of stepsToAdd) {
        const key = s.coll.toLowerCase();
        let cid = collCache.get(key);
        if (!cid) {
          const ex = await q.get<{ id: string }>(`SELECT id FROM collections WHERE project_id=? AND lower(name)=? AND deleted=0`, projectId, key);
          cid = ex?.id ?? ((await createRecord('collections', uuid(), { project_id: projectId, name: s.coll, description: `Created by import from ${filename}` }, { silent: true })).id as string);
          collCache.set(key, cid);
        }
        if (await q.get(`SELECT 1 AS x FROM collection_steps WHERE collection_id=? AND prompt_id=? AND deleted=0`, cid, s.promptId)) continue;
        await createRecord('collection_steps', uuid(), { collection_id: cid, prompt_id: s.promptId }, { silent: true });
      }
      await insertRow('import_jobs', { id: jobId, destination, project_id: projectId, format, filename, default_type: defaultType, total: rows.length, imported, skipped, failed, duplicates, status: 'completed' });
      for (let i = 0; i < records.length; i += 50) {
        const batch = records.slice(i, i + 50);
        await q.run(`INSERT INTO import_records (id, job_id, row_no, status, title, reason, prompt_id, raw) VALUES ${batch.map(() => '(?,?,?,?,?,?,?,?)').join(',')}`,
          ...batch.flatMap((r) => [uuid(), jobId, r.row, r.status, r.title, r.reason, r.prompt_id, r.raw]));
      }
      const noun = destination === 'library' ? 'template' : 'prompt';
      await logActivity(projectId, destination === 'library' ? 'templates' : 'prompts', jobId, 'imported', `Imported ${imported} ${noun}${imported === 1 ? '' : 's'}${updated ? `, updated ${updated}` : ''} from ${filename}${collCache.size ? ` into ${collCache.size} collection${collCache.size === 1 ? '' : 's'}` : ''}`);
      codes.sort((a, b) => a.row - b.row);
      return { jobId, total: rows.length, imported, updated, skipped, failed, duplicates, collections: collCache.size, inputLists: lists.summary(), codes };
    });
    await q.run(`DELETE FROM import_previews WHERE id=?`, body.previewId);
    return result;
  });

  app.get('/api/import/:jobId/error-report', async (req, reply) => {
    const { jobId } = req.params as { jobId: string };
    const job = await getRow<any>('import_jobs', jobId);
    if (!job) return reply.code(404).send({ error: 'Import not found' });
    const rows = await q.all<any>(`SELECT row_no, status, title, reason FROM import_records WHERE job_id=? AND status NOT IN ('imported','updated') ORDER BY row_no`, jobId);
    const csv = Papa.unparse([['Row', 'Prompt Title', 'Result', 'Reason'], ...rows.map((r) => [r.row_no, r.title, r.status.replace('_', ' '), r.reason])], { newline: '\r\n' });
    reply.header('Content-Type', 'text/csv; charset=utf-8').header('Content-Disposition', `attachment; filename="import-errors-${now().slice(0, 10)}.csv"`).header('Cache-Control', 'no-store');
    return reply.send('﻿' + csv);
  });
}
