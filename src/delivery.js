// Isporuka poruka (29.11.2026): šta je stvarno stiglo do kupca, a ne samo da je GHL workflow krenuo.
// 1) GoHighLevel: razgovor kontakta (Conversations API, Version 2021-04-15, dozvole conversations.readonly i
//    conversations/message.readonly). Parsiranje je tolerantno: nepoznat status je "unknown", nikad pad.
// 2) Quo: kod greške iz webhooka (message.failed / message.undelivered, resource.errorCode) u rečenicu koju zlatar razumije.
// 3) "Kako popraviti" za svaku vrstu greške (kartica Needs attention).
import { ghlCall } from './ghl.js';

export const GHL_CONV_VERSION = '2021-04-15';
export const NOACK_MS = 15 * 60_000; // GHL workflow bi trebao javiti ack u prvim minutama
export const CHECK_FROM_MS = 3 * 60_000; // prva provjera isporuke najranije 3 min poslije slanja
export const CHECK_WINDOW_BEFORE = 60_000; // poruka nastala od at - 60 s
export const CHECK_WINDOW_AFTER = 30 * 60_000; // do at + 30 min
export const CHECK_MAX_AGE = 48 * 3600_000;

// ---------- Quo ----------
const CARRIER = {
  '30003': 'The phone is unreachable or switched off.',
  '30005': 'That number is unknown or no longer active.',
  '30006': 'That is a landline, which cannot receive texts.',
  '30007': 'The carrier filtered the message as spam.',
  '30008': 'The carrier did not deliver this text (unknown carrier error).',
  '21610': 'The customer unsubscribed from texts (STOP).',
};
// errorCode iz Quo webhooka (string ili null) -> rečenica. Nepoznato: opšta poruka + kod ako postoji.
export function carrierReason(code) {
  const c = String(code ?? '').trim().slice(0, 20);
  if (CARRIER[c]) return CARRIER[c];
  return c ? `The carrier did not deliver this text (code ${c}).` : 'The carrier did not deliver this text.';
}
// Šta sve payload nudi (errorCode je u docs-ima; ostala polja tolerantno, ako ih Quo doda).
export function quoErrorCode(res, data) {
  const pick = (o) => (o && typeof o === 'object' ? o.errorCode ?? o.error_code ?? (o.error && typeof o.error === 'object' ? o.error.code : null) ?? null : null);
  const v = pick(res) ?? pick(data);
  return v == null || v === '' ? '' : String(v).slice(0, 20);
}

// ---------- GHL: Conversations ----------
// Normalizovan status poruke. final = više se neće promijeniti; bad = nije stigla.
export function normStatus(raw) {
  const s = String(raw ?? '').toLowerCase().trim();
  if (['delivered', 'read', 'opened', 'clicked', 'connected'].includes(s)) return { status: s === 'connected' ? 'delivered' : s === 'read' || s === 'opened' || s === 'clicked' ? s : 'delivered', final: true, bad: false };
  if (['failed', 'undelivered', 'bounced', 'rejected', 'error', 'blocked', 'dropped', 'spam', 'complained'].includes(s)) return { status: s === 'undelivered' ? 'undelivered' : s === 'bounced' ? 'bounced' : 'failed', final: true, bad: true };
  if (s === 'opt_out' || s === 'optout' || s === 'unsubscribed') return { status: 'opt_out', final: true, bad: false };
  if (['pending', 'sent', 'queued', 'scheduled', 'sending', 'accepted'].includes(s)) return { status: s === 'sending' || s === 'accepted' ? 'pending' : s, final: false, bad: false };
  return { status: 'unknown', final: false, bad: false };
}
// SMS ili Email (ostalo, npr. pozivi i aktivnosti, se ne gleda).
export function msgKind(m) {
  const t = `${m?.messageType ?? ''} ${typeof m?.type === 'string' ? m.type : ''}`.toUpperCase();
  if (/EMAIL/.test(t)) return 'email';
  if (/SMS|RCS/.test(t)) return 'sms';
  return null;
}
const str = (v) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 200) : '');
function msgError(m) {
  return str(m?.error) || str(m?.errorMessage) || str(m?.meta?.error) || str(m?.meta?.errorMessage) || str(m?.meta?.email?.error) || str(m?.meta?.email?.bounceReason) || str(m?.meta?.email?.reason) || str(m?.status_reason) || '';
}
// Odlazne SMS i Email poruke iz prozora [from, to] (ms); po vrsti ostaje najnovija. Vraća { sms?, email? } sa { status, final, bad, error, at }.
export function pickDelivery(messages, from, to) {
  const out = {};
  for (const m of Array.isArray(messages) ? messages : []) {
    if (!m || typeof m !== 'object' || String(m.direction || '').toLowerCase() !== 'outbound') continue;
    const kind = msgKind(m);
    const at = Date.parse(m.dateAdded || m.createdAt || '') || 0;
    if (!kind || !at || at < from || at > to) continue;
    if (out[kind] && out[kind].at >= at) continue;
    // GHL mejl često nema status na poruci nego u meta.email (30.11.2026: svi mejlovi Districta su bili "unknown").
    const n = normStatus(m.status || m.meta?.email?.status || m.meta?.status);
    out[kind] = { status: n.status, final: n.final, bad: n.bad, error: n.bad ? msgError(m) : '', at };
  }
  return out;
}
// Odgovor GET /conversations/{id}/messages: pravi GHL vraća { messages: { messages: [...], nextPage, lastMessageId } }, dokumentacija { messages: [...] }.
export const messagesOf = (d) => (Array.isArray(d?.messages) ? d.messages : Array.isArray(d?.messages?.messages) ? d.messages.messages : []);

export async function ghlConversations(token, locationId, contactId, fetchFn = fetch) {
  const d = await ghlCall(token, 'GET', `/conversations/search?locationId=${encodeURIComponent(locationId)}&contactId=${encodeURIComponent(contactId)}&sortBy=last_message_date&sort=desc&limit=3`, null, fetchFn, GHL_CONV_VERSION);
  return (Array.isArray(d?.conversations) ? d.conversations : []).map((c) => String(c?.id || '')).filter(Boolean).slice(0, 3);
}
export async function ghlConvMessages(token, conversationId, fetchFn = fetch) {
  const d = await ghlCall(token, 'GET', `/conversations/${encodeURIComponent(conversationId)}/messages?limit=40`, null, fetchFn, GHL_CONV_VERSION);
  return messagesOf(d);
}

// Spaja novi rezultat provjere u zapis reda: { sms?, email?, checkedAt, tries, final?, none?, noAck? }.
// final: sve što je nađeno je konačno, a našle su se obje vrste ili je prošlo 30 min; ili se ništa ne nađe 2 sata.
export function mergeDelivery(prev, found, now, sentAt) {
  const d = { ...(prev && typeof prev === 'object' ? prev : {}) };
  const age = now - sentAt;
  for (const k of ['sms', 'email']) if (found[k]) d[k] = { status: found[k].status, error: found[k].error || '', at: found[k].at, final: found[k].final };
  const have = ['sms', 'email'].filter((k) => d[k]);
  d.checkedAt = now;
  d.tries = (Number(d.tries) || 0) + 1;
  d.none = !have.length && age >= CHECK_WINDOW_AFTER;
  d.final = (have.length > 0 && have.every((k) => d[k].final) && (have.length === 2 || age >= CHECK_WINDOW_AFTER)) || (!have.length && age >= 2 * 3600_000);
  return d;
}
export const parseDelivery = (raw) => { try { const v = JSON.parse(raw || 'null'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
export const badOf = (dl) => ['sms', 'email'].filter((k) => dl?.[k] && ['failed', 'undelivered', 'bounced'].includes(dl[k].status));

// ---------- Tekstovi za portal ----------
const SMS_WORD = { failed: 'failed', undelivered: 'was not delivered' };
export function ghlBadText(dl) {
  const bad = badOf(dl);
  const parts = bad.map((k) => (k === 'sms' ? `Text ${SMS_WORD[dl.sms.status] || 'failed'}` : dl.email.status === 'bounced' ? 'Email bounced' : 'Email failed'));
  return parts.join(' and ');
}
// GHL nema broj za SMS ("No numbers available in the account. Buy a number to send SMS.").
export const isNoNumberError = (t) => /no numbers? available|buy a number/i.test(String(t ?? ''));
export const noNumberSms = (dl) => !!dl?.sms && ['failed', 'undelivered'].includes(dl.sms.status) && isNoNumberError(dl.sms.error);
const EMAIL_OK = ['delivered', 'read', 'opened', 'clicked'];
// Šta se zna o mejlu iste poruke, jednom rečenicom.
export function emailSentence(dl) {
  const e = dl?.email;
  if (e && EMAIL_OK.includes(e.status)) return 'The email was delivered.';
  if (e && ['failed', 'bounced', 'undelivered'].includes(e.status)) return `The email did not arrive either: ${String(e.error || 'GoHighLevel could not deliver it').replace(/^Email: /, '').replace(/\.$/, '')}.`;
  return 'We could not check the email.';
}
export const NO_NUMBER_REASON = 'We tried to send the text through GoHighLevel, but GoHighLevel has no phone number for texts.';
export const noNumberReason = (dl) => `${NO_NUMBER_REASON} ${emailSentence(dl)}`;
// Kratko, za obavještenje ("Text to Ava was not delivered: ...").
export const noNumberShort = (dl) => `GoHighLevel has no phone number for texts. ${emailSentence(dl)}`;
export const FIX_QUO_RESEND = 'Texts now go through Quo. Send this one with Send text via Quo, or text the customer from the Quo app.';
export function ghlBadReason(dl) {
  const nn = noNumberSms(dl);
  return badOf(dl).filter((k) => !(nn && k === 'email')).map((k) => {
    if (k === 'sms' && nn) return noNumberReason(dl);
    const e = dl[k].error;
    if (e) return `${k === 'sms' ? 'Text' : 'Email'}: ${e}`;
    return k === 'sms' ? 'GoHighLevel could not deliver the text. It usually means no registered phone number or an unapproved A2P registration.' : 'GoHighLevel could not deliver the email. The address may be wrong or blocked.';
  }).join(' ');
}
// Objašnjenje greške za zlatara (4.12.2026): šta znači i zašto poruka nije stigla, običnim riječima.
// Ulaz je sirov tekst greške (GHL, Quo ili naša rečenica iz carrierReason). Redoslijed je bitan: prvo uži slučajevi.
const EXPLAIN = [
  [/no numbers? available|buy a number/i, {
    short: 'no texting number',
    why: 'GoHighLevel has no phone number to send texts from, so the text never left. The customer did nothing wrong.' }],
  [/opt(ed)?[ -]?out|unsubscribed|\bSTOP\b|21610|\bDND\b|do not disturb/i, {
    short: 'customer opted out',
    why: 'The customer replied STOP or has Do Not Disturb turned on in GoHighLevel. Texts to them are blocked on purpose, so this one was not sent.',
    fix: 'Do not text them again. Email or call if they agreed to it.' }],
  [/30034|unregistered|a2p|10dlc|30032|toll[- ]free.*(verif|not)/i, {
    short: 'sending number not registered',
    why: "US carriers block texts from business numbers without an approved registration (A2P 10DLC, or toll-free verification). The customer's number is fine: every text from this sending number is blocked until the registration is approved.",
    fix: 'Finish the A2P registration (GoHighLevel: Settings → Phone Numbers → Trust Center, or Quo → Settings → Trust Center). Until then, call or email the customer.' }],
  [/landline|21614|not a mobile|30006|cannot receive (sms|text)/i, {
    short: 'landline',
    why: 'The number the customer gave is a landline. Landlines cannot receive texts, so the carrier dropped it.',
    fix: 'Call the customer on that number, or email them.' }],
  [/unreachable|switched off|30003|out of (coverage|service)/i, {
    short: 'phone unreachable',
    why: "The customer's phone was off or out of coverage, and the carrier stopped trying to deliver the text.",
    fix: 'Try again later, or call or email the customer.' }],
  [/spam|filtered|30007|blocked by (the )?carrier|carrier (violation|block)/i, {
    short: 'blocked as spam',
    why: "The carrier's spam filter stopped the text. It happens with links or new sending numbers; the customer's number itself is fine.",
    fix: "Call or email the customer. If it keeps happening, check the sending number's registration." }],
  [/invalid|not (a )?valid|21211|21612|30005|unknown (destination|number)|no longer active|does not exist|not in service|incorrect (phone|number)|unallocated/i, {
    short: 'invalid number',
    why: 'The phone number the customer typed in the form does not exist or is incomplete (a missing or extra digit, or a wrong area code). The carrier rejected it, so the text never reached anyone.',
    fix: 'Check the number on the lead. If it looks wrong, email the customer and ask for the right one; after you correct it, the next texts will go through.' }],
  [/30008|unknown (carrier )?error/i, {
    short: 'carrier error',
    why: 'The carrier did not deliver the text and did not say why. It is usually temporary.',
    fix: 'Press Retry or send it again later. If it fails again, call or email the customer.' }],
];
const EXPLAIN_EMAIL = [
  [/bounce|does not exist|no such user|mailbox (unavailable|not found|full)|invalid (email|address|recipient)|user unknown|undeliverable|\b550\b/i, {
    short: 'bad email address',
    why: 'The email address the customer typed does not exist or the mailbox refused it (often a typo, like gmial.com instead of gmail.com).',
    fix: 'Check the email on the lead. If it looks wrong, text or call the customer and ask for the right one.' }],
  [/spam|blocked|blacklist|reputation|rejected/i, {
    short: 'blocked by the mail server',
    why: "The customer's mail server refused the email (spam filter or sender reputation). The address may be fine.",
    fix: 'Text or call the customer, or ask them to check their spam folder.' }],
];
export function explainSend(text, kind = 'sms') {
  const t = String(text || '');
  // greške naloga/ključa nisu greške broja ("Invalid API key", "invalid token", krediti): za njih ostaje fixFor
  if (/api key|token|jwt|unauthori|credential|credits|subscription|scope|location ?id|0200402|0201402|0202402/i.test(t)) return null;
  for (const [re, ex] of kind === 'email' ? EXPLAIN_EMAIL : EXPLAIN) if (re.test(t)) return ex;
  return null;
}
// Razlog za karticu: objašnjenje + doslovan tekst greške (da se vidi izvor). null kad obrazac nije poznat.
export function explainReason(kind, raw) {
  const err = String(raw || '').replace(/^(Text|Email): /, '').trim();
  const ex = explainSend(err, kind);
  if (!ex) return null;
  return { ...ex, why: `${ex.why}${err ? ` ${kind === 'email' ? 'Email' : 'Text'} error: "${err.replace(/\.$/, '')}".` : ''}` };
}

// Jedan red "How to fix" po vrsti greške; ulaz je tekst greške (Quo/GHL/naš) i vrsta.
export function fixFor(kind, text = '') {
  const t = String(text || '');
  if (kind === 'noack') return null; // ima svoj tekst sa imenom taga
  if (kind === 'scope') return 'In GoHighLevel: Settings → Private Integrations → your token → add View Conversations and View Conversation Messages.';
  if (/A2P|0206400/i.test(t)) return 'Quo → Settings → Trust Center: finish the A2P registration. Texts are blocked until it is approved.';
  if (/credits|0200402|0202402/i.test(t)) return 'Top up Quo credits: Quo → Settings → Billing.';
  if (/subscription|0201402/i.test(t)) return 'Renew your Quo subscription: Quo → Settings → Billing.';
  if (/landline/i.test(t)) return 'Landline: call the customer instead.';
  if (/unsubscribed|opted out|STOP/i.test(t)) return 'The customer asked not to be texted. Do not text them again; email or call if they agreed to it.';
  if (/spam|filtered/i.test(t)) return 'The carrier blocked the message. Call the customer or send an email instead.';
  if (/unreachable|switched off|unknown or no longer active|not valid|cannot be reached/i.test(t)) return 'Check the phone number with the customer, or call them.';
  if (/api key|did not accept|not allowed/i.test(t)) return 'Quo → Settings → API: create a new key and connect Quo again in Workflows.';
  if (kind === 'ghl_sms' || /registered number|no registered/i.test(t)) return 'GoHighLevel has no registered number for texts: switch texts to Quo in Workflows or register a number in GoHighLevel (Settings → Phone Numbers).';
  if (kind === 'ghl_email') return "Check the customer's email address, or email them yourself.";
  if (kind === 'carrier') return 'The text did not reach the customer. Call them or send an email instead.';
  if (kind === 'quo') return 'Check Quo (Settings → Trust Center and Billing), then press Retry.';
  return 'Press Retry. If it fails again, message the customer yourself.';
}
export const NOACK_REASON = 'GoHighLevel did not report that the workflow ran. We added the tag to the customer in GoHighLevel, but its workflow never reported back, so we cannot tell whether the customer got the message. Usually the workflow did not start (not published, a different name, or Allow re-entry is off and this customer already went through it once), or it ran but has no JewelryLead webhook step at the end.';
export const noAckFix = (tag) => `Check that a workflow named exactly "${tag}" is published, has Allow re-entry on, and has the JewelryLead webhook step.`;
export const noAckText = (tag) => `${NOACK_REASON} ${noAckFix(tag)}`;
// Kratak razlog za rečenicu u obavještenju ("Text to Ava was not delivered: landline").
export function shortWhy(code, text = '') {
  const m = { '30003': 'phone unreachable', '30005': 'unknown number', '30006': 'landline', '30007': 'blocked as spam', '30008': 'carrier error', '21610': 'customer unsubscribed' };
  if (m[String(code)]) return m[String(code)];
  const ex = explainSend(text);   // 4.12.2026: i GHL greške ("invalid number", "landline"...) dobijaju kratak razlog
  if (ex) return ex.short;
  const t = String(text || '').replace(/^(Text|Email): /, '').replace(/\.$/, '').trim();
  return t.length > 90 ? `${t.slice(0, 87)}...` : t;
}
