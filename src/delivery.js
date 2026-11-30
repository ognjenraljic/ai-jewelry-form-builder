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
export const NOACK_REASON = 'GoHighLevel did not report that the workflow ran.';
export const noAckFix = (tag) => `Check that a workflow named exactly "${tag}" is published, has Allow re-entry on, and has the JewelryLead webhook step.`;
export const noAckText = (tag) => `${NOACK_REASON} ${noAckFix(tag)}`;
// Kratak razlog za rečenicu u obavještenju ("Text to Ava was not delivered: landline").
export function shortWhy(code, text = '') {
  const m = { '30003': 'phone unreachable', '30005': 'unknown number', '30006': 'landline', '30007': 'blocked as spam', '30008': 'carrier error', '21610': 'customer unsubscribed' };
  if (m[String(code)]) return m[String(code)];
  const t = String(text || '').replace(/^(Text|Email): /, '').replace(/\.$/, '').trim();
  return t.length > 90 ? `${t.slice(0, 87)}...` : t;
}
