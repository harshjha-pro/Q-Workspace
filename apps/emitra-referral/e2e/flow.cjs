const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:4173';
const SHOTS = process.argv[2] || '.';
const log = (...a) => console.log('✔', ...a);
let PAGE;
async function login(page, mobile) {
  await page.evaluate(() => { localStorage.removeItem('emr.session'); sessionStorage.clear(); }).catch(() => {});
  await page.goto(BASE + '/login/');
  await page.getByLabel('Mobile number').fill(mobile);
  await page.getByRole('button', { name: /Continue/ }).click();
  await page.waitForURL(/otp/);
  await page.locator('input').first().fill('123456');
  await page.waitForURL(u => !/login/.test(u.toString()), { timeout: 10000 });
  if (/access/.test(page.url())) {
    await page.locator('main button.card:not([disabled])').first().click();
    await page.waitForURL(u => !/access/.test(u.toString()));
  }
  if (/notifications-permission/.test(page.url())) { await page.getByRole('button', { name: 'Not Now' }).click(); await page.waitForURL(u => !/notifications-permission/.test(u.toString())); }
  await page.waitForTimeout(500);
}
const dbOf = (page) => page.evaluate(() => new Promise((res) => {
  const r = indexedDB.open('keyval-store');
  r.onsuccess = () => { const tx = r.result.transaction('keyval').objectStore('keyval').get('emr.db'); tx.onsuccess = () => res(tx.result); };
}));
const settle = (page) => page.waitForTimeout(700); // let debounced IndexedDB save run
let PNG; const _PNG0 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAEAAAAAwCAIAAAAuKetIAAAAQklEQVR42u3OMQ0AAAgDsM2/aFCBQ5MaaNPHFhgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGBgYGLwYXc0AAX0Nv6EAAAAASUVORK5CYII=', 'base64');

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage(); PAGE = page;
  { const tmp = await b.newPage({ viewport: { width: 600, height: 400 } }); await tmp.setContent('<div style="padding:40px;font:28px sans-serif;background:#fff;border:6px solid #123">GOVT OF RAJASTHAN<br>Registration Certificate<br>RJ14 XY 1234</div>'); PNG = await tmp.screenshot(); await tmp.close(); }
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));

  // ── 1. Partner creates a referral with a real upload ──
  await login(page, '9876543210');
  await page.screenshot({ path: `${SHOTS}/01-partner-home.png` });
  await page.goto(BASE + '/partner/new/');
  await page.getByTestId('svc-transfer').click();
  await page.getByTestId('services-continue').click();
  await page.waitForURL(/customer/);
  await page.getByPlaceholder('98765 43210').fill('9123456780');
  await page.getByPlaceholder('Rahul Sharma').fill('Test Customer');
  await page.getByPlaceholder('RJ14AB1234').fill('RJ14XY' + String(Date.now()).slice(-4));
  await page.getByTestId('customer-continue').click();
  await page.waitForURL(/details|duplicate/);
  for (const f of await page.locator('input[data-testid^=field-]').all()) {
    if (await f.inputValue()) continue;
    const id = await f.getAttribute('data-testid');
    await f.fill(/year/.test(id) ? '2019' : /chassis/.test(id) ? '12345' : /engine/.test(id) ? 'EN12345' : /number|_no/.test(id) ? '12345' : 'TEST');
  }
  await page.screenshot({ path: `${SHOTS}/02-details.png` });
  await page.getByTestId('details-continue').click();
  await page.waitForURL(/documents/);
  const draftUrl = page.url();
  let guard = 0;
  while (guard++ < 8) {
    const link = page.getByRole('link', { name: /Capture \/ Upload/ }).first();
    if (!(await link.count())) break;
    await link.click();
    await page.waitForURL(/capture/);
    await page.getByTestId('gallery-input').setInputFiles({ name: 'doc.png', mimeType: 'image/png', buffer: PNG });
    await page.getByRole('button', { name: /^Save/ }).click();
    await page.waitForURL(/documents/);
  }
  await page.screenshot({ path: `${SHOTS}/03-documents.png` });
  await page.getByTestId('docs-continue').click();
  await page.waitForURL(/uploads/);
  await page.getByTestId('uploads-continue').waitFor();
  await page.waitForFunction(() => !document.querySelector('[data-testid=uploads-continue]').disabled, null, { timeout: 20000 });
  await page.getByTestId('uploads-continue').click();
  await page.waitForURL(/amount/);
  await page.getByTestId('amount-input').fill('1500');
  await page.getByTestId('amount-continue').click();
  await page.waitForURL(/consent/);
  await page.getByTestId('consent-check').click();
  await page.getByTestId('consent-continue').click();
  await page.waitForURL(/review/);
  await page.screenshot({ path: `${SHOTS}/04-review.png`, fullPage: true });
  await page.getByTestId('submit-referral').click();
  await page.waitForURL(/submitted|duplicate/);
  if (/duplicate/.test(page.url())) throw new Error('unexpected duplicate');
  const refId = (await page.getByTestId('submitted-id').innerText()).trim();
  log('partner submitted referral', refId);
  await page.screenshot({ path: `${SHOTS}/05-submitted.png` });
  await settle(page);
  let db = await dbOf(page);
  const ref = db.referrals.find(r => r.id === refId);
  if (!ref || ref.status !== 'submitted') throw new Error('referral not stored');
  if (db.docs.filter(d => d.referralId === refId).length === 0) throw new Error('docs not attached');
  log('stored with', db.docs.filter(d => d.referralId === refId).length, 'docs; locked rate', ref.lines.map(l => l.lockedRate + '% (' + l.rateSource + ')').join(','), 'commission', ref.lines.map(l => l.commission).join(','));

  // Tracking link
  await page.goto(BASE + `/partner/referral/share/?id=${refId}`);
  const href = await page.locator('a[href*="/track/"], [data-track-url]').first().getAttribute('href').catch(() => null);
  log('share page ok', href ? href.slice(0, 60) : '(no link anchor)');

  // ── 2. Admin accepts, moves stages, completes ──
  await login(page, '9000000001');
  await page.screenshot({ path: `${SHOTS}/06-admin-dashboard.png` });
  await page.goto(BASE + `/admin/referral/?id=${refId}`);
  await page.getByTestId('accept-ref').click();
  await settle(page);
  log('admin accepted');
  await page.screenshot({ path: `${SHOTS}/07-admin-referral.png`, fullPage: true });
  await page.goto(BASE + `/admin/referral/stage/?id=${refId}`);
  await page.locator('[data-testid^=stage-]:not([data-testid=stage-save])').last().click();
  await page.getByTestId('stage-save').click();
  await settle(page);
  db = await dbOf(page);
  const done = db.referrals.find(r => r.id === refId);
  if (!done.completedAt) throw new Error('not completed: ' + done.status);
  log('admin completed referral; status', done.status);

  // ── 3. Partner pays oldest due statement; admin verifies + settles ──
  await login(page, '9876543210');
  await page.goto(BASE + '/partner/money/');
  await page.screenshot({ path: `${SHOTS}/08-money.png`, fullPage: true });
  await page.goto(BASE + '/partner/money/pay/');
  if (await page.getByTestId('ive-paid').waitFor({ timeout: 5000 }).then(() => true, () => false)) {
    const amt = await page.getByTestId('pay-amount').innerText();
    await page.screenshot({ path: `${SHOTS}/09-pay.png`, fullPage: true });
    await page.getByTestId('ive-paid').click();
    await page.waitForURL(/confirm/);
    await page.getByTestId('utr-input').fill('UTR' + Date.now());
    await page.getByTestId('submit-utr').click();
    await page.getByText('Payment Submitted Successfully').waitFor();
    await page.screenshot({ path: `${SHOTS}/09a-paid.png` });
    await settle(page);
    log('partner submitted payment', amt);
    db = await dbOf(page);
    const pay = db.payments.sort((a, c) => c.submittedAt - a.submittedAt)[0];
    await login(page, '9000000001');
    await page.goto(BASE + `/admin/settlements/payment/?id=${pay.id}`);
    await page.getByTestId('pay-verify').click();
    await settle(page);
    await page.screenshot({ path: `${SHOTS}/09b-verified.png` });
    await page.getByTestId('pay-settle').click();
    await page.waitForURL(/settle/);
    await page.getByTestId('settle-check').check();
    await page.getByTestId('settle-confirm').click();
    await settle(page);
    db = await dbOf(page);
    const p2 = db.payments.find(x => x.id === pay.id);
    if (p2.status !== 'settled') throw new Error('payment not settled: ' + p2.status);
    log('admin verified and settled payment');
  } else { log('no due statement', page.url()); console.log((await page.locator('body').innerText()).slice(0, 300)); }

  // ── 4. Onboarding approval & suspend ──
  await login(page, '9000000001');
  await page.goto(BASE + '/admin/partner/?id=p-soni');
  await page.getByTestId('approve-partner').click();
  await settle(page);
  db = await dbOf(page);
  if (db.partners.find(p => p.id === 'p-soni').status !== 'active') throw new Error('approve failed');
  log('partner onboarding approved');
  await page.goto(BASE + '/admin/partner/status/?id=p-soni');
  await page.locator('select').first().selectOption({ index: 2 });
  await page.getByTestId('suspend-typed').fill('SUSPEND');
  await page.getByTestId('suspend-confirm').click();
  await settle(page);
  db = await dbOf(page);
  if (db.partners.find(p => p.id === 'p-soni').status !== 'suspended') throw new Error('suspend failed');
  log('partner suspended');
  await login(page, '9811100099').catch(() => {});
  if (!/suspended/.test(page.url())) throw new Error('suspended partner not blocked: ' + page.url());
  log('suspended partner blocked at', page.url().replace(BASE, ''));

  // ── 5. Announcement & audit ──
  await login(page, '9000000001');
  await page.goto(BASE + '/admin/announcements/');
  await page.getByTestId('new-announcement').click();
  await page.getByTestId('ann-title').fill('Holiday notice');
  await page.getByTestId('ann-message').fill('RTO closed on Monday.');
  await page.getByTestId('ann-publish').click();
  await settle(page);
  log('announcement published');
  await page.goto(BASE + '/admin/audit/');
  log('audit', await page.getByTestId('audit-count').innerText());
  await page.screenshot({ path: `${SHOTS}/10-audit.png` });

  // ── 6. Training mode ──
  await login(page, '9876543210');
  await page.goto(BASE + '/partner/notifications/');
  await page.screenshot({ path: `${SHOTS}/11-partner-notifs.png` });
  await page.goto(BASE + '/partner/training/');
  await page.getByTestId('start-training').click();
  await page.waitForURL(/new/);
  log('training draft started at', page.url().replace(BASE, ''));

  console.log('errors:', [...new Set(errors)].slice(0, 10));
  await b.close();
})().catch(async e => { console.error('FAIL', e.message.split('\n')[0], '@', PAGE && PAGE.url()); console.error(e.stack.split('\n').find(l => l.includes('flow.js'))); if (PAGE) { await PAGE.screenshot({ path: SHOTS + '/fail.png' }).catch(() => {}); console.error((await PAGE.locator('body').innerText().catch(() => '')).slice(0, 400)); } process.exit(1); });
