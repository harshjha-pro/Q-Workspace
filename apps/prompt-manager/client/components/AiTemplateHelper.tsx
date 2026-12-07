import { useState } from 'react';
import { Copy, Sparkles, Download, Upload } from 'lucide-react';
import { Button, Field, Textarea } from './ui';
import { toast } from './overlay';
import { copyText } from '../lib/util';
import { downloadUrl } from '../lib/api';

const INPUT_COLS = ['Input 1 Title', 'Input 2 Title', 'Input 3 Title'];
const COLS = ['Prompt Title', 'Prompt Content', 'Prompt Type', 'Description', 'Tags', 'Collection', 'Sequence', ...INPUT_COLS];
export const TEMPLATE_FILE = 'prompt-import-template.xlsx';

/**
 * The instruction the user pastes into any AI chat together with the downloaded template file.
 * The AI fills the template and hands back a file the user uploads here.
 */
export function buildAiTemplatePrompt(requirements: string, forLibrary: boolean): string {
  const req = requirements.trim();
  return [
    `I have attached an Excel file called "${TEMPLATE_FILE}". Fill it in with a set of high-quality, reusable AI prompts${forLibrary ? ' for my prompt library' : ' for my project'}, based on my requirements below, and give me back the completed Excel file so I can upload it to my prompt manager.`,
    '',
    'MY REQUIREMENTS:',
    req
      ? req
      : 'I have not written them yet. Before filling anything, ask me: (1) what the prompts should help me do, (2) who the output is for, (3) what kind of output I expect, and (4) how many prompts I need. Wait for my answer, then fill the file.',
    '',
    'HOW TO FILL THE TEMPLATE:',
    `- Work on the "Prompts" sheet. Keep the header row exactly as it is: ${COLS.join(' | ')}. Do not rename, reorder or remove columns.`,
    '- Delete the three example rows and write one prompt per row, with no empty rows in between.',
    '- Prompt Title (required): short and descriptive (max 8 words), different for every row.',
    '- Prompt Content (required): the complete, ready-to-use prompt. Be specific about the task, the context, the expected output format and the quality bar. Line breaks inside the cell are fine.',
    '- Prompt Type: "Mandatory" for prompts that must always be run, otherwise "Optional".',
    '- Description: one short sentence about what the prompt is for.',
    '- Tags: a few keywords separated by commas.',
    '- Collection: a workflow name that groups related prompts that are run in order (or leave empty). Sequence: 1, 2, 3, … the order of the prompt inside its collection.',
    '- Input 1 Title, Input 2 Title, Input 3 Title: the details I must type in each time I use the prompt (for example: Company name, Industry, Target audience). One input title per cell; leave unused input cells empty. If a prompt needs more than three inputs, add columns named "Input 4 Title", "Input 5 Title", … after the last column.',
    '- To place an input inside the prompt text, write its exact title in curly braces, for example {Company name}. Inputs that are not written in the text are added automatically at the end of the prompt, so do not repeat them in the text.',
    '- Add a question mark at the end of an input title only if that input is optional, for example "Region?".',
    '- Spell each input title the same way in every row. Do not use curly braces for anything except inputs.',
    '- Leave the "How to use" sheet as it is.',
    '',
    'WHAT TO GIVE BACK:',
    '- The completed file as a downloadable Excel workbook (.xlsx) named "prompts-filled.xlsx", with the same sheet and columns as the template.',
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
