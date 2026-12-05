const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:4173';
const fs = require('fs');
const pages = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).pages;

async function login(page, mobile) {
  await page.goto(BASE + '/login/');
  await page.getByLabel('Mobile number').fill(mobile);
  await page.getByRole('button', { name: /Continue/ }).click();
  await page.waitForURL(/otp/);
  await page.locator('input').first().fill('123456');
  await page.waitForURL(u => !/login/.test(u.toString()), { timeout: 10000 });
  await page.waitForTimeout(800);
}
async function dbOf(page) {
  return page.evaluate(() => new Promise((res) => {
    const r = indexedDB.open('keyval-store');
    r.onsuccess = () => { const tx = r.result.transaction('keyval').objectStore('keyval').get('emr.db'); tx.onsuccess = () => res(tx.result); };
  }));
}
(async () => {
  const b = await chromium.launch();
  const results = [];
  for (const [role, mobile, prefix] of [['partner', '9876543210', '/partner/'], ['admin', '9000000001', '/admin/'], ['staff', '9000000002', '/admin/'], ['subuser', '9876511111', '/partner/']]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push('pageerror ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
    await login(page, mobile);
    const db = await dbOf(page);
    const me = db.users.find(u => u.mobile === mobile);
    const ref = db.referrals.find(r => (role === 'admin' || role === 'staff' || r.partnerId === me.partnerId) && r.status === 'in_progress');
    const done = db.referrals.find(r => (role === 'admin' || role === 'staff' || r.partnerId === me.partnerId) && r.completedAt);
    const rej = db.referrals.find(r => (role === 'admin' || role === 'staff' || r.partnerId === me.partnerId) && r.status === 'rejected') || ref;
    const doc = db.docs.find(d => d.referralId === ref.id);
    const pay = db.payments[0];
    const p = db.partners.find(x => x.status === 'active');
    const svc = db.services[0];
    const staff = db.users.find(u => u.role === 'admin_staff');
    const q = {
      '/partner/referral/': `id=${ref.id}`, '/partner/referral/rejected/': `id=${rej.id}`, '/partner/referral/archived/': `id=${done.id}`,
      '/admin/referral/': `id=${ref.id}`, '/admin/referral/doc/': `id=${ref.id}&doc=${doc && doc.id}`, '/admin/partner/': `id=${p.id}`,
      '/admin/service/': `id=${svc.id}`, '/admin/settlements/payment/': `id=${pay && pay.id}`, '/admin/staff/': `id=${staff.id}`,
      '/admin/settlements/statement/': `p=${p.id}`, '/admin/commission/edit/': `p=${p.id}&s=${svc.id}`, '/admin/commission/rule/': `p=${p.id}&s=${svc.id}`,
      '/admin/archive/view/': `id=${done.id}`, '/track/': '',
    };
    const qFor = (path) => { const k = Object.keys(q).sort((a, c) => c.length - a.length).find(k => path.startsWith(k)); return k ? q[k] : ''; };
    for (const path of pages.filter(x => x.startsWith(prefix))) {
      errs.length = 0;
      const url = BASE + path + (qFor(path) ? '?' + qFor(path) : '');
      await page.goto(url, { waitUntil: 'load' });
      await page.waitForTimeout(450);
      const body = await page.locator('body').innerText().catch(() => '');
      const bad = /Application error|Unhandled Runtime Error|This page could not be found|not found/i.test(body) && !/No .* found/i.test(body) ? 'BODY:' + body.slice(0, 120).replace(/\n/g, ' ') : '';
      const final = page.url().replace(BASE, '');
      if (errs.length || bad || !final.startsWith(path.split('?')[0].replace(/\/$/, ''))) results.push({ role, path: path + (qFor(path) ? '?' + qFor(path) : ''), final, errs: [...new Set(errs)].slice(0, 3), bad });
    }
    await ctx.close();
  }
  await b.close();
  console.log(JSON.stringify(results, null, 1));
  console.log('issues:', results.length);
})();
