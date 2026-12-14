import './_env';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { buildApp } from '../server/index';
import { q, setSetting } from '../server/db';
import { hashPassword } from '../server/auth';

const uid = () => crypto.randomUUID();
const app = await buildApp();
after(async () => { await app.close(); await q.close(); });
await setSetting('storage_mode', 'self_hosted'); // inject() uses 127.0.0.1 anyway

let cookie = '';
let csrf = '';
async function call(method: string, url: string, body?: unknown, extra: Record<string, string> = {}) {
  const r = await app.inject({ method: method as any, url, payload: body as any, headers: { cookie, 'x-ppm-csrf': csrf, ...extra } });
  const sc = r.headers['set-cookie'];
  if (sc) { const v = (Array.isArray(sc) ? sc : [sc]).find((c) => c.startsWith('ppm_sid=')); if (v) cookie = v.split(';')[0]; }
  let json: any = null; try { json = r.json(); } catch { /* binary */ }
  return { status: r.statusCode, json, raw: r };
}
function multipart(fields: Record<string, string>, file: { name: string; content: Buffer | string; type?: string }) {
  const boundary = '----ppm' + crypto.randomBytes(8).toString('hex');
  const parts: Buffer[] = [];
  for (const [k, v] of Object.entries(fields)) parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`));
  parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${file.name}"\r\nContent-Type: ${file.type || 'application/octet-stream'}\r\n\r\n`));
  parts.push(Buffer.isBuffer(file.content) ? file.content : Buffer.from(file.content));
  parts.push(Buffer.from(`\r\n--${boundary}--\r\n`));
  return { payload: Buffer.concat(parts), headers: { 'content-type': `multipart/form-data; boundary=${boundary}` } };
}
async function upload(url: string, fields: Record<string, string>, file: { name: string; content: Buffer | string }) {
  const m = multipart(fields, file);
  const r = await app.inject({ method: 'POST', url, payload: m.payload, headers: { ...m.headers, cookie, 'x-ppm-csrf': csrf } });
  return { status: r.statusCode, json: r.json() };
}
const push = (mutations: any[]) => call('POST', '/api/sync/push', { mutations: mutations.map((m) => ({ mid: uid(), ...m })) });

test('authentication: setup, rate limit, forced password change, csrf', async () => {
  await q.run(`INSERT INTO users (id, username, password_hash, must_change_password, created_at, security_stamp) VALUES (?,?,?,1,?,?)`,
    uid(), 'ayushporwal', await hashPassword('Temp-Passw0rd!'), new Date().toISOString(), uid());
  assert.equal((await call('GET', '/api/sync/pull')).status, 401);
  assert.equal((await call('POST', '/api/auth/login', { username: 'ayushporwal', password: 'wrong' })).status, 401);
  // Brute force from another IP gets locked.
  for (let i = 0; i < 5; i++) await app.inject({ method: 'POST', url: '/api/auth/login', payload: { username: 'x', password: 'y' }, remoteAddress: '10.9.9.9' });
  const locked = await app.inject({ method: 'POST', url: '/api/auth/login', payload: { username: 'x', password: 'y' }, remoteAddress: '10.9.9.9' });
  assert.equal(locked.statusCode, 429);

  const ok = await call('POST', '/api/auth/login', { username: 'AyushPorwal', password: 'Temp-Passw0rd!' });
  assert.equal(ok.status, 200);
  assert.equal(ok.json.mustChangePassword, true);
  assert.ok(!JSON.stringify(ok.json).includes('Temp-Passw0rd'));
  csrf = ok.json.csrf;
  assert.equal((await call('GET', '/api/sync/pull')).status, 403); // must change first
  assert.equal((await call('POST', '/api/auth/change-password', { current: 'Temp-Passw0rd!', next: 'short' })).status, 400);
  const noCsrf = await app.inject({ method: 'POST', url: '/api/auth/change-password', payload: { current: 'Temp-Passw0rd!', next: 'A-much-Better-pass-2026' }, headers: { cookie } });
  assert.equal(noCsrf.statusCode, 403);
  const changed = await call('POST', '/api/auth/change-password', { current: 'Temp-Passw0rd!', next: 'A-much-Better-pass-2026' });
  assert.equal(changed.status, 200);
  csrf = changed.json.csrf;
  assert.equal((await call('GET', '/api/sync/pull')).status, 200);
  const h = ((await q.get(`SELECT password_hash FROM users`)) as any).password_hash;
  assert.match(h, /^\$argon2id\$/);
});

const projectId = uid(); const subId = uid(); const promptId = uid();

test('sync: create, version history, field-level conflicts, cascade delete & restore', async () => {
  let r = await push([
    { entity: 'projects', op: 'create', id: projectId, data: { name: 'Business Development', status: 'in_progress', tags: ['business'] } },
    { entity: 'projects', op: 'create', id: subId, data: { name: 'Market Research', parent_id: projectId } },
    { entity: 'prompts', op: 'create', id: promptId, data: { project_id: subId, title: 'Market Research', content: 'Research {company_name} in {industry}.', type: 'mandatory' } },
  ]);
  assert.deepEqual(r.json.results.map((x: any) => x.status), ['ok', 'ok', 'ok']);
  assert.deepEqual(r.json.results[2].row.variables.map((v: any) => v.name), ['company_name', 'industry']);
  // Nested subproject is rejected.
  r = await push([{ entity: 'projects', op: 'create', id: uid(), data: { name: 'x', parent_id: subId } }]);
  assert.equal(r.json.results[0].status, 'error');

  // Edit -> version 2.
  r = await push([{ entity: 'prompts', op: 'update', id: promptId, data: { content: 'Research {company_name} deeply.' }, base: { content: 'Research {company_name} in {industry}.' }, note: 'Tighter scope' }]);
  assert.equal(r.json.results[0].row.version_no, 2);
  // A second device edits from the stale base -> conflict, server value kept.
  r = await push([{ entity: 'prompts', op: 'update', id: promptId, data: { content: 'Offline edit', description: 'desc' }, base: { content: 'Research {company_name} in {industry}.', description: '' } }]);
  assert.equal(r.json.results[0].status, 'conflict');
  assert.equal(r.json.results[0].row.content, 'Research {company_name} deeply.');
  assert.equal(r.json.results[0].row.description, 'desc'); // non-conflicting field applied
  const conflicts = await call('GET', '/api/conflicts');
  assert.equal(conflicts.json.length, 1);
  await call('POST', `/api/conflicts/${conflicts.json[0].id}/resolve`, { choice: 'both' });
  const pull = await call('GET', '/api/sync/pull?since=0');
  assert.ok(pull.json.changes.prompts.some((p: any) => p.title.includes('conflicted copy')));
  assert.ok(pull.json.changes.prompt_versions.length >= 3);

  // Restore version 1.
  r = await call('POST', `/api/prompts/${promptId}/restore`, { version_no: 1 });
  assert.equal(r.json.prompt.content, 'Research {company_name} in {industry}.');

  // Idempotent replay.
  const mid = uid();
  const m = { mid, entity: 'tasks', op: 'create', id: uid(), data: { project_id: projectId, title: 'Review market data' } };
  await call('POST', '/api/sync/push', { mutations: [m] });
  const again = await call('POST', '/api/sync/push', { mutations: [m] });
  assert.equal(again.json.results[0].status, 'ok');
  assert.equal(((await q.get(`SELECT COUNT(*) n FROM tasks`)) as any).n, 1);

  // Cascade delete and restore.
  await push([{ entity: 'projects', op: 'delete', id: projectId }]);
  assert.equal(((await q.get(`SELECT deleted FROM prompts WHERE id=?`, promptId)) as any).deleted, 1);
  const trash = await call('GET', '/api/trash');
  const batch = trash.json.find((t: any) => t.id === projectId).batch;
  await call('POST', `/api/trash/${batch}/restore`);
  assert.equal(((await q.get(`SELECT deleted FROM prompts WHERE id=?`, promptId)) as any).deleted, 0);
});

let fileId = '';
test('files: validation, encryption at rest, versions, extraction, search', async () => {
  const bad = await upload('/api/files/upload', { project_id: subId, category: 'reference' }, { name: 'fake.pdf', content: 'not a pdf' });
  assert.equal(bad.status, 415);
  const exe = await upload('/api/files/upload', { project_id: subId, category: 'reference' }, { name: 'x.exe', content: 'MZ' });
  assert.equal(exe.status, 415);
  // Binary documents go through the content-type check (it once crashed in the bundled Vercel function).
  const pdf = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');
  const pdfUp = await upload('/api/files/upload', { project_id: subId, category: 'output' }, { name: 'Brief.pdf', content: pdf });
  assert.equal(pdfUp.status, 200, JSON.stringify(pdfUp.json));
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook(); wb.addWorksheet('Data').addRow(['Revenue', 42]);
  const xlsxUp = await upload('/api/files/upload', { project_id: subId, category: 'output' }, { name: 'Numbers.xlsx', content: Buffer.from(await wb.xlsx.writeBuffer()) });
  assert.equal(xlsxUp.status, 200, JSON.stringify(xlsxUp.json));
  const up =await upload('/api/files/upload', { project_id: subId, category: 'output', description: 'Plan' }, { name: 'Business Plan.md', content: '# Plan\nZanzibar logistics strategy for {company}.' });
  assert.equal(up.status, 200, JSON.stringify(up.json));
  fileId = up.json.file.id;
  assert.equal(up.json.version.label, '1.0');
  const v2 = await upload('/api/files/upload', { target_file_id: fileId, note: 'Updated financials' }, { name: 'Business Plan.md', content: '# Plan\nZanzibar logistics strategy, revised.' });
  assert.equal(v2.json.version.label, '1.1');
  const v3 = await upload('/api/files/upload', { target_file_id: fileId, bump: 'major' }, { name: 'Business Plan.md', content: '# Final' });
  assert.equal(v3.json.version.label, '2.0');
  // Stored bytes are encrypted.
  const key = ((await q.get(`SELECT storage_key FROM version_blobs WHERE version_id=?`, up.json.version.id)) as any).storage_key;
  const { driverByName } = await import('../server/storage');
  const drv = ((await q.get(`SELECT driver FROM blobs WHERE blob_key=?`, key)) as any).driver;
  const chunks: Buffer[] = [];
  for await (const c of await driverByName(drv).get(key)) chunks.push(c as Buffer);
  const stored = Buffer.concat(chunks);
  assert.ok(stored.subarray(0, 8).toString() === 'PPMENC01' && !stored.toString().includes('Zanzibar'));
  // Old version still downloadable and intact.
  const dl = await call('GET', `/api/files/versions/${up.json.version.id}/download`);
  assert.equal(dl.raw.body, '# Plan\nZanzibar logistics strategy for {company}.');
  assert.match(String(dl.raw.headers['content-disposition']), /attachment/);
  await new Promise((r) => setTimeout(r, 400));
  const text = await call('GET', `/api/files/versions/${v2.json.version.id}/text`);
  assert.match(text.json.text, /revised/);
  const prev = await call('GET', `/api/files/versions/${up.json.version.id}/preview`);
  assert.equal(prev.json.preview.kind, 'markdown');
  // Search: latest version text is indexed (v3 has no Zanzibar), name/desc indexed.
  const s1 = await call('GET', '/api/search?q=business%20plan');
  assert.ok(s1.json.results.some((x: any) => x.kind === 'file'));
  const s2 = await call('GET', '/api/search?q=company_name&kinds=prompt');
  assert.ok(s2.json.results.length >= 1);
});

test('bulk import: preview, validation, duplicates, collections, error report', async () => {
  const XL = (await import('exceljs')).default;
  const book = new XL.Workbook();
  const sh = book.addWorksheet('Prompts');
  for (const row of [
    ['Prompt Title', 'Prompt Content', 'Prompt Type', 'Tags', 'Collection', 'Sequence'],
    ['Competitor Analysis', 'Analyze competitors in {industry}.\nLine two, with comma', 'Mandatory', 'a,b', 'Business Research', 2],
    ['Industry Research', 'Study {industry}.', '', '', 'Business Research', 1],
    ['Market Research', 'Dup title', 'Optional', '', '', ''],
    ['', 'No title', 'Optional', '', '', ''],
    ['Bad type', 'x', 'Maybe', '', '', ''],
    ['Bad seq', 'x', 'Optional', '', 'Business Research', 'abc'],
  ]) sh.addRow(row);
  const xlsx = Buffer.from(await book.xlsx.writeBuffer());
  // CSV and JSON files are refused: Excel only.
  for (const name of ['prompts.csv', 'prompts.json']) {
    const bad = multipart({ destination: 'project', project_id: subId, default_type: 'optional' }, { name, content: 'Prompt Title,Prompt Content\nA,B\n' });
    const br = await app.inject({ method: 'POST', url: '/api/import/preview', payload: bad.payload, headers: { ...bad.headers, cookie, 'x-ppm-csrf': csrf } });
    assert.equal(br.statusCode, 415, name);
  }
  const m = multipart({ destination: 'project', project_id: subId, default_type: 'optional' }, { name: 'prompts.xlsx', content: xlsx });
  const r = await app.inject({ method: 'POST', url: '/api/import/preview', payload: m.payload, headers: { ...m.headers, cookie, 'x-ppm-csrf': csrf } });
  const p = r.json();
  assert.equal(p.summary.total, 6);
  assert.equal(p.summary.valid, 2);
  assert.equal(p.summary.duplicates, 1);
  assert.equal(p.summary.errors, 3);
  assert.equal(p.rows[0].content, 'Analyze competitors in {industry}.\nLine two, with comma');
  assert.equal(p.rows[1].type, 'optional'); // default applied
  const c = await call('POST', '/api/import/commit', { previewId: p.previewId, decisions: { 4: 'rename' }, renames: { 4: 'Market Research (alt)' } });
  assert.equal(c.json.imported, 3);
  assert.equal(c.json.failed, 3);
  assert.equal(c.json.collections, 1);
  const steps = (await q.all(`SELECT p.title FROM collection_steps s JOIN prompts p ON p.id=s.prompt_id ORDER BY s.sort`)) as any[];
  assert.deepEqual(steps.map((s) => s.title), ['Industry Research', 'Competitor Analysis']);
  const rep = await call('GET', `/api/import/${c.json.jobId}/error-report`);
  assert.match(rep.raw.body, /Invalid classification/);
  // Original never overwritten.
  assert.equal(((await q.get(`SELECT content FROM prompts WHERE id=?`, promptId)) as any).content, 'Research {company_name} in {industry}.');
  // Templates download
  const t = await call('GET', '/api/import/template');
  assert.equal(t.status, 200);
  assert.match(String(t.raw.headers['content-disposition']), /prompt-import-template\.xlsx/);
  const json = await call('POST', '/api/import/preview', { destination: 'library', default_type: 'mandatory', paste: 'First\nBody one {x}\n---\nSecond\nBody two' });
  assert.equal(json.json.summary.valid, 2);
  assert.equal(json.json.rows[0].type, 'mandatory');
});

test('bulk import: input title columns, AI-pasted CSV/JSON, project picture', async () => {
  const ai = 'Here you go:\n```csv\nPrompt Title,Prompt Content,Input 1 Title,Input 2 Title,Input 3 Title,Input 4 Title\n' +
    '"Launch Plan","Write a launch plan for {Company name}.\nUse a table.","Company name","Industry","Region?","Budget"\n' +
    '"Pricing","Suggest pricing tiers.","Company name","","",""\n```\nHope this helps!';
  const r = await call('POST', '/api/import/preview', { destination: 'library', default_type: 'optional', paste: ai });
  assert.equal(r.json.summary.valid, 2, JSON.stringify(r.json.structureErrors));
  const v = r.json.rows[0].variables;
  assert.deepEqual(v.map((x: any) => [x.name, x.required, x.declared]), [['Company name', true, true], ['Industry', true, true], ['Region', false, true], ['Budget', true, true]]);
  assert.equal(r.json.rows[0].content, 'Write a launch plan for {Company name}.\nUse a table.');
  const j = await call('POST', '/api/import/preview', { destination: 'library', default_type: 'optional', paste: '```json\n[{"title":"A","content":"Do {Topic}","Input 1 Title":"Topic","inputs":["Tone?"]}]\n```' });
  assert.equal(j.json.summary.valid, 1);
  assert.deepEqual(j.json.rows[0].variables.map((x: any) => x.name), ['Tone', 'Topic']);
  const c = await call('POST', '/api/import/commit', { previewId: r.json.previewId });
  assert.equal(c.json.imported, 2);
  const saved = (await q.get(`SELECT variables FROM templates WHERE title='Launch Plan' AND deleted=0`)) as any;
  assert.equal(JSON.parse(saved.variables).length, 4, 'declared inputs survive save');
  // A workbook as an AI might return it: help sheet first, prompts on a renamed sheet, a 4th input column.
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.addWorksheet('How to use').addRow(['Fill one prompt per row']);
  const ws = wb.addWorksheet('Filled prompts');
  ws.addRow(['Prompt Title', 'Prompt Content', 'Input 1 Title', 'Input 2 Title', 'Input 3 Title', 'Input 4 Title']);
  ws.addRow(['Launch Email', 'Write a launch email for {Product name}.\nKeep it short.', 'Product name', 'Audience', 'Tone?', 'Launch date']);
  const xm = multipart({ destination: 'library', default_type: 'optional' }, { name: 'prompts-filled.xlsx', content: Buffer.from(await wb.xlsx.writeBuffer()) });
  const xr = (await app.inject({ method: 'POST', url: '/api/import/preview', payload: xm.payload, headers: { ...xm.headers, cookie, 'x-ppm-csrf': csrf } })).json();
  assert.equal(xr.summary.valid, 1, JSON.stringify(xr.structureErrors));
  assert.deepEqual(xr.rows[0].variables.map((x: any) => x.name), ['Product name', 'Audience', 'Tone', 'Launch date']);
  assert.equal(xr.rows[0].content, 'Write a launch email for {Product name}.\nKeep it short.');
  // The downloaded Excel template itself imports its example rows.
  const tx = await call('GET', '/api/import/template');
  const tb = new ExcelJS.Workbook();
  await tb.xlsx.load(tx.raw.rawPayload as any);
  const { TEMPLATE_HEADERS } = await import('../server/import');
  assert.deepEqual((tb.getWorksheet('Prompts')!.getRow(1).values as any[]).slice(1), TEMPLATE_HEADERS);
  const tm = multipart({ destination: 'library', default_type: 'optional' }, { name: 'prompt-import-template.xlsx', content: tx.raw.rawPayload });
  const tr = (await app.inject({ method: 'POST', url: '/api/import/preview', payload: tm.payload, headers: { ...tm.headers, cookie, 'x-ppm-csrf': csrf } })).json();
  assert.equal(tr.summary.total, 3, JSON.stringify(tr.structureErrors));
  // Project display picture: small data URLs only.
  const pid = uid();
  const ok = await push([{ entity: 'projects', op: 'create', id: pid, data: { name: 'Pic', avatar: 'data:image/webp;base64,UklGRg==' } }]);
  assert.equal(ok.json.results[0].status, 'ok', JSON.stringify(ok.json));
  const bad = await push([{ entity: 'projects', op: 'update', id: pid, data: { avatar: 'javascript:alert(1)' } }]);
  assert.equal(bad.json.results[0].status, 'error');
});

test('stay signed in: no idle expiry, renewal, user-agent change tolerated; idle lock when off', async () => {
  const sess = await call('GET', '/api/auth/session');
  assert.equal(sess.json.staySignedIn, true);
  assert.equal(sess.json.idleMinutes, 365 * 1440); // older app versions read this literally
  const old = new Date(Date.now() - 10 * 24 * 3600_000).toISOString();
  const soon = new Date(Date.now() + 2 * 24 * 3600_000).toISOString();
  await q.run(`UPDATE sessions SET last_seen=?, expires_at=?`, old, soon);
  const r = await call('GET', '/api/sync/pull');
  assert.equal(r.status, 200, 'idle for 10 days but still signed in');
  assert.match(String(r.raw.headers['set-cookie'] || ''), /Max-Age=31536000/);
  const row = (await q.get(`SELECT expires_at FROM sessions`)) as any;
  assert.ok(new Date(row.expires_at).getTime() > Date.now() + 300 * 24 * 3600_000, 'expiry renewed');
  const ua = await app.inject({ method: 'GET', url: '/api/sync/pull', headers: { cookie, 'user-agent': 'Browser/2.0 (updated)' } });
  assert.equal(ua.statusCode, 200, 'browser update keeps the device signed in');
  // Turn it off: the idle timeout applies again.
  assert.equal((await call('PATCH', '/api/settings', { stay_signed_in: false })).status, 200);
  assert.equal((await call('GET', '/api/auth/session')).json.idleMinutes, 30);
  await call('PATCH', '/api/settings', { stay_signed_in: true });
});

test('templates: insert creates an independent copy', async () => {
  const tid = uid();
  await push([{ entity: 'templates', op: 'create', id: tid, data: { title: 'SWOT', content: 'SWOT for {company_name}' } }]);
  const r = await call('POST', `/api/templates/${tid}/insert`, { project_id: projectId, fill: true, values: { company_name: 'Acme' } });
  assert.equal(r.json.prompt.content, 'SWOT for Acme');
  await push([{ entity: 'prompts', op: 'update', id: r.json.prompt.id, data: { content: 'Changed' } }]);
  assert.equal(((await q.get(`SELECT content FROM templates WHERE id=?`, tid)) as any).content, 'SWOT for {company_name}');
});

test('input library: drop-down options, unique titles, bulk import from Excel and pasted text', async () => {
  const a = uid(), b = uid();
  const r = await push([{ entity: 'input_lists', op: 'create', id: a, data: { name: ' {Industry}? ', options: [' SaaS', 'Retail', 'saas', '', 'Health   care'] } }]);
  assert.equal(r.json.results[0].status, 'ok', JSON.stringify(r.json));
  const row = (await q.get(`SELECT * FROM input_lists WHERE id=?`, a)) as any;
  assert.equal(row.name, 'Industry');
  assert.deepEqual(JSON.parse(row.options), ['SaaS', 'Retail', 'Health care']);
  assert.equal(!!Number(row.allow_custom), true, 'other values allowed by default');
  const dup = await push([{ entity: 'input_lists', op: 'create', id: b, data: { name: 'INDUSTRY', options: ['x'] } }]);
  assert.equal(dup.json.results[0].status, 'error', 'titles are unique ignoring case');
  await push([{ entity: 'input_lists', op: 'create', id: b, data: { name: 'Region', options: ['EU'] } }]);
  const rename = await push([{ entity: 'input_lists', op: 'update', id: b, data: { name: 'industry' } }]);
  assert.equal(rename.json.results[0].status, 'error', 'cannot rename onto an existing title');
  const tooMany = await push([{ entity: 'input_lists', op: 'create', id: uid(), data: { name: 'Big', options: Array.from({ length: 501 }, (_, i) => `o${i}`) } }]);
  assert.equal(tooMany.json.results[0].status, 'error');
  const pulled = await call('GET', '/api/sync/pull?since=0');
  assert.ok(pulled.json.changes.input_lists.some((x: any) => x.id === a), 'input lists sync to devices');

  // Template: the header row, and the file itself imports its three example inputs.
  const ExcelJS = (await import('exceljs')).default;
  const { INPUT_TEMPLATE_HEADERS } = await import('../server/inputs');
  const t = await call('GET', '/api/inputs/import/template');
  assert.match(String(t.raw.headers['content-disposition']), /input-import-template\.xlsx/);
  const tb = new ExcelJS.Workbook(); await tb.xlsx.load(t.raw.rawPayload as any);
  assert.deepEqual((tb.getWorksheet('Inputs')!.getRow(1).values as any[]).slice(1), INPUT_TEMPLATE_HEADERS);
  const preview = async (name: string, content: Buffer | string) => {
    const m = multipart({}, { name, content });
    const res = await app.inject({ method: 'POST', url: '/api/inputs/import/preview', payload: m.payload, headers: { ...m.headers, cookie, 'x-ppm-csrf': csrf } });
    return { status: res.statusCode, json: res.json() };
  };
  const tp = await preview('input-import-template.xlsx', t.raw.rawPayload);
  assert.equal(tp.json.summary.valid, 4, JSON.stringify(tp.json));
  assert.deepEqual(tp.json.rows.map((x: any) => [x.name, x.options.length, x.allowCustom, x.links, x.required]), [['Industry', 5, true, ['PRAA01', 'PRAA02'], true], ['Region', 5, true, ['PRAA01'], false], ['Tone', 4, false, [], null], ['Target audience', 0, null, ['PRAA02'], true]]);

  // A workbook as an AI might return it: help sheet first, renamed sheet, "Option N" columns, a repeated input, bad rows.
  const wb = new ExcelJS.Workbook();
  wb.addWorksheet('How to use').addRow(['Fill one input per row']);
  const ws = wb.addWorksheet('Filled inputs');
  ws.addRow(['Input Title', 'Allow other value', 'Option 1', 'Option 2', 'Option 3']);
  ws.addRow(['Company size', 'no', 'Small', 'Medium', 'Large']);
  ws.addRow(['Company Size?', '', 'Enterprise', 'Small', '']);
  ws.addRow(['', '', 'Orphan', '', '']);
  ws.addRow(['Empty', '', '', '', '']);
  const xr = await preview('inputs-filled.xlsx', Buffer.from(await wb.xlsx.writeBuffer()));
  assert.equal(xr.status, 200, JSON.stringify(xr.json));
  assert.equal(xr.json.summary.valid, 1);
  assert.equal(xr.json.summary.errors, 2);
  assert.deepEqual(xr.json.rows[0].options, ['Small', 'Medium', 'Large', 'Enterprise'], 'repeated input rows are combined');
  assert.equal(xr.json.rows[0].allowCustom, false);
  assert.match(xr.json.rows[0].warnings.join(' '), /combined/);
  assert.match(xr.json.rows.find((x: any) => x.name === 'Empty').errors.join(' '), /No options/);
  assert.equal((await preview('inputs.csv', 'Input Title,Options\nA,B\n')).status, 415, 'Excel only');

  // Pasted lists: "Title: a; b", a title line followed by one option per line, and rows copied from Excel.
  const paste = (text: string) => call('POST', '/api/inputs/import/preview', { paste: text });
  const p1 = await paste('Here you go:\n```\nIndustry: SaaS; Retail; Fintech\n\nRegion\n- Europe\n- Asia\n\nCompany size: Small, Medium, Large\n```');
  assert.deepEqual(p1.json.rows.map((x: any) => [x.name, x.options]), [['Industry', ['SaaS', 'Retail', 'Fintech']], ['Region', ['Europe', 'Asia']], ['Company size', ['Small', 'Medium', 'Large']]]);
  const p2 = await paste('Input Title\tDescription\tAllow Other Value\tOptions\nTone\tStyle\tNo\t"Formal\nFriendly"\n');
  assert.deepEqual(p2.json.rows.map((x: any) => [x.name, x.description, x.allowCustom, x.options]), [['Tone', 'Style', false, ['Formal', 'Friendly']]]);
});

test('permanent IDs: projects, prompts, inputs, templates, Input Library; backfill; two-sheet import with update', async () => {
  const { projectCodeAt, projectCodeIndex } = await import('../shared/codes');
  assert.deepEqual([0, 1, 25, 26, 675, 676, 677].map(projectCodeAt), ['AA', 'AB', 'AZ', 'BA', 'ZZ', 'AAA', 'AAB']);
  for (const n of [0, 30, 675, 676, 20000]) assert.equal(projectCodeIndex(projectCodeAt(n)), n);

  const pa = uid(), pb = uid();
  await push([{ entity: 'projects', op: 'create', id: pa, data: { name: 'Saas Blogs Maker' } }, { entity: 'projects', op: 'create', id: pb, data: { name: 'Second', code: 'ZZ' } }]);
  const ca = ((await q.get(`SELECT code FROM projects WHERE id=?`, pa)) as any).code as string;
  const cb = ((await q.get(`SELECT code FROM projects WHERE id=?`, pb)) as any).code as string;
  assert.match(ca, /^[A-Z]{2,}$/);
  assert.equal(projectCodeIndex(cb), projectCodeIndex(ca) + 1, 'client cannot choose a code; next in sequence');
  const p1 = uid(), p2 = uid(), p3 = uid();
  await push([
    { entity: 'prompts', op: 'create', id: p1, data: { project_id: pa, title: 'Blog outline', content: 'Outline a blog about {Topic} for {Audience}.', variables: [{ name: 'Tone', required: false, declared: true }] } },
    { entity: 'prompts', op: 'create', id: p2, data: { project_id: pa, title: 'Blog draft', content: 'Draft it.' } },
  ]);
  const get = async (id: string) => { const r = (await q.get(`SELECT code, variables FROM prompts WHERE id=?`, id)) as any; return { code: r.code as string, vars: JSON.parse(r.variables) as any[] }; };
  const a1 = await get(p1), a2 = await get(p2);
  assert.equal(a1.code, `PR${ca}01`);
  assert.equal(a2.code, `PR${ca}02`);
  assert.deepEqual(a1.vars.map((v) => [v.name, v.id]), [['Topic', 'I01'], ['Audience', 'I02'], ['Tone', 'I03']]);
  // Ids survive edits from clients that do not send them, new inputs continue the sequence, removed numbers are not reused.
  await push([{ entity: 'prompts', op: 'update', id: p1, data: { content: 'Outline a blog about {Topic}. Add {Keyword}.', variables: [{ name: 'Topic', required: true }, { name: 'Tone', required: false, declared: true }] } }]);
  assert.deepEqual((await get(p1)).vars.map((v) => [v.name, v.id]), [['Topic', 'I01'], ['Keyword', 'I04'], ['Tone', 'I03']]);
  // Deleting a prompt does not free its number; moving keeps the code.
  await push([{ entity: 'prompts', op: 'delete', id: p2 }]);
  await push([{ entity: 'prompts', op: 'create', id: p3, data: { project_id: pa, title: 'Blog SEO', content: 'SEO for {Topic}.' } }]);
  assert.equal((await get(p3)).code, `PR${ca}03`);
  await push([{ entity: 'prompts', op: 'update', id: p3, data: { project_id: pb } }]);
  assert.equal((await get(p3)).code, `PR${ca}03`);
  // Templates and Input Library entries.
  const t1 = uid(), l1 = uid();
  await push([{ entity: 'templates', op: 'create', id: t1, data: { title: 'T', content: 'Hello {Name}' } }, { entity: 'input_lists', op: 'create', id: l1, data: { name: 'Audience', options: ['Developers', 'Founders'] } }]);
  assert.match(((await q.get(`SELECT code FROM templates WHERE id=?`, t1)) as any).code, /^TP\d{3}$/);
  assert.match(((await q.get(`SELECT code FROM input_lists WHERE id=?`, l1)) as any).code, /^IN\d{3}$/);
  // Explicit drop-down links are kept; 'none' switches a same-title drop-down off; bad values are dropped.
  await push([{ entity: 'prompts', op: 'update', id: p3, data: { variables: [{ name: 'Topic', required: true, list_id: l1 }, { name: 'Audience', required: true, declared: true, list_id: 'none' }, { name: 'X', declared: true, list_id: 'nope', id: 'bad' }] } }]);
  const v3 = (await get(p3)).vars;
  assert.deepEqual(v3.map((v) => [v.name, v.list_id ?? null]), [['Topic', l1], ['Audience', 'none'], ['X', null]]);
  assert.ok(v3.every((v) => /^I\d{2}$/.test(v.id)) && new Set(v3.map((v) => v.id)).size === 3);
  // A new prompt whose input has the title of a library entry is linked to it.
  const p4 = uid();
  await push([{ entity: 'prompts', op: 'create', id: p4, data: { project_id: pa, title: 'Hook', content: 'Hook for {audience}' } }]);
  assert.equal((await get(p4)).vars[0].list_id, l1);
  // Search finds prompts by ID.
  const sr = await call('GET', `/api/search?q=PR${ca}01`);
  assert.ok(JSON.stringify(sr.json).includes(p1), 'search by prompt id');

  // Backfill: rows from before ids existed get them (in creation order), counters never go backwards.
  await q.run(`UPDATE prompts SET code=NULL, variables=? WHERE id=?`, JSON.stringify([{ name: 'Topic', required: true }]), p4);
  const { backfillCodes } = await import('../server/codes');
  await backfillCodes();
  const b4 = await get(p4);
  assert.equal(b4.code, `PR${ca}05`, 'new number, never a reused one');
  assert.equal(b4.vars[0].id, 'I02', 'input numbers are never reused either');
  assert.equal(((await q.get(`SELECT COUNT(*) AS n FROM prompts WHERE code IS NULL`)) as any).n, 0);

  // Two-sheet Excel import: new prompts by reference (P01 …), inputs joined by Prompt ID, options → Input Library, update by permanent ID.
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Prompts');
  ws.addRow(['Prompt ID', 'Prompt Title', 'Prompt Content', 'Prompt Type', 'Description', 'Tags', 'Collection', 'Sequence']);
  ws.addRow(['P01', 'Intro', 'Write an intro about {Topic}.', 'Mandatory', '', '', '', '']);
  ws.addRow(['p02', 'Outro', 'Write an outro.', '', '', '', '', '']);
  ws.addRow([`PR${ca}01`, 'Blog outline v2', 'Outline a blog about {Topic}. Add {Keyword}.', '', '', '', '', '']);
  const wi = wb.addWorksheet('Inputs');
  wi.addRow(['Prompt ID', 'Input Title', 'Required', 'Description', 'Options', 'Allow Other Value']);
  wi.addRow(['P01', 'Topic', 'Yes', 'What it is about', '', '']);
  wi.addRow(['P01, P02', 'Audience', 'No', '', 'Developers\nMarketers', 'No']);
  wi.addRow(['P02', 'Length', 'maybe', '', 'Short; Long', '']);
  wi.addRow(['P09', 'Lost', '', '', '', '']);
  wi.addRow([`PR${ca}01`, 'Keyword', 'No', '', '', '']);
  const m = multipart({ destination: 'project', project_id: pa, default_type: 'optional' }, { name: 'prompts-filled.xlsx', content: Buffer.from(await wb.xlsx.writeBuffer()) });
  const pr = (await app.inject({ method: 'POST', url: '/api/import/preview', payload: m.payload, headers: { ...m.headers, cookie, 'x-ppm-csrf': csrf } })).json();
  assert.deepEqual(pr.rows.map((r: any) => [r.ref, r.status]), [['P01', 'ok'], ['P02', 'ok'], [`PR${ca}01`, 'existing']], JSON.stringify(pr));
  assert.equal(pr.rows[2].existingId, p1);
  assert.match(pr.notices.join(' '), /P09/);
  assert.deepEqual(pr.rows[0].variables.map((v: any) => [v.name, v.required, v.options ?? null, v.allowCustom ?? null]), [['Topic', true, null, null], ['Audience', false, ['Developers', 'Marketers'], false]]);
  assert.deepEqual(pr.rows[1].variables.map((v: any) => v.name), ['Audience', 'Length']);
  assert.match(pr.rows[1].warnings.join(' '), /Required should be Yes or No/);
  const cm = await call('POST', '/api/import/commit', { previewId: pr.previewId, decisions: { 4: 'update' } });
  assert.equal(cm.json.imported, 2, JSON.stringify(cm.json));
  assert.equal(cm.json.updated, 1);
  assert.deepEqual(cm.json.codes.map((c: any) => [c.ref, c.code, c.action]), [['P01', `PR${ca}06`, 'created'], ['P02', `PR${ca}07`, 'created'], [`PR${ca}01`, `PR${ca}01`, 'updated']]);
  assert.deepEqual(cm.json.inputLists, { created: 1, extended: 1 }, 'Length is new; Audience gains Marketers');
  const aud = (await q.get(`SELECT options FROM input_lists WHERE id=?`, l1)) as any;
  assert.deepEqual(JSON.parse(aud.options), ['Developers', 'Founders', 'Marketers']);
  const intro = (await q.get(`SELECT variables FROM prompts WHERE code=?`, `PR${ca}06`)) as any;
  assert.deepEqual(JSON.parse(intro.variables).map((v: any) => [v.name, v.id, v.list_id ?? null]), [['Topic', 'I01', null], ['Audience', 'I02', l1]]);
  const upd = await get(p1);
  assert.equal(((await q.get(`SELECT title, version_no FROM prompts WHERE id=?`, p1)) as any).title, 'Blog outline v2');
  assert.deepEqual(upd.vars.map((v) => [v.name, v.id, v.required]), [['Topic', 'I01', true], ['Keyword', 'I04', false]], 'update keeps input ids');
  // Export → Excel with both sheets and the permanent IDs (re-importable).
  const ex = await call('GET', `/api/projects/${pa}/export-prompts?format=xlsx`);
  const eb = new ExcelJS.Workbook(); await eb.xlsx.load(ex.raw.rawPayload as any);
  const exPrompts = eb.getWorksheet('Prompts')!.getSheetValues().slice(2).map((r: any) => r[1]);
  assert.ok(exPrompts.includes(`PR${ca}01`) && exPrompts.includes(`PR${ca}06`), JSON.stringify(exPrompts));
  const exInputs = eb.getWorksheet('Inputs')!.getSheetValues().slice(2).map((r: any) => `${r[1]}|${r[2]}`);
  assert.ok(exInputs.includes(`PR${ca}06|Audience`));
  const ej = await call('GET', `/api/projects/${pa}/export-prompts?format=json`);
  assert.ok(ej.json.prompts.some((p: any) => p.id === `PR${ca}06` && p.inputs.some((i: any) => i.id === `PR${ca}06@I02` && i.options.includes('Marketers'))));
});

test('prompts can be ticked done: no new version, modified date kept, copies start not done', async () => {
  const pj = uid(), pr = uid();
  await push([{ entity: 'projects', op: 'create', id: pj, data: { name: 'Done tracking' } }, { entity: 'prompts', op: 'create', id: pr, data: { project_id: pj, title: 'Step one', content: 'Do it.' } }]);
  const row = async () => (await q.get(`SELECT done, done_at, version_no, updated_at FROM prompts WHERE id=?`, pr)) as any;
  const before = await row();
  assert.equal(Number(before.done), 0);
  await new Promise((r) => setTimeout(r, 5));
  await push([{ entity: 'prompts', op: 'update', id: pr, data: { done: true, done_at: '1999-01-01' } }]);
  const after = await row();
  assert.equal(Number(after.done), 1);
  assert.ok(after.done_at && after.done_at > '2000', 'done_at is set by the server');
  assert.equal(Number(after.version_no), Number(before.version_no), 'not a new version');
  assert.equal(after.updated_at, before.updated_at, 'modified date unchanged');
  const act = (await q.get(`SELECT summary FROM activity WHERE entity_id=? ORDER BY created_at DESC LIMIT 1`, pr)) as any;
  assert.match(act.summary, /marked done/);
  const dup = await call('POST', `/api/projects/${pj}/duplicate`, { name: 'Done tracking copy', parts: { prompts: true } });
  assert.equal(dup.status, 200, JSON.stringify(dup.json));
  const copy = (await q.get(`SELECT done FROM prompts WHERE project_id=? AND deleted=0`, dup.json.id ?? dup.json.project?.id)) as any;
  assert.equal(Number(copy.done), 0);
  await push([{ entity: 'prompts', op: 'update', id: pr, data: { done: false } }]);
  assert.equal((await row()).done_at, null);
});

test('duplicate project copies the hierarchy', async () => {
  const r = await call('POST', `/api/projects/${projectId}/duplicate`, {});
  const subs = (await q.get(`SELECT COUNT(*) n FROM projects WHERE parent_id=? AND deleted=0`, r.json.id)) as any;
  assert.equal(subs.n, 1);
  // Choose what to copy: project details, prompts, attachments.
  const n = async (sql: string, id: string) => Number(((await q.get(sql, id)) as any).n);
  const PROMPTS = `SELECT COUNT(*) n FROM prompts WHERE project_id=? AND deleted=0`;
  const FILES = `SELECT COUNT(*) n FROM files WHERE project_id=? AND deleted=0`;
  const NOTES = `SELECT COUNT(*) n FROM notes WHERE project_id=? AND deleted=0`;
  const srcFilesProject = ((await q.get(`SELECT project_id FROM files WHERE id=?`, fileId)) as any).project_id;
  await push([{ entity: 'projects', op: 'update', id: srcFilesProject, data: { description: 'Source description', color: 'green' } }]);
  await push([{ entity: 'notes', op: 'create', id: uid(), data: { project_id: srcFilesProject, title: 'N', body: 'b' } }]);
  assert.ok((await n(PROMPTS, srcFilesProject)) > 0 && (await n(FILES, srcFilesProject)) > 0);
  const onlyPrompts = (await call('POST', `/api/projects/${srcFilesProject}/duplicate`, { name: 'Prompts only', details: false, prompts: true, files: false })).json.id;
  const op = (await q.get(`SELECT * FROM projects WHERE id=?`, onlyPrompts)) as any;
  assert.equal(op.name, 'Prompts only');
  assert.equal(op.description, '');
  assert.equal(await n(PROMPTS, onlyPrompts), await n(PROMPTS, srcFilesProject));
  assert.equal(await n(FILES, onlyPrompts), 0);
  assert.equal(await n(NOTES, onlyPrompts), 0);
  const detailsFiles = (await call('POST', `/api/projects/${srcFilesProject}/duplicate`, { details: true, prompts: false, files: true })).json.id;
  const df = (await q.get(`SELECT * FROM projects WHERE id=?`, detailsFiles)) as any;
  assert.equal(df.description, 'Source description');
  assert.equal(df.color, 'green');
  assert.equal(await n(PROMPTS, detailsFiles), 0);
  assert.equal(await n(FILES, detailsFiles), await n(FILES, srcFilesProject));
  assert.equal(await n(NOTES, detailsFiles), await n(NOTES, srcFilesProject));
  const fv = (await q.get(`SELECT v.id FROM file_versions v JOIN files f ON f.id=v.file_id WHERE f.project_id=? AND v.deleted=0`, detailsFiles)) as any;
  assert.match((await call('GET', `/api/files/versions/${fv.id}/download`)).raw.body, /./, 'copied attachment downloads');
  // One switch per project section (tab).
  const cat = ((await q.get(`SELECT category FROM files WHERE id=?`, fileId)) as any).category;
  const off = { overview: false, subprojects: false, prompts: false, collections: false, reference: false, additional: false, output: false, tasks: false, notes: false };
  const onlyNotes = (await call('POST', `/api/projects/${srcFilesProject}/duplicate`, { ...off, notes: true })).json.id;
  assert.equal(await n(NOTES, onlyNotes), await n(NOTES, srcFilesProject));
  assert.equal(await n(FILES, onlyNotes), 0);
  assert.equal(await n(PROMPTS, onlyNotes), 0);
  const sameCat = (await call('POST', `/api/projects/${srcFilesProject}/duplicate`, { ...off, [cat]: true })).json.id;
  assert.equal(await n(FILES, sameCat), await n(FILES, srcFilesProject));
  const otherCats = (await call('POST', `/api/projects/${srcFilesProject}/duplicate`, { ...off, reference: cat !== 'reference', additional: cat !== 'additional', output: cat !== 'output' })).json.id;
  assert.equal(await n(FILES, otherCats), 0, 'only the chosen file sections are copied');
  const noSubs = (await call('POST', `/api/projects/${projectId}/duplicate`, { subprojects: false })).json.id;
  assert.equal(await n(`SELECT COUNT(*) n FROM projects WHERE parent_id=? AND deleted=0`, noSubs), 0);
  assert.ok((await n(PROMPTS, noSubs)) > 0);
});

test('backup: encrypted create, wrong passphrase rejected, restore verifies and restores', async () => {
  const b = await call('POST', '/api/backups', { passphrase: 'correct horse battery' });
  assert.equal(b.status, 200, JSON.stringify(b.json));
  assert.ok(b.json.encrypted);
  await push([{ entity: 'projects', op: 'create', id: uid(), data: { name: 'After backup' } }]);
  const wrong = await call('POST', '/api/backups/restore', { name: b.json.name, passphrase: 'nope nope nope' });
  assert.equal(wrong.status, 400);
  const ok = await call('POST', '/api/backups/restore', { name: b.json.name, passphrase: 'correct horse battery' });
  assert.equal(ok.status, 200, JSON.stringify(ok.json));
  assert.equal(((await q.get(`SELECT COUNT(*) n FROM projects WHERE name='After backup'`)) as any).n, 0);
  const versions = (await q.all(`SELECT id FROM file_versions WHERE file_id=? ORDER BY major, minor`, fileId)) as any[];
  const dl = await call('GET', `/api/files/versions/${versions[0].id}/download`);
  assert.match(dl.raw.body, /Zanzibar/);
  // Still logged in with the current password after restore.
  assert.equal((await call('GET', '/api/sync/pull')).status, 200);
});


test('serverless transfer: chunked upload, partial download, setup & cron guards', async () => {
  const { config } = await import('../server/config');
  const chunk = config.transferChunk || 256 * 1024;
  // ~700 KB random-ish payload as a .txt-compatible UTF-8 body
  const big = Buffer.from(Array.from({ length: 700_000 }, (_, i) => String.fromCharCode(97 + (i * 7919) % 26)).join(''));
  const uploadId = uid();
  const parts = Math.ceil(big.length / chunk);
  for (let n = 0; n < parts; n++) {
    const r = await app.inject({ method: 'PUT', url: `/api/uploads/${uploadId}/${n}`, payload: big.subarray(n * chunk, (n + 1) * chunk), headers: { 'content-type': 'application/octet-stream', cookie, 'x-ppm-csrf': csrf } });
    assert.equal(r.statusCode, 200, r.body);
  }
  const fin = await call('POST', '/api/files/upload', { upload_id: uploadId, parts, filename: 'big.txt', project_id: subId, category: 'additional' });
  assert.equal(fin.status, 200, JSON.stringify(fin.json));
  const vid = fin.json.version.id;
  if (config.transferChunk) {
    const got: Buffer[] = [];
    for (let n = 0; ; n++) {
      const r = await app.inject({ method: 'GET', url: `/api/files/versions/${vid}/download?part=${n}`, headers: { cookie } });
      got.push(r.rawPayload);
      if (n + 1 >= Number(r.headers['x-ppm-parts'])) break;
    }
    assert.ok(Buffer.concat(got).equals(big), 'reassembled download matches');
  } else {
    const r = await app.inject({ method: 'GET', url: `/api/files/versions/${vid}/download`, headers: { cookie } });
    assert.ok(r.rawPayload.equals(big));
  }
  // Setup endpoint refuses once an account exists; cron refuses without the secret.
  assert.equal((await call('POST', '/api/setup', { token: 'x', username: 'someone', password: 'Another-Long-Pass-1' })).status, 404);
  assert.equal((await call('GET', '/api/cron')).status, 401);
});
