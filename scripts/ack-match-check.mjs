// Potvrda GHL workflowa (jl_ack) za kupca sa više upita (4.12.2026). Čist test bez servera: node scripts/ack-match-check.mjs
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { EVENTS } from '../src/automations.js';
const src = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8');
const body = src.slice(src.indexOf('async function ghlAck('), src.indexOf('// Kupac je već kupio'));
const TAG_LOWER = new Map(Object.values(EVENTS).map((e) => [e[0].toLowerCase(), e[0]]));
const parseJson = (v) => { try { return JSON.parse(v || '{}') || {}; } catch { return {}; } };
const json = (o) => o;
const ghlAck = new Function('TAG_LOWER', 'parseJson', 'json', `${body}; return ghlAck;`)(TAG_LOWER, parseJson, json);
const db = new DatabaseSync(':memory:');
db.exec(`CREATE TABLE clients (id TEXT, data TEXT); CREATE TABLE forms (id TEXT, client_id TEXT);
  CREATE TABLE leads (id TEXT, form_id TEXT, email TEXT, ghl TEXT, created_at INTEGER);
  CREATE TABLE appointments (id TEXT, client_id TEXT, lead_id TEXT, ghl TEXT, created_at INTEGER);
  CREATE TABLE ghl_events (id TEXT, client_id TEXT, lead_id TEXT, tag TEXT, at INTEGER, acked_at INTEGER, channel TEXT, status TEXT);
  INSERT INTO clients VALUES ('c1', '{}'); INSERT INTO forms VALUES ('f1', 'c1');`);
const env = { DB: { prepare: (sql) => { const st = db.prepare(sql); let a = []; const o = { bind: (...v) => { a = v; return o; }, first: async () => st.get(...a) ?? null, all: async () => ({ results: st.all(...a) }), run: async () => { const r = st.run(...a); return { meta: { changes: Number(r.changes) } }; } }; return o; } } };
const client = { id: 'c1', data: '{}' };
const notes = [];
const note = async (p) => notes.push(p);
const acked = (id) => db.prepare('SELECT acked_at FROM ghl_events WHERE id = ?').get(id).acked_at != null;
let fails = 0;
const ok = (c, m) => { console.log(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) fails++; };
const now = Date.now(), H = 3600e3;
// Braylon: dva upita, isti GHL kontakt; stariji upit je dobio "Hold ended" prvi
db.exec(`INSERT INTO leads VALUES ('A', 'f1', 'b@x.com', '{"contactId":"K1"}', ${now - 9 * 864e5}), ('B', 'f1', 'b@x.com', '{"contactId":"K1"}', ${now - 2 * 864e5});`);
db.prepare('INSERT INTO ghl_events VALUES (?, ?, ?, ?, ?, NULL, ?, ?)').run('eA', 'c1', 'A', 'jl offer expired', now - 2 * 60e3, 'ghl', 'sent');
await ghlAck(env, client, { tag: 'jl offer expired', contactId: 'K1', email: 'b@x.com' }, note);
ok(acked('eA'), 'stariji upit istog kupca dobija potvrdu (ranije je išla na najnoviji upit i propadala)');
db.prepare('INSERT INTO ghl_events VALUES (?, ?, ?, ?, ?, NULL, ?, ?)').run('eB', 'c1', 'B', 'jl offer expired', now - 60e3, 'ghl', 'sent');
await ghlAck(env, client, { tag: 'jl offer expired', contactId: 'K1' }, note);
ok(acked('eB'), 'drugo slanje istom kupcu: potvrdu dobija novi red');
// po mejlu (lead bez contactId)
db.exec(`INSERT INTO leads VALUES ('C', 'f1', 'd@x.com', '{}', ${now - 864e5});`);
db.prepare('INSERT INTO ghl_events VALUES (?, ?, ?, ?, ?, NULL, ?, ?)').run('eC', 'c1', 'C', 'jl offer 24h left', now - 60e3, 'ghl', 'sent');
await ghlAck(env, client, { tag: 'jl offer 24h left', contactId: 'NEPOZNAT', email: 'd@x.com' }, note);
ok(acked('eC') && notes.at(-1).how === 'customer', 'kupac nađen po mejlu');
// kupac se ne nađe, ali je samo jedno skorašnje slanje tog taga
db.exec(`INSERT INTO leads VALUES ('D', 'f1', 'z@x.com', '{"contactId":"K9"}', ${now - 864e5});`);
db.prepare('INSERT INTO ghl_events VALUES (?, ?, ?, ?, ?, NULL, ?, ?)').run('eD', 'c1', 'D', 'jl call 1h', now - 5 * 60e3, 'ghl', 'sending');
await ghlAck(env, client, { tag: 'jl call 1h', contactId: 'DRUGI-KONTAKT' }, note);
ok(acked('eD') && notes.at(-1).how === 'only-recent', 'nepoznat kontakt + jedno skorašnje slanje taga: potvrda ide njemu');
// dva skorašnja slanja istog taga, kupac nepoznat: ne nagađa
db.prepare('INSERT INTO ghl_events VALUES (?, ?, ?, ?, ?, NULL, ?, ?)').run('eE1', 'c1', 'A', 'jl call 10 min', now - 4 * 60e3, 'ghl', 'sent');
db.prepare('INSERT INTO ghl_events VALUES (?, ?, ?, ?, ?, NULL, ?, ?)').run('eE2', 'c1', 'C', 'jl call 10 min', now - 3 * 60e3, 'ghl', 'sent');
await ghlAck(env, client, { tag: 'jl call 10 min', contactId: 'NIKO' }, note);
ok(!acked('eE1') && !acked('eE2') && notes.at(-1).matched === false, 'dva moguća reda, kupac nepoznat: ne nagađa');
// Quo red se ne potvrđuje GHL-om, stari red (>3 dana) ne
db.prepare('INSERT INTO ghl_events VALUES (?, ?, ?, ?, ?, NULL, ?, ?)').run('eQ', 'c1', 'A', 'jl offer closeout', now - 60e3, 'quo', 'sent');
db.prepare('INSERT INTO ghl_events VALUES (?, ?, ?, ?, ?, NULL, ?, ?)').run('eO', 'c1', 'A', 'jl offer closeout', now - 4 * 864e5, 'ghl', 'sent');
await ghlAck(env, client, { tag: 'jl offer closeout', contactId: 'K1' }, note);
ok(!acked('eQ') && !acked('eO'), 'Quo red i red stariji od 3 dana ostaju bez GHL potvrde');
const r = await ghlAck(env, client, { tag: 'nesto drugo', contactId: 'K1' }, note);
ok(r.ack === false, 'nepoznat tag se ignoriše');
console.log(fails ? `\n${fails} FAIL` : '\nsve prošlo');
process.exit(fails ? 1 : 0);
