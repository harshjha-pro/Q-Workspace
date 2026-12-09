import type { FastifyInstance } from 'fastify';
import Papa from 'papaparse';
import fsp from 'node:fs/promises';
import { UUID_RE } from './db';
import { assembleUpload } from './files';
import { readWorkbook, splitRefs, yesNo as yesNoShared } from './import';
import { cleanInputName, cleanOptions, inputKey } from '../shared/variables';
import { INPUT_OPTIONS_MAX, INPUT_OPTION_LEN } from '../shared/schema';
import { PROMPT_CODE_RE, INPUT_CODE_RE } from '../shared/codes';

// Bulk import for the Input Library: lists of choices shown as a drop-down for prompt inputs.
// The server only parses (Excel or pasted text) and reports problems; the app saves the result
// through normal sync, comparing against the inputs it already has.

export const INPUT_TEMPLATE_HEADERS = ['Input Title', 'Link to Prompt IDs', 'Required', 'Description', 'Options', 'Allow Other Value'];
export const INPUT_TEMPLATE_FILE = 'input-import-template.xlsx';
const SAMPLE = [
  ['Industry', 'PRAA01, PRAA02', 'Yes', 'The industry the company works in', 'SaaS\nRetail\nHealthcare\nFinancial services\nManufacturing', 'Yes'],
  ['Region', 'PRAA01', 'No', '', 'North America; Europe; Asia Pacific; Middle East & Africa; Latin America', 'Yes'],
  ['Tone', '', '', 'Writing style of the answer', 'Formal\nFriendly\nPersuasive\nTechnical', 'No'],
  ['Target audience', 'PRAA02', 'Yes', 'Who the text is for', '', ''],
];

export interface InputPreviewRow {
  row: number; name: string; description: string; allowCustom: boolean | null; options: string[];
  /** Prompt IDs (PRAA01) or prompt input IDs (PRAA01@I02) to link this input to. */
  links: string[]; required: boolean | null;
  status: 'ok' | 'error'; errors: string[]; warnings: string[];
}

const norm = (s: unknown) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const HEADERS: Record<'name' | 'description' | 'allow' | 'options' | 'links' | 'required', string[]> = {
  links: ['linktopromptids', 'linktoprompts', 'promptids', 'promptid', 'linkedprompts', 'prompts', 'prompt', 'inputids', 'inputid', 'linkto'],
  required: ['required', 'mandatory', 'isrequired'],
  name: ['inputtitle', 'input', 'title', 'name', 'inputname', 'field', 'fieldname', 'variable'],
  description: ['description', 'helptext', 'help', 'hint', 'notes'],
  allow: ['allowothervalue', 'allowothervalues', 'allowother', 'allowcustom', 'allowcustomvalue', 'other', 'custom'],
  options: ['options', 'values', 'choices', 'dropdownoptions', 'dropdownvalues', 'list', 'items', 'optionvalues'],
};
const NUMBERED = /^(option|value|choice|item)(\d+)$/;
const splitOptions = (v: unknown) => String(v ?? '').split(/\r?\n|;|\|/).map((x) => x.replace(/^\s*(?:[-*•·]|\d+[.)])\s+/, '').trim()).filter(Boolean);
const yesNo = yesNoShared;

interface Raw { row: number; name: unknown; description?: unknown; allow?: unknown; options: string[]; links?: string[]; required?: unknown }

function fromTable(rows: unknown[][]): { raws: Raw[]; structure: string[] } {
  const idx = rows.findIndex((r) => r.some((c) => String(c ?? '').trim()));
  if (idx < 0) return { raws: [], structure: ['The file has no rows.'] };
  const headers = rows[idx].map(norm);
  const col: Partial<Record<keyof typeof HEADERS, number>> = {};
  for (const [k, names] of Object.entries(HEADERS) as [keyof typeof HEADERS, string[]][]) {
    const i = headers.findIndex((h) => names.includes(h));
    if (i >= 0) col[k] = i;
  }
  const numbered = headers.map((h, i) => ({ i, m: h.match(NUMBERED) })).filter((x) => x.m).sort((a, b) => Number(a.m![2]) - Number(b.m![2])).map((x) => x.i);
  if (col.name === undefined) return { raws: [], structure: [`Missing the "Input Title" column in the first row; found: ${rows[idx].map((c) => String(c ?? '').trim()).filter(Boolean).join(', ') || 'nothing'}.`] };
  if (col.options === undefined && !numbered.length && col.links === undefined) return { raws: [], structure: ['Missing the "Options" column (or "Option 1", "Option 2", … columns) or the "Link to Prompt IDs" column in the first row.'] };
  const raws: Raw[] = [];
  rows.slice(idx + 1).forEach((r, i) => {
    if (!r.some((c) => String(c ?? '').trim())) return;
    raws.push({
      row: idx + i + 2, name: r[col.name!],
      description: col.description !== undefined ? r[col.description] : '',
      allow: col.allow !== undefined ? r[col.allow] : '',
      links: col.links !== undefined ? splitRefs(r[col.links]) : [],
      required: col.required !== undefined ? r[col.required] : '',
      options: [...(col.options !== undefined ? splitOptions(r[col.options]) : []), ...numbered.map((c) => String(r[c] ?? '').trim()).filter(Boolean)],
    });
  });
  return { raws, structure: raws.length ? [] : ['The file has a header row but no inputs below it.'] };
}

/**
 * Pasted text. Accepts rows copied from the Excel template (tab-separated), or plain lists:
 *   Industry: SaaS; Retail; Healthcare        (one line per input; ";" "|" or "," between options)
 *   Region                                      (a title line, then one option per line,
 *   - Europe                                     with or without bullets; a blank line ends it)
 */
export function parseInputPaste(text: string): { raws: Raw[]; structure: string[] } {
  let t = text.replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const fence = t.match(/```[a-z]*\n([\s\S]*?)```/i);
  if (fence) t = fence[1];
  const first = t.split('\n').find((l) => l.trim()) ?? '';
  if (!first) return { raws: [], structure: ['Paste at least one input.'] };
  if (first.includes('\t') || (/input\s*title/i.test(first) && first.includes(','))) {
    const res = Papa.parse<string[]>(t.trim(), { delimiter: first.includes('\t') ? '\t' : ',', skipEmptyLines: true });
    return fromTable(res.data as unknown[][]);
  }
  const raws: Raw[] = [];
  let cur: Raw | null = null;
  t.split('\n').forEach((line, i) => {
    const l = line.trim();
    if (!l) { cur = null; return; }
    const bullet = l.match(/^(?:[-*•·]|\d+[.)])\s+(.*)$/);
    if (bullet) { if (cur) cur.options.push(bullet[1].trim()); else raws.push(cur = { row: i + 1, name: '', options: [bullet[1].trim()] }); return; }
    const colon = l.match(/^([^:]{1,80}):\s*(.*)$/);
    if (colon) {
      const rest = colon[2].trim();
      const sep = /[;|]/.test(rest) ? /[;|]/ : /,/;
      raws.push(cur = { row: i + 1, name: colon[1], options: rest ? rest.split(sep).map((x) => x.trim()).filter(Boolean) : [] });
      if (rest) cur = null; // "Title: a; b" is complete on its line
      return;
    }
    if (cur) cur.options.push(l);
    else raws.push(cur = { row: i + 1, name: l, options: [] });
  });
  return { raws, structure: raws.length ? [] : ['No inputs found in the pasted text.'] };
}

/** Validate, clean and merge rows that name the same input. */
export function buildInputPreview(raws: Raw[]): InputPreviewRow[] {
  const out: InputPreviewRow[] = [];
  const byKey = new Map<string, InputPreviewRow>();
  for (const r of raws) {
    const rawName = String(r.name ?? '');
    const name = cleanInputName(rawName);
    const errors: string[] = []; const warnings: string[] = [];
    if (!name) errors.push('Input Title is missing');
    else if (name.length > 64) errors.push('Input Title is longer than 64 characters');
    if (r.options.some((o) => o.length > INPUT_OPTION_LEN)) warnings.push(`Options longer than ${INPUT_OPTION_LEN} characters were shortened`);
    let options = cleanOptions(r.options, INPUT_OPTIONS_MAX + 1, INPUT_OPTION_LEN);
    if (options.length > INPUT_OPTIONS_MAX) { options = options.slice(0, INPUT_OPTIONS_MAX); warnings.push(`Only the first ${INPUT_OPTIONS_MAX} options are kept`); }
    if (r.options.length > options.length && options.length < INPUT_OPTIONS_MAX) warnings.push('Repeated options were removed');
    const links = [...new Set(r.links ?? [])];
    const badLinks = links.filter((l) => !PROMPT_CODE_RE.test(l) && !INPUT_CODE_RE.test(l));
    if (badLinks.length) warnings.push(`Not a prompt ID: ${badLinks.slice(0, 5).join(', ')} (use IDs like PRAA01 or PRAA01@I02)`);
    const goodLinks = links.filter((l) => !badLinks.includes(l));
    if (!options.length && !goodLinks.length) errors.push('No options and no Prompt IDs to link to');
    const reqRaw = String(r.required ?? '').trim();
    const required = yesNo(reqRaw);
    if (reqRaw && required === null) warnings.push(`"Required" should be Yes or No (got "${reqRaw.slice(0, 20)}"); used Yes`);
    const allowRaw = String(r.allow ?? '').trim();
    const allowCustom = yesNo(allowRaw);
    if (allowRaw && allowCustom === null) warnings.push(`"Allow Other Value" should be Yes or No (got "${allowRaw.slice(0, 20)}"); left as is`);
    const description = String(r.description ?? '').trim().slice(0, 500);
    const prev = !errors.length ? byKey.get(inputKey(name)) : undefined;
    if (prev) {
      // Same input listed twice: combine the options into the first row.
      prev.options = cleanOptions([...prev.options, ...options], INPUT_OPTIONS_MAX, INPUT_OPTION_LEN);
      if (!prev.description && description) prev.description = description;
      if (prev.allowCustom === null) prev.allowCustom = allowCustom;
      prev.links = [...new Set([...prev.links, ...goodLinks])];
      if (prev.required === null) prev.required = required;
      prev.warnings.push(`Also listed on row ${r.row}; the options were combined`);
      continue;
    }
    const row: InputPreviewRow = { row: r.row, name: name || rawName.trim().slice(0, 80), description, allowCustom, options, links: goodLinks, required, status: errors.length ? 'error' : 'ok', errors, warnings };
    if (!errors.length) byKey.set(inputKey(name), row);
    out.push(row);
  }
  return out;
}

async function parseInputXlsx(buf: Buffer) {
  const sheets = await readWorkbook(buf);
  if (!sheets) return { raws: [], structure: ['This is not a valid Excel (.xlsx) file.'] };
  if (!sheets.length) return { raws: [], structure: ['The workbook has no sheets.'] };
  // Prefer the "Inputs" sheet, otherwise the first sheet with an Input Title + Options header (AI tools rename sheets).
  const ordered = [...sheets.filter((s) => s.name.toLowerCase() === 'inputs'), ...sheets];
  for (const s of ordered) { const r = fromTable(s.rows); if (!r.structure.length) return r; }
  return fromTable(ordered[0].rows);
}

async function buildInputTemplate(): Promise<Buffer> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Inputs');
  ws.addRow(INPUT_TEMPLATE_HEADERS);
  SAMPLE.forEach((r) => ws.addRow(r));
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF000000' } };
  [24, 26, 11, 36, 50, 18].forEach((w, i) => { const c = ws.getColumn(i + 1); c.width = w; c.alignment = { wrapText: true, vertical: 'top' }; });
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  (ws as any).dataValidations?.add?.('C2:C5000', { type: 'list', allowBlank: true, formulae: ['"Yes,No"'] });
  (ws as any).dataValidations?.add?.('F2:F5000', { type: 'list', allowBlank: true, formulae: ['"Yes,No"'] });
  const help = wb.addWorksheet('How to use');
  [
    'One input per row on the "Inputs" sheet. Keep the header row. Delete the example rows.',
    'Input Title: write it exactly as your prompts use it, e.g. "Industry" for {Industry}. Capital letters do not matter.',
    'Link to Prompt IDs (optional): the prompts that use this input, e.g. "PRAA01, PRAB03". Every prompt shows its ID in the app (Prompts tab and prompt page). Separate several IDs with commas or put each on its own line.',
    'The input is added to each listed prompt if it does not have it yet (Required decides whether it must be filled), and its drop-down is linked to these options.',
    'To link one specific input of a prompt, use the input ID instead, e.g. PRAA01@I02 (shown next to each input in the prompt editor).',
    'Options: the choices in the drop-down (optional when the row only adds the input to prompts). Put each option on its own line inside the cell (Alt+Enter, or Ctrl+Option+Enter on a Mac) or separate them with semicolons ( ; ).',
    'You can also use "Option 1", "Option 2", … columns instead of the Options column.',
    'Allow Other Value: Yes lets you type a value that is not in the list; No limits the input to the list. Leave empty for Yes.',
    'Required: Yes or No, used when the input is added to a prompt (empty = Yes).',
    'Description (optional): help text shown under the input.',
    'If an input already exists in your Input Library, you choose during import whether to add the new options, replace them, or skip it.',
  ].forEach((l) => help.addRow([l]));
  help.getColumn(1).width = 110;
  return Buffer.from(await wb.xlsx.writeBuffer());
}

const EXCEL_ONLY = 'Upload the filled Excel template (.xlsx). In Excel or Google Sheets use File → Download / Save As → Excel Workbook (.xlsx).';

export async function inputRoutes(app: FastifyInstance) {
  app.get('/api/inputs/import/template', async (_req, reply) => {
    reply.header('content-type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    reply.header('content-disposition', `attachment; filename="${INPUT_TEMPLATE_FILE}"`);
    return reply.send(await buildInputTemplate());
  });

  app.post('/api/inputs/import/preview', { bodyLimit: 12 * 1024 * 1024 }, async (req, reply) => {
    let parsed: { raws: Raw[]; structure: string[] };
    let filename = 'Pasted inputs';
    if (req.isMultipart()) {
      const part = await req.file({ limits: { fileSize: 10 * 1024 * 1024, files: 1 } });
      if (!part) return reply.code(400).send({ error: 'No file received' });
      const buf = await part.toBuffer();
      if (part.file.truncated) return reply.code(413).send({ error: 'Import files are limited to 10 MB.' });
      filename = part.filename.replace(/[\u0000-\u001f]/g, '').slice(0, 200);
      if (!/\.xlsx$/i.test(filename)) return reply.code(415).send({ error: EXCEL_ONLY });
      parsed = await parseInputXlsx(buf);
    } else if ((req.body as any)?.upload_id) {
      // File sent in parts (platforms that cap request size).
      const fields = req.body as Record<string, string>;
      if (!UUID_RE.test(String(fields.upload_id))) return reply.code(400).send({ error: 'Invalid upload' });
      filename = String(fields.filename || 'inputs.xlsx').replace(/[\u0000-\u001f]/g, '').slice(0, 200);
      const a = await assembleUpload(String(fields.upload_id), Number(fields.parts), 25 * 1024 * 1024);
      try {
        if (!/\.xlsx$/i.test(filename)) return reply.code(415).send({ error: EXCEL_ONLY });
        parsed = await parseInputXlsx(await fsp.readFile(a.file));
      } finally { await fsp.rm(a.file, { force: true }); }
    } else {
      parsed = parseInputPaste(String((req.body as any)?.paste || '').slice(0, 2_000_000));
    }
    const rows = buildInputPreview(parsed.raws).slice(0, 2000);
    return { filename, structureErrors: parsed.structure, rows, summary: { total: rows.length, valid: rows.filter((r) => r.status === 'ok').length, errors: rows.filter((r) => r.status === 'error').length } };
  });
}
