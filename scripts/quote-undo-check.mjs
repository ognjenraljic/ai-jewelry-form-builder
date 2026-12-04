// Undo pored cijene (4.12.2026): zlatar promijeni cijenu ili izbore u kartici ponude, ikonica pored cijene
// (i kad je kartica zatvorena) vraća cijenu i izbore na ono što je sistem izračunao.
// Pravi probni lead sa promijenjenom Estimated price i ispiše link portala (undo treba samo na toj kartici).
//   BASE=http://127.0.0.1:8799 ADMIN_TOKEN=... node scripts/quote-undo-check.mjs
import { SUGGESTED_PRICING } from '../public/pricing.js';

const BASE = process.env.BASE || 'http://127.0.0.1:8799';
const H = { 'x-admin-token': process.env.ADMIN_TOKEN, 'content-type': 'application/json' };
const j = async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const client = (await fetch(`${BASE}/api/admin/clients`, { method: 'POST', headers: H, body: JSON.stringify({ name: 'Undo Check Jewelers' }) }).then(j)).body.client;
const form = (await fetch(`${BASE}/api/admin/forms`, { method: 'POST', headers: H, body: JSON.stringify({ clientId: client.id, template: 'custom-enquiry' }) }).then(j)).body.form;
const V = { 'x-portal-token': (await fetch(`${BASE}/api/admin/clients/${client.id}/view-as`, { method: 'POST', headers: H }).then(j)).body.token, 'content-type': 'application/json' };
const link = (await fetch(`${BASE}/api/admin/clients/${client.id}/portal-link`, { method: 'POST', headers: H, body: '{}' }).then(j)).body.url;
await fetch(`${BASE}/api/portal/pricing`, { method: 'PUT', headers: V, body: JSON.stringify({ pricing: { ...SUGGESTED_PRICING, quoteInfo: 'Undo Check\n2 Main St' } }) });
const fd = new FormData();
for (const [k, v] of Object.entries({ formId: form.id, name: 'Kaden Undo', email: 'undo@example.com', phone: '555 010 0199', consent: 'yes' })) fd.set(k, v);
fd.set('answers', JSON.stringify({ type: 'grillz', style: 'set', metal: 'yellow-gold', karat: '14K', teeth: 'T3,T4,T5,T6,T7,T8,B3,B4,B5,B6,B7,B8', stones: 'lab', coverage: 'full', budget: '$1,500 - $2,500' }));
const lead = (await fetch(`${BASE}/api/leads`, { method: 'POST', body: fd }).then(j)).body;
// Čeka obje AI ponude (inače auto ponuda stigne poslije i pregazi probnu izmjenu).
let row = null;
for (let i = 0; i < 40 && !(row?.quotes?.picked?.msg && row?.quotes?.fit?.msg); i++) {
  await sleep(500);
  row = (await fetch(`${BASE}/api/portal/leads`, { headers: V }).then(j)).body.leads?.find((x) => x.id === lead.leadId);
}
// Zlatar je ranije spustio cijenu Estimated price (sačuvano uz lead), pa portal treba da pokaže undo.
const spec = row?.quotes?.picked?.spec || {};
const r = await fetch(`${BASE}/api/portal/leads/${lead.leadId}/quote`, { method: 'PUT', headers: V, body: JSON.stringify({ slot: 'picked', spec, price: 7400 }) }).then(j);
console.log(JSON.stringify({ portal: link.replace(/^https?:\/\/[^/]+/, BASE), lead: lead.leadId, saved: r.status, calculated: row?.quotes?.picked?.total ?? null }));
