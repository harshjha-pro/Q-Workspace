import { useState } from 'react';
import { Copy, Sparkles, Download, Upload } from 'lucide-react';
import { Button, Field, Textarea } from './ui';
import { toast } from './overlay';
import { copyText } from '../lib/util';
import { downloadUrl } from '../lib/api';

const COLS = ['Prompt ID', 'Prompt Title', 'Prompt Content', 'Prompt Type', 'Description', 'Tags', 'Collection', 'Sequence'];
const INPUT_COLS = ['Prompt ID', 'Input Title', 'Required', 'Description', 'Options', 'Allow Other Value'];
export const TEMPLATE_FILE = 'prompt-import-template.xlsx';

/**
 * The instruction the user pastes into any AI chat together with the downloaded template file.
 * The AI fills both sheets (prompts, and their inputs joined by Prompt ID) and hands back a file the user uploads here.
 */
export function buildAiTemplatePrompt(requirements: string, forLibrary: boolean): string {
  const req = requirements.trim();
  return [
    `I have attached an Excel file called "${TEMPLATE_FILE}". Fill it in with a set of high-quality, reusable AI prompts${forLibrary ? ' for my prompt library' : ' for my project'} and the inputs each prompt needs, based on my requirements below, and give me back the completed Excel file so I can upload it to my prompt manager.`,
    '',
    'MY REQUIREMENTS:',
    req
      ? req
      : 'I have not written them yet. Before filling anything, ask me: (1) what the prompts should help me do, (2) who the output is for, (3) what kind of output I expect, and (4) how many prompts I need. Wait for my answer, then fill the file.',
    '',
    'THE FILE HAS TWO SHEETS THAT BELONG TOGETHER:',
    '- "Prompts": one row per prompt.',
    '- "Inputs": one row per input of a prompt (the details I type in each time I use it, e.g. Company name, Industry, Target audience).',
    '- Every prompt has a Prompt ID that you assign: P01, P02, P03, … (unique, in row order). On the Inputs sheet, the Prompt ID column says which prompt each input belongs to. My app later replaces these references with permanent IDs such as PRAA01 (prompt 01 of project AA) and PRAA01@I01 (input 01 of that prompt) — do not invent those yourself.',
    '',
    'HOW TO FILL THE "Prompts" SHEET:',
    `- Keep the header row exactly as it is: ${COLS.join(' | ')}. Do not rename, reorder or remove columns.`,
    '- Delete the example rows and write one prompt per row, with no empty rows in between.',
    '- Prompt ID (required): P01, P02, P03, … one per prompt, never repeated.',
    '- Prompt Title (required): short and descriptive (max 8 words), different for every row.',
    '- Prompt Content (required): the complete, ready-to-use prompt. Be specific about the task, the context, the expected output format and the quality bar. Line breaks inside the cell are fine.',
    '- To place an input inside the prompt text, write its exact Input Title in curly braces, for example {Company name}. Inputs that are not written in the text are added automatically at the end of the prompt, so do not repeat them in the text. Do not use curly braces for anything else.',
    '- Prompt Type: "Mandatory" for prompts that must always be run, otherwise "Optional".',
    '- Description: one short sentence about what the prompt is for.',
    '- Tags: a few keywords separated by commas.',
    '- Collection: a workflow name that groups related prompts that are run in order (or leave empty). Sequence: 1, 2, 3, … the order of the prompt inside its collection.',
    '',
    'HOW TO FILL THE "Inputs" SHEET:',
    `- Keep the header row exactly as it is: ${INPUT_COLS.join(' | ')}.`,
    '- Delete the example rows. Add one row for every input of every prompt — including each input written as {Title} in a prompt text — with no empty rows in between. If several prompts use the same input, add one row per prompt (same Input Title, different Prompt ID).',
    '- Prompt ID (required): the Prompt ID of the prompt on the Prompts sheet (P01, P02, …).',
    '- Input Title (required): the input name, e.g. "Company name". Spell it exactly the same way everywhere (in every row and inside the {braces} of the prompt text).',
    '- Required: "Yes" if the prompt cannot be used without it, otherwise "No".',
    '- Description: a short hint shown under the input (optional).',
    '- Options: only for inputs that have a fixed set of sensible choices (e.g. Industry, Region, Tone, Company size). Put each option on its own line inside the cell (no numbering), usually 4 to 15 short, non-overlapping options. Leave it empty for free-text inputs such as a company name, a URL or a date. Use the same options every time the same input appears.',
    '- Allow Other Value: only when Options is filled — "Yes" if I should still be able to type a value that is not in the list, "No" if only the listed options make sense.',
    '',
    '- Leave the "How to use" sheet as it is.',
    '',
    'WHAT TO GIVE BACK:',
    '- The completed file as a downloadable Excel workbook (.xlsx) named "prompts-filled.xlsx", with the same sheets and columns as the template.',
    '- Before you finish, check that every Prompt ID on the Inputs sheet exists on the Prompts sheet and that every {Input Title} used in a prompt text has a row on the Inputs sheet for that prompt.',
    '- Do not reply with CSV, JSON or a table in the chat — I need the Excel file.',
  ].join('\n');
}

/**
 * "Fill the template with AI": download the template, copy the instruction, give both to any AI,
 * then upload the file it returns (or paste its CSV answer).
 */
export function AiTemplateHelper({ forLibrary, onUploadFile }: { forLibrary: boolean; onUploadFile?: () => void }) {
  const [req, setReq] = useState('');
  const text = buildAiTemplatePrompt(req, forLibrary);
  return (
    <div className="ai-helper col gap-12">
      <div className="row gap-8"><span className="icon-tile sm tone-green"><Sparkles /></span><div><div className="strong">Fill the template with AI</div><div className="small muted">Works with ChatGPT, Claude, Gemini or any AI that accepts file attachments and can create Excel files.</div></div></div>
      <ol className="ai-steps">
        <li>
          <div className="strong">Download the Excel template</div>
          <div className="row row-wrap gap-8 mt-4"><Button size="sm" icon={<Download />} onClick={() => downloadUrl('/api/import/template')}>{TEMPLATE_FILE}</Button></div>
        </li>
        <li>
          <div className="strong">Describe what you need <span className="muted" style={{ fontWeight: 400 }}>(optional — otherwise the AI will ask you)</span></div>
          <Textarea className="mt-4" rows={3} value={req} onChange={(e) => setReq(e.target.value)} placeholder="E.g. 10 prompts to plan a product launch for a B2B SaaS company: research, positioning, pricing, launch plan and follow-up." />
        </li>
        <li>
          <div className="strong">Copy the AI prompt</div>
          <div className="row row-wrap gap-8 mt-4"><Button variant="primary" size="sm" icon={<Copy />} onClick={async () => { await copyText(text); toast.success('AI prompt copied'); }}>Copy AI prompt</Button></div>
        </li>
        <li><div className="strong">In your AI chat, attach the Excel template and paste the prompt</div><div className="small muted">The AI fills the template and gives you an Excel file to download.</div></li>
        <li>
          <div className="strong">Upload the filled Excel file here</div>
          {onUploadFile && <div className="row row-wrap gap-8 mt-4"><Button size="sm" icon={<Upload />} onClick={onUploadFile}>Upload filled Excel file</Button></div>}
        </li>
      </ol>
      <Field label="The AI prompt">
        <pre className="ai-helper-text" tabIndex={0}>{text}</pre>
      </Field>
    </div>
  );
}

// ---------- Input Library: fill the inputs template with AI ----------
export const INPUT_TEMPLATE_FILE = 'input-import-template.xlsx';

/** An input my prompts use, with the IDs of the prompts that use it (e.g. PRAA01, PRAB03). */
export interface AiInputItem { name: string; prompts: string[] }

/** The instruction to paste into any AI chat, with the inputs template attached, to get drop-down options (and prompt links) back as Excel. */
export function buildAiInputsPrompt(requirements: string, inputs: AiInputItem[]): string {
  const req = requirements.trim();
  const list = inputs.filter((i) => i.name.trim());
  return [
    `I have attached an Excel file called "${INPUT_TEMPLATE_FILE}". Fill it in with the inputs of my AI prompts and their drop-down options, and give me back the completed Excel file so I can upload it to my prompt manager.`,
    '',
    ...(list.length ? [
      'THE INPUTS (one row each, use these exact titles; the IDs after the colon are the prompts that use the input — copy them into "Link to Prompt IDs"):',
      ...list.map((i) => `- ${i.name.trim()}${i.prompts.length ? `: ${i.prompts.join(', ')}` : ''}`),
      '',
    ] : []),
    'MY REQUIREMENTS:',
    req
      ? req
      : list.length
        ? 'Suggest the options that make sense for each input above for a typical business user. If an input is free text by nature (for example a company name or a date), leave its Options cell empty instead of inventing options.'
        : 'I have not written them yet. Before filling anything, ask me: (1) which inputs I need (for example Industry, Region, Tone, Target audience), (2) which of my prompts should get each input — I will give you their Prompt IDs such as PRAA01, (3) what my prompts are used for, and (4) roughly how many options each input should have. Wait for my answer, then fill the file.',
    '',
    'ABOUT THE IDS:',
    '- Every prompt in my app has a permanent Prompt ID such as PRAA01 (PR = prompt, AA = project, 01 = prompt number). Every input of a prompt has an input ID such as PRAA01@I02 (input 02 of prompt PRAA01).',
    '- Only use IDs that I gave you. Never invent IDs.',
    '',
    'HOW TO FILL THE TEMPLATE:',
    '- Work on the "Inputs" sheet. Keep the header row exactly as it is: Input Title | Link to Prompt IDs | Required | Description | Options | Allow Other Value. Do not rename, reorder or remove columns.',
    '- Delete the example rows and write one input per row, with no empty rows in between.',
    '- Input Title (required): the input name exactly as my prompts use it (for example "Industry" for {Industry}). Every title must be different.',
    '- Link to Prompt IDs: the Prompt IDs of the prompts that should have this input, separated by commas (e.g. "PRAA01, PRAA02"). The input is added to those prompts if they do not have it yet. To point at one specific existing input, use its input ID instead (e.g. PRAA01@I02). Leave empty if I gave you no IDs.',
    '- Required: "Yes" if a prompt cannot be used without this input, otherwise "No".',
    '- Options: the choices for the drop-down. Put each option on its own line inside the same cell. Use short, clear, non-overlapping options (usually 4 to 15), in a sensible order (most common first, or a natural order such as small → large). Do not number the options. Leave empty for free-text inputs.',
    '- Allow Other Value: "Yes" if I should still be able to type a value that is not in the list, "No" if only the listed options make sense.',
    '- Description: one short sentence explaining the input (optional).',
    '- Leave the "How to use" sheet as it is.',
    '',
    'WHAT TO GIVE BACK:',
    '- The completed file as a downloadable Excel workbook (.xlsx) named "inputs-filled.xlsx", with the same sheet and columns as the template.',
    '- Do not reply with CSV, JSON or a table in the chat — I need the Excel file.',
  ].join('\n');
}

/** "Fill the inputs template with AI": download, copy the prompt (optionally listing the inputs prompts already use), upload. */
export function AiInputsHelper({ missing, onUploadFile }: { missing: AiInputItem[]; onUploadFile?: () => void }) {
  const [req, setReq] = useState('');
  const [useMissing, setUseMissing] = useState(missing.length > 0);
  const text = buildAiInputsPrompt(req, useMissing ? missing : []);
  return (
    <div className="ai-helper col gap-12">
      <div className="row gap-8"><span className="icon-tile sm tone-green"><Sparkles /></span><div><div className="strong">Get the options from AI</div><div className="small muted">Works with ChatGPT, Claude, Gemini or any AI that accepts file attachments and can create Excel files.</div></div></div>
      <ol className="ai-steps">
        <li>
          <div className="strong">Download the Excel template</div>
          <div className="row row-wrap gap-8 mt-4"><Button size="sm" icon={<Download />} onClick={() => downloadUrl('/api/inputs/import/template')}>{INPUT_TEMPLATE_FILE}</Button></div>
        </li>
        <li>
          <div className="strong">Choose the inputs</div>
          {missing.length > 0 ? (
            <label className="check mt-4"><input type="checkbox" checked={useMissing} onChange={(e) => setUseMissing(e.target.checked)} />
              <span>List the {missing.length} input{missing.length === 1 ? '' : 's'} my prompts use without a drop-down, with their Prompt IDs: <span className="muted">{missing.slice(0, 8).map((m) => m.name).join(', ')}{missing.length > 8 ? `, +${missing.length - 8} more` : ''}</span></span>
            </label>
          ) : <div className="small muted">All inputs your prompts use already have a drop-down — describe new ones below, or let the AI ask you.</div>}
          <Textarea className="mt-4" rows={3} value={req} onChange={(e) => setReq(e.target.value)} placeholder="Optional — e.g. Options for Industry, Region and Company size for a B2B consulting firm in India." />
        </li>
        <li>
          <div className="strong">Copy the AI prompt</div>
          <div className="row row-wrap gap-8 mt-4"><Button variant="primary" size="sm" icon={<Copy />} onClick={async () => { await copyText(text); toast.success('AI prompt copied'); }}>Copy AI prompt</Button></div>
        </li>
        <li><div className="strong">In your AI chat, attach the Excel template and paste the prompt</div><div className="small muted">The AI fills the template and gives you an Excel file to download.</div></li>
        <li>
          <div className="strong">Upload the filled Excel file here</div>
          {onUploadFile && <div className="row row-wrap gap-8 mt-4"><Button size="sm" icon={<Upload />} onClick={onUploadFile}>Upload filled Excel file</Button></div>}
        </li>
      </ol>
      <Field label="The AI prompt">
        <pre className="ai-helper-text" tabIndex={0}>{text}</pre>
      </Field>
    </div>
  );
}
