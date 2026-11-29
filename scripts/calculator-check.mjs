// Tab Calculator (29.11.2026): staff ruta POST /api/portal/calculator/lead pravi pravi upit (izvor "calculator"), bez Turnstile-a,
// sa limitom po radnji; forma kupca (/api/leads) ostaje kakva je bila.
// 30.11.2026: prvo slika i video (skica: POST /calculator/draft, nevidljiva), pa kontakt i objava (POST /calculator/publish).
//   node scripts/mock-ghl.mjs 8969 & node scripts/mock-openai.mjs 8970 log.json &
//   wrangler dev --port 8973 --test-scheduled --var GHL_BASE:http://127.0.0.1:8969 --var OPENAI_BASE:http://127.0.0.1:8970 --var OPENAI_API_KEY:mock \
//     --var TURNSTILE_SITE_KEY:1x00000000000000000000AA --var TURNSTILE_SECRET:1x0000000000000000000000000000000AA
//   BASE=http://127.0.0.1:8973 GHL=http://127.0.0.1:8969 node scripts/calculator-check.mjs
import { readFileSync } from 'node:fs';
import { SUGGESTED_PRICING } from '../public/pricing.js';

const BASE = process.env.BASE || 'http://127.0.0.1:8973';
const GHL = process.env.GHL || 'http://127.0.0.1:8969';
const OAI_LOG = process.env.OAI_LOG || '';
const PIKA = process.env.PIKA || '';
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
let contact;
for (let i = 0; i < 30 && !contact; i++) { await sleep(500); contact = Object.values((await fetch(`${GHL}/_state`).then((r) => r.json())).contacts).find((c) => c.email === withAll.email); }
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

// ---------- Skica: prvo slika i video, kontakt tek pri objavi (30.11.2026) ----------
{
  const D = await mk('Draft Shop', { ghl: true });
  const D2 = await mk('Draft Other');
  await fetch(`${BASE}/api/portal/workflows`, { method: 'PUT', headers: { ...D.C, 'content-type': 'application/json' }, body: JSON.stringify({ on: true, holdout: 0 }) });
  const draft = (C, fd) => fetch(`${BASE}/api/portal/calculator/draft`, { method: 'POST', headers: C, body: fd }).then(j);
  const publish = (C, b) => fetch(`${BASE}/api/portal/calculator/publish`, { method: 'POST', headers: { ...C, 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(j);
  const oaiCount = () => (OAI_LOG ? JSON.parse(readFileSync(OAI_LOG, 'utf8')).filter((x) => /images/.test(x.path || '')).length : 0);
  const pikaCount = async () => (PIKA ? JSON.stringify(await fetch(`${PIKA}/__log`).then((r) => r.json())).length : 0);
  const ghlN = async () => Object.values((await fetch(`${GHL}/_state`).then((r) => r.json())).contacts).filter((c) => !c.email || /in-store draft/i.test(`${c.name || ''} ${c.firstName || ''}`)).length;

  // auth i view-as
  ok((await fetch(`${BASE}/api/portal/calculator/draft`, { method: 'POST', body: body(D.form.id).fd }).then(j)).status === 401, 'draft bez portal tokena 401');
  ok((await fetch(`${BASE}/api/portal/calculator/publish`, { method: 'POST', body: '{}' }).then(j)).status === 401, 'publish bez portal tokena 401');
  const va = (await fetch(`${BASE}/api/admin/clients/${D.client.id}/view-as`, { method: 'POST', headers: H }).then(j)).body;
  ok((await draft({ 'x-portal-token': va.token }, body(D.form.id).fd)).status === 403, 'draft u view-as 403');
  ok((await draft(D.C, body(D2.form.id).fd)).status === 404, 'draft za formu drugog klijenta 404');

  const before = { leads: (await leads(D.C)).body, notif: (await fetch(`${BASE}/api/portal/notifications`, { headers: D.C }).then(j)).body.items.length, ghl: await ghlN() };
  const dr = await draft(D.C, body(D.form.id, { name: '', email: '', phone: '' }, { consent: false }).fd);
  ok(dr.status === 200 && dr.body.leadId && dr.body.token && !dr.body.pageUrl, 'draft pravi skicu bez kontakta i pristanaka');
  // skica je nevidljiva svuda
  const afterList = (await leads(D.C)).body;
  ok(!afterList.leads.some((x) => x.id === dr.body.leadId), 'skica nije u listi leadova');
  const arch = (await fetch(`${BASE}/api/portal/leads?archived=1`, { headers: D.C }).then(j)).body;
  ok(!arch.leads.some((x) => x.id === dr.body.leadId) && (arch.archivedCount || 0) === (afterList.archivedCount || 0), 'skica nije ni u arhiviranim');
  ok(JSON.stringify(afterList.counts) === JSON.stringify(before.leads.counts) && JSON.stringify(afterList.pieces) === JSON.stringify(before.leads.pieces), 'brojevi leadova i komada se ne mijenjaju');
  const me0 = (await fetch(`${BASE}/api/portal/me`, { headers: D.C }).then(j)).body;
  ok(me0.stats.leads === 0 && me0.forms.every((f) => f.leads === 0), 'statistika portala ne broji skicu');
  ok((await fetch(`${BASE}/api/portal/notifications`, { headers: D.C }).then(j)).body.items.length === before.notif, 'nema obavještenja za skicu');
  ok((await fetch(`${BASE}/p/${'x'}`).then((r) => r.status)) === 404, 'nepoznata stranica 404 (kontrola)');
  // render i film za skicu istim putem kao kupac
  const o0 = oaiCount(); const p0 = await pikaCount();
  const r1 = await fetch(`${BASE}/api/leads/${dr.body.leadId}/renders`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: dr.body.token }) }).then(j);
  ok(r1.status === 200 && r1.body.url, `render za skicu radi (${r1.status})`);
  await sleep(2500);
  const o1 = oaiCount(); const p1 = await pikaCount();
  ok(!OAI_LOG || o1 > o0, 'mock-openai je dobio render skice');
  const cur = await fetch(`${BASE}/api/leads/${dr.body.leadId}`, { headers: { 'x-lead-token': dr.body.token } }).then(j);
  ok(cur.status === 200 && cur.body.renders?.length === 1, 'skica ima 1 render');
  ok((await leads(D.C)).body.leads.length === before.leads.leads.length, 'lista leadova i poslije rendera ostaje bez skice');
  ok((await ghlN()) === before.ghl, 'GHL nije dobio kontakt skice');
  // sweep cron: ni render ni poruka ponude za skicu
  await fetch(`${BASE}/cdn-cgi/handler/scheduled`).catch(() => {});
  await sleep(1500);
  ok((await fetch(`${BASE}/api/portal/notifications`, { headers: D.C }).then(j)).body.items.length === before.notif, 'cron ne pravi obavještenja za skicu');

  // publish: validacija, tuđa skica, view-as
  const good = { leadId: dr.body.leadId, name: 'Maria Walkin', email: `maria-${tag}@example.com`, phone: '303 555 0144', consent: true, sms: true, mkt: true };
  ok((await publish(D.C, { ...good, email: 'nije-mejl' })).status === 400, 'publish: loš mejl 400');
  ok((await publish(D.C, { ...good, phone: '12' })).status === 400, 'publish: loš telefon 400');
  ok((await publish(D.C, { ...good, name: 'A' })).status === 400, 'publish: kratko ime 400');
  ok((await publish(D.C, { ...good, consent: false })).status === 400, 'publish: bez pristanka uslova 400');
  ok((await publish(D2.C, good)).status === 404, 'publish tuđe skice 404');
  ok((await publish({ 'x-portal-token': va.token }, good)).status === 403, 'publish u view-as 403');
  ok((await publish(D.C, { ...good, leadId: 'nepostoji' })).status === 404, 'publish nepoznate skice 404');
  ok((await leads(D.C)).body.leads.every((x) => x.id !== dr.body.leadId), 'neuspjele objave ne otkrivaju skicu');

  const t0 = Date.now();
  const pub = await publish(D.C, good);
  ok(pub.status === 200 && pub.body.leadId === dr.body.leadId && /\/p\/[a-z0-9]{16,32}$/.test(pub.body.pageUrl || '') && pub.body.email === good.email, 'publish pravi unique page za istu skicu');
  let P = (await leads(D.C)).body.leads.find((x) => x.id === dr.body.leadId);
  ok(!!P && P.name === good.name && P.email === good.email && P.source === 'calculator', 'lead se pojavio u listi sa kontaktom i izvorom calculator');
  ok(P.created_at >= t0 - 50, 'created_at je trenutak objave');
  ok(P.sms?.ok === true && P.sms?.mkt === true, 'pristanci SMS i marketing upisani');
  ok(/^L-\d+/.test(P.ref || ''), `lead dobio redni broj (${P.ref})`);
  for (let i = 0; i < 40 && !(P?.quotes?.picked?.msg); i++) { await sleep(500); P = (await leads(D.C)).body.leads.find((x) => x.id === dr.body.leadId); }
  ok(!!P?.quotes?.picked?.msg, 'autoQuote napisao poruku nakon objave');
  ok(P?.quoteSend?.toApprove === true, 'lead čeka odobrenje (toApprove)');
  ok(P?.page?.url === new URL(pub.body.pageUrl).pathname, 'lead ima stranicu kupca');
  ok((await fetch(pub.body.pageUrl.replace(/^https?:\/\/[^/]+/, BASE))).status === 200, 'stranica kupca se otvara poslije objave');
  ok((P.renders || []).length === 1, `render iz skice ostaje uz lead (${(P.renders || []).length})`);
  await sleep(2500);
  ok(oaiCount() === o1, 'objava nije napravila novi render (mock-openai)');
  ok((await pikaCount()) === p1, 'objava nije napravila novi video (mock-pika)');
  let gc;
  for (let i = 0; i < 30 && !gc; i++) { gc = Object.values((await fetch(`${GHL}/_state`).then((r) => r.json())).contacts).find((c) => c.email === good.email); if (!gc) await sleep(500); }
  ok(!!gc && gc.tags.includes('sms consent') && gc.tags.includes('sms marketing consent'), `GHL kontakt sa tagovima pristanka (${(gc?.tags || []).join(', ')})`);
  const notif = (await fetch(`${BASE}/api/portal/notifications`, { headers: D.C }).then(j)).body.items;
  ok(notif.some((x) => x.lead === dr.body.leadId && x.type === 'created'), 'obavještenje "created" tek poslije objave');
  ok((await publish(D.C, good)).status === 400, 'već objavljena skica: 400');
  ok((await leads(D.C)).body.leads.filter((x) => x.id === dr.body.leadId).length === 1, 'nema duplikata leada');

  // skica koju niko ne objavi ostaje skrivena i ne troši novi render u cronu
  const lone = await draft(D.C, body(D.form.id).fd);
  await sleep(300);
  ok(lone.status === 200 && !(await leads(D.C)).body.leads.some((x) => x.id === lone.body.leadId), 'druga skica bez objave ostaje skrivena');

  // stari put i forma kupca
  const old = await staff(D.C, body(D.form.id).fd);
  ok(old.status === 200 && old.body.pageUrl, 'stari /calculator/lead i dalje radi');
  const { fd: cfd } = body(D.form.id);
  cfd.set('cf-turnstile-response', 'any-token');
  const cust = await fetch(`${BASE}/api/leads`, { method: 'POST', body: cfd }).then(j);
  ok(cust.status === 200 && !cust.body.pageUrl, 'forma kupca nepromijenjena (lead bez pageUrl)');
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
