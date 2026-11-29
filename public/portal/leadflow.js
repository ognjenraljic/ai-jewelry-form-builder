// Workflow box na kartici leada (29.11.2026): u zatvorenom stanju jedan red sažetka, otvoreno traka koraka toka ponude,
// poruke koje je kupac stvarno dobio i šta slijedi. Samo prikaz: podaci stižu sa servera (GET /api/portal/leads/<id>/flow
// i `flow` uz svakog leada u listi), ništa se ovdje ne računa o slanju.
const browserTz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; } })();
const fD = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const fT = (t) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const city = (tz) => String(tz || '').split('/').pop().replace(/_/g, ' ');
// Vrijeme radnje (kad se razlikuje od lokalnog vremena pregledača).
function storeAt(t, tz) {
  if (!tz || tz === browserTz) return '';
  try { return `${new Date(t).toLocaleTimeString('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' })} ${city(tz)}`; } catch { return ''; }
}
// "Tue 10:00 AM" za bliske termine, inače "Dec 3, 10:00 AM".
function soon(t, now, tz) {
  const days = (t - now) / 864e5;
  const o = tz ? { timeZone: tz } : {};
  let day; let time;
  try {
    day = days < 6 && days > -1 ? new Date(t).toLocaleDateString('en-US', { ...o, weekday: 'short' }) : new Date(t).toLocaleDateString('en-US', { ...o, month: 'short', day: 'numeric' });
    time = new Date(t).toLocaleTimeString('en-US', { ...o, hour: 'numeric', minute: '2-digit' });
  } catch { day = fD(t); time = fT(t); }
  return `${day} ${time}`;
}

const IC = {
  check: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  x: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  clock: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  flow: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5.5" cy="12" r="2.3"/><circle cx="18.5" cy="12" r="2.3"/><path d="M8 12h8M14 9.5l2.6 2.5-2.6 2.5"/></svg>',
  chev: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  sms: '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5h16v10.5H9.5L5 19.500V16H4z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/></svg>',
};

// Sažetak u zatvorenom stanju: zadnji korak, brojevi, sljedeći korak ili razlog.
export function summaryParts(l) {
  const f = l.flow;
  const now = Date.now();
  const bits = [];
  if (!f) return [];
  if (f.last) bits.push(`${f.last.step} ${fD(f.last.at)}`);
  const c = [];
  if (f.texts) c.push(plural(f.texts, 'text'));
  if (f.emails) c.push(plural(f.emails, 'email'));
  if (f.ghl) c.push(`${f.ghl} via GHL`);
  if (c.length) bits.push(c.join(' · '));
  if (f.failed) bits.push({ bad: `${f.failed} failed` });
  if (!f.last && !c.length && !f.failed) bits.push(l.quoteSend?.toApprove ? 'Waiting for your approval' : 'No messages yet');
  if (f.stop) bits.push(f.stop);
  else if (f.next) bits.push(`Next: ${f.next.step}, ${soon(f.next.at, now, f.tz)}${f.tz ? ` ${city(f.tz)}` : ''}`);
  return bits;
}
const summaryHtml = (l, esc) => summaryParts(l).map((b) => (typeof b === 'object' ? `<span class="lf-bad">${esc(b.bad)}</span>` : `<span>${esc(b)}</span>`)).join('<i aria-hidden="true">·</i>');

// Traka koraka: krugovi, spojnice od kruga do kruga sa vrhom strelice, tačke teku samo do sljedećeg koraka.
function lane(steps, esc, label) {
  const mark = { done: IC.check, bad: IC.x, next: IC.clock, pending: '', skip: '', off: '' };
  let html = '';
  steps.forEach((s, i) => {
    if (i) html += `<li class="lf-k is-${esc(s.state)}" style="--k:${i}" aria-hidden="true"></li>`;
    const t = s.at ? `<small>${esc(fD(s.at))}</small><small>${esc(fT(s.at))}</small>` : s.state === 'next' || s.state === 'pending' ? '<small>&nbsp;</small>' : '';
    html += `<li class="lf-s is-${esc(s.state)}" style="--k:${i}" title="${esc([s.name, s.note].filter(Boolean).join(': '))}"><span class="lf-c">${mark[s.state] || ''}</span><b>${esc(s.name)}</b>${t}${s.note && s.state !== 'done' ? `<em>${esc(s.note)}</em>` : ''}</li>`;
  });
  return `<ol class="lf-lane" aria-label="${esc(label)}">${html}</ol>`;
}

function messages(F, S, esc) {
  const list = F.messages || [];
  if (!list.length) return '<p class="lf-none">No message has gone to this customer yet.</p>';
  const shown = S.all ? list : list.slice(0, 6);
  const rows = shown.map((m) => {
    const open = S.openMsg === m.id;
    const chan = m.channel === 'quo' ? `<span class="lf-ch is-sms">${IC.sms}SMS · Quo</span>` : `<span class="lf-ch is-mail">${IC.mail}GHL</span>`;
    const key = m.show?.key || (m.status === 'sent' ? 'sent' : m.status);
    const txt = m.show?.text || ({ failed: 'Failed', skipped: 'Skipped', holdout: 'Control group', sending: 'Sending', sent: 'Sent' }[m.status] || m.status);
    const tl = open && m.timeline?.length ? `<ol class="wf-tl" aria-label="What happened">${m.timeline.map((x) => `<li class="is-${esc(x.s)}"><i aria-hidden="true"></i><span>${esc(x.label)}</span>${x.at ? `<time>${esc(fT(x.at))}</time>` : ''}</li>`).join('')}</ol>` : '';
    const detail = open ? `<div class="lf-md">${m.body ? `<p>${esc(m.body)}</p>` : ''}${tl}${m.reason ? `<p class="lf-why">${esc(m.reason)}</p>` : ''}${m.target ? `<small>To ${esc(m.target)}</small>` : ''}</div>` : '';
    const at = storeAt(m.at, F.tz);
    return `<li class="lf-m${open ? ' is-open' : ''}"><button type="button" class="lf-mr" data-flow-msg="${esc(m.id)}" aria-expanded="${open}"><time>${esc(fD(m.at))} ${esc(fT(m.at))}${at ? `<small>${esc(at)}</small>` : ''}</time><b>${esc(m.step)}</b>${chan}<span class="wf-s is-${esc(key)}">${esc(txt)}</span></button>${detail}</li>`;
  }).join('');
  const more = list.length > 6 && !S.all ? `<button type="button" class="lf-more" data-flow-all="${esc(F.id)}">Show all (${list.length})</button>` : '';
  return `<ul class="lf-msgs">${rows}</ul>${more}`;
}

function nextUp(F, esc) {
  const n = F.next;
  if (n) {
    const at = storeAt(n.at, F.tz);
    return `<p class="lf-next"><b>Next up</b> ${esc(n.name)} · ${n.due ? 'sending shortly' : esc(soon(n.at, F.now))}${at ? ` <small>(${esc(at)})</small>` : ''}${n.via ? ` <span class="lf-ch ${n.via.startsWith('SMS') ? 'is-sms' : 'is-mail'}">${n.via.startsWith('SMS') ? IC.sms : IC.mail}${esc(n.via)}</span>` : ''}${n.note ? `<small class="lf-warnt">${esc(n.note)}</small>` : ''}</p>`;
  }
  return `<p class="lf-next"><b>Next up</b> <span>${esc(F.reason || 'Nothing scheduled.')}</span></p>`;
}

export function flowBox(l, S, { esc }) {
  const open = !!S?.open;
  const F = S?.data;
  const head = `<button type="button" class="lf-h" data-flow-toggle="${esc(l.id)}" aria-expanded="${open}"><span class="lf-ic">${IC.flow}</span><b>Workflow</b><span class="lf-sum">${summaryHtml(l, esc) || '<span>No messages yet</span>'}</span><span class="lf-chev">${IC.chev}</span></button>`;
  let body = '';
  if (open) {
    if (F) {
      const c = F.counts || {};
      const nums = [`${c.texts || 0} ${(c.texts || 0) === 1 ? 'text' : 'texts'}`, `${c.emails || 0} ${(c.emails || 0) === 1 ? 'email' : 'emails'}`, ...(c.ghl ? [`${c.ghl} via GHL`] : [])].map((x) => `<span>${esc(x)}</span>`).join('');
      body = `<div class="lf-body${S.reveal ? ' is-reveal' : ''}">
        <div class="lf-top"><div class="lf-nums">${nums}${c.failed ? `<span class="lf-bad">${esc(`${c.failed} failed`)}</span>` : ''}</div>${S.loading ? '<span class="lf-ld">Updating…</span>' : ''}</div>
        ${lane(F.steps || [], esc, 'Quote follow-up steps')}
        ${(F.extra || []).length ? `<p class="lf-lt">Also</p>${lane(F.extra, esc, 'Other messages for this lead')}` : ''}
        ${nextUp(F, esc)}
        <p class="lf-lt">Messages</p>${messages(F, S, esc)}
      </div>`;
    } else if (S.error) body = `<div class="lf-body"><p class="lf-none" role="alert">${esc(S.error)}</p></div>`;
    else body = skeleton();
  }
  return `<div class="lf${open ? ' is-open' : ''}${S?.anim ? ' is-anim' : ''}" data-flow-box="${esc(l.id)}">${head}${open ? `<div class="lf-bw">${body}</div>` : ''}</div>`;
}

// Dok tok stiže: oblik prave trake koraka i dva reda poruka koji "dišu", iste visine kao pravi sadržaj (bez skoka).
function skeleton() {
  const steps = [0, 1, 2, 3, 4, 5].map((i) => `${i ? '<li class="lf-k lf-sk" aria-hidden="true"></li>' : ''}<li class="lf-s lf-sk" style="--k:${i}" aria-hidden="true"><span class="lf-c"></span><b></b><small></small></li>`).join('');
  return `<div class="lf-body is-skel" role="status" aria-label="Loading the workflow"><div class="lf-top"><div class="lf-nums"><span class="lf-skb"></span><span class="lf-skb"></span></div></div><ol class="lf-lane">${steps}</ol><div class="lf-skn"></div><p class="lf-lt">Messages</p><ul class="lf-msgs lf-skm" aria-hidden="true"><li><i></i><i></i><i></i></li><li><i></i><i></i><i></i></li></ul></div>`;
}

// Sažetak za zatvoreno stanje iz cijelog toka (poslije slanja ili otvaranja boxa, da lista i box kažu isto).
export function summaryFromFlow(F) {
  const m = (F.messages || []).find((x) => x.status === 'sent' || x.status === 'failed');
  const c = F.counts || {};
  return { texts: c.texts || 0, emails: c.emails || 0, ghl: c.ghl || 0, failed: c.failed || 0, tz: F.tz, stop: F.next ? '' : F.stop || '',
    last: m ? { ev: m.ev, step: m.step, at: m.at, failed: m.status === 'failed' } : null, next: F.next ? { ev: F.next.ev, step: F.next.name, at: F.next.at } : null };
}
