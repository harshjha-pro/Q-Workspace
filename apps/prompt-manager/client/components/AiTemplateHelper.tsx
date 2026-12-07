import { useState } from 'react';
import { Copy, Sparkles, ClipboardPaste, Download, Upload } from 'lucide-react';
import { Button, Field, Textarea, Segmented } from './ui';
import { toast } from './overlay';
import { copyText } from '../lib/util';
import { downloadUrl } from '../lib/api';

type Kind = 'simple' | 'advanced';
type Fmt = 'xlsx' | 'csv';

const INPUT_COLS = ['Input 1 Title', 'Input 2 Title', 'Input 3 Title'];
const COLS: Record<Kind, string[]> = {
  simple: ['Prompt Title', 'Prompt Content', ...INPUT_COLS],
  advanced: ['Prompt Title', 'Prompt Content', 'Prompt Type', 'Description', 'Tags', 'Collection', 'Sequence', ...INPUT_COLS],
};
export const templateFileName = (kind: Kind, fmt: Fmt) => `prompt-import-${kind}.${fmt}`;

/**
 * The instruction the user pastes into any AI chat together with the downloaded template file.
 * The AI fills the template and hands back a file the user uploads here.
 */
export function buildAiTemplatePrompt(requirements: string, kind: Kind, fmt: Fmt, forLibrary: boolean): string {
  const cols = COLS[kind];
  const file = templateFileName(kind, fmt);
  const ext = fmt === 'xlsx' ? 'Excel (.xlsx)' : 'CSV (.csv)';
  const req = requirements.trim();
  return [
    `I have attached a template file called "${file}". Fill it in with a set of high-quality, reusable AI prompts${forLibrary ? ' for my prompt library' : ' for my project'}, based on my requirements below, and give me back the completed file so I can upload it to my prompt manager.`,
    '',
    'MY REQUIREMENTS:',
    req
      ? req
      : 'I have not written them yet. Before filling anything, ask me: (1) what the prompts should help me do, (2) who the output is for, (3) what kind of output I expect, and (4) how many prompts I need. Wait for my answer, then fill the file.',
    '',
    'HOW TO FILL THE TEMPLATE:',
    `- Keep the header row exactly as it is: ${cols.join(' | ')}. Do not rename, reorder or remove columns.`,
    '- Replace the example rows with your prompts: one prompt per row, no empty rows in between.',
    '- Prompt Title: short and descriptive (max 8 words), different for every row.',
    '- Prompt Content: the complete, ready-to-use prompt. Be specific about the task, the context, the expected output format and the quality bar. Line breaks inside the cell are fine.',
    '- Input 1 Title, Input 2 Title, …: the details I must type in each time I use the prompt (for example: Company name, Industry, Target audience). One input title per cell; leave unused input cells empty. If a prompt needs more than three inputs, add columns named "Input 4 Title", "Input 5 Title", … at the end.',
    '- To place an input inside the prompt text, write its exact title in curly braces, for example {Company name}. Inputs that are not written in the text are added automatically at the end of the prompt, so do not repeat them in the text.',
    '- Add a question mark at the end of an input title only if that input is optional, for example "Region?".',
    '- Spell each input title the same way in every row. Do not use curly braces for anything except inputs.',
    ...(kind === 'advanced' ? [
      '- Prompt Type: write "Mandatory" for prompts that must always be run, otherwise "Optional".',
      '- Description: one short sentence. Tags: a few keywords separated by commas.',
      '- Collection: a workflow name that groups related prompts (or leave empty). Sequence: 1, 2, 3, … the order of the prompt inside its collection.',
    ] : []),
    ...(fmt === 'xlsx' ? ['- Keep the prompts on the first sheet, named "Prompts". You can leave the "How to use" sheet as it is.'] : ['- Keep it a comma-separated file with UTF-8 text. Put values that contain commas, quotes or line breaks inside double quotes, and write a quote inside a value as "".']),
    '',
    'WHAT TO GIVE BACK:',
    `- The completed file as a downloadable ${ext} file in the same format and with the same columns as the template, named "prompts-filled.${fmt}".`,
    '- If you cannot create downloadable files, reply instead with the full table as CSV inside one ```csv code block (same header row, every value in double quotes), and nothing else.',
  ].join('\n');
}

/**
 * "Fill the template with AI": download the template, copy the instruction, give both to any AI,
 * then upload the file it returns (or paste its CSV answer).
 */
export function AiTemplateHelper({ forLibrary, onPasteAnswer, onUploadFile }: { forLibrary: boolean; onPasteAnswer?: () => void; onUploadFile?: () => void }) {
  const [req, setReq] = useState('');
  const [kind, setKind] = useState<Kind>('simple');
  const [fmt, setFmt] = useState<Fmt>('xlsx');
  const text = buildAiTemplatePrompt(req, kind, fmt, forLibrary);
  return (
    <div className="ai-helper col gap-12">
      <div className="row gap-8"><span className="icon-tile sm tone-green"><Sparkles /></span><div><div className="strong">Fill the template with AI</div><div className="small muted">Works with ChatGPT, Claude, Gemini or any AI that accepts file attachments.</div></div></div>
      <ol className="ai-steps">
        <li>
          <div className="strong">Download the template</div>
          <div className="row row-wrap gap-8 mt-4">
            <Segmented label="Columns" value={kind} onChange={setKind} options={[{ value: 'simple', label: 'Simple' }, { value: 'advanced', label: 'Advanced' }]} />
            <Segmented label="File type" value={fmt} onChange={setFmt} options={[{ value: 'xlsx', label: 'Excel' }, { value: 'csv', label: 'CSV' }]} />
            <Button size="sm" icon={<Download />} onClick={() => downloadUrl(`/api/import/template?kind=${kind}&format=${fmt}`)}>{templateFileName(kind, fmt)}</Button>
          </div>
        </li>
        <li>
          <div className="strong">Describe what you need <span className="muted" style={{ fontWeight: 400 }}>(optional — otherwise the AI will ask you)</span></div>
          <Textarea className="mt-4" rows={3} value={req} onChange={(e) => setReq(e.target.value)} placeholder="E.g. 10 prompts to plan a product launch for a B2B SaaS company: research, positioning, pricing, launch plan and follow-up." />
        </li>
        <li>
          <div className="strong">Copy the AI prompt</div>
          <div className="row row-wrap gap-8 mt-4"><Button variant="primary" size="sm" icon={<Copy />} onClick={async () => { await copyText(text); toast.success('AI prompt copied'); }}>Copy AI prompt</Button></div>
        </li>
        <li><div className="strong">In your AI chat, attach the template file and paste the prompt</div><div className="small muted">The AI fills the template and gives you a file to download.</div></li>
        <li>
          <div className="strong">Upload the filled file here</div>
          <div className="row row-wrap gap-8 mt-4">
            {onUploadFile && <Button size="sm" icon={<Upload />} onClick={onUploadFile}>Upload filled file</Button>}
            {onPasteAnswer && <Button size="sm" variant="ghost" icon={<ClipboardPaste />} onClick={onPasteAnswer}>AI replied with text? Paste it</Button>}
          </div>
        </li>
      </ol>
      <Field label="The AI prompt">
        <pre className="ai-helper-text" tabIndex={0}>{text}</pre>
      </Field>
    </div>
  );
}
