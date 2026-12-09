// Formatting of the human-readable ids (shared by the server, the app and the importers).

const A = 'A'.charCodeAt(0);

/** 0 → AA, 1 → AB … 675 → ZZ, 676 → AAA … */
export function projectCodeAt(index: number): string {
  let n = Math.max(0, Math.floor(index));
  let len = 2;
  while (n >= 26 ** len) { n -= 26 ** len; len++; }
  let s = '';
  for (let i = 0; i < len; i++) { s = String.fromCharCode(A + (n % 26)) + s; n = Math.floor(n / 26); }
  return s;
}

/** Inverse of projectCodeAt (−1 when not a project code). */
export function projectCodeIndex(code: string): number {
  if (!/^[A-Z]{2,6}$/.test(code || '')) return -1;
  let offset = 0;
  for (let l = 2; l < code.length; l++) offset += 26 ** l;
  let n = 0;
  for (const ch of code) n = n * 26 + (ch.charCodeAt(0) - A);
  return offset + n;
}

const pad = (n: number, w: number) => String(n).padStart(w, '0');
export const promptCode = (projectCode: string, n: number) => `PR${projectCode}${pad(n, 2)}`;
export const templateCode = (n: number) => `TP${pad(n, 3)}`;
export const inputListCode = (n: number) => `IN${pad(n, 3)}`;
export const inputIdAt = (n: number) => `I${pad(n, 2)}`;
export const inputIdNumber = (id: string) => Number(/^I(\d+)$/.exec(id || '')?.[1] ?? 0);

/** The number at the end of a code with a known prefix (0 when it does not match). */
export function codeNumber(code: string, prefix: string): number {
  if (!code?.startsWith(prefix)) return 0;
  const m = /^(\d+)$/.exec(code.slice(prefix.length));
  return m ? Number(m[1]) : 0;
}

/** Full id of a prompt input, e.g. PRAA01@I01 (empty until the prompt has synced and has its id). */
export const fullInputId = (ownerCode: string | null | undefined, inputId: string | undefined) => (ownerCode && inputId ? `${ownerCode}@${inputId}` : '');

/** Prompt / template ids and prompt input ids as typed in files: PRAA01, tp001, PRAA01@I02. */
export const PROMPT_CODE_RE = /^(PR[A-Z]{2,6}\d{2,}|TP\d{3,})$/;
export const INPUT_CODE_RE = /^(PR[A-Z]{2,6}\d{2,}|TP\d{3,})@(I\d{2,})$/;
export const normCode = (s: unknown) => String(s ?? '').trim().toUpperCase().replace(/\s+/g, '');
