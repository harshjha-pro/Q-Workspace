const { chromium } = require('playwright');
const BASE='http://localhost:4173';
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844}});const page=await ctx.newPage();
const errs=[];page.on('pageerror',e=>errs.push(e.message));
await page.goto(BASE+'/login/');await page.getByLabel('Mobile number').fill('9876543210');await page.getByRole('button',{name:/Continue/}).click();await page.waitForURL(/otp/);await page.locator('input').first().fill('123456');await page.waitForURL(/access/);await page.locator('main button.card:not([disabled])').first().click();await page.waitForTimeout(800);
// tracking link from share page
await page.goto(BASE+'/partner/referrals/');await page.waitForTimeout(600);
const first=await page.locator('[data-testid^=ref-]').first().getAttribute('data-testid');const id=first.slice(4);
await page.goto(BASE+'/partner/referral/share/?id='+id);await page.waitForTimeout(600);
const html=await page.content();const m=html.match(/\/track\/\?d=[A-Za-z0-9_\-%=.]+/);console.log('track link found:',!!m);
const c2=await b.newContext({viewport:{width:390,height:844}});const p2=await c2.newPage();await p2.goto(BASE+m[0]);await p2.waitForTimeout(800);
const t=await p2.locator('body').innerText();console.log('track page (no login):',t.slice(0,160).replace(/\n/g,' | '));
console.log('mobile masked:', !/9\d{9}/.test(t));
// SW + offline
await page.goto(BASE+'/partner/');await page.waitForTimeout(500);
const ready=await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;return !!r.active});console.log('sw active',ready);
await page.waitForFunction(async()=>{const k=await caches.keys();let n=0;for(const x of k)n+=(await (await caches.open(x)).keys()).length;return n>250},null,{timeout:60000});
await ctx.setOffline(true);
for(const u of ['/partner/','/partner/money/','/partner/new/','/partner/referral/?id='+id]){await page.goto(BASE+u);await page.waitForTimeout(700);console.log('offline',u,'->',(await page.locator('body').innerText()).slice(0,50).replace(/\n/g,' | '));}
await ctx.setOffline(false);
// Hindi
await page.goto(BASE+'/partner/profile/settings/');await page.waitForTimeout(500);
await page.getByText('हिंदी').first().click().catch(()=>page.getByRole('button',{name:/Hindi/}).first().click());await page.waitForTimeout(400);
await page.goto(BASE+'/partner/');await page.waitForTimeout(600);console.log('hindi home:',(await page.locator('body').innerText()).slice(0,120).replace(/\n/g,' | '));
await page.screenshot({path:(process.env.SHOTS||'.')+'/12-hindi.png'});
console.log('errors',errs);await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
