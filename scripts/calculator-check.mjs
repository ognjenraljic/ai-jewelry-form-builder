// Tab Calculator (29.11.2026): staff ruta POST /api/portal/calculator/lead pravi pravi upit (izvor "calculator"), bez Turnstile-a,
// sa limitom po radnji; forma kupca (/api/leads) ostaje kakva je bila.
//   node scripts/mock-ghl.mjs 8969 & node scripts/mock-openai.mjs 8970 log.json &
//   wrangler dev --port 8973 --test-scheduled --var GHL_BASE:http://127.0.0.1:8969 --var OPENAI_BASE:http://127.0.0.1:8970 --var OPENAI_API_KEY:mock \
//     --var TURNSTILE_SITE_KEY:1x00000000000000000000AA --var TURNSTILE_SECRET:1x0000000000000000000000000000000AA
//   BASE=http://127.0.0.1:8973 GHL=http://127.0.0.1:8969 node scripts/calculator-check.mjs
import { readFileSync } from 'node:fs';
import { SUGGESTED_PRICING } from '../public/pricing.js';

const BASE = process.env.BASE || 'http://127.0.0.1:8973';
const GHL = process.env.GHL || 'http://127.0.0.1:8969';
const TOKEN = readFileSync(new URL('../.dev.vars', import.meta.url), 'utf8').match(/^ADMIN_TOKEN=(.+)$/m)[1].trim();
const H = { 'x-admin-token': TOKEN, 'content-type': 'application/json' };
let fails = 0; let passes = 0;
const ok = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (c) passes++; else fails++; };
const j = async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tag = Math.random().toString(36).slice(2, 7);
const ANS = { type: 'grillz', style: 'set', metal: 'yellow-gold', karat: '14K', teeth: 'T3,T4,T5,T6,T7,T8', stones: 'lab', coverage: 'full', budget: '$1,500 - $2,500' };

async function mk(name, { ghl = false } = {}) {
  const client = (await fetch(`${BASE}/api/admin/clients`, { method: 'POST', headers: H, body: JSON.stringify({ name: `${name} ${tag}` }) }).then(j)).body.client;
  const form = (await fetch(`${BASE}/api/admin/forms`, { method: 'POST', headers: H, body: JSON.stringify({ clientId: client.id, template: 'custom-enquiry' }) }).then(j)).body.form;
  const link = (await fetch(`${BASE}/api/admin/clients/${client.id}/portal-link`, { method: 'POST', headers: H, body: '{}' }).then(j)).body.url;
  const C = { 'x-portal-token': link.match(/k=([a-z0-9]+)/)[1] };
  await fetch(`${BASE}/api/portal/pricing`, { method: 'PUT', headers: { ...C, 'content-type': 'application/json' }, body: JSON.stringify({ pricing: { ...SUGGESTED_PRICING, quoteInfo: `${name}\n1550 Larimer St, Denver, CO` } }) });
  if (ghl) {
    await fetch(`${BASE}/api/portal/ghl`, { method: 'PUT', headers: { ...C, 'content-type': 'application/json' }, body: JSON.stringify({ token: 'pit-local-test-token-1234567890', locationId: 'LOC1234567890ab', pipelineId: 'pipe1', stages: { new: 'st-new', won: 'st-won' }, enabled: true, hook: 'create' }) });
    await fetch(`${BASE}/api/portal/ghl/fields`, { method: 'POST', headers: C, body: '{}' });
  }
  return { client, form, C };
}
function body(formId, over = {}, { sms = false, mkt = false, consent = true, answers = ANS, file = false } = {}) {
  const fd = new FormData();
  const email = `enrique-${Math.random().toString(36).slice(2, 7)}@example.com`;
  for (const [k, v] of Object.entries({ formId, name: 'Walk In Customer', email, phone: '303 555 0188', ...over })) fd.set(k, v);
  if (consent) fd.set('consent', 'yes');
  if (sms) fd.set('sms_consent', 'yes');
  if (mkt) fd.set('sms_marketing', 'yes');
  fd.set('answers', JSON.stringify(answers));
  return { fd, email };
}
const staff = (C, fd) => fetch(`${BASE}/api/portal/calculator/lead`, { method: 'POST', headers: C, body: fd }).then(j);
const leads = (C) => fetch(`${BASE}/api/portal/leads`, { headers: C }).then(j);

const A = await mk('Calc Shop', { ghl: true });
const B = await mk('Other Shop');

// ---------- Prijava, view-as, tuđa i arhivirana forma ----------
{
  const { fd } = body(A.form.id);
  ok((await fetch(`${BASE}/api/portal/calculator/lead`, { method: 'POST', body: fd }).then(j)).status === 401, 'bez portal tokena 401');
  const bad = await fetch(`${BASE}/api/portal/calculator/lead`, { method: 'POST', headers: { 'x-portal-token': 'x'.repeat(40) }, body: body(A.form.id).fd }).then(j);
  ok(bad.status === 401, 'pogrešan portal token 401');
  const va = (await fetch(`${BASE}/api/admin/clients/${A.client.id}/view-as`, { method: 'POST', headers: H }).then(j)).body;
  const r = await staff({ 'x-portal-token': va.token }, body(A.form.id).fd);
  ok(r.status === 403, 'view-as (admin pregled) 403');
  const foreign = await staff(A.C, body(B.form.id).fd);
  ok(foreign.status === 404, 'forma drugog klijenta 404');
  ok((await leads(B.C)).body.leads.length === 0, 'tuđa forma nije dobila lead');
  const gone = await staff(A.C, body('nema-takve-forme').fd);
  ok(gone.status === 400 || gone.status === 404, 'nepostojeća forma odbijena');
}

// ---------- Pravi lead ----------
const withAll = body(A.form.id, {}, { sms: true, mkt: true });
const made = await staff(A.C, withAll.fd);
ok(made.status === 200 && made.body.leadId && made.body.token && /\/p\/[a-z0-9]{16,32}$/.test(made.body.pageUrl || ''), 'staff ruta pravi lead bez Turnstile-a i vraća stranicu kupca');
ok(made.body.name === 'Walk In Customer' && made.body.email === withAll.email, 'odgovor nosi ime i mejl');
const listed = (await leads(A.C)).body.leads.find((x) => x.id === made.body.leadId);
ok(listed?.source === 'calculator', 'lead nosi izvor "calculator"');
ok(listed?.sms?.ok === true && listed?.sms?.mkt === true, 'pristanci sa forme: SMS i marketing (potvrdio zlatar)');
let L = listed;
for (let i = 0; i < 40 && !(L?.quotes?.picked?.msg); i++) { await sleep(500); L = (await leads(A.C)).body.leads.find((x) => x.id === made.body.leadId); }
ok(!!L?.quotes?.picked?.msg || !!L?.quoteSend, 'autoQuote napisao poruku Estimated price (picked)');
ok(L?.page?.url === new URL(made.body.pageUrl).pathname, 'lead ima stranicu kupca');
const pg = await fetch(made.body.pageUrl.replace(/^https?:\/\/[^/]+/, BASE));
ok(pg.status === 200, 'stranica kupca se otvara');
// render istim putem kao kupac (token leada)
const rr = await fetch(`${BASE}/api/leads/${made.body.leadId}/renders`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: made.body.token }) }).then(j);
ok(rr.status === 200 && rr.body.url, `AI render za lead (${rr.status})`);
// GHL: kontakt i tagovi pristanka
await sleep(2500);
const st = await fetch(`${GHL}/_state`).then((r) => r.json());
const contact = Object.values(st.contacts).find((c) => c.email === withAll.email);
ok(!!contact, 'kontakt poslan u GHL');
ok(contact?.tags?.includes('sms consent') && contact?.tags?.includes('sms marketing consent'), `tagovi sms consent i sms marketing consent (${(contact?.tags || []).join(', ')})`);
const none = body(A.form.id, {}, { sms: false, mkt: false });
const made2 = await staff(A.C, none.fd);
let c2;
for (let i = 0; i < 20 && !c2; i++) { await sleep(500); c2 = Object.values((await fetch(`${GHL}/_state`).then((r) => r.json())).contacts).find((c) => c.email === none.email); }
const l2 = (await leads(A.C)).body.leads.find((x) => x.id === made2.body.leadId);
ok(l2?.sms?.ok === false && l2?.sms?.mkt === false, 'bez checkboxova pristanak SMS i marketing = ne');
ok(made2.status === 200 && c2 && !c2.tags.includes('sms consent') && !c2.tags.includes('sms marketing consent'), 'bez checkboxova nema SMS tagova');

// ---------- Validacija i moderacija ----------
ok((await staff(A.C, body(A.form.id, {}, { consent: false }).fd)).status === 400, 'bez pristanka uslova 400');
ok((await staff(A.C, body(A.form.id, { email: 'nije-mejl' }).fd)).status === 400, 'loš mejl 400');
ok((await staff(A.C, body(A.form.id, { phone: '12' }).fd)).status === 400, 'loš telefon 400');
const flagged = await staff(A.C, body(A.form.id, {}, { answers: { ...ANS, vision: 'FLAGME please' } }).fd);
ok(flagged.status === 400 && /can't create a preview/i.test(flagged.body.error || ''), 'moderacija teksta radi i u staff ruti');
const nolead = (await leads(A.C)).body.leads.filter((x) => /flagme/i.test(JSON.stringify(x.answers || {})));
ok(nolead.length === 0, 'označen tekst ne pravi lead');

// ---------- Forma kupca ostaje ista ----------
{
  const { fd, email } = body(A.form.id, {}, { sms: true });
  const noTs = await fetch(`${BASE}/api/leads`, { method: 'POST', body: fd }).then(j);
  ok(noTs.status === 400 && /human/i.test(noTs.body.error || ''), 'forma kupca bez Turnstile tokena i dalje 400 (Turnstile uključen)');
  // Lokalni Turnstile ključ (1x...AA) uvijek prolazi: forma kupca sa tokenom pravi lead, izvor ostaje prazan.
  const { fd: fd2, email: email2 } = body(A.form.id);
  fd2.set('cf-turnstile-response', 'any-token');
  const cust = await fetch(`${BASE}/api/leads`, { method: 'POST', body: fd2 }).then(j);
  ok(cust.status === 200 && cust.body.leadId && !cust.body.pageUrl, 'forma kupca sa Turnstile tokenom pravi lead (stari odgovor, bez pageUrl)');
  ok((await leads(A.C)).body.leads.find((x) => x.email === email2)?.source === null, 'izvor kupčevog leada je prazan');
  const cfg = await fetch(`${BASE}/api/forms/${A.form.id}`).then(j);
  ok(!!cfg.body.turnstile, 'konfiguracija forme kupca i dalje nosi Turnstile ključ');
  ok(!(await leads(A.C)).body.leads.some((x) => x.email === email), 'odbijen lead kupca nije upisan');
}
// ---------- Arhivirana forma ----------
{
  const C2 = await mk('Archive Shop');
  await fetch(`${BASE}/api/admin/forms/${C2.form.id}/archive`, { method: 'POST', headers: H, body: JSON.stringify({ archived: true }) });
  const r = await staff(C2.C, body(C2.form.id).fd);
  ok(r.status === 400, `arhivirana forma 400 (${r.status})`);
}
// ---------- Limit po radnji: 60 na sat ----------
{
  const L2 = await mk('Limit Shop');
  let made60 = 0; let last = null;
  for (let i = 0; i < 61; i++) { last = await staff(L2.C, body(L2.form.id).fd); if (last.status === 200) made60++; }
  ok(made60 === 60 && last.status === 429, `limit po radnji: ${made60} napravljeno, 61. = ${last.status}`);
  const other = await staff(A.C, body(A.form.id).fd);
  ok(other.status === 200, 'limit jedne radnje ne dira drugu');
}
console.log(`\n${passes} OK, ${fails} FAIL`);
process.exit(fails ? 1 : 0);
