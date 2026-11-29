// Lažni GoHighLevel (LeadConnector) za lokalne provjere: node scripts/mock-ghl.mjs 8897
// Pamti kontakte, tagove, bilješke i opportunity-je; GET /_state vraća sve što je stiglo. Token mora biti "pit-...".
import { createServer } from 'node:http';
const port = Number(process.argv[2]) || 8897;
const S = { contacts: {}, opportunities: {}, calls: [], appointments: {}, messages: [], fields: [], tagLog: [], workflows: [], convMsgs: [] };
let seq = 0;
const send = (res, status, data) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(data)); };
createServer(async (req, res) => {
  let raw = '';
  for await (const c of req) raw += c;
  const body = raw ? JSON.parse(raw) : null;
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/_state') return send(res, 200, S);
  if (url.pathname === '/_fail') { S.failAppt = url.searchParams.get('appt') || ''; if (url.searchParams.has('phones')) S.failPhones = url.searchParams.get('phones') || ''; if (url.searchParams.has('nophones')) S.noPhones = url.searchParams.get('nophones') === '1'; if (url.searchParams.has('nomeet')) S.noMeet = url.searchParams.get('nomeet') === '1'; return send(res, 200, { failAppt: S.failAppt, failPhones: S.failPhones, noPhones: S.noPhones, noMeet: S.noMeet }); }
  if (req.method === 'POST' && url.pathname === '/_appt') { Object.assign(S.appointments[body.id] || {}, body.patch); return send(res, 200, S.appointments[body.id] || {}); }
  // Workflowi za tab Workflows: POST /_wf { name, status } dodaje ili mijenja; /_wf_fail?code=403 vraća grešku za listu.
  if (req.method === 'POST' && url.pathname === '/_wf') { const w = S.workflows.find((x) => x.name === body.name); if (w) Object.assign(w, body); else S.workflows.push({ id: `wf${++seq}`, status: 'draft', ...body }); return send(res, 200, { workflows: S.workflows }); }
  if (url.pathname === '/_wf_fail') { S.wfFail = Number(url.searchParams.get('code')) || 0; return send(res, 200, { wfFail: S.wfFail }); }
  // Razgovori kontakta (29.11.2026): POST /_msg { contactId, messageType: 'TYPE_SMS' | 'TYPE_EMAIL', status, error?, dateAdded? (ms), direction? } dodaje poruku;
  // POST /_msgstatus { id, status, error? } mijenja status; /_conv_fail?code=403 vraća grešku bez dozvole; /_conv_fail?flat=1 vraća oblik iz dokumentacije (bez ugniježđenog "messages").
  if (req.method === 'POST' && url.pathname === '/_msg') { const m = { id: `cm${++seq}`, conversationId: `conv_${body.contactId}`, locationId: 'LOC1234567890ab', direction: 'outbound', dateAdded: new Date(body.dateAdded || Date.now()).toISOString(), ...body, dateAdded: new Date(body.dateAdded || Date.now()).toISOString() }; S.convMsgs.push(m); return send(res, 200, m); }
  if (req.method === 'POST' && url.pathname === '/_msgstatus') { const m = S.convMsgs.find((x) => x.id === body.id); if (!m) return send(res, 404, { message: 'no such message' }); Object.assign(m, { status: body.status, ...(body.error != null ? { error: body.error } : {}) }); return send(res, 200, m); }
  if (url.pathname === '/_conv_fail') { S.convFail = Number(url.searchParams.get('code')) || 0; S.convFlat = url.searchParams.get('flat') === '1'; return send(res, 200, { convFail: S.convFail, convFlat: S.convFlat }); }
  S.calls.push({ method: req.method, path: url.pathname, version: req.headers.version });
  if (!/^Bearer pit-/.test(req.headers.authorization || '')) return send(res, 401, { message: 'Invalid token' });
  // Kalendari i poruke (25.11.2026) idu na 2021-04-15, kao pravi GHL.
  const calPath = /^\/(calendars|conversations)\//.test(url.pathname);
  if (req.headers.version !== (calPath ? '2021-04-15' : '2021-07-28')) return send(res, 400, { message: 'version header was not found' });
  let m;
  if (req.method === 'GET' && url.pathname === '/conversations/search') {
    if (S.convFail) return send(res, S.convFail, { statusCode: S.convFail, message: 'The token is not authorized for this scope.' });
    const cid = url.searchParams.get('contactId');
    const has = S.convMsgs.some((x) => x.contactId === cid);
    return send(res, 200, { conversations: has ? [{ id: `conv_${cid}`, contactId: cid, locationId: url.searchParams.get('locationId'), lastMessageDate: Date.now() }] : [], total: has ? 1 : 0 });
  }
  if (req.method === 'GET' && (m = url.pathname.match(/^\/conversations\/([^/]+)\/messages$/))) {
    if (S.convFail) return send(res, S.convFail, { statusCode: S.convFail, message: 'The token is not authorized for this scope.' });
    const list = S.convMsgs.filter((x) => x.conversationId === m[1]).sort((a, b) => Date.parse(b.dateAdded) - Date.parse(a.dateAdded));
    const page = { lastMessageId: list.at(-1)?.id || '', nextPage: false, messages: list };
    return send(res, 200, S.convFlat ? page : { messages: page, traceId: 't' });
  }
  if (req.method === 'GET' && url.pathname === '/workflows/') return S.wfFail ? send(res, S.wfFail, { message: 'The token is not authorized for this scope.' }) : send(res, 200, { workflows: S.workflows });
  if (req.method === 'GET' && url.pathname === '/calendars/') return send(res, 200, { calendars: [{ id: 'calOnline01', name: 'Online consultation', slotDuration: 10, isActive: true }, { id: 'calVisit001', name: 'Studio visit', slotDuration: 30, isActive: true }] });
  if (req.method === 'GET' && (m = url.pathname.match(/^\/calendars\/([^/]+)\/free-slots$/))) {
    // Svaki dan 11:00 i 11:30 i 15:00 po zoni radnje (UTC-7 za Denver zimi), dva dana unaprijed od startDate.
    const from = Number(url.searchParams.get('startDate'));
    const out = {};
    for (let i = 1; i <= 3; i++) {
      const d = new Date(from + i * 864e5).toISOString().slice(0, 10);
      out[d] = { slots: [`${d}T11:00:00-07:00`, `${d}T11:30:00-07:00`, `${d}T15:00:00-07:00`].filter((t) => !Object.values(S.appointments).some((a) => a.appointmentStatus !== 'cancelled' && Date.parse(a.startTime) === Date.parse(t))) };
    }
    return send(res, 200, { ...out, traceId: 't' });
  }
  if (req.method === 'GET' && (m = url.pathname.match(/^\/calendars\/([^/]+)$/))) return send(res, 200, { calendar: { id: m[1], teamMembers: [{ userId: 'userOwner001' }], ...(S.noMeet ? {} : { locationConfigurations: [{ kind: 'google_conference' }] }) } });
  // Telefonski brojevi (View Phone Numbers): /_fail?phones=scope → 401; /_fail?nophones=1 → prazna lista.
  if (req.method === 'GET' && (m = url.pathname.match(/^\/phone-system\/numbers\/location\/([^/]+)$/))) return S.failPhones === 'scope' ? send(res, 401, { statusCode: 401, message: 'The token is not authorized for this scope.' }) : send(res, 200, { data: { numbers: S.noPhones ? [] : [{ phoneNumber: '+13035550142', friendlyName: 'Main line', capabilities: { voice: true, sms: true, mms: true }, isDefaultNumber: true }] } });
  // /_fail?appt=scope → 401 bez dozvole; /_fail?appt=host → 422 dok zahtjev nema assignedUserId (pa prolazi sa domaćinom).
  if (req.method === 'POST' && url.pathname === '/calendars/events/appointments' && S.failAppt === 'scope') return send(res, 401, { statusCode: 401, message: 'The token is not authorized for this scope.' });
  if (req.method === 'POST' && url.pathname === '/calendars/events/appointments' && S.failAppt === 'host' && !body.assignedUserId) return send(res, 422, { statusCode: 422, message: ['assignedUserId is required for this calendar'] });
  if (req.method === 'POST' && url.pathname === '/calendars/events/appointments') { const a = { id: `ev${++seq}`, ...body, ...(body.meetingLocationType === 'gmeet' && body.assignedUserId ? { address: `https://meet.google.com/abc-${seq}-xyz` } : {}) }; S.appointments[a.id] = a; return send(res, 201, { id: a.id, ...a }); }
  if (req.method === 'PUT' && (m = url.pathname.match(/^\/calendars\/events\/appointments\/([^/]+)$/))) { const a = S.appointments[m[1]]; if (!a) return send(res, 404, { message: 'Event not found' }); Object.assign(a, body); return send(res, 200, a); }
  if (req.method === 'POST' && url.pathname === '/conversations/messages') { S.messages.push(body); return send(res, 201, { messageId: `m${++seq}` }); }
  if (req.method === 'PUT' && (m = url.pathname.match(/^\/contacts\/([^/]+)$/))) { const c = S.contacts[m[1]]; if (!c) return send(res, 404, { message: 'Contact not found' }); Object.assign(c, body); return send(res, 200, { contact: c }); }
  // Polja kontakta i tagovi događaja (27.11.2026): GHL pravi fieldKey iz imena ("JL Page URL" -> contact.jl_page_url).
  if (req.method === 'GET' && (m = url.pathname.match(/^\/locations\/([^/]+)\/customFields$/))) return send(res, 200, { customFields: S.fields });
  if (req.method === 'POST' && (m = url.pathname.match(/^\/locations\/([^/]+)\/customFields$/))) { const f = { id: `cf${++seq}`, name: body.name, dataType: body.dataType, fieldKey: `contact.${body.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}` }; S.fields.push(f); return send(res, 201, { customField: f }); }
  if (req.method === 'DELETE' && (m = url.pathname.match(/^\/contacts\/([^/]+)\/tags$/))) { const c = S.contacts[m[1]]; if (!c) return send(res, 404, { message: 'Contact not found' }); c.tags = c.tags.filter((t) => !body.tags.includes(t)); S.tagLog.push({ contact: m[1], op: 'remove', tags: body.tags }); return send(res, 200, { tags: c.tags }); }
  if (req.method === 'GET' && (m = url.pathname.match(/^\/calendars\/events\/appointments\/([^/]+)$/))) { const a = S.appointments[m[1]]; return a ? send(res, 200, { appointment: a }) : send(res, 404, { message: 'Event not found' }); }
  if (req.method === 'POST' && url.pathname === '/_appt') { Object.assign(S.appointments[body.id] || {}, body.patch); return send(res, 200, S.appointments[body.id] || {}); }
  if (req.method === 'GET' && url.pathname === '/opportunities/pipelines') return send(res, 200, { pipelines: [{ id: 'pipe1', name: 'Custom Jewelry', stages: [{ id: 'st-new', name: 'New Lead' }, { id: 'st-con', name: 'Contacted' }, { id: 'st-quo', name: 'Quote Sent' }, { id: 'st-won', name: 'Won' }, { id: 'st-lost', name: 'Lost' }] },
    // Proizvodna tabla (25.11.2026)
    { id: 'prod1', name: 'Production', stages: [{ id: 'pr-placed', name: 'Order placed' }, { id: 'pr-cad', name: 'CAD approved' }, { id: 'pr-cast', name: 'Wax & cast' }, { id: 'pr-set', name: 'Stone setting' }, { id: 'pr-pol', name: 'Polish' }, { id: 'pr-ready', name: 'Ready for pick up' }] }] });
  if (req.method === 'GET' && url.pathname === '/users/') return send(res, 200, { users: [{ id: 'userWorker01', name: 'Moissanite Worker' }, { id: 'userOwner001', firstName: 'Enrique', lastName: 'G' }] });
  if (req.method === 'POST' && url.pathname === '/contacts/') { const c = { id: `c${++seq}`, tags: [], notes: [], ...body }; S.contacts[c.id] = c; return send(res, 201, { contact: { id: c.id } }); }
  if (req.method === 'GET' && (m = url.pathname.match(/^\/opportunities\/([^/]+)$/)) && m[1] !== 'pipelines') { const o = S.opportunities[m[1]]; return o ? send(res, 200, { opportunity: o }) : send(res, 404, { message: 'Opportunity not found' }); }
  if (req.method === 'POST' && url.pathname === '/contacts/upsert') {
    const old = Object.values(S.contacts).find((c) => c.email && c.email === body.email);
    const c = old || { id: `c${++seq}`, tags: [], notes: [] };
    Object.assign(c, body);
    S.contacts[c.id] = c;
    return send(res, 200, { contact: { id: c.id }, new: !old });
  }
  if (req.method === 'POST' && (m = url.pathname.match(/^\/contacts\/([^/]+)\/tags$/))) { const c = S.contacts[m[1]]; if (!c) return send(res, 404, { message: 'Contact not found' }); c.tags = [...new Set([...c.tags, ...body.tags])]; S.tagLog.push({ contact: m[1], op: 'add', tags: body.tags, fields: JSON.parse(JSON.stringify(c.customFields || [])) }); return send(res, 200, { tags: c.tags }); }
  if (req.method === 'POST' && (m = url.pathname.match(/^\/contacts\/([^/]+)\/notes$/))) { const c = S.contacts[m[1]]; if (!c) return send(res, 404, { message: 'Contact not found' }); c.notes.push(body.body); return send(res, 200, { note: { id: `n${++seq}` } }); }
  // Kao pravi GHL: jedna opportunity po kontaktu u pipeline-u (OPPORTUNITY_NO_DUPLICATE + meta.existingId).
  if (req.method === 'POST' && url.pathname === '/opportunities/' && body.contactId) { const dup = Object.values(S.opportunities).find((o) => o.contactId === body.contactId && o.pipelineId === body.pipelineId); if (dup) return send(res, 400, { statusCode: 400, message: 'Can not create duplicate opportunity for the contact.', code: 'OPPORTUNITY_NO_DUPLICATE', meta: { existingId: dup.id } }); }
  if (req.method === 'POST' && url.pathname === '/opportunities/') { const o = { id: `o${++seq}`, ...body }; S.opportunities[o.id] = o; return send(res, 201, { opportunity: { id: o.id } }); }
  if (req.method === 'PUT' && (m = url.pathname.match(/^\/opportunities\/([^/]+)$/))) { const o = S.opportunities[m[1]]; if (!o) return send(res, 404, { message: 'Opportunity not found' }); Object.assign(o, body); return send(res, 200, { opportunity: { id: o.id } }); }
  send(res, 404, { message: `No route ${req.method} ${url.pathname}` });
}).listen(port, '127.0.0.1', () => console.log(`mock GHL on ${port}`));
