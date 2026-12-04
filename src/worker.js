import { legalHtml } from './legal.js';
import { FORMS, TEMPLATES, PIECE_OPTIONS, ONBOARDING_DEFAULTS, formFromOnboarding, publicForm, styleOf, optionsOf, offeredFor, validateFormDef, fromTemplate, enabledSteps, withStyleTeeth, contactTexts } from './forms.js';
import { buildPrompt, buildTweakPrompt, buildFilmPrompt, filmDescription, placeholderWord } from './prompt.js';
import { parseTeeth, teethSummary, teethPlan } from './teeth.js';
import { buildTryOnPrompt, tryOnCopy } from './tryon.js';
import { applyPresetTeeth } from '../public/grillz-selection.js';
import { stepNeedsAnswer, fieldRequired, conditionsMet } from '../public/step-rules.js';
import { onboardingProblems } from '../public/onboarding-check.js';
import { SUGGESTED } from '../public/option-suggestions.js';
import { artList, styleList, metalFamily } from '../public/option-art.js';
import { teethMapImage } from './teethmap.js';
import { estimate, leadSpecFrom, quoteBody, dimKey, applyMarket, MARKET_METALS, OZ, middleGround, metalTone, specDiff, chainLine } from '../public/pricing.js';
import { leadPageHtml, PAGE_ACTIONS, pageFacts } from './leadpage.js';
import { METALS, THRESHOLDS, rangeParams, metalSeries, metalSettings, cleanMetalSettings, metalSweep, fetchSpot, recentAlerts, METAL_TAG, METAL_FIELD, metalNotify, cleanMetalNotify, metalAlertText, fmtUs } from './metals.js';
import { cleanAssistant, assistantSettings, assistantSize, bannedHit, RULE_FIELDS, DEFAULT_ASSIST, sampleFacts, pageAnswer, MAX_TOTAL, ASSIST_FIELDS, loadChat, saveChat, overLimit, publicMessages, runChat, tidy, pageSystemPrompt, pageFactsText, pricesOk, PAGE_FALLBACK, pageGreeting, pageSuggestions, portalSystemPrompt, PORTAL_SUGGESTIONS, statsText, pricingText, pricingLookup, MAX_MESSAGE } from './assistant.js';
import { stripAudio, faststart } from './mp4.js';
import { mailOn, sendMail, validEmail, emailList } from './mail.js';
import { pikaOn, pikaImages, pikaImage, pikaBalance, pikaJob, jobFile, jobCharge, startFilm, VIDEO_MODELS, filmModels as filmModelsOn, primaryFilm, extraFilms, modelKeyOf } from './pika.js';
import { sealPortalToken, openPortalToken, activePortalSession } from './portal-links.js';
import { areaOf } from '../public/area-codes.js';
import { ghlPublic, sealGhlToken, openGhlToken, validLocationId, validPit, ghlPipelines, guessStages, ghlPushLead, ghlPushStatus, ghlPushTags, GHL_STATUSES, GHL_BASE, oppName, ghlRenameOpp, guessOrderStages, ghlUsers, ghlPushOrder, ghlPushOrderStage, ghlReadOrderStage, prodReady, ORDER_KEYS,
  ghlCalendars, ghlFreeSlots, ghlBookAppointment, ghlCancelAppointment, ghlAddNote, ghlEnsureContact, ghlSetAddress, ghlSendSms, hookPayload,
  ghlEnsureFields, ghlSetFields, ghlFireTag, ghlSetApptStatus, ghlGetAppointment, ghlWorkflows, ghlPhoneNumbers, ghlCalendarMeet, ghlRemoveTags, sealSecret, openSecret, ghlCall } from './ghl.js';
import { sendTime, localHour, EVENTS, DEFAULT_OFF, FIELDS, autoSettings, inHoldout, offerEvents, apptEvents, reviewEvents, trackingUrl, dueNow, STEP_INFO, FLOWS, DEFAULT_TEMPLATES, STEP_CONTENT, sendWindow, TEMPLATE_VARS, renderTemplate, exampleVars, cleanReviewLink, cleanTemplate } from './automations.js';
import { NOACK_MS, CHECK_FROM_MS, CHECK_WINDOW_BEFORE, CHECK_WINDOW_AFTER, CHECK_MAX_AGE, carrierReason, quoErrorCode, pickDelivery, ghlConversations, ghlConvMessages, mergeDelivery, parseDelivery, badOf, ghlBadText, ghlBadReason, fixFor, noAckFix, NOACK_REASON, explainReason, shortWhy, noNumberSms, noNumberShort, FIX_QUO_RESEND } from './delivery.js';
import { QUO_BASE, sealQuoKey, openQuoKey, quoNumbers, quoSend, quoCreateWebhook, quoDeleteWebhook, toE164, isUsNumber, maskPhone, STOP_WORDS, START_WORDS, verifyQuoSignature } from './quo.js';
import { KINDS, KIND_LABEL, TIMEZONES, bookingSettings, cleanBooking, kindsOn, nativeSlots, ghlSlotsToDays, zonedToUtc, zonedYmd, addDays, whenText, icsFor, cleanFulfillment, fulfillmentText, depositLink } from './booking.js';
import { offerTimeline, offerSettings, metalMoved } from './offer.js';
import { ORDER_STAGES, LAST_STAGE, orderPrefix, newOrderNo, normalizeOrderNo, orderView, nextOrder, parseOrder, leadRef, parseLeadRef } from './orders.js';
import {
  cookies, setCookie, clearCookie, safeEqual, ADMIN_SESSION_S, adminSessionValue, isAdminRequest, signMedia, mediaSigned, ipNet,
  spendBlock, spendToday, filmRoom, budgets, SPEND_MESSAGE, turnstileOn, turnstileOk, flagged, FLAG_MESSAGE, sniffImage, withSecurity,
} from './guard.js';

// Cijene su procjena (USD po 1M tokena, Gemini API, početak 2026). Provjeriti prije budžeta.
// OpenAI (GPT Image 2.5): tekst $5, ulazna slika $8, izlazna slika $30 po 1M tokena (bez obzira na kvalitet).
// GPT Image 2.6: procjena iz Pika kataloga (Pika 5/8/30 = OpenAI cijena minus 5%), provjeriti na OpenAI računu.
const MODELS = {
  // 2.6 Flare (9.11.2026): prvi render i dorada, ~10 s, ~2x brži od 2.5 Flare za istu cijenu. Ako OpenAI odbije model, render ide na 2.5 Flare.
  // 2.6 Sunburst: tačan, ali na testu 9.11. sporiji i od 2.5 Sunbursta (40-75 s). Ako OpenAI odbije model, render ide na 2.5 Sunburst.
  gpt26sun: { provider: 'openai', id: 'gpt-image-2.6-sunburst', label: 'GPT Image 2.6 Sunburst', inPerM: 5.26, imgInPerM: 8.42, outPerM: 31.58, quality: 'high', fallback: 'gptsun' },
  gpt26flare: { provider: 'openai', id: 'gpt-image-2.6-flare', label: 'GPT Image 2.6 Flare', inPerM: 5.26, imgInPerM: 8.42, outPerM: 31.58, quality: 'high', fallback: 'gptflare' },
  flash: { id: 'gemini-2.5-flash-image', label: 'Nano Banana (Flash)', inPerM: 0.3, outPerM: 30 },
  pro: { id: 'gemini-3-pro-image-preview', label: 'Nano Banana Pro', inPerM: 2, outPerM: 120 },
  gptflare: { provider: 'openai', id: 'gpt-image-2.5-flare', label: 'GPT Image 2.5 Flare', inPerM: 5, imgInPerM: 8, outPerM: 30, quality: 'high', mask: true },
  gptsun: { provider: 'openai', id: 'gpt-image-2.5-sunburst', label: 'GPT Image 2.5 Sunburst', inPerM: 5, imgInPerM: 8, outPerM: 30, quality: 'high', mask: true },
  gpt2: { provider: 'openai', id: 'gpt-image-2', label: 'GPT Image 2', inPerM: 5, imgInPerM: 8, outPerM: 30, quality: 'high', mask: true },
  // Isti modeli preko Pike (jedan ključ, cijene po Pika katalogu). Od 26.11.2026 Pika je podrazumijevani put za sve slike
  // (Ognjen: "skroz na Piku, isti model kao u OpenAI"): svaki OpenAI model ima svog Pika blizanca istog imena (PIKA_TWIN).
  pika26flare: { provider: 'pika', id: 'openai/gpt-image-2.6-flare', label: 'GPT Image 2.6 Flare (Pika)', inPerM: 5, imgInPerM: 8, outPerM: 30, quality: 'high' },
  pika26sun: { provider: 'pika', id: 'openai/gpt-image-2.6-sunburst', label: 'GPT Image 2.6 Sunburst (Pika)', inPerM: 5, imgInPerM: 8, outPerM: 30, quality: 'high' },
  pikaflare: { provider: 'pika', id: 'openai/gpt-image-2.5-flare', label: 'GPT Image 2.5 Flare (Pika)', inPerM: 4.75, imgInPerM: 7.6, outPerM: 28.5, quality: 'high', mask: true },
  pikapro: { provider: 'pika', id: 'google/gemini-3-pro-image', label: 'Nano Banana Pro (Pika)', inPerM: 2, outPerM: 120 },
  pikaflash: { provider: 'pika', id: 'google/gemini-3.1-flash-image', label: 'Nano Banana (Pika)', inPerM: 0.5, outPerM: 60 },
  pikagpt: { provider: 'pika', id: 'openai/gpt-image-2.5-sunburst', label: 'GPT Image 2.5 Sunburst (Pika)', inPerM: 4.75, imgInPerM: 7.6, outPerM: 28.5, quality: 'high', mask: true },
};

const PIKA_TWIN = { gpt26flare: 'pika26flare', gpt26sun: 'pika26sun', gptflare: 'pikaflare', gptsun: 'pikagpt', gpt2: 'pikagpt', pro: 'pikapro', flash: 'pikaflash' };
// Model mora imati svoj ključ: bez OPENAI_API_KEY renderi idu na Gemini i obrnuto, umjesto da padaju.
function withKey(env, key, geminiFallback) {
  const openai = MODELS[key].provider === 'openai';
  // Pika (podrazumijevano kad postoji PIKA_API_KEY): isti model, samo preko Pike.
  if (pikaImages(env)) return PIKA_TWIN[key] || key;
  if (openai && !env.OPENAI_API_KEY && env.GEMINI_API_KEY) return geminiFallback;
  if (!openai && !env.GEMINI_API_KEY && env.OPENAI_API_KEY) return 'gptflare';
  return key;
}
// Označen dio slike ide istim modelom kao i do sada (maska se šalje samo modelima koji je primaju).
const maskModel = (env, model) => model;
const firstModel = (env) => withKey(env, MODELS[env.FIRST_MODEL] ? env.FIRST_MODEL : 'pro', 'pro');
const tweakModel = (env) => withKey(env, MODELS[env.TWEAK_MODEL] ? env.TWEAK_MODEL : 'flash', 'flash');
// Grillz: isti brzi model kao ostali komadi (2.6 Flare, ~10 s umjesto 40-70 s na 2.5 Sunburstu). Broj zuba drži mapa zuba
// kao referenca uz prompt (Ognjen 16.11: slika odmah, bez brojanja). GRILLZ_MODEL (npr. gptsun) vraća sporiji, tačniji model.
const grillzModel = (env) => (MODELS[env.GRILLZ_MODEL] ? withKey(env, env.GRILLZ_MODEL, 'pro') : firstModel(env));
const tryOnModel = (env) => {
  const model = MODELS[withKey(env, MODELS[env.TRYON_MODEL] ? env.TRYON_MODEL : 'gptsun', 'pro')];
  return { ...model, quality: /(^|\/)gpt-image-2\.[56]-/.test(model.id) ? 'xhigh' : model.quality };
};

const LEADS_PER_IP_HOUR = 10;
const MAX_REF_BYTES = 8 * 1024 * 1024;
const STALE_PENDING_MS = 180_000;
const STALE_BUILD_MS = 120_000;
const PAGE_SIZE = 50;
const LEAD_STATUSES = ['new', 'contacted', 'quoted', 'won', 'lost'];
const SELFIE_DAYS = 30;
const FILMS_PER_LEAD = 2;
// Dodatni modeli (samo za portal, poređenje): jedan video po modelu i upitu, od iste slike kao kupčev.
const EXTRA_FILMS_PER_LEAD = 1;
const STALE_FILM_MS = 10 * 60_000;
// Skuplji modeli znaju čekati u redu kod provajdera duže od H3 Flexa, pa im se daje više vremena.
const STALE_EXTRA_FILM_MS = 25 * 60_000;
// Kupac vidi samo svoj (prvi) model; svi ostali (i oni koji više nisu u FILM_MODELS) su samo za zlatara u portalu.
const customerFilm = (env, f) => f.model === VIDEO_MODELS[primaryFilm(env)].api;
const staleFor = (env, f) => (customerFilm(env, f) ? STALE_FILM_MS : STALE_EXTRA_FILM_MS);
const MAX_VERSIONS = 50;

const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\]|.+\.localhost)$/;
const PAGE = { '/builder': 'builder', '/admin': 'admin', '/portal': 'portal' };

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // DEV_MODE (izbor modela, veći limiti, lažni OpenAI) važi samo na lokalnoj adresi, i kad ga neko greškom postavi uživo.
    if (env.DEV_MODE === '1' && !LOCAL_HOST.test(url.hostname)) env = { ...env, DEV_MODE: '' };
    try {
      return withSecurity(await route(request, env, ctx, url));
    } catch (err) {
      console.error('unhandled', request.method, url.pathname, err);
      return withSecurity(json({ error: 'Something went wrong. Please try again.' }, 500));
    }
  },
  // Svaku noć: brisanje selfija i proba na osmijehu starijih od 30 dana, i gašenje rendera koji su ostali "u toku".
  // Svakih 5 minuta: slika i video za kupce koji su zatvorili stranicu prije kraja (za outreach iz portala).
  async scheduled(event, env, ctx) {
    ctx.waitUntil(event.cron === '*/5 * * * *' ? Promise.all([catchUp(env), metalSweep(env).then((r) => notifyMetalHits(env, r)).catch((e) => console.error('metal sweep', e.message))]) : nightly(env));
  },
};

async function route(request, env, ctx, url) {
  const p = url.pathname;
  const read = request.method === 'GET' || request.method === 'HEAD';
  const secure = url.protocol === 'https:';
  // Stranice (i HEAD, za preglede linkova i provjere dostupnosti), sa sigurnosnim zaglavljima.
  if (read && url.hostname.startsWith('builder.') && p === '/') return page(env, new URL('/builder', url), request, { ancestors: "'none'" });
  if (read && p === '/') return page(env, url, request, { ancestors: "'self'", turnstile: turnstileOn(env) });
  if (read && PAGE[p]) return page(env, url, request, { ancestors: "'none'" });
  if (read && p.startsWith('/f/')) {
    const form = await loadForm(env, p.slice(3).split('/')[0], { live: true });
    const allowed = (form?.allowedOrigins || []).filter((o) => /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(o));
    return page(env, new URL('/form', url), request, { ancestors: allowed.length ? `'self' ${allowed.join(' ')}` : '*', turnstile: turnstileOn(env) });
  }

  let m;
  if (p === '/api/admin/login' && request.method === 'POST') return adminLogin(request, env, secure);
  if (p === '/api/admin/logout' && request.method === 'POST') return new Response(JSON.stringify({ ok: true }), { headers: { 'content-type': 'application/json', 'set-cookie': clearCookie('aik_admin', secure) } });
  if (p === '/api/admin/session' && request.method === 'GET') return json({ admin: await isAdmin(request, env) });
  if ((m = p.match(/^\/api\/forms\/([\w-]+)$/)) && read) return getForm(env, m[1]);
  if (p === '/api/config' && read) return json({ turnstile: turnstileOn(env) ? env.TURNSTILE_SITE_KEY : null });
  if (p === '/api/portal/session' && request.method === 'POST') return portalLogin(request, env, secure);
  if (p === '/api/portal/logout' && request.method === 'POST') return portalLogout(request, env, secure);
  if (p.startsWith('/api/portal/')) return portalApi(request, env, p, secure, ctx);
  // Automations za GHL workflowe: jedan krug odmah (admin); lokalno ?at= pomjera sat za provjere (scripts/ghl-auto-check.mjs).
  if (p === '/api/admin/ghl/auto-sweep' && request.method === 'POST') {
    if (!(await isAdmin(request, env))) return json({ error: 'Not allowed.' }, 403);
    const at = env.DEV_MODE === '1' ? Number(url.searchParams.get('at')) || Date.now() : Date.now();
    await storeSweep(env, at);
    await autoSweep(env, at);
    await deliverySweep(env, at);
    await healthSweep(env, at);
    return json({ ok: true, at });
  }
  if (p === '/api/admin/metals/sweep' && request.method === 'POST') return (await isAdmin(request, env)) ? json(await metalSweep(env, Number(url.searchParams.get('at')) || Date.now()).then(async (r) => ({ ...r, hits: undefined, notified: await notifyMetalHits(env, r) }))) : json({ error: 'Not allowed.' }, 403);
  if (p === '/api/admin/view-as-log' && request.method === 'GET') return viewAsLog(request, env);
  if ((m = p.match(/^\/api\/admin\/clients\/([a-z0-9-]+)\/view-as$/)) && request.method === 'POST') return startViewAs(request, env, m[1]);
  if ((m = p.match(/^\/api\/admin\/clients\/([a-z0-9-]+)\/portal-link$/)) && ['GET', 'POST', 'DELETE'].includes(request.method)) return clientLink(request, env, m[1]);
  if (p === '/api/admin/overview' && request.method === 'GET') return adminOverview(request, env);
  if (p === '/api/admin/test-render' && request.method === 'POST') return testRender(request, env, ctx);
  if ((m = p.match(/^\/api\/admin\/clients\/([a-z0-9-]+)\/onboarding$/)) && request.method === 'POST') return startOnboarding(request, env, m[1]);
  if (p.startsWith('/api/admin/onboardings')) return adminOnboardings(request, env, p);
  if (p.startsWith('/api/admin/notifications')) return adminNotifications(request, env, p);
  if ((m = p.match(/^\/api\/leads\/([\w-]+)\/tryon$/)) && request.method === 'POST') return createTryOn(request, env, m[1], ctx);
  if ((m = p.match(/^\/api\/leads\/([\w-]+)\/films$/)) && request.method === 'POST') return createFilm(request, env, m[1], ctx);
  if ((m = p.match(/^\/api\/leads\/([\w-]+)\/films\/([a-z0-9]+)$/)) && request.method === 'GET') return filmStatus(request, env, m[1], m[2]);
  if ((m = p.match(/^\/api\/leads\/([\w-]+)$/)) && request.method === 'GET') return leadStatus(request, env, m[1]);
  if (p.startsWith('/api/admin/clients') && !p.endsWith('/upload')) return adminClients(request, env, p);
  if (p.startsWith('/api/admin/forms') || /^\/api\/admin\/clients\/[a-z0-9-]+\/upload$/.test(p)) return adminForms(request, env, p);
  if (p === '/api/leads' && request.method === 'POST') return createLead(request, env, ctx);
  // Praćenje narudžbe sa sajta radnje (23.11.2026): broj narudžbe + mejl kupca, bez prijave, sa bilo kog sajta.
  if (p === '/api/orders/track') return orderTrack(request, env);
  // Stranica kupca (19.11.2026): njegov dizajn, ponude i dugmad Deposit / Book appointment.
  if ((m = p.match(/^\/p\/([a-z0-9]{16,32})$/)) && read) return leadPage(request, env, ctx, m[1], url);
  if ((m = p.match(/^\/api\/page\/([a-z0-9]{16,32})\/action$/)) && request.method === 'POST') return pageAction(request, env, m[1], secure);
  if ((m = p.match(/^\/api\/page\/([a-z0-9]{16,32})\/refresh$/)) && request.method === 'POST') return pageRefresh(env, m[1]);
  // Kalendar, depozit i sljedeći korak (25.11.2026).
  if ((m = p.match(/^\/api\/page\/([a-z0-9]{16,32})\/slots$/)) && read) return pageSlots(request, env, m[1], url);
  if ((m = p.match(/^\/api\/page\/([a-z0-9]{16,32})\/book$/)) && request.method === 'POST') return pageBook(request, env, ctx, m[1]);
  if ((m = p.match(/^\/api\/page\/([a-z0-9]{16,32})\/appointments\/([a-z0-9]{16})\/cancel$/)) && request.method === 'POST') return pageCancel(request, env, ctx, m[1], m[2]);
  if ((m = p.match(/^\/api\/page\/([a-z0-9]{16,32})\/appointments\/([a-z0-9]{16})\.ics$/)) && read) return pageIcs(request, env, m[1], m[2]);
  if ((m = p.match(/^\/api\/page\/([a-z0-9]{16,32})\/next$/)) && request.method === 'POST') return pageNext(request, env, ctx, m[1]);
  // AI asistent na stranici kupca (26.11.2026): samo kad ga je zlatar uključio.
  if ((m = p.match(/^\/api\/page\/([a-z0-9]{16,32})\/chat$/)) && (read || request.method === 'POST')) return pageChat(request, env, ctx, m[1], url);
  if (p === '/deposit/done' && read) return depositDone(request, env, url);
  // A2P (25.11.2026): Privacy Policy i Terms radnje koja nema svoje linkove u formi.
  if ((m = p.match(/^\/legal\/([a-z0-9][a-z0-9-]{0,39})\/(privacy|terms)$/)) && read) return legalPage(request, env, m[1], m[2]);
  if ((m = p.match(/^\/api\/hooks\/ghl\/([a-z0-9]{32})$/)) && request.method === 'POST') return ghlHook(request, env, ctx, m[1]);
  if ((m = p.match(/^\/api\/hooks\/quo\/([a-z0-9]{32})$/)) && request.method === 'POST') return quoHook(request, env, ctx, m[1]);
  if ((m = p.match(/^\/api\/leads\/([\w-]+)\/renders$/)) && request.method === 'POST') return createRender(request, env, m[1], ctx);
  if ((m = p.match(/^\/api\/leads\/([\w-]+)\/check$/)) && request.method === 'POST') return teethCheckRoute(request, env, m[1], ctx);
  if (p === '/api/demo-requests' && request.method === 'POST') return createDemoRequest(request, env);
  if (p === '/api/admin/leads' && request.method === 'GET') return adminLeads(request, env, url);
  if (p === '/api/admin/render-stats' && request.method === 'GET') return renderStats(request, env, url);
  if (p === '/api/admin/pika-balance' && request.method === 'GET') return pikaBalanceRoute(request, env);
  if (p === '/api/live-stats' && request.method === 'GET') return liveStats(request, env);
  if ((m = p.match(/^\/api\/admin\/demo-requests\/([a-z0-9]+)\/handled$/)) && request.method === 'POST') return demoHandled(request, env, m[1]);
  if (p.startsWith('/media/') && read) return media(request, env, p.slice(7));
  if (p.startsWith('/api/')) return json({ error: 'Not found' }, 404);
  return notFoundPage();
}

// HTML stranica iz assets sa sigurnosnim zaglavljima (CSP, zabrana ugrađivanja gdje treba).
async function page(env, url, request, opts) {
  const res = await env.ASSETS.fetch(new Request(url, { method: 'GET', headers: request.headers }));
  const out = withSecurity(res, { page: true, ...opts });
  return request.method === 'HEAD' ? new Response(null, { status: out.status, headers: out.headers }) : out;
}

async function legalPage(request, env, formId, kind) {
  const form = await loadForm(env, formId, { live: true });
  if (!form) return notFoundPage();
  const row = await env.DB.prepare('SELECT c.data FROM forms f JOIN clients c ON c.id = f.client_id WHERE f.id = ?').bind(formId).first();
  const d = parseJson(row?.data);
  const html = legalHtml(kind, { brand: form.brand?.name || 'The jeweler', email: validEmail(d.pricing?.replyTo) || '', info: quoteInfoText(d.pricing?.quoteInfo) || '' });
  const res = withSecurity(new Response(request.method === 'HEAD' ? null : html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' } }), { page: true });
  return res;
}

function notFoundPage() {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Page not found · JewelryLead</title><link rel="icon" href="/favicon.svg" type="image/svg+xml"><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#070b0c;color:#eef6f5;font:15px/1.6 system-ui,sans-serif;text-align:center;padding:24px}h1{font:500 40px Georgia,serif;margin:0 0 8px}p{color:#9fb3b1;margin:0 0 22px}a{color:#032220;background:#35d0c4;padding:11px 20px;border-radius:999px;text-decoration:none;font-weight:700}</style></head><body><main><h1>Page not found</h1><p>The page you are looking for doesn't exist or has moved.</p><a href="/">Go to JewelryLead</a></main></body></html>`;
  return withSecurity(new Response(html, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } }), { page: true, ancestors: "'none'" });
}

// Prijava u builder: token jednom, pa HttpOnly kolačić (token više ne živi u browseru ni u adresama).
async function adminLogin(request, env, secure) {
  const b = await request.json().catch(() => ({}));
  if (!env.ADMIN_TOKEN || !safeEqual(String(b.token || '').trim(), env.ADMIN_TOKEN)) {
    await new Promise((r) => setTimeout(r, 600)); // usporava pogađanje
    return json({ error: 'Wrong token.' }, 403);
  }
  return new Response(JSON.stringify({ ok: true }), {
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'set-cookie': setCookie('aik_admin', await adminSessionValue(env), { maxAge: ADMIN_SESSION_S, secure }) },
  });
}

const isAdmin = (request, env) => isAdminRequest(request, env);

// Forma iz D1 (builder), inače ugrađena iz koda. live: arhivirana forma se ne prikazuje kupcima i ne prima upite.
async function loadForm(env, id, { live = false } = {}) {
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(String(id || ''))) return null;
  const row = await env.DB.prepare('SELECT data, archived_at FROM forms WHERE id = ?').bind(id).first();
  if (row && live && row.archived_at) return null;
  return withStyleTeeth(row ? JSON.parse(row.data) : FORMS[id] || null);
}

async function getForm(env, id) {
  const form = await loadForm(env, id, { live: true });
  if (!form) return json({ error: 'This form is not available.' }, 404);
  const out = publicForm(form);
  if (turnstileOn(env)) out.turnstile = env.TURNSTILE_SITE_KEY;
  const fm = filmMode(env, form);
  if (fm === 'button') out.film = true;
  else if (fm === 'auto') out.film = 'auto';
  if (env.DEV_MODE === '1') {
    const auto = { key: 'auto', label: `Auto (${MODELS[firstModel(env)].label} pa ${MODELS[tweakModel(env)].label})` };
    out.dev = { models: [auto, ...Object.entries(MODELS).map(([k, v]) => ({ key: k, label: v.label }))], defaultModel: 'auto' };
  }
  return json(out);
}

// staff = null: kupac šalje formu (Turnstile, limit po mreži). staff = { clientId }: zlatar je napravio upit u tabu Calculator
// (29.11.2026): isti tok i ista pravila, ali bez Turnstile-a, sa limitom po radnji i oznakom izvora.
async function createLead(request, env, ctx, staff = null) {
  const fd = await request.formData();
  const form = await loadForm(env, fd.get('formId'), { live: true });
  if (!form) return json({ error: staff ? 'That form is archived or turned off.' : 'This form is not available.' }, staff ? 400 : 404);
  if (staff) {
    const owner = await env.DB.prepare('SELECT client_id FROM forms WHERE id = ?').bind(form.id).first();
    if (!owner || owner.client_id !== staff.clientId) return json({ error: 'Form not found.' }, 404);
  }

  // Skica (30.11.2026): zlatar prvo napravi sliku i video, kontakt kupca se upisuje tek pri objavi (publishDraft).
  const draft = !!staff?.draft;
  const name = draft ? 'In-store draft' : clean(fd.get('name'), 80);
  const email = draft ? '' : clean(fd.get('email'), 120).toLowerCase();
  const phone = draft ? '' : clean(fd.get('phone'), 30);
  if (!draft) {
    if (name.length < 2) return json({ error: 'Please enter your name.' }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: 'Please enter a valid email.' }, 400);
    if (phone.replace(/\D/g, '').length < 7) return json({ error: 'Please enter a valid phone number.' }, 400);
    if (fd.get('consent') !== 'yes') return json({ error: 'Please accept to be contacted.' }, 400);
  }
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  if (!staff && !(await turnstileOk(env, fd.get('cf-turnstile-response'), ip))) return json({ error: 'Please confirm you are human and try again.' }, 400);
  // A2P 10DLC: SMS pristanak je neobavezan; čuva se sa vremenom, IP-om, stranicom i tačnim tekstom (dokaz za registraciju i TCPA).
  const consent = draft ? null : consentOf(form, request, ip, fd.get('sms_consent') === 'yes', fd.get('sms_marketing') === 'yes', !!staff);

  let answers;
  try { answers = JSON.parse(fd.get('answers') || '{}'); } catch { return json({ error: 'Invalid answers.' }, 400); }
  const problem = validateAnswers(form, answers);
  if (problem) return json({ error: problem }, 400);

  // Fajlovi samo za pitanja koja kupac vidi (sakriveno pitanje ne šalje fotografiju zlataru).
  // Polje "reference" je inspiracija za AI; ostala upload pitanja i dodatna polja za fajl idu u files.
  const uploads = [];
  for (const f of enabledSteps(form).flatMap((st) => st.fields.filter((x) => x.enabled !== false))) {
    if (!visible(f, answers, form)) continue;
    if (f.type === 'upload') uploads.push(f.id);
    if (f.followup === 'file' && answers[f.id] != null && answers[f.id] !== '') uploads.push(`${f.id}__more`);
  }
  const incoming = [];
  for (const key of uploads) {
    const file = fd.get(`file_${key}`) || (key === 'reference' ? fd.get('reference') : null);
    if (!file || typeof file !== 'object' || !file.size) continue;
    if (file.size > MAX_REF_BYTES) return json({ error: 'A photo is too large (max 8 MB).' }, 400);
    const type = await sniffImage(file);
    if (!type) return json({ error: 'Photos must be JPG, PNG or WebP.' }, 400);
    incoming.push([key, file, type]);
  }
  if (incoming.length > 5) return json({ error: 'Too many photos (max 5).' }, 400);

  // Tekst kupca prolazi moderaciju prije nego ijedan model vidi upit.
  if (await flagged(env, { text: [answers.vision, answers.inscription, ...Object.entries(answers).filter(([k]) => k.endsWith('__more')).map(([, v]) => v)].filter(Boolean).join('\n') })) {
    return json({ error: FLAG_MESSAGE }, 400);
  }

  // Limit po mreži, atomično: upit se upiše samo ako mreža nije prešla limit u zadnjem satu.
  // Calculator: limit po radnji (60 na sat), jer sve dolazi sa iste mreže radnje.
  const net = staff ? `calc:${staff.clientId}` : ipNet(request);
  const limit = staff ? 60 : env.DEV_MODE === '1' ? 1000 : LEADS_PER_IP_HOUR;
  const id = rid(12);
  const token = rid(24);
  const pageKey = rid(24);
  const ins = await env.DB.prepare(
    // lead_no (25.11.2026): sljedeći redni broj radnje u istom upisu (D1 izvršava jedan upis odjednom, pa nema duplikata).
    // Skica nema lead_no (broj se dodjeljuje pri objavi, da neobjavljene skice ne prave rupe u brojevima).
    `INSERT INTO leads (id, form_id, token, name, email, phone, answers, ip, ip_net, created_at, page_key, consent, lead_no, source, draft_at, archived_at)
     SELECT ?,?,?,?,?,?,?,?,?,?,?,?, ${draft ? 'NULL' : '(SELECT COALESCE(MAX(l2.lead_no), 0) + 1 FROM leads l2 JOIN forms f2 ON f2.id = l2.form_id WHERE f2.client_id = (SELECT client_id FROM forms WHERE id = ?))'}, ?, ?, ?
     WHERE (SELECT COUNT(*) FROM leads WHERE ip_net = ? AND created_at > ?) < ?`
  ).bind(id, form.id, token, name, email, phone, JSON.stringify(answers), ip, net, Date.now(), pageKey, consent ? JSON.stringify(consent) : null, ...(draft ? [] : [form.id]), staff ? 'calculator' : null, draft ? Date.now() : null, draft ? Date.now() : null, net, Date.now() - 3600_000, limit).run();
  if (!ins.meta.changes) return json({ error: 'Too many requests. Please try again later.' }, 429);

  // Fotografije tek poslije upisa, pa nema fajlova bez upita.
  let refKey = null;
  const files = {};
  for (const [key, file, type] of incoming) {
    const ext = type.split('/')[1];
    const r2 = key === 'reference' ? `refs/${id}.${ext}` : `refs/${id}-${key}.${ext}`;
    await env.MEDIA.put(r2, file.stream(), { httpMetadata: { contentType: type } });
    if (key === 'reference') refKey = r2; else files[key] = r2;
  }
  if (refKey || Object.keys(files).length) {
    await env.DB.prepare('UPDATE leads SET ref_key = ?, files = ? WHERE id = ?').bind(refKey, Object.keys(files).length ? JSON.stringify(files) : null, id).run();
  }
  const origin = new URL(request.url).origin;
  // Skica ostaje potpuno nevidljiva: bez događaja, poruka ponude, obavještenja i GHL-a, sve to ide tek pri objavi.
  if (draft) return json({ leadId: id, token, maxRenders: form.maxRenders });
  // Cijeli niz ide u waitUntil (poziv poslije odgovora se ne bi izvršio).
  const after = afterLeadCreated(env, ctx, id, origin, answers);
  ctx?.waitUntil?.(after);
  return json({ leadId: id, token, maxRenders: form.maxRenders, ...(staff ? { pageUrl: `${origin}/p/${pageKey}`, name, email } : {}) });
}

function consentOf(form, request, ip, sms, mkt, byStore) {
  const ct = contactTexts(form);
  return {
    contact: 1, sms: sms ? 1 : 0, mkt: mkt ? 1 : 0,
    at: Date.now(), ip, page: clean(request.headers.get('referer') || '', 300),
    text: { contact: ct.consent, sms: ct.smsConsent, mkt: ct.smsMarketing },
    ...(byStore ? { by: 'store' } : {}), // pristanke je potvrdio zlatar u ime kupca
  };
}

// Sve što slijedi poslije nastanka leada (isto za upit sa forme, Calculator i objavu skice).
async function afterLeadCreated(env, ctx, id, origin, answers) {
  await logEvent(env, id, 'created', { piece: typeof answers.type === 'string' ? answers.type.slice(0, 40) : null });
  // Prva quote poruka (Estimated price) se napiše odmah sa upitom (Ognjen 19.11.2026); cron je mreža sigurnosti.
  // Poslije nje radnja dobija mejl sa leadom i gotovom porukom (21.11.2026), ako ima upisane adrese za obavještenja.
  await autoQuote(env, id, origin).catch((e) => console.error('auto quote', id, e.message))
    .then(() => alertShop(env, id, origin)).catch((e) => console.error('lead alert', id, e.message))
    .then(() => ghlSyncLead(env, id, origin)).catch((e) => console.error('ghl', id, e.message));
}

// Objava skice (30.11.2026): zlatar je pokazao sliku i video, pa upisuje kontakt kupca i pravi unique page.
// Isti lead (slika i video ostaju), created_at = trenutak objave, pa se lead ponaša kao nov.
async function publishDraft(request, env, ctx, clientId) {
  const b = await request.json().catch(() => ({}));
  const lead = /^[a-z0-9]{6,40}$/.test(String(b.leadId || '')) ? await env.DB.prepare(
    `SELECT l.id, l.form_id, l.answers, l.page_key, l.draft_at FROM leads l JOIN forms f ON f.id = l.form_id WHERE l.id = ? AND f.client_id = ? AND l.source = 'calculator'`
  ).bind(b.leadId, clientId).first() : null;
  if (!lead) return json({ error: 'Design not found.' }, 404);
  if (!lead.draft_at) return json({ error: 'A page was already created for this design.' }, 400);
  const form = await loadForm(env, lead.form_id);
  if (!form) return json({ error: 'That form is archived or turned off.' }, 400);
  const name = clean(b.name, 80);
  const email = clean(b.email, 120).toLowerCase();
  const phone = clean(b.phone, 30);
  if (name.length < 2) return json({ error: 'Please enter the customer\'s name.' }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: 'Please enter a valid email.' }, 400);
  if (phone.replace(/\D/g, '').length < 7) return json({ error: 'Please enter a valid phone number.' }, 400);
  if (b.consent !== true) return json({ error: 'Please confirm the customer accepted the terms.' }, 400);
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const consent = consentOf(form, request, ip, b.sms === true, b.mkt === true, true);
  const now = Date.now();
  const up = await env.DB.prepare(
    `UPDATE leads SET name = ?, email = ?, phone = ?, consent = ?, created_at = ?, archived_at = NULL, draft_at = NULL,
       lead_no = (SELECT COALESCE(MAX(l2.lead_no), 0) + 1 FROM leads l2 JOIN forms f2 ON f2.id = l2.form_id WHERE f2.client_id = ?)
     WHERE id = ? AND draft_at IS NOT NULL`
  ).bind(name, email, phone, JSON.stringify(consent), now, clientId, lead.id).run();
  if (!up.meta.changes) return json({ error: 'A page was already created for this design.' }, 400);
  const origin = new URL(request.url).origin;
  let answers = {};
  try { answers = JSON.parse(lead.answers) || {}; } catch {}
  ctx?.waitUntil?.(afterLeadCreated(env, ctx, lead.id, origin, answers));
  return json({ leadId: lead.id, pageUrl: `${origin}/p/${lead.page_key}`, name, email });
}

// Mjesto za render se zauzima jednim upisom: prolazi samo ako upit nije potrošio limit i nema rendera u toku.
// Tako ni 200 paralelnih zahtjeva ne napravi više od jednog plaćenog rendera.
// ---------- Dovršavanje u pozadini (cron svakih 5 min) ----------
// Ognjen 16.11: ako kupac zatvori stranicu ranije, slika i video se ipak naprave iz njegovih odgovora, za outreach.
// 1) lead bez ijednog rendera (stariji od 3 min, mlađi od 24 h) dobija prvu sliku; 2) forma sa automatskim videom dobija
// video prvog rendera ako ga nema; 3) videi "u toku" se preuzmu u R2. Po krugu ograničeno, da cron ostane kratak.
const CATCHUP_RENDERS = 6;
const CATCHUP_FILMS = 10;
const CATCHUP_QUOTES = 16;
const ORIGIN = 'https://jewelrylead.com/';
async function catchUp(env) {
  const now = Date.now();
  // 1.12.2026 (L-0275): upit čiji je prvi render pao (npr. "Pika image timed out") ostajao je bez slike zauvijek, jer je
  // ovdje tražen samo upit bez IJEDNOG pokušaja. Sad dobija ponovni pokušaj dok nema uspješan ni "u toku" render,
  // najviše 3 neuspjela pokušaja ukupno, najranije 10 min poslije zadnje greške.
  const leads = (await env.DB.prepare(`SELECT l.* FROM leads l WHERE l.created_at < ? AND l.created_at > ? AND l.draft_at IS NULL
      AND NOT EXISTS (SELECT 1 FROM renders r WHERE r.lead_id = l.id AND r.kind IS NULL AND r.status IN ('ok', 'pending'))
      AND (SELECT COUNT(*) FROM renders r WHERE r.lead_id = l.id AND r.kind IS NULL AND r.status = 'error') < 3
      AND NOT EXISTS (SELECT 1 FROM renders r WHERE r.lead_id = l.id AND r.kind IS NULL AND r.status = 'error' AND r.created_at > ?)
      ORDER BY l.created_at LIMIT ${CATCHUP_RENDERS}`).bind(now - 3 * 60_000, now - 864e5, now - 10 * 60_000).all()).results;
  for (const lead of leads) await serverFirstRender(env, lead).catch((e) => console.error('catch-up render', lead.id, e.message));
  // Quote poruke za SVAKI upit koji ih još nema (Ognjen 19.11. i 24.11.2026: "retroaktivno za sve, napisane ne dirati"):
  // Estimated price i Fits the budget, bez ograničenja starosti, najnoviji prvi. Upit se pokušava jednom ($.auto / $.autoFit
  // nose vrijeme pokušaja); ako tada nije bilo cijene ("Missing prices"), pokušava se ponovo tek kad zlatar sačuva cijene
  // (pricing.updatedAt noviji od pokušaja). Postojeća poruka i ponuda koju je zlatar podesio se nikad ne prepisuju.
  const noQuote = await (async () => (await env.DB.prepare(`SELECT l.id FROM leads l JOIN forms f ON f.id = l.form_id JOIN clients c ON c.id = f.client_id
      WHERE l.created_at < ? AND l.archived_at IS NULL AND json_type(COALESCE(c.data, '{}'), '$.pricing') = 'object' AND (
        (json_type(COALESCE(l.quotes, '{}'), '$.picked') IS NULL AND COALESCE(json_extract(l.quotes, '$.auto'), 0) < COALESCE(json_extract(c.data, '$.pricing.updatedAt'), 1))
        OR (json_type(COALESCE(l.quotes, '{}'), '$.fit') IS NULL AND COALESCE(json_extract(l.quotes, '$.autoFit'), 0) < COALESCE(json_extract(c.data, '$.pricing.updatedAt'), 1)))
      ORDER BY l.created_at DESC LIMIT ${CATCHUP_QUOTES}`).bind(now - 60_000).all()).results)().catch((e) => { console.error('catch-up quotes', e.message); return []; });
  for (const q of noQuote) await autoQuote(env, q.id, ORIGIN.replace(/\/$/, '')).catch((e) => console.error('catch-up quote', q.id, e.message));
  // Obavještenja radnji koja nisu stigla odmah i automatska prva poruka kupcu (21.11.2026).
  await notifySweep(env).catch((e) => console.error('notify sweep', e.message));
  await ghlSweep(env).catch((e) => console.error('ghl sweep', e.message));
  await ghlApptSweep(env).catch((e) => console.error('ghl appt sweep', e.message));
  // Tok ponude, termini i preuzimanje (27.11.2026): odluke i obavještenja zlataru rade i bez GHL-a; događaji za GHL
  // workflowe samo kad radnja uključi Automations u Forms → GoHighLevel.
  await storeSweep(env).catch((e) => console.error('store sweep', e.message));
  await refitSweep(env, ORIGIN.replace(/\/$/, '')).catch((e) => console.error('refit sweep', e.message));
  await ghlApptPoll(env).catch((e) => console.error('ghl appt poll', e.message));
  await autoSweep(env).catch((e) => console.error('auto sweep', e.message));
  // Zdravlje isporuke (29.11.2026): šta je GHL stvarno isporučio, i obavještenja za poruke koje nisu otišle.
  await deliverySweep(env).catch((e) => console.error('delivery sweep', e.message));
  await healthSweep(env).catch((e) => console.error('health sweep', e.message));
  if (pikaOn(env)) {
    const need = (await env.DB.prepare(`SELECT l.* FROM leads l JOIN renders r ON r.lead_id = l.id AND r.n = 1 AND r.kind IS NULL AND r.status = 'ok' AND (r.checking IS NULL)
        WHERE l.created_at > ? AND l.draft_at IS NULL AND r.created_at < ? AND NOT EXISTS (SELECT 1 FROM films f WHERE f.lead_id = l.id) ORDER BY l.created_at LIMIT ${CATCHUP_FILMS}`).bind(now - 864e5, now - 60_000).all()).results;
    for (const lead of need) {
      const form = await loadForm(env, lead.form_id);
      if (autoFilm(env, form)) await startLeadFilm(env, lead, form, 1, { auto: true }).catch((e) => console.error('catch-up film', lead.id, e.message));
    }
    // Dodatni modeli (portal) za kupčev video koji je krenuo u zadnjem satu, ako nisu krenuli odmah. Samo svježi upiti,
    // da puštanje ove mogućnosti ne napravi videe za sve starije leadove.
    for (const key of extraFilms(env)) {
      const miss = (await env.DB.prepare(`SELECT l.*, r.n AS film_n FROM films p JOIN leads l ON l.id = p.lead_id JOIN renders r ON r.id = p.render_id
          WHERE p.model = ? AND p.status != 'error' AND p.created_at > ? AND p.created_at < ?
          AND NOT EXISTS (SELECT 1 FROM films x WHERE x.lead_id = l.id AND x.model = ?) ORDER BY p.created_at LIMIT 5`)
        .bind(VIDEO_MODELS[primaryFilm(env)].api, now - 60 * 60_000, now - 2 * 60_000, VIDEO_MODELS[key].api).all()).results;
      for (const lead of miss) {
        const form = await loadForm(env, lead.form_id);
        if (filmMode(env, form)) await startLeadFilm(env, lead, form, lead.film_n, { auto: true, modelKey: key }).catch((e) => console.error('catch-up extra film', key, lead.id, e.message));
      }
    }
    const pending = (await env.DB.prepare("SELECT * FROM films WHERE status = 'pending' AND created_at < ? ORDER BY created_at LIMIT 20").bind(now - 60_000).all()).results;
    for (const fl of pending) await settleFilm(env, fl).catch((e) => console.error('catch-up settle', fl.id, e.message));
  }
}

// Prva slika bez otvorene stranice: isti model, ulazi i prompt kao kad je kupac na stranici.
async function serverFirstRender(env, lead) {
  const form = await loadForm(env, lead.form_id);
  if (!form) return;
  const answers = JSON.parse(lead.answers);
  if (await spendBlock(env, lead.form_id)) return;
  const model = MODELS[answers.type === 'grillz' ? grillzModel(env) : firstModel(env)];
  const renderId = rid(12);
  const n = await claimRender(env, { id: renderId, leadId: lead.id, model, tweak: null, kind: null, maxOk: form.maxRenders, maxAll: form.maxRenders + 3 });
  if (!n) return;
  const ref = lead.ref_key ? await r2Image(env, lead.ref_key) : null;
  const { images, prompt } = await renderInputs(env, new Request(ORIGIN), form, answers, { ref });
  const t0 = Date.now();
  try {
    const out = await runModel(env, model, prompt, images, null);
    const key = await saveRender(env, lead.id, n, out);
    await env.DB.prepare('UPDATE renders SET status = ?, image_key = ?, prompt = ?, ms = ?, in_tokens = ?, out_tokens = ?, cost_usd = ?, model = ? WHERE id = ?')
      .bind('ok', key, prompt, out.ms, out.inT, out.outT, out.cost, out.modelUsed || model.id, renderId).run();
    console.log('catch-up render ok', lead.id, out.ms);
    if (n === 1 && autoFilm(env, form)) await startLeadFilm(env, lead, form, n, { auto: true }).catch((e) => console.error('catch-up film', lead.id, e.message));
  } catch (err) {
    await env.DB.prepare('UPDATE renders SET status = ?, error = ?, prompt = ?, ms = ? WHERE id = ?').bind('error', `catch-up: ${String(err.message).slice(0, 480)}`, prompt, Date.now() - t0, renderId).run();
  }
}

async function claimRender(env, { id, leadId, model, tweak, kind, maxOk, maxAll }) {
  const now = Date.now();
  // Render koji je ostao "u toku" duže od 3 minute (zatvoren tab, pad) više ne blokira i ne broji se kao uspjeh.
  await env.DB.prepare("UPDATE renders SET status = 'error', error = 'timed out' WHERE lead_id = ? AND status = 'pending' AND created_at < ?").bind(leadId, now - STALE_PENDING_MS).run();
  const kindSql = kind ? 'kind = ?' : 'kind IS NULL';
  const kindArgs = kind ? [kind] : [];
  // Redni broj se računa u istom upisu (dva brza rendera ne dobiju isti broj).
  const r = await env.DB.prepare(
    `INSERT INTO renders (id, lead_id, n, model, prompt, tweak, status, kind, created_at)
     SELECT ?,?,(SELECT COUNT(*) FROM renders WHERE lead_id = ? AND ${kindSql} AND status = 'ok') + 1,?,'',?,'pending',?,? WHERE
       (SELECT COUNT(*) FROM renders WHERE lead_id = ? AND ${kindSql} AND status = 'ok') < ? AND
       (SELECT COUNT(*) FROM renders WHERE lead_id = ? AND ${kindSql}) < ? AND
       NOT EXISTS (SELECT 1 FROM renders WHERE lead_id = ? AND status = 'pending')`
  ).bind(id, leadId, leadId, ...kindArgs, model.id, tweak, kind || null, now, leadId, ...kindArgs, maxOk, leadId, ...kindArgs, maxAll, leadId).run();
  if (r.meta.changes !== 1) return 0;
  return (await env.DB.prepare('SELECT n FROM renders WHERE id = ?').bind(id).first()).n;
}

async function createRender(request, env, leadId, ctx) {
  const body = await request.json().catch(() => ({}));
  const lead = await env.DB.prepare('SELECT * FROM leads WHERE id = ?').bind(leadId).first();
  if (!lead || !body.token || !safeEqual(body.token, lead.token)) return json({ error: 'Not allowed.' }, 403);
  const form = await loadForm(env, lead.form_id);
  if (!form) return json({ error: 'Form not found' }, 404);

  const all = (await env.DB.prepare('SELECT * FROM renders WHERE lead_id = ? ORDER BY created_at').bind(leadId).all()).results;
  const rows = all.filter((r) => r.kind !== 'tryon'); // proba na osmijehu se ne broji u dorade
  const ok = rows.filter((r) => r.status === 'ok');
  if (ok.length >= form.maxRenders) return json({ error: 'You have used all your previews. Our team will follow up with you.' }, 429);

  const tweak = clean(body.tweak, 300);
  const isTweak = !!(tweak && ok.length);
  // Prvi render ide na jači model (to je trenutak kad kupac odlučuje), dorade na brži i jeftiniji.
  // U dev modu forma može izabrati model ručno radi poređenja.
  const modelKey = env.DEV_MODE === '1' && MODELS[body.model] ? body.model : isTweak ? tweakModel(env) : JSON.parse(lead.answers).type === 'grillz' ? grillzModel(env) : firstModel(env);
  const model = isTweak && body.mask ? maskModel(env, MODELS[modelKey]) : MODELS[modelKey];
  // Označeni dio slike (maska) razumiju samo GPT modeli; ako stigne a ne može se pročitati, bolje reći nego mijenjati cijelu sliku.
  const mask = isTweak && body.mask && model.mask ? maskFrom(body.mask) : null;
  if (isTweak && body.mask && model.mask && !mask) return json({ error: 'We could not read the marked area. Please mark it again.' }, 400);
  if (isTweak && (await flagged(env, { text: tweak }))) return json({ error: FLAG_MESSAGE }, 400);
  const block = await spendBlock(env, lead.form_id);
  if (block) { await budgetNotice(env, block, lead.form_id); return json({ error: SPEND_MESSAGE, paused: true }, 503); }

  const renderId = rid(12);
  const tweakNote = tweak ? (mask ? `Marked area: ${tweak}` : tweak) : null;
  const n = await claimRender(env, { id: renderId, leadId, model, tweak: tweakNote, kind: null, maxOk: form.maxRenders, maxAll: form.maxRenders + 3 });
  if (!n) {
    const busy = (await env.DB.prepare("SELECT 1 FROM renders WHERE lead_id = ? AND status = 'pending'").bind(leadId).first());
    return busy ? json({ error: 'Your preview is still being created.' }, 409) : json({ error: 'Preview limit reached. Our team will follow up with you.' }, 429);
  }

  // Posao teče kroz waitUntil: ako kupac zatvori tab, render se ipak završi i trošak upiše.
  const job = (async () => {
    const answers = JSON.parse(lead.answers);
    // Dorada polazi od rendera koji kupac gleda (base = njegov redni broj), inače od zadnjeg.
    const pick = isTweak ? ok[Number.isInteger(body.base) && body.base >= 1 && body.base <= ok.length ? body.base - 1 : ok.length - 1] : null;
    const base = pick ? await r2Image(env, pick.image_key) : null;
    const ref = !isTweak && lead.ref_key ? await r2Image(env, lead.ref_key) : null;
    const { images, prompt } = await renderInputs(env, request, form, answers, { ref, tweak: isTweak ? tweak : '', base, masked: !!(mask && base) });
    const t0 = Date.now();
    try {
      const out = await runModel(env, model, prompt, images, base ? mask : null);
      // Grillz: model zna dodati ili izgubiti zub. Kupac ODMAH dobija prvu sliku; brojanje kapa i eventualni ispravljen
      // render idu u pozadini (checkTeeth), a forma zamijeni sliku kad stigne (Ognjen 16.11: predugo se čekala slika).
      const plan = !isTweak ? teethPlan(answers.teeth) : null;
      const checking = !!plan && teethCheckOn(env);
      const key = await saveRender(env, leadId, n, out);
      await env.DB.prepare('UPDATE renders SET status = ?, image_key = ?, prompt = ?, ms = ?, in_tokens = ?, out_tokens = ?, cost_usd = ?, model = ?, checking = ? WHERE id = ?')
        .bind('ok', key, prompt, out.ms, out.inT, out.outT, out.cost, out.modelUsed || model.id, checking ? 1 : null, renderId).run();
      await monthlyBudgetCheck(env, lead.form_id).catch((e) => console.error('monthly budget check', e.message));
      // Provjeru zuba pokreće forma odmah poslije prikaza (POST /api/leads/<id>/check): waitUntil živi samo ~30 s poslije
      // odgovora, a ispravljen render traje duže. Video samo za zlatara: kod provjere kreće poslije nje (od tačne slike).
      if (!checking && !isTweak && n === 1 && autoFilm(env, form)) ctx?.waitUntil?.(startLeadFilm(env, lead, form, n, { auto: true }).catch((e) => console.error('auto film', e.message)));
      return json({
        url: `/media/${key}`, n, remaining: form.maxRenders - n, ...(checking ? { checking: true } : {}),
        ...(env.DEV_MODE === '1' ? { dev: { model: out.modelUsed && out.modelUsed !== model.id ? `${model.label} -> ${out.modelUsed}` : model.label, ms: out.ms, inTokens: out.inT, outTokens: out.outT, costUsd: out.cost, prompt } } : {}),
      });
    } catch (err) {
      console.error('render failed', model.id, err.message);
      await env.DB.prepare('UPDATE renders SET status = ?, error = ?, prompt = ?, ms = ? WHERE id = ?').bind('error', String(err.message).slice(0, 500), prompt, Date.now() - t0, renderId).run();
      return json({ error: 'We could not create your preview this time. Please try again.', ...(env.DEV_MODE === '1' ? { dev: { error: err.message } } : {}) }, 502);
    }
  })();
  ctx?.waitUntil?.(job.catch(() => {}));
  return job;
}

async function saveRender(env, leadId, n, out) {
  const ext = out.mime.split('/')[1] || 'png';
  const key = `renders/${leadId}/${n}-${rid(8)}.${ext}`;
  await env.MEDIA.put(key, fromB64(out.b64), { httpMetadata: { contentType: out.mime } });
  return key;
}

// Provjera zuba za render koji kupac već gleda. Zove je forma; jedan poziv po renderu (checking 1 -> 2 jednim upisom).
const CHECK_STALE_MS = 6 * 60_000;
async function teethCheckRoute(request, env, leadId, ctx) {
  const body = await request.json().catch(() => ({}));
  const lead = await env.DB.prepare('SELECT * FROM leads WHERE id = ?').bind(leadId).first();
  if (!lead || !body.token || !safeEqual(body.token, lead.token)) return json({ error: 'Not allowed.' }, 403);
  const row = await env.DB.prepare("SELECT id, n, image_key, model, prompt, checking, created_at FROM renders WHERE lead_id = ? AND n = ? AND kind IS NULL AND status = 'ok' AND image_key IS NOT NULL").bind(leadId, Number(body.n) || 0).first();
  if (!row) return json({ error: 'Preview not found.' }, 404);
  const now = Date.now();
  if (row.checking === 2 && row.created_at < now - CHECK_STALE_MS) await env.DB.prepare('UPDATE renders SET checking = NULL WHERE id = ?').bind(row.id).run();
  const claimed = row.checking === 1 && (await env.DB.prepare('UPDATE renders SET checking = 2 WHERE id = ? AND checking = 1').bind(row.id).run()).meta.changes === 1;
  if (!claimed) return json({ url: `/media/${row.image_key}`, n: row.n, checking: row.checking === 2 && row.created_at >= now - CHECK_STALE_MS });
  const work = (async () => {
    const form = await loadForm(env, lead.form_id);
    const answers = JSON.parse(lead.answers);
    const plan = teethPlan(answers.teeth);
    const out = plan ? await r2Image(env, row.image_key) : null;
    if (!plan || !out) { await env.DB.prepare('UPDATE renders SET checking = NULL WHERE id = ?').bind(row.id).run(); return; }
    const ref = lead.ref_key ? await r2Image(env, lead.ref_key) : null;
    const { images } = await renderInputs(env, request, form, answers, { ref, tweak: '', base: null, masked: false });
    const modelKey = Object.keys(MODELS).find((k) => MODELS[k].id === row.model) || grillzModel(env);
    await checkTeeth(env, { leadId, renderId: row.id, n: row.n, model: MODELS[modelKey], prompt: row.prompt, images, out, plan });
    if (row.n === 1 && autoFilm(env, form)) await startLeadFilm(env, lead, form, row.n, { auto: true }).catch((e) => console.error('auto film', e.message));
  })();
  ctx?.waitUntil?.(work.catch(() => {}));
  await work.catch((e) => console.error('teeth check route', e.message));
  const fresh = await env.DB.prepare('SELECT image_key FROM renders WHERE id = ?').bind(row.id).first();
  return json({ url: `/media/${fresh.image_key}`, n: row.n, changed: fresh.image_key !== row.image_key });
}

// Pozadinska provjera broja zuba poslije prvog grillz rendera. Kad se broj ne slaže: jedan ispravljen render koji zamijeni
// sliku, osim ako je kupac u međuvremenu već tražio doradu (tada ostaje ono što gleda). Trošak se dopiše na isti render.
async function checkTeeth(env, { leadId, renderId, n, model, prompt, images, out, plan }) {
  let extra = 0;
  try {
    const seen = await countCaps(env, out);
    extra += seen?.cost || 0;
    if (seen && (seen.top !== plan.top || seen.bottom !== plan.bottom)) {
      console.log('teeth mismatch', leadId, JSON.stringify({ want: [plan.top, plan.bottom], got: [seen.top, seen.bottom] }));
      const fixPrompt = `${prompt}\n${teethRetryLine(plan, seen)}`;
      const again = await runModel(env, model, fixPrompt, images, null);
      const check = await countCaps(env, again);
      console.log('teeth retry', leadId, JSON.stringify({ want: [plan.top, plan.bottom], got: check ? [check.top, check.bottom] : null }));
      extra += again.cost + (check?.cost || 0);
      const newer = await env.DB.prepare('SELECT 1 FROM renders WHERE lead_id = ? AND n > ? AND kind IS NULL').bind(leadId, n).first();
      if (!newer) {
        const key = await saveRender(env, leadId, n, again);
        await env.DB.prepare('UPDATE renders SET image_key = ?, prompt = ?, ms = ms + ?, out_tokens = ?, model = ?, cost_usd = cost_usd + ?, checking = NULL WHERE id = ?')
          .bind(key, fixPrompt, again.ms, again.outT, again.modelUsed || model.id, extra, renderId).run();
        return;
      }
    }
  } catch (err) {
    console.error('teeth check failed', err.message);
  }
  await env.DB.prepare('UPDATE renders SET cost_usd = cost_usd + ?, checking = NULL WHERE id = ?').bind(extra, renderId).run().catch(() => {});
}

// ---------- Broj zuba (grillz) ----------
// Jeftin model sa vidom broji kape po redu. Ako poziv ne uspije, render ide dalje bez provjere (nikad ne ruši render).
// TEETH_CHECK=0 gasi provjeru; COUNT_MODEL bira model (podrazumijevano gpt-5-mini).
const COUNT_PRICE = { in: 0.25, out: 2 }; // $ po milion tokena, gpt-5-mini
// Brojanje zuba poslije rendera je isključeno (Ognjen 16.11: broj mora pogoditi prompt sa mapom zuba); TEETH_CHECK=1 ga vraća.
const teethCheckOn = (env) => env.TEETH_CHECK === '1' && !!env.OPENAI_API_KEY;
async function countCaps(env, out) {
  if (!teethCheckOn(env) || !out?.b64) return null;
  const api = env.DEV_MODE === '1' && env.OPENAI_BASE ? env.OPENAI_BASE : 'https://api.openai.com';
  try {
    const res = await fetch(`${api}/v1/responses`, {
      method: 'POST',
      headers: { authorization: `Bearer ${env.OPENAI_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: env.COUNT_MODEL || 'gpt-5-mini',
        reasoning: { effort: 'low' },
        input: [{ role: 'user', content: [
          { type: 'input_text', text: 'This is a product photo of dental grillz (teeth jewelry). Count the individual tooth caps in the upper (top) row and in the lower (bottom) row separately. A cap is one covered tooth; count each one left to right. If there is no lower row, bottom is 0; if there is no upper row, top is 0.' },
          { type: 'input_image', image_url: `data:${out.mime};base64,${out.b64}`, detail: 'high' },
        ] }],
        text: { format: { type: 'json_schema', name: 'caps', strict: true, schema: { type: 'object', additionalProperties: false, required: ['top', 'bottom'], properties: { top: { type: 'integer' }, bottom: { type: 'integer' } } } } },
      }),
      signal: AbortSignal.timeout(25_000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`${res.status} ${data.error?.message || ''}`);
    const text = data.output_text || (data.output || []).flatMap((o) => o.content || []).find((c) => c.type === 'output_text')?.text;
    const n = JSON.parse(text || '{}');
    if (!Number.isInteger(n.top) || !Number.isInteger(n.bottom)) return null;
    const u = data.usage || {};
    return { top: n.top, bottom: n.bottom, cost: ((u.input_tokens || 0) * COUNT_PRICE.in + (u.output_tokens || 0) * COUNT_PRICE.out) / 1e6 };
  } catch (err) {
    console.error('teeth count failed', err.message);
    return null;
  }
}

function teethRetryLine(plan, seen) {
  const row = (name, want, got) => (want === got ? `The ${name} row is right with ${want}.` : `The ${name} row must have exactly ${want} ${want === 1 ? 'cap' : 'caps'}, not ${got}${got > want ? ': remove the extra caps at the outer ends' : ': add the missing caps'}.`);
  return `IMPORTANT correction: a previous attempt got the number of tooth caps wrong. ${plan.top || seen.top ? row('top', plan.top, seen.top) : ''} ${plan.bottom || seen.bottom ? row('bottom', plan.bottom, seen.bottom) : ''} Count every cap before finishing.`.replace(/\s+/g, ' ').trim();
}

// ---------- Film komada (Pika) ----------
// Render postaje prvi kadar kratkog filma. Posao traje oko 3 minute, pa forma pita za stanje, a Worker
// tek kad je gotovo prebaci video u R2. Dva filma po upitu; greška se ne broji.
const filmJson = (f) => ({ id: f.id, status: f.status, created: f.created_at, ...(f.video_key ? { url: `/media/${f.video_key}` } : {}) });

// Video komada po formi (form.highlightVideo): 'button' = kupac klikne "Generate a highlight video",
// 'backend' = pravi se sam poslije prvog rendera i vidi ga samo zlatar u portalu, bez = isključeno. Uvijek traži PIKA_API_KEY.
// 'auto' = kreće sam čim je prva slika gotova, kupac ga vidi u prozorčiću ispod slike (Ognjen 16.11).
const filmMode = (env, form) => (pikaOn(env) && ['button', 'backend', 'auto'].includes(form?.highlightVideo) ? form.highlightVideo : null);
// Film koji kreće sam poslije prvog rendera (bez klika): zlatarev pozadinski i kupčev automatski.
const autoFilm = (env, form) => ['backend', 'auto'].includes(filmMode(env, form));

async function createFilm(request, env, leadId, ctx) {
  if (!pikaOn(env)) return json({ error: 'Not available.' }, 404);
  const body = await request.json().catch(() => ({}));
  const lead = await env.DB.prepare('SELECT * FROM leads WHERE id = ?').bind(leadId).first();
  if (!lead || !body.token || !safeEqual(body.token, lead.token)) return json({ error: 'Not allowed.' }, 403);
  const form = await loadForm(env, lead.form_id);
  if (!['button', 'auto'].includes(filmMode(env, form))) return json({ error: 'Not available.' }, 404);
  const out = await startLeadFilm(env, lead, form, body.n, { ctx });
  return json(out.film ? { film: out.film } : { error: out.error, ...(out.paused ? { paused: true } : {}), ...(out.dev ? { dev: out.dev } : {}) }, out.status);
}

// Zajedničko za dugme kupca i pozadinski film: zauzme mjesto jednim upisom i pošalje posao Piki.
// modelKey bez vrijednosti = kupčev model; kad on krene, isti render ide i na dodatne modele (samo portal).
async function startLeadFilm(env, lead, form, n, { auto = false, modelKey = null, ctx = null } = {}) {
  const leadId = lead.id;
  const key = modelKey || primaryFilm(env);
  const vm = VIDEO_MODELS[key];
  const extra = key !== primaryFilm(env);
  const render = await env.DB.prepare("SELECT id, image_key FROM renders WHERE lead_id = ? AND n = ? AND status = 'ok' AND kind IS NULL AND image_key IS NOT NULL").bind(leadId, n).first();
  if (!render) return { error: 'Preview not found.', status: 404 };
  const block = await spendBlock(env, lead.form_id);
  if (block) { await budgetNotice(env, block, lead.form_id); return { error: SPEND_MESSAGE, paused: true, status: 503 }; }
  // Video koji kreće sam se preskače kad ostane manje od 30% dnevnog budžeta: slike kupaca imaju prednost.
  if ((auto || extra) && !(await filmRoom(env, lead.form_id, vm.est))) { console.log('auto film skipped: budget kept for pictures', leadId, key); return { error: 'skipped', status: 409 }; }

  const now = Date.now();
  await env.DB.prepare("UPDATE films SET status = 'error', error = 'timed out', cost_usd = 0 WHERE lead_id = ? AND model = ? AND status = 'pending' AND created_at < ?").bind(leadId, vm.api, now - (extra ? STALE_EXTRA_FILM_MS : STALE_FILM_MS)).run();
  const typeField = form?.steps?.flatMap((st) => st.fields).find((f) => f.id === 'type');
  const answers = JSON.parse(lead.answers);
  const piece = (typeField?.options || []).find((o) => o.value === answers.type)?.label || answers.type;
  const stones = answers.coverage ? answers.coverage !== 'none' : !!answers.stones;
  const prompt = buildFilmPrompt(piece, answers.type, filmDescription(form, answers), { stones });
  const id = rid(12);
  const perLead = extra ? EXTRA_FILMS_PER_LEAD : FILMS_PER_LEAD;
  // Mjesto se zauzima jednim upisom, kao kod rendera: ni paralelni zahtjevi ne prave drugi plaćeni posao. Limiti važe po modelu.
  const r = await env.DB.prepare(
    `INSERT INTO films (id, lead_id, render_id, model, prompt, status, cost_usd, created_at)
     SELECT ?,?,?,?,?,'pending',?,? WHERE
       (SELECT COUNT(*) FROM films WHERE lead_id = ? AND model = ? AND status != 'error') < ? AND
       (SELECT COUNT(*) FROM films WHERE lead_id = ? AND model = ?) < ? AND
       NOT EXISTS (SELECT 1 FROM films WHERE lead_id = ? AND model = ? AND status = 'pending') AND
       NOT EXISTS (SELECT 1 FROM films WHERE render_id = ? AND model = ? AND status = 'ok')`
  ).bind(id, leadId, render.id, vm.api, prompt, vm.est, now, leadId, vm.api, perLead, leadId, vm.api, perLead + 2, leadId, vm.api, render.id, vm.api).run();
  if (r.meta.changes !== 1) {
    const mine = await env.DB.prepare("SELECT * FROM films WHERE render_id = ? AND model = ? AND status != 'error' ORDER BY created_at DESC").bind(render.id, vm.api).first();
    return mine ? { film: filmJson(mine), status: 200 } : { error: 'Video limit reached. Our team will follow up with you.', status: 429 };
  }
  try {
    const img = await env.MEDIA.get(render.image_key);
    const job = await startFilm(env, new Uint8Array(await img.arrayBuffer()), img.httpMetadata?.contentType || 'image/png', prompt, id, key);
    await env.DB.prepare('UPDATE films SET job_id = ? WHERE id = ?').bind(job.id, id).run();
    if (!extra && extraFilms(env).length) {
      // Dodatni modeli kreću poslije kupčevog i ne zadržavaju njegov odgovor.
      const more = startExtraFilms(env, lead, form, n);
      if (ctx?.waitUntil) ctx.waitUntil(more); else await more;
    }
    return { film: { id, status: 'pending', created: now }, status: 201 };
  } catch (err) {
    console.error('film failed', key, err.message);
    await env.DB.prepare("UPDATE films SET status = 'error', error = ?, cost_usd = 0 WHERE id = ?").bind(String(err.message).slice(0, 500), id).run();
    return { error: 'We could not start your video this time.', status: 502, ...(env.DEV_MODE === '1' ? { dev: { error: err.message } } : {}) };
  }
}

// Isti render na svaki dodatni model, jedan po jedan (greška jednog ne zaustavlja ostale).
async function startExtraFilms(env, lead, form, n) {
  for (const key of extraFilms(env)) {
    const out = await startLeadFilm(env, lead, form, n, { auto: true, modelKey: key }).catch((e) => ({ error: e.message }));
    if (out.error && out.status !== 429) console.log('extra film', key, lead.id, out.error);
  }
}

async function filmStatus(request, env, leadId, filmId) {
  const token = request.headers.get('x-lead-token');
  const lead = await env.DB.prepare('SELECT token FROM leads WHERE id = ?').bind(leadId).first();
  if (!lead || !token || !safeEqual(token, lead.token)) return json({ error: 'Not allowed.' }, 403);
  const film = await env.DB.prepare('SELECT * FROM films WHERE id = ? AND lead_id = ?').bind(filmId, leadId).first();
  if (!film || !customerFilm(env, film)) return json({ error: 'Not found' }, 404);
  return json({ film: filmJson(await settleFilm(env, film)) });
}

// Pita Piku za posao na čekanju; gotov video prebaci u R2. Vraća film u novom stanju (ili istom dok traje).
async function settleFilm(env, film) {
  if (film.status !== 'pending' || !film.job_id) return film;
  let job;
  try { job = await pikaJob(env, film.job_id); } catch (err) { console.error('film status', err.message); return film; }
  const fail = async (reason, cost) => {
    await env.DB.prepare("UPDATE films SET status = 'error', error = ?, cost_usd = ? WHERE id = ?").bind(String(reason).slice(0, 500), cost, film.id).run();
    return { ...film, status: 'error' };
  };
  if (job.status === 'failed') return fail(`${job.error?.code || ''} ${job.error?.message || ''}`.trim(), (await jobCharge(env, job)) || 0);
  if (job.status !== 'completed') return Date.now() - film.created_at > staleFor(env, film) ? fail('timed out', film.cost_usd) : film;
  const file = jobFile(job);
  const res = file && (await fetch(file.url));
  if (!res?.ok) return film; // sljedeća provjera pokušava ponovo
  const key = `renders/${film.lead_id}/film-${rid(8)}.mp4`;
  // Bez zvuka i muzike (Ognjen 16.11): Pika uvijek dodaje zvuk, pa se audio traka izbaci prije čuvanja.
  const raw = new Uint8Array(await res.arrayBuffer());
  let silent = null;
  try { silent = stripAudio(raw); } catch (err) { console.error('film audio strip', err.message); }
  // Safari počinje tek kad pročita `moov`: ako je iza videa, prebaci se na početak (30.11.2026).
  let ready = silent || raw;
  try { ready = faststart(ready) || ready; } catch (err) { console.error('film faststart', err.message); }
  await env.MEDIA.put(key, ready, { httpMetadata: { contentType: 'video/mp4' } });
  const cost = (await jobCharge(env, job)) ?? film.cost_usd;
  // Vrijeme generisanja: koliko je posao trajao kod Pike (runtime_s), inače od pokretanja do preuzimanja.
  const ms = Number(job.runtime_s) > 0 ? Math.round(job.runtime_s * 1000) : Date.now() - film.created_at;
  await env.DB.prepare("UPDATE films SET status = 'ok', video_key = ?, ms = ?, cost_usd = ? WHERE id = ? AND status = 'pending'").bind(key, ms, cost, film.id).run();
  return { ...film, status: 'ok', video_key: key };
}

// Mjesečni AI budžet po klijentu (zlataru): $50, ili CLIENT_MONTHLY_BUDGET_USD u Cloudflare Variables.
// Ne zaustavlja rendere: admin dobije obavještenje kad klijent pređe granicu, klijent vidi potrošnju u portalu.
// Mjesec je kalendarski po UTC-u; broje se renderi i try-on upita tog klijenta (probni renderi iz buildera ne).
const monthlyBudget = (env) => { const n = Number(env.CLIENT_MONTHLY_BUDGET_USD); return Number.isFinite(n) && n > 0 ? n : 50; };
const monthStart = (t = Date.now(), add = 0) => { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + add, 1); };
async function clientMonthCost(env, clientId) {
  const sum = (table) => env.DB.prepare(`SELECT COALESCE(SUM(r.cost_usd), 0) AS cost FROM ${table} r JOIN leads l ON l.id = r.lead_id JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND r.created_at >= ?`).bind(clientId, monthStart()).first();
  const [renders, films] = await Promise.all([sum('renders'), sum('films')]);
  return (renders?.cost || 0) + (films?.cost || 0);
}
// Poslije svakog plaćenog rendera: prešao granicu ovog mjeseca -> jedno obavještenje po klijentu i mjesecu.
async function monthlyBudgetCheck(env, formId) {
  const f = await env.DB.prepare('SELECT f.client_id, c.name FROM forms f JOIN clients c ON c.id = f.client_id WHERE f.id = ?').bind(formId).first();
  if (!f) return;
  const limit = monthlyBudget(env);
  const spent = await clientMonthCost(env, f.client_id);
  if (spent < limit) return;
  const month = new Date().toISOString().slice(0, 7);
  const ref = `monthly:${f.client_id}:${month}`;
  await env.DB.prepare("INSERT INTO notifications (id, kind, title, ref, created_at) SELECT ?, 'budget', ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM notifications WHERE ref = ?)")
    .bind(rid(12), clean(`${f.name} passed the $${limit} monthly AI budget: $${spent.toFixed(2)} so far in ${month}`, 160), ref, Date.now(), ref).run();
}

// Kad se dostigne dnevni budžet ili pauza: jedno obavještenje dnevno po razlogu (zvonce u builderu).
async function budgetNotice(env, block, formId) {
  const day = new Date().toISOString().slice(0, 10);
  const ref = `${block}:${block === 'form' ? formId : 'all'}:${day}`;
  if (await env.DB.prepare('SELECT 1 FROM notifications WHERE ref = ?').bind(ref).first()) return;
  const title = block === 'paused' ? 'Renders are paused (RENDERS_PAUSED)' : block === 'daily' ? 'Daily AI budget reached: renders stopped until tomorrow' : `Daily budget for form ${formId} reached: its renders stopped until tomorrow`;
  await notify(env, 'budget', title, ref).run();
}

// Try-on na fotografiji kupca: osmijeh (grillz), uho (minđuše), ručni zglob (sat, narukvica), šaka (prsten),
// vrat i grudi (lanac, privjesak) + render koji gleda -> ista osoba sa tim komadom (svi komadi od 24.11.2026).
// Fotografija i rezultat su privatni (refs/): vide ih kupac (token upita), zlatar i admin. Najviše TRYONS_PER_LEAD po upitu.
const TRYONS_PER_LEAD = 2;
async function createTryOn(request, env, leadId, ctx) {
  const fd = await request.formData();
  const lead = await env.DB.prepare('SELECT * FROM leads WHERE id = ?').bind(leadId).first();
  if (!lead || !fd.get('token') || !safeEqual(fd.get('token'), lead.token)) return json({ error: 'Not allowed.' }, 403);
  const form = await loadForm(env, lead.form_id);
  const answers = JSON.parse(lead.answers);
  const copy = tryOnCopy(answers.type);
  if (!form || form.tryOn === false || !answers.type) return json({ error: 'Try-on is not available for this piece.' }, 400);
  if (fd.get('consent') !== 'yes') return json({ error: 'Please confirm that we may use your photo for this preview.' }, 400);
  const all = (await env.DB.prepare('SELECT * FROM renders WHERE lead_id = ? ORDER BY created_at').bind(leadId).all()).results;
  const tries = all.filter((r) => r.kind === 'tryon');
  if (tries.filter((r) => r.status === 'ok').length >= TRYONS_PER_LEAD) return json({ error: 'You have used all your try-ons. Our team will follow up with you.' }, 429);
  const design = all.filter((r) => r.kind !== 'tryon' && r.status === 'ok');
  const n = Number(fd.get('base'));
  const pick = design[Number.isInteger(n) && n >= 1 && n <= design.length ? n - 1 : design.length - 1];
  if (!pick) return json({ error: `Create your ${copy.noun} preview first.` }, 400);
  const photo = fd.get('photo');
  if (!photo || typeof photo !== 'object' || !photo.size) return json({ error: 'Please upload a JPG, PNG or WebP photo.' }, 400);
  if (photo.size > MAX_REF_BYTES) return json({ error: 'The photo is too large (max 8 MB).' }, 400);
  const type = await sniffImage(photo);
  if (!type) return json({ error: 'Please upload a JPG, PNG or WebP photo.' }, 400);
  const buf = await photo.arrayBuffer();
  const selfie = { mime: type, b64: toB64(buf) };
  if (await flagged(env, { image: selfie })) return json({ error: `We can't use this photo. Please upload a clear photo of ${copy.own}.` }, 400);
  const block = await spendBlock(env, lead.form_id);
  if (block) { await budgetNotice(env, block, lead.form_id); return json({ error: SPEND_MESSAGE, paused: true }, 503); }

  const model = tryOnModel(env);
  const renderId = rid(12);
  if (!(await claimRender(env, { id: renderId, leadId, model, tweak: 'Try-on on the customer photo', kind: 'tryon', maxOk: TRYONS_PER_LEAD, maxAll: TRYONS_PER_LEAD + 2 }))) {
    const busy = (await env.DB.prepare("SELECT 1 FROM renders WHERE lead_id = ? AND status = 'pending'").bind(leadId).first());
    return busy ? json({ error: 'Your preview is still being created.' }, 409) : json({ error: 'You have used all your try-ons. Our team will follow up with you.' }, 429);
  }
  await env.DB.prepare('UPDATE renders SET base_render_id = ? WHERE id = ?').bind(pick.id, renderId).run();
  const job = (async () => {
    // Selfi je privatan i briše se poslije SELFIE_DAYS dana (noćno čišćenje).
    await env.MEDIA.put(`refs/${leadId}-selfie-${rid(8)}.${type.split('/')[1]}`, buf, { httpMetadata: { contentType: type } });
    const base = await r2Image(env, pick.image_key);
    const prompt = buildTryOnPrompt(answers, form);
    try {
      // Probanje traje 44-54 s: do 80 s po pokušaju (2 pokušaja ostaju ispod 180 s).
      const out = await runModel(env, model, prompt, [selfie, base], null, model.mask ? 'auto' : '1024x1024', { waitMs: 80_000 });
      const key = `refs/${leadId}-tryon-${rid(8)}.${out.mime.split('/')[1] || 'png'}`;
      await env.MEDIA.put(key, fromB64(out.b64), { httpMetadata: { contentType: out.mime } });
      // 14.11-16.11 ovdje je stajao nedefinisan usedPrompt: slika se napravila i naplatila, pa je upis pucao i kupac je dobijao grešku.
      await env.DB.prepare('UPDATE renders SET status = ?, image_key = ?, prompt = ?, ms = ?, in_tokens = ?, out_tokens = ?, cost_usd = ?, model = ? WHERE id = ?')
        .bind('ok', key, prompt, out.ms, out.inT, out.outT, out.cost, out.modelUsed || model.id, renderId).run();
      await monthlyBudgetCheck(env, lead.form_id).catch((e) => console.error('monthly budget check', e.message));
      return json({ url: await signMedia(env, key), base: pick.n, remaining: TRYONS_PER_LEAD - (tries.filter((r) => r.status === 'ok').length + 1) });
    } catch (err) {
      console.error('try-on failed', model.id, err.message);
      await env.DB.prepare('UPDATE renders SET status = ?, error = ?, prompt = ? WHERE id = ?').bind('error', String(err.message).slice(0, 500), prompt, renderId).run();
      return json({ error: 'We could not create the try-on this time. Please try another photo.', ...(env.DEV_MODE === '1' ? { dev: { error: err.message } } : {}) }, 502);
    }
  })();
  ctx?.waitUntil?.(job.catch(() => {}));
  return job;
}

// Stanje upita za kupca (token u zaglavlju, ne u adresi): vraća rendere i probe poslije osvježavanja stranice.
async function leadStatus(request, env, leadId) {
  const lead = await env.DB.prepare('SELECT * FROM leads WHERE id = ?').bind(leadId).first();
  const token = request.headers.get('x-lead-token');
  if (!lead || !token || !safeEqual(token, lead.token)) return json({ error: 'Not allowed.' }, 403);
  const form = await loadForm(env, lead.form_id);
  const rows = (await env.DB.prepare("SELECT id, n, image_key, kind, status, base_render_id, checking, created_at FROM renders WHERE lead_id = ? AND status = 'ok' AND image_key IS NOT NULL ORDER BY created_at").bind(leadId).all()).results;
  const design = rows.filter((r) => r.kind !== 'tryon');
  const tries = rows.filter((r) => r.kind === 'tryon');
  const films = (await env.DB.prepare('SELECT * FROM films WHERE lead_id = ? ORDER BY created_at').bind(leadId).all()).results;
  return json({
    answers: JSON.parse(lead.answers),
    renders: design.map((r) => {
      const film = films.filter((f) => f.render_id === r.id && customerFilm(env, f)).pop();
      return { url: `/media/${r.image_key}`, n: r.n, ...(r.checking && r.created_at > Date.now() - CHECK_STALE_MS ? { checking: true } : {}), ...(film ? { film: filmJson(film) } : {}) };
    }),
    tryons: await Promise.all(tries.map(async (r) => ({ url: await signMedia(env, r.image_key), base: design.find((d) => d.id === r.base_render_id)?.n ?? null }))),
    maxRenders: form?.maxRenders || 4,
    tryLeft: Math.max(0, TRYONS_PER_LEAD - tries.length),
  });
}

// Noćno: selfiji i probe stariji od SELFIE_DAYS se brišu (fotografije lica ne čuvamo zauvijek), renderi "u toku" se gase.
async function nightly(env) {
  const cutoff = Date.now() - SELFIE_DAYS * 86400_000;
  let cursor;
  let removed = 0;
  do {
    const list = await env.MEDIA.list({ prefix: 'refs/', cursor, limit: 1000 });
    const old = list.objects.filter((o) => /-(selfie|tryon)-/.test(o.key) && o.uploaded.getTime() < cutoff).map((o) => o.key);
    if (old.length) {
      await env.MEDIA.delete(old);
      removed += old.length;
      for (const key of old.filter((k) => k.includes('-tryon-'))) await env.DB.prepare("UPDATE renders SET image_key = NULL, error = 'deleted after 30 days' WHERE image_key = ?").bind(key).run();
    }
    cursor = list.truncated ? list.cursor : null;
  } while (cursor);
  await env.DB.prepare("UPDATE renders SET status = 'error', error = 'timed out' WHERE status = 'pending' AND created_at < ?").bind(Date.now() - STALE_PENDING_MS).run();
  await env.DB.prepare('DELETE FROM order_lookups WHERE at < ?').bind(Date.now() - 2 * 86400_000).run();
  console.log('nightly', { removed });
}

// Ulaz za model: prvi render (slika stila iz biblioteke ili buildera, pa slika kupca) ili dorada (baza + izmjena).
async function renderInputs(env, request, form, answers, { ref = null, tweak = '', base = null, masked = false } = {}) {
  if (tweak && base) return { images: [base], prompt: buildTweakPrompt(tweak, { masked, type: answers.type }) };
  const images = [];
  const refs = [];
  const style = styleOf(form, answers);
  // Ugrađeni grillz stilovi govore samo broj zuba; kad kupac izabere tačne zube, njihova slika bi nametnula pogrešan broj.
  const countOnly = answers.type === 'grillz' && parseTeeth(answers.teeth) && /^\/library\/grillz\/(top6|top8|set|fangs)\.webp$/.test(style?.image || '');
  // Slika stila sa probnom riječi ("Name") se ne šalje kad je kupac upisao svoj natpis: model je prepisivao riječ sa slike
  // (District 19.11.2026). Oblik tada nosi opis stila i izabrani font.
  const sampleWord = placeholderWord(style) && String(answers.inscription || '').trim();
  if (style?.image && !countOnly && !sampleWord) {
    let img = null;
    if (style.image.startsWith('/media/forms/')) img = await r2Image(env, style.image.slice(7));
    else {
      const res = await env.ASSETS.fetch(new Request(new URL(style.image, request.url)));
      if (res.ok) img = { mime: 'image/webp', b64: toB64(await res.arrayBuffer()) };
    }
    if (img) { images.push(img); refs.push('style'); }
  }
  // Grillz sa tačno izabranim zubima: mapa zuba (ravan crtež, izabrani zubi u boji metala) kao referenca rasporeda.
  if (answers.type === 'grillz') {
    const metalOpt = (form.steps || []).flatMap((st) => st.fields).find((f) => f.id === 'metal')?.options?.find((o) => o.value === answers.metal);
    const map = await teethMapImage(answers.teeth, metalFamily(metalOpt?.label || answers.metal || '')).catch(() => null);
    if (map) { images.push({ mime: map.mime, b64: map.b64 }); refs.push('teethmap'); }
  }
  if (ref) { images.push(ref); refs.push('customer'); }
  // Hiperrealni izgled (Ognjen 23.11.2026) je podrazumijevan; REALISM=off na Workeru vraća stari katalog stil bez deploya.
  return { images, prompt: buildPrompt(form, answers, { refs, style, cinematic: env.CINEMATIC === '1', realism: env.REALISM === 'off' ? '' : 'ultra' }) };
}

async function r2Image(env, key) {
  const obj = await env.MEDIA.get(key);
  return obj ? { mime: obj.httpMetadata?.contentType || 'image/png', b64: toB64(await obj.arrayBuffer()) } : null;
}

// Maska iz forme: PNG (data URL ili fajl), providno = dio koji se mijenja. Do 2 MB.
function maskFrom(v) {
  let bytes;
  try {
    if (typeof v === 'string') {
      const m = v.match(/^data:image\/png;base64,([A-Za-z0-9+/=]+)$/);
      if (!m || m[1].length > 2_800_000) return null;
      bytes = fromB64(m[1]);
    } else if (v instanceof Uint8Array) bytes = v;
    else return null;
  } catch { return null; }
  const png = bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  return png && bytes.length <= 2 * 1024 * 1024 ? bytes : null;
}

// Poziv modela + trošak iz potrošnje tokena (cijene u MODELS).
async function runModel(env, model, prompt, images, mask = null, size = '1024x1024', pikaOpts = {}) {
  const t0 = Date.now();
  if (model.provider === 'pika') {
    const out = await pikaImage(env, { ...model, quality: quality(env, model) }, prompt, images.map((x) => ({ bytes: fromB64(x.b64), mime: x.mime })), mask, size, pikaOpts);
    const inT = out.usage.input_tokens || 0;
    const outT = out.usage.image_output_tokens || 0;
    return { b64: toB64(out.buf), mime: out.mime, ms: Date.now() - t0, inT, outT, cost: out.cost ?? (inT * model.inPerM + outT * model.outPerM) / 1e6 };
  }
  let used = model;
  let out;
  if (model.provider !== 'openai') out = await gemini(env, model.id, prompt, images);
  else {
    try {
      out = await openaiImage(env, model, prompt, images, mask, size);
    } catch (err) {
      // Novi model koji nalog još nema (ili mu je promijenjeno ime): isti render na rezervnom modelu, kupac ne vidi grešku.
      const fb = model.fallback && MODELS[model.fallback];
      if (!fb || !/^OpenAI (400|403|404): .*model/i.test(err.message)) throw err;
      console.error('model fallback', model.id, '->', fb.id, err.message);
      used = fb;
      out = await openaiImage(env, { ...fb, quality: model.quality }, prompt, images, mask, size);
    }
  }
  const inT = out.usage.promptTokenCount ?? out.usage.input_tokens ?? 0;
  const outT = out.usage.candidatesTokenCount ?? out.usage.output_tokens ?? 0;
  const imgIn = out.usage.input_tokens_details?.image_tokens || 0;
  const cost = ((inT - imgIn) * used.inPerM + imgIn * (used.imgInPerM || used.inPerM) + outT * used.outPerM) / 1e6;
  return { ...out, ms: Date.now() - t0, inT, outT, cost, modelUsed: used.id };
}

// Probni render iz buildera: nacrt forme i odgovori iz pregleda, bez upita (lead). Trošak se bilježi u test_renders.
async function testRender(request, env, ctx) {
  if (!(await isAdmin(request, env))) return json({ error: 'Not allowed.' }, 403);
  const fd = await request.formData();
  let form;
  let answers;
  try { form = JSON.parse(fd.get('form')); answers = JSON.parse(fd.get('answers') || '{}'); } catch { return json({ error: 'Invalid form.' }, 400); }
  try { validateFormDef(form, form?.id); } catch (e) { return json({ error: e.message }, 400); }
  const problem = validateAnswers(form, answers);
  if (problem) return json({ error: `${problem} Go through the steps in the preview first.` }, 400);

  const tweak = clean(fd.get('tweak'), 300);
  let base = null;
  if (tweak) {
    const key = String(fd.get('base') || '');
    if (!/^tests\/[\w./-]+$/.test(key) || key.includes('..')) return json({ error: 'Make a test render first.' }, 400);
    base = await r2Image(env, key);
    if (!base) return json({ error: 'Test render not found.' }, 404);
  }
  const maskFile = fd.get('mask');
  const marked = base && maskFile && typeof maskFile === 'object';
  const picked = MODELS[tweak ? tweakModel(env) : answers.type === 'grillz' ? grillzModel(env) : firstModel(env)];
  const model = marked ? maskModel(env, picked) : picked;
  const mask = marked && model.mask ? maskFrom(new Uint8Array(await maskFile.arrayBuffer())) : null;
  if (marked && model.mask && typeof maskFile === 'object' && !mask) return json({ error: 'The marked area could not be read.' }, 400);
  const refFile = fd.get('reference');
  let ref = null;
  if (!tweak && refFile && typeof refFile === 'object' && refFile.size) {
    const type = await sniffImage(refFile);
    if (!type || refFile.size > MAX_REF_BYTES) return json({ error: 'Photo must be JPG, PNG or WebP, max 8 MB.' }, 400);
    ref = { mime: type, b64: toB64(await refFile.arrayBuffer()) };
  }
  // Pauza i dnevni budžet važe i za probe iz buildera.
  const block = await spendBlock(env, form.id);
  if (block === 'paused' || block === 'daily') return json({ error: block === 'paused' ? 'Renders are paused (RENDERS_PAUSED).' : 'The daily AI budget is used up. Raise DAILY_BUDGET_USD or try tomorrow.' }, 503);
  const { images, prompt } = await renderInputs(env, request, form, answers, { ref, tweak, base, masked: !!mask });
  const id = rid(12);
  const now = Date.now();
  const note = tweak ? (mask ? `Marked area: ${tweak}` : tweak) : null;
  try {
    const out = await runModel(env, model, prompt, images, mask);
    const key = `tests/${form.id}/${rid(10)}.${out.mime.split('/')[1] || 'png'}`;
    await env.MEDIA.put(key, fromB64(out.b64), { httpMetadata: { contentType: out.mime } });
    await env.DB.prepare('INSERT INTO test_renders (id, form_id, model, prompt, tweak, image_key, status, ms, in_tokens, out_tokens, cost_usd, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(id, form.id, out.modelUsed || model.id, prompt, note, key, 'ok', out.ms, out.inT, out.outT, out.cost, now).run();
    return json({ url: `/media/${key}`, key, model: model.label, ms: out.ms, costUsd: out.cost, prompt });
  } catch (err) {
    console.error('test render failed', model.id, err.message);
    await env.DB.prepare('INSERT INTO test_renders (id, form_id, model, prompt, tweak, status, error, ms, created_at) VALUES (?,?,?,?,?,?,?,?,?)')
      .bind(id, form.id, model.id, prompt, note, 'error', String(err.message).slice(0, 500), Date.now() - now, now).run();
    return json({ error: `Render failed: ${err.message}` }, 502);
  }
}

// OpenAI Image API: sa referencama /v1/images/edits (multipart, redom kao u promptu), bez njih /v1/images/generations.
// Maska ide uz prvu sliku (bazu): providni pikseli su dio koji model smije mijenjati.
// IMAGE_QUALITY (Cloudflare varijabla, bez deploya): low / medium / high za render i doradu; niži kvalitet = manje izlaznih
// tokena = brže i jeftinije. Try-on (xhigh) ostaje kakav jeste.
const quality = (env, model) => (model.quality !== 'xhigh' && ['low', 'medium', 'high'].includes(env.IMAGE_QUALITY) ? env.IMAGE_QUALITY : model.quality || 'high');
async function openaiImage(env, model, prompt, images, mask = null, size = '1024x1024') {
  if (!env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY nije postavljen');
  const headers = { authorization: `Bearer ${env.OPENAI_API_KEY}` };
  // Samo lokalno: lažni OpenAI server za provjere bez troška (scripts/mask-check.mjs).
  const api = env.DEV_MODE === '1' && env.OPENAI_BASE ? env.OPENAI_BASE : 'https://api.openai.com';
  let res;
  if (images.length) {
    const fd = new FormData();
    fd.set('model', model.id);
    fd.set('prompt', prompt);
    fd.set('size', size);
    fd.set('quality', quality(env, model));
    fd.set('output_format', 'jpeg');
    images.forEach((img, i) => fd.append('image[]', new Blob([fromB64(img.b64)], { type: img.mime }), `ref-${i + 1}.${img.mime.split('/')[1] || 'png'}`));
    if (mask) fd.set('mask', new Blob([mask], { type: 'image/png' }), 'mask.png');
    res = await fetch(`${api}/v1/images/edits`, { method: 'POST', headers, body: fd });
  } else {
    res = await fetch(`${api}/v1/images/generations`, {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify({ model: model.id, prompt, size: '1024x1024', quality: quality(env, model), output_format: 'jpeg' }),
    });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${data.error?.message || 'nepoznata greška'}`);
  const b64 = data.data?.[0]?.b64_json;
  if (!b64) throw new Error('OpenAI nije vratio sliku');
  return { b64, mime: 'image/jpeg', usage: data.usage || {} };
}

async function gemini(env, modelId, prompt, images) {
  if (!env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY nije postavljen');
  const parts = images.map((img) => ({ inline_data: { mime_type: img.mime, data: img.b64 } }));
  parts.push({ text: prompt });
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: '1:1' } },
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${data.error?.message || 'nepoznata greška'}`);
  const cand = data.candidates?.[0];
  const outParts = cand?.content?.parts || [];
  const img = outParts.find((x) => x.inlineData || x.inline_data);
  if (!img) {
    const text = outParts.find((x) => x.text)?.text || '';
    throw new Error(`Model nije vratio sliku (${cand?.finishReason || data.promptFeedback?.blockReason || 'bez razloga'}) ${text.slice(0, 200)}`);
  }
  const d = img.inlineData || img.inline_data;
  return { b64: d.data, mime: d.mimeType || d.mime_type || 'image/png', usage: data.usageMetadata || {} };
}

// Zahtjev za demo sa JewelryLead sajta (zlatar koji želi platformu, ne kupac nakita).
async function createDemoRequest(request, env) {
  const b = await request.json().catch(() => ({}));
  // Skriveno polje: botovi ga popune. Takav zahtjev se čuva kao mogući spam (ne nestaje tiho) i ne pravi obavještenje.
  const spam = !!(b.hp_extra || b.company);
  const name = clean(b.name, 80);
  const email = clean(b.email, 120).toLowerCase();
  const website = clean(b.website, 200);
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || website.length < 4) {
    return json({ error: 'Please add your name, a valid email and your store website.' }, 400);
  }
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  if (!spam && !(await turnstileOk(env, b.turnstile, ip))) return json({ error: 'Please confirm you are human and try again.' }, 400);
  const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM demo_requests WHERE ip = ? AND created_at > ?').bind(ip, Date.now() - 3600_000).first();
  if (n >= (env.DEV_MODE === '1' ? 50 : 5)) return json({ error: 'Too many requests. Please try again later.' }, 429);
  const demoId = rid(12);
  await env.DB.batch([
    env.DB.prepare('INSERT INTO demo_requests (id, name, email, website, platform, volume, ip, created_at, spam) VALUES (?,?,?,?,?,?,?,?,?)')
      .bind(demoId, name, email, website, clean(b.platform, 40), clean(b.volume, 40), ip, Date.now(), spam ? 1 : 0),
    ...(spam ? [] : [notify(env, 'demo', `Demo request: ${name} (${website})`, demoId)]),
  ]);
  return json({ ok: true });
}

// ---------- Builder API (samo admin token) ----------
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,39}$/;
const slugify = (v) => String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 36);

// Id mora stati u SLUG_RE (40 znakova) i kad je ime klijenta dugo, zajedno sa nastavkom -custom i brojem -2.
const fitId = (base, suffix = '') => `${base.slice(0, 40 - suffix.length).replace(/-+$/, '')}${suffix}`;
async function uniqueId(env, table, base) {
  const root = base || 'item';
  let id = fitId(root);
  for (let i = 2; await env.DB.prepare(`SELECT 1 FROM ${table} WHERE id = ?`).bind(id).first() || (table === 'forms' && FORMS[id]); i++) id = fitId(root, `-${i}`);
  return id;
}

async function adminForms(request, env, p) {
  if (!(await isAdmin(request, env))) return json({ error: 'Not allowed.' }, 403);
  const method = request.method;
  let m;

  // Built-in catalogue and this form's uploads. Customer references/selfies are
  // deliberately outside this prefix and are never offered as reusable images.
  if ((m = p.match(/^\/api\/admin\/forms\/([a-z0-9-]+)\/images$/)) && method === 'GET') {
    if (!(await loadForm(env, m[1]))) return json({ error: 'Form not found' }, 404);
    const cursor = new URL(request.url).searchParams.get('cursor') || undefined;
    if (cursor?.length > 2048) return json({ error: 'Invalid cursor' }, 400);
    const list = await env.MEDIA.list({ prefix: `forms/${m[1]}/`, limit: 60, cursor, include: ['customMetadata'] });
    const images = list.objects.filter((o) => /\.(png|jpe?g|webp)$/i.test(o.key)).map((o) => ({
      image: `/media/${o.key}`, label: o.customMetadata?.name || 'Uploaded image', category: 'uploads',
    }));
    const library = cursor ? [] : [
      ...ONBOARDING_DEFAULTS.pieces.filter((p) => p.value === 'chain').map((p) => ({ image: p.image, label: 'Chain', category: p.value })),
      ...Object.entries(ONBOARDING_DEFAULTS.styles).flatMap(([category, styles]) => styles.map(({ image, label }) => ({ image, label, category }))),
      ...artList().map((x) => ({ ...x, category: 'options' })),
    ];
    if (!cursor) library.push(...styleList().filter((x) => !library.some((y) => y.image === x.image)));
    return json({ images: [...library, ...images], next: list.truncated ? list.cursor : null });
  }

  // Sve odjednom za builder: klijenti, forme (grupisane po client_id) i šabloni.
  if (p === '/api/admin/forms' && method === 'GET') {
    const clients = (await env.DB.prepare('SELECT id, name, data, created_at, archived_at FROM clients ORDER BY name').all()).results.map((c) => ({ id: c.id, name: c.name, ...JSON.parse(c.data || '{}'), archivedAt: c.archived_at || null }));
    const rows = (await env.DB.prepare('SELECT id, data, client_id, template, updated_at, archived_at FROM forms ORDER BY updated_at DESC').all()).results;
    const forms = rows.map((r) => { const d = JSON.parse(r.data); return { id: r.id, name: d.name || d.brand?.name || r.id, clientId: r.client_id || d.clientId || null, template: r.template || d.template || null, updated_at: r.updated_at, archivedAt: r.archived_at || null }; });
    for (const [id, f] of Object.entries(FORMS)) if (!forms.some((x) => x.id === id)) forms.push({ id, name: f.name, clientId: null, template: f.template, builtin: true });
    const templates = Object.entries(TEMPLATES).map(([key, t]) => ({ key, label: t.label, description: t.description }));
    return json({ clients, forms, templates, pieces: PIECE_OPTIONS });
  }

  // Nova forma: iz šablona za klijenta, ili kopija postojeće forme.
  if (p === '/api/admin/forms' && method === 'POST') {
    const b = await request.json().catch(() => ({}));
    const client = b.clientId ? await env.DB.prepare('SELECT * FROM clients WHERE id = ?').bind(b.clientId).first() : null;
    if (!client) return json({ error: 'Pick a client first' }, 400);
    const cdata = JSON.parse(client.data || '{}');
    // Kopija: forma se čita prije ID-a, da nova dobije ime po šablonu izvora (northstar-grillz-2), ne "form".
    const src = b.copyFrom ? await loadForm(env, b.copyFrom) : null;
    if (b.copyFrom && !src) return json({ error: 'Form to copy not found' }, 404);
    const id = b.id ? String(b.id).trim().toLowerCase() : await uniqueId(env, 'forms', `${client.id}-${slugify(b.piece || b.template || src?.template || 'form')}`);
    if (!SLUG_RE.test(id)) return json({ error: 'ID: lowercase letters, numbers and dashes (e.g. northstar-grillz)' }, 400);
    if ((await env.DB.prepare('SELECT 1 FROM forms WHERE id = ?').bind(id).first()) || FORMS[id]) return json({ error: 'A form with this ID already exists' }, 409);
    let form;
    if (src) {
      form = { ...structuredClone(src), id, clientId: client.id, name: clean(b.name, 80) || `${String(src.name || src.id).replace(/ \(copy\)$/i, '').slice(0, 73)} (copy)` };
      // Pravne stranice koje JewelryLead pravi idu po ID-u forme: kopija dobija svoje, ne izvorove.
      const own = (u) => (typeof u === 'string' && u.startsWith(`/legal/${src.id}/`) ? '' : u);
      if (form.contact) form.contact = { ...form.contact, privacyUrl: own(form.contact.privacyUrl), termsUrl: own(form.contact.termsUrl) };
      // Kopija u drugi projekat ne nosi tuđu radnju: ime i logo u zaglavlju, ime u tekstovima pristanka i rezultata,
      // linkove na njihove Privacy/Terms i proizvode iz njihovog shopa.
      if ((src.clientId || null) !== client.id) {
        const oldName = String(src.brand?.name || '').trim();
        const swap = (o) => (o && oldName.length > 1 ? JSON.parse(JSON.stringify(o).split(JSON.stringify(oldName).slice(1, -1)).join(JSON.stringify(client.name).slice(1, -1))) : o);
        form.brand = { ...form.brand, name: client.name, logo: cdata.logo || '' };
        form.contact = { ...swap(form.contact || {}), privacyUrl: '', termsUrl: '' };
        if (form.result) form.result = swap(form.result);
        if (Array.isArray(form.products)) form.products = [];
      }
    } else {
      if (!TEMPLATES[b.template]) return json({ error: 'Pick a template' }, 400);
      const piece = b.piece ? String(b.piece) : null;
      if (piece && (b.template !== 'custom-enquiry' || !PIECE_OPTIONS.some((o) => o.value === piece))) return json({ error: 'Pick a piece' }, 400);
      form = fromTemplate(b.template, { id, brand: client.name, name: clean(b.name, 80), clientId: client.id, logo: cdata.logo, piece });
    }
    try { validateFormDef(form, id); } catch (e) { return json({ error: e.message }, 400); }
    await env.DB.prepare('INSERT INTO forms (id, data, client_id, template, updated_at) VALUES (?,?,?,?,?)').bind(id, JSON.stringify(form), client.id, form.template || null, Date.now()).run();
    return json({ form });
  }

  if ((m = p.match(/^\/api\/admin\/forms\/([a-z0-9-]+)$/))) {
    const id = m[1];
    if (method === 'GET') {
      const form = await loadForm(env, id);
      const row = await env.DB.prepare('SELECT updated_at FROM forms WHERE id = ?').bind(id).first();
      return form ? json({ form, updated_at: row?.updated_at || 0 }) : json({ error: 'Form not found' }, 404);
    }
    if (method === 'PUT') {
      const raw = await request.text();
      if (raw.length > 300_000) return json({ error: 'Form is too large' }, 413);
      let form;
      let body;
      try { body = JSON.parse(raw); form = body.form; } catch { return json({ error: 'Invalid JSON' }, 400); }
      try { validateFormDef(form, id); } catch (e) { return json({ error: e.message }, 400); }
      const cur = await env.DB.prepare('SELECT updated_at, client_id FROM forms WHERE id = ?').bind(id).first();
      // Dva taba (ili dvije osobe) na istoj formi: čuvanje preko tuđe novije verzije traži potvrdu.
      if (cur && body.baseUpdatedAt != null && !body.force && cur.updated_at !== body.baseUpdatedAt) {
        return json({ error: 'This form was saved somewhere else (another tab or person) after you opened it.', conflict: true, updated_at: cur.updated_at }, 409);
      }
      // Promjena klijenta seli i sve dosadašnje upite te forme u portal drugog klijenta: samo uz izričitu potvrdu.
      if (cur && (cur.client_id || null) !== (form.clientId || null) && !body.moveLeads) {
        const has = await env.DB.prepare('SELECT 1 FROM leads WHERE form_id = ? LIMIT 1').bind(id).first();
        if (has) return json({ error: 'This form already has leads. Moving it to another client also moves those leads to that client\'s portal.', moveLeads: true }, 409);
      }
      if (form.clientId && !(await env.DB.prepare('SELECT 1 FROM clients WHERE id = ?').bind(form.clientId).first())) return json({ error: 'Client not found' }, 400);
      const data = JSON.stringify(form);
      const now = Date.now();
      // Istorija: verzija prije ovog čuvanja (prvo čuvanje ugrađene forme čuva verziju iz koda).
      const prev = await env.DB.prepare('SELECT data, updated_at FROM forms WHERE id = ?').bind(id).first();
      const old = prev ? prev.data : FORMS[id] ? JSON.stringify(FORMS[id]) : null;
      const batch = [];
      if (old && old !== data) {
        batch.push(env.DB.prepare('INSERT INTO form_versions (id, form_id, data, saved_at) VALUES (?,?,?,?)').bind(rid(12), id, old, prev?.updated_at || 0));
        batch.push(env.DB.prepare('DELETE FROM form_versions WHERE form_id = ? AND id NOT IN (SELECT id FROM form_versions WHERE form_id = ? ORDER BY saved_at DESC LIMIT ?)').bind(id, id, MAX_VERSIONS));
      }
      batch.push(env.DB.prepare('INSERT INTO forms (id, data, client_id, template, updated_at) VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, client_id = excluded.client_id, template = excluded.template, updated_at = excluded.updated_at')
        .bind(id, data, form.clientId || null, form.template || null, now));
      await env.DB.batch(batch);
      return json({ ok: true, updated_at: now });
    }
  }

  // Istorija verzija: lista (sa redom koraka, da se vidi šta se mijenjalo) i jedna verzija za vraćanje u builder.
  if ((m = p.match(/^\/api\/admin\/forms\/([a-z0-9-]+)\/versions$/)) && method === 'GET') {
    const rows = (await env.DB.prepare('SELECT id, data, saved_at FROM form_versions WHERE form_id = ? ORDER BY saved_at DESC').bind(m[1]).all()).results;
    return json({
      versions: rows.map((r) => {
        const d = JSON.parse(r.data);
        return { id: r.id, savedAt: r.saved_at, name: d.name, steps: (d.steps || []).map((s) => `${s.label || s.title || s.id}${s.enabled === false ? ' (off)' : ''}`) };
      }),
    });
  }
  if ((m = p.match(/^\/api\/admin\/forms\/([a-z0-9-]+)\/versions\/([a-z0-9]+)$/)) && method === 'GET') {
    const r = await env.DB.prepare('SELECT data FROM form_versions WHERE form_id = ? AND id = ?').bind(m[1], m[2]).first();
    return r ? json({ form: JSON.parse(r.data) }) : json({ error: 'Version not found' }, 404);
  }

  // Arhiva forme: sakrivena iz pregleda i ne prima nove upite. Vraća se istim putem.
  if ((m = p.match(/^\/api\/admin\/forms\/([a-z0-9-]+)\/archive$/)) && method === 'POST') {
    const b = await request.json().catch(() => ({}));
    const r = await env.DB.prepare('UPDATE forms SET archived_at = ? WHERE id = ?').bind(b.archived === false ? null : Date.now(), m[1]).run();
    if (!r.meta.changes) return json({ error: FORMS[m[1]] ? 'Save the built-in demo once before archiving it.' : 'Form not found' }, 404);
    return json({ ok: true });
  }

  // Slika stila, opcije ili logo forme. Browser je već smanji; ovdje samo tip i veličina.
  if ((m = p.match(/^\/api\/admin\/(forms|clients)\/([a-z0-9-]+)\/upload$/)) && method === 'POST') {
    const fd = await request.formData();
    const file = fd.get('file');
    // Bez SVG-a: servira se sa našeg domena, a SVG može nositi skriptu.
    if (!file || typeof file !== 'object' || !file.size) return json({ error: 'Image must be JPG, PNG or WebP' }, 400);
    if (file.size > 5 * 1024 * 1024) return json({ error: 'Image is too large (max 5 MB)' }, 400);
    const type = await sniffImage(file);
    if (!type) return json({ error: 'Image must be JPG, PNG or WebP' }, 400);
    const key = `${m[1]}/${m[2]}/${rid(10)}.${type.split('/')[1]}`;
    await env.MEDIA.put(key, file.stream(), { httpMetadata: { contentType: type }, customMetadata: { name: clean(fd.get('name') || file.name, 80) } });
    return json({ url: `/media/${key}` });
  }
  return json({ error: 'Not found' }, 404);
}

// Klijenti (zlatari): ime, sajt, logo (podrazumijevani za nove forme), napomene.
async function adminClients(request, env, p) {
  if (!(await isAdmin(request, env))) return json({ error: 'Not allowed.' }, 403);
  const method = request.method;
  const body = method === 'GET' ? {} : await request.json().catch(() => ({}));
  const data = () => {
    const d = { website: clean(body.website, 200), notes: String(body.notes ?? '').slice(0, 2000), logo: clean(body.logo, 200) };
    if (d.logo && !d.logo.startsWith('/media/clients/')) throw new Error('Logo must be uploaded here');
    return d;
  };
  const name = clean(body.name, 60);
  try {
    if (p === '/api/admin/clients' && method === 'POST') {
      if (name.length < 2) return json({ error: 'Client name is required' }, 400);
      const id = await uniqueId(env, 'clients', slugify(body.id || name) || 'client');
      await env.DB.prepare('INSERT INTO clients (id, name, data, created_at) VALUES (?,?,?,?)').bind(id, name, JSON.stringify(data()), Date.now()).run();
      return json({ client: { id, name, ...data() } });
    }
    // Arhiva klijenta: arhivira i njegove aktivne forme (isto vrijeme) i gasi portal link. Vraćanje vraća te forme.
    const a = p.match(/^\/api\/admin\/clients\/([a-z0-9-]+)\/archive$/);
    if (a && method === 'POST') {
      const c = await env.DB.prepare('SELECT id, archived_at FROM clients WHERE id = ?').bind(a[1]).first();
      if (!c) return json({ error: 'Client not found' }, 404);
      if (body.archived === false) {
        await env.DB.batch([
          env.DB.prepare('UPDATE clients SET archived_at = NULL WHERE id = ?').bind(c.id),
          env.DB.prepare('UPDATE forms SET archived_at = NULL WHERE client_id = ? AND archived_at = ?').bind(c.id, c.archived_at || -1),
        ]);
      } else if (!c.archived_at) {
        const now = Date.now();
        await env.DB.batch([
          env.DB.prepare('UPDATE clients SET archived_at = ? WHERE id = ?').bind(now, c.id),
          env.DB.prepare('UPDATE forms SET archived_at = ? WHERE client_id = ? AND archived_at IS NULL').bind(now, c.id),
          env.DB.prepare("UPDATE portal_sessions SET ended_at = ? WHERE client_id = ? AND kind = 'client' AND ended_at IS NULL").bind(now, c.id),
        ]);
      }
      return json({ ok: true });
    }
    const m = p.match(/^\/api\/admin\/clients\/([a-z0-9-]+)$/);
    if (m && method === 'PUT') {
      if (name.length < 2) return json({ error: 'Client name is required' }, 400);
      const r = await env.DB.prepare('UPDATE clients SET name = ?, data = ? WHERE id = ?').bind(name, JSON.stringify(data()), m[1]).run();
      if (!r.meta.changes) return json({ error: 'Client not found' }, 404);
      return json({ ok: true });
    }
  } catch (e) {
    return json({ error: e.message }, 400);
  }
  return json({ error: 'Not found' }, 404);
}

// ---------- View as client + portal klijenta ----------
const VIEW_AS_MS = 60 * 60 * 1000;

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Admin otvara portal klijenta: kratka sesija samo za tog klijenta, upisana u log.
async function startViewAs(request, env, clientId) {
  if (!(await isAdmin(request, env))) return json({ error: 'Not allowed.' }, 403);
  const client = await env.DB.prepare('SELECT id, name, archived_at FROM clients WHERE id = ?').bind(clientId).first();
  if (!client) return json({ error: 'Client not found' }, 404);
  if (client.archived_at) return json({ error: 'This client is archived. Restore it first.' }, 409);
  const token = rid(40);
  const now = Date.now();
  await env.DB.prepare('INSERT INTO portal_sessions (id, token_hash, client_id, kind, ip, started_at, expires_at) VALUES (?,?,?,?,?,?,?)')
    .bind(rid(12), await sha256(token), client.id, 'view-as', request.headers.get('cf-connecting-ip') || 'local', now, now + VIEW_AS_MS).run();
  return json({ token, expiresAt: now + VIEW_AS_MS, client });
}

async function viewAsLog(request, env) {
  if (!(await isAdmin(request, env))) return json({ error: 'Not allowed.' }, 403);
  const rows = (await env.DB.prepare("SELECT s.client_id, c.name, s.kind, s.started_at, s.expires_at, s.ended_at FROM portal_sessions s LEFT JOIN clients c ON c.id = s.client_id WHERE s.kind = 'view-as' ORDER BY s.started_at DESC LIMIT 50").all()).results;
  return json({ sessions: rows });
}

// Permanent owner access: hash for authentication, encrypted token for admin retrieval.
const CLIENT_COOKIE_S = 30 * 86400;
const LEGACY_LINK_MESSAGE = 'This existing link is still active. Open it once in the owner portal to make it available here, or explicitly replace it.';
async function clientLink(request, env, clientId) {
  if (!(await isAdmin(request, env))) return json({ error: 'Not allowed.' }, 403);
  const client = await env.DB.prepare('SELECT id, name, archived_at FROM clients WHERE id = ?').bind(clientId).first();
  if (!client) return json({ error: 'Client not found' }, 404);
  if (client.archived_at && request.method !== 'DELETE') return json({ error: 'This client is archived. Restore it first.' }, 409);
  if (request.method === 'DELETE') {
    await env.DB.prepare("UPDATE portal_sessions SET ended_at = ? WHERE client_id = ? AND kind = 'client' AND ended_at IS NULL").bind(Date.now(), client.id).run();
    return json({ ok: true });
  }
  if (request.method === 'GET') return json(await readClientLink(request, env, client.id));
  const body = await request.json().catch(() => ({}));
  const link = await makeClientLink(request, env, client.id, { replace: body?.replace === true });
  return link.url ? json(link) : json({ error: LEGACY_LINK_MESSAGE, legacy: true }, 409);
}

async function readClientLink(request, env, clientId) {
  const session = await env.DB.prepare("SELECT * FROM portal_sessions WHERE client_id = ? AND kind = 'client' AND ended_at IS NULL AND (expires_at = 0 OR expires_at > ?) ORDER BY started_at DESC LIMIT 1")
    .bind(clientId, Date.now()).first();
  if (!session) return { active: false, url: null };
  const info = { active: true, createdAt: session.started_at, expiresAt: session.expires_at || null };
  try {
    const token = await openPortalToken(env, session);
    if (!safeEqual(await sha256(token), session.token_hash)) throw new Error('Invalid retained link.');
    const origin = new URL(request.url).origin.replace('//builder.', '//');
    return { ...info, url: `${origin}/portal#k=${token}` };
  } catch {
    // Legacy hash-only links cannot be reversed. Keep them active until their owner visits.
    return { ...info, url: null, legacy: true };
  }
}

// Reuse the same owner link for onboarding and future visits; only an explicit replacement revokes it.
async function makeClientLink(request, env, clientId, { replace = false } = {}) {
  if (!replace) {
    const current = await readClientLink(request, env, clientId);
    if (current.active) return current;
  }
  const now = Date.now();
  const session = { id: rid(12), client_id: clientId };
  const token = rid(40), cipher = await sealPortalToken(env, session, token);
  await env.DB.batch([
    env.DB.prepare(`UPDATE portal_sessions SET ended_at = ? WHERE client_id = ? AND kind = 'client' AND ended_at IS NULL${replace ? '' : ' AND expires_at != 0 AND expires_at <= ?'}`)
      .bind(now, clientId, ...(replace ? [] : [now])),
    env.DB.prepare("INSERT INTO portal_sessions (id, token_hash, client_id, kind, ip, started_at, expires_at, token_cipher) SELECT ?,?,?,?,?,?,0,? WHERE NOT EXISTS (SELECT 1 FROM portal_sessions WHERE client_id = ? AND kind = 'client' AND ended_at IS NULL)")
      .bind(session.id, await sha256(token), clientId, 'client', request.headers.get('cf-connecting-ip') || 'local', now, cipher, clientId),
  ]);
  return readClientLink(request, env, clientId);
}

async function retainClientLink(env, session, token) {
  if (session.kind !== 'client') return;
  if (!session.token_cipher || session.expires_at !== 0) {
    const cipher = await sealPortalToken(env, session, token);
    await env.DB.prepare("UPDATE portal_sessions SET token_cipher = ?, expires_at = 0 WHERE id = ? AND ended_at IS NULL")
      .bind(cipher, session.id).run();
    session.expires_at = 0;
  }
}

const notify = (env, kind, title, ref) => env.DB.prepare('INSERT INTO notifications (id, kind, title, ref, created_at) VALUES (?,?,?,?,?)').bind(rid(12), kind, clean(title, 160), ref || null, Date.now());

// ---------- Onboarding klijenta ----------
// Admin šalje onboarding: nacrt za klijenta + njegov portal link (isti link kasnije vodi u običan portal).
async function startOnboarding(request, env, clientId) {
  if (!(await isAdmin(request, env))) return json({ error: 'Not allowed.' }, 403);
  const client = await env.DB.prepare('SELECT id, name, data, archived_at FROM clients WHERE id = ?').bind(clientId).first();
  if (!client) return json({ error: 'Client not found' }, 404);
  if (client.archived_at) return json({ error: 'This client is archived. Restore it first.' }, 409);
  const link = await makeClientLink(request, env, client.id);
  if (!link.url) return json({ error: LEGACY_LINK_MESSAGE, legacy: true }, 409);
  const body = await request.json().catch(() => ({}));
  // Po jedan onboarding za svaku formu: id = isti link ponovo, fresh = novi nacrt, bez toga zadnji neupotrijebljen.
  let ob = null;
  if (body?.id) {
    ob = await env.DB.prepare('SELECT id, status FROM onboardings WHERE id = ? AND client_id = ?').bind(String(body.id), client.id).first();
    if (!ob) return json({ error: 'Onboarding not found' }, 404);
  } else if (!body?.fresh) {
    ob = await env.DB.prepare("SELECT id, status FROM onboardings WHERE client_id = ? AND status != 'done' ORDER BY created_at DESC LIMIT 1").bind(client.id).first();
  }
  if (!ob) {
    const cd = JSON.parse(client.data || '{}');
    const now = Date.now();
    ob = { id: rid(12), status: 'draft' };
    await env.DB.prepare('INSERT INTO onboardings (id, client_id, data, status, created_at, updated_at) VALUES (?,?,?,?,?,?)')
      .bind(ob.id, client.id, JSON.stringify({ formName: clean(body?.name, 80), store: { name: client.name, website: cd.website || '', logo: cd.logo || '' } }), 'draft', now, now).run();
  }
  return json({ ...link, onboarding: ob });
}

// Link nosi id onboardinga; bez njega prvi neposlat, pa najnoviji.
function pickOnboarding(request, env, clientId) {
  const id = new URL(request.url).searchParams.get('onboarding');
  const want = /^[a-z0-9]{6,}$/.test(id || '') ? id : null;
  return env.DB.prepare("SELECT * FROM onboardings WHERE client_id = ? AND (? IS NULL OR id = ?) ORDER BY status = 'draft' DESC, created_at DESC LIMIT 1").bind(clientId, want, want).first();
}

async function adminOnboardings(request, env, p) {
  if (!(await isAdmin(request, env))) return json({ error: 'Not allowed.' }, 403);
  let m;
  if (p === '/api/admin/onboardings' && request.method === 'GET') {
    const rows = (await env.DB.prepare("SELECT o.id, o.client_id, c.name, json_extract(o.data, '$.formName') AS form_name, o.status, o.created_at, o.updated_at, o.submitted_at, o.form_id FROM onboardings o LEFT JOIN clients c ON c.id = o.client_id ORDER BY o.updated_at DESC LIMIT 200").all()).results;
    return json({ onboardings: rows });
  }
  if ((m = p.match(/^\/api\/admin\/onboardings\/([a-z0-9]+)$/)) && request.method === 'GET') {
    const r = await env.DB.prepare('SELECT o.*, c.name FROM onboardings o LEFT JOIN clients c ON c.id = o.client_id WHERE o.id = ?').bind(m[1]).first();
    return r ? json({ onboarding: { ...r, data: JSON.parse(r.data || '{}') } }) : json({ error: 'Not found' }, 404);
  }
  // Nacrt koji klijent još nije poslao može da se povuče; poslat ostaje kao zapis.
  if ((m = p.match(/^\/api\/admin\/onboardings\/([a-z0-9]+)$/)) && request.method === 'DELETE') {
    const r = await env.DB.prepare("DELETE FROM onboardings WHERE id = ? AND status = 'draft'").bind(m[1]).run();
    return r.meta.changes ? json({ ok: true }) : json({ error: 'Only an onboarding that was not sent can be removed.' }, 409);
  }
  // Forma iz poslatog onboardinga: slike se kopiraju u folder forme (i logo kod klijenta), pa admin pregleda formu u builderu.
  if ((m = p.match(/^\/api\/admin\/onboardings\/([a-z0-9]+)\/build$/)) && request.method === 'POST') {
    const ob = await env.DB.prepare('SELECT * FROM onboardings WHERE id = ?').bind(m[1]).first();
    if (!ob) return json({ error: 'Not found' }, 404);
    if (ob.status === 'done') return json({ error: 'A form was already created from this onboarding.' }, 409);
    if (ob.status === 'draft') return json({ error: 'The client has not sent this onboarding yet.' }, 409);
    const client = await env.DB.prepare('SELECT * FROM clients WHERE id = ?').bind(ob.client_id).first();
    if (!client) return json({ error: 'Client not found' }, 404);
    // Zauzmi onboarding (dvostruki klik ne pravi dvije forme). Pravljenje koje je palo usred posla se može ponoviti poslije STALE_BUILD_MS.
    const claim = await env.DB.prepare("UPDATE onboardings SET status = 'building', updated_at = ? WHERE id = ? AND (status = 'submitted' OR (status = 'building' AND updated_at < ?))").bind(Date.now(), ob.id, Date.now() - STALE_BUILD_MS).run();
    if (!claim.meta.changes) return json({ error: 'This form is still being created. Please wait a moment and refresh.' }, 409);
    try {
      const d = JSON.parse(ob.data || '{}');
      const id = await uniqueId(env, 'forms', `${client.id}-custom`);
      const prefix = `/media/onboarding/${client.id}/`;
      const copy = async (url, dir) => {
        if (!url || !url.startsWith(prefix) || url.includes('..')) return '';
        const obj = await env.MEDIA.get(url.slice(7));
        if (!obj) return '';
        const key = `${dir}/${rid(10)}.${url.split('.').pop()}`;
        await env.MEDIA.put(key, obj.body, { httpMetadata: { contentType: obj.httpMetadata?.contentType || 'image/webp' } });
        return `/media/${key}`;
      };
      const map = new Map();
      const images = [...(d.pieces || []).flatMap((piece) => [piece?.image, ...(piece.styles || []).map((s) => s?.image), ...Object.values(piece.customSpecs || {}).flat().map((x) => x?.image)]), ...(d.products || []).map((x) => x?.image), ...(d.customMetals || []).map((x) => x?.image), ...(d.customStones || []).map((x) => x?.image)];
      for (const u of images) if (u?.startsWith(prefix) && !map.has(u)) map.set(u, await copy(u, `forms/${id}`));
      const logo = d.store?.logo?.startsWith(prefix) ? await copy(d.store.logo, `clients/${client.id}`) : d.store?.logo?.startsWith('/media/clients/') ? d.store.logo : '';
      const form = formFromOnboarding(d, { id, clientId: client.id, brand: clean(d.store?.name, 60) || client.name, logo, img: (u) => (u.startsWith('/library/') ? u : map.get(u) || '') });
      validateFormDef(form, id);
      const cd = JSON.parse(client.data || '{}');
      const extra = [d.questions && `Questions they want to ask customers: ${clean(d.questions, 1500)}`, d.notes && `Notes from onboarding: ${clean(d.notes, 1500)}`].filter(Boolean).join('\n');
      const now = Date.now();
      await env.DB.batch([
        env.DB.prepare('INSERT INTO forms (id, data, client_id, template, updated_at) VALUES (?,?,?,?,?)').bind(id, JSON.stringify(form), client.id, 'custom-enquiry', now),
        env.DB.prepare('UPDATE onboardings SET status = ?, form_id = ?, updated_at = ? WHERE id = ?').bind('done', id, now, ob.id),
        env.DB.prepare('UPDATE clients SET data = ? WHERE id = ?').bind(JSON.stringify({
          ...cd, website: cd.website || clean(d.store?.website, 200), logo: cd.logo || logo,
          notes: [cd.notes, extra].filter(Boolean).join('\n\n').slice(0, 4000),
        }), client.id),
      ]);
      return json({ form });
    } catch (e) {
      console.error('onboarding build failed', ob.id, e);
      await env.DB.prepare("UPDATE onboardings SET status = 'submitted' WHERE id = ? AND status = 'building'").bind(ob.id).run();
      return json({ error: `Could not create the form: ${e.message}` }, 400);
    }
  }
  return json({ error: 'Not found' }, 404);
}

async function adminNotifications(request, env, p) {
  if (!(await isAdmin(request, env))) return json({ error: 'Not allowed.' }, 403);
  if (p === '/api/admin/notifications/seen' && request.method === 'POST') {
    await env.DB.prepare('UPDATE notifications SET seen_at = ? WHERE seen_at IS NULL').bind(Date.now()).run();
    return json({ ok: true });
  }
  const items = (await env.DB.prepare('SELECT id, kind, title, ref, created_at, seen_at FROM notifications ORDER BY created_at DESC LIMIT 30').all()).results;
  const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM notifications WHERE seen_at IS NULL').first();
  return json({ items, unseen: n });
}

// Pregled svih formi za builder: upiti, renderi, zadnji upit i trošak po formi, plus aktivni linkovi klijenata.
async function adminOverview(request, env) {
  if (!(await isAdmin(request, env))) return json({ error: 'Not allowed.' }, 403);
  const start = monthStart();
  const [leads, renders, links, tests, month] = await env.DB.batch([
    env.DB.prepare('SELECT form_id, COUNT(*) AS leads, MAX(created_at) AS last_lead FROM leads WHERE draft_at IS NULL GROUP BY form_id'),
    env.DB.prepare("SELECT l.form_id, SUM(CASE WHEN r.status = 'ok' THEN 1 ELSE 0 END) AS renders, SUM(r.cost_usd) AS cost FROM renders r JOIN leads l ON l.id = r.lead_id GROUP BY l.form_id"),
    env.DB.prepare("SELECT client_id, MAX(started_at) AS created_at FROM portal_sessions WHERE kind = 'client' AND ended_at IS NULL AND (expires_at = 0 OR expires_at > ?) GROUP BY client_id").bind(Date.now()),
    env.DB.prepare("SELECT form_id, COUNT(*) AS tests, SUM(cost_usd) AS cost FROM test_renders WHERE status = 'ok' GROUP BY form_id"),
    env.DB.prepare('SELECT f.client_id, SUM(r.cost_usd) AS cost FROM renders r JOIN leads l ON l.id = r.lead_id JOIN forms f ON f.id = l.form_id WHERE r.created_at >= ? AND f.client_id IS NOT NULL GROUP BY f.client_id').bind(start),
  ]);
  const stats = {};
  const row = (id) => (stats[id] ||= { leads: 0, renders: 0, cost: 0, lastLead: null, tests: 0, testCost: 0 });
  for (const r of leads.results) Object.assign(row(r.form_id), { leads: r.leads, lastLead: r.last_lead });
  for (const r of renders.results) Object.assign(row(r.form_id), { renders: r.renders || 0, cost: r.cost || 0 });
  // Probni renderi iz buildera su pravi trošak: ulaze u ukupno, a posebno se vidi koliko je na njih otišlo.
  for (const r of tests.results) { const x = row(r.form_id); x.tests = r.tests; x.testCost = r.cost || 0; x.cost += r.cost || 0; }
  return json({
    stats, links: Object.fromEntries(links.results.map((r) => [r.client_id, { createdAt: r.created_at }])),
    month: { start, limit: monthlyBudget(env), clients: Object.fromEntries(month.results.map((r) => [r.client_id, r.cost || 0])) },
  });
}

// Token iz zaglavlja (skripte) ili HttpOnly kolačića (browser: admin pregled ima prednost nad klijentovim linkom).
async function portalSession(request, env) {
  const c = cookies(request);
  const token = request.headers.get('x-portal-token') || c.aik_viewas || c.aik_portal;
  if (!token || token.length < 20) return null;
  const s = await env.DB.prepare('SELECT * FROM portal_sessions WHERE token_hash = ?').bind(await sha256(token)).first();
  if (!activePortalSession(s)) return null;
  await retainClientLink(env, s, token);
  return s;
}

// Odgovori kao "pitanje: odgovor" po definiciji forme (natpisi, ne ID-jevi).
function leadDetails(form, a) {
  const out = [];
  for (const st of form?.steps || []) {
    for (const f of st.fields) {
      if (f.type === 'upload' || f.id === 'vision') continue;
      const v = a[f.id];
      if (v == null || v === '') continue;
      const o = (optionsOf(f, a, form) || []).find((x) => x.value === v);
      const more = a[`${f.id}__more`];
      out.push({ label: f.label || st.label || f.id, value: `${o ? o.label : f.type === 'teeth' ? teethSummary(v) : v}${more ? ` · "${more}"` : ''}` });
    }
  }
  return out;
}

// Link klijenta (#k=...) ili admin pregled se jednom razmijene za HttpOnly kolačić; token više ne ide u adrese slika.
async function portalLogin(request, env, secure) {
  const b = await request.json().catch(() => ({}));
  const token = String(b?.token || '');
  if (token.length < 20) return json({ error: 'Invalid link.' }, 400);
  const s = await env.DB.prepare('SELECT * FROM portal_sessions WHERE token_hash = ?').bind(await sha256(token)).first();
  if (!activePortalSession(s)) return json({ error: 'This link no longer works.' }, 401);
  await retainClientLink(env, s, token);
  const name = s.kind === 'view-as' ? 'aik_viewas' : 'aik_portal';
  const maxAge = s.kind === 'client' ? CLIENT_COOKIE_S : Math.max(60, Math.floor((s.expires_at - Date.now()) / 1000));
  const h = new Headers({ 'content-type': 'application/json', 'cache-control': 'no-store' });
  h.append('set-cookie', setCookie(name, token, { maxAge, secure }));
  if (name === 'aik_portal') h.append('set-cookie', clearCookie('aik_viewas', secure));
  return new Response(JSON.stringify({ ok: true, kind: s.kind }), { headers: h });
}
async function portalLogout(request, env, secure) {
  const h = new Headers({ 'content-type': 'application/json' });
  h.append('set-cookie', clearCookie('aik_portal', secure));
  h.append('set-cookie', clearCookie('aik_viewas', secure));
  return new Response(JSON.stringify({ ok: true }), { headers: h });
}

async function portalApi(request, env, p, secure, ctx) {
  const sess = await portalSession(request, env);
  if (!sess) return json({ error: 'Session expired. Open the portal again.' }, 401);
  // Brzina (22.11.2026): klijent i forme u isto vrijeme; svaki upit u D1 je jedan put do baze.
  const [client, formRes] = await Promise.all([
    env.DB.prepare('SELECT id, name, data FROM clients WHERE id = ?').bind(sess.client_id).first(),
    env.DB.prepare('SELECT id, data, template, updated_at, archived_at FROM forms WHERE client_id = ? ORDER BY updated_at DESC').bind(sess.client_id).all(),
  ]);
  if (!client) return json({ error: 'Client not found' }, 404);

  // Admin zatvara svoj pregled. Klijentov link se ovdje ne gasi (odjava samo briše token u browseru).
  if (p === '/api/portal/exit' && request.method === 'POST') {
    if (sess.kind === 'view-as') await env.DB.prepare('UPDATE portal_sessions SET ended_at = ? WHERE id = ?').bind(Date.now(), sess.id).run();
    return new Response(JSON.stringify({ ok: true }), { headers: { 'content-type': 'application/json', 'set-cookie': clearCookie('aik_viewas', secure) } });
  }
  // Onboarding: zlatar popunjava svoj vodič; čuva se dok kuca, Send ga šalje adminu.
  if (p.startsWith('/api/portal/onboarding')) return portalOnboarding(request, env, p, client, sess);
  const formRows = formRes.results;
  const forms = Object.fromEntries(formRows.map((r) => [r.id, JSON.parse(r.data)]));

  // Calculator (29.11.2026): zlatar sa kupcem u radnji prođe formu i, po želji, napravi pravi upit (AI slika, stranica kupca, poruke).
  if (p === '/api/portal/calculator/lead' && request.method === 'POST') {
    if (sess.kind === 'view-as') return json({ error: 'Admin view is read-only.' }, 403);
    return createLead(request, env, ctx, { clientId: client.id });
  }
  // Skica: prvo slika i video, kontakt kupca tek pri objavi (30.11.2026). Render košta, pa admin pregled to ne može.
  if (p === '/api/portal/calculator/draft' && request.method === 'POST') {
    if (sess.kind === 'view-as') return json({ error: 'Admin view is read-only.' }, 403);
    return createLead(request, env, ctx, { clientId: client.id, draft: true });
  }
  if (p === '/api/portal/calculator/publish' && request.method === 'POST') {
    if (sess.kind === 'view-as') return json({ error: 'Admin view is read-only.' }, 403);
    return publishDraft(request, env, ctx, client.id);
  }

  if (p === '/api/portal/me' && request.method === 'GET') {
    const d = JSON.parse(client.data || '{}');
    const [stats, perRows, gen, ob, speed, market, spent] = await Promise.all([env.DB.prepare(`SELECT COUNT(DISTINCT l.id) AS leads, COUNT(r.id) AS renders, COUNT(DISTINCT CASE WHEN l.created_at > ? THEN l.id END) AS recent
      FROM leads l JOIN forms f ON f.id = l.form_id LEFT JOIN renders r ON r.lead_id = l.id AND r.status = 'ok' WHERE f.client_id = ? AND l.archived_at IS NULL`).bind(Date.now() - 30 * 86400_000, client.id).first(),
    // Po formi: upiti, renderi i zadnji upit. Trošak po formi klijent ne vidi; vidi samo mjesečnu potrošnju naspram budžeta.
    env.DB.prepare(`SELECT l.form_id, COUNT(DISTINCT l.id) AS leads, COUNT(r.id) AS renders, MAX(l.created_at) AS last_lead
      FROM leads l JOIN forms f ON f.id = l.form_id LEFT JOIN renders r ON r.lead_id = l.id AND r.status = 'ok' WHERE f.client_id = ? AND l.archived_at IS NULL GROUP BY l.form_id`).bind(client.id).all(),
    // Prosječno vrijeme generisanja (slika i video) i broj videa, za statistiku na vrhu portala.
    env.DB.prepare(`SELECT
        (SELECT AVG(r.ms) FROM renders r JOIN leads l ON l.id = r.lead_id JOIN forms f ON f.id = l.form_id WHERE f.client_id = ?1 AND r.status = 'ok' AND r.kind IS NULL AND r.ms > 0) AS render_ms,
        (SELECT AVG(fl.ms) FROM films fl JOIN leads l ON l.id = fl.lead_id JOIN forms f ON f.id = l.form_id WHERE f.client_id = ?1 AND fl.status = 'ok' AND fl.ms > 0 AND fl.model = ?2) AS film_ms,
        (SELECT COUNT(*) FROM films fl JOIN leads l ON l.id = fl.lead_id JOIN forms f ON f.id = l.form_id WHERE f.client_id = ?1 AND fl.status = 'ok') AS films`).bind(client.id, VIDEO_MODELS[primaryFilm(env)].api).first(),
    pickOnboarding(request, env, client.id),
    replySpeed(env, client.id),
    getMarket(env).catch(() => null),
    clientMonthCost(env, client.id),
    ]);
    const per = Object.fromEntries(perRows.results.map((r) => [r.form_id, r]));
    return json({
      session: { kind: sess.kind, expiresAt: sess.expires_at || null },
      tz: bookingSettings(d.booking).tz || 'America/Denver',
      mail: mailOn(env),
      pageAssistant: pageAssistantOn(env),
      speed,
      client: { id: client.id, name: client.name, logo: d.logo || null, website: d.website || '' },
      onboarding: ob ? { id: ob.id, status: ob.status, rev: ob.rev, data: JSON.parse(ob.data || '{}'), updatedAt: ob.updated_at, submittedAt: ob.submitted_at } : null,
      ...(ob && ob.status === 'draft' ? { onboardingDefaults: ONBOARDING_DEFAULTS, onboardingSuggestions: await onboardingSuggestions(env, client.id) } : {}),
      forms: formRows.filter((r) => !r.archived_at).map((r) => ({
        id: r.id, name: forms[r.id].name, template: r.template, label: TEMPLATES[r.template]?.label || 'Custom', updated_at: r.updated_at,
        leads: per[r.id]?.leads || 0, renders: per[r.id]?.renders || 0, lastLead: per[r.id]?.last_lead || null,
      })),
      stats: { leads: stats?.leads || 0, renders: stats?.renders || 0, recent: stats?.recent || 0, films: gen?.films || 0, renderMs: Math.round(gen?.render_ms || 0), filmMs: Math.round(gen?.film_ms || 0) },
      pricing: d.pricing || null,
      ghl: { ...ghlPublic(d.ghl), auto: autoOf(d) },
      market,
      // Izbori formi koje kalkulator cijene treba (natpisi), po formi.
      formSpecs: Object.fromEntries(formRows.filter((r) => !r.archived_at).map((r) => [r.id, pricingSpec(forms[r.id])])),
      usage: { spent: Math.round(spent * 100) / 100, limit: monthlyBudget(env), resetsAt: monthStart(Date.now(), 1) },
    });
  }
  // AI chatbot (26.11.2026): tab AI chatbot u portalu. Pravila, znanje i primjeri se čitaju iz postavki pri SVAKOJ poruci kupca,
  // pa sačuvano važi odmah; istorija razgovora kupaca; "Teach the bot" dodaje odgovor među primjere.
  const botPayload = (d) => ({ available: true, defaults: { rules: DEFAULT_ASSIST.rules, banned: DEFAULT_ASSIST.banned, examples: DEFAULT_ASSIST.examples }, settings: assistantSettings(d), fields: ASSIST_FIELDS, ruleFields: RULE_FIELDS.map(([key, label, hint, sample, max]) => ({ key, label, hint, sample, max })), size: assistantSize(assistantSettings(d)), limit: MAX_TOTAL });
  const botSave = async (d, next) => {
    const cleaned = cleanAssistant(next, d.assistant || {});
    const size = assistantSize(cleaned);
    if (size > MAX_TOTAL) return json({ error: `Too much text: ${size.toLocaleString('en-US')} of ${MAX_TOTAL.toLocaleString('en-US')} characters. Shorten some boxes or remove an example.` }, 400);
    d.assistant = cleaned;
    await env.DB.prepare('UPDATE clients SET data = ? WHERE id = ?').bind(JSON.stringify(d), client.id).run();
    return null;
  };
  if (p === '/api/portal/assistant/settings' && request.method === 'GET') return pageAssistantOn(env) ? json(botPayload(JSON.parse(client.data || '{}'))) : json({ available: false });
  if (p === '/api/portal/assistant/settings' && request.method === 'PUT') {
    if (!pageAssistantOn(env)) return json({ error: 'Not available yet.' }, 403);
    if (sess.kind === 'view-as') return json({ error: 'Admin view is read-only.' }, 403);
    const b = await request.json().catch(() => ({}));
    const d = JSON.parse(client.data || '{}');
    // Prekidač djeluje odmah i ne dira pravila (ne pretvara preporučena pravila u "sačuvana").
    if (b.settings?.onlyPage === true) {
      const prev = d.assistant || {};
      const on = b.settings.page === true;
      d.assistant = { ...prev, page: on, ...(on && prev.page !== true ? { onSince: Date.now() } : {}) };
      await env.DB.prepare('UPDATE clients SET data = ? WHERE id = ?').bind(JSON.stringify(d), client.id).run();
      return json(botPayload(d));
    }
    const bad = await botSave(d, b.settings || {});
    return bad || json(botPayload(d));
  }
  if (p === '/api/portal/chatbot/teach' && request.method === 'POST') {
    if (!pageAssistantOn(env)) return json({ error: 'Not available yet.' }, 403);
    if (sess.kind === 'view-as') return json({ error: 'Admin view is read-only.' }, 403);
    const b = await request.json().catch(() => ({}));
    const q = clean(b.q, 300);
    const a = String(b.a ?? '').replace(/\r/g, '').trim().slice(0, 800);
    if (!q || !a) return json({ error: 'Write the answer first.' }, 400);
    const d = JSON.parse(client.data || '{}');
    const cur = assistantSettings(d);
    const same = cur.examples.findIndex((x) => x.q.toLowerCase() === q.toLowerCase());
    if (same < 0 && cur.examples.length >= 30) return json({ error: 'The limit is 30 examples. Remove one in the Examples tab first.' }, 400);
    const examples = same < 0 ? [...cur.examples, { q, a }] : cur.examples.map((x, k) => (k === same ? { q, a } : x));
    const bad = await botSave(d, { ...cur, examples });
    if (bad) return bad;
    if (/^[a-z0-9]+$/.test(String(b.leadId || ''))) {
      await env.DB.prepare(`UPDATE chats SET handoff = 0 WHERE id = ? AND client_id = ?`).bind(`p_${b.leadId}`, client.id).run();
    }
    return json(botPayload(d));
  }
  // Probni chat u tabu: odgovara po pravilima KAKO SU TRENUTNO NAPISANA (i prije snimanja), na uzorku kupca ili na pravom leadu.
  // Ništa se ne šalje kupcu, ne bilježi na lead i ne obavještava; razgovor je samo u tabu (chats t_<sesija>).
  if (p === '/api/portal/chatbot/test' && request.method === 'GET') {
    if (!pageAssistantOn(env)) return json({ messages: [] });
    const chat = await loadChat(env, `t_${sess.id}`);
    return json({ messages: chat.messages.map((m) => ({ role: m.r === 'u' ? 'user' : 'assistant', text: m.t, tags: m.tags || [], why: m.why || '' })) });
  }
  if (p === '/api/portal/chatbot/test/reset' && request.method === 'POST') {
    await env.DB.prepare('DELETE FROM chats WHERE id = ?').bind(`t_${sess.id}`).run();
    return json({ ok: true });
  }
  if (p === '/api/portal/chatbot/test' && request.method === 'POST') {
    if (!pageAssistantOn(env)) return json({ error: 'Not available yet.' }, 403);
    const b = await request.json().catch(() => ({}));
    const text = clean(b.message, MAX_MESSAGE);
    if (!text) return json({ error: 'Write a question first.' }, 400);
    const id = `t_${sess.id}`;
    const chat = await loadChat(env, id);
    const limit = overLimit(chat.messages, { per10: 30, perDay: 300 });
    if (limit) return json({ error: limit }, 429);
    let f;
    if (/^[a-z0-9]+$/.test(String(b.leadId || ''))) {
      const row = await env.DB.prepare(`SELECT l.*, f.data AS form_data, c.id AS client_id, c.name AS client_name, c.data AS client_data FROM leads l JOIN forms f ON f.id = l.form_id
          LEFT JOIN clients c ON c.id = f.client_id WHERE l.id = ? AND f.client_id = ?`).bind(b.leadId, client.id).first();
      if (!row?.page_key) return json({ error: 'That customer has no page yet.' }, 404);
      f = pageFacts(await pageData(env, row, row.page_key, new URL(request.url)));
    } else f = sampleFacts(client.name);
    const settings = b.settings ? assistantSettings({ assistant: cleanAssistant(b.settings, {}) }) : assistantSettings(JSON.parse(client.data || '{}'));
    const messages = [...chat.messages, { r: 'u', t: text, at: Date.now() }];
    const { out, why, handoff } = await pageAnswer(env, f, settings, messages);
    messages.push({ r: 'a', t: out.text, at: Date.now(), ...(out.tags.length ? { tags: out.tags } : {}), ...(why ? { why } : {}) });
    await saveChat(env, { id, scope: 'test', clientId: client.id, leadId: null, messages });
    return json({ reply: out.text, tags: out.tags, handoff, why });
  }
  if (p === '/api/portal/chatbot/chats' && request.method === 'GET') {
    if (!pageAssistantOn(env)) return json({ items: [], more: false, next: null, counts: { all: 0, needs: 0 } });
    const u = new URL(request.url);
    const needs = u.searchParams.get('filter') === 'needs';
    const before = Number(u.searchParams.get('before')) || Date.now() + 1;
    const [rows, counts] = await Promise.all([
      env.DB.prepare(`SELECT c.lead_id, c.turns, c.handoff, c.updated_at, c.messages, l.name, l.lead_no, json_extract(l.answers, '$.type') AS type
          FROM chats c JOIN leads l ON l.id = c.lead_id JOIN forms f ON f.id = l.form_id
          WHERE f.client_id = ? AND c.scope = 'page' AND c.turns > 0 AND c.updated_at < ? ${needs ? 'AND c.handoff = 1' : ''} ORDER BY c.updated_at DESC LIMIT 31`).bind(client.id, before).all(),
      env.DB.prepare(`SELECT COUNT(*) AS n, COALESCE(SUM(c.handoff), 0) AS h FROM chats c JOIN leads l ON l.id = c.lead_id JOIN forms f ON f.id = l.form_id
          WHERE f.client_id = ? AND c.scope = 'page' AND c.turns > 0`).bind(client.id).first(),
    ]);
    const more = rows.results.length > 30;
    const items = rows.results.slice(0, 30).map((r) => {
      const msgs = parseJson(r.messages, []);
      const lastQ = Array.isArray(msgs) ? [...msgs].reverse().find((m) => m.r === 'u') : null;
      return { leadId: r.lead_id, ref: leadRef(r.lead_no), name: r.name, piece: r.type || '', turns: r.turns, handoff: !!r.handoff, at: r.updated_at, last: lastQ ? String(lastQ.t).slice(0, 140) : '' };
    });
    return json({ items, more, next: more ? items[items.length - 1].at : null, counts: { all: counts?.n || 0, needs: counts?.h || 0 } });
  }
  let cm;
  if ((cm = p.match(/^\/api\/portal\/leads\/([a-z0-9]+)\/chat$/)) && request.method === 'GET') {
    const lead = await env.DB.prepare('SELECT l.id FROM leads l JOIN forms f ON f.id = l.form_id WHERE l.id = ? AND f.client_id = ?').bind(cm[1], client.id).first();
    if (!lead) return json({ error: 'Not found' }, 404);
    const chat = await loadChat(env, `p_${lead.id}`);
    return json({ messages: publicMessages(chat.messages), handoff: !!chat.row?.handoff });
  }
  if ((cm = p.match(/^\/api\/portal\/leads\/([a-z0-9]+)\/chat\/handled$/)) && request.method === 'POST') {
    if (sess.kind === 'view-as') return json({ error: 'Admin view is read-only.' }, 403);
    const lead = await env.DB.prepare('SELECT l.id FROM leads l JOIN forms f ON f.id = l.form_id WHERE l.id = ? AND f.client_id = ?').bind(cm[1], client.id).first();
    if (!lead) return json({ error: 'Not found' }, 404);
    await env.DB.prepare('UPDATE chats SET handoff = 0 WHERE id = ?').bind(`p_${lead.id}`).run();
    return json({ ok: true });
  }
  if (p === '/api/portal/assistant' && (request.method === 'GET' || request.method === 'POST')) return portalAssistant(request, env, client, sess, formRows, forms);
  // Metal movement (26.11.2026): grafik cijena metala i podešavanje upozorenja (cron ih piše u Notifications).
  const metalPayload = async (d) => {
    const spot = await getMarket(env).catch(() => ({}));
    const fresh = { ...client, data: JSON.stringify(d) };
    const q = d.quo || {};
    return {
      settings: metalSettings(d), thresholds: THRESHOLDS, spot: Object.fromEntries(METALS.map((m) => [m.key, spot[`${m.key}Oz`] || null])), alerts: await recentAlerts(env, client.id),
      // Upozorenja timu (4.12.2026): brojevi, kanal (Quo broj radnje) i GHL (LeadConnector aplikacija), plus zadnja slanja.
      notify: metalNotify(d),
      quo: { ready: !!(q.key && (q.fromId || q.from)), from: q.from || '' },
      ghl: { connected: !!(d.ghl?.enabled && d.ghl?.token && d.ghl?.locationId), tag: METAL_TAG, field: `contact.${METAL_FIELD[0]}`, contact: !!d.metals?.ghlContact },
      sends: await metalSends(env, fresh.id),
    };
  };
  // Proba: ista poruka na sve upisane brojeve, odmah (da radnja vidi da stiže prije pravog pomaka cijene).
  if (p === '/api/portal/metals/test' && request.method === 'POST') {
    if (sess.kind === 'view-as') return json({ error: 'Admin view is read-only.' }, 403);
    const d = JSON.parse(client.data || '{}');
    if (!metalNotify(d).sms.length && !metalNotify(d).ghl) return json({ error: 'Add a phone number first and save.' }, 400);
    const out = await notifyMetalTeam(env, client, d, null, Date.now());
    return json({ ...out, ...(await metalPayload(JSON.parse((await env.DB.prepare('SELECT data FROM clients WHERE id = ?').bind(client.id).first())?.data || '{}'))) });
  }
  if (p === '/api/portal/metals' && request.method === 'GET') {
    const u = new URL(request.url);
    const range = u.searchParams.get('range') || '1m';
    const params = rangeParams(range, u.searchParams.get('from'), u.searchParams.get('to'));
    if (params.error) return json({ error: params.error }, 400);
    const spot = await getMarket(env).catch(() => ({}));
    const entries = await Promise.all(METALS.map(async (m) => [m.key, await metalSeries(env, m, params, spot[`${m.key}Oz`])]));
    return json({ range, from: u.searchParams.get('from') || null, to: u.searchParams.get('to') || null, at: spot.at || Date.now(), spot: Object.fromEntries(METALS.map((m) => [m.key, spot[`${m.key}Oz`] || null])), metals: Object.fromEntries(entries) });
  }
  if (p === '/api/portal/metals/settings' && request.method === 'GET') return json(await metalPayload(JSON.parse(client.data || '{}')));
  if (p === '/api/portal/metals/settings' && request.method === 'PUT') {
    if (sess.kind === 'view-as') return json({ error: 'Admin view is read-only.' }, 403);
    const b = await request.json().catch(() => ({}));
    const alerts = cleanMetalSettings(b.alerts || {});
    if (alerts.error) return json({ error: alerts.error }, 400);
    const notify = b.notify ? cleanMetalNotify(b.notify) : null;
    if (notify?.error) return json({ error: notify.error }, 400);
    const d = JSON.parse(client.data || '{}');
    const prev = metalSettings(d);
    // Osnovica kreće od današnje cijene kad se uključi upozorenje, promijeni prag ili doda metal: razlika se računa od tog trenutka.
    const base = { ...prev.base };
    const reset = !prev.alerts.on || prev.alerts.threshold !== alerts.threshold;
    const spot = await fetchSpot(env);
    for (const m of METALS) {
      if (!alerts.metals[m.key]) delete base[m.key];
      else if (spot[m.key] > 0 && (reset || !prev.alerts.metals[m.key] || !(base[m.key] > 0))) base[m.key] = spot[m.key];
    }
    d.metals = { ...(d.metals || {}), alerts, base, ...(notify ? { notify } : {}) };
    await env.DB.prepare('UPDATE clients SET data = ? WHERE id = ?').bind(JSON.stringify(d), client.id).run();
    return json(await metalPayload(d));
  }
  // Bookings (19.11.2026): kupci koji su na svojoj stranici kliknuli Reserve with a deposit ili Book an appointment.
  if (p === '/api/portal/bookings' && request.method === 'GET') return json(await portalBookings(env, client));
  // Zlatar je otvorio tab: zahtjevi do sada su viđeni (obavještenje nestaje). Admin pregled ne mijenja ništa.
  if (p === '/api/portal/bookings/seen' && request.method === 'POST') {
    if (sess.kind === 'view-as') return json({ ok: true, readOnly: true });
    const at = Date.now();
    await env.DB.prepare(`UPDATE clients SET data = json_set(COALESCE(data, '{}'), '$.bookingsSeenAt', ?) WHERE id = ?`).bind(at, client.id).run();
    return json({ ok: true, seenAt: at });
  }
  // Kalendar na stranicama kupaca (25.11.2026): radno vrijeme, vrste termina; status termina iz taba Bookings.
  if (p === '/api/portal/booking' && (request.method === 'GET' || request.method === 'PUT')) return portalBooking(request, env, client);
  {
    const am = p.match(/^\/api\/portal\/appointments\/([a-z0-9]{16})$/);
    if (am && request.method === 'PATCH') {
      if (sess.kind === 'view-as') return json({ error: 'Admin view is read-only.' }, 403);
      return portalApptStatus(request, env, ctx, client, am[1]);
    }
    // Ponovni upis termina u GoHighLevel (npr. poslije dodate dozvole na tokenu). Smije i admin u pregledu klijenta.
    const rm = p.match(/^\/api\/portal\/appointments\/([a-z0-9]{16})\/ghl$/);
    if (rm && request.method === 'POST') {
      const a = await env.DB.prepare('SELECT id, ghl FROM appointments WHERE id = ? AND client_id = ?').bind(rm[1], client.id).first();
      if (!a) return json({ error: 'Not found' }, 404);
      const g = parseJson(a.ghl);
      delete g.error; g.tries = 0;
      await env.DB.prepare('UPDATE appointments SET ghl = ? WHERE id = ?').bind(JSON.stringify(g), a.id).run();
      await ghlSyncAppointment(env, a.id, { origin: new URL(request.url).origin });
      const after = parseJson((await env.DB.prepare('SELECT ghl FROM appointments WHERE id = ?').bind(a.id).first())?.ghl);
      return json({ ok: !after.error, inCalendar: !!after.eventId, noted: !!after.noted, error: after.error || null });
    }
  }
  // Novi lead bez osvježavanja (1.12.2026, Ognjen): portal svakih par sekundi pita samo za vrijeme najnovijeg leada
  // (jedan mali upit), a punu listu povlači tek kad stigne nešto novo.
  if (p === '/api/portal/leads/latest' && request.method === 'GET') {
    const r = await env.DB.prepare('SELECT MAX(l.created_at) AS at FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND l.archived_at IS NULL').bind(client.id).first();
    return json({ at: Number(r?.at) || 0 });
  }
  // Upiti po stranicama (50), bez dugih IN lista (D1 prima najviše 100 parametara po upitu).
  if (p === '/api/portal/leads' && request.method === 'GET') {
    const u = new URL(request.url);
    const before = Number(u.searchParams.get('before')) || Date.now() + 1;
    const status = u.searchParams.get('status');
    const q = clean(u.searchParams.get('q'), 80).toLowerCase();
    // Arhivirani leadovi (24.11.2026) nisu u listi ni u brojevima; ?archived=1 pokazuje samo njih (za vraćanje).
    const archivedView = u.searchParams.get('archived') === '1';
    const live = archivedView ? 'l.archived_at IS NOT NULL AND l.draft_at IS NULL' : 'l.archived_at IS NULL';
    const where = ['f.client_id = ?', 'l.created_at < ?', live];
    const args = [client.id, before];
    if (LEAD_STATUSES.includes(status)) { where.push(status === 'new' ? "(l.status IS NULL OR l.status = 'new')" : 'l.status = ?'); if (status !== 'new') args.push(status); }
    // ID leada (L-0231) i broj narudžbe (DJ-7K4Q9) se traže tačno, uz ime, mejl i telefon.
    const qNo = parseLeadRef(q);
    const qOrder = normalizeOrderNo(q);
    if (q) { where.push(`(lower(l.name) LIKE ? OR lower(l.email) LIKE ? OR l.phone LIKE ?${qNo ? ' OR l.lead_no = ?' : ''}${qOrder ? ' OR l.order_no = ?' : ''})`); args.push(`%${q}%`, `%${q}%`, `%${q}%`, ...(qNo ? [qNo] : []), ...(qOrder ? [qOrder] : [])); }
    // Filter po komadu (District 19.11.2026: "filter po kategoriji proizvoda"): odgovor "type" iz upita.
    const piece = /^[a-z0-9-]{1,40}$/.test(u.searchParams.get('piece') || '') ? u.searchParams.get('piece') : '';
    if (piece) { where.push("json_extract(l.answers, '$.type') = ?"); args.push(piece); }
    // Filter po tagu i po budžetu kupca (District 24.11.2026).
    const tag = cleanTag(u.searchParams.get('tag'));
    if (tag) { where.push('EXISTS (SELECT 1 FROM json_each(COALESCE(l.tags, \'[]\')) jt WHERE jt.value = ?)'); args.push(tag); }
    // Vrijednost odgovora je slug ili (starije forme) sam natpis raspona; ide kao parametar upita.
    const budget = clean(u.searchParams.get('budget'), 60);
    if (budget) { where.push("json_extract(l.answers, '$.budget') = ?"); args.push(budget); }
    // Filter po video modelu (22.11.2026): samo upiti koji imaju video tog modela, i u kartici samo ti videi.
    const video = VIDEO_MODELS[u.searchParams.get('video')] ? u.searchParams.get('video') : '';
    if (video) { where.push("EXISTS (SELECT 1 FROM films vf WHERE vf.lead_id = l.id AND vf.model = ? AND vf.status IN ('ok', 'pending'))"); args.push(VIDEO_MODELS[video].api); }
    // Jedan dan (klik na traku u portalu): od ponoći do ponoći po vremenskoj zoni pregledača (?tz= u minutama).
    // Dani za traku: od zadnjih 90 dana, ili od početka mjeseca/sedmice koju zlatar lista strelicama (do 2 godine unazad).
    const dayFrom = Math.max(Date.now() - 730 * 864e5, Math.min(Date.now() - 90 * 864e5, Number(u.searchParams.get('dfrom')) || Infinity));
    const baseWhere = [...where];
    const baseArgs = [...args];
    const dayM = (u.searchParams.get('day') || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dayM) {
      const tzOff = Math.max(-840, Math.min(840, Number(u.searchParams.get('tz')) || 0));
      const from = Date.UTC(+dayM[1], +dayM[2] - 1, +dayM[3]) + tzOff * 60_000;
      where.push('l.created_at >= ? AND l.created_at < ?');
      args.push(from, from + 864e5);
    }
    // Brzina (22.11.2026): sve što ne zavisi od stranice ide u isto vrijeme kad i lista (ranije 7 upita zaredom).
    const tz = Math.max(-840, Math.min(840, Number(u.searchParams.get('tz')) || 0));
    const [leadRes, countRows, pieceRows, dayRes, vrowsRes, tagRows, budgetRows, archRow] = await Promise.all([env.DB.prepare(`SELECT l.id, l.form_id, l.name, l.email, l.phone, l.answers, l.ref_key, l.files, l.created_at, l.status, l.note, l.quotes, l.page_key, l.page, l.tags, l.archived_at, l.consent,
        l.alerted_at, l.auto_sent_at, l.first_reply_at, l.order_no, l.order_data, l.lead_no, l.ghl_order, l.deposit, l.fulfillment, l.source,
        (SELECT json_object('kind', a.kind, 'start', a.start_at, 'via', a.via, 'purpose', a.purpose) FROM appointments a WHERE a.lead_id = l.id AND a.status = 'booked' AND a.end_at > CAST(strftime('%s', 'now') AS INTEGER) * 1000 ORDER BY a.start_at LIMIT 1) AS appt,
        ${pageAssistantOn(env) ? "(SELECT json_object('turns', ch.turns, 'handoff', ch.handoff, 'at', ch.updated_at) FROM chats ch WHERE ch.id = 'p_' || l.id)" : 'NULL'} AS chat
      FROM leads l JOIN forms f ON f.id = l.form_id WHERE ${where.join(' AND ')} ORDER BY l.created_at DESC LIMIT ${PAGE_SIZE + 1}`).bind(...args).all(),
    // Brojevi po statusu prate izabrani komad; brojevi po komadu su uvijek za sve upite zlatara.
    env.DB.prepare(`SELECT COALESCE(l.status, 'new') AS s, COUNT(*) AS n FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND l.archived_at IS NULL${piece ? " AND json_extract(l.answers, '$.type') = ?" : ''} GROUP BY COALESCE(l.status, 'new')`).bind(...(piece ? [client.id, piece] : [client.id])).all(),
    env.DB.prepare(`SELECT json_extract(l.answers, '$.type') AS t, COUNT(*) AS n FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND ${live} GROUP BY t`).bind(client.id).all(),
    // Upiti po danu (zlatar prati koliko mu dolazi dnevno): dan po vremenskoj zoni pregledača, zadnjih 90 dana, isti filteri kao lista.
    env.DB.prepare(`SELECT strftime('%Y-%m-%d', (l.created_at / 1000) - ? * 60, 'unixepoch') AS d, l.form_id AS fid, COUNT(*) AS n FROM leads l JOIN forms f ON f.id = l.form_id
        WHERE ${baseWhere.filter((w) => w !== 'l.created_at < ?').join(' AND ')} AND l.created_at >= ? GROUP BY d, fid`).bind(tz, ...baseArgs.filter((_, k) => k !== 1), dayFrom).all(),
    // Video modeli za filter: broj gotovih videa, prosječno vrijeme i cijena po modelu (za sve upite zlatara).
    env.DB.prepare(`SELECT fl.model, COUNT(*) AS n, AVG(CASE WHEN fl.ms > 0 THEN fl.ms END) AS ms, AVG(fl.cost_usd) AS cost FROM films fl JOIN leads l ON l.id = fl.lead_id JOIN forms f ON f.id = l.form_id
        WHERE f.client_id = ? AND fl.status = 'ok' GROUP BY fl.model`).bind(client.id).all(),
    // Tagovi i budžeti sa brojem upita (za čipove filtera), za sve upite zlatara.
    env.DB.prepare(`SELECT jt.value AS t, COUNT(*) AS n FROM leads l JOIN forms f ON f.id = l.form_id, json_each(COALESCE(l.tags, '[]')) jt WHERE f.client_id = ? AND l.archived_at IS NULL GROUP BY jt.value ORDER BY n DESC LIMIT 40`).bind(client.id).all(),
    env.DB.prepare(`SELECT json_extract(l.answers, '$.budget') AS b, COUNT(*) AS n FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND ${live} AND json_extract(l.answers, '$.budget') IS NOT NULL GROUP BY b`).bind(client.id).all(),
    env.DB.prepare('SELECT COUNT(*) AS n FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND l.archived_at IS NOT NULL AND l.draft_at IS NULL').bind(client.id).first(),
    ]);
    const leads = leadRes.results;
    const bcfg = bookingSettings(parseJson(client.data).booking);
    const qst = autoOf(parseJson(client.data));
    const qch = quoteChannelsLite(parseJson(client.data), qst);
    // Won lead bez broja narudžbe (npr. Won prije praćenja narudžbi) dobija broj sada.
    for (const l of leads.slice(0, PAGE_SIZE).filter((x) => x.status === 'won' && !x.order_no)) {
      const o = await assignOrder(env, l.id, client).catch((e) => { console.error('order', l.id, e.message); return null; });
      if (o) { l.order_no = o.no; l.order_data = o.data; }
    }
    const more = leads.length > PAGE_SIZE;
    const pageLeads = leads.slice(0, PAGE_SIZE);
    const oldest = pageLeads.length ? pageLeads[pageLeads.length - 1].created_at : before;
    const [renders, filmRows] = pageLeads.length ? await Promise.all([
      env.DB.prepare(`SELECT r.lead_id, r.n, r.image_key, r.tweak, r.kind, r.ms FROM renders r JOIN leads l ON l.id = r.lead_id JOIN forms f ON f.id = l.form_id
          WHERE f.client_id = ? AND l.created_at < ? AND l.created_at >= ? AND r.status = 'ok' AND r.image_key IS NOT NULL ORDER BY r.created_at`).bind(client.id, before, oldest).all(),
      // Video komada (dugme kupca ili pozadinski): gotovi idu uz upit.
      env.DB.prepare(`SELECT fl.* FROM films fl JOIN leads l ON l.id = fl.lead_id JOIN forms f ON f.id = l.form_id
          WHERE f.client_id = ? AND l.created_at < ? AND l.created_at >= ? AND fl.status IN ('ok', 'pending') ORDER BY fl.created_at`).bind(client.id, before, oldest).all(),
    ]).then(([r, f]) => [r.results, f.results]) : [[], []];
    const flowSums = await flowSummaries(env, client, parseJson(client.data), qst, pageLeads).catch((e) => { console.error('flow summary', e.message); return new Map(); });
    const counts = Object.fromEntries(countRows.results.map((r) => [r.s, r.n]));
    const pieces = Object.fromEntries(pieceRows.results.filter((r) => r.t).map((r) => [String(r.t), r.n]));
    const days = {};
    for (const r of dayRes.results) (days[r.d] ||= {})[r.fid] = r.n;
    let films = filmRows;
    // Videi na čekanju se provjere kod Pike u pozadini (ranije je lista čekala Piku); portal ih vidi pri sljedećem osvježavanju.
    const waiting = films.filter((fl) => fl.status === 'pending').slice(0, 6);
    if (pikaOn(env) && waiting.length) {
      const work = Promise.all(waiting.map((fl) => settleFilm(env, fl).catch(() => null)));
      if (ctx?.waitUntil) ctx.waitUntil(work); else await work;
    }
    if (video) films = films.filter((fl) => fl.model === VIDEO_MODELS[video].api);
    const vrows = vrowsRes.results;
    const videoModels = Object.entries(VIDEO_MODELS).map(([k, m]) => {
      const r = vrows.find((x) => x.model === m.api);
      return { key: k, label: m.label, customer: k === primaryFilm(env), count: r?.n || 0, ms: Math.round(r?.ms || 0) || null, cost: r ? +Number(r.cost || 0).toFixed(3) : m.est };
    }).filter((m) => filmModelsOn(env).includes(m.key));   // samo modeli koji su uključeni (stari Wan/Seedance videi se ne pokazuju)
    return json({
      more, next: more ? oldest : null, counts, days, pieces, videoModels, archived: archRow?.n || 0,
      tags: Object.fromEntries(tagRows.results.filter((r) => typeof r.t === 'string').map((r) => [r.t, r.n])),
      budgets: Object.fromEntries(budgetRows.results.filter((r) => r.b != null).map((r) => [String(r.b), r.n])),
      leads: pageLeads.map((l) => {
        const a = JSON.parse(l.answers);
        let files = {};
        try { files = JSON.parse(l.files || '{}'); } catch {}
        return {
          id: l.id, ref: leadRef(l.lead_no), source: l.source || null, formId: l.form_id, form: forms[l.form_id]?.name || l.form_id, name: l.name, email: l.email, phone: l.phone, created_at: l.created_at,
          status: l.status || 'new', note: l.note || '', archivedAt: l.archived_at || null, tags: parseTags(l.tags), quotes: leadQuotes(l.quotes), quoteSend: quoteSendView(l, qst, qch), page: pageInfo(l), sms: smsState(l.consent),
          alertedAt: l.alerted_at || null, autoSentAt: l.auto_sent_at || null, firstReplyAt: l.first_reply_at || null,
          order: orderView(l.order_no, l.order_data), prodBoard: ghlOrderInfo(l.ghl_order), flow: flowSums.get(l.id) || null,
          ...leadBookingInfo(l, bcfg),
          vision: a.vision || '', details: leadDetails(forms[l.form_id], a), answers: pricingAnswers(a),
          photos: [
            ...(l.ref_key ? [{ label: 'Inspiration', key: l.ref_key }] : []),
            ...Object.entries(files).map(([k, key]) => ({ label: k.replace(/__more$/, ' (extra)').replace(/_/g, ' '), key })),
            // Probanje na kupčevoj slici je samo u slideru na vrhu (Ognjen 1.12.2026: "ne treba i dole").
          ],
          renders: renders.filter((r) => r.lead_id === l.id && r.kind !== 'tryon').map((r) => ({ url: `/media/${r.image_key}`, tweak: r.tweak, ms: r.ms || null })),
          // Probanje na kupčevoj slici i u slideru na vrhu kartice, poslije slike i videa (Ognjen 1.12.2026).
          tryons: renders.filter((r) => r.lead_id === l.id && r.kind === 'tryon' && r.image_key).map((r) => ({ url: `/media/${r.image_key}`, label: tryOnCopy(a.type).portal, ms: r.ms || null })),
          films: films.filter((fl) => fl.lead_id === l.id && fl.status !== 'error' && filmModelsOn(env).includes(modelKeyOf(fl.model))).map((fl) => {
            const mk = modelKeyOf(fl.model);
            const tag = { model: mk || '', label: VIDEO_MODELS[mk]?.label || 'Video', customer: customerFilm(env, fl) };
            return fl.video_key ? { url: `/media/${fl.video_key}`, ms: fl.ms || null, cost: fl.cost_usd ?? null, ...tag } : { pending: true, ...tag };
          }),
        };
      }),
    });
  }
  // Tabela cijena za kalkulator (zlatar je sam unosi; cijena metala se stalno mijenja). Admin pregled ne mijenja.
  // Cijene smije mijenjati i admin u pregledu klijenta (Ognjen ih postavlja zlataru), za razliku od statusa i bilješki.
  if (p === '/api/portal/pricing' && request.method === 'PUT') {
    const b = await request.json().catch(() => ({}));
    const pricing = cleanPricing(b.pricing);
    const d = JSON.parse(client.data || '{}');
    // Automatska prva poruka važi samo za leadove poslije uključenja (stari leadovi ne dobijaju mejl naknadno).
    const prev = d.pricing || {};
    const autoSendSince = pricing.autoSend ? (prev.autoSend === true && Number(prev.autoSendSince) > 0 ? prev.autoSendSince : Date.now()) : null;
    d.pricing = { ...pricing, autoSendSince, updatedAt: Date.now() };
    await env.DB.prepare('UPDATE clients SET data = ? WHERE id = ?').bind(JSON.stringify(d), client.id).run();
    return json({ pricing: d.pricing });
  }
  // Quote poruka za kupca (18.11.2026): zlatar podesi specifikacije u "Fits the budget", Workers AI napiše kratku poruku.
  // Ništa se ne čuva i ne šalje; zlatar je kopira (Copy) u svoj softver za poruke. Radi i u admin pregledu.
  let qm;
  if ((qm = p.match(/^\/api\/portal\/leads\/([a-z0-9]+)\/quote$/)) && request.method === 'POST') {
    const lead = await env.DB.prepare('SELECT l.id, l.name, l.page_key, f.data AS form_data FROM leads l JOIN forms f ON f.id = l.form_id WHERE l.id = ? AND f.client_id = ?').bind(qm[1], client.id).first();
    if (!lead) return json({ error: 'Not found' }, 404);
    const b = await request.json().catch(() => ({}));
    const out = await writeQuote(env, client, lead, b, new URL(request.url).origin);
    return out ? json(out) : json({ error: 'The quote needs a price first.' }, 400);
  }
  // Izmjena poruke (zlatar je uredi u polju): čuva se najnovija verzija, izbori i izvor ostaju.
  if ((qm = p.match(/^\/api\/portal\/leads\/([a-z0-9]+)\/quote$/)) && request.method === 'PUT') {
    const b = await request.json().catch(() => ({}));
    const slot = QUOTE_SLOTS.includes(b.slot) ? b.slot : null;
    // Podešena ponuda (22.11.2026): izbori i konačna cijena koje zlatar namjesti u Estimated price / Fits the budget.
    // Čuvaju se i bez poruke, a stranica kupca pokazuje baš njih.
    if (slot && b.message == null && ('spec' in b || 'price' in b || 'show' in b)) {
      const row = await env.DB.prepare('SELECT l.quotes FROM leads l JOIN forms f ON f.id = l.form_id WHERE l.id = ? AND f.client_id = ?').bind(qm[1], client.id).first();
      if (!row) return json({ error: 'Not found' }, 404);
      let quotes = {};
      try { quotes = JSON.parse(row.quotes || '{}') || {}; } catch {}
      const cur = quotes[slot] && typeof quotes[slot] === 'object' ? quotes[slot] : {};
      const at = Date.now();
      const next = { ...cur, adjAt: at };
      if ('spec' in b) { const sp = quoteSpecToSave(b.spec); if (sp) next.spec = sp; else delete next.spec; }
      if ('price' in b) { const pr = quotePrice(b.price); if (pr) next.price = pr; else delete next.price; }
      // Fits the budget se na stranici kupca pokazuje tek kad zlatar uključi "Show on sales page" (22.11.2026);
      // showAt ponovo pokreće rok ponude na stranici.
      if ('show' in b && slot === 'fit') { next.show = b.show === true; if (next.show && !cur.show) next.showAt = at; }
      await env.DB.prepare(`UPDATE leads SET quotes = json_set(COALESCE(quotes, '{}'), '$.${slot}', json(?)) WHERE id = ?`).bind(JSON.stringify(next), qm[1]).run();
      return json({ ok: true, at, price: next.price ?? null });
    }
    const msg = quoteMessageText(b.message);
    if (!slot || msg == null) return json({ error: 'Nothing to save.' }, 400);
    const at = Date.now();
    // msgFor: za koje izbore i cijenu je tekst (portal ga pošalje kad sam zamijeni cijenu u poruci), da se poslije
    // osvježavanja zna da li je poruka zastarjela.
    const mf = msgForText(b.msgFor);
    const r = await env.DB.prepare(`UPDATE leads SET quotes = json_set(quotes, '$.${slot}.msg', ?, '$.${slot}.edited', json('true'), '$.${slot}.at', ?${mf ? `, '$.${slot}.msgFor', ?` : ''})
      WHERE id = ? AND json_type(quotes, '$.${slot}.msg') = 'text' AND form_id IN (SELECT id FROM forms WHERE client_id = ?)`).bind(...[msg, at, ...(mf ? [mf] : []), qm[1], client.id]).run();
    return r.meta.changes ? json({ ok: true, at }) : json({ error: 'Generate the message first.' }, 404);
  }
  let lm;
  // Koraci iz portala koje server inače ne vidi (21.11.2026): Copy poruke i Copy mejla/telefona. Admin pregled se ne broji.
  if ((lm = p.match(/^\/api\/portal\/leads\/([a-z0-9]+)\/events$/)) && request.method === 'POST') {
    if (sess.kind === 'view-as') return json({ ok: true, readOnly: true });
    const b = await request.json().catch(() => ({}));
    const type = ['quote_copied', 'contact_copied'].includes(b.type) ? b.type : null;
    if (!type) return json({ error: 'Unknown event.' }, 400);
    const lead = await env.DB.prepare('SELECT l.id FROM leads l JOIN forms f ON f.id = l.form_id WHERE l.id = ? AND f.client_id = ?').bind(lm[1], client.id).first();
    if (!lead) return json({ error: 'Not found' }, 404);
    const meta = type === 'quote_copied' ? { slot: QUOTE_SLOTS.includes(b.slot) ? b.slot : null } : { what: ['email', 'phone'].includes(b.what) ? b.what : null };
    await logEvent(env, lead.id, type, meta);
    if (type === 'quote_copied') await markReply(env, lead.id);
    return json({ ok: true });
  }
  // Workflow box na kartici leada (29.11.2026): šta je kupac dobio, tok koraka i sljedeća poruka. Admin pregled smije čitati.
  if ((lm = p.match(/^\/api\/portal\/leads\/([a-z0-9]+)\/flow$/)) && request.method === 'GET') {
    const devAt = env.DEV_MODE === '1' ? Number(new URL(request.url).searchParams.get('at')) || 0 : 0;
    const fresh = (await env.DB.prepare('SELECT data FROM clients WHERE id = ?').bind(client.id).first())?.data || client.data;
    const f = await leadFlow(env, { ...client, data: fresh }, lm[1], devAt || Date.now());
    return f ? json(f) : json({ error: 'Not found' }, 404);
  }
  // Approve & send (28.11.2026): pregled onoga što će kupac dobiti, pa slanje prve ponude.
  if ((lm = p.match(/^\/api\/portal\/leads\/([a-z0-9]+)\/send-quote(\/preview)?$/))) {
    if (lm[2]) {
      if (request.method !== 'GET') return json({ error: 'Not found' }, 404);
      const pv = await quotePreview(env, lm[1], client.id);
      return pv ? json(pv) : json({ error: 'Not found' }, 404);
    }
    if (request.method !== 'POST') return json({ error: 'Not found' }, 404);
    if (sess.kind === 'view-as') return json({ error: 'Admin view is read-only.' }, 403);
    const r = await sendQuote(env, lm[1], { by: 'portal', clientId: client.id });
    if (r.error) return json({ error: r.error }, r.status);
    const row = await notifyRow(env, lm[1]);
    const d2 = parseJson(row.client_data);
    const st2 = autoOf(d2);
    return json({ ok: true, quoteSend: quoteSendView(row, st2, quoteChannelsLite(d2, st2)), status: row.status || 'new', note: r.delivery?.error || null });
  }
  // Status i bilješka upita (zlatar prati šta je uradio); admin pregled ne mijenja podatke klijenta.
  if ((lm = p.match(/^\/api\/portal\/leads\/([a-z0-9]+)$/)) && request.method === 'PATCH') {
    if (sess.kind === 'view-as') return json({ error: 'Admin view is read-only.' }, 403);
    const b = await request.json().catch(() => ({}));
    const st = b.status != null ? String(b.status) : null;
    if (st != null && !LEAD_STATUSES.includes(st)) return json({ error: 'Unknown status.' }, 400);
    // Tagovi (24.11.2026): cijela lista se šalje i zamjenjuje (do 8, svaki do 24 znaka).
    const tags = Array.isArray(b.tags) ? JSON.stringify([...new Set(b.tags.map(cleanTag).filter(Boolean))].slice(0, 8)) : null;
    const before = await env.DB.prepare('SELECT l.status, l.archived_at FROM leads l JOIN forms f ON f.id = l.form_id WHERE l.id = ? AND f.client_id = ?').bind(lm[1], client.id).first();
    if (!before) return json({ error: 'Not found' }, 404);
    // Arhiviranje i vraćanje (24.11.2026): lead nestaje iz liste, brojeva, statistike i obavještenja; ništa se ne briše.
    if (typeof b.archived === 'boolean') {
      const at = b.archived ? Date.now() : null;
      await env.DB.prepare('UPDATE leads SET archived_at = ? WHERE id = ?').bind(at, lm[1]).run();
      if (!!before.archived_at !== b.archived) await logEvent(env, lm[1], b.archived ? 'archived' : 'restored');
      // Vraćanje pravo u izabrani status (Ognjen 24.11.2026): { archived: false, status } nastavlja dole kao promjena statusa.
      if (b.archived || st == null) return json({ ok: true, archivedAt: at });
    }
    const r = await env.DB.prepare(`UPDATE leads SET status = COALESCE(?, status), note = COALESCE(?, note), tags = COALESCE(?, tags), status_at = CASE WHEN ? IS NULL THEN status_at ELSE ? END WHERE id = ? AND form_id IN (SELECT id FROM forms WHERE client_id = ?)`)
      .bind(st, b.note != null ? String(b.note).slice(0, 2000) : null, tags, st, Date.now(), lm[1], client.id).run();
    if (!r.meta.changes) return json({ error: 'Not found' }, 404);
    // Istorija statusa (status_at čuva samo zadnju promjenu); Contacted/Quoted/Won je odgovor kupcu.
    if (st != null && st !== (before.status || 'new')) {
      await logEvent(env, lm[1], 'status', { from: before.status || 'new', to: st });
      if (REPLY_STATUSES.includes(st)) await markReply(env, lm[1]);
    }
    // Won = narudžba: broj za praćenje se dodjeljuje jednom i ostaje i ako se status kasnije promijeni.
    if (st === 'won' && (before.status || 'new') !== 'won') ctx?.waitUntil?.(ghlLeadChange(env, client, lm[1], { status: 'won', tags: tags ? JSON.parse(tags) : null }).catch((e) => console.error('ghl won', lm[1], e.message)));
    if (st === 'won') {
      const o = await assignOrder(env, lm[1], client);
      // Narudžba ide i na proizvodnu tablu radnika u GHL-u (samo broj i specifikacije).
      if (o) ctx?.waitUntil?.(ghlSyncOrder(env, lm[1], new URL(request.url).origin).catch((e) => console.error('ghl order', lm[1], e.message)));
      return json({ ok: true, order: o ? orderView(o.no, o.data) : null });
    }
    // GoHighLevel: status pomjera opportunity, novi tagovi idu na kontakt (samo kad je GHL uključen i lead već poslat).
    if ((st != null && st !== (before.status || 'new')) || tags) ctx?.waitUntil?.(ghlLeadChange(env, client, lm[1], { status: st != null && st !== (before.status || 'new') ? st : null, tags: tags ? JSON.parse(tags) : null }).catch((e) => console.error('ghl change', lm[1], e.message)));
    return json({ ok: true, ...(tags ? { tags: JSON.parse(tags) } : {}) });
  }
  // Statistika (24.11.2026, District: "Stats > tracking revenue, pipeline, opportunities, leads, budget total sum..."):
  // jedan red po upitu (bez slika), portal sam računa periode, pipeline i zbirove.
  if (p === '/api/portal/stats' && request.method === 'GET') return json(await portalStats(env, client));
  // GoHighLevel podešavanje (24.11.2026). Kao cijene, smije ga mijenjati i admin u pregledu klijenta (Ognjen ga postavlja).
  if (p.startsWith('/api/portal/ghl')) return portalGhl(request, env, p, client, ctx);
  // Tab Workflows (28.11.2026): stanje tokova, kanal za SMS (GoHighLevel ili Quo), istorija slanja. Admin pregled samo čita.
  if (p === '/api/portal/workflows' || p.startsWith('/api/portal/workflows/') || p.startsWith('/api/portal/quo/')) return portalWorkflows(request, env, ctx, client, sess, p);
  // Obavještenja (24.11.2026): novi upiti, kupac otvorio stranicu, Deposit/Appointment, automatske poruke, greške slanja.
  if (p === '/api/portal/notifications' && request.method === 'GET') return json(await portalNotifications(env, client));
  // Plutajuća obavještenja (27.11.2026): X na jednom skida ga sa ekrana (pamti se za radnju, na svim uređajima).
  if (p === '/api/portal/notifications/dismiss' && request.method === 'POST') {
    if (sess.kind === 'view-as') return json({ ok: true, readOnly: true });
    const b = await request.json().catch(() => ({}));
    const ids = (Array.isArray(b.ids) ? b.ids : [b.id]).map((x) => String(x ?? '').slice(0, 24)).filter((x) => /^m?\d+$/.test(x)).slice(0, 50);
    if (!ids.length) return json({ error: 'Nothing to dismiss.' }, 400);
    const cur = parseJson(client.data).notifDismissed;
    const next = [...new Set([...(Array.isArray(cur) ? cur : []), ...ids])].slice(-400);
    await env.DB.prepare(`UPDATE clients SET data = json_set(COALESCE(data, '{}'), '$.notifDismissed', json(?)) WHERE id = ?`).bind(JSON.stringify(next), client.id).run();
    return json({ ok: true, dismissed: next });
  }
  if (p === '/api/portal/notifications/seen' && request.method === 'POST') {
    if (sess.kind === 'view-as') return json({ ok: true, readOnly: true });
    const at = Date.now();
    await env.DB.prepare(`UPDATE clients SET data = json_set(COALESCE(data, '{}'), '$.notifSeenAt', ?) WHERE id = ?`).bind(at, client.id).run();
    return json({ ok: true, seenAt: at });
  }
  // Faza izrade i poruka kupcu za praćenje narudžbe (23.11.2026). Admin pregled ne mijenja podatke klijenta.
  if ((lm = p.match(/^\/api\/portal\/leads\/([a-z0-9]+)\/order$/)) && request.method === 'PATCH') {
    if (sess.kind === 'view-as') return json({ error: 'Admin view is read-only.' }, 403);
    const b = await request.json().catch(() => ({}));
    const row = await env.DB.prepare('SELECT l.id, l.order_no, l.order_data FROM leads l JOIN forms f ON f.id = l.form_id WHERE l.id = ? AND f.client_id = ?').bind(lm[1], client.id).first();
    if (!row) return json({ error: 'Not found' }, 404);
    if (!row.order_no) return json({ error: 'Mark the lead as Won first.' }, 409);
    const before = parseOrder(row.order_data);
    if (b.picked === true && (b.stage ?? before.stage) !== LAST_STAGE) return json({ error: 'Move the order to "Ready for pick up" first.' }, 409);
    if (b.occasion && !/^\d{4}-\d{2}-\d{2}$/.test(String(b.occasion))) return json({ error: 'Pick the date of the occasion.' }, 400);
    const next = nextOrder(row.order_data, { stage: b.stage, note: b.note, picked: b.picked, gift: b.gift, occasion: b.occasion, remake: b.remake });
    if (!next) return json({ error: 'Unknown stage.' }, 400);
    if (next.pickedAt && !before.pickedAt) await logEvent(env, row.id, 'order_picked', null, next.pickedAt);
    await env.DB.prepare('UPDATE leads SET order_data = ? WHERE id = ?').bind(JSON.stringify(next), row.id).run();
    const prev = parseOrder(row.order_data).stage;
    if (next.stage !== prev) {
      await logEvent(env, row.id, 'order_stage', { from: ORDER_STAGES[prev].key, to: ORDER_STAGES[next.stage].key });
      ctx?.waitUntil?.(ghlOrderStageChange(env, client, row.id, next.stage).catch((e) => console.error('ghl order stage', row.id, e.message)));
    }
    return json({ ok: true, order: orderView(row.order_no, JSON.stringify(next)) });
  }
  return json({ error: 'Not found' }, 404);
}

// ---------- Tagovi, statistika i obavještenja (24.11.2026) ----------
const cleanTag = (v) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
function parseTags(raw) {
  try { const t = JSON.parse(raw || '[]'); return Array.isArray(t) ? t.filter((x) => typeof x === 'string' && x).slice(0, 8) : []; } catch { return []; }
}
const STATS_MAX = 5000;
// Asistent portala (26.11.2026): vodič za korištenje + tačni zbirovi iz baze; razgovor po sesiji portala.
async function portalAssistant(request, env, client, sess, formRows, forms) {
  const id = `a_${sess.id}`;
  const chat = await loadChat(env, id);
  if (request.method === 'GET') return json({ suggestions: PORTAL_SUGGESTIONS, messages: publicMessages(chat.messages) });
  const b = await request.json().catch(() => ({}));
  const text = clean(b.message, MAX_MESSAGE);
  if (!text) return json({ error: 'Write a question first.' }, 400);
  const limit = overLimit(chat.messages, { per10: 25, perDay: 200 });
  if (limit) return json({ error: limit }, 429);
  const cdata = JSON.parse(client.data || '{}');
  const tz = bookingSettings(cdata.booking).tz || 'America/Denver';
  const since30 = Date.now() - 30 * 864e5;
  const pageOn = pageAssistantOn(env);
  const [rows, speed, gen, ap, spent, cq, chatN] = await Promise.all([
    env.DB.prepare(`SELECT l.id, l.form_id, l.name, l.phone, l.created_at, COALESCE(l.status, 'new') AS status, l.first_reply_at, l.tags, l.lead_no, l.deposit,
        json_extract(l.answers, '$.type') AS type, json_extract(l.answers, '$.budget') AS budget,
        json_extract(l.quotes, '$.picked.price') AS p_price, json_extract(l.quotes, '$.picked.total') AS p_total,
        json_extract(l.page, '$.views') AS views, json_array_length(COALESCE(json_extract(l.page, '$.actions'), '[]')) AS actions
      FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND l.archived_at IS NULL ORDER BY l.created_at DESC LIMIT ${STATS_MAX}`).bind(client.id).all(),
    replySpeed(env, client.id),
    env.DB.prepare(`SELECT (SELECT COUNT(*) FROM renders r JOIN leads l ON l.id = r.lead_id JOIN forms f ON f.id = l.form_id WHERE f.client_id = ?1 AND r.status = 'ok' AND l.archived_at IS NULL) AS renders,
        (SELECT COUNT(*) FROM films fl JOIN leads l ON l.id = fl.lead_id JOIN forms f ON f.id = l.form_id WHERE f.client_id = ?1 AND fl.status = 'ok') AS films`).bind(client.id).first(),
    env.DB.prepare(`SELECT SUM(CASE WHEN a.status = 'booked' AND a.end_at > ?2 THEN 1 ELSE 0 END) AS upcoming, SUM(CASE WHEN a.created_at > ?3 THEN 1 ELSE 0 END) AS last30,
        SUM(CASE WHEN a.status = 'done' THEN 1 ELSE 0 END) AS done, SUM(CASE WHEN a.status = 'noshow' THEN 1 ELSE 0 END) AS noshow
      FROM appointments a JOIN leads l ON l.id = a.lead_id JOIN forms f ON f.id = l.form_id WHERE f.client_id = ?1`).bind(client.id, Date.now(), since30).first().catch(() => null),
    clientMonthCost(env, client.id),
    env.DB.prepare(`SELECT e.at, l.name, json_extract(e.meta, '$.q') AS q FROM lead_events e JOIN leads l ON l.id = e.lead_id JOIN forms f ON f.id = l.form_id
      WHERE f.client_id = ? AND e.type = 'chat_question' AND e.at > ? ORDER BY e.at DESC LIMIT 15`).bind(client.id, since30).all().catch(() => ({ results: [] })),
    env.DB.prepare(`SELECT COUNT(*) AS n FROM chats WHERE client_id = ? AND scope = 'page' AND updated_at > ?`).bind(client.id, since30).first().catch(() => null),
  ]);
  const pieceNames = {};
  for (const fd of Object.values(forms)) for (const o of (fd.steps || []).flatMap((st) => st.fields || []).find((x) => x.id === 'type')?.options || []) pieceNames[o.value] = o.label;
  const stats = statsText(rows.results, {
    tz, forms: formRows.filter((r) => !r.archived_at).map((r) => ({ id: r.id, name: forms[r.id]?.name || r.id })), speed,
    renders: gen?.renders || 0, films: gen?.films || 0, usage: { spent, limit: monthlyBudget(env) },
    appts: ap ? { upcoming: ap.upcoming || 0, last30: ap.last30 || 0, done: ap.done || 0, noshow: ap.noshow || 0 } : null,
    pieceName: (t) => pieceNames[t] || null,
    chatQuestions: pageOn ? cq.results.map((x) => ({ at: x.at, name: x.name, q: x.q })) : [], chats: pageOn ? chatN?.n ?? null : null,
  });
  const messages = [...chat.messages, { r: 'u', t: text, at: Date.now() }];
  // Cijene za pitanja o cijeni (27.11.2026): tabele i pravila iz Pricing taba sa današnjom cijenom metala + primjeri kalkulatora.
  const priced = await marketPricing(env, cdata.pricing || null);
  const lookup = pricingLookup(priced, text);
  const priceText = pricingText(priced, formRows.filter((r) => !r.archived_at).map((r) => pricingSpec(forms[r.id])).filter(Boolean)) + (lookup ? `\n${lookup}` : '');
  const raw = await runChat(env, portalSystemPrompt(client.name, stats, pageOn, priceText), messages, { maxTokens: 600, temperature: 0.2 });
  const out = raw ? tidy(raw, ['tab:']) : { text: 'Sorry, I could not answer right now. Please try again in a moment.', tags: [] };
  const tags = out.tags.filter((t) => /^tab:(leads|forms|pricing|bookings|stats|notifications)$/.test(t));
  messages.push({ r: 'a', t: out.text, at: Date.now(), ...(tags.length ? { tags } : {}) });
  await saveChat(env, { id, scope: 'portal', clientId: client.id, messages });
  return json({ reply: out.text, tags });
}

async function portalStats(env, client) {
  const rows = (await env.DB.prepare(`SELECT l.id, l.form_id, l.name, l.email, l.created_at, COALESCE(l.status, 'new') AS status, l.status_at, l.first_reply_at, l.tags,
      json_extract(l.answers, '$.type') AS type, json_extract(l.answers, '$.budget') AS budget,
      json_extract(l.quotes, '$.picked.price') AS p_price, json_extract(l.quotes, '$.picked.total') AS p_total,
      json_extract(l.quotes, '$.fit.price') AS f_price, json_extract(l.quotes, '$.fit.total') AS f_total, json_extract(l.quotes, '$.fit.show') AS f_show,
      json_extract(l.page, '$.views') AS views, json_array_length(COALESCE(json_extract(l.page, '$.actions'), '[]')) AS actions, l.order_no
    FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND l.archived_at IS NULL ORDER BY l.created_at DESC LIMIT ${STATS_MAX}`).bind(client.id).all()).results;
  const num = (v) => (Number(v) > 0 ? Math.round(Number(v)) : null);
  return {
    max: STATS_MAX,
    leads: rows.map((r) => ({
      id: r.id, formId: r.form_id, name: r.name, email: r.email, at: r.created_at, status: r.status, statusAt: r.status_at || null, replyAt: r.first_reply_at || null,
      type: r.type || '', budget: r.budget == null ? '' : String(r.budget), tags: parseTags(r.tags),
      // Vrijednost upita: cijena koju je zlatar ostavio u Estimated price, inače izračunata; Fits the budget posebno.
      value: num(r.p_price) ?? num(r.p_total), fit: num(r.f_price) ?? num(r.f_total), fitShown: r.f_show === 1 || r.f_show === true,
      views: Number(r.views) || 0, actions: Number(r.actions) || 0, order: r.order_no || null,
    })),
  };
}
// Automatske quote poruke nisu ovdje: stižu uz svaki lead (dvije po leadu) i samo bi zatrpale listu.
const NOTIFY_TYPES = ['created', 'page_view', 'page_action', 'refresh_requested', 'deposit_unpaid', 'refresh_ready', 'refresh_moved', 'appointment_unmarked', 'order_picked', 'chat_question', 'auto_sent', 'auto_send_failed', 'alert_failed', 'order_created', 'appointment_booked', 'appointment_cancelled', 'deposit_paid', 'deposit_returned', 'fulfillment', 'quote_awaiting', 'quote_reminder', 'quote_text_failed', 'msg_failed'];
async function portalNotifications(env, client) {
  const since = Date.now() - 30 * 864e5;
  const rows = (await env.DB.prepare(`SELECT e.id, e.lead_id, e.type, e.at, e.meta, l.name, l.email, json_extract(l.answers, '$.type') AS piece
      FROM lead_events e JOIN leads l ON l.id = e.lead_id
      WHERE e.client_id = ? AND e.at > ? AND l.archived_at IS NULL AND e.type IN (${NOTIFY_TYPES.map(() => '?').join(',')})
      ORDER BY e.at DESC LIMIT 300`).bind(client.id, since, ...NOTIFY_TYPES).all()).results;
  let seenAt = 0;
  try { seenAt = Number(JSON.parse(client.data || '{}').notifSeenAt) || 0; } catch {}
  const items = [];
  for (const r of rows) {
    let meta = {};
    try { meta = JSON.parse(r.meta || '{}') || {}; } catch {}
    items.push({ id: r.id, lead: r.lead_id, type: r.type, at: r.at, name: r.name, email: r.email, piece: r.piece || '', meta: { action: meta.action || null, option: meta.option || null, kind: meta.kind || null, start: meta.start || null, amount: meta.amount ?? null, method: meta.method || null, kit: meta.kit || null, by: meta.by || null, moved: meta.moved || null, status: meta.status || null, custom: meta.custom || null, what: meta.what || null, verb: meta.verb || null, why: meta.why || null } });
    if (items.length >= 150) break;
  }
  // Upozorenja o kretanju cijena metala (Metal movement) idu u isti spisak.
  const metals = (await env.DB.prepare('SELECT id, metal, from_price, to_price, pct, at FROM metal_alerts WHERE client_id = ? AND at > ? ORDER BY at DESC LIMIT 60').bind(client.id, since).all().catch(() => ({ results: [] }))).results;
  for (const m of metals) items.push({ id: `m${m.id}`, lead: null, type: 'metal_move', at: m.at, name: '', email: '', piece: '', meta: { metal: m.metal, from: m.from_price, to: m.to_price, pct: m.pct } });
  items.sort((a, b) => b.at - a.at);
  items.length = Math.min(items.length, 150);
  const dismissed = (() => { const d = parseJson(client.data).notifDismissed; return Array.isArray(d) ? d.map(String) : []; })();
  const attention = (await attentionOf(env, client, parseJson(client.data), Date.now()).catch(() => [])).length;
  return { seenAt, unseen: items.filter((x) => x.at > seenAt).length, items, dismissed, attention };
}

// ---------- GoHighLevel (24.11.2026, priprema; isključeno dok radnja ne upiše token) ----------
const GHL_RETRY = 5;
// Samo lokalno (DEV_MODE): GHL_BASE šalje pozive lažnom GHL serveru (scripts/mock-ghl.mjs), za provjere bez pravog naloga.
const ghlFetch = (env) => (env.DEV_MODE === '1' && env.GHL_BASE ? (url, init) => fetch(String(url).replace(GHL_BASE, env.GHL_BASE), init) : fetch);
async function ghlConfig(env, client) {
  let d = {};
  try { d = JSON.parse(client.data || '{}') || {}; } catch {}
  const g = d.ghl;
  if (!g?.enabled || !g.token || !g.locationId) return null;
  const token = await openGhlToken(env, client.id, g.token).catch(() => '');
  return token ? { token, cfg: g } : null;
}
async function ghlNote(env, clientId, ok, error) {
  const patch = ok ? `'$.ghl.lastOk', ?` : `'$.ghl.lastError', json(?)`;
  await env.DB.prepare(`UPDATE clients SET data = json_set(COALESCE(data, '{}'), ${patch}) WHERE id = ?`).bind(ok ? Date.now() : JSON.stringify({ at: Date.now(), msg: String(error).slice(0, 200) }), clientId).run().catch(() => {});
}
async function ghlSyncLead(env, leadId, origin = ORIGIN_BASE, { retry = false } = {}) {
  const row = await notifyRow(env, leadId);
  if (!row || row.archived_at) return null;
  const conf = await ghlConfig(env, { id: row.client_id, data: row.client_data });
  if (!conf) return null;
  // Lead od prije uključenja ide samo uz "Also send the leads you already have" (i kad njegova pozadinska obrada još traje).
  // Ponovni pokušaj (Retry failed) i lead koji je već jednom pokušan idu bez obzira na tu opciju.
  if (!retry && !row.ghl && !conf.cfg.backfill && row.created_at < (Number(conf.cfg.enabledAt) || 0)) return null;
  let prev = {};
  try { prev = JSON.parse(row.ghl || '{}') || {}; } catch {}
  if (prev.oppId || (prev.contactId && prev.noted && !conf.cfg.pipelineId)) return prev;
  if ((prev.tries || 0) >= GHL_RETRY) return prev;
  const form = JSON.parse(row.form_data || '{}');
  const a = JSON.parse(row.answers || '{}');
  let quotes = {};
  try { quotes = JSON.parse(row.quotes || '{}') || {}; } catch {}
  let tags = [];
  try { tags = JSON.parse(row.tags || '[]') || []; } catch {}
  const lead = {
    ref: leadRef(row.lead_no), name: row.name, email: row.email, phone: row.phone, status: row.status || 'new', piece: pieceName(a), form: form.name || storeName(row), vision: a.vision || '',
    details: leadDetails(form, a).slice(0, 20), area: areaOf(row.phone)?.label || '', tags, consent: parseJson(row.consent, null),
    pageUrl: row.page_key ? `${origin}/p/${row.page_key}?preview=1` : '', price: Number(quotes.picked?.price) || Number(quotes.picked?.total) || 0, quoteMsg: quotes.picked?.msg || '',
  };
  try {
    const done = await ghlPushLead(conf.token, conf.cfg, lead, prev, ghlFetch(env));
    delete done.error;
    // ID leada je u imenu opportunity-ja od prvog slanja; stari se preimenuju u ghlSweep (done.ref = ime je usklađeno).
    if (done.oppId && !prev.oppId) done.ref = done.shared ? 'shared' : lead.ref || null;
    await env.DB.prepare('UPDATE leads SET ghl = ? WHERE id = ?').bind(JSON.stringify(done), leadId).run();
    await logEvent(env, leadId, 'ghl_sent', { contact: done.contactId || null, opp: done.oppId || null });
    await ghlNote(env, row.client_id, true);
    return done;
  } catch (e) {
    const next = { ...prev, error: String(e.message).slice(0, 200), tries: (prev.tries || 0) + 1, at: Date.now() };
    await env.DB.prepare('UPDATE leads SET ghl = ? WHERE id = ?').bind(JSON.stringify(next), leadId).run();
    await ghlNote(env, row.client_id, false, e.message);
    if (next.tries >= GHL_RETRY) await logEvent(env, leadId, 'ghl_failed', { error: next.error });
    throw e;
  }
}
async function ghlLeadChange(env, client, leadId, { status, tags }) {
  const conf = await ghlConfig(env, client);
  if (!conf) return;
  const row = await env.DB.prepare('SELECT ghl, quotes FROM leads WHERE id = ?').bind(leadId).first();
  let sync = {};
  try { sync = JSON.parse(row?.ghl || '{}') || {}; } catch {}
  let quotes = {};
  try { quotes = JSON.parse(row?.quotes || '{}') || {}; } catch {}
  if (status) await ghlPushStatus(conf.token, conf.cfg, sync, status, Number(quotes.picked?.price) || 0, ghlFetch(env));
  if (tags?.length) await ghlPushTags(conf.token, sync, tags, ghlFetch(env));
}
// Cron: leadovi zadnja 24 h koji još nisu u GHL-u (ili je slanje palo, do GHL_RETRY puta), za radnje sa uključenim GHL-om.
// ---------- GHL proizvodna tabla (25.11.2026) ----------
// Portal vidi samo da li je narudžba na tabli (bez id-jeva).
function ghlOrderInfo(raw) {
  let o = null;
  try { o = JSON.parse(raw || 'null'); } catch {}
  if (!o) return null;
  return { on: !!o.oppId, error: o.oppId ? null : o.error || null };
}
// A2P: za portal samo da li kupac prima SMS ('yes' / 'no' / null = lead od prije zapisa pristanka) i marketing.
const smsState = (raw) => { const c = parseJson(raw, null); return c ? { ok: !!c.sms, mkt: !!c.mkt } : null; };
const parseJson = (raw, dflt = {}) => { try { const v = JSON.parse(raw || 'null'); return v && typeof v === 'object' ? v : dflt; } catch { return dflt; } };
async function ghlSyncOrder(env, leadId, origin = ORIGIN_BASE) {
  const row = await notifyRow(env, leadId);
  if (!row || row.archived_at || !row.order_no) return null;
  const conf = await ghlConfig(env, { id: row.client_id, data: row.client_data });
  if (!conf || !prodReady(conf.cfg.prod)) return null;
  const prev = parseJson(row.ghl_order);
  if (prev.oppId || (prev.tries || 0) >= GHL_RETRY) return prev;
  const form = JSON.parse(row.form_data || '{}');
  const a = JSON.parse(row.answers || '{}');
  // Samo render komada (try-on ima kupčevu fotografiju, ne ide radniku).
  const r = await env.DB.prepare(`SELECT image_key FROM renders WHERE lead_id = ? AND status = 'ok' AND image_key IS NOT NULL AND COALESCE(kind, '') != 'tryon' ORDER BY created_at DESC LIMIT 1`).bind(leadId).first();
  const order = {
    no: row.order_no, stage: parseOrder(row.order_data).stage, piece: pieceName(a), details: leadDetails(form, a).slice(0, 20),
    vision: conf.cfg.prod.vision ? a.vision || '' : '', renderUrl: r?.image_key ? `${origin}/media/${r.image_key}` : '',
  };
  try {
    const done = await ghlPushOrder(conf.token, conf.cfg, order, prev, ghlFetch(env));
    delete done.error;
    await env.DB.prepare('UPDATE leads SET ghl_order = ? WHERE id = ?').bind(JSON.stringify(done), leadId).run();
    await logEvent(env, leadId, 'ghl_order_sent', { no: row.order_no });
    return done;
  } catch (e) {
    const next = { ...prev, error: String(e.message).slice(0, 200), tries: (prev.tries || 0) + 1, at: Date.now() };
    await env.DB.prepare('UPDATE leads SET ghl_order = ? WHERE id = ?').bind(JSON.stringify(next), leadId).run();
    await ghlNote(env, row.client_id, false, e.message);
    throw e;
  }
}
// Zlatar pomjerio fazu u portalu: kartica na tabli ide za njom.
async function ghlOrderStageChange(env, client, leadId, stage) {
  const conf = await ghlConfig(env, client);
  if (!conf || !prodReady(conf.cfg.prod)) return;
  const row = await env.DB.prepare('SELECT ghl_order FROM leads WHERE id = ?').bind(leadId).first();
  const sync = parseJson(row?.ghl_order);
  if (!sync.oppId) { await ghlSyncOrder(env, leadId); return; }
  if (await ghlPushOrderStage(conf.token, conf.cfg, sync, stage, ghlFetch(env))) {
    await env.DB.prepare(`UPDATE leads SET ghl_order = json_set(ghl_order, '$.stage', ?) WHERE id = ?`).bind(stage, leadId).run();
  }
}
// Radnik pomjerio karticu u GHL-u: faza u portalu (i na stranici praćenja kupca) ide za njom.
// Poredi se sa zadnjom usklađenom fazom, ne sa portalom: ako slanje iz portala nije uspjelo, portal ostaje noviji.
async function ghlOrderPoll(env, row) {
  const conf = await ghlConfig(env, { id: row.client_id, data: row.client_data });
  if (!conf || !prodReady(conf.cfg.prod)) return;
  const sync = parseJson(row.ghl_order);
  const now = Date.now();
  let idx = null;
  try { idx = await ghlReadOrderStage(conf.token, conf.cfg, sync, ghlFetch(env)); } catch (e) { console.error('ghl order poll', row.id, e.message); }
  if (idx != null && idx !== sync.stage) {
    const before = parseOrder(row.order_data).stage;
    const next = nextOrder(row.order_data, { stage: idx }, now);
    await env.DB.prepare(`UPDATE leads SET order_data = ?, ghl_order = json_set(ghl_order, '$.stage', ?, '$.polledAt', ?) WHERE id = ?`).bind(JSON.stringify(next), idx, now, row.id).run();
    if (next.stage !== before) await logEvent(env, row.id, 'order_stage', { from: ORDER_STAGES[before].key, to: ORDER_STAGES[next.stage].key, by: 'ghl' });
  } else {
    await env.DB.prepare(`UPDATE leads SET ghl_order = json_set(ghl_order, '$.polledAt', ?) WHERE id = ?`).bind(now, row.id).run();
  }
}
// Već poslati leadovi dobijaju ID u imenu opportunity-ja (District 25.11.2026: "update the ones we already sent").
async function ghlRenameSent(env, row) {
  const conf = await ghlConfig(env, { id: row.client_id, data: row.client_data });
  if (!conf) return;
  const sync = parseJson(row.ghl);
  const ref = leadRef(row.lead_no);
  if (!sync.oppId || !ref) return;
  const a = parseJson(row.answers);
  try {
    await ghlRenameOpp(conf.token, sync.oppId, oppName({ ref, name: row.name, piece: pieceName(a) }), ghlFetch(env));
    await env.DB.prepare(`UPDATE leads SET ghl = json_set(ghl, '$.ref', ?) WHERE id = ?`).bind(ref, row.id).run();
  } catch (e) {
    // Obrisan opportunity u GHL-u (404) se ne pokušava ponovo; ostalo ide u sljedećem krugu.
    if (e.status === 404) await env.DB.prepare(`UPDATE leads SET ghl = json_set(ghl, '$.ref', 'missing') WHERE id = ?`).bind(row.id).run();
    console.error('ghl rename', row.id, e.message);
  }
}

async function ghlSweep(env) {
  const rows = (await env.DB.prepare(`SELECT l.id FROM leads l JOIN forms f ON f.id = l.form_id JOIN clients c ON c.id = f.client_id
      WHERE json_extract(c.data, '$.ghl.enabled') = 1 AND l.created_at > ? AND l.created_at < ? AND l.created_at >= COALESCE(json_extract(c.data, '$.ghl.enabledAt'), 0)
        AND (l.ghl IS NULL OR (json_extract(l.ghl, '$.error') IS NOT NULL AND COALESCE(json_extract(l.ghl, '$.tries'), 0) < ${GHL_RETRY}))
      ORDER BY l.created_at LIMIT 8`).bind(Math.max(Date.now() - 864e5, 0), Date.now() - 2 * 60_000).all()).results;
  for (const r of rows) await ghlSyncLead(env, r.id).catch(() => null);
  // Slanje unazad (Ognjen 24.11.2026: "da u CRM uvezemo sve"): kad radnja uključi "existing leads", svi aktivni leadovi
  // koji još nisu u GHL-u idu redom od najstarijeg, 12 po krugu (arhivirani nikad).
  const old = (await env.DB.prepare(`SELECT l.id FROM leads l JOIN forms f ON f.id = l.form_id JOIN clients c ON c.id = f.client_id
      WHERE json_extract(c.data, '$.ghl.enabled') = 1 AND (json_extract(c.data, '$.ghl.backfill') = 1 OR json_extract(l.ghl, '$.error') IS NOT NULL) AND l.archived_at IS NULL AND l.created_at < ?
        AND (l.ghl IS NULL OR (json_extract(l.ghl, '$.error') IS NOT NULL AND COALESCE(json_extract(l.ghl, '$.tries'), 0) < ${GHL_RETRY}))
      ORDER BY l.created_at LIMIT 12`).bind(Date.now() - 2 * 60_000).all()).results;
  for (const r of old) await ghlSyncLead(env, r.id).catch(() => null);
  const JOIN = `FROM leads l JOIN forms f ON f.id = l.form_id JOIN clients c ON c.id = f.client_id WHERE json_extract(c.data, '$.ghl.enabled') = 1`;
  // ID leada u imenu već poslatih opportunity-ja, 20 po krugu.
  const ren = (await env.DB.prepare(`SELECT l.id, l.name, l.answers, l.lead_no, l.ghl, c.id AS client_id, c.data AS client_data ${JOIN}
      AND json_extract(l.ghl, '$.oppId') IS NOT NULL AND json_extract(l.ghl, '$.ref') IS NULL AND l.lead_no IS NOT NULL ORDER BY l.created_at LIMIT 20`).all()).results;
  for (const r of ren) await ghlRenameSent(env, r).catch(() => null);
  // Narudžbe na proizvodnu tablu (nove i Won od ranije), 10 po krugu.
  const ord = (await env.DB.prepare(`SELECT l.id ${JOIN} AND json_extract(c.data, '$.ghl.prod.enabled') = 1 AND l.order_no IS NOT NULL AND l.archived_at IS NULL
      AND (l.ghl_order IS NULL OR (json_extract(l.ghl_order, '$.oppId') IS NULL AND COALESCE(json_extract(l.ghl_order, '$.tries'), 0) < ${GHL_RETRY}))
      ORDER BY l.created_at LIMIT 10`).all()).results;
  for (const r of ord) await ghlSyncOrder(env, r.id).catch(() => null);
  // Faze sa table: narudžbe koje nisu gotove, i gotove još 3 dana (radnik može vratiti karticu), najduže neprovjerene prve.
  const poll = (await env.DB.prepare(`SELECT l.id, l.order_data, l.ghl_order, c.id AS client_id, c.data AS client_data ${JOIN} AND json_extract(c.data, '$.ghl.prod.enabled') = 1
      AND json_extract(l.ghl_order, '$.oppId') IS NOT NULL AND l.archived_at IS NULL
      AND (COALESCE(json_extract(l.order_data, '$.stage'), 0) < ${LAST_STAGE} OR COALESCE(json_extract(l.order_data, '$.updatedAt'), 0) > ?)
      ORDER BY COALESCE(json_extract(l.ghl_order, '$.polledAt'), 0) LIMIT 25`).bind(Date.now() - 3 * 864e5).all()).results;
  for (const r of poll) await ghlOrderPoll(env, r).catch(() => null);
}
// ---------- Tab Workflows u portalu (28.11.2026) ----------
const WF_TTL = 10 * 60_000;
// Lista workflowa iz GHL-a (View Workflows), keš 10 min u clients.data.ghl.wf; greška ne ruši ništa.
async function refreshWf(env, client, d) {
  const g = d.ghl || {};
  if (g.wf?.at && Date.now() - g.wf.at < WF_TTL) return g.wf;
  const conf = await ghlConfig(env, client);
  if (!conf) return g.wf || null;
  let wf;
  try {
    const list = await Promise.race([ghlWorkflows(conf.token, g.locationId, ghlFetch(env)), new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('timeout'), { status: 0 })), 3000))]);
    wf = { at: Date.now(), list: list.slice(0, 300), err: null };
  } catch (e) {
    if (e.message === 'timeout') return g.wf || null;
    wf = { at: Date.now(), list: g.wf?.list || [], err: e.status === 401 || e.status === 403 ? 'missing' : 'error' };
  }
  await env.DB.prepare(`UPDATE clients SET data = json_set(COALESCE(data, '{}'), '$.ghl.wf', json(?)) WHERE id = ?`).bind(JSON.stringify(wf), client.id).run().catch(() => {});
  return wf;
}

// Kartica Connections (28.11.2026): telefonski brojevi i Meet na kalendaru iz GHL-a, keš 10 min u clients.data.ghl.conn.
// Svaki dio ima svoju grešku: 401/403 = 'missing' (fali dozvola), ostalo 'error'; greška ne ruši tab.
async function refreshConn(env, client, d) {
  const g = d.ghl || {};
  if (g.conn?.at && Date.now() - g.conn.at < WF_TTL) return g.conn;
  const conf = await ghlConfig(env, client);
  if (!conf) return g.conn || null;
  const f = ghlFetch(env);
  const errOf = (e) => (e.status === 401 || e.status === 403 ? 'missing' : 'error');
  const run = async () => {
    const [ph, mt] = await Promise.all([
      ghlPhoneNumbers(conf.token, g.locationId, f).then((list) => ({ list, err: null }), (e) => ({ list: g.conn?.phones?.list || [], err: errOf(e) })),
      g.calendars?.online ? ghlCalendarMeet(conf.token, g.calendars.online, f).then((set) => ({ set, err: null }), (e) => ({ set: null, err: errOf(e) })) : { set: null, err: null },
    ]);
    return { at: Date.now(), phones: ph, meet: mt };
  };
  let conn;
  try { conn = await Promise.race([run(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 3000))]); }
  catch { return g.conn || null; }
  await env.DB.prepare(`UPDATE clients SET data = json_set(COALESCE(data, '{}'), '$.ghl.conn', json(?)) WHERE id = ?`).bind(JSON.stringify(conn), client.id).run().catch(() => {});
  return conn;
}
const prettyPhone = (n) => { const m = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(n || ''); return m ? `+1 ${m[1]} ${m[2]} ${m[3]}` : n || ''; };
// Redovi kartice Connections. Pravilo: "ok" samo uz dokaz; što GHL API ne otkriva je "manual" sa uputom gdje provjeriti.
async function connectionsView(env, client, d, { ghlConnected, ghlOn, conn, st, now }) {
  const g = d.ghl || {};
  const q = d.quo || {};
  const kinds = bookingSettings(d.booking).kinds;
  const rows = [];
  const add = (key, label, state, value, detail, at = null) => rows.push({ key, label, state, value: value || '', detail: detail || '', at });
  // GoHighLevel
  const gErr = g.lastError && g.lastError.at > now - 864e5 && g.lastError.at > (Number(g.lastOk) || 0) ? g.lastError : null;
  if (!ghlConnected) add('ghl', 'GoHighLevel', 'off', '', 'Not connected. Connect your sub-account in Forms, then GoHighLevel.');
  else if (gErr) add('ghl', 'GoHighLevel', 'bad', '', `The last call to GoHighLevel failed: ${gErr.msg || 'unknown error'}`, gErr.at);
  else if (!g.enabled) add('ghl', 'GoHighLevel', 'warn', '', 'The token is saved but the connection is turned off in Forms, then GoHighLevel.');
  else add('ghl', 'GoHighLevel', 'ok', '', 'Connected. Leads, appointments and workflow tags go to your sub-account.', Number(g.lastOk) || null);
  // Telefon u GHL-u
  if (!ghlOn) add('phone', 'Phone number in GoHighLevel', 'off', '', 'Connect GoHighLevel first.');
  else if (!conn?.phones) add('phone', 'Phone number in GoHighLevel', 'manual', '', 'Not checked yet. Check Settings → Phone Numbers in GoHighLevel.');
  else if (conn.phones.err === 'missing') add('phone', 'Phone number in GoHighLevel', 'warn', '', 'Add the View Phone Numbers scope to your token so we can see your number. Or check Settings → Phone Numbers in GoHighLevel.');
  else if (conn.phones.err) add('phone', 'Phone number in GoHighLevel', 'warn', '', 'GoHighLevel did not answer. Check Settings → Phone Numbers in GoHighLevel.');
  else if (!conn.phones.list.length) add('phone', 'Phone number in GoHighLevel', 'warn', '', "No number yet. Buy one or port Quo's number in Settings → Phone Numbers.");
  else {
    const list = conn.phones.list;
    const main = list.find((n) => n.sms && n.isDefault) || list.find((n) => n.sms) || list.find((n) => n.isDefault) || list[0];
    const more = list.length - 1;
    if (main.sms) add('phone', 'Phone number in GoHighLevel', 'ok', prettyPhone(main.number), `${main.voice ? 'Texts and calls' : 'Texts'}${more ? `, +${more} more` : ''}.`, conn.at);
    else add('phone', 'Phone number in GoHighLevel', 'warn', prettyPhone(main.number), 'This number cannot send texts. Check Settings → Phone Numbers in GoHighLevel.', conn.at);
  }
  // A2P
  const quoText = st.texts === 'quo' && !!(q.key && (q.fromId || q.from));
  const a2pErr = q.lastError && /A2P|0206400/i.test(q.lastError.msg || '') ? q.lastError : null;
  const qDelivered = quoText ? await env.DB.prepare(`SELECT MAX(acked_at) AS at FROM ghl_events WHERE client_id = ? AND channel = 'quo' AND status = 'sent' AND acked_at IS NOT NULL AND acked_at > ?`).bind(client.id, now - 30 * 864e5).first() : null;
  const A2P_HELP = 'Not visible through the GoHighLevel API. Check Settings → Phone Numbers → Trust Center: Brand and Campaign should be Approved.';
  if (a2pErr) add('a2p', 'Text registration (A2P 10DLC)', 'bad', '', `Quo reported: ${a2pErr.msg}. Texts are blocked until the registration is approved.`, a2pErr.at);
  else if (quoText && qDelivered?.at) add('a2p', 'Text registration (A2P 10DLC)', 'ok', '', 'Quo texts are delivering.', qDelivered.at);
  else add('a2p', 'Text registration (A2P 10DLC)', 'manual', '', A2P_HELP);
  // Termini u GHL kalendaru: dokaz iz tabele appointments (zadnjih 60 dana)
  const appts = (await env.DB.prepare(`SELECT kind, via, created_at, json_extract(ghl, '$.eventId') AS eventId, json_extract(ghl, '$.error') AS err, json_extract(ghl, '$.meet') AS meet, json_extract(ghl, '$.meetMissing') AS mm, json_extract(ghl, '$.at') AS syncAt
    FROM appointments WHERE client_id = ? AND created_at > ? AND ghl IS NOT NULL ORDER BY created_at DESC LIMIT 200`).bind(client.id, now - 60 * 864e5).all()).results;
  const SYNC_NOTE = ' Two-way sync with Google Calendar is set in GoHighLevel (Settings → Calendars → Connections) and is not visible through the API.';
  const lastTry = appts.find((a) => a.eventId || a.err);
  const picked = Object.values(g.calendars || {}).some(Boolean);
  if (!ghlOn) add('calendar', 'Google Calendar', 'off', '', `Connect GoHighLevel first.${SYNC_NOTE}`);
  else if (lastTry?.err) add('calendar', 'Google Calendar', 'bad', '', `The last booking did not reach your GoHighLevel calendar: ${String(lastTry.err).slice(0, 160)}${SYNC_NOTE}`, lastTry.syncAt || lastTry.created_at);
  else if (lastTry) add('calendar', 'Google Calendar', 'ok', '', `Bookings reach your GoHighLevel calendar.${SYNC_NOTE}`, lastTry.syncAt || lastTry.created_at);
  else if (picked) add('calendar', 'Google Calendar', 'warn', '', `Calendars are chosen, no booking has reached them yet. Confirmed with the first booking.${SYNC_NOTE}`);
  else add('calendar', 'Google Calendar', 'off', '', `Pick calendars in Forms → GoHighLevel.${SYNC_NOTE}`);
  // Google Meet
  const lastMeet = appts.find((a) => a.kind === 'online' && a.via === 'video' && (a.meet || a.mm));
  if (!ghlOn) add('meet', 'Google Meet', 'off', '', 'Connect GoHighLevel first.');
  else if (kinds.online.meet !== true) add('meet', 'Google Meet', 'off', '', 'Meet links are turned off in Bookings.');
  else if (lastMeet?.mm && !lastMeet.meet) add('meet', 'Google Meet', 'bad', '', 'GoHighLevel did not create a Meet link. Connect Google in Settings → Integrations and set the calendar\'s meeting location to Google Meet.', lastMeet.syncAt || lastMeet.created_at);
  else if (lastMeet) add('meet', 'Google Meet', 'ok', '', 'Meet links are being created. This also shows Google is connected in GoHighLevel.', lastMeet.syncAt || lastMeet.created_at);
  else if (!g.calendars?.online) add('meet', 'Google Meet', 'off', '', 'Pick an online calendar in Forms → GoHighLevel.');
  else if (conn?.meet?.set === true) add('meet', 'Google Meet', 'warn', '', 'Set on the calendar. Confirmed with the first video booking.');
  else if (conn?.meet?.set === false) add('meet', 'Google Meet', 'warn', '', 'Set the meeting location of your online calendar to Google Meet.');
  else add('meet', 'Google Meet', 'warn', '', conn?.meet?.err === 'missing' ? 'We cannot read the calendar. Check that its meeting location is Google Meet.' : 'Not checked yet. Confirmed with the first video booking.');
  // Provjera isporuke (29.11.2026): vidi se samo kad je poznato radi li ili fale dozvole.
  if (ghlOn && g.convScope === 'missing') add('delivery', 'Delivery checks', 'warn', '', 'Add the View Conversations and View Conversation Messages scopes to your token to see whether GoHighLevel texts and emails were delivered.', Number(g.convScopeAt) || null);
  else if (ghlOn && g.convScope === 'ok') add('delivery', 'Delivery checks', 'ok', '', 'We read your GoHighLevel conversations to see whether texts and emails were delivered or failed.', Number(g.convScopeAt) || null);
  // Gmail: GHL API ga ne otkriva
  add('gmail', 'Gmail', 'manual', '', 'Not visible through the GoHighLevel API. Check Settings → Email Services (or Conversations → Email): Gmail / Google Workspace should show Connected.');
  // Quo
  const QUO_APP = ' The Quo app inside GoHighLevel (call and text sync) is not visible through the API.';
  if (!q.key) add('quo', 'Quo', 'off', '', `Optional: texts from your Quo number until it is ported.${QUO_APP}`);
  else if (q.lastError) add('quo', 'Quo', 'bad', q.from || '', `${q.lastError.msg || 'The last text failed.'}${QUO_APP}`, q.lastError.at);
  else if (!(q.fromId || q.from)) add('quo', 'Quo', 'warn', '', `Connected, but no number is chosen yet.${QUO_APP}`);
  else if (!q.webhookId) add('quo', 'Quo', 'warn', q.from || '', `Number chosen, but replies and delivery receipts are off.${QUO_APP}`);
  else add('quo', 'Quo', 'ok', q.from || '', `Connected, number chosen, replies and delivery receipts on.${QUO_APP}`, Number(q.lastOk) || null);
  return rows;
}

// ---------- Zdravlje isporuke (29.11.2026) ----------
// "Delivered by GHL" je značilo samo da je workflow krenuo (ack je na početku). Ovdje se čuva i pokazuje šta je stvarno stiglo:
// razgovor kontakta u GHL-u (cron), Quo webhook, i šta je bez potvrde. Sve je izvedeno iz ghl_events (kolona delivery).
const ATTN_MS = 7 * 864e5;
const GROUP_ORDER = { failed: 0, noack: 1, ghl_bad: 2, quo: 3, scope: 4 };
// Stanje jednog reda istorije: { kind, key, text, reason, fix } ili null kad je sve uredu / još čeka.
function rowHealth(r, dl, now, quoReady = false) {
  const quo = r.channel === 'quo';
  const bad = badOf(dl);
  if (r.status === 'failed') {
    const reason = r.error || (bad.length ? ghlBadReason(dl) : 'The message did not go out.');
    // 4.12.2026: šta greška znači i zašto nije stiglo, običnim riječima (samo za tekst kupcu, ne za grešku taga u GHL-u)
    const ex = quo ? explainReason('sms', bad.includes('sms') ? dl.sms.error || r.error : r.error) : null;
    if (ex) return { kind: 'failed', key: 'failed', text: `Text failed: ${ex.short}`, short: ex.short, reason: ex.why, fix: ex.fix || fixFor('carrier', reason) };
    return { kind: 'failed', key: 'failed', text: quo && bad.includes('sms') ? 'Text failed' : 'Failed', reason, fix: fixFor(bad.length ? 'carrier' : 'failed', reason) };
  }
  if (r.status !== 'sent') return null;
  if (bad.length) {
    const reason = ghlBadReason(dl);
    // GHL nema broj za SMS: kad je Quo spreman, rješenje je dugme "Send text via Quo"; inače stari tekst (switch to Quo ili kupi broj).
    const fix = noNumberSms(dl) && quoReady ? FIX_QUO_RESEND : fixFor(bad.includes('sms') ? 'ghl_sms' : 'ghl_email', reason);
    if (!noNumberSms(dl)) {
      const exs = bad.map((k) => [k, explainReason(k, dl[k].error)]).filter(([, e]) => e);
      if (exs.length) {
        const shorts = exs.map(([k, e]) => `${k === 'sms' ? 'text' : 'email'}, ${e.short}`);
        const text = exs.length === bad.length && exs.length === 1 ? `${exs[0][0] === 'sms' ? 'Text' : 'Email'} not delivered: ${exs[0][1].short}` : `Not delivered: ${shorts.join(' · ')}`;
        const rest = bad.filter((k) => !exs.some(([x]) => x === k)).map((k) => ghlBadReason({ [k]: dl[k] })).join(' ');
        return { kind: 'ghl_bad', key: 'failed', text, short: exs[0][1].short, reason: [...exs.map(([, e]) => e.why), rest].filter(Boolean).join(' '), fix: bad.length === 2 ? 'Neither the text nor the email reached the customer. Call them, and check the phone number and email on the lead.' : exs.map(([, e]) => e.fix).filter(Boolean).join(' ') || fix };
      }
    }
    // nepoznata greška sa tekstom: ne nagađati "nema broja" (to važi samo kad GHL ne kaže ništa)
    const odd = bad.includes('sms') && !noNumberSms(dl) && String(dl.sms.error || '').trim();
    return { kind: 'ghl_bad', key: 'failed', text: ghlBadText(dl), reason, fix: odd ? 'Call or email the customer. If many texts fail like this, check the sending number in GoHighLevel (Settings → Phone Numbers).' : fix };
  }
  if (!quo && !r.acked_at && now - r.at > NOACK_MS) return { kind: 'noack', key: 'noack', text: 'No confirmation from GHL', reason: NOACK_REASON, fix: noAckFix(r.tag || '') };
  return null;
}
// Natpis u istoriji: stvarna isporuka kad je poznata, inače šta se zna.
function rowShow(r, dl, now) {
  const h = rowHealth(r, dl, now);
  if (h) return { key: h.key, text: h.text };
  if (r.status !== 'sent') return null;
  if (r.channel === 'quo') return r.acked_at ? { key: 'delivered', text: 'Delivered' } : { key: 'sent', text: 'Sent' };
  const ok = (k) => dl?.[k] && ['delivered', 'read', 'opened', 'clicked'].includes(dl[k].status);
  if (ok('sms') && ok('email')) return { key: 'delivered', text: 'Delivered' };
  if (ok('email')) return { key: 'delivered', text: 'Email delivered' };
  if (ok('sms')) return { key: 'delivered', text: 'Text delivered' };
  if (dl?.sms?.status === 'opt_out') return { key: 'skipped', text: 'Text blocked: opted out' };
  // GHL za mejl često ostane na "sent" (bez potvrde isporuke): to je i dalje više od "Ran in GHL" (29.11.2026).
  // "unknown": poruka postoji u GHL razgovoru (GHL ju je poslao), samo bez poznatog stanja isporuke.
  const sentish = (k) => dl?.[k] && ['sent', 'pending', 'queued', 'scheduled', 'unknown'].includes(dl[k].status);
  if (sentish('sms') && sentish('email')) return { key: 'sent', text: 'Text and email sent' };
  if (sentish('email')) return { key: 'sent', text: 'Email sent' };
  if (sentish('sms')) return { key: 'sent', text: 'Text sent' };
  if (dl?.none) return { key: 'ran', text: 'Ran, no message found' };
  if (r.acked_at) return { key: 'ran', text: now - r.at < 2 * 3600_000 ? 'Ran in GHL · checking' : 'Ran in GHL' };
  return { key: 'sent', text: 'Sent to GHL' };
}
// Vremenska linija reda: poslano, potvrda, stvarna isporuka (svaki korak { label, at, s: ok | bad | warn | wait }).
function rowTimeline(r, dl, now, by) {
  const tl = [];
  const add = (label, at, s) => tl.push({ label, at: at || null, s });
  const age = now - r.at;
  if (r.ev === 'quote_ready') add(by === 'auto' ? 'Sent automatically' : 'Approved by you', r.at, 'ok');
  if (r.channel === 'quo') {
    if (r.status === 'failed' && !r.ext_id) add('Quo did not accept the text', r.at, 'bad');
    else add('Sent from Quo', r.at, 'ok');
    if (r.acked_at) add('Delivered', r.acked_at, 'ok');
    else if (r.status === 'failed' && r.ext_id) add(`Not delivered${dl?.sms?.error ? `: ${dl.sms.error.replace(/\.$/, '')}` : ''}`, dl?.sms?.at || r.at, 'bad');
    else if (r.status === 'sent') add('Waiting for the delivery receipt', null, 'wait');
    return tl;
  }
  if (r.status === 'failed') { add('Could not send the tag to GHL', r.at, 'bad'); return tl; }
  if (r.status !== 'sent') return tl;
  add('Tag sent to GHL', r.at, 'ok');
  if (r.acked_at) add('GHL workflow ran', r.acked_at, 'ok');
  else if (age > NOACK_MS) add('No confirmation from GHL', null, 'warn');
  else add('Waiting for the GHL workflow', null, 'wait');
  const w = { delivered: 'delivered', read: 'delivered', opened: 'delivered', clicked: 'delivered', failed: 'failed', undelivered: 'not delivered', bounced: 'bounced', pending: 'sent, not confirmed yet', sent: 'sent, not confirmed yet', queued: 'sent, not confirmed yet', scheduled: 'scheduled', opt_out: 'blocked, customer opted out', unknown: 'sent, not confirmed yet' };
  for (const [k, name] of [['email', 'Email'], ['sms', 'Text']]) {
    const x = dl?.[k];
    if (!x) continue;
    const bad = ['failed', 'undelivered', 'bounced'].includes(x.status);
    const err = k === 'sms' && noNumberSms(dl) ? 'GoHighLevel has no phone number for texts' : x.error;
    const label = `${name} ${w[x.status] || 'status unknown'}${bad && err ? `: ${err.replace(/^(Text|Email): /, '').replace(/\.$/, '')}` : ''}`;
    add(label, x.at, bad ? 'bad' : ['delivered', 'read', 'opened', 'clicked'].includes(x.status) ? 'ok' : 'wait');
  }
  if (dl?.none) add('No text or email found in GoHighLevel', null, 'wait');
  else if (!dl?.sms && !dl?.email && age > CHECK_FROM_MS) add('Checking delivery', null, 'wait');
  if (Number(dl?.checkedAt) && !dl?.final) add(`Last checked with GoHighLevel`, Number(dl.checkedAt), 'wait');
  if (dl?.resentVia?.channel === 'quo' && !dl.resentVia.pending) add('Text sent again through Quo', dl.resentVia.at, 'ok');
  return tl;
}
// Šta zlatar može uraditi: samo kad ništa nije stiglo do kupca (Quo odbio ili tag nije prošao), ne za neisporuku iznutra.
const canRetryRow = (r, dl) => r.status === 'failed' && r.ev !== 'test' && !badOf(dl).length;

// "Send text via Quo": GHL SMS je pao, Quo je spreman. Vraća null (može) ili { status, error } sa razlogom zašto ne.
const quoReadyOf = (q) => !!(q?.key && (q.fromId || q.from));
function resendBlock(r, dl, { quoReady, phone, consent, optedOut }) {
  if (r.channel === 'quo' || r.status !== 'sent' || r.ev === 'test' || !r.lead_id || !['failed', 'undelivered'].includes(dl?.sms?.status)) return { status: 400, error: 'Only a text that GoHighLevel could not deliver can be sent through Quo.' };
  if (dl.resentVia) return { status: 409, error: 'Already sent through Quo.' };
  if (!quoReady) return { status: 400, error: 'Connect Quo and pick your number first.' };
  if (!DEFAULT_TEMPLATES[r.ev]) return { status: 400, error: 'This step has no text message.' };
  const to = toE164(phone);
  if (!to) return { status: 400, error: 'This customer has no valid phone number.' };
  const c = consent && typeof consent === 'object' ? consent : {};
  if (STEP_INFO[r.ev]?.mkt ? !c.mkt : !c.sms) return { status: 400, error: 'This customer did not agree to texts, so nothing was sent.' };
  if (optedOut) return { status: 400, error: 'This customer opted out of texts, so nothing was sent.' };
  return null;
}
const optoutSet = async (env, clientId) => new Set((await env.DB.prepare('SELECT phone FROM sms_optouts WHERE client_id = ?').bind(clientId).all()).results.map((x) => x.phone));

// Stavke za karticu Needs attention (zadnjih 7 dana, bez odbačenih), grupisane po vrsti, najnovije prvo.
async function attentionOf(env, client, d, now) {
  const st = autoOf(d);
  const g = d.ghl || {};
  const q = d.quo || {};
  const dismissed = new Set(st.dismissed);
  const rows = (await env.DB.prepare(`SELECT e.id, e.ev, e.tag, e.at, e.status, e.error, e.channel, e.target, e.acked_at, e.ext_id, e.tries, e.delivery, e.lead_id, l.name, l.email, l.lead_no, l.phone, l.consent
      FROM ghl_events e LEFT JOIN leads l ON l.id = e.lead_id
      WHERE e.client_id = ? AND e.at > ? AND e.ev != 'test' AND (e.status = 'failed' OR (e.status = 'sent' AND ((COALESCE(e.channel, 'ghl') = 'ghl' AND e.acked_at IS NULL AND e.at < ?) OR e.delivery IS NOT NULL)))
        AND NOT (e.status = 'failed' AND EXISTS (SELECT 1 FROM ghl_events x WHERE x.client_id = e.client_id AND x.lead_id = e.lead_id AND x.ev = e.ev AND COALESCE(x.appt_id, '') = COALESCE(e.appt_id, '') AND x.status = 'sent' AND x.at > e.at))
      ORDER BY e.at DESC LIMIT 300`).bind(client.id, now - ATTN_MS, now - NOACK_MS).all()).results;
  const items = [];
  const quoReady = quoReadyOf(q);
  const opt = quoReady ? await optoutSet(env, client.id) : new Set();
  // Zadnji uspješan SMS preko Quo-a po leadu (30.11.2026): GHL SMS koji je pao je riješen ako je kupac POSLIJE toga
  // dobio bilo koji SMS preko Quo-a (npr. "Not opened" sa linkom), pa stavka sama nestaje.
  const lastQuo = new Map((await env.DB.prepare(`SELECT lead_id, MAX(at) AS at FROM ghl_events WHERE client_id = ? AND channel = 'quo' AND status = 'sent' AND lead_id IS NOT NULL AND at > ? GROUP BY lead_id`)
    .bind(client.id, now - ATTN_MS - 864e5).all()).results.map((x) => [x.lead_id, Number(x.at) || 0]));
  for (const r of rows) {
    if (dismissed.has(r.id)) continue;
    const dl = parseDelivery(r.delivery);
    if (dl.resentVia) continue; // poslano ponovo preko Quo-a: više ne traži pažnju
    const badK = badOf(dl);
    if (r.channel !== 'quo' && badK.length && badK.every((k) => k === 'sms') && (lastQuo.get(r.lead_id) || 0) > r.at) continue;
    const h = rowHealth(r, dl, now, quoReady);
    if (!h) continue;
    const canResend = !resendBlock(r, dl, { quoReady, phone: r.phone, consent: parseJson(r.consent), optedOut: opt.has(toE164(r.phone)) });
    items.push({
      id: r.id, kind: h.kind, rowId: r.id, name: r.name || '', email: r.email || '', ref: leadRef(r.lead_no), step: STEP_INFO[r.ev]?.name || r.ev, ev: r.ev,
      channel: r.channel === 'quo' ? 'quo' : 'ghl', at: r.at, title: h.kind === 'failed' && !badOf(dl).length ? (r.channel === 'quo' ? (h.short ? `Text not sent: ${h.short}` : 'Text not sent') : 'Could not send to GHL') : h.text, reason: h.reason, fix: h.fix, canRetry: canRetryRow(r, dl), canResend,
    });
  }
  const ghlOn = g.enabled === true && !!g.token && !!g.locationId;
  if (q.key && q.lastError && Number(q.lastError.at) > now - ATTN_MS && Number(q.lastError.at) > (Number(q.lastOk) || 0) && !dismissed.has(`quo:${q.lastError.at}`)) {
    items.push({ id: `quo:${q.lastError.at}`, kind: 'quo', name: '', email: '', step: 'Quo connection', channel: 'quo', at: Number(q.lastError.at), title: 'Quo reported a problem', reason: String(q.lastError.msg || 'The last text failed.'), fix: fixFor('quo', q.lastError.msg), canRetry: false });
  }
  if (q.key && q.webhookError && !dismissed.has('quohook')) {
    items.push({ id: 'quohook', kind: 'quo', name: '', email: '', step: 'Quo connection', channel: 'quo', at: Number(q.lastError?.at) || now, title: 'Quo replies and delivery receipts are off', reason: String(q.webhookError).slice(0, 200), fix: 'Open "Where texts are sent from" below and press Try again next to Replies and delivery.', canRetry: false });
  }
  if (ghlOn && g.convScope === 'missing' && !dismissed.has('scope:ghl')) {
    items.push({ id: 'scope:ghl', kind: 'scope', name: '', email: '', step: 'GoHighLevel', channel: 'ghl', at: Number(g.convScopeAt) || now, title: 'Delivery checks are off', reason: 'Add the View Conversations and View Conversation Messages scopes to your token to see whether GoHighLevel texts and emails were delivered.', fix: fixFor('scope'), canRetry: false });
  }
  items.sort((a, b) => GROUP_ORDER[a.kind] - GROUP_ORDER[b.kind] || b.at - a.at);
  return items.slice(0, 100);
}

// Cron: za GHL redove (poslan tag) iz zadnjih 48 h kojima isporuka nije konačna, pogleda razgovor kontakta u GHL-u i upiše
// status SMS-a i mejla. Najviše 25 po prolazu. Bez dozvola (401/403): clients.data.ghl.convScope = 'missing', provjera tog klijenta pauzira 1 h.
const DELIVERY_MAX = 25;
async function deliverySweep(env, now = Date.now()) {
  const cand = (await env.DB.prepare(`SELECT e.id, e.client_id, e.ev, e.at, e.delivery, COALESCE(json_extract(l.ghl, '$.contactId'), json_extract(a.ghl, '$.contactId')) AS cid
      FROM ghl_events e LEFT JOIN leads l ON l.id = e.lead_id LEFT JOIN appointments a ON a.id = e.appt_id
      WHERE e.status = 'sent' AND COALESCE(e.channel, 'ghl') = 'ghl' AND e.ev != 'test' AND e.at > ? AND e.at < ? AND (e.delivery IS NULL OR COALESCE(json_extract(e.delivery, '$.final'), 0) != 1)
      ORDER BY e.at LIMIT 200`).bind(now - CHECK_MAX_AGE, now - CHECK_FROM_MS).all()).results;
  const due = cand.filter((r) => {
    if (!DEFAULT_TEMPLATES[r.ev] && !STEP_CONTENT[r.ev]?.email) return false;
    const dl = parseDelivery(r.delivery);
    return !dl.checkedAt || now - dl.checkedAt >= (now - r.at < CHECK_WINDOW_AFTER + 10 * 60_000 ? 4 * 60_000 : 30 * 60_000);
  }).slice(0, DELIVERY_MAX);
  if (!due.length) return;
  const byClient = new Map();
  for (const r of due) (byClient.get(r.client_id) || byClient.set(r.client_id, []).get(r.client_id)).push(r);
  const f = ghlFetch(env);
  for (const [clientId, list] of byClient) {
    const client = await env.DB.prepare('SELECT id, name, data FROM clients WHERE id = ?').bind(clientId).first();
    if (!client) continue;
    const g = parseJson(client.data).ghl || {};
    if (g.convScope === 'missing' && Number(g.convScopeAt) > now - 3600_000) continue;
    const conf = await ghlConfig(env, client);
    if (!conf) continue;
    const setScope = (v) => env.DB.prepare(`UPDATE clients SET data = json_set(COALESCE(data, '{}'), '$.ghl.convScope', ?, '$.ghl.convScopeAt', ?) WHERE id = ?`).bind(v, now, client.id).run().catch(() => {});
    const cache = new Map();
    const msgsOf = async (cid) => {
      if (!cache.has(cid)) {
        const ids = await ghlConversations(conf.token, conf.cfg.locationId, cid, f);
        const all = [];
        for (const id of ids.slice(0, 2)) all.push(...(await ghlConvMessages(conf.token, id, f)));
        cache.set(cid, all);
      }
      return cache.get(cid);
    };
    let scopeOk = false;
    for (const r of list) {
      const prev = parseDelivery(r.delivery);
      const save = (dl) => env.DB.prepare('UPDATE ghl_events SET delivery = ? WHERE id = ?').bind(JSON.stringify(dl), r.id).run();
      if (!r.cid) { await save({ ...prev, checkedAt: now, final: true, none: true, noContact: true }); continue; }
      try {
        const msgs = await msgsOf(r.cid);
        scopeOk = true;
        const found = pickDelivery(msgs, r.at - CHECK_WINDOW_BEFORE, r.at + CHECK_WINDOW_AFTER);
        await save(mergeDelivery(prev, found, now, r.at));
      } catch (e) {
        if (e.status === 401 || e.status === 403) { await setScope('missing'); scopeOk = false; break; }
        console.error('delivery check', r.id, e.message);
      }
    }
    if (scopeOk && g.convScope !== 'ok') await setScope('ok');
  }
}

// Obavještenje (jednom po redu) kad poruka nije otišla, GHL isporuka padne ili GHL ne potvrdi workflow koji je ranije radio.
// Ide u isti spisak kao ostala obavještenja (lead_events, tip msg_failed); status "notified" je u delivery JSON-u reda.
async function healthSweep(env, now = Date.now(), clientId = null) {
  const rows = (await env.DB.prepare(`SELECT e.id, e.client_id, e.lead_id, e.ev, e.tag, e.at, e.status, e.error, e.channel, e.acked_at, e.tries, e.delivery, c.data AS client_data
      FROM ghl_events e JOIN clients c ON c.id = e.client_id
      WHERE e.at > ? AND e.ev != 'test' AND e.lead_id IS NOT NULL ${clientId ? 'AND e.client_id = ?' : ''}
        AND (e.status = 'failed' OR (e.status = 'sent' AND ((COALESCE(e.channel, 'ghl') = 'ghl' AND e.acked_at IS NULL AND e.at < ?) OR e.delivery IS NOT NULL)))
        AND COALESCE(json_extract(e.delivery, '$.notified'), 0) = 0
      ORDER BY e.at DESC LIMIT 60`).bind(...[now - CHECK_MAX_AGE, ...(clientId ? [clientId] : []), now - NOACK_MS]).all()).results;
  for (const r of rows) {
    const dl = parseDelivery(r.delivery);
    const h = rowHealth(r, dl, now, quoReadyOf(parseJson(r.client_data).quo));
    if (!h) continue;
    const g = parseJson(r.client_data).ghl || {};
    // Poruka koja se još može sama ponoviti (sweep pokušava do 3 puta) čeka; GHL bez potvrde javlja samo ako je taj workflow ranije radio.
    if (h.kind === 'failed' && !(Number(r.tries) >= 3 || r.at < now - 30 * 60_000 || r.ev === 'quote_ready' || badOf(dl).length)) continue;
    if (h.kind === 'noack' && !g.acks?.[r.tag]) continue;
    const bad = badOf(dl);
    const what = r.channel === 'quo' || (bad.length === 1 && bad[0] === 'sms') ? 'Text' : bad.length === 1 && bad[0] === 'email' ? 'Email' : 'Message';
    const verb = h.kind === 'noack' ? 'could not be confirmed' : bad.includes('email') && dl.email.status === 'bounced' && !bad.includes('sms') ? 'bounced' : h.kind === 'failed' && !bad.length ? 'was not sent' : 'was not delivered';
    const why = h.kind === 'noack' ? 'GoHighLevel did not confirm the workflow' : noNumberSms(dl) ? noNumberShort(dl).replace(/\.$/, '') : shortWhy(dl.sms?.code, bad.length ? ghlBadReason(dl) : r.error || '');
    // Ponuda sa SMS-om koji Quo nije isporučio već ima svoje obavještenje (quote_text_failed).
    if (!(r.ev === 'quote_ready' && r.channel === 'quo' && bad.includes('sms'))) await logEvent(env, r.lead_id, 'msg_failed', { what, verb, why, kind: h.kind }, now);
    await env.DB.prepare(`UPDATE ghl_events SET delivery = json_set(COALESCE(delivery, '{}'), '$.notified', 1) WHERE id = ?`).bind(r.id).run();
  }
}

// Retry: samo red sa statusom failed gdje ništa nije stiglo do kupca. Ide postojećim putem slanja (isti tekst, novi pokušaj).
async function retryEvent(env, client, rowId, now = Date.now()) {
  const row = await env.DB.prepare(`SELECT id, lead_id, appt_id, ev, status, delivery, at FROM ghl_events WHERE id = ? AND client_id = ?`).bind(String(rowId || '').slice(0, 200), client.id).first();
  if (!row) return { status: 404, error: 'Not found.' };
  if (row.status !== 'failed' || row.ev === 'test') return { status: 409, error: 'Only a message that failed to send can be tried again.' };
  if (badOf(parseDelivery(row.delivery)).length) return { status: 409, error: 'This message reached the carrier or GoHighLevel and was not delivered. Sending it again would not help. Call the customer instead.' };
  if (!row.lead_id) return { status: 409, error: 'This message has no customer to send to.' };
  const later = await env.DB.prepare(`SELECT 1 AS x FROM ghl_events WHERE client_id = ? AND lead_id = ? AND ev = ? AND status = 'sent' AND at > ? LIMIT 1`).bind(client.id, row.lead_id, row.ev, row.at).first();
  if (later) return { status: 409, error: 'This message was sent again since, so there is nothing to retry.' };
  if (row.ev === 'quote_ready') {
    const r = await sendQuote(env, row.lead_id, { by: 'portal', clientId: client.id, now });
    return r.error ? { status: r.status === 502 ? 502 : 400, error: r.error } : { status: 200 };
  }
  const { d, st, conf, quo } = await quoteChannels(env, client);
  if (!st.on) return { status: 400, error: 'Turn on Automations first.' };
  if (!conf && !quo) return { status: 400, error: 'Connect GoHighLevel or Quo first.' };
  const lead = await env.DB.prepare(`SELECT l.*, f.data AS form_data, c.name AS client_name, c.data AS client_data FROM leads l JOIN forms f ON f.id = l.form_id JOIN clients c ON c.id = f.client_id WHERE l.id = ? AND f.client_id = ?`).bind(row.lead_id, client.id).first();
  if (!lead || lead.archived_at) return { status: 409, error: 'This lead is archived.' };
  const storeTz = bookingSettings(d.booking).tz;
  const appt = row.appt_id ? await env.DB.prepare('SELECT * FROM appointments WHERE id = ?').bind(row.appt_id).first() : null;
  await env.DB.prepare(`UPDATE ghl_events SET tries = 0 WHERE id = ? AND status = 'failed'`).bind(row.id).run();
  const j = { ev: row.ev, key: row.id, at: now, until: now + 3600_000, lead: row.lead_id, ...(appt ? { appt } : {}), tz: validTz(parseJson(lead.page).tz) || storeTz };
  const res = await deliverAuto(env, client, { st, conf, quo, storeTz, pricing: d.pricing || {} }, lead, j, now);
  if (res.status === 'failed') return { status: 502, error: `Could not send: ${res.error}` };
  if (res.status === 'skipped') return { status: 400, error: `Nothing was sent (${res.error}).` };
  if (res.status === 'locked') return { status: 409, error: 'This message is already being sent.' };
  return { status: 200 };
}

// "Send text via Quo": isti SMS koji bi otišao preko Quo-a za taj događaj, za red kojem je GHL SMS pao. Ne šalje tag ni mejl ponovo.
// preview = samo tekst i broj za potvrdu. Novi red u istoriji: id "quo:<originalni id>" (kraj id-a ostaje vrijeme slanja ponude, pa Quo webhook javlja isporuku i na kartici leada).
async function quoResend(env, client, rowId, preview, now = Date.now()) {
  const row = await env.DB.prepare(`SELECT id, lead_id, appt_id, ev, tag, status, channel, delivery, at FROM ghl_events WHERE id = ? AND client_id = ?`).bind(String(rowId || '').slice(0, 300), client.id).first();
  if (!row) return { status: 404, error: 'Not found.' };
  const d = parseJson(client.data);
  const st = autoOf(d);
  const quo = await quoConfig(env, client);
  const dl = parseDelivery(row.delivery);
  const lead = row.lead_id ? await env.DB.prepare(`SELECT l.*, f.data AS form_data, c.name AS client_name, c.data AS client_data FROM leads l JOIN forms f ON f.id = l.form_id JOIN clients c ON c.id = f.client_id WHERE l.id = ? AND f.client_id = ?`).bind(row.lead_id, client.id).first() : null;
  if (!lead) return { status: 409, error: 'This message has no customer to send to.' };
  const to = toE164(lead.phone);
  const optedOut = !!to && !!(await env.DB.prepare('SELECT 1 AS x FROM sms_optouts WHERE client_id = ? AND phone = ?').bind(client.id, to).first());
  const why = resendBlock(row, dl, { quoReady: !!quo, phone: lead.phone, consent: parseJson(lead.consent), optedOut });
  if (why) return why;
  const storeTz = bookingSettings(d.booking).tz;
  const appt = row.appt_id ? await env.DB.prepare(`SELECT *, json_extract(ghl, '$.meet') AS meet FROM appointments WHERE id = ?`).bind(row.appt_id).first()
    : await env.DB.prepare(`SELECT *, json_extract(ghl, '$.meet') AS meet FROM appointments WHERE lead_id = ? AND status = 'booked' AND start_at > ? ORDER BY start_at LIMIT 1`).bind(lead.id, now).first();
  const newId = `quo:${row.id}`;
  const tl = offerTimeline({ pricing: d.pricing || {}, quotes: parseJson(lead.quotes), lead: { createdAt: lead.created_at } }, now);
  const values = await autoFields(env, lead, { tl, appt, storeTz });
  const text = (await quoSmsText(env, client, st, lead, values, { ev: row.ev, key: newId })).slice(0, 1600);
  if (preview) return { text, to: maskPhone(to) };
  // Zaključavanje prije slanja: dva klika ne mogu poslati dvije poruke.
  const claim = await env.DB.prepare(`UPDATE ghl_events SET delivery = json_set(COALESCE(delivery, '{}'), '$.resentVia', json(?)) WHERE id = ? AND client_id = ? AND json_extract(delivery, '$.resentVia') IS NULL`).bind(JSON.stringify({ channel: 'quo', at: now, id: newId, pending: 1 }), row.id, client.id).run();
  if (!claim.meta?.changes) return { status: 409, error: 'Already sent through Quo.' };
  const unclaim = () => env.DB.prepare(`UPDATE ghl_events SET delivery = json_remove(delivery, '$.resentVia') WHERE id = ?`).bind(row.id).run().catch(() => {});
  let out;
  try {
    out = await quoSend(quo.key, quo.from, to, text, quoFetch(env));
  } catch (e) {
    await unclaim();
    if (e.code === '0201400') {
      await env.DB.prepare('INSERT OR IGNORE INTO sms_optouts (client_id, phone, at, source) VALUES (?, ?, ?, ?)').bind(client.id, to, Date.now(), 'quo-error').run();
      await logEvent(env, lead.id, 'sms_optout', { via: 'quo' });
      return { status: 400, error: 'This customer opted out of texts, so nothing was sent.' };
    }
    if (!['0202400', '0203400'].includes(e.code)) await quoNote(env, client.id, false, e.message);
    return { status: 502, error: `Could not send: ${e.message}` };
  }
  await env.DB.prepare(`INSERT INTO ghl_events (id, client_id, lead_id, appt_id, ev, tag, at, status, tries, channel, target, body, ext_id) VALUES (?, ?, ?, ?, ?, ?, ?, 'sent', 1, 'quo', ?, ?, ?)`)
    .bind(newId, client.id, row.lead_id, row.appt_id || null, row.ev, row.tag || null, now, maskPhone(to), text, out.id || null).run();
  await env.DB.prepare(`UPDATE ghl_events SET delivery = json_set(delivery, '$.resentVia', json(?)) WHERE id = ?`).bind(JSON.stringify({ channel: 'quo', at: now, id: newId }), row.id).run();
  await quoNote(env, client.id, true);
  await markContacted(env, client, lead.id, now);
  return { status: 200 };
}

// Jedan red istorije (tab Workflows i Workflow box na kartici leada).
function historyItem(r, now, { quoReady, optSet, rows }) {
  const dl = parseDelivery(r.delivery);
  const h = r.ev === 'test' ? null : rowHealth(r, dl, now, quoReady);
  return {
    id: r.id, ev: r.ev, tag: r.tag, at: r.at, status: r.status, error: r.error || null, channel: r.channel === 'quo' ? 'quo' : 'ghl', target: r.target || '', body: r.body || '', ackedAt: r.acked_at || null,
    name: r.name || '', email: r.email || '', ref: leadRef(r.lead_no), step: r.ev === 'test' ? 'Test message' : STEP_INFO[r.ev]?.name || r.ev, group: EVENTS[r.ev]?.[1] || '',
    show: r.ev === 'test' ? null : rowShow(r, dl, now), fix: h?.fix || null, reason: h?.reason || null, canRetry: r.ev === 'test' ? false : canRetryRow(r, dl) && !rows.some((x) => x.lead_id === r.lead_id && x.ev === r.ev && x.status === 'sent' && x.at > r.at), timeline: r.ev === 'test' ? [] : rowTimeline(r, dl, now, r.qby),
    canResend: r.ev !== 'test' && !resendBlock(r, dl, { quoReady, phone: r.phone, consent: parseJson(r.consent), optedOut: optSet.has(toE164(r.phone)) }), resentVia: dl.resentVia ? { channel: 'quo', at: dl.resentVia.at, id: dl.resentVia.id } : null,
    delivery: { sms: dl.sms ? { status: dl.sms.status, error: dl.sms.error || '' } : null, email: dl.email ? { status: dl.email.status, error: dl.email.error || '' } : null, none: !!dl.none },
  };
}

// ---------- Workflow box na kartici leada (29.11.2026) ----------
// Šta je kupac stvarno dobio i šta slijedi, za jednog leada. "Next up" koristi isti kod kao sweep (collectAutoJobs), samo bez slanja.
// Zašto Quo korak još nije poslao ništa (29.11.2026: "zašto negdje piše Waiting"): kad će prvi put krenuti.
const FIRST_USE = {
  visit_3d: 'It is used only when a studio visit is booked more than 3.5 days ahead, and goes out 3 days before the visit.',
  visit_24h: 'It goes out 24 hours before a studio visit, when the visit was booked more than a day ahead.',
  visit_2h: 'It goes out 2 hours before a studio visit booked at least 2.5 hours ahead.',
  call_1h: 'It goes out 1 hour before an online consultation booked at least 75 minutes ahead.',
  call_10m: 'It goes out 10 minutes before an online consultation.',
  appt_noshow: 'It is used when you mark a booking as No-show.',
  appt_cancelled: 'It is used when a customer cancels a booking.',
  appt_showed: 'It is used after a visit is marked Showed and no deposit is paid yet.',
};
// Termin zakazan prekasno za neke podsjetnike (isti pragovi kao apptEvents): korak se na kartici leada prikazuje kao preskočen.
function apptSkips(a) {
  if (a.status !== 'booked') return [];
  const lead = a.start_at - a.created_at;
  const H = 3600_000;
  const out = a.kind === 'visit'
    ? [['visit_3d', 84 * H, 'Booked less than 3 days ahead'], ['visit_24h', 26 * H, 'Booked less than a day ahead'], ['visit_2h', 150 * 60_000, 'Booked less than 2.5 hours ahead']]
    : [['call_1h', 75 * 60_000, 'Booked less than an hour ahead'], ['call_10m', 15 * 60_000, 'Booked less than 15 minutes ahead']];
  return out.filter(([, min]) => lead < min).map(([ev, , note], i) => ({ ev, note, sort: Number(a.created_at) + 1 + i }));
}
const MAIN_FLOW = ['quote_ready', 'offer_first', 'offer_24h', 'offer_final', 'offer_expired', 'offer_closeout'];
const FLOW_NAME = { offer_first: 'Opened or not' };
// Poslato kupcu: SMS i mejlovi koji su stvarno otišli (ili pali). GHL red nosi stvarnu isporuku (delivery); dok je nepoznata, broji se kao "preko GHL-a".
function deliveryCounts(rows) {
  const c = { texts: 0, emails: 0, ghl: 0, failed: 0 };
  for (const r of rows) {
    if (r.ev === 'test' || r.ev === 'refresh_moved') continue;
    if (r.status === 'failed') { c.failed++; continue; }
    if (r.status !== 'sent') continue;
    if (r.channel === 'quo') { c.texts++; continue; }
    const dl = parseDelivery(r.delivery);
    const bad = badOf(dl);
    let known = false;
    for (const [k, key] of [['sms', 'texts'], ['email', 'emails']]) {
      if (!dl[k]) continue;
      known = true;
      if (bad.includes(k)) c.failed++; else c[key]++;
    }
    if (!known && !dl.none) c.ghl++;
  }
  return c;
}
const rowDone = (x) => !!x && (x.status !== 'failed' || Number(x.tries) >= 3);
// Sljedeći poslovi za jednog leada: iz jobs (collectAutoJobs), minus poslato, ugašeni koraci, bez kanala; vrijeme = kad izlazi (dnevni prozor kupca).
function pendingFlowJobs(jobs, evRows, st, ch, now) {
  const byId = new Map(evRows.map((r) => [r.id, r]));
  const since = st.since || 0;
  return jobs
    .filter((j) => j.ev !== 'refresh_moved' && !st.disabled[j.ev] && (ch.conf || (ch.quo && DEFAULT_TEMPLATES[j.ev])) && !rowDone(byId.get(j.key)) && j.at >= since && now <= j.until)
    .map((j) => ({ ...j, sendAt: sendTime(j.ev, Math.max(j.at, now), j.tz) }))
    .filter((j) => j.sendAt <= j.until)
    .sort((a, b) => a.sendAt - b.sendAt);
}
// Kojim putem ide poruka tom kupcu: SMS preko Quo-a, GHL tok, ili mejl umjesto SMS-a kad nema pristanka.
function flowVia(ev, row, ch) {
  const consent = parseJson(row.consent, {});
  if (ch.quo && DEFAULT_TEMPLATES[ev]) {
    const ok = (STEP_INFO[ev].mkt ? consent.mkt : consent.sms) && toE164(row.phone);
    if (ok) return { via: 'SMS · Quo', note: '' };
    // Tačan razlog (30.11.2026): kupac koji je dao samo pristanak za SMS o upitu dobija prodajne podsjetnike mejlom.
    const why = !toE164(row.phone) ? 'No valid phone number' : consent.sms ? 'This is an offer text, and the customer only agreed to texts about their request (not offers)' : 'The customer did not agree to any texts on the form';
    return ch.conf ? { via: 'Email · GHL', note: `Goes by email. ${why}.` } : { via: null, note: `Nothing will go out. ${why}, and no email channel is connected.` };
  }
  return ch.conf ? { via: 'GHL workflow', note: '' } : { via: null, note: 'No channel connected' };
}
const nextView = (j, row, ch, now) => ({ ev: j.ev, name: STEP_INFO[j.ev]?.name || j.ev, at: j.sendAt, due: j.at <= now && j.sendAt - now < 60_000, ...flowVia(j.ev, row, ch) });
// Kompaktni sažetak za listu leadova: brojevi, zadnji korak, sljedeći korak (jedan grupisan upit + jedan skup poslova za cijelu stranicu).
async function flowSummaries(env, client, d, st, rows, now = Date.now()) {
  const out = new Map();
  const ids = rows.map((r) => r.id);
  if (!ids.length) return out;
  const ev = (await env.DB.prepare(`SELECT id, lead_id, ev, status, tries, channel, at, delivery FROM ghl_events WHERE client_id = ? AND lead_id IN (${ids.map(() => '?').join(',')}) AND ev != 'test' ORDER BY at DESC LIMIT 1500`).bind(client.id, ...ids).all()).results;
  const by = new Map();
  for (const r of ev) (by.get(r.lead_id) || by.set(r.lead_id, []).get(r.lead_id)).push(r);
  let jobsBy = new Map();
  let ch = { conf: false, quo: false };
  if (st.on) {
    const conf = await ghlConfig(env, client);
    const quo = st.texts === 'quo' ? await quoConfig(env, client) : null;
    ch = { conf: !!conf, quo: !!quo };
    if (conf || quo) {
      const { jobs } = await collectAutoJobs(env, client, d, st, now, ids).catch(() => ({ jobs: [] }));
      for (const j of jobs) (jobsBy.get(j.lead) || jobsBy.set(j.lead, []).get(j.lead)).push(j);
    }
  }
  const sibs = st.on ? await siblingStops(env, client.id, now).catch(() => []) : [];
  for (const r of rows) {
    const mine = by.get(r.id) || [];
    const c = deliveryCounts(mine);
    const last = mine.find((x) => x.status === 'sent' || x.status === 'failed');
    const next = pendingFlowJobs(jobsBy.get(r.id) || [], mine, st, ch, now)[0];
    const qs = parseJson(r.quotes);
    const status = r.status || 'new';
    const stop = next ? '' : !st.on ? 'Automations off' : status === 'won' ? 'Stopped: Won' : status === 'lost' ? 'Stopped: Lost' : r.order_no ? 'Stopped: order placed' : parseJson(r.deposit).paidAt ? 'Stopped: deposit paid'
      : qs.sent?.at && Number(parseJson(r.page).repliedAt) > Number(qs.sent.at) ? 'Stopped: customer replied' : siblingStop(sibs, r, Number(qs.sent?.at) || 0) || '';
    out.set(r.id, { ...c, tz: bookingSettings(d.booking).tz, stop, last: last ? { ev: last.ev, step: STEP_INFO[last.ev]?.name || last.ev, at: last.at, failed: last.status === 'failed' } : null, next: next ? { ev: next.ev, step: STEP_INFO[next.ev]?.name || next.ev, at: next.sendAt } : null });
  }
  return out;
}
// Cijeli tok jednog leada: traka koraka, poruke, sljedeća poruka i razlog zašto je nema.
async function leadFlow(env, client, leadId, now = Date.now()) {
  const d = parseJson(client.data);
  const st = autoOf(d);
  // Jedan krug upita umjesto devet za redom (30.11.2026): red leada, poruke, termin i kanali idu paralelno.
  const [row, evRows, bookedRow, conf, quo] = await Promise.all([
    env.DB.prepare(`SELECT l.*, f.data AS form_data, c.name AS client_name, c.data AS client_data FROM leads l JOIN forms f ON f.id = l.form_id JOIN clients c ON c.id = f.client_id WHERE l.id = ? AND f.client_id = ?`).bind(leadId, client.id).first(),
    env.DB.prepare(`SELECT e.id, e.ev, e.tag, e.at, e.status, e.error, e.tries, e.channel, e.target, e.body, e.acked_at, e.ext_id, e.delivery, e.lead_id, e.appt_id, l.name, l.email, l.lead_no, l.phone, l.consent, json_extract(l.quotes, '$.sent.by') AS qby
      FROM ghl_events e LEFT JOIN leads l ON l.id = e.lead_id WHERE e.client_id = ? AND e.lead_id = ? AND e.ev != 'test' ORDER BY e.at DESC LIMIT 80`).bind(client.id, leadId).all().then((r) => r.results),
    env.DB.prepare(`SELECT 1 AS x FROM appointments WHERE lead_id = ? AND ${APPT_HELD} LIMIT 1`).bind(leadId).first(),
    st.on ? ghlConfig(env, client) : null,
    st.on && st.texts === 'quo' ? quoConfig(env, client) : null,
  ]);
  if (!row) return null;
  const ch = { conf: !!conf, quo: !!quo };
  const storeTz = bookingSettings(d.booking).tz;
  const byId = new Map(evRows.map((r) => [r.id, r]));
  const pg = parseJson(row.page);
  const qs = parseJson(row.quotes);
  const pricing = d.pricing || {};
  const tz = validTz(pg.tz) || storeTz;
  const tl = offerTimeline({ pricing, quotes: qs, lead: { createdAt: row.created_at } }, now);
  const sentAt = Number(qs.sent?.at) || 0;
  const paid = !!parseJson(row.deposit).paidAt;
  const booked = !!bookedRow;
  const replied = Number(pg.repliedAt) >= tl.from && Number(pg.repliedAt) > 0;
  const status = row.status || 'new';
  // Zašto poruke za ponudu staju (ako staju).
  const stop = row.archived_at ? 'Archived' : !st.on ? 'Automations are off' : st.offer === false ? 'Quote follow-ups are turned off' : status === 'won' ? 'Stopped: marked Won' : status === 'lost' ? 'Stopped: marked Lost'
    : row.order_no ? 'Stopped: order placed' : paid ? 'Stopped: deposit paid' : replied ? 'Stopped: customer replied' : booked ? 'Stopped: customer booked'
    : (st.on ? siblingStop(await siblingStops(env, client.id, now).catch(() => []), row, tl.from) : null) || '';
  let jobs = [];
  if (st.on && (conf || quo)) jobs = (await collectAutoJobs(env, client, d, st, now, [leadId])).jobs;
  const pending = pendingFlowJobs(jobs, evRows, st, ch, now);
  const nextJob = row.archived_at ? null : pending[0] || null;
  // Traka: koraci ponude kako ih tok planira (bez zaustavljanja), pa stanje svakog iz stvarnih redova.
  const plan = offerEvents({ tl, leadId, views: pg.views || 0, clicks: [], paid: false, booked: false, replied: 0 });
  const planBy = (ev) => plan.find((e) => (ev === 'offer_first' ? e.key.startsWith('offer_first:') : e.ev === ev));
  const stateOf = (ev, job, label) => {
    const r = job ? byId.get(job.key) : null;
    const name = label || STEP_INFO[ev]?.name || ev;
    if (r?.status === 'sent') return { ev: r.ev, name: STEP_INFO[r.ev]?.name || name, state: 'done', at: r.at };
    if (r?.status === 'failed') return { ev: r.ev, name: STEP_INFO[r.ev]?.name || name, state: 'bad', at: r.at, note: r.error || 'Failed' };
    if (r?.status === 'holdout') return { ev, name, state: 'skip', at: r.at, note: 'Control group' };
    if (r?.status === 'skipped') return { ev, name, state: 'skip', at: r.at, note: r.error || 'Skipped' };
    if (job && st.disabled[job.ev]) return { ev, name, state: 'off', note: 'Step turned off' };
    if (stop && !(nextJob && nextJob.key === job?.key)) return { ev, name, state: 'skip', note: stop };
    if (job && nextJob && nextJob.key === job.key) return { ev: job.ev, name: STEP_INFO[job.ev]?.name || name, state: 'next', at: nextJob.sendAt };
    if (job && now > job.until) return { ev, name, state: 'skip', note: 'Missed its time' };
    return { ev, name, state: 'pending', at: job && sentAt ? sendTime(job.ev, Math.max(job.at, now), tz) : null };
  };
  const steps = [];
  const qJob = sentAt ? { ev: 'quote_ready', key: `quote_ready:${leadId}:${sentAt}`, at: sentAt, until: sentAt + 48 * 3600_000 } : null;
  if (qJob) {
    const q = stateOf('quote_ready', qJob);
    steps.push(q.state === 'pending' || q.state === 'skip' ? { ...q, state: 'done', at: sentAt, note: '' } : q);
  } else if (qs.picked) steps.push({ ev: 'quote_ready', name: 'Quote sent', state: stop ? 'skip' : 'next', at: null, note: stop || (st.quoteMode === 'auto' ? 'Goes out automatically' : 'Waiting for your approval') });
  else steps.push({ ev: 'quote_ready', name: 'Quote sent', state: 'pending', at: null, note: 'No quote yet' });
  for (const ev of MAIN_FLOW.slice(1)) {
    const job = planBy(ev);
    if (!job) continue;
    const real = jobs.find((j) => j.key === job.key) || job;
    const label = ev === 'offer_first' ? (job.ev === 'offer_unopened' ? 'Not opened' : 'Opened, no deposit') : null;
    const stt = stateOf(job.ev, sentAt ? { ...real, tz } : null, label);
    steps.push(sentAt ? stt : { ev: job.ev, name: label || STEP_INFO[job.ev].name, state: stop === 'Automations are off' ? 'off' : 'pending', at: null });
  }
  // Posebni koraci koji su se desili ili su zakazani: klik na depozit, nova cijena, termini, narudžba, recenzija.
  const extra = [];
  const seenEx = new Set();
  for (const r of [...evRows].reverse()) {
    if (MAIN_FLOW.includes(r.ev) || ['offer_unopened', 'offer_saved', 'refresh_moved'].includes(r.ev) || seenEx.has(r.id)) continue;
    seenEx.add(r.id);
    extra.push({ ev: r.ev, name: STEP_INFO[r.ev]?.name || r.ev, state: r.status === 'sent' ? 'done' : r.status === 'failed' ? 'bad' : 'skip', at: r.at, note: r.status === 'sent' ? '' : r.error || (r.status === 'holdout' ? 'Control group' : '') });
  }
  for (const j of pending) {
    if (MAIN_FLOW.includes(j.ev) || ['offer_unopened', 'offer_saved'].includes(j.ev) || byId.has(j.key)) continue;
    extra.push({ ev: j.ev, name: STEP_INFO[j.ev]?.name || j.ev, state: nextJob && nextJob.key === j.key ? 'next' : 'pending', at: j.sendAt });
  }
  // Podsjetnici koji se za ovaj termin ne šalju (zakazan prekasno): prigušeno, sa razlogom, da se vidi da nisu zaboravljeni.
  if (!row.archived_at && st.on && (conf || quo)) {
    const apptRows = (await env.DB.prepare(`SELECT id, kind, status, start_at, created_at FROM appointments WHERE client_id = ? AND lead_id = ? AND status = 'booked' AND start_at > ?`).bind(client.id, leadId, now - 3600_000).all()).results;
    for (const a of apptRows) {
      if (st.since && Number(a.created_at) < st.since) continue;
      // Odmah iza "Booked" tog termina (potvrda može čekati par sekundi, pa se ne ravna po trenutku zakazivanja).
      const bAt = Math.max(Number(a.created_at), ...extra.filter((x) => x.ev === 'appt_booked' && x.at).map((x) => x.at));
      for (const k of apptSkips(a)) if (!st.disabled[k.ev]) extra.push({ ev: k.ev, name: STEP_INFO[k.ev]?.name || k.ev, state: 'skip', at: null, sort: bAt + (k.sort - Number(a.created_at)), note: k.note });
    }
  }
  extra.sort((a, b) => (a.sort || a.at || 1e15) - (b.sort || b.at || 1e15));
  // Sljedeća poruka ili razlog zašto je nema.
  let reason = '';
  if (!nextJob) {
    const left = steps.some((s) => s.state === 'pending');
    reason = row.archived_at ? 'This lead is archived.'
      : !st.on ? 'Automations are off, so nothing is sent.'
      : !conf && !quo ? 'No channel is connected (GoHighLevel or Quo).'
      : !sentAt && qs.picked ? (quoteBlock(st, { ghl: !!conf, quo: !!quo }, qs, false) || (st.quoteMode === 'auto' ? 'The quote goes out by itself soon.' : 'Waiting for your approval. Nothing is sent before you tap Approve & send.'))
      : !sentAt ? 'No quote yet, so no messages are planned.'
      : stop ? `${stop}.`
      : st.disabled.quote_ready ? 'The Quote sent step is turned off.'
      : left ? 'The next step is turned off or has no channel.'
      : Date.now() - row.created_at > 25 * 864e5 && !jobs.length ? 'This quote is too old for automatic messages.'
      : 'All steps are done.';
  }
  const messages = evRows.map((r) => historyItem(r, now, { quoReady: !!quo, optSet: new Set(), rows: evRows })).map((h) => ({
    id: h.id, ev: h.ev, step: h.step, at: h.at, status: h.status, channel: h.channel, show: h.show, timeline: h.timeline, reason: h.reason || h.error || '', body: String(h.body || '').slice(0, 320), target: h.target, delivery: h.delivery,
  }));
  return { id: leadId, status, now, tz: storeTz, counts: deliveryCounts(evRows), steps, extra: extra.slice(0, 10), messages, next: nextJob ? nextView(nextJob, row, ch, now) : null, reason, on: !!st.on, stop };
}

const STATE_RANK = { error: 0, warn: 1, not_connected: 2, waiting: 3, published: 4, live: 5 };
async function workflowsView(env, client, origin, at = 0) {
  const d = parseJson(client.data);
  const st = autoOf(d);
  const g = d.ghl || {};
  const q = d.quo || {};
  const now = at || Date.now();
  const ghlConnected = !!(g.token && g.locationId);
  const ghlOn = g.enabled === true && ghlConnected;
  const quoReady = !!(q.key && (q.fromId || q.from));
  const [wf, conn] = ghlOn ? await Promise.all([refreshWf(env, client, d), refreshConn(env, client, d)]) : [g.wf || null, g.conn || null];
  const rows = (await env.DB.prepare(`SELECT ev, channel, status, at, acked_at, error, delivery FROM ghl_events WHERE client_id = ? AND at > ? AND ev != 'test' ORDER BY at DESC LIMIT 5000`).bind(client.id, now - 30 * 864e5).all()).results;
  const agg = {};
  const counts = { sent7: 0, sent30: 0, failed30: 0, holdout30: 0 };
  for (const r of rows) {
    const a = (agg[r.ev] ||= { sent7: 0, sent30: 0, failed30: 0, lastAt: 0, last: { ghl: null, quo: null } });
    const ch = r.channel === 'quo' ? 'quo' : 'ghl';
    if (r.status === 'sent') { a.sent30++; counts.sent30++; if (r.at > now - 7 * 864e5) { a.sent7++; counts.sent7++; } }
    // "Failed" broji i poruke koje je GHL ili operater primio pa nisu stigle (30.11.2026), ne samo one koje sistem nije predao.
    if (r.status === 'failed' || (r.status === 'sent' && badOf(parseDelivery(r.delivery)).length)) { a.failed30++; counts.failed30++; }
    if (r.status === 'holdout') counts.holdout30++;
    if (r.status === 'sent' || r.status === 'failed') { a.lastAt = Math.max(a.lastAt, r.at); if (!a.last[ch]) a.last[ch] = r; }
  }
  const awaiting = st.on && st.since ? (await env.DB.prepare(`SELECT COUNT(*) AS n FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND l.archived_at IS NULL AND l.created_at >= ? AND json_type(COALESCE(l.quotes, '{}'), '$.picked') = 'object' AND json_type(COALESCE(l.quotes, '{}'), '$.sent') IS NULL`).bind(client.id, st.since).first())?.n || 0 : 0;
  const wfFor = (tag) => (wf?.list || []).find((w) => w.name.toLowerCase().includes(tag));
  const groupOn = (grp) => st[grp] !== false;
  const stepOf = (ev) => {
    const [tag, group, desc] = EVENTS[ev];
    const info = STEP_INFO[ev];
    const a = agg[ev] || { sent7: 0, sent30: 0, failed30: 0, lastAt: 0, last: {} };
    const channel = ev === 'refresh_moved' ? 'internal' : DEFAULT_TEMPLATES[ev] && st.texts === 'quo' ? 'quo' : 'ghl';
    const last = channel === 'quo' ? a.last.quo : a.last.ghl;
    const ackAt = Number(g.acks?.[tag]) || 0;
    let state;
    let hint;
    if (!st.on || !groupOn(group) || st.disabled[ev]) {
      state = 'off';
      hint = !st.on ? 'Automations are off.' : !groupOn(group) ? 'This group of messages is turned off.' : 'This step is turned off.';
    } else if (channel === 'quo') {
      if (!quoReady) { state = 'not_connected'; hint = 'Connect Quo and pick your number in the channel card.'; }
      else if (last?.status === 'failed' && last.at > now - 7 * 864e5) { state = 'error'; hint = last.error || 'The last text did not go out.'; }
      else if (last?.status === 'sent' && !q.lastError) { state = 'live'; hint = 'Texts for this step are going out through Quo.'; }
      else { state = 'waiting'; hint = q.lastError ? `Quo reported a problem: ${q.lastError.msg || ''}` : `Ready, not used yet. ${FIRST_USE[ev] || 'It turns Live the first time it sends a text to a customer.'}`; }
    } else if (!ghlOn) {
      state = 'not_connected'; hint = 'Connect GoHighLevel in Forms, then GoHighLevel.';
    } else if (last?.status === 'failed' && last.at > now - 7 * 864e5) { state = 'error'; hint = last.error || 'The last send failed.'; }
    else if (ackAt > now - 30 * 864e5) { state = 'live'; hint = 'GoHighLevel confirmed this workflow ran.'; }
    else if (wfFor(tag)?.status === 'published') { state = 'published'; hint = 'The workflow is published. It turns Live after its first run reaches the ack webhook.'; }
    else { state = 'waiting'; hint = `Publish a GoHighLevel workflow named "${tag}" and end it with the ack webhook step.`; }
    // Zadnje slanje taga bez potvrde GHL-a 15 min: "error" ako je workflow ranije radio, inače žuto "warn". Ne dira off, Quo i not_connected.
    if (channel === 'ghl' && ['live', 'published', 'waiting'].includes(state) && last?.status === 'sent' && !last.acked_at && now - last.at > NOACK_MS) {
      state = ackAt ? 'error' : 'warn';
      hint = `No confirmation from GHL for the last send. ${noAckFix(tag)}`;
    }
    return {
      ev, tag, group, name: info.name, when: info.when, desc, state, hint, channel, needsMkt: !!info.mkt, hasText: !!DEFAULT_TEMPLATES[ev],
      sent7: a.sent7, sent30: a.sent30, failed30: a.failed30, lastAt: a.lastAt || null, ackAt: ackAt || null, workflow: wfFor(tag)?.status || null,
      email: STEP_CONTENT[ev]?.email ? { subject: STEP_CONTENT[ev].email[0], body: STEP_CONTENT[ev].email[1] } : null, task: STEP_CONTENT[ev]?.task || null, window: sendWindow(ev),
      ...(ev === 'quote_ready' ? { quoteMode: st.quoteMode, awaiting } : {}),
      disabled: st.disabled[ev] === true, template: DEFAULT_TEMPLATES[ev] ? st.templates[ev] || DEFAULT_TEMPLATES[ev] : null, defaultTemplate: DEFAULT_TEMPLATES[ev] || null, isDefaultTemplate: !st.templates[ev],
    };
  };
  const flows = FLOWS.map((fl) => {
    const lanes = fl.lanes.map((ln) => ({ label: ln.label, steps: ln.evs.map(stepOf) }));
    const uniq = new Map();
    for (const ln of lanes) for (const s of ln.steps) uniq.set(s.ev, s);
    const active = [...uniq.values()].filter((s) => s.state !== 'off');
    let state = 'off';
    if (active.length) {
      const live = active.filter((s) => s.state === 'live').length;
      state = live === active.length ? 'live' : live ? 'partial' : active.map((s) => s.state).sort((x, y) => STATE_RANK[x] - STATE_RANK[y])[0];
    }
    return { key: fl.key, title: fl.title, state, lanes };
  });
  const hist = (await env.DB.prepare(`SELECT e.id, e.ev, e.tag, e.at, e.status, e.error, e.channel, e.target, e.body, e.acked_at, e.ext_id, e.delivery, e.lead_id, l.name, l.email, l.lead_no, l.phone, l.consent, json_extract(l.quotes, '$.sent.by') AS qby
      FROM ghl_events e LEFT JOIN leads l ON l.id = e.lead_id WHERE e.client_id = ? ORDER BY e.at DESC LIMIT 100`).bind(client.id).all()).results;
  const attention = ghlOn || quoReady || ghlConnected ? await attentionOf(env, client, d, now) : [];
  const histOpt = quoReady ? await optoutSet(env, client.id) : new Set();
  const hookUrl = g.hookKey ? `${origin}/api/hooks/ghl/${g.hookKey}` : '';
  // Ime radnje kao u pravim porukama (storeOf: brand forme), ne interno ime klijenta u adminu.
  const brandRow = await env.DB.prepare(`SELECT data FROM forms WHERE client_id = ? ORDER BY rowid LIMIT 1`).bind(client.id).first().catch(() => null);
  const store = parseJson(brandRow?.data).brand?.name || d.ghl?.storeName || client.name;
  return {
    automation: st,
    channel: st.texts,
    ghl: { connected: ghlConnected, enabled: g.enabled === true, hook: !!g.hookKey, hookUrl, wfScope: !ghlOn ? 'unknown' : !wf ? 'unknown' : wf.err === 'missing' ? 'missing' : wf.err ? 'error' : 'ok', wfAt: wf?.at || null },
    quo: {
      connected: !!q.key, ready: quoReady, from: q.from || '', fromId: q.fromId || '', fromName: q.fromName || '', keyHint: q.keyHint || '', numbers: Array.isArray(q.numbers) ? q.numbers : [],
      webhook: !!q.webhookId, webhookError: q.webhookError || null, webhookUrl: q.hookKey ? `${origin}/api/hooks/quo/${q.hookKey}` : '', lastOk: q.lastOk || null, lastError: q.lastError || null,
    },
    flows,
    // Metal movement upozorenja timu (podešavaju se u tabu Metal movement; ovdje samo pregled).
    metalTeam: { on: metalSettings(d).alerts.on, threshold: metalSettings(d).alerts.threshold, numbers: metalNotify(d).sms.map(fmtUs), ghl: metalNotify(d).ghl, last: (await metalSends(env, client.id, 1))[0] || null },
    connections: await connectionsView(env, client, d, { ghlConnected, ghlOn, conn, st, now }),
    history: hist.map((r) => historyItem(r, now, { quoReady, optSet: histOpt, rows: hist })),
    attention,
    counts,
    meta: { templateVars: TEMPLATE_VARS, example: exampleVars(store), store, now, tz: bookingSettings(d.booking).tz || 'America/Denver' },
  };
}

async function portalWorkflows(request, env, ctx, client, sess, p) {
  const d = parseJson(client.data);
  const origin = new URL(request.url).origin;
  // Samo lokalno (DEV_MODE): ?at= pomjera sat prikaza (kao auto-sweep), za provjere "15 min bez potvrde".
  const devAt = env.DEV_MODE === '1' ? Number(new URL(request.url).searchParams.get('at')) || 0 : 0;
  const view = async () => json(await workflowsView(env, { ...client, data: (await env.DB.prepare('SELECT data FROM clients WHERE id = ?').bind(client.id).first())?.data || client.data }, origin, devAt));
  if (p === '/api/portal/workflows' && request.method === 'GET') return view();
  if (request.method !== 'PUT' && request.method !== 'POST') return json({ error: 'Not found' }, 404);
  if (sess.kind === 'view-as') return json({ error: 'Admin view is read-only.' }, 403);
  const b = await request.json().catch(() => ({}));
  const bad = (msg) => json({ error: msg }, 400);
  const saveQuo = (q) => env.DB.prepare(`UPDATE clients SET data = json_set(COALESCE(data, '{}'), '$.quo', json(?)) WHERE id = ?`).bind(JSON.stringify(q), client.id).run();
  const q = { ...(d.quo || {}) };

  if (p === '/api/portal/workflows' && request.method === 'PUT') {
    const was = autoOf(d);
    const next = { ...was, templates: { ...was.templates }, disabled: { ...was.disabled } };
    for (const k of ['on', 'offer', 'appts', 'reviews']) if (k in b) { if (typeof b[k] !== 'boolean') return bad(`"${k}" must be true or false.`); next[k] = b[k]; }
    if ('holdout' in b) { if (![0, 10, 20].includes(Number(b.holdout))) return bad('Control group can be 0, 10 or 20 percent.'); next.holdout = Number(b.holdout); }
    for (const k of ['reviewDays', 'grillzReviewDays']) if (k in b) { const n = Number(b[k]); if (!Number.isInteger(n) || n < 0 || n > 14) return bad('Review days must be between 0 and 14.'); next[k] = n; }
    if ('texts' in b) {
      if (!['ghl', 'quo'].includes(b.texts)) return bad('Texts can go through GoHighLevel or Quo.');
      if (b.texts === 'quo' && !(q.key && (q.fromId || q.from))) return bad('Connect Quo and pick your number first.');
      next.texts = b.texts;
    }
    if ('quoteMode' in b) { if (!['approve', 'auto'].includes(b.quoteMode)) return bad('The quote can go out after you approve it, or automatically.'); next.quoteMode = b.quoteMode; }
    if ('reviewLink' in b) { const v = String(b.reviewLink || '').trim(); if (v && !cleanReviewLink(v)) return bad('The review link must start with https://.'); next.reviewLink = v; }
    if ('trackUrl' in b) { const v = String(b.trackUrl || '').trim(); if (v && !cleanReviewLink(v)) return bad('The order tracking page must start with https://.'); next.trackUrl = v; }
    if ('sender' in b) { const v = String(b.sender || '').trim(); if (v.length > 40 || /[<>]/.test(v)) return bad('The name is up to 40 characters, no < or >.'); next.sender = v; }
    if (b.templates && typeof b.templates === 'object') {
      for (const [k, v] of Object.entries(b.templates)) {
        if (!DEFAULT_TEMPLATES[k]) return bad(`Step "${k}" has no text message.`);
        if (v == null || String(v).trim() === '') { delete next.templates[k]; continue; }
        if (!cleanTemplate(v)) return bad('A message is up to 600 characters, no < or >.');
        next.templates[k] = String(v).trim();
      }
    }
    if (b.disabled && typeof b.disabled === 'object') {
      for (const [k, v] of Object.entries(b.disabled)) {
        if (!(k in EVENTS)) return bad(`Unknown step "${k}".`);
        if (v === true) next.disabled[k] = true; else if (DEFAULT_OFF.includes(k)) next.disabled[k] = false; else delete next.disabled[k];
      }
    }
    const out = autoSettings(next);
    out.since = was.since;
    if (out.on && !was.on) out.since = Date.now();
    await env.DB.prepare(`UPDATE clients SET data = json_set(COALESCE(data, '{}'), '$.automation', json(?)) WHERE id = ?`).bind(JSON.stringify(out), client.id).run();
    if (was.texts === 'quo' && out.texts === 'ghl') ctx?.waitUntil?.(quoTagClear(env, client).catch((e) => console.error('quo tag clear', e.message)));
    return view();
  }

  // Needs attention (29.11.2026): odbaci stavku (pamti se po id-u) ili ponovi poruku koja nije stigla do kupca.
  if (p === '/api/portal/workflows/dismiss' && request.method === 'POST') {
    const ids = (Array.isArray(b.ids) ? b.ids : [b.id]).map((x) => String(x ?? '').slice(0, 80)).filter((x) => /^[A-Za-z0-9:._-]{3,80}$/.test(x)).slice(0, 100);
    if (!ids.length) return bad('Nothing to dismiss.');
    const fresh = parseJson((await env.DB.prepare('SELECT data FROM clients WHERE id = ?').bind(client.id).first())?.data);
    const cur = autoOf(fresh);
    const next = autoSettings({ ...cur, dismissed: [...new Set([...cur.dismissed, ...ids])] });
    await env.DB.prepare(`UPDATE clients SET data = json_set(COALESCE(data, '{}'), '$.automation', json(?)) WHERE id = ?`).bind(JSON.stringify(next), client.id).run();
    return view();
  }
  if (p === '/api/portal/workflows/retry' && request.method === 'POST') {
    const out = await retryEvent(env, { ...client, data: (await env.DB.prepare('SELECT data FROM clients WHERE id = ?').bind(client.id).first())?.data || client.data }, b.id);
    if (out.status !== 200) return json({ error: out.error }, out.status);
    return view();
  }
  if (p === '/api/portal/workflows/quo-resend' && request.method === 'POST') {
    const out = await quoResend(env, { ...client, data: (await env.DB.prepare('SELECT data FROM clients WHERE id = ?').bind(client.id).first())?.data || client.data }, b.id, b.preview === true);
    if (out.error) return json({ error: out.error }, out.status);
    if (b.preview === true) return json({ text: out.text, to: out.to });
    return view();
  }
  if (p.startsWith('/api/portal/workflows/')) return json({ error: 'Not found' }, 404);

  // Quo: ključ, broj, webhook, probna poruka.
  if (p === '/api/portal/quo/connect' && request.method === 'POST') {
    const key = String(b.key || '').trim();
    if (!/^[A-Za-z0-9._~+/=-]{10,200}$/.test(key)) return bad('That does not look like a Quo API key. Copy it from Quo, Settings, API.');
    let numbers;
    try { numbers = await quoNumbers(key, quoFetch(env)); } catch (e) { return bad(e.message); }
    if (!numbers.length) return bad('Quo accepted the key but this workspace has no phone numbers yet.');
    const keep = q.fromId && numbers.some((n) => n.id === q.fromId) ? { from: q.from, fromId: q.fromId, fromName: q.fromName } : {};
    await saveQuo({ ...q, ...keep, key: await sealQuoKey(env, client.id, key), keyHint: `…${key.slice(-4)}`, numbers, hookKey: q.hookKey || rid(32), lastError: null });
    return view();
  }
  if (!q.key) return bad('Connect Quo first.');
  const key = await openQuoKey(env, client.id, q.key).catch(() => '');
  if (!key) return bad('Connect Quo again: the saved key cannot be read.');
  const f = quoFetch(env);
  const hookUrl = `${origin}/api/hooks/quo/${q.hookKey}`;
  // Webhook preko API-ja: poruke kupaca (STOP, odgovori) i potvrde isporuke za izabrani broj. Pad ne blokira slanje.
  const makeHook = async (qq) => {
    if (qq.webhookId) await quoDeleteWebhook(key, qq.webhookId, f).catch((e) => console.error('quo webhook delete', e.message));
    delete qq.webhookId; delete qq.webhookKey; delete qq.webhookError;
    try {
      const w = await quoCreateWebhook(key, hookUrl, qq.fromId, f);
      qq.webhookId = w.id;
      qq.webhookKey = await sealSecret(env, `quohook:${client.id}`, w.key);
    } catch (e) { qq.webhookError = e.message; }
  };
  if (p === '/api/portal/quo/number' && request.method === 'POST') {
    const n = (q.numbers || []).find((x) => x.id === String(b.id || ''));
    if (!n) return bad('Pick one of the numbers from your Quo workspace.');
    const changed = q.fromId !== n.id;
    q.fromId = n.id; q.from = n.number; q.fromName = n.name || '';
    if (changed || !q.webhookId) await makeHook(q);
    await saveQuo(q);
    return view();
  }
  if (p === '/api/portal/quo/webhook' && request.method === 'POST') {
    if (b.secret != null && String(b.secret).trim()) {
      const sec = String(b.secret).trim();
      if (!/^whsec_[A-Za-z0-9+/=]{16,200}$/.test(sec)) return bad('The signing secret starts with whsec_.');
      q.webhookKey = await sealSecret(env, `quohook:${client.id}`, sec);
      delete q.webhookError;
    } else {
      if (!q.fromId) return bad('Pick your Quo number first.');
      await makeHook(q);
    }
    await saveQuo(q);
    return view();
  }
  if (p === '/api/portal/quo/disconnect' && request.method === 'POST') {
    if (q.webhookId) await quoDeleteWebhook(key, q.webhookId, f).catch((e) => console.error('quo webhook delete', e.message));
    await env.DB.prepare(`UPDATE clients SET data = json_remove(COALESCE(data, '{}'), '$.quo') WHERE id = ?`).bind(client.id).run();
    const was = autoOf(d);
    if (was.texts === 'quo') {
      await env.DB.prepare(`UPDATE clients SET data = json_set(COALESCE(data, '{}'), '$.automation', json(?)) WHERE id = ?`).bind(JSON.stringify({ ...was, texts: 'ghl' }), client.id).run();
      ctx?.waitUntil?.(quoTagClear(env, client).catch((e) => console.error('quo tag clear', e.message)));
    }
    return view();
  }
  if (p === '/api/portal/quo/test' && request.method === 'POST') {
    const to = toE164(b.to);
    if (!isUsNumber(to)) return bad('Enter a US mobile number, for example 303 555 0142.');
    if (!(q.fromId || q.from)) return bad('Pick your Quo number first.');
    const n = (await env.DB.prepare(`SELECT COUNT(*) AS n FROM ghl_events WHERE client_id = ? AND ev = 'test' AND at > ?`).bind(client.id, Date.now() - 3600_000).first())?.n || 0;
    if (n >= 10) return json({ error: 'Too many test messages. Try again in an hour.' }, 429);
    const store = d.ghl?.storeName || client.name;
    const id = `test:${rid(12)}`;
    const text = `This is a test from JewelryLead for ${store}.`;
    try {
      const out = await quoSend(key, q.fromId || q.from, to, text, f);
      await env.DB.prepare(`INSERT INTO ghl_events (id, client_id, ev, at, status, tries, channel, target, body, ext_id) VALUES (?, ?, 'test', ?, 'sent', 1, 'quo', ?, ?, ?)`).bind(id, client.id, Date.now(), maskPhone(to), text, out.id || null).run();
      await quoNote(env, client.id, true);
    } catch (e) {
      await env.DB.prepare(`INSERT INTO ghl_events (id, client_id, ev, at, status, error, tries, channel, target, body) VALUES (?, ?, 'test', ?, 'failed', ?, 1, 'quo', ?, ?)`).bind(id, client.id, Date.now(), e.message.slice(0, 300), maskPhone(to), text).run();
      if (!['0202400', '0203400', '0201400'].includes(e.code)) await quoNote(env, client.id, false, e.message);
      return bad(e.message);
    }
    return view();
  }
  return json({ error: 'Not found' }, 404);
}

// SMS je vraćen na GoHighLevel: tag "jl texts via quo" se skida sa kontakata (GHL workflow opet šalje SMS).
async function quoTagClear(env, client) {
  const conf = await ghlConfig(env, client);
  if (!conf) return;
  const rows = (await env.DB.prepare(`SELECT l.id, json_extract(l.ghl, '$.contactId') AS cid FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND json_extract(l.ghl, '$.quoTag') = 1 LIMIT 300`).bind(client.id).all()).results;
  for (const r of rows) {
    if (r.cid) await ghlRemoveTags(conf.token, r.cid, [QUO_TAG], ghlFetch(env)).catch(() => null);
    await env.DB.prepare(`UPDATE leads SET ghl = json_set(ghl, '$.quoTag', 0) WHERE id = ?`).bind(r.id).run();
  }
}

// Isporuka SMS-a ponude upisana na lead (quotes.sent), samo za zadnje slanje (ključ quote_ready:<lead>:<sent.at>).
async function quoteTextStatus(env, clientId, extId, patch) {
  if (!extId) return;
  const row = await env.DB.prepare(`SELECT id, lead_id FROM ghl_events WHERE client_id = ? AND ext_id = ? AND ev = 'quote_ready' LIMIT 1`).bind(clientId, extId).first();
  if (!row?.lead_id) return;
  const at = Number(String(row.id).split(':').pop());
  const [k, v] = Object.entries(patch)[0];
  // Kasna potvrda isporuke ne briše neuspjeh, a neuspjeh briše raniju potvrdu.
  const extra = k === 'textFailed' ? ", '$.sent.textDelivered', json('null')" : '';
  const guard = k === 'textDelivered' ? " AND json_extract(quotes, '$.sent.textFailed') IS NULL" : '';
  const r = await env.DB.prepare(`UPDATE leads SET quotes = json_set(quotes, '$.sent.${k}', ?${extra}) WHERE id = ? AND json_extract(quotes, '$.sent.at') = ?${guard}`).bind(v, row.lead_id, at).run();
  if (k === 'textFailed' && r.meta?.changes) await logEvent(env, row.lead_id, 'quote_text_failed', { via: 'quo' });
}

// Webhook iz Quo-a: potpis (Standard Webhooks), odgovori kupaca (STOP / START / razgovor) i potvrde isporuke.
async function quoHook(request, env, ctx, hookKey) {
  const client = await env.DB.prepare(`SELECT id, name, data FROM clients WHERE json_extract(data, '$.quo.hookKey') = ?`).bind(hookKey).first();
  if (!client) return json({ error: 'Not found' }, 404);
  const raw = await request.text();
  if (raw.length > 200_000) return json({ error: 'Too large' }, 413);
  const q = parseJson(client.data).quo || {};
  const secret = q.webhookKey ? await openSecret(env, `quohook:${client.id}`, q.webhookKey).catch(() => '') : '';
  if (!(await verifyQuoSignature(secret, request.headers, raw))) return json({ error: 'Bad signature' }, 401);
  const ev = parseJson(raw);
  const res = ev.data?.resource || {};
  const cx = ev.data?.context || {};
  const now = Date.now();
  if (ev.type === 'message.delivered') {
    await env.DB.prepare('UPDATE ghl_events SET acked_at = ? WHERE client_id = ? AND ext_id = ?').bind(now, client.id, String(res.id || '')).run();
    await quoteTextStatus(env, client.id, String(res.id || ''), { textDelivered: now });
    await env.DB.prepare(`UPDATE metal_alert_sends SET status = 'delivered', done_at = ? WHERE client_id = ? AND ext_id = ? AND status = 'sent'`).bind(now, client.id, String(res.id || '')).run().catch(() => {});
  } else if (ev.type === 'message.failed' || ev.type === 'message.undelivered') {
    // tries = 3: sweep ga ne pokušava ponovo (poruka je već otišla kod Quo-a, nije stigla do kupca).
    // Razlog: resource.errorCode iz Quo-a (npr. 30006 fiksni broj) u rečenicu; kod i razlog ostaju u delivery za istoriju i Needs attention.
    const code = quoErrorCode(res, ev.data);
    const reason = carrierReason(code);
    const dl = { sms: { status: ev.type === 'message.failed' ? 'failed' : 'undelivered', error: reason, code, at: now, final: true }, checkedAt: now, final: true };
    await env.DB.prepare(`UPDATE ghl_events SET status = 'failed', tries = 3, error = ?, delivery = json_patch(COALESCE(delivery, '{}'), ?) WHERE client_id = ? AND ext_id = ?`).bind(reason, JSON.stringify(dl), client.id, String(res.id || '')).run();
    await env.DB.prepare(`UPDATE metal_alert_sends SET status = 'failed', error = ?, done_at = ? WHERE client_id = ? AND ext_id = ?`).bind(reason, now, client.id, String(res.id || '')).run().catch(() => {});
    // Ponuda (Approve & send): kartica leada više ne smije izgledati kao da je SMS stigao (28.11.2026, District test).
    await quoteTextStatus(env, client.id, String(res.id || ''), { textFailed: code ? `${reason} ${fixFor('carrier', reason)}` : 'The carrier did not deliver this text. Your Quo number may still need A2P approval, or this number cannot receive texts.' });
    await healthSweep(env, now, client.id).catch((e) => console.error('health notify', e.message));
  } else if (ev.type === 'message.received') {
    const from = toE164(cx.senderIdentifier);
    const word = String(res.text || '').toUpperCase().replace(/[^A-Z]/g, '');
    const cands = from ? (await env.DB.prepare(`SELECT l.id, l.phone FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND l.phone IS NOT NULL AND l.draft_at IS NULL ORDER BY l.created_at DESC LIMIT 1000`).bind(client.id).all()).results : [];
    const lead = cands.find((c) => digits10(c.phone) === digits10(from)) || null;
    if (from && STOP_WORDS.includes(word)) {
      await env.DB.prepare('INSERT OR REPLACE INTO sms_optouts (client_id, phone, at, source) VALUES (?, ?, ?, ?)').bind(client.id, from, now, 'reply').run();
      if (lead) await logEvent(env, lead.id, 'sms_optout', { via: 'quo' });
    } else if (from && START_WORDS.includes(word)) {
      await env.DB.prepare('DELETE FROM sms_optouts WHERE client_id = ? AND phone = ?').bind(client.id, from).run();
      if (lead) await logEvent(env, lead.id, 'sms_optin', { via: 'quo' });
    } else if (lead) {
      await env.DB.prepare(`UPDATE leads SET page = json_set(COALESCE(page, '{}'), '$.repliedAt', ?) WHERE id = ?`).bind(now, lead.id).run();
      await logEvent(env, lead.id, 'customer_replied', { via: 'quo' });
    }
  }
  return json({ ok: true });
}

async function portalGhl(request, env, p, client, ctx) {
  let d = {};
  try { d = JSON.parse(client.data || '{}') || {}; } catch {}
  const cur = d.ghl || {};
  const b = request.method === 'GET' ? {} : await request.json().catch(() => ({}));
  // Koliko leadova je već u GHL-u, koliko čeka i koliko je palo (za karticu u portalu).
  const counts = async () => {
    const r = await env.DB.prepare(`SELECT SUM(CASE WHEN json_extract(l.ghl, '$.contactId') IS NOT NULL AND json_extract(l.ghl, '$.error') IS NULL THEN 1 ELSE 0 END) AS sent,
        SUM(CASE WHEN json_extract(l.ghl, '$.error') IS NOT NULL THEN 1 ELSE 0 END) AS failed, SUM(CASE WHEN l.ghl IS NULL THEN 1 ELSE 0 END) AS waiting
      FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND l.archived_at IS NULL`).bind(client.id).first();
    const o = await env.DB.prepare(`SELECT SUM(CASE WHEN json_extract(l.ghl_order, '$.oppId') IS NOT NULL THEN 1 ELSE 0 END) AS onBoard,
        SUM(CASE WHEN json_extract(l.ghl_order, '$.oppId') IS NULL THEN 1 ELSE 0 END) AS notYet,
        SUM(CASE WHEN json_extract(l.ghl, '$.oppId') IS NOT NULL AND json_extract(l.ghl, '$.ref') IS NULL THEN 1 ELSE 0 END) AS renaming
      FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND l.archived_at IS NULL AND (l.order_no IS NOT NULL OR l.ghl IS NOT NULL)`).bind(client.id).first();
    const ordersAll = await env.DB.prepare('SELECT COUNT(*) AS n FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND l.archived_at IS NULL AND l.order_no IS NOT NULL').bind(client.id).first();
    return { sent: r?.sent || 0, failed: r?.failed || 0, waiting: r?.waiting || 0, orders: ordersAll?.n || 0, onBoard: o?.onBoard || 0, renaming: o?.renaming || 0 };
  };
  // Adresa za webhook depozita (25.11.2026): zlatar je lijepi u GHL workflow (Payment Received → Webhook).
  const origin = new URL(request.url).origin;
  const hookUrl = (g) => (g.hookKey ? `${origin}/api/hooks/ghl/${g.hookKey}` : '');
  // Zadnji događaji poslati GHL workflowima (Automations u portalu).
  const events = async () => (await env.DB.prepare(`SELECT e.ev, e.tag, e.at, e.status, e.error, l.name, l.lead_no FROM ghl_events e LEFT JOIN leads l ON l.id = e.lead_id
      WHERE e.client_id = ? ORDER BY e.at DESC LIMIT 40`).bind(client.id).all().catch(() => ({ results: [] }))).results.map((r) => ({ ev: r.ev, tag: r.tag, at: r.at, status: r.status, error: r.error || null, name: r.name || '', ref: leadRef(r.lead_no) }));
  const pub = async (g) => ({ ...ghlPublic(g), auto: autoOf(d), hookUrl: hookUrl(g), counts: await counts(), events: await events(), eventDefs: EVENTS, fieldDefs: FIELDS });
  if (p === '/api/portal/ghl' && request.method === 'GET') return json(await pub(cur));
  // Token iz polja (ako je upisan) ili sačuvani.
  const tokenFrom = async () => (b.token ? String(b.token).trim() : await openGhlToken(env, client.id, cur.token).catch(() => ''));
  // Polja kontakta za workflowe (jl_page_url, jl_appt_time...): napravi ona koja fale u sub-accountu.
  if (p === '/api/portal/ghl/fields' && request.method === 'POST') {
    const token = await tokenFrom();
    if (!token || !validLocationId(cur.locationId)) return json({ error: 'Connect GoHighLevel first (token and Location ID, then Save).' }, 400);
    try {
      const fields = await ghlEnsureFields(token, cur.locationId, FIELDS, ghlFetch(env));
      const next = { ...cur, fields, fieldsAt: Date.now() };
      await env.DB.prepare(`UPDATE clients SET data = json_set(COALESCE(data, '{}'), '$.ghl', json(?)) WHERE id = ?`).bind(JSON.stringify(next), client.id).run();
      return json(await pub(next));
    } catch (e) { return json({ error: e.status === 401 || e.status === 403 ? 'The token cannot manage custom fields. Add the "View Custom Fields" and "Edit Custom Fields" scopes to the Private Integration, then try again.' : e.message }, 400); }
  }
  if (p === '/api/portal/ghl/calendars' && request.method === 'POST') {
    const loc = String(b.locationId || cur.locationId || '').trim();
    const token = await tokenFrom();
    if (!token || !validLocationId(loc)) return json({ error: 'Paste the Private Integration token and the Location ID first.' }, 400);
    try { return json({ calendars: await ghlCalendars(token, loc, ghlFetch(env)) }); }
    catch (e) { return json({ error: e.status === 401 || e.status === 403 ? 'The token cannot read calendars. Add the "View Calendars" and "Edit Calendar Events" scopes to the Private Integration.' : e.message }, 400); }
  }
  if (p === '/api/portal/ghl/pipelines' && request.method === 'POST') {
    const loc = String(b.locationId || cur.locationId || '').trim();
    const token = await tokenFrom();
    if (!token || !validLocationId(loc)) return json({ error: 'Paste the Private Integration token and the Location ID first.' }, 400);
    try {
      const pipelines = await ghlPipelines(token, loc, ghlFetch(env));
      return json({ pipelines: pipelines.map((pl) => ({ ...pl, guess: guessStages(pl), guessOrder: guessOrderStages(pl) })) });
    } catch (e) { return json({ error: e.status === 401 || e.status === 403 ? 'GoHighLevel refused the token. Check that it belongs to this sub-account and has the contacts and opportunities scopes.' : e.message }, 400); }
  }
  // Leadovi koji nisu prošli u GHL (25.11.2026): razlog po leadu i ponovni pokušaj jednim klikom.
  if (p === '/api/portal/ghl/failed' && request.method === 'GET') {
    const rows = (await env.DB.prepare(`SELECT l.id, l.name, l.lead_no, l.created_at, json_extract(l.ghl, '$.error') AS error, COALESCE(json_extract(l.ghl, '$.tries'), 0) AS tries
        FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND l.archived_at IS NULL AND json_extract(l.ghl, '$.error') IS NOT NULL ORDER BY l.created_at DESC LIMIT 200`).bind(client.id).all()).results;
    return json({ failed: rows.map((r) => ({ id: r.id, ref: leadRef(r.lead_no), name: r.name, at: r.created_at, error: r.error, tries: r.tries })) });
  }
  if (p === '/api/portal/ghl/retry' && request.method === 'POST') {
    if (!cur.enabled) return json({ error: 'Turn on "Send new leads to GoHighLevel" first.' }, 400);
    const r = await env.DB.prepare(`UPDATE leads SET ghl = json_set(ghl, '$.tries', 0) WHERE json_extract(ghl, '$.error') IS NOT NULL AND archived_at IS NULL
        AND form_id IN (SELECT id FROM forms WHERE client_id = ?)`).bind(client.id).run();
    // Prvih 12 odmah, ostali u sljedećim krugovima crona (i stari leadovi, bez obzira na "existing leads").
    const ids = (await env.DB.prepare(`SELECT l.id FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND l.archived_at IS NULL AND json_extract(l.ghl, '$.error') IS NOT NULL ORDER BY l.created_at LIMIT 12`).bind(client.id).all()).results;
    const run = (async () => { for (const x of ids) await ghlSyncLead(env, x.id, new URL(request.url).origin, { retry: true }).catch(() => null); })();
    ctx?.waitUntil?.(run);
    return json({ ok: true, queued: r.meta.changes || 0 });
  }
  // Korisnici sub-accounta za "Assign production cards to" (traži dozvolu View Users na tokenu).
  if (p === '/api/portal/ghl/users' && request.method === 'POST') {
    const loc = String(b.locationId || cur.locationId || '').trim();
    const token = await tokenFrom();
    if (!token || !validLocationId(loc)) return json({ error: 'Paste the Private Integration token and the Location ID first.' }, 400);
    try { return json({ users: await ghlUsers(token, loc, ghlFetch(env)) }); }
    catch (e) { return json({ error: e.status === 401 || e.status === 403 ? 'The token cannot read users. Add the "View Users" scope to the Private Integration, or paste the worker\'s User ID by hand.' : e.message }, 400); }
  }
  if (p === '/api/portal/ghl' && request.method === 'PUT') {
    const next = { ...cur };
    if (b.token) {
      if (!validPit(b.token)) return json({ error: 'That does not look like a GoHighLevel Private Integration token.' }, 400);
      next.token = await sealGhlToken(env, client.id, String(b.token).trim());
      next.tokenHint = `…${String(b.token).trim().slice(-4)}`;
    }
    if (b.disconnect === true) { delete next.token; delete next.tokenHint; next.enabled = false; }
    if ('locationId' in b) { if (b.locationId && !validLocationId(b.locationId)) return json({ error: 'The Location ID is the sub-account ID from Settings > Business Profile.' }, 400); next.locationId = String(b.locationId || '').trim(); }
    if ('pipelineId' in b) next.pipelineId = String(b.pipelineId || '').slice(0, 60);
    if (b.stages && typeof b.stages === 'object') next.stages = Object.fromEntries(GHL_STATUSES.map((k) => [k, String(b.stages[k] || '').slice(0, 60)]).filter(([, v]) => v));
    if (Array.isArray(b.tags)) next.tags = [...new Set(b.tags.map((t) => cleanTag(t)).filter(Boolean))].slice(0, 6);
    if ('pieceTag' in b) next.pieceTag = b.pieceTag !== false;
    if ('note' in b) next.note = b.note !== false;
    if ('enabled' in b) next.enabled = b.enabled === true && !!next.token && validLocationId(next.locationId);
    if ('backfill' in b) next.backfill = b.backfill === true;
    // Proizvodna tabla za radnike (25.11.2026).
    if (b.prod && typeof b.prod === 'object') {
      const pr = { ...(cur.prod || {}) };
      if ('pipelineId' in b.prod) pr.pipelineId = String(b.prod.pipelineId || '').slice(0, 60);
      if (b.prod.stages && typeof b.prod.stages === 'object') pr.stages = Object.fromEntries(ORDER_KEYS.map((k) => [k, String(b.prod.stages[k] || '').slice(0, 60)]).filter(([, v]) => v));
      if ('assignTo' in b.prod) { const v = String(b.prod.assignTo || '').trim(); if (v && !/^[A-Za-z0-9]{6,40}$/.test(v)) return json({ error: 'The User ID is the ID from Settings > My Staff (letters and numbers).' }, 400); pr.assignTo = v; pr.assignName = String(b.prod.assignName || '').slice(0, 80); }
      if ('vision' in b.prod) pr.vision = b.prod.vision === true;
      if ('enabled' in b.prod) pr.enabled = b.prod.enabled === true;
      if (pr.enabled && (!pr.pipelineId || !pr.stages?.placed)) return json({ error: 'Pick the production pipeline and at least the "Order placed" stage first.' }, 400);
      next.prod = pr;
    }
    // Prodajni i proizvodni pipeline nikad isti, ni u jednom smjeru (Ognjen 25.11.2026 izabrao Production kao prodajni):
    // inače bi leadovi sa imenom, mejlom i telefonom išli na tablu radnika.
    if (next.pipelineId && next.prod?.pipelineId && next.pipelineId === next.prod.pipelineId) return json({ error: 'The sales pipeline and the production pipeline must be different, so workers never see customer details.' }, 400);
    // Kalendar i depozit (25.11.2026).
    if (b.calendars && typeof b.calendars === 'object') next.calendars = Object.fromEntries(['online', 'visit'].map((k) => [k, /^[A-Za-z0-9]{0,40}$/.test(String(b.calendars[k] || '')) ? String(b.calendars[k] || '') : '']));
    if ('smsNext' in b) next.smsNext = b.smsNext === true;
    if (b.hook === 'create' && !next.hookKey) next.hookKey = rid(32);
    if (b.hook === 'rotate') next.hookKey = rid(32);
    if (!next.enabled) next.backfill = false;
    // Automations (27.11.2026): događaji za GHL workflowe. Uključenje važi od sada (stari leadovi ne dobijaju zaostale poruke).
    // Od 28.11.2026 postavke žive u clients.data.automation (tab Workflows); ova kartica piše u isto mjesto.
    let autoNext = null;
    if (b.auto && typeof b.auto === 'object') {
      const was = autoOf(d);
      const a = autoSettings({ ...was, ...b.auto, since: was.since });
      if (a.on && !was.on) a.since = Date.now();
      autoNext = a;
    }
    // Uključenje važi samo za nove leadove (stari se ne šalju naknadno, cron gleda zadnja 24 h).
    if (next.enabled && !cur.enabled) next.enabledAt = Date.now();
    await env.DB.prepare(`UPDATE clients SET data = json_set(COALESCE(data, '{}'), '$.ghl', json(?)) WHERE id = ?`).bind(JSON.stringify(next), client.id).run();
    if (autoNext) { await env.DB.prepare(`UPDATE clients SET data = json_set(COALESCE(data, '{}'), '$.automation', json(?)) WHERE id = ?`).bind(JSON.stringify(autoNext), client.id).run(); d.automation = autoNext; }
    return json(await pub(next));
  }
  return json({ error: 'Not found' }, 404);
}

// ---------- Quote poruka (portal) ----------
// Piše poruku iz konačnih izbora (portal ili automatski) i čuva je uz lead. Ispod teksta ide link stranice kupca
// (19.11.2026: kupcu se šalje link sa njegovim dizajnom i ponudama), pa store info zlatara.
async function writeQuote(env, client, lead, b, origin, { auto = false } = {}) {
  let store = client.name;
  try { store = JSON.parse(lead.form_data || '{}').brand?.name || client.name; } catch {}
  const facts = quoteFacts(b, lead, store);
  if (!facts) return null;
  let info = '';
  try { info = quoteInfoText(JSON.parse(client.data || '{}').pricing?.quoteInfo) || ''; } catch {}
  facts.footer = !!info;
  // Porez i dostava, depozit i financiranje (District 1.12.2026): poruka ih pomene jednom rečenicom.
  try { facts.terms = termsSentence(JSON.parse(client.data || '{}').pricing?.terms); } catch {}
  const message = await quoteByAI(env, facts);
  const body = info ? dropSignature(message || quoteTemplate(facts), facts.store, info) : message || quoteTemplate(facts);
  const slot = QUOTE_SLOTS.includes(b.slot) ? b.slot : null;
  // Stanje slota prije nove poruke: "Show on sales page" i njegovo vrijeme ostaju.
  let cur = {};
  if (slot) { try { cur = JSON.parse((await env.DB.prepare('SELECT quotes FROM leads WHERE id = ?').bind(lead.id).first())?.quotes || '{}')?.[slot] || {}; } catch {} }
  const both = slot === 'fit' && cur.show === true;
  const link = lead.page_key ? `${both ? 'See both options side by side' : 'See your design and quote'}: ${origin}/p/${lead.page_key}` : '';
  const out = { message: [body, link, info].filter(Boolean).join('\n\n'), source: message ? 'ai' : 'template' };
  // Poruka ostaje zabilježena za taj lead (Ognjen 19.11.2026): poslije izlaska ili osvježavanja je ista, nova je zamjenjuje.
  if (slot) {
    // Cijena iz poruke se zaključava uz nju (22.11.2026): sa živim cijenama metala stranica kupca bi se inače
    // poslije par dana razlikovala od poslate poruke.
    const price = quotePrice(b.price) ?? facts.total;
    const keep = slot === 'fit' && cur.show ? { show: true, showAt: cur.showAt || null } : {};
    const saved = { ...keep, msg: out.message, source: out.source, spec: quoteSpecToSave(b.spec), total: facts.total, ...(price ? { price } : {}), ...(msgForText(b.msgFor) ? { msgFor: msgForText(b.msgFor) } : {}), edited: false, ...(auto ? { auto: true } : {}), at: Date.now() };
    await env.DB.prepare(`UPDATE leads SET quotes = json_set(COALESCE(quotes, '{}'), '$.${slot}', json(?)) WHERE id = ?`).bind(JSON.stringify(saved), lead.id).run();
    out.saved = saved;
    await logEvent(env, lead.id, 'quote_generated', { slot, source: out.source, auto });
  }
  return out;
}
// Prva poruka bez zlatara (Ognjen 19.11.2026: "neka se prva poruka odmah generiše sa leadom"): Estimated price, tačno
// kako je kupac izabrao, istim računom kao portal. Ne dira poruku koju je zlatar već napravio; pokušava se samo jednom.
// Od 24.11.2026 (District: "add generated message, no reason to wait") i Fits the budget dobija svoju poruku odmah
// ($.autoFit), istim računom kao portal (middleGround + poređenje sa Estimated price); zlatar je i dalje podešava.
async function autoQuote(env, leadId, origin) {
  const row = await env.DB.prepare(`SELECT l.id, l.name, l.answers, l.quotes, l.page_key, f.data AS form_data, c.id AS client_id, c.name AS client_name, c.data AS client_data
      FROM leads l JOIN forms f ON f.id = l.form_id JOIN clients c ON c.id = f.client_id WHERE l.id = ?`).bind(leadId).first();
  if (!row) return null;
  let quotes = {};
  try { quotes = JSON.parse(row.quotes || '{}') || {}; } catch {}
  // Jedan pokušaj po upitu; novi tek kad su cijene sačuvane poslije tog pokušaja (isto pravilo kao upit u catchUp).
  let pricedAt = 1;
  try { pricedAt = Number(JSON.parse(row.client_data || '{}').pricing?.updatedAt) || 1; } catch {}
  const doPicked = !quotes.picked && (Number(quotes.auto) || 0) < pricedAt;
  const doFit = !quotes.fit && (Number(quotes.autoFit) || 0) < pricedAt;
  if (!doPicked && !doFit) return null;
  const mark = (k) => env.DB.prepare(`UPDATE leads SET quotes = json_set(COALESCE(quotes, '{}'), '$.${k}', ?) WHERE id = ?`).bind(Date.now(), leadId).run();
  let pricing = null;
  try { pricing = JSON.parse(row.client_data || '{}').pricing || null; } catch {}
  pricing = await marketPricing(env, pricing);
  const form = JSON.parse(row.form_data || '{}');
  const ls = pricing && leadSpecFrom(pricingSpec(form), pricingAnswers(JSON.parse(row.answers || '{}')));
  const est = ls && estimate(pricing, ls.spec);
  if (!est || est.total == null) { if (doPicked) await mark('auto'); if (doFit) await mark('autoFit'); return null; }
  const client = { id: row.client_id, name: row.client_name, data: row.client_data };
  const lead = { id: row.id, name: row.name, page_key: row.page_key, form_data: row.form_data };
  let out = null;
  if (doPicked) {
    await mark('auto');
    out = await writeQuote(env, client, lead, { ...quoteBody(ls, ls.spec, est), slot: 'picked', spec: ls.spec }, origin, { auto: true });
    if (out) await afterPickedQuote(env, leadId).catch((e) => console.error('after quote', leadId, e.message));
  }
  // Fits the budget postoji samo kad kupac ima gornju granicu budžeta (inače je kartica "Your quote", ista kao izbor).
  const high = ls.budget?.high;
  if (doFit && Number.isFinite(high)) {
    await mark('autoFit');
    // Poređenje ide naspram Estimated price kako ga je zlatar ostavio (ako ga je već podesio), kao u portalu.
    const pickedSaved = quotes.picked?.spec && quotes.picked.spec.type === ls.spec.type ? { ...ls.spec, ...quotes.picked.spec } : ls.spec;
    const pe = estimate(pricing, pickedSaved);
    const orig = pe.total == null ? null : Number(quotes.picked?.price) > 0 ? Number(quotes.picked.price) : pe.total;
    const mg = middleGround(pricing, ls.spec, high, ls.choices);
    const spec = mg?.spec || ls.spec;
    const fe = estimate(pricing, spec);
    if (fe.total != null) {
      const b = { ...quoteBody(ls, spec, fe), slot: 'fit', spec };
      b.changes = specDiff({ ...ls, spec: pickedSaved }, spec);
      if (b.changes.length && orig != null && Math.round(orig) !== Math.round(fe.total)) Object.assign(b, { mode: 'fit', originalTotal: Math.round(orig), inBudget: fe.total <= high });
      const fit = await writeQuote(env, client, lead, b, origin, { auto: true });
      out = out || fit;
    }
  } else if (doFit) await mark('autoFit');
  return out;
}
// Stari automatski prijedlozi (27.11.2026, District: "if someone wants gold it ruins it to recommend silver"; "keep the
// ice, use lower diamonds or moissanite"): Fits the budget koji je napravio sistem, a zlatar ga nije dirao (bez svoje
// cijene i bez izmjene poruke), i koji mijenja boju metala ili skida led, piše se ponovo po novim pravilima.
// "Show on sales page" ostaje kako je zlatar ostavio. Svaki lead se provjerava jednom ($.fitRules = 2), 15 po krugu.
async function refitSweep(env, origin) {
  const rows = (await env.DB.prepare(`SELECT l.id, l.answers, l.quotes, f.data AS form_data, c.data AS client_data FROM leads l JOIN forms f ON f.id = l.form_id JOIN clients c ON c.id = f.client_id
      WHERE l.archived_at IS NULL AND json_type(COALESCE(l.quotes, '{}'), '$.fit') = 'object' AND json_extract(l.quotes, '$.fitRules') IS NULL
      ORDER BY l.created_at DESC LIMIT 15`).all()).results;
  for (const r of rows) {
    const q = parseJson(r.quotes);
    const fit = q.fit || {};
    let redo = false;
    if (!fit.edited && !fit.adjAt && !(Number(fit.price) > 0) && fit.spec) {
      const ls = leadSpecFrom(pricingSpec(parseJson(r.form_data)), pricingAnswers(parseJson(r.answers)));
      if (ls && fit.spec.type === ls.spec.type) {
        const toneOff = metalTone(fit.spec.metal) && metalTone(ls.spec.metal) && metalTone(fit.spec.metal) !== metalTone(ls.spec.metal);
        const iceOff = !!ls.spec.coverage && (!fit.spec.coverage || !fit.spec.stones || /^none$/i.test(fit.spec.stones));
        redo = toneOff || iceOff;
      }
    }
    if (!redo) { await env.DB.prepare(`UPDATE leads SET quotes = json_set(quotes, '$.fitRules', 2) WHERE id = ?`).bind(r.id).run(); continue; }
    await env.DB.prepare(`UPDATE leads SET quotes = json_set(json_remove(quotes, '$.fit'), '$.autoFit', 0, '$.fitRules', 2) WHERE id = ?`).bind(r.id).run();
    await autoQuote(env, r.id, origin).catch((e) => console.error('refit', r.id, e.message));
    if (fit.show === true) await env.DB.prepare(`UPDATE leads SET quotes = json_set(quotes, '$.fit.show', json('true'), '$.fit.showAt', ?) WHERE id = ? AND json_type(quotes, '$.fit') = 'object'`).bind(fit.showAt || fit.at || Date.now(), r.id).run();
    await logEvent(env, r.id, 'fit_rewritten', { from: fit.spec?.metal || null });
  }
}
// ---------- Dnevnik koraka, obavještenje radnji i prva poruka kupcu (21.11.2026) ----------
// Dokaz za zlatara (vrijeme do prvog odgovora, kopirane ponude, statusi) i brzina: radnja dobija mejl čim lead stigne,
// a kupac, ako je radnja to uključila, prvu poruku sa cijenom i linkom svoje stranice za par minuta, i u 11 uveče.
// Ništa se ne šalje bez RESEND_API_KEY + MAIL_FROM (vidi src/mail.js) i bez adresa koje radnja upiše u Pricing tabu.
const REPLY_STATUSES = ['contacted', 'quoted', 'won'];
const EVENTS_SINCE = Date.UTC(2026, 10, 21); // statistika odgovora samo od uvođenja dnevnika (stari leadovi nemaju korake)
const ALERT_WINDOW_MS = 30 * 60_000; // cron dopunjava obavještenja samo za svježe leadove (uključenje ne šalje staru gomilu)
const AUTO_SEND_DELAY_MS = 2 * 60_000; // kupac prvo stigne da vidi sliku; bez slike najkasnije poslije 6 min
const AUTO_SEND_NO_RENDER_MS = 6 * 60_000;
const AUTO_SEND_WINDOW_MS = 2 * 3600_000;
const NOTIFY_PER_RUN = 10;
const ORIGIN_BASE = ORIGIN.replace(/\/$/, '');

async function logEvent(env, leadId, type, meta = null, at = Date.now()) {
  try {
    await env.DB.prepare(`INSERT INTO lead_events (lead_id, client_id, type, at, meta) SELECT l.id, f.client_id, ?, ?, ? FROM leads l LEFT JOIN forms f ON f.id = l.form_id WHERE l.id = ?`)
      .bind(type, at, meta ? JSON.stringify(meta).slice(0, 1000) : null, leadId).run();
  } catch (e) { console.error('event', type, leadId, e.message); }
}
async function markReply(env, leadId, at = Date.now()) {
  try { await env.DB.prepare('UPDATE leads SET first_reply_at = ? WHERE id = ? AND first_reply_at IS NULL').bind(at, leadId).run(); } catch (e) { console.error('reply', leadId, e.message); }
}
function notifySettings(clientData) {
  let p = {};
  try { p = JSON.parse(clientData || '{}').pricing || {}; } catch {}
  return { alertEmails: emailList(p.alertEmails), replyTo: validEmail(p.replyTo), autoSend: p.autoSend === true, autoSendSince: Number(p.autoSendSince) || 0 };
}
function notifyRow(env, leadId) {
  return env.DB.prepare(`SELECT l.*, f.data AS form_data, c.id AS client_id, c.name AS client_name, c.data AS client_data
      FROM leads l JOIN forms f ON f.id = l.form_id JOIN clients c ON c.id = f.client_id WHERE l.id = ?`).bind(leadId).first();
}
function storeName(row) {
  try { return JSON.parse(row.form_data || '{}').brand?.name || row.client_name || 'Your jeweler'; } catch { return row.client_name || 'Your jeweler'; }
}
const pieceName = (a) => (typeof a?.type === 'string' && a.type ? a.type.replace(/[-_]+/g, ' ') : 'custom piece');
const escHtml = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Jednostavan HTML iz teksta: pasusi, prelomi i klikabilni https linkovi (mejl klijenti bolje prikazuju nego čist tekst).
function textToHtml(text) {
  const body = String(text).split(/\n{2,}/).map((par) => `<p style="margin:0 0 14px">${escHtml(par).replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}">${u}</a>`).replace(/\n/g, '<br>')}</p>`).join('');
  return `<div style="font:15px/1.5 -apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#15181d;max-width:600px">${body}</div>`;
}

function leadAlertMail(row, origin) {
  const form = JSON.parse(row.form_data || '{}');
  const a = JSON.parse(row.answers || '{}');
  let quotes = {};
  try { quotes = JSON.parse(row.quotes || '{}') || {}; } catch {}
  const piece = pieceName(a);
  const first = String(row.name || '').split(/\s+/)[0] || 'the customer';
  const lines = [
    `New ${piece} lead from ${row.name}`,
    [`Email: ${row.email}`, row.phone ? `Phone: ${row.phone}${areaOf(row.phone) ? ` (${areaOf(row.phone).label}, by area code)` : ''}` : ''].filter(Boolean).join('\n'),
    a.vision ? `What they want:\n"${String(a.vision).slice(0, 600)}"` : '',
    leadDetails(form, a).slice(0, 14).map((d) => `${d.label}: ${d.value}`).join('\n'),
    quotes.picked?.msg ? `Ready-to-send quote message:\n\n${quotes.picked.msg}` : '',
    row.page_key ? `Their design and quote page: ${origin}/p/${row.page_key}?preview=1` : '',
    `Open your portal: ${origin}/portal`,
    `Reply to this email to answer ${first} directly.`,
  ].filter(Boolean);
  const text = lines.join('\n\n');
  return { subject: `New lead: ${row.name}, ${piece}`, text, html: textToHtml(text) };
}

async function alertShop(env, leadId, origin = ORIGIN_BASE) {
  if (!mailOn(env)) return null;
  const row = await notifyRow(env, leadId);
  if (!row || row.alerted_at) return null;
  const s = notifySettings(row.client_data);
  if (!s.alertEmails.length) return null;
  const claim = await env.DB.prepare('UPDATE leads SET alerted_at = ? WHERE id = ? AND alerted_at IS NULL').bind(Date.now(), leadId).run();
  if (!claim.meta.changes) return null;
  const mail = leadAlertMail(row, origin);
  try {
    const r = await sendMail(env, { to: s.alertEmails, subject: mail.subject, text: mail.text, html: mail.html, replyTo: row.email, fromName: `${storeName(row)} leads` });
    await logEvent(env, leadId, 'alert_sent', { to: s.alertEmails.length, id: r.id || null });
    return r;
  } catch (e) {
    // Pokušava se ponovo u sljedećem krugu crona, dok je lead svjež (ALERT_WINDOW_MS).
    await env.DB.prepare('UPDATE leads SET alerted_at = NULL WHERE id = ?').bind(leadId).run();
    await logEvent(env, leadId, 'alert_failed', { error: String(e.message).slice(0, 200) });
    console.error('lead alert', leadId, e.message);
    return null;
  }
}

// Prva poruka kupcu mejlom: sačuvana Estimated price poruka (sa linkom stranice i store infom), odgovor ide radnji.
// Samo kad je radnja uključila, upisala adresu za odgovore, lead je poslije uključenja, nov i niko mu još nije odgovorio.
async function autoSendFirst(env, leadId) {
  if (!mailOn(env)) return null;
  const row = await notifyRow(env, leadId);
  if (!row || row.auto_sent_at || row.first_reply_at || (row.status && row.status !== 'new')) return null;
  // Kad su Automations uključene i korak Quote sent aktivan, prvu ponudu šalje on (Approve & send); mejl preko Resenda bi bio dupli.
  const au = autoOf(parseJson(row.client_data));
  if (au.on && au.offer !== false && !au.disabled.quote_ready) return null;
  const s = notifySettings(row.client_data);
  if (!s.autoSend || !s.replyTo || !s.autoSendSince || row.created_at < s.autoSendSince) return null;
  let quotes = {};
  try { quotes = JSON.parse(row.quotes || '{}') || {}; } catch {}
  const msg = typeof quotes.picked?.msg === 'string' ? quotes.picked.msg.trim() : '';
  if (!msg) return null;
  const at = Date.now();
  const claim = await env.DB.prepare('UPDATE leads SET auto_sent_at = ? WHERE id = ? AND auto_sent_at IS NULL AND first_reply_at IS NULL').bind(at, leadId).run();
  if (!claim.meta.changes) return null;
  const store = storeName(row);
  const a = JSON.parse(row.answers || '{}');
  const text = `${msg}\n\nYou are getting this email because you asked ${store} for a custom design. Just reply to talk to us.`;
  try {
    const r = await sendMail(env, { to: row.email, subject: `Your custom ${pieceName(a)} design from ${store}`, text, html: textToHtml(text), replyTo: s.replyTo, fromName: store });
    await logEvent(env, leadId, 'auto_sent', { id: r.id || null }, at);
    await markReply(env, leadId, at);
    return r;
  } catch (e) {
    // Ne šalje se ponovo (ako je mejl ipak otišao, kupac ne smije dobiti dva); zlatar odgovara ručno kao i do sada.
    await logEvent(env, leadId, 'auto_send_failed', { error: String(e.message).slice(0, 200) });
    console.error('auto send', leadId, e.message);
    return null;
  }
}

async function notifySweep(env) {
  if (!mailOn(env)) return;
  const now = Date.now();
  // Lokalne provjere (DEV_MODE): NOTIFY_TEST_DELAY_MS skraćuje čekanja da test ne traje minutima.
  const test = env.DEV_MODE === '1' && env.NOTIFY_TEST_DELAY_MS != null ? Number(env.NOTIFY_TEST_DELAY_MS) : null;
  const alertDelay = test ?? 60_000;
  const sendDelay = test ?? AUTO_SEND_DELAY_MS;
  const noRender = test ?? AUTO_SEND_NO_RENDER_MS;
  const alerts = (await env.DB.prepare(`SELECT l.id FROM leads l JOIN forms f ON f.id = l.form_id JOIN clients c ON c.id = f.client_id
      WHERE l.alerted_at IS NULL AND l.created_at < ? AND l.created_at > ? AND json_array_length(COALESCE(json_extract(c.data, '$.pricing.alertEmails'), '[]')) > 0
      ORDER BY l.created_at LIMIT ${NOTIFY_PER_RUN}`).bind(now - alertDelay, now - ALERT_WINDOW_MS).all()).results;
  for (const r of alerts) await alertShop(env, r.id, ORIGIN_BASE).catch((e) => console.error('sweep alert', r.id, e.message));
  const sends = (await env.DB.prepare(`SELECT l.id FROM leads l JOIN forms f ON f.id = l.form_id JOIN clients c ON c.id = f.client_id
      WHERE l.auto_sent_at IS NULL AND l.first_reply_at IS NULL AND l.archived_at IS NULL AND COALESCE(l.status, 'new') = 'new' AND json_extract(c.data, '$.pricing.autoSend') = 1
        AND json_type(COALESCE(l.quotes, '{}'), '$.picked') = 'object' AND l.created_at > ? AND l.created_at < ?
        AND (l.created_at < ? OR EXISTS (SELECT 1 FROM renders r WHERE r.lead_id = l.id AND r.kind IS NULL AND r.status = 'ok'))
      ORDER BY l.created_at LIMIT ${NOTIFY_PER_RUN}`).bind(now - AUTO_SEND_WINDOW_MS, now - sendDelay, now - noRender).all()).results;
  for (const r of sends) await autoSendFirst(env, r.id).catch((e) => console.error('sweep send', r.id, e.message));
}

// Vrijeme do prvog odgovora za portal: zadnjih 30 dana (od uvođenja dnevnika), medijana u minutama.
async function replySpeed(env, clientId) {
  const since = Math.max(EVENTS_SINCE, Date.now() - 30 * 864e5);
  const rows = (await env.DB.prepare(`SELECT l.created_at, l.first_reply_at, l.auto_sent_at FROM leads l JOIN forms f ON f.id = l.form_id
      WHERE f.client_id = ? AND l.created_at >= ? ORDER BY l.created_at DESC LIMIT 1000`).bind(clientId, since).all()).results;
  const mins = rows.filter((r) => r.first_reply_at).map((r) => Math.max(0, (r.first_reply_at - r.created_at) / 60_000)).sort((x, y) => x - y);
  const mid = mins.length ? (mins.length % 2 ? mins[(mins.length - 1) / 2] : (mins[mins.length / 2 - 1] + mins[mins.length / 2]) / 2) : null;
  return { since, leads: rows.length, replied: mins.length, auto: rows.filter((r) => r.auto_sent_at).length, medianMin: mid == null ? null : Math.round(mid * 10) / 10 };
}

// Sačuvane poruke po leadu: picked = Estimated price, fit = Fits the budget (vidi migraciju 0023).
const QUOTE_SLOTS = ['picked', 'fit'];
function quoteMessageText(v) {
  if (typeof v !== 'string') return null;
  return v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').slice(0, 4000);
}
// Izbori za koje je poruka napisana (da se radni sto vrati na njih): samo kratki tekstovi i brojevi.
function quoteSpecToSave(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
  const out = {};
  for (const [k, v] of Object.entries(s).slice(0, 30)) {
    if (!/^[a-z]{1,20}$/i.test(k)) continue;
    if (typeof v === 'string') out[k] = v.slice(0, 200);
    else if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
    else if (v === true) out[k] = true; // certified (GIA/IGI)
  }
  return out;
}
function leadQuotes(raw) {
  let q = {};
  try { q = JSON.parse(raw || '{}') || {}; } catch {}
  return Object.fromEntries(QUOTE_SLOTS.filter((k) => q[k] && (typeof q[k].msg === 'string' || q[k].spec || q[k].price)).map((k) => [k, {
    msg: typeof q[k].msg === 'string' ? q[k].msg : null, source: q[k].source === 'ai' ? 'ai' : 'template', spec: q[k].spec || null,
    price: quotePrice(q[k].price), msgFor: msgForText(q[k].msgFor) || null, show: q[k].show === true, edited: !!q[k].edited, at: q[k].at || null }]));
}
const msgForText = (v) => (typeof v === 'string' && v.length <= 4000 ? v : undefined);
// Konačna cijena koju zlatar upiše ili namjesti sliderom (cijeli dolari).
function quotePrice(v) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n > 0 && n <= 5e6 ? n : null;
}
// Store info zlatara (adresa, radno vrijeme, rokovi izrade, uslovi): ide doslovno na kraj SVAKE quote poruke
// (Ognjen 19.11.2026, District). Čuva se uz cijene (pricing.quoteInfo); emoji i novi redovi ostaju kako su upisani.
function quoteInfoText(v) {
  const t = String(v ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').split('\n').map((x) => x.replace(/\s+$/, '')).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return t ? t.slice(0, 1200) : undefined;
}
// Činjenice samo iz konačnih izbora zlatara; tekst ograničen, cijena mora ostati tačno ona iz kalkulatora.
function quoteFacts(b, lead, store) {
  const str = (v, n = 60) => String(v ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, n);
  const total = Math.round(Number(b?.total));
  if (!Number.isFinite(total) || total <= 0 || total > 5e6) return null;
  const piece = str(b.piece, 30).toLowerCase() || 'piece';
  const teeth = b.teeth && typeof b.teeth === 'object' ? { top: Math.max(0, Math.min(10, Math.round(Number(b.teeth.top) || 0))), bottom: Math.max(0, Math.min(10, Math.round(Number(b.teeth.bottom) || 0))) } : null;
  const lines = (Array.isArray(b.lines) ? b.lines : []).slice(0, 8).map((x) => ({ label: str(x?.label, 140), amount: Math.round(Number(x?.amount) || 0) })).filter((x) => x.label);
  return {
    store: str(store, 60), first: /^[A-Za-zÀ-ž][A-Za-zÀ-ž'-]*$/.test(str(lead.name, 60).split(' ')[0]) ? str(lead.name, 60).split(' ')[0] : 'there', piece,
    metal: str(b.metal), karat: str(b.karat, 12), ice: str(b.ice, 30), stones: str(b.stones, 40), clarity: str(b.clarity, 12), cut: str(b.cut, 40),
    teeth, total, price: `$${total.toLocaleString('en-US')}`,
    molding: lines.some((x) => /molding/i.test(x.label)),
    ...fitFacts(b, total, str),
  };
}
// "Fits the budget" (District 19.11.2026, Enrique): poruka kao "to fit your budget, these are the changes: from gold to
// silver, from lab diamonds to moissanite, this would run you $880". Samo kad ima izmjena i drugačiju cijenu od izabranog.
function fitFacts(b, total, str) {
  const orig = Math.round(Number(b?.originalTotal));
  const changes = (Array.isArray(b?.changes) ? b.changes : []).slice(0, 6)
    .map((c) => ({ what: str(c?.what, 20), from: str(c?.from, 50), to: str(c?.to, 50) }))
    .filter((c) => c.what && c.to && c.from.toLowerCase() !== c.to.toLowerCase())
    // Karat i čistoća koji samo nestanu (zlato u srebro, prirodni dijamanti u moissanite) se podrazumijevaju.
    .filter((c) => !(['Karat', 'Clarity'].includes(c.what) && /^(none|)$/i.test(c.to)));
  if (b?.mode !== 'fit' || !changes.length || !Number.isFinite(orig) || orig <= 0 || orig > 5e6 || orig === total) return {};
  // Ako ni predlog ne stane u budžet, poruka ne smije reći da staje: "to get closer to your budget".
  return { fit: true, changes, original: `$${orig.toLocaleString('en-US')}`, budget: str(b.budget, 40), toFit: b.inBudget === false ? 'To get closer to your budget' : 'To fit your budget' };
}
// "Gold to Silver", "Teeth: 6 top + 6 bottom to 4 top + 4 bottom"; "none" dobija riječi ("no stones", "not iced").
function changeLine(c) {
  const none = (v) => (/^(none|)$/i.test(v) ? (c.what === 'Stones' ? 'no stones' : c.what === 'Ice' ? 'not iced' : c.what === 'Cut' ? 'polished' : 'none') : v);
  const label = ['Teeth', 'Karat', 'Clarity', 'Cut'].includes(c.what) ? `${c.what}: ` : '';
  return `${label}${none(c.from)} to ${none(c.to)}`;
}
function quoteSpecLine(f) {
  const metal = [f.karat, f.metal].filter(Boolean).join(' ');
  const teeth = f.teeth ? [f.teeth.top ? `${f.teeth.top} top` : '', f.teeth.bottom ? `${f.teeth.bottom} bottom` : ''].filter(Boolean).join(' + ') : '';
  const ice = f.ice ? `${f.ice.toLowerCase()} with ${[f.clarity, f.stones].filter(Boolean).join(' ').toLowerCase()}` : '';
  const cut = f.cut && !/polished|solid/i.test(f.cut) ? `${f.cut.toLowerCase()} finish` : '';
  return [teeth ? `${teeth} ${f.piece}` : f.piece, metal && `in ${metal}`, ice, cut].filter(Boolean).join(', ');
}
// Kad ispod ide store info, poruka se ne potpisuje (Ognjen 19.11: "District Jewelers Denver" na kraju ne treba).
// Sa kraja se skidaju kratki redovi koji su samo pozdrav ili ime radnje (iz imena forme ili prvog reda store infa).
function dropSignature(text, store, info) {
  const words = (v) => String(v || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean);
  const name = new Set([...words(store), ...words(String(info).split('\n')[0]), 'the', 'team', 'from', 'at', 'and', 'co', 'inc', 'llc']);
  const closing = /^(best|kind|warm|warmest)?\s*(regards|wishes)|^(sincerely|thanks|thank you|cheers|warmly|talk soon|all the best)[\s,!.]*$/i;
  const lines = String(text).split('\n');
  while (lines.length > 1) {
    const last = lines[lines.length - 1].trim();
    const w = words(last);
    if (!last) { lines.pop(); continue; }
    if (w.length <= 6 && (closing.test(last) || w.every((x) => name.has(x)))) { lines.pop(); continue; }
    break;
  }
  return lines.join('\n').trim();
}
// Rečenice o uslovima iz Pricing → Quote & alerts → Deposit and terms (bez iznosa u dolarima).
function termsSentence(t) {
  if (!t || typeof t !== 'object') return '';
  const dep = Number(t.deposit) > 0 ? `A ${Math.round(Number(t.deposit))}% deposit starts the order${/full/i.test(t.depositNote || '') ? ', and full payment is welcome' : ''}.` : '';
  const fin = String(t.financing || '').trim();
  return [t.taxShipping !== false ? 'Sales tax and shipping are not included in this estimate.' : '', dep, fin ? (/[.!]$/.test(fin) ? fin : `${fin}.`) : ''].filter(Boolean).join(' ');
}
function quoteTemplate(f) {
  if (f.fit) {
    return `Hi ${f.first}, thank you for designing your ${f.piece} with ${f.store}!\n\n${f.toFit}${f.budget ? ` (${f.budget})` : ''}, these are the changes we would make:\n${f.changes.map((c) => `- ${changeLine(c)}`).join('\n')}\n\nThat makes it ${quoteSpecLine(f)}, and it would run you ${f.price}${f.molding ? ' (molding included)' : ''} instead of ${f.original} for the original design.${f.terms ? `\n\n${f.terms}` : ''}\n\nLet me know if that sounds fair and we will get started.${f.footer ? '' : `\n\n${f.store}`}`;
  }
  return `Hi ${f.first}, thank you for designing your ${f.piece} with ${f.store}!\n\nHere is your quote: ${quoteSpecLine(f)}.\n\nTotal: ${f.price}${f.molding ? ' (molding included)' : ''}.${f.terms ? `\n\n${f.terms}` : ''}\n\nReply here if you would like to move forward or adjust anything, and we will set up the next step.${f.footer ? '' : `\n\n${f.store}`}`;
}
async function quoteByAI(env, f) {
  if (!env.AI?.run) return null;
  if (f.fit) return fitByAI(env, f);
  const sys = 'You write short quote messages that a jewelry store sends to a customer by text message. Plain US English, warm and premium, no emojis, no hashtags, no markdown, no em dashes. 55 to 95 words. Start with "Hi <first name>,". Thank them for their design, then describe the quoted piece in one natural sentence using only the given specs. It is a quote for a piece to be made: never say it is already made or created. State the total price exactly as given, written exactly the same way. Say molding is included only if told so. Do not invent anything: no deadlines, deposits, discounts, warranties, shipping or extra options. End with an invitation to reply to move forward or adjust anything.';
  const user = `Store: ${f.store}\nCustomer first name: ${f.first}\nPiece: ${quoteSpecLine(f)}\nTotal price: ${f.price}\nMolding included: ${f.molding ? 'yes' : 'no'}${f.terms ? `\nAlso mention once, in one short sentence in your own words and without any dollar amounts: ${f.terms}` : ''}\n${f.footer ? 'Do not sign the message: the store details are added below it automatically.' : 'After the invitation, add an empty line and the store name on its own line.'}`;
  try {
    const run = env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', { messages: [{ role: 'system', content: sys }, { role: 'user', content: user }], max_tokens: 320, temperature: 0.6 });
    const r = await Promise.race([run, new Promise((ok) => setTimeout(() => ok(null), 15000))]);
    const text = String(r?.response || '').trim().replace(/^["']|["']$/g, '').replace(/—/g, ',').replace(/\n{3,}/g, '\n\n');
    // Provjera: tačna cijena, bez drugih iznosa, razumna dužina; inače standardna poruka.
    const amounts = [...text.matchAll(/\$\s?\d{1,3}(?:,\d{3})*(?:\.\d+)?(?!\d)|\$\s?\d+(?:\.\d+)?/g)].map((m) => m[0].replace(/\s/g, ''));
    const why = !text.includes(f.price) ? 'price missing' : amounts.some((a) => a !== f.price) ? `other amount ${amounts.join(' ')}` : text.length > 900 ? 'too long' : text.length < 80 ? 'too short' : '';
    if (why) { console.log('quote AI rejected:', why, JSON.stringify(text.slice(0, 300))); return null; }
    return text;
  } catch (e) {
    console.log('quote AI failed', e?.message || e);
    return null;
  }
}

// Poruka "Fits the budget": izmjene od-do, nova cijena naspram cijene izabranog; provjera kao kod obične poruke.
async function fitByAI(env, f) {
  const sys = 'You write short text messages that a jewelry store sends to a customer whose design came out above their budget. Friendly, relaxed and personal, like the jeweler texting a regular customer. Plain US English, no emojis, no hashtags, no markdown, no em dashes. 60 to 110 words. Start with "Hi <first name>,". Introduce the changes with exactly the given lead-in phrase, then list EVERY given change on its own line starting with "- ", worded exactly as given. Then say what the piece would run them, the new total exactly as given, and compare it with the original design price exactly as given. It is a quote for a piece to be made. Do not invent anything: no other changes, deadlines, deposits, discounts, warranties or shipping. End by asking if it sounds fair and inviting them to reply. Follow this format, with your own warm wording:\n\nHi <first name>,\n\nThank you for designing your <piece> with us! <lead-in>, these are the changes we would make:\n- <change 1>\n- <change 2>\n\nWith those changes it would run you <new total>, compared to <original design price> for the original design.\n\nLet me know if that sounds fair and we can get started.';
  const user = `Store: ${f.store}\nCustomer first name: ${f.first}\nCustomer budget: ${f.budget || 'not given'}\nLead-in phrase: ${f.toFit}\nChanges:\n${f.changes.map((c) => `- ${changeLine(c)}`).join('\n')}\nPiece after the changes: ${quoteSpecLine(f)}\nNew total: ${f.price}\nOriginal design price: ${f.original}\nMolding included: ${f.molding ? 'yes' : 'no'}${f.terms ? `\nAlso mention once, in one short sentence in your own words and without any dollar amounts: ${f.terms}` : ''}\n${f.footer ? 'Do not sign the message: the store details are added below it automatically.' : 'After the question, add an empty line and the store name on its own line.'}`;
  try {
    const run = env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', { messages: [{ role: 'system', content: sys }, { role: 'user', content: user }], max_tokens: 360, temperature: 0.5 });
    const r = await Promise.race([run, new Promise((ok) => setTimeout(() => ok(null), 15000))]);
    const text = String(r?.response || '').trim().replace(/^["']|["']$/g, '').replace(/—/g, ',').replace(/\n{3,}/g, '\n\n');
    const amounts = [...text.matchAll(/\$\s?\d{1,3}(?:,\d{3})*(?:\.\d+)?(?!\d)|\$\s?\d+(?:\.\d+)?/g)].map((m) => m[0].replace(/\s/g, ''));
    const lower = text.toLowerCase();
    const lost = f.changes.find((c) => !/^none$/i.test(c.to) && !lower.includes(String(c.to).toLowerCase()));
    const why = !text.includes(f.price) ? 'price missing' : !text.includes(f.original) ? 'original price missing' : amounts.some((a) => a !== f.price && a !== f.original) ? `other amount ${amounts.join(' ')}` : lost ? `change missing ${lost.what}` : text.length > 1000 ? 'too long' : text.length < 80 ? 'too short' : '';
    if (why) { console.log('fit AI rejected:', why, JSON.stringify(text.slice(0, 300))); return null; }
    return text;
  } catch (e) {
    console.log('fit AI failed', e?.message || e);
    return null;
  }
}

// ---------- Žive cijene metala (22.11.2026) ----------
// api.gold-api.com (bez ključa), keš u Workeru 15 min; ako izvor ne odgovori, računa se sa zlatarevim brojem.
const MARKET_TTL = 900;
async function getMarket(env) {
  const key = new Request('https://market.jewelrylead.invalid/spot/v1');
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  try { const hit = cache && (await cache.match(key)); if (hit) return await hit.json(); } catch {}
  const base = env.MARKET_BASE || 'https://api.gold-api.com';
  const out = { at: Date.now(), source: 'gold-api.com' };
  await Promise.all(MARKET_METALS.map(async (m) => {
    try {
      const r = await fetch(`${base}/price/${m.symbol}`, { signal: AbortSignal.timeout(3500) });
      const j = await r.json();
      if (Number(j.price) > 0) { out[m.key] = Math.round((j.price / OZ) * 100) / 100; out[`${m.key}Oz`] = Number(j.price); if (j.updatedAt) out[`${m.key}At`] = j.updatedAt; }
    } catch (e) { console.log('market', m.symbol, e.message); }
  }));
  if (MARKET_METALS.some((m) => out[m.key]) && cache) {
    try { await cache.put(key, new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json', 'cache-control': `max-age=${MARKET_TTL}` } })); } catch {}
  }
  return out;
}
const marketPricing = async (env, pricing) => (pricing ? applyMarket(pricing, await getMarket(env).catch(() => null)) : pricing);

// ---------- Kalkulator cijene (portal) ----------
// Samo izbori koji ulaze u cijenu, kao natpisi; vrijednosti iz odgovora kupca uz lead.
const CUT_FIELD = /(^|_)cut$/;
function pricingSpec(form) {
  const fields = (form?.steps || []).filter((st) => st.enabled !== false).flatMap((st) => st.fields || []).filter((f) => f.enabled !== false);
  const opts = (f) => (f?.options || []).map((o) => ({ value: o.value, label: o.label }));
  const by = (id) => fields.find((f) => f.id === id);
  // Veličina komada (22.11.2026) za kamenje po površini: ključ bez prefiksa komada (chain_length -> length).
  const dims = {};
  for (const f of fields) { const k = dimKey(f.id); if (k) dims[k] = [...(dims[k] || []), ...opts(f)]; }
  // Izbori po komadu (perPiece): radni sto nudi samo ono što taj komad ima u formi.
  const per = Object.fromEntries(['metal', 'karat', 'stones', 'coverage', 'clarity'].map((k) => [k, by(k)?.perPiece || null]).filter(([, v]) => v));
  // Stilovi lanca i narukvice (25.11.2026) za izbor reda u katalogu težina u Pricing tabu.
  const styles = Object.fromEntries(['chain', 'bracelet'].map((t) => [t, (Array.isArray(form?.styles?.[t]) ? form.styles[t] : []).filter((o) => o && o.value).map((o) => ({ value: String(o.value), label: String(o.label || o.value) }))]).filter(([, v]) => v.length));
  return { styles, type: opts(by('type')), metal: opts(by('metal')), karat: opts(by('karat')), stones: opts(by('stones')), coverage: opts(by('coverage')), clarity: opts(by('clarity')), budget: opts(by('budget')), cut: fields.filter((f) => CUT_FIELD.test(f.id)).flatMap(opts), dims, per };
}
function pricingAnswers(a) {
  const out = {};
  for (const k of ['type', 'metal', 'karat', 'stones', 'coverage', 'clarity', 'style', 'budget', 'teeth']) if (a[k] != null && a[k] !== '') out[k] = String(a[k]).slice(0, 200);
  const cut = Object.keys(a).find((k) => CUT_FIELD.test(k) && a[k]);
  if (cut) out.cut = String(a[cut]).slice(0, 80);
  for (const [k, v] of Object.entries(a)) { const d = dimKey(k); if (d && v != null && v !== '' && typeof v !== 'object') out[`d_${d}`] = String(v).slice(0, 60); }
  return out;
}
// Tabela cijena: samo brojevi >= 0, ključevi kratki, ograničen broj stavki.
function cleanPricing(p) {
  const n = (v) => { const x = Number(v); return Number.isFinite(x) && x >= 0 && x < 1e7 ? Math.round(x * 100) / 100 : undefined; };
  const map = (o, depth = 1) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).slice(0, 80).map(([k, v]) => [String(k).toLowerCase().slice(0, 60), depth > 1 ? map(v, depth - 1) : n(v)]).filter(([, v]) => v !== undefined && (typeof v !== 'object' || Object.keys(v).length)));
  // Grillz cjenovnik (18.11.2026): brojevi ili ugniježđene tabele do 3 nivoa (grillz.sets.6.10k).
  const tree = (o, depth) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).slice(0, 80).map(([k, v]) => [String(k).toLowerCase().slice(0, 60), v && typeof v === 'object' ? (depth > 1 ? tree(v, depth - 1) : undefined) : n(v)]).filter(([, v]) => v !== undefined && (typeof v !== 'object' || Object.keys(v).length)));
  return { goldSpot: n(p?.goldSpot), markup: n(p?.markup), markupGold: n(p?.markupGold), metals: map(p?.metals), grams: map(p?.grams), labor: map(p?.labor), stones: map(p?.stones, 2), setting: n(p?.setting), cuts: map(p?.cuts),
    // Rok ponude na stranici kupca u satima (prazno = 48, 0 = bez odbrojavanja).
    offerHours: n(p?.offerHours) != null ? Math.min(720, n(p?.offerHours)) : undefined,
    live: Object.fromEntries(MARKET_METALS.map((m) => [m.key, p?.live?.[m.key] !== false])), grillz: cleanGrillz(p?.grillz, tree), quoteInfo: quoteInfoText(p?.quoteInfo), depositUrl: httpsUrl(p?.depositUrl), bookingUrl: httpsUrl(p?.bookingUrl),
    // Obavještenja i prva poruka (21.11.2026): kome ide mejl o leadu, na koju adresu kupac odgovara, da li prva poruka ide sama.
    alertEmails: emailList(p?.alertEmails), replyTo: validEmail(p?.replyTo) || undefined, autoSend: p?.autoSend === true,
    // Težine lanaca iz kataloga (25.11.2026): uključeno + koji red kataloga ide uz koji stil forme ('' = grami po komadu).
    // Districtova tabela dijamanata (27.11.2026): red po veličini (m10 = 1.0 mm ... m100 = 10.0 mm), karat na 4 decimale.
    // Tok ponude na stranici kupca (27.11.2026): otkrivanje opcije u budžetu, osvježena ponuda, prag metala, popust.
    offer: map(p?.offer),
    diamonds: cleanDiamonds(p?.diamonds),
    diamondRules: { ...Object.fromEntries(Object.entries(p?.diamondRules && typeof p.diamondRules === 'object' ? p.diamondRules : {}).filter(([k]) => /^[a-zA-Z][a-zA-Z0-9]{0,29}$/.test(k)).slice(0, 30).map(([k, v]) => [k, n(v)]).filter(([, v]) => v !== undefined)),
      // Složena ugradnja (invisible, tension...): lista riječi koje se traže u izboru ugradnje i stilu.
      ...(Array.isArray(p?.diamondRules?.complexSettings) ? { complexSettings: p.diamondRules.complexSettings.map((x) => cleanText(x, 30).toLowerCase()).filter(Boolean).slice(0, 12) } : {}) },
    settingExtra: map(p?.settingExtra), watch: map(p?.watch, 2),
    // District 1.12.2026: moissanite tabela, težine komada, hitne narudžbe, uslovi ponude i pravila sata.
    moissanite: cleanMoissanite(p?.moissanite), weights: cleanWeights(p?.weights),
    rush: cleanFlat(p?.rush, ['week1', 'week2']),
    engraving: cleanFlat(p?.engraving, ['perLetter']),
    terms: cleanTerms(p?.terms),
    watchRules: cleanFlags(p?.watchRules, ['includesWatch', 'caseSizeFixed', 'noMoissaniteOnGold']),
    chainWeights: p?.chainWeights && typeof p.chainWeights === 'object' ? {
      on: p.chainWeights.on === true,
      map: Object.fromEntries(Object.entries(p.chainWeights.map && typeof p.chainWeights.map === 'object' ? p.chainWeights.map : {}).slice(0, 60)
        .filter(([k, v]) => /^[a-z0-9 _-]{1,40}$/.test(k) && (v === '' || chainLine(v))).map(([k, v]) => [k, v])),
    } : undefined };
}

// ---------- District 1.12.2026: nova polja cijena ----------
const cleanText = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const cleanNum = (v, dec = 2) => { const x = Number(v); return Number.isFinite(x) && x >= 0 && x < 1e7 ? Math.round(x * 10 ** dec) / 10 ** dec : undefined; };
// Ravan objekat sa dozvoljenim ključevima (camelCase ostaje) i brojevima >= 0; prazno = nema ključa.
function cleanFlat(o, keys, dec = 2) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return undefined;
  const out = Object.fromEntries(keys.map((k) => [k, cleanNum(o[k], dec)]).filter(([, v]) => v !== undefined));
  return Object.keys(out).length ? out : undefined;
}
function cleanFlags(o, keys) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return undefined;
  const out = Object.fromEntries(keys.filter((k) => typeof o[k] === 'boolean').map((k) => [k, o[k]]));
  return Object.keys(out).length ? out : undefined;
}
function cleanTerms(t) {
  if (!t || typeof t !== 'object' || Array.isArray(t)) return undefined;
  const out = {};
  const dep = cleanNum(t.deposit);
  if (dep !== undefined) out.deposit = Math.min(100, dep);
  if (typeof t.depositNote === 'string') out.depositNote = cleanText(t.depositNote, 200);
  if (typeof t.taxShipping === 'boolean') out.taxShipping = t.taxShipping;
  if (typeof t.financing === 'string') out.financing = cleanText(t.financing, 200);
  return Object.keys(out).length ? out : undefined;
}
// Grillz tabela (tree, ključevi malim slovima) + moissaniteSetting koji zadržava camelCase ključ.
function cleanGrillz(g, tree) {
  const out = tree(g, 3);
  delete out.moissanitesetting;
  const ms = cleanFlat(g?.moissaniteSetting, ['invisible', 'jumbo', 'mosaic']);
  if (ms) out.moissaniteSetting = ms;
  return out;
}
// Moissanite tabela: red po veličini (m08 = 0.8 mm ... m100 = 10 mm), oblici (fancy) sa redovima, rad i minimumi po vrsti ugradnje.
function cleanMoissanite(m) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return undefined;
  const KINDS = ['pave', 'accent', 'center'];
  const chart = Object.fromEntries(Object.entries(m.chart && typeof m.chart === 'object' ? m.chart : {}).filter(([k]) => /^m\d{2,3}$/.test(k)).slice(0, 60).map(([k, v]) => {
    const r = Object.fromEntries(['ct', 'stone', 'labor'].map((c) => [c, cleanNum(v?.[c], c === 'ct' ? 4 : 2)]).filter(([, x]) => x !== undefined));
    if (KINDS.includes(v?.kind)) r.kind = v.kind;
    return [k, r];
  }).filter(([, v]) => Object.keys(v).length));
  const fancy = Object.fromEntries(Object.entries(m.fancy && typeof m.fancy === 'object' ? m.fancy : {}).filter(([k]) => /^[a-z]{3,20}$/.test(k)).slice(0, 20).map(([k, rows]) => [k, (Array.isArray(rows) ? rows : []).slice(0, 20).map((r) => ({
    size: cleanText(r?.size, 20), mm: cleanNum(r?.mm, 1), ct: cleanNum(r?.ct, 3), stone: cleanNum(r?.stone), labor: cleanNum(r?.labor),
  })).filter((r) => r.size && r.stone !== undefined && r.ct !== undefined).map((r) => Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined)))]).filter(([, v]) => v.length));
  const KEYS = ['pave', 'accent', 'center', 'bezelCenter', 'bezelAccent', 'channel', 'tennis'];
  return { on: m.on !== false, chart, fancy, labor: cleanFlat(m.labor, KEYS) || {}, min: cleanFlat(m.min, KEYS) || {} };
}
// Težine: tabele po komadu (redovi kao u xlsx) i množioci metala.
function cleanWeights(w) {
  if (!w || typeof w !== 'object' || Array.isArray(w)) return undefined;
  const list = (a, max) => (Array.isArray(a) ? a.slice(0, max) : []);
  const K3 = ['10k', '14k', '18k'];
  const mult = (o, keys) => cleanFlat(o, keys, 3) || {};
  return {
    on: w.on !== false,
    earrings: list(w.earrings, 120).map((r) => ({ style: cleanText(r?.style, 60), size: cleanText(r?.size, 60), mm: cleanNum(r?.mm, 1), hollow: cleanNum(r?.hollow), solid: cleanNum(r?.solid) }))
      .filter((r) => r.style && r.mm !== undefined && r.hollow !== undefined && r.solid !== undefined),
    ring: list(w.ring, 40).map((r) => ({ style: cleanText(r?.style, 60), base7: cleanNum(r?.base7), perSize: cleanNum(r?.perSize, 3) })).filter((r) => r.style && r.base7 !== undefined)
      .map((r) => (r.perSize === undefined ? { style: r.style, base7: r.base7 } : r)),
    pendant: list(w.pendant, 40).map((r) => ({ in: cleanNum(r?.in, 2), hollow: cleanFlat(r?.hollow, K3, 1) || {}, solid: cleanFlat(r?.solid, K3, 1) || {} })).filter((r) => r.in > 0),
    mult: mult(w.mult, ['10k', '14k', '18k', '22k', 'platinum', 'silver', 'palladium']),
    ringMult: mult(w.ringMult, ['white', 'rose', '10k', '18k', 'platinum', 'silver', 'palladium']),
    pendantLabor: cleanFlat(w.pendantLabor, ['hollow', 'solid']) || {},
    pendantDefault: w.pendantDefault === 'solid' ? 'solid' : 'hollow',
  };
}

function cleanDiamonds(d) {
  if (!d || typeof d !== 'object') return undefined;
  const n = (v, dec = 2) => { const x = Number(v); return Number.isFinite(x) && x >= 0 && x < 1e7 ? Math.round(x * 10 ** dec) / 10 ** dec : undefined; };
  const chart = Object.fromEntries(Object.entries(d.chart && typeof d.chart === 'object' ? d.chart : {}).filter(([k]) => /^m\d{1,3}$/.test(k)).slice(0, 200)
    .map(([k, v]) => [k, Object.fromEntries(['ct', 'natural', 'lab', 'pave', 'prong', 'bezel'].map((c) => [c, n(v?.[c], c === 'ct' ? 4 : 2)]).filter(([, x]) => x !== undefined))])
    .filter(([, v]) => Object.keys(v).length));
  return { on: d.on !== false, chart };
}

async function demoHandled(request, env, id) {
  if (!(await isAdmin(request, env))) return json({ error: 'Not allowed.' }, 403);
  const b = await request.json().catch(() => ({}));
  const r = await env.DB.prepare('UPDATE demo_requests SET handled_at = ? WHERE id = ?').bind(b.handled === false ? null : Date.now(), id).run();
  return r.meta.changes ? json({ ok: true }) : json({ error: 'Not found' }, 404);
}

// Podaci iz vodiča: samo očekivani oblici, slike samo iz foldera tog klijenta ili biblioteke, boja samo hex.
function cleanOnboarding(d, clientId) {
  d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  const own = `/media/onboarding/${clientId}/`;
  const img = (u) => (typeof u === 'string' && !u.includes('..') && (u.startsWith(own) || u.startsWith(`/media/clients/${clientId}/`) || /^\/library\/[a-z]+\/[\w-]+\.webp$/.test(u) || /^\/library\/options\/[a-z/-]+\/[\w-]+\.(webp|svg)$/.test(u)) ? u : '');
  const str = (v, max) => String(v ?? '').slice(0, max);
  const list = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
  const st = d.store || {};
  const vals = (v, n = 12) => list(v, n).map((x) => str(x, 40));
  // Vlastite opcije zlatara: isti oblik svuda (metali, kamenje, specifikacije), sa opcionom slikom.
  const customOptions = (v, n) => list(v, n).filter((x) => x && typeof x === 'object' && /^custom-[a-z0-9-]+$/.test(x.value || '') && String(x.label || '').trim()).map((x) => ({ uid: str(x.uid, 24), value: str(x.value, 40), label: str(x.label, 40), image: img(x.image) }));
  const stepKey = typeof d.step === 'string' && /^[a-z0-9:_-]{1,60}$/i.test(d.step) ? d.step : Math.max(0, Math.min(5, Number(d.step) || 0));
  return {
    step: stepKey,
    formName: str(d.formName, 80),
    store: { name: str(st.name, 60), website: str(st.website, 200), logo: img(st.logo), accent: /^#[0-9a-f]{6}$/i.test(st.accent || '') ? st.accent : '#35d0c4', imageStyle: st.imageStyle === 'light' ? 'light' : 'dark', theme: st.theme === 'light' ? 'light' :'dark' },
    pieces: list(d.pieces, 12).filter((x) => x && typeof x === 'object').map((x) => ({
      uid: str(x.uid, 24), value: str(x.value, 40), label: str(x.label, 60), image: img(x.image),
      styles: list(x.styles, 24).filter((y) => y && typeof y === 'object').map((y) => ({
        uid: str(y.uid, 24), value: str(y.value, 40), label: str(y.label, 40), image: img(y.image), note: str(y.note, 300), custom: !!y.custom, keep: y.keep !== false,
      })),
      // Po komadu: metali, karati, kamenje, budžet, specifikacije i pitanja zlatara (stariji onboarding ih nema).
      ...(Array.isArray(x.metals) ? { metals: vals(x.metals) } : {}),
      ...(Array.isArray(x.karats) ? { karats: vals(x.karats, 6) } : {}),
      ...(Array.isArray(x.stones) ? { stones: vals(x.stones) } : {}),
      ...(Array.isArray(x.budgets) ? { budgets: vals(x.budgets, 10) } : {}),
      ...(x.specs && typeof x.specs === 'object' && !Array.isArray(x.specs) ? { specs: Object.fromEntries(Object.entries(x.specs).slice(0, 8).filter(([k, v]) => /^[a-z_]{1,30}$/.test(k) && Array.isArray(v)).map(([k, v]) => [k, vals(v, 20)])) } : {}),
      questions: list(x.questions, 6).filter((q) => q && typeof q === 'object').map((q) => ({ uid: str(q.uid, 24), label: str(q.label, 120), options: str(q.options, 600) })),
      ...(x.customSpecs && typeof x.customSpecs === 'object' && !Array.isArray(x.customSpecs) ? { customSpecs: Object.fromEntries(Object.entries(x.customSpecs).slice(0, 8).filter(([k, v]) => /^[a-z_]{1,30}$/.test(k) && Array.isArray(v)).map(([k, v]) => [k, customOptions(v, 12).map(({ uid, value, label, image }) => ({ uid, value, label, image }))])) } : {}),
      ...(x.required && typeof x.required === 'object' ? { required: { styles: x.required.styles !== false, materials: x.required.materials !== false, details: x.required.details === true } } : {}),
    })),
    products: list(d.products, 24).filter((x) => x && typeof x === 'object').map((x) => ({
      uid: str(x.uid, 24), name: str(x.name, 80), price: str(x.price, 30), url: str(x.url, 500), description: str(x.description, 300), image: img(x.image), pieces: vals(x.pieces, 12),
    })),
    metals: list(d.metals, 12).map((x) => str(x, 40)),
    metalsOther: str(d.metalsOther, 200),
    customMetals: customOptions(d.customMetals, 12).map((x) => { const swatch = d.customMetals.find((m) => m?.value === x.value)?.swatch; return { ...x, swatch: /^#[0-9a-f]{6}$/i.test(swatch || '') ? swatch : '#c0c4c8' }; }),
    stones: list(d.stones, 12).map((x) => str(x, 40)),
    customStones: customOptions(d.customStones, 12),
    customKarats: list(d.customKarats, 12).map((x) => str(x, 40)),
    budgets: list(d.budgets, 10).map((x) => str(x, 40)),
    questions: str(d.questions, 2000),
    notes: str(d.notes, 2000),
  };
}

// Izbori koje su dodale ranije radnje, ponuđeni pri novom onboardingu uz SUGGESTED. Tuđe fotografije i opisi se ne dijele, samo natpisi.
async function onboardingSuggestions(env, clientId) {
  const rows = (await env.DB.prepare("SELECT data FROM onboardings WHERE status != 'draft' AND client_id != ? ORDER BY updated_at DESC LIMIT 200").bind(clientId).all()).results;
  const out = { ...structuredClone(SUGGESTED), specs: {} };
  const put = (list, key, item) => { if (key && !list.some((x) => String(x.label ?? x).toLowerCase() === key.toLowerCase())) list.push(item); };
  const known = new Set(ONBOARDING_DEFAULTS.budgets);
  for (const r of rows) {
    const d = safeJson(r.data);
    for (const m of d.customMetals || []) put(out.metals, m.label, { label: m.label, swatch: m.swatch });
    for (const s of d.customStones || []) put(out.stones, s.label, { label: s.label });
    for (const k of d.customKarats || []) put(out.karats, k, k);
    for (const pc of d.pieces || []) {
      if (!pc.value) put(out.pieces, pc.label, pc.label);
      for (const s of pc.styles || []) if (s.custom && s.keep !== false && pc.value) put((out.styles[pc.value] ||= []), s.label, s.label);
      for (const [id, list] of Object.entries(pc.customSpecs || {})) for (const c of list) put((out.specs[`${pc.value}.${id}`] ||= []), c.label, c.label);
      for (const b of pc.budgets || []) if (!known.has(b)) put(out.budgets, b, b);
    }
  }
  return out;
}
const safeJson = (s) => { try { return JSON.parse(s || '{}'); } catch { return {}; } };

async function portalOnboarding(request, env, p, client, sess) {
  const ob = await pickOnboarding(request, env, client.id);
  if (!ob) return json({ error: 'No onboarding for this store.' }, 404);
  // Isti renderer i ista konverzija kao stvarna forma, bez čuvanja, upita ili AI troška.
  if (p === '/api/portal/onboarding/preview' && ['GET', 'POST'].includes(request.method)) {
    let draft = JSON.parse(ob.data || '{}');
    if (request.method === 'POST') {
      const raw = await request.text();
      if (raw.length > 200_000) return json({ error: 'Too much data.' }, 413);
      let body;
      try { body = JSON.parse(raw); } catch { return json({ error: 'Invalid data.' }, 400); }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Invalid data.' }, 400);
      if (!body.data || typeof body.data !== 'object' || Array.isArray(body.data)) return json({ error: 'Invalid data.' }, 400);
      draft = body.data;
    }
    const d = cleanOnboarding(draft, client.id);
    if (!d.pieces.some((x) => x.label.trim())) d.pieces = ONBOARDING_DEFAULTS.pieces.map((x) => ({ ...x, styles: ONBOARDING_DEFAULTS.styles[x.value] || [] }));
    const form = formFromOnboarding(d, { id: 'onboarding-preview', clientId: client.id, brand: d.store.name.trim() || client.name, logo: d.store.logo });
    return json({ form: publicForm(form) });
  }
  const open = ob.status === 'draft';
  // Admin pregled (view-as) samo gleda: ne mijenja ni ne šalje klijentove odgovore.
  if (request.method !== 'GET' && sess.kind === 'view-as') return json({ error: 'Admin view is read-only.' }, 403);
  if (p === '/api/portal/onboarding' && request.method === 'PUT') {
    if (!open) return json({ error: 'This onboarding was already sent.' }, 409);
    const raw = await request.text();
    if (raw.length > 200_000) return json({ error: 'Too much data.' }, 413);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ error: 'Invalid data.' }, 400); }
    if (!body.data || typeof body.data !== 'object' || Array.isArray(body.data)) return json({ error: 'Invalid data.' }, 400);
    const data = cleanOnboarding(body.data, client.id);
    // Verzija: čuvanje sa starijom verzijom (drugi uređaj) ne prepisuje novije odgovore.
    const r = await env.DB.prepare("UPDATE onboardings SET data = ?, updated_at = ?, rev = rev + 1 WHERE id = ? AND status = 'draft' AND rev = ?")
      .bind(JSON.stringify(data), Date.now(), ob.id, Number(body.rev) || 0).run();
    if (!r.meta.changes) {
      const now = await env.DB.prepare('SELECT data, rev, status FROM onboardings WHERE id = ?').bind(ob.id).first();
      return json({ error: now.status === 'draft' ? 'Your answers were changed on another device.' : 'This onboarding was already sent.', conflict: true, rev: now.rev, data: JSON.parse(now.data || '{}') }, 409);
    }
    return json({ ok: true, savedAt: Date.now(), rev: (Number(body.rev) || 0) + 1 });
  }
  if (p === '/api/portal/onboarding/upload' && request.method === 'POST') {
    if (!open) return json({ error: 'This onboarding was already sent.' }, 409);
    const file = (await request.formData()).get('file');
    if (!file || typeof file !== 'object' || !file.size) return json({ error: 'Photo must be JPG, PNG or WebP.' }, 400);
    if (file.size > 5 * 1024 * 1024) return json({ error: 'Photo is too large (max 5 MB).' }, 400);
    const type = await sniffImage(file);
    if (!type) return json({ error: 'Photo must be JPG, PNG or WebP.' }, 400);
    // Limit slika po klijentu, da vodič ne postane besplatno skladište.
    const listed = await env.MEDIA.list({ prefix: `onboarding/${client.id}/`, limit: 401 });
    if (listed.objects.length >= 400) return json({ error: 'Too many photos. Please remove some styles you do not need.' }, 413);
    const key = `onboarding/${client.id}/${rid(12)}.${type.split('/')[1]}`;
    await env.MEDIA.put(key, file.stream(), { httpMetadata: { contentType: type } });
    return json({ url: `/media/${key}` });
  }
  if (p === '/api/portal/onboarding/submit' && request.method === 'POST') {
    if (!open) return json({ ok: true, status: ob.status });
    const raw = await request.text();
    if (raw.length > 200_000) return json({ error: 'Too much data.' }, 413);
    let body;
    try { body = raw ? JSON.parse(raw) : {}; } catch { return json({ error: 'Invalid data.' }, 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Invalid data.' }, 400);
    if (body.data != null && (typeof body.data !== 'object' || Array.isArray(body.data))) return json({ error: 'Invalid data.' }, 400);
    const d = cleanOnboarding(body.data ?? JSON.parse(ob.data || '{}'), client.id);
    // Ista provjera kao u portalu, pa probna forma: šta god bi kasnije oborilo pravljenje forme ne prolazi slanje.
    const problems = onboardingProblems(d);
    if (!problems.length) {
      try {
        const id = 'onboarding-check';
        validateFormDef(formFromOnboarding(d, { id, clientId: client.id, brand: d.store.name.trim(), img: (u) => (u.startsWith('/library/') ? u : '') }), id);
      } catch (e) { console.error('onboarding check failed', ob.id, e); problems.push({ step: 'send', field: '', message: e.message }); }
    }
    if (problems.length) return json({ error: problems[0].message, problems }, 422);
    const rev = body.rev == null ? ob.rev : Number(body.rev);
    const now = Date.now();
    // D1 batch je transakcija: odgovori, status i obavještenje ili svi prođu ili svi ostanu nepromijenjeni.
    const [r] = await env.DB.batch([
      env.DB.prepare("UPDATE onboardings SET data = ?, status = 'submitted', submitted_at = ?, updated_at = ?, rev = rev + 1 WHERE id = ? AND status = 'draft' AND rev = ?")
        .bind(JSON.stringify(d), now, now, ob.id, rev),
      env.DB.prepare("INSERT OR IGNORE INTO notifications (id, kind, title, ref, created_at) SELECT ?, 'onboarding', ?, id, ? FROM onboardings WHERE id = ? AND status = 'submitted' AND submitted_at = ?")
        .bind(`onboarding-${ob.id}`, clean(`${client.name} sent their onboarding`, 160), now, ob.id, now),
    ]);
    if (!r.meta.changes) {
      const latest = await env.DB.prepare('SELECT status, data, rev FROM onboardings WHERE id = ?').bind(ob.id).first();
      if (latest.status !== 'draft') return json({ ok: true, status: latest.status });
      return json({ error: 'Your answers changed in another tab. Refresh to review the latest answers before sending.', conflict: true, rev: latest.rev, data: JSON.parse(latest.data || '{}') }, 409);
    }
    return json({ ok: true, status: 'submitted', rev: rev + 1 });
  }
  return json({ error: 'Not found' }, 404);
}

// Balans Pika naloga na kojem rade renderi i videi (Workerov PIKA_API_KEY). Samo admin; prazan balans = renderi padaju.
async function pikaBalanceRoute(request, env) {
  if (!(await isAdmin(request, env))) return json({ error: 'Not allowed.' }, 403);
  if (!pikaOn(env)) return json({ on: false });
  try {
    return json({ on: true, images: pikaImages(env), ...(await pikaBalance(env)) });
  } catch (err) {
    return json({ on: true, error: String(err.message || err).slice(0, 160) }, 502);
  }
}

// Zbirni brojevi za Limbus (29.11.2026): samo brojke, bez ijednog imena, mejla, telefona, odgovora ili id-ja.
// Zaseban secret STATS_TOKEN u zaglavlju x-stats-token (ne ADMIN_TOKEN, ne kolačić); bez secreta ruta ne postoji (404).
// "Danas" je po zoni America/Denver. Arhivirani leadovi se ne broje. docs/live-stats.md
async function liveStats(request, env) {
  if (!env.STATS_TOKEN) return json({ error: 'Not found' }, 404);
  if (!safeEqual(request.headers.get('x-stats-token'), env.STATS_TOKEN)) return json({ error: 'Not allowed.' }, 401);
  const tz = 'America/Denver';
  const now = Date.now();
  const t0 = zonedToUtc(zonedYmd(now, tz), '00:00', tz);
  const d7 = now - 7 * 864e5;
  const d24 = now - 864e5;
  const one = (sql, ...b) => env.DB.prepare(sql).bind(...b);
  const [leadsR, rendersR, rmsR, filmsR, apptR, depR] = await env.DB.batch([
    one(`SELECT SUM(created_at >= ?) AS today, COUNT(*) AS d7, SUM(status = 'won') AS won7 FROM leads WHERE archived_at IS NULL AND created_at >= ?`, t0, d7),
    one(`SELECT SUM(created_at >= ?) AS today, SUM(status = 'error' AND created_at >= ?) AS failed24h, COALESCE(SUM(CASE WHEN created_at >= ? THEN cost_usd END), 0) AS cost_today, COALESCE(SUM(cost_usd), 0) AS cost_d7 FROM renders WHERE created_at >= ?`, t0, d24, t0, d7),
    one(`SELECT ms FROM renders WHERE status = 'ok' AND ms IS NOT NULL AND created_at >= ? ORDER BY ms`, t0),
    one(`SELECT SUM(created_at >= ?) AS today, COALESCE(SUM(CASE WHEN created_at >= ? THEN cost_usd END), 0) AS cost_today, COALESCE(SUM(cost_usd), 0) AS cost_d7 FROM films WHERE created_at >= ?`, t0, t0, d7),
    one(`SELECT SUM(start_at >= ? AND start_at < ? AND status IN ('booked', 'done')) AS today, SUM(start_at >= ? AND start_at < ? AND status = 'booked') AS upcoming7, SUM(start_at >= ? AND start_at < ? AND status = 'noshow') AS noshow7 FROM appointments WHERE start_at >= ? AND start_at < ?`, t0, t0 + 864e5, now, now + 7 * 864e5, d7, now, d7, now + 7 * 864e5),
    one(`SELECT COUNT(*) AS n FROM leads WHERE archived_at IS NULL AND deposit IS NOT NULL AND json_extract(deposit, '$.paidAt') >= ?`, d7),
  ]);
  const L = leadsR.results[0], R = rendersR.results[0], F = filmsR.results[0], A = apptR.results[0];
  const ms = rmsR.results.map((x) => x.ms);
  let pika = null;
  if (pikaOn(env)) { try { pika = (await pikaBalance(env)).usd; } catch { pika = null; } }
  const usd = (n) => Math.round((n || 0) * 100) / 100;
  return json({
    ok: true, at: now, tz,
    leads: { today: L.today || 0, d7: L.d7 || 0, won7: L.won7 || 0, archived_excluded: true },
    renders: { today: R.today || 0, failed24h: R.failed24h || 0, median_ms_today: ms.length ? ms[Math.floor((ms.length - 1) / 2)] : null, cost_today: usd(R.cost_today) },
    films: { today: F.today || 0, cost_today: usd(F.cost_today) },
    appointments: { today: A.today || 0, upcoming7: A.upcoming7 || 0, noshow7: A.noshow7 || 0 },
    deposits: { d7: depR.results[0].n || 0 },
    pika: { balance: pika },
    cost: { today: usd(R.cost_today + F.cost_today), d7: usd(R.cost_d7 + F.cost_d7) },
    workflows: await liveWorkflows(env, now).catch((e) => ({ error: String(e.message || e).slice(0, 120) })),
    renderIssues: await liveRenderIssues(env, now).catch((e) => ({ error: String(e.message || e).slice(0, 120) })),
  });
}
// Greške rendera za Iskrinu analizu (1.12.2026): zadnjih 7 dana greške sa razlogom, gotovi renderi čija slika ne postoji
// u skladištu (crn kvadrat u portalu) i upiti bez ijednog rendera. Samo L-broj, bez imena i kontakata.
async function liveRenderIssues(env, now) {
  const d7 = now - 7 * 864e5, d3 = now - 3 * 864e5;
  const [errs, oks, none, times] = await env.DB.batch([
    env.DB.prepare(`SELECT r.created_at AS at, l.lead_no, r.kind, r.model, r.n, r.ms, r.error FROM renders r JOIN leads l ON l.id = r.lead_id WHERE r.status = 'error' AND r.created_at >= ? ORDER BY r.created_at DESC LIMIT 30`).bind(d7),
    env.DB.prepare(`SELECT r.created_at AS at, l.lead_no, r.kind, r.model, r.image_key FROM renders r JOIN leads l ON l.id = r.lead_id WHERE r.status = 'ok' AND r.created_at >= ? ORDER BY r.created_at DESC LIMIT 40`).bind(d3),
    env.DB.prepare(`SELECT l.created_at AS at, l.lead_no, json_extract(l.answers, '$.type') AS piece, (SELECT COUNT(*) FROM renders r WHERE r.lead_id = l.id) AS tries FROM leads l WHERE l.created_at >= ? AND l.archived_at IS NULL AND l.draft_at IS NULL AND NOT EXISTS (SELECT 1 FROM renders r WHERE r.lead_id = l.id AND r.status = 'ok') ORDER BY l.created_at DESC LIMIT 30`).bind(d3),
    env.DB.prepare(`SELECT created_at AS at, COALESCE(kind, 'render') AS kind, model, n, ms FROM renders WHERE status = 'ok' AND ms IS NOT NULL AND created_at >= ? ORDER BY created_at LIMIT 2000`).bind(d7),
  ]);
  // Vremena gotovih rendera (1.12.2026): po vrsti i modelu p50/p90/max, i srednje po danu (Denver) za trend.
  const pct = (a, q) => a[Math.min(a.length - 1, Math.floor(q * (a.length - 1) + 0.5))];
  const groups = {};
  for (const r of times.results) (groups[`${r.kind}|${r.model}`] ||= []).push(r.ms);
  const timing = Object.entries(groups).map(([k, a]) => { a.sort((x, y) => x - y); const [kind, model] = k.split('|'); return { kind, model, n: a.length, p50: pct(a, 0.5), p90: pct(a, 0.9), max: a[a.length - 1], over60s: a.filter((x) => x > 60_000).length }; }).sort((x, y) => y.n - x.n);
  const days = {};
  for (const r of times.results) (days[zonedYmd(r.at, 'America/Denver')] ||= []).push(r.ms);
  const daily = Object.entries(days).map(([day, a]) => { a.sort((x, y) => x - y); return { day, n: a.length, p50: pct(a, 0.5), p90: pct(a, 0.9) }; });
  const missing = [];
  for (const r of oks.results) {
    const base = { at: r.at, ref: leadRef(r.lead_no), kind: r.kind || 'render' };
    if (!r.image_key) { missing.push({ ...base, why: 'no image key' }); continue; }
    const h = env.MEDIA ? await env.MEDIA.head(r.image_key).catch(() => null) : null;
    if (!h) missing.push({ ...base, why: 'image not in storage' });
    else if (h.size < 15000) missing.push({ ...base, why: `image only ${h.size} bytes`, type: h.httpMetadata?.contentType || null });
  }
  return {
    errors: errs.results.map((r) => ({ at: r.at, ref: leadRef(r.lead_no), kind: r.kind || 'render', model: r.model, n: r.n, ms: r.ms, error: String(r.error || '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]').slice(0, 220) })),
    checkedOk: oks.results.length, missing, timing, daily,
    noRender: none.results.map((r) => ({ at: r.at, ref: leadRef(r.lead_no), piece: r.piece || null, tries: r.tries })),
  };
}
// Workflowi za Limbus i Iskrinu analizu (30.11.2026): podešavanja radnji sa uključenim Automations i poruke zadnjih 7 dana.
// Bez imena, telefona, mejla i teksta poruke: samo L-broj, korak, kanal, stanje isporuke i razlog greške.
async function liveWorkflows(env, now) {
  const since = now - 7 * 864e5;
  const clients = (await env.DB.prepare(`SELECT id, name, data FROM clients`).all()).results
    .map((c) => ({ c, st: autoOf(parseJson(c.data)) })).filter((x) => x.st.on || x.st.since);
  const rows = (await env.DB.prepare(`SELECT e.client_id, e.ev, e.at, e.status, e.error, e.channel, e.acked_at, e.delivery, l.lead_no FROM ghl_events e LEFT JOIN leads l ON l.id = e.lead_id
    WHERE e.at > ? AND e.ev != 'test' ORDER BY e.at DESC LIMIT 300`).bind(since).all()).results;
  // Kao "To approve" u portalu: samo leadovi poslije paljenja Automations (stari ne dobijaju prvu ponudu naknadno).
  const awaiting = (await env.DB.prepare(`SELECT f.client_id, l.created_at FROM leads l JOIN forms f ON f.id = l.form_id WHERE l.archived_at IS NULL AND l.draft_at IS NULL
    AND json_type(COALESCE(l.quotes, '{}'), '$.picked') = 'object' AND json_type(COALESCE(l.quotes, '{}'), '$.sent') IS NULL AND l.created_at > ?`).bind(now - 30 * 864e5).all()).results;
  const sinceOf = new Map(clients.map((x) => [x.c.id, Number(x.st.since) || 0]));
  const wait = new Map();
  for (const r of awaiting) if (Number(r.created_at) >= (sinceOf.get(r.client_id) ?? Infinity)) wait.set(r.client_id, (wait.get(r.client_id) || 0) + 1);
  return clients.map(({ c, st }) => {
    const mine = rows.filter((r) => r.client_id === c.id);
    const by = {};
    for (const r of mine) {
      const k = `${r.ev}|${r.channel === 'quo' ? 'quo' : 'ghl'}`;
      const show = rowShow(r, parseDelivery(r.delivery), now);
      const b = (by[k] ||= { ev: r.ev, step: STEP_INFO[r.ev]?.name || r.ev, channel: r.channel === 'quo' ? 'quo' : 'ghl', n: 0, states: {} });
      b.n++;
      const label = show?.text || r.status;
      b.states[label] = (b.states[label] || 0) + 1;
    }
    return {
      client: c.name, on: !!st.on, since: st.since || null, texts: st.texts, quoteMode: st.quoteMode, holdout: st.holdout, disabled: Object.keys(st.disabled || {}).filter((k) => st.disabled[k]),
      awaitingApproval: wait.get(c.id) || 0,
      steps: Object.values(by).sort((a, b) => b.n - a.n),
      recent: mine.slice(0, 60).map((r) => {
        const dl = parseDelivery(r.delivery);
        const show = rowShow(r, dl, now);
        return { at: r.at, ref: leadRef(r.lead_no), step: STEP_INFO[r.ev]?.name || r.ev, channel: r.channel === 'quo' ? 'quo' : 'ghl', status: r.status, show: show?.text || null,
          sms: dl.sms?.status || null, email: dl.email?.status || null, error: (r.error || dl.sms?.error || dl.email?.error || '').slice(0, 140) || null };
      }),
    };
  });
}

// Koliko stvarno traju renderi (cilj Ognjena 16.11: skoro uvijek ispod 9 s). Samo admin: /api/admin/render-stats?days=7
// Po modelu, komadu i vrsti (prvi render / dorada / try-on): broj, medijana, p90, najduži i udio ispod 9 s.
async function renderStats(request, env, url) {
  if (!(await isAdmin(request, env))) return json({ error: 'Not allowed.' }, 403);
  const days = Math.max(1, Math.min(90, Number(url?.searchParams.get('days')) || 7));
  const rows = (await env.DB.prepare(`SELECT r.model, r.ms, r.tweak, r.kind, json_extract(l.answers, '$.type') AS piece FROM renders r JOIN leads l ON l.id = r.lead_id
    WHERE r.status = 'ok' AND r.ms IS NOT NULL AND r.created_at > ?`).bind(Date.now() - days * 864e5).all()).results;
  const groups = {};
  for (const r of rows) {
    const kind = r.kind === 'tryon' ? 'try-on' : r.tweak ? 'refine' : 'first';
    (groups[`${r.model} | ${r.piece || '?'} | ${kind}`] ||= []).push(r.ms);
  }
  const pct = (list, p) => list[Math.min(list.length - 1, Math.floor((list.length - 1) * p))];
  const out = Object.entries(groups).map(([key, list]) => {
    list.sort((a, b) => a - b);
    const [model, piece, kind] = key.split(' | ');
    return { model, piece, kind, count: list.length, median_s: +(pct(list, 0.5) / 1000).toFixed(1), p90_s: +(pct(list, 0.9) / 1000).toFixed(1), max_s: +(list[list.length - 1] / 1000).toFixed(1), under_9s: `${Math.round((100 * list.filter((x) => x < 9000).length) / list.length)}%` };
  }).sort((a, b) => b.count - a.count);
  // Današnja potrošnja naspram dnevnih limita (po formi i ukupno) i zadnje greške: zašto lead nema sliku ili video.
  const forms = (await env.DB.prepare("SELECT DISTINCT l.form_id AS id FROM leads l WHERE l.created_at > ?").bind(Date.now() - 864e5).all()).results;
  const spend = {};
  for (const f of forms) { const s = await spendToday(env, f.id); spend[f.id] = { today_usd: +s.form.toFixed(2), video_usd: +s.formFilms.toFixed(2) }; }
  const allToday = forms.length ? await spendToday(env, forms[0].id) : null;
  const errors = (await env.DB.prepare(`SELECT 'render' AS what, r.created_at, l.form_id, r.model, r.kind, r.error FROM renders r JOIN leads l ON l.id = r.lead_id WHERE r.status = 'error' AND r.created_at > ?
    UNION ALL SELECT 'video', fl.created_at, l.form_id, fl.model, NULL, fl.error FROM films fl JOIN leads l ON l.id = fl.lead_id WHERE fl.status = 'error' AND fl.created_at > ?
    ORDER BY 2 DESC LIMIT 30`).bind(Date.now() - days * 864e5, Date.now() - days * 864e5).all()).results.map((e) => ({ ...e, created_at: new Date(e.created_at).toISOString() }));
  const noPicture = (await env.DB.prepare(`SELECT l.form_id, COUNT(*) AS n FROM leads l WHERE l.created_at > ? AND NOT EXISTS (SELECT 1 FROM renders r WHERE r.lead_id = l.id AND r.status = 'ok') GROUP BY l.form_id`).bind(Date.now() - 864e5).all()).results;
  return json({
    days, quality: env.IMAGE_QUALITY || 'high', firstModel: firstModel(env), grillzModel: grillzModel(env), tweakModel: tweakModel(env),
    budgets: { ...Object.fromEntries(Object.entries(budgets(env)).map(([k, v]) => [k, Number.isFinite(v) ? v : 'none'])), paused: env.RENDERS_PAUSED === '1', spent_today_all_usd: allToday ? +allToday.all.toFixed(2) : 0, per_form_today: spend },
    leads_without_picture_24h: noPicture, recent_errors: errors, groups: out,
  });
}

async function adminLeads(request, env, url) {
  if (!(await isAdmin(request, env))) return json({ error: 'Not allowed.' }, 403);
  const before = Number(url?.searchParams.get('before')) || Date.now() + 1;
  const leads = (await env.DB.prepare(`SELECT id, form_id, name, email, phone, answers, ref_key, files, created_at, status FROM leads WHERE draft_at IS NULL AND created_at < ? ORDER BY created_at DESC LIMIT ${PAGE_SIZE + 1}`).bind(before).all()).results;
  const more = leads.length > PAGE_SIZE;
  const page = leads.slice(0, PAGE_SIZE);
  const oldest = page.length ? page[page.length - 1].created_at : before;
  const renders = page.length
    ? (await env.DB.prepare('SELECT r.lead_id, r.n, r.model, r.tweak, r.image_key, r.status, r.error, r.ms, r.in_tokens, r.out_tokens, r.cost_usd, r.created_at, r.kind FROM renders r JOIN leads l ON l.id = r.lead_id WHERE l.created_at < ? AND l.created_at >= ? ORDER BY r.created_at').bind(before, oldest).all()).results
    : [];
  const byLead = {};
  for (const r of renders) (byLead[r.lead_id] ||= []).push(r);
  // Zbirovi iz cijele baze (ne iz jedne stranice).
  const [t1, t2, t3] = await env.DB.batch([
    env.DB.prepare('SELECT COUNT(*) AS n FROM leads WHERE draft_at IS NULL'),
    env.DB.prepare("SELECT SUM(CASE WHEN status = 'ok' THEN 1 ELSE 0 END) AS renders, SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) AS errors, COALESCE(SUM(cost_usd), 0) AS cost FROM renders"),
    env.DB.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(cost_usd), 0) AS cost FROM test_renders WHERE status = 'ok'"),
  ]);
  const demos = !url?.searchParams.get('before') ? (await env.DB.prepare('SELECT id, name, email, website, platform, volume, created_at, handled_at, spam FROM demo_requests ORDER BY created_at DESC LIMIT 200').all()).results : [];
  return json({
    demos, more, next: more ? oldest : null,
    totals: { leads: t1.results[0].n, renders: t2.results[0].renders || 0, errors: t2.results[0].errors || 0, cost: t2.results[0].cost, tests: t3.results[0].n, testCost: t3.results[0].cost },
    leads: page.map((l) => ({ ...l, answers: JSON.parse(l.answers), renders: byLead[l.id] || [] })),
  });
}

async function media(request, env, key) {
  if (!/^(renders|refs|forms|clients|tests|onboarding)\/[\w./-]+$/.test(key) || key.includes('..')) return json({ error: 'Not found' }, 404);
  // Javne slike imaju nepogodiv ključ; slike kupaca (refs/: inspiracija, selfi, proba) vide admin, zlatar tog upita
  // (portal kolačić) i kupac preko potpisanog linka koji ističe. Tokeni se ne stavljaju u adrese.
  const priv = key.startsWith('refs/');
  if (priv && !(await isAdmin(request, env)) && !(await mediaSigned(request, env, key))) {
    const leadId = key.slice(5).split(/[.-]/)[0];
    const sess = await portalSession(request, env);
    const lead = sess && (await env.DB.prepare('SELECT f.client_id FROM leads l LEFT JOIN forms f ON f.id = l.form_id WHERE l.id = ?').bind(leadId).first());
    if (!lead || lead.client_id !== sess.client_id) return json({ error: 'Not allowed.' }, 403);
  }
  // Safari pušta video samo ako server daje dijelove fajla (Range).
  const video = key.endsWith('.mp4');
  const part = video && request.headers.has('range');
  const obj = await env.MEDIA.get(key, part ? { range: request.headers } : undefined);
  if (!obj) return json({ error: 'Not found' }, 404);
  const headers = { 'content-type': obj.httpMetadata?.contentType || 'application/octet-stream', 'x-content-type-options': 'nosniff', etag: obj.httpEtag };
  if (video) headers['accept-ranges'] = 'bytes';
  if (!part && obj.size != null) headers['content-length'] = String(obj.size);
  // Ključevi se ne mijenjaju (nova slika = nov ključ), pa se javne slike keširaju dugo; privatne kratko i samo u browseru.
  headers['cache-control'] = priv ? 'private, max-age=600' : 'public, max-age=31536000, immutable';
  if (part && obj.range) {
    const offset = obj.range.suffix != null ? obj.size - obj.range.suffix : obj.range.offset ?? 0;
    const length = obj.range.suffix ?? obj.range.length ?? obj.size - offset;
    headers['content-range'] = `bytes ${offset}-${offset + length - 1}/${obj.size}`;
    headers['content-length'] = String(length);
    return new Response(request.method === 'HEAD' ? null : obj.body, { status: 206, headers });
  }
  return new Response(request.method === 'HEAD' ? null : obj.body, { headers });
}

// Provjera i čišćenje odgovora: isključeni koraci i pitanja se brišu, podrazumijevane vrijednosti se upisuju.
function validateAnswers(form, a) {
  if (!a || typeof a !== 'object' || Array.isArray(a)) return 'Invalid answers.';
  const on = new Map();
  for (const st of form.steps || []) {
    for (const f of st.fields) {
      if (f.default != null && (st.enabled === false || a[f.id] == null || a[f.id] === '')) a[f.id] = f.default;
      if (st.enabled !== false && f.enabled !== false) on.set(f.id, f);
      else if (f.default == null) { delete a[f.id]; delete a[`${f.id}__more`]; }
    }
  }
  for (const k of Object.keys(a)) {
    const base = k.endsWith('__more') ? k.slice(0, -6) : k;
    const f = on.get(base) || (form.steps || []).flatMap((st) => st.fields).find((x) => x.id === base && x.default != null);
    if (!f) { delete a[k]; continue; }
    if (k !== base) {
      const writeIn = f.writeIn && a[base] === 'other';
      // Tekst "Other" ostao uz drugi izbor: samo se izbaci.
      if (f.writeIn && !writeIn && f.followup !== 'text') { delete a[k]; continue; }
      if ((f.followup !== 'text' && !writeIn) || typeof a[k] !== 'string' || a[k].length > 500) return 'Invalid answer.';
    }
  }
  applyPresetTeeth(form, a, styleOf(form, a));
  const stepOf = new Map((form.steps || []).flatMap((st) => st.fields.map((f) => [f.id, st])));
  // Skriveno pitanje briše odgovor, a to može sakriti sljedeće (i u drugom koraku): u krug dok se ne smiri.
  for (let round = 0, gone = true; gone && round < 5; round++) {
    gone = false;
    for (const f of on.values()) if (f.id !== 'type' && a[f.id] != null && !visible(f, a, form)) { delete a[f.id]; delete a[`${f.id}__more`]; gone = true; }
  }
  for (const f of on.values()) {
    if (f.type === 'upload') continue;
    if (!visible(f, a, form)) { delete a[f.id]; delete a[`${f.id}__more`]; continue; }
    const v = a[f.id];
    if (fieldRequired(form, stepOf.get(f.id), f, a) && (v == null || v === '')) return `Please complete: ${f.label || f.id}`;
    // "Other": kupac mora upisati šta; bez "Other" upisani tekst ne ostaje (osim kad pitanje ima i "Add details").
    if (f.writeIn && v === 'other' && !String(a[`${f.id}__more`] || '').trim()) return `Please describe: ${f.label || f.id}`;
    if (f.writeIn && v !== 'other' && f.followup !== 'text') delete a[`${f.id}__more`];
    if (v == null || v === '') continue;
    if (typeof v !== 'string') return 'Invalid answer.';
    if (f.type === 'teeth') {
      const t = parseTeeth(v);
      if (!t || (!t.top.length && !t.bottom.length)) return 'Please select at least one tooth.';
      continue;
    }
    const opts = optionsOf(f, a, form);
    if (opts && !opts.some((o) => o.value === v)) return 'Invalid choice.';
    if (!opts && v.length > (f.max || 1000)) return 'Text is too long.';
  }
  // Obavezan korak: bar jedan odgovor. Korak sa fotografijom provjerava forma (fajlovi nisu među odgovorima).
  for (const st of form.steps || []) {
    if (st.enabled === false || !stepNeedsAnswer(st, a)) continue;
    const shown = st.fields.filter((f) => f.enabled !== false && visible(f, a, form));
    if (shown.length && !shown.some((f) => f.type === 'upload' || (a[f.id] != null && a[f.id] !== ''))) return `Please complete: ${st.title}`;
  }
  return null;
}

function visible(field, a, form) {
  if (!offeredFor(field, a)) return false;
  return conditionsMet(field, a);
}

const clean = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

function rid(len) {
  const abc = 'abcdefghijkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => abc[b % abc.length]).join('');
}

function toB64(buf) {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function fromB64(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}

// ---------- Stranica kupca /p/<page_key> (19.11.2026) ----------
// Ognjen: kupcu se šalje link na personalizovanu stranicu: njegove slike i video, dvije ponude (kako je izabrao i
// "Fits the budget" kad je zlatar napravi), dugmad Deposit i Book appointment, stilovi i završne obrade radnje.
// Cijene se računaju uživo iz zlatarevog cjenovnika, isto kao u portalu. Bez prijave: link je nepogodiv.
const BOT_UA = /bot|crawl|spider|preview|facebookexternalhit|whatsapp|slack|telegram|twitter|linkedin|discord|embedly|skype|bitly|vkshare|pinterest/i;
function httpsUrl(v) {
  const s = String(v ?? '').trim();
  if (!s) return undefined;
  try { const u = new URL(s); return u.protocol === 'https:' && s.length <= 500 ? u.href : undefined; } catch { return undefined; }
}
function pageInfo(l) {
  let pg = {};
  try { pg = JSON.parse(l.page || '{}') || {}; } catch {}
  return l.page_key ? { url: `/p/${l.page_key}`, views: pg.views || 0, lastView: pg.lastView || null, actions: Array.isArray(pg.actions) ? pg.actions.slice(-10) : [] } : null;
}
async function leadPage(request, env, ctx, key, url) {
  const row = await env.DB.prepare(`SELECT l.*, f.data AS form_data, c.id AS client_id, c.name AS client_name, c.data AS client_data FROM leads l JOIN forms f ON f.id = l.form_id
      LEFT JOIN clients c ON c.id = f.client_id WHERE l.page_key = ? AND l.draft_at IS NULL`).bind(key).first();
  if (!row) return notFoundPage();
  const d = await pageData(env, row, key, url);
  const html = leadPageHtml(d);
  // Pregled: zlatar (?preview=1) i roboti za preglede linkova se ne broje.
  if (request.method === 'GET' && url.searchParams.get('preview') !== '1' && !BOT_UA.test(request.headers.get('user-agent') || '')) {
    const now = Date.now();
    ctx.waitUntil(env.DB.prepare(`UPDATE leads SET page = json_set(COALESCE(page, '{}'), '$.views', COALESCE(json_extract(page, '$.views'), 0) + 1, '$.lastView', ?, '$.firstView', COALESCE(json_extract(page, '$.firstView'), ?)) WHERE id = ?`).bind(now, now, row.id).run());
    let seen = false;
    try { seen = !!JSON.parse(row.page || '{}')?.firstView; } catch {}
    if (!seen) ctx.waitUntil(logEvent(env, row.id, 'page_view', null, now));
  }
  const res = new Response(request.method === 'HEAD' ? null : html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' } });
  return withSecurity(res, { page: true, ancestors: "'none'" });
}
// Sve što stranica kupca zna (i asistent na njoj): dizajn, ponude, kalendar, depozit, radnja.
async function pageData(env, row, key, url) {
  const form = JSON.parse(row.form_data || '{}');
  const answers = JSON.parse(row.answers || '{}');
  let client = {};
  try { client = JSON.parse(row.client_data || '{}') || {}; } catch {}
  let quotes = {};
  try { quotes = JSON.parse(row.quotes || '{}') || {}; } catch {}
  const pricing = await marketPricing(env, client.pricing || null);
  // Osvježena ponuda (27.11.2026): poslije čekanja odluči jednom da li se zlato pomjerilo više od praga, i zapamti.
  await decideRefresh(env, row.id, quotes, pricing);
  // Samo lokalno (DEV_MODE): ?sim_elapsed=30 (sati od ponude), ?sim_refresh=pending|ready|moved, ?sim_discount=5 za slike scenarija.
  let simNow = 0;
  if (env.DEV_MODE === '1' && url.searchParams.has('sim_elapsed')) {
    const H = 3600_000;
    const tl0 = offerTimeline({ pricing, quotes, lead: { createdAt: row.created_at } }, Date.now());
    simNow = tl0.from + Number(url.searchParams.get('sim_elapsed')) * H;
    const sr = url.searchParams.get('sim_refresh');
    const wait = offerSettings(pricing).refreshwait;
    if (!sr) delete quotes.refresh;
    if (sr === 'pending') quotes.refresh = { at: simNow - 1 * H, status: 'pending' };
    if (sr === 'ready') quotes.refresh = { at: simNow - (wait + 2) * H, status: 'ready', moved: false, readyAt: simNow - 2 * H };
    if (sr === 'moved') quotes.refresh = { at: simNow - (wait + 1) * H, status: 'moved', moved: true };
    if (url.searchParams.has('sim_discount') && pricing) pricing.offer = { ...(pricing.offer || {}), discount: Number(url.searchParams.get('sim_discount')) };
  }
  const renders = (await env.DB.prepare(`SELECT image_key, tweak, n FROM renders WHERE lead_id = ? AND status = 'ok' AND image_key IS NOT NULL AND kind IS NULL ORDER BY created_at`).bind(row.id).all()).results;
  // Stranica kupca: duži video (sales, 24.11.2026) kad postoji za najnoviji dizajn sa videom, inače kupčev kratki.
  const okFilms = (await env.DB.prepare(`SELECT f.video_key, f.model, r.created_at AS rat FROM films f JOIN renders r ON r.id = f.render_id WHERE f.lead_id = ? AND f.status = 'ok' AND f.video_key IS NOT NULL ORDER BY r.created_at DESC, f.created_at DESC`).bind(row.id).all()).results;
  const salesApi = VIDEO_MODELS.sales.api;
  const newest = okFilms.find((f) => f.model === salesApi || customerFilm(env, f));
  const film = newest && (okFilms.find((f) => f.model === salesApi && f.rat === newest.rat) || newest);
  const ls = leadSpecFrom(pricingSpec(form), pricingAnswers(answers));
  // Kalendar i depozit (25.11.2026): vrste termina, kupčev zakazani termin, depozit i pitanja poslije depozita.
  const bcfg = bookingSettings(client.booking);
  const dep = parseJson(row.deposit);
  const ff = parseJson(row.fulfillment, null);
  const upcoming = row.client_id ? await upcomingFor(env, row.id) : [];
  const depositOn = !!httpsUrl(pricing?.depositUrl);
  const booking = {
    kinds: row.client_id ? kindsOn(bcfg).map((k) => ({ kind: k, label: KIND_LABEL[k], minutes: bcfg.kinds[k].minutes })) : [],
    video: videoOn(bcfg, row.client_data), tzLabel: tzLabel(bcfg.tz), region: bcfg.region, moldKit: bcfg.moldKit, visitOn: bcfg.enabled && bcfg.kinds.visit.on,
    upcoming: upcoming.map((a) => apptView(a, key, bcfg)),
    deposit: { on: depositOn, paid: !!dep.paidAt, returned: !!dep.returnedAt, amount: dep.amount ?? null },
    fulfillment: ff ? { ...ff, text: fulfillmentText(ff, { grillz: answers.type === 'grillz', region: bcfg.region }) } : null,
    showNext: !!(dep.paidAt || dep.returnedAt || ff || url.searchParams.get('next') === '1' || url.searchParams.get('deposit') === '1'),
  };
  return {
    booking,
    key, origin: url.origin, form, answers, details: leadDetails(form, answers), ls, pricing, quotes,
    lead: { name: row.name, createdAt: row.created_at },
    store: { name: form.brand?.name || row.client_name || 'Our studio', logo: form.brand?.logo || '', info: quoteInfoText(pricing?.quoteInfo) || '' },
    renders: renders.map((r, k) => ({ url: `/media/${r.image_key}`, label: k === 0 ? 'First design' : r.tweak ? `Change ${k}` : `Version ${k + 1}` })),
    film: film ? `/media/${film.video_key}` : '',
    assistant: { on: pageAssistantOn(env) && !!row.client_id && assistantSettings(client).page },
    hoursText: bcfg.enabled ? hoursText(bcfg) : '',
    ...(simNow ? { now: simNow } : {}),
  };
}
// Radno vrijeme za asistenta: "Mon 10:00-18:00, Tue ..., Sun closed".
function hoursText(cfg) {
  const days = [['mon', 'Mon'], ['tue', 'Tue'], ['wed', 'Wed'], ['thu', 'Thu'], ['fri', 'Fri'], ['sat', 'Sat'], ['sun', 'Sun']];
  return days.map(([k, l]) => { const h = cfg.hours?.[k]; return `${l} ${h ? `${h[0]}-${h[1]}` : 'closed'}`; }).join(', ') + (cfg.closed?.length ? `. Closed on ${cfg.closed.join(', ')}` : '');
}

// ---------- AI asistent na stranici kupca (26.11.2026) ----------
// Jedan razgovor po leadu (chats.id = p_<lead>); pregled zlatara (?preview=1) ide u poseban razgovor i ne obavještava.
// Asistent na stranici kupca: tab AI chatbot je u portalu za sve radnje, a na stranici kupca radi tek kad ga radnja uključi
// (podrazumijevano isključen). PAGE_ASSISTANT=0 na Workeru gasi sve odjednom: tab, widget, odgovore i podešavanja (26.11.2026).
const pageAssistantOn = (env) => env.PAGE_ASSISTANT !== '0';
async function pageChat(request, env, ctx, key, url) {
  if (!pageAssistantOn(env)) return json({ on: false });
  const row = await env.DB.prepare(`SELECT l.*, f.data AS form_data, c.id AS client_id, c.name AS client_name, c.data AS client_data FROM leads l JOIN forms f ON f.id = l.form_id
      LEFT JOIN clients c ON c.id = f.client_id WHERE l.page_key = ? AND l.draft_at IS NULL`).bind(key).first();
  if (!row) return json({ error: 'Not found' }, 404);
  const settings = assistantSettings(parseJson(row.client_data));
  if (!row.client_id || !settings.page) return json({ on: false });
  const preview = url.searchParams.get('preview') === '1';
  const id = `${preview ? 'pv' : 'p'}_${row.id}`;
  const d = await pageData(env, row, key, url);
  const f = pageFacts(d);
  const chat = await loadChat(env, id);
  if (request.method !== 'POST') return json({ on: true, greeting: pageGreeting(f), suggestions: pageSuggestions(f), messages: publicMessages(chat.messages) });
  const b = await request.json().catch(() => ({}));
  const text = clean(b.message, MAX_MESSAGE);
  if (!text) return json({ error: 'Write a question first.' }, 400);
  const limit = overLimit(chat.messages, { per10: 12, perDay: 50 });
  if (limit) return json({ error: limit }, 429);
  const messages = [...chat.messages, { r: 'u', t: text, at: Date.now() }];
  const { out, handoff } = await pageAnswer(env, f, settings, messages);
  messages.push({ r: 'a', t: out.text, at: Date.now(), ...(out.tags.length ? { tags: out.tags } : {}) });
  await saveChat(env, { id, scope: preview ? 'preview' : 'page', clientId: row.client_id, leadId: row.id, messages, handoff });
  if (!preview) {
    if (!chat.messages.some((m) => m.r === 'u')) ctx.waitUntil(logEvent(env, row.id, 'chat_started', { q: text.slice(0, 200) }));
    if (handoff) ctx.waitUntil(logEvent(env, row.id, 'chat_question', { q: text.slice(0, 300) }));
  }
  return json({ reply: out.text, tags: out.tags.filter((t) => t !== 'team'), handoff });
}
// Deposit / Book appointment: zabilježi klik uz lead (zlatar ga vidi u portalu) i vrati link radnje ako ga je upisala.
// Kupac traži osvježenu ponudu (27.11.2026): samo kad je ponuda istekla; zlatar dobija obavještenje.
async function pageRefresh(env, key) {
  const row = await env.DB.prepare('SELECT l.id, l.quotes, l.created_at, c.data AS client_data FROM leads l JOIN forms f ON f.id = l.form_id LEFT JOIN clients c ON c.id = f.client_id WHERE l.page_key = ?').bind(key).first();
  if (!row) return json({ error: 'Not found' }, 404);
  const quotes = parseJson(row.quotes);
  let pricing = {};
  try { pricing = JSON.parse(row.client_data || '{}').pricing || {}; } catch {}
  const tl = offerTimeline({ pricing, quotes, lead: { createdAt: row.created_at } }, Date.now());
  if (tl.stage === 'requested') return json({ ok: true, already: true });
  if (tl.stage !== 'expired') return json({ error: 'Your offer is still active.' }, 409);
  const spot = (await getMarket(env).catch(() => ({})))?.gold || null;
  const refresh = { at: Date.now(), spot, status: 'pending' };
  await env.DB.prepare(`UPDATE leads SET quotes = json_set(COALESCE(quotes, '{}'), '$.refresh', json(?)) WHERE id = ?`).bind(JSON.stringify(refresh), row.id).run();
  await logEvent(env, row.id, 'refresh_requested', null);
  return json({ ok: true });
}

// Osvježena ponuda: odluka jednom, kad prođe čekanje (stranica kupca ili cron, ko prvi stigne). Zlatar dobija
// obavještenje u portalu (otključana sama ili treba nova cijena), a GHL workflow tag refresh_ready / refresh_moved.
async function decideRefresh(env, leadId, quotes, pricing, now = Date.now()) {
  const rq = quotes?.refresh;
  if (!(rq?.status === 'pending' && rq.moved == null)) return false;
  const st = offerSettings(pricing);
  const unlockAt = Number(rq.at) + st.refreshwait * 3600_000;
  if (now < unlockAt) return false;
  const spot = (await getMarket(env).catch(() => ({})))?.gold;
  const moved = metalMoved(Number(rq.spot), Number(spot), st);
  quotes.refresh = { ...rq, moved, status: moved ? 'moved' : 'ready', readyAt: unlockAt, spotAtUnlock: spot || null };
  const r = await env.DB.prepare(`UPDATE leads SET quotes = json_set(COALESCE(quotes, '{}'), '$.refresh', json(?)) WHERE id = ? AND json_extract(quotes, '$.refresh.status') = 'pending'`)
    .bind(JSON.stringify(quotes.refresh), leadId).run();
  if (r.meta?.changes) await logEvent(env, leadId, moved ? 'refresh_moved' : 'refresh_ready', null, unlockAt);
  return true;
}

async function pageAction(request, env, key, secure = true) {
  const b = await request.json().catch(() => ({}));
  const action = PAGE_ACTIONS.includes(b.action) ? b.action : null;
  const option = ['picked', 'fit'].includes(b.option) ? b.option : '';
  if (!action) return json({ error: 'Unknown action.' }, 400);
  const row = await env.DB.prepare('SELECT l.id, l.page, l.name, l.email, l.phone, l.lead_no, c.data AS client_data FROM leads l JOIN forms f ON f.id = l.form_id LEFT JOIN clients c ON c.id = f.client_id WHERE l.page_key = ?').bind(key).first();
  if (!row) return json({ error: 'Not found' }, 404);
  let pg = {};
  try { pg = JSON.parse(row.page || '{}') || {}; } catch {}
  const now = Date.now();
  // Konfigurator opcije 2: šta je kupac vratio na original (kratak tekst za zlatara).
  const custom = option === 'fit' && typeof b.custom === 'string' ? b.custom.replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 240) : '';
  const actions = [...(Array.isArray(pg.actions) ? pg.actions : []), { action, option, at: now, ...(custom ? { custom } : {}) }].slice(-30);
  const tz = validTz(b.tz);
  await env.DB.prepare(`UPDATE leads SET page = json_set(COALESCE(page, '{}'), '$.actions', json(?)${action === 'deposit' ? ", '$.depositClickAt', " + now : ''}${tz ? ", '$.tz', ?" : ''}) WHERE id = ?`)
    .bind(JSON.stringify(actions), ...(tz ? [tz] : []), row.id).run();
  await logEvent(env, row.id, 'page_action', { action, option, ...(custom ? { custom } : {}) });
  let pricing = {};
  try { pricing = JSON.parse(row.client_data || '{}').pricing || {}; } catch {}
  const link = httpsUrl(action === 'deposit' ? pricing.depositUrl : pricing.bookingUrl) || null;
  // Depozit (25.11.2026): ime, mejl i telefon kupca unaprijed upisani na stranici za plaćanje, a kolačić vraća kupca
  // na njegovu stranicu kad se vrati sa plaćanja (/deposit/done).
  if (action === 'deposit' && link) {
    const res = json({ ok: true, redirect: depositLink(link, { name: row.name, email: row.email, phone: row.phone, ref: leadRef(row.lead_no) }) });
    res.headers.append('set-cookie', depCookie(key, secure));
    return res;
  }
  return json({ ok: true, redirect: link });
}

// Bookings za portal: svaki lead sa bar jednim klikom na stranici kupca, najnoviji klik prvi; "new" = poslije zadnjeg
// otvaranja taba (clients.data.bookingsSeenAt). Cijena ponude iz sačuvane poruke (quotes.picked/fit.total) kad postoji.
async function portalBookings(env, client) {
  let seenAt = 0;
  try { seenAt = Number(JSON.parse(client.data || '{}').bookingsSeenAt) || 0; } catch {}
  const rows = (await env.DB.prepare(`SELECT l.id, l.name, l.email, l.phone, l.created_at, l.status, l.page, l.page_key, l.quotes, l.answers,
      (SELECT r.image_key FROM renders r WHERE r.lead_id = l.id AND r.status = 'ok' AND r.kind IS NULL AND r.image_key IS NOT NULL ORDER BY r.created_at DESC LIMIT 1) AS img
      FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND l.archived_at IS NULL AND json_array_length(COALESCE(l.page, '{}'), '$.actions') > 0
      ORDER BY l.created_at DESC LIMIT 300`).bind(client.id).all()).results;
  const items = rows.map((l) => {
    const pg = JSON.parse(l.page || '{}') || {};
    let q = {};
    try { q = JSON.parse(l.quotes || '{}') || {}; } catch {}
    let type = '';
    try { type = JSON.parse(l.answers || '{}').type || ''; } catch {}
    const actions = (Array.isArray(pg.actions) ? pg.actions : []).filter((a) => PAGE_ACTIONS.includes(a.action))
      .map((a) => ({ action: a.action, option: a.option || '', at: a.at, total: quotePrice(q[a.option]?.price) || Number(q[a.option]?.total) || null })).sort((a, b) => b.at - a.at);
    return { id: l.id, name: l.name, email: l.email, phone: l.phone, createdAt: l.created_at, status: l.status || 'new', piece: type,
      img: l.img ? `/media/${l.img}` : '', page: l.page_key ? `/p/${l.page_key}` : '', views: pg.views || 0, lastAt: actions[0]?.at || 0,
      isNew: actions.some((a) => a.at > seenAt), actions };
  }).filter((x) => x.actions.length).sort((a, b) => b.lastAt - a.lastAt);
  // Termini (25.11.2026): zakazani sa stranica kupaca, od prije 30 dana; depoziti i odgovori poslije depozita.
  const cfg = bookingSettings(parseJson(client.data).booking);
  const IMG = `(SELECT r.image_key FROM renders r WHERE r.lead_id = l.id AND r.status = 'ok' AND r.kind IS NULL AND r.image_key IS NOT NULL ORDER BY r.created_at DESC LIMIT 1) AS img`;
  const [apptRows, depRows] = await Promise.all([
    env.DB.prepare(`SELECT a.*, l.name, l.email, l.phone, l.page_key, l.lead_no, COALESCE(l.status, 'new') AS lead_status, json_extract(l.answers, '$.type') AS piece, ${IMG}
        FROM appointments a JOIN leads l ON l.id = a.lead_id WHERE a.client_id = ? AND a.start_at > ? ORDER BY a.start_at LIMIT 300`).bind(client.id, Date.now() - 30 * 864e5).all(),
    env.DB.prepare(`SELECT l.id, l.name, l.email, l.phone, l.page_key, l.lead_no, l.deposit, l.fulfillment, COALESCE(l.status, 'new') AS lead_status, json_extract(l.answers, '$.type') AS piece, ${IMG}
        FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND l.archived_at IS NULL AND (l.deposit IS NOT NULL OR l.fulfillment IS NOT NULL)
        ORDER BY COALESCE(json_extract(l.deposit, '$.paidAt'), json_extract(l.deposit, '$.returnedAt'), json_extract(l.fulfillment, '$.at')) DESC LIMIT 200`).bind(client.id).all(),
  ]);
  const appointments = apptRows.results.map((a) => ({
    ...apptView(a, '', cfg), leadId: a.lead_id, ref: leadRef(a.lead_no), name: a.name, email: a.email, phone: a.phone, piece: a.piece || '', leadStatus: a.lead_status,
    img: a.img ? `/media/${a.img}` : '', page: a.page_key ? `/p/${a.page_key}` : '', note: a.note || '', option: a.option || '', createdAt: a.created_at,
    isNew: a.status === 'booked' && a.created_at > seenAt, ...(() => { const g = parseJson(a.ghl); return { ghl: g.eventId ? 'calendar' : g.error ? 'error' : g.noted ? 'note' : '', ghlError: g.eventId ? '' : g.error || '', ghlNoted: !!g.noted }; })(),
  }));
  const deposits = depRows.results.map((l) => {
    const dep = parseJson(l.deposit);
    const ff = parseJson(l.fulfillment, null);
    const at = dep.paidAt || dep.returnedAt || ff?.at || 0;
    return { leadId: l.id, ref: leadRef(l.lead_no), name: l.name, email: l.email, phone: l.phone, piece: l.piece || '', leadStatus: l.lead_status, img: l.img ? `/media/${l.img}` : '',
      page: l.page_key ? `/p/${l.page_key}` : '', nextUrl: l.page_key ? `/p/${l.page_key}?next=1` : '',
      paidAt: dep.paidAt || null, amount: dep.amount ?? null, returnedAt: dep.returnedAt || null, smsAt: dep.smsAt || null, smsError: dep.smsError || null,
      fulfillment: ff ? { ...ff, text: fulfillmentText(ff, { grillz: l.piece === 'grillz', region: cfg.region }) } : null, at, isNew: at > seenAt };
  });
  return {
    seenAt, unseen: items.filter((x) => x.isNew).length + appointments.filter((x) => x.isNew).length + deposits.filter((x) => x.isNew).length, items, appointments, deposits,
    booking: { enabled: cfg.enabled, tz: cfg.tz, tzLabel: tzLabel(cfg.tz), region: cfg.region },
  };
}

// ---------- Kalendar na stranici kupca, depozit i sljedeći korak (25.11.2026) ----------
// District: "Book an appointment = online consultation, 5-10 min call to evaluate everything and close the sale" i
// "deposits through GHL, then ask: are you in Colorado, store visit, or do we ship the mold / the product".
// Termini: radno vrijeme iz portala (Bookings → Calendar) ili GHL kalendar izabran za tu vrstu. Depozit: GHL payment link
// sa upisanim podacima kupca; uplata stiže webhookom iz GHL workflowa, a kupac se sa plaćanja vraća na svoju stranicu.
const BOOKINGS_PER_LEAD_DAY = 8;
function pageRow(env, key) {
  return env.DB.prepare(`SELECT l.*, f.data AS form_data, c.id AS client_id, c.name AS client_name, c.data AS client_data
      FROM leads l JOIN forms f ON f.id = l.form_id JOIN clients c ON c.id = f.client_id WHERE l.page_key = ? AND l.draft_at IS NULL`).bind(key).first();
}
const bookingOf = (row) => bookingSettings(parseJson(row.client_data).booking);
const tzLabel = (tz) => (TIMEZONES.find(([k]) => k === tz) || [, tz])[1];
function storeOf(row) {
  const form = parseJson(row.form_data);
  const pricing = parseJson(row.client_data).pricing || {};
  const info = quoteInfoText(pricing.quoteInfo) || '';
  return { name: form.brand?.name || row.client_name || 'Our studio', info, address: info.split('\n').slice(0, 3).join(', ') };
}
// Google Meet (27.11.2026): link pravi GHL kalendar (Google povezan kod člana tima, lokacija Google Meet), mi ga
// pročitamo poslije upisa termina; do tada (i bez Meet-a) važi stalni link iz Bookings, ako postoji.
const meetOn = (cfg, clientData) => cfg.kinds.online.meet === true && !!parseJson(clientData).ghl?.calendars?.online;
const videoOn = (cfg, clientData) => !!cfg.kinds.online.video || meetOn(cfg, clientData);
const apptMeet = (a) => { const m = parseJson(a.ghl).meet; return /^https:\/\/meet\.google\.com\//.test(m || '') ? m : ''; };
function apptView(a, key, cfg) {
  const video = a.kind === 'online' && a.via === 'video' ? apptMeet(a) || cfg.kinds.online.video : '';
  return { id: a.id, kind: a.kind, label: KIND_LABEL[a.kind], start: a.start_at, end: a.end_at, when: whenText(a.start_at, cfg.tz), via: a.via || '', video, purpose: a.purpose || '', status: a.status,
    ics: key ? `/api/page/${key}/appointments/${a.id}.ics` : '' };
}
async function upcomingFor(env, leadId) {
  return (await env.DB.prepare(`SELECT * FROM appointments WHERE lead_id = ? AND status = 'booked' AND end_at > ? ORDER BY start_at`).bind(leadId, Date.now()).all()).results;
}
// Slobodna mjesta za vrstu termina: GHL kalendar kad je izabran i radi, inače radno vrijeme radnje. Termini zakazani
// kod nas se uvijek oduzimaju (i od GHL mjesta, ako upis u GHL nije prošao).
async function slotsFor(env, row, cfg, kind, exclude = []) {
  const now = Date.now();
  const busy = (await env.DB.prepare(`SELECT id, start_at, end_at FROM appointments WHERE client_id = ? AND status = 'booked' AND end_at > ? AND start_at < ?`)
    .bind(row.client_id, now, now + (cfg.days + 2) * 864e5).all()).results.filter((b) => !exclude.includes(b.id)).map((b) => ({ start: b.start_at, end: b.end_at }));
  const calId = parseJson(row.client_data).ghl?.calendars?.[kind];
  if (calId) {
    const conf = await ghlConfig(env, { id: row.client_id, data: row.client_data });
    if (conf) {
      try {
        const today = zonedYmd(now, cfg.tz);
        const data = await ghlFreeSlots(conf.token, calId, zonedToUtc(today, '00:00', cfg.tz), zonedToUtc(addDays(today, cfg.days), '00:00', cfg.tz), cfg.tz, ghlFetch(env));
        const dur = cfg.kinds[kind].minutes * 60_000;
        // Neradni dani iz portala važe i kad vremena daje GHL kalendar (praznik upisan samo kod nas).
        const days = ghlSlotsToDays(data, cfg, now).map((d) => ({ ...d, slots: cfg.closed.includes(d.date) ? [] : d.slots.filter((t) => !busy.some((b) => t < b.end && t + dur > b.start)) }));
        return { source: 'ghl', days };
      } catch (e) {
        console.error('ghl slots', row.client_id, e.message);
        await ghlNote(env, row.client_id, false, `Calendar: ${e.message}`);
      }
    }
  }
  return { source: 'store', days: nativeSlots(cfg, kind, busy, now) };
}
async function pageSlots(request, env, key, url) {
  const row = await pageRow(env, key);
  if (!row) return json({ error: 'Not found' }, 404);
  const cfg = bookingOf(row);
  const kind = url.searchParams.get('kind');
  const forNext = url.searchParams.get('for') === 'next';
  if (!KINDS.includes(kind) || !(forNext ? cfg.kinds[kind]?.on : kindsOn(cfg).includes(kind))) return json({ error: 'Booking is not available.' }, 400);
  const mine = await upcomingFor(env, row.id);
  const s = await slotsFor(env, row, cfg, kind, mine.filter((a) => a.kind === kind).map((a) => a.id));
  return json({ tz: cfg.tz, tzLabel: tzLabel(cfg.tz), kind, label: KIND_LABEL[kind], minutes: cfg.kinds[kind].minutes, video: kind === 'online' && videoOn(cfg, row.client_data), ...s, current: mine.map((a) => apptView(a, key, cfg)) });
}
// Zakazivanje (stranica kupca i korak poslije depozita). Isti kupac ima najviše jedan termin po vrsti: novi zamjenjuje stari.
async function bookAppointment(env, ctx, row, b, { source = 'page', origin = ORIGIN_BASE } = {}) {
  const cfg = bookingOf(row);
  const kind = b.kind;
  const allowed = source === 'next-step' ? cfg.enabled && cfg.kinds.visit.on && kind === 'visit' : kindsOn(cfg).includes(kind);
  if (!KINDS.includes(kind) || !allowed) return { error: 'Booking is not available.', status: 400 };
  const start = Math.round(Number(b.start));
  if (!Number.isFinite(start)) return { error: 'Pick a time.', status: 400 };
  const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM appointments WHERE lead_id = ? AND created_at > ?').bind(row.id, Date.now() - 864e5).first();
  if ((recent?.n || 0) >= BOOKINGS_PER_LEAD_DAY) return { error: `Too many changes today. Please call ${storeOf(row).name}.`, status: 429 };
  const old = (await upcomingFor(env, row.id)).filter((a) => a.kind === kind);
  const s = await slotsFor(env, row, cfg, kind, old.map((a) => a.id));
  if (!s.days.some((d) => d.slots.includes(start))) return { error: 'That time is no longer available. Pick another one.', status: 409 };
  const end = start + cfg.kinds[kind].minutes * 60_000;
  const via = kind === 'online' ? (b.via === 'video' && videoOn(cfg, row.client_data) ? 'video' : 'phone') : null;
  const grillz = parseJson(row.answers).type === 'grillz';
  const purpose = kind === 'online' ? 'consult' : source === 'next-step' ? (grillz ? 'mold' : 'pickup') : 'consult';
  const id = rid(16);
  const now = Date.now();
  const skip = old.map((a) => a.id);
  // Jedan upis: prolazi samo ako se u međuvremenu niko nije zakazao u isto vrijeme (dva kupca na isti klik).
  const ins = await env.DB.prepare(`INSERT INTO appointments (id, client_id, lead_id, kind, start_at, end_at, status, via, purpose, option, note, source, created_at)
      SELECT ?, ?, ?, ?, ?, ?, 'booked', ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM appointments WHERE client_id = ? AND status = 'booked' AND start_at < ? AND end_at > ?
        AND id NOT IN (${skip.map(() => '?').join(',') || "''"}))`)
    .bind(id, row.client_id, row.id, kind, start, end, via, purpose, ['picked', 'fit'].includes(b.option) ? b.option : null, String(b.note ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 300) || null, source, now,
      row.client_id, end, start, ...skip).run();
  if (!ins.meta.changes) return { error: 'Someone just took that time. Pick another one.', status: 409 };
  if (skip.length) await env.DB.prepare(`UPDATE appointments SET status = 'cancelled', updated_at = ?, ghl = json_set(COALESCE(ghl, '{}'), '$.replaced', 1) WHERE id IN (${skip.map(() => '?').join(',')})`).bind(now, ...skip).run();
  const tz = validTz(b.tz);
  if (tz) await env.DB.prepare(`UPDATE leads SET page = json_set(COALESCE(page, '{}'), '$.tz', ?) WHERE id = ?`).bind(tz, row.id).run();
  await logEvent(env, row.id, 'appointment_booked', { kind, start, via, purpose, moved: skip.length > 0 });
  ctx?.waitUntil?.(ghlSyncAppointment(env, id, { cancel: skip, origin }).catch((e) => console.error('ghl appt', id, e.message)));
  const a = await env.DB.prepare('SELECT * FROM appointments WHERE id = ?').bind(id).first();
  return { appointment: apptView(a, row.page_key, cfg) };
}
async function pageBook(request, env, ctx, key) {
  const row = await pageRow(env, key);
  if (!row) return json({ error: 'Not found' }, 404);
  const b = await request.json().catch(() => ({}));
  const r = await bookAppointment(env, ctx, row, b, { origin: new URL(request.url).origin });
  return r.error ? json({ error: r.error }, r.status) : json({ ok: true, ...r });
}
async function pageCancel(request, env, ctx, key, id) {
  const row = await pageRow(env, key);
  if (!row) return json({ error: 'Not found' }, 404);
  const r = await env.DB.prepare(`UPDATE appointments SET status = 'cancelled', updated_at = ? WHERE id = ? AND lead_id = ? AND status = 'booked'`).bind(Date.now(), id, row.id).run();
  if (!r.meta.changes) return json({ error: 'Appointment not found.' }, 404);
  await logEvent(env, row.id, 'appointment_cancelled', { by: 'customer' });
  ctx?.waitUntil?.(ghlSyncAppointment(env, id).catch((e) => console.error('ghl appt cancel', id, e.message)));
  return json({ ok: true });
}
async function pageIcs(request, env, key, id) {
  const row = await pageRow(env, key);
  const a = row && await env.DB.prepare('SELECT * FROM appointments WHERE id = ? AND lead_id = ?').bind(id, row.id).first();
  if (!a) return json({ error: 'Not found' }, 404);
  const cfg = bookingOf(row);
  const body = icsFor({ id: a.id, kind: a.kind, via: a.via, video: apptMeet(a) || cfg.kinds.online.video, start: a.start_at, end: a.end_at }, storeOf(row));
  return new Response(request.method === 'HEAD' ? null : body, { headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': `attachment; filename="appointment-${a.kind}.ics"`, 'cache-control': 'no-store' } });
}
// Poslije depozita: u regiji ili ne, dolazi u radnju (sa terminom) ili šaljemo (kit za otisak kod grillza, pa komad).
async function pageNext(request, env, ctx, key) {
  const row = await pageRow(env, key);
  if (!row) return json({ error: 'Not found' }, 404);
  const cfg = bookingOf(row);
  const grillz = parseJson(row.answers).type === 'grillz';
  const b = await request.json().catch(() => ({}));
  const f = cleanFulfillment(b, { grillz, moldKit: cfg.moldKit });
  if (f.error) return json({ error: f.error }, 400);
  let appointment = null;
  if (f.method === 'visit' && b.start) {
    const r = await bookAppointment(env, ctx, row, { kind: 'visit', start: b.start }, { source: 'next-step', origin: new URL(request.url).origin });
    if (r.error) return json({ error: r.error }, r.status);
    appointment = r.appointment;
    f.apptId = appointment.id;
  }
  await env.DB.prepare('UPDATE leads SET fulfillment = ? WHERE id = ?').bind(JSON.stringify(f), row.id).run();
  await logEvent(env, row.id, 'fulfillment', { method: f.method, local: f.local, kit: f.kit });
  ctx?.waitUntil?.(ghlSyncFulfillment(env, row.id).catch((e) => console.error('ghl fulfillment', row.id, e.message)));
  return json({ ok: true, fulfillment: f, text: fulfillmentText(f, { grillz, region: cfg.region }), appointment });
}
// Povratak sa stranice za plaćanje: GHL payment link ima jedan "redirect after payment" za sve kupce
// (https://jewelrylead.com/deposit/done), pa kolačić sa klika na Deposit kaže čija je stranica.
const DEP_COOKIE = 'jl_dep';
const depCookie = (key, secure, maxAge = 7200) => `${DEP_COOKIE}=${key}; Path=/; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}; Max-Age=${maxAge}`;
async function depositDone(request, env, url) {
  const key = cookies(request)[DEP_COOKIE] || '';
  const row = /^[a-z0-9]{16,32}$/.test(key) ? await pageRow(env, key) : null;
  if (row) {
    const dep = parseJson(row.deposit);
    if (!dep.returnedAt) {
      await env.DB.prepare('UPDATE leads SET deposit = ? WHERE id = ?').bind(JSON.stringify({ ...dep, returnedAt: Date.now() }), row.id).run();
      if (!dep.paidAt) await logEvent(env, row.id, 'deposit_returned', null);
    }
    return new Response(null, { status: 302, headers: { location: `/p/${key}?deposit=1#next`, 'set-cookie': depCookie('', url.protocol === 'https:', 0), 'cache-control': 'no-store' } });
  }
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Thank you</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0c0d;color:#f2efe8;font:16px/1.6 system-ui,sans-serif;text-align:center;padding:24px}h1{font:500 38px Georgia,serif;margin:0 0 10px}p{color:#b9b3a7;max-width:440px;margin:0 auto}</style></head><body><main><h1>Thank you</h1><p>Your deposit went through. Open the design link you received in your messages to tell us how you want to receive your piece.</p></main></body></html>`;
  return withSecurity(new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } }), { page: true, ancestors: "'none'" });
}
// Webhook iz GHL workflowa (okidač Payment Received / Order Submitted → akcija Webhook na adresu iz portala).
const digits10 = (v) => String(v || '').replace(/\D/g, '').slice(-10);
async function ghlHook(request, env, ctx, hookKey) {
  const client = await env.DB.prepare(`SELECT id, name, data FROM clients WHERE json_extract(data, '$.ghl.hookKey') = ?`).bind(hookKey).first();
  if (!client) return json({ error: 'Not found' }, 404);
  const raw = await request.text();
  if (raw.length > 200_000) return json({ error: 'Too large' }, 413);
  const pl = hookPayload(parseJson(raw));
  const note = (patch) => env.DB.prepare(`UPDATE clients SET data = json_set(COALESCE(data, '{}'), '$.ghl.lastHook', json(?)) WHERE id = ?`).bind(JSON.stringify({ at: Date.now(), ...patch }), client.id).run().catch(() => {});
  // Potvrda da je GHL workflow stvarno radio (28.11.2026): zadnji korak workflowa šalje event "jl_ack" i svoj tag.
  if (pl.event === 'jl_ack') return ghlAck(env, client, pl, note);
  if (!/deposit|payment|paid|order|invoice/.test(pl.event)) { await note({ matched: false, ignored: pl.event }); return json({ ok: true, ignored: true }); }
  const base = `SELECT l.id, l.name, l.email, l.phone, l.page_key, l.deposit, l.lead_no, l.ghl, l.answers, l.consent FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND l.archived_at IS NULL`;
  let lead = null;
  if (pl.contactId) lead = await env.DB.prepare(`${base} AND json_extract(l.ghl, '$.contactId') = ? ORDER BY l.created_at DESC LIMIT 1`).bind(client.id, pl.contactId).first();
  if (!lead && pl.email) lead = await env.DB.prepare(`${base} AND lower(l.email) = ? ORDER BY l.created_at DESC LIMIT 1`).bind(client.id, pl.email).first();
  if (!lead && digits10(pl.phone).length === 10) {
    const cands = (await env.DB.prepare(`${base} AND l.phone IS NOT NULL ORDER BY l.created_at DESC LIMIT 1000`).bind(client.id).all()).results;
    lead = cands.find((c) => digits10(c.phone) === digits10(pl.phone)) || null;
  }
  if (!lead) { await note({ matched: false, email: pl.email ? pl.email.replace(/^(.).*(@.*)$/, '$1…$2') : '' }); return json({ ok: true, matched: false }); }
  const prev = parseJson(lead.deposit);
  const now = Date.now();
  const first = !prev.paidAt;
  const next = { ...prev, paidAt: prev.paidAt || now, lastAt: now, amount: pl.amount ?? prev.amount ?? null, count: (prev.count || 0) + 1, via: 'ghl', ...(pl.ref ? { ref: pl.ref } : {}) };
  await env.DB.prepare('UPDATE leads SET deposit = ? WHERE id = ?').bind(JSON.stringify(next), lead.id).run();
  await logEvent(env, lead.id, 'deposit_paid', { amount: next.amount });
  await note({ matched: true, ref: leadRef(lead.lead_no) || lead.name.split(' ')[0] });
  if (first) ctx?.waitUntil?.(ghlAfterDeposit(env, client, lead, new URL(request.url).origin, pl.contactId).catch((e) => console.error('ghl after deposit', lead.id, e.message)));
  return json({ ok: true, matched: true, lead: leadRef(lead.lead_no) || null });
}
// Bilješka u GHL-u i (ako je uključeno) SMS kupcu sa linkom na pitanja poslije depozita.
async function ghlAfterDeposit(env, client, lead, origin, contactFromHook) {
  const conf = await ghlConfig(env, client);
  if (!conf) return;
  const contactId = contactFromHook || parseJson(lead.ghl).contactId || await ghlEnsureContact(conf.token, conf.cfg, lead, ghlFetch(env));
  const link = `${origin}/p/${lead.page_key}?next=1`;
  // Tag za GHL workflowe (27.11.2026): poruke o ponudi staju same (If/Else ili Goal na "jl deposit paid").
  await ghlPushTags(conf.token, { contactId }, ['jl deposit paid'], ghlFetch(env)).catch((e) => console.error('ghl deposit tag', lead.id, e.message));
  await ghlAddNote(conf.token, contactId, `JewelryLead${leadRef(lead.lead_no) ? ` ${leadRef(lead.lead_no)}` : ''}: deposit received. The customer's next-step questions (in the area or not, studio visit or shipping): ${link}`, ghlFetch(env));
  if (!conf.cfg.smsNext) return;
  // A2P: bez SMS pristanka (ili stari lead bez zapisa) nema poruke; kupac i dalje dobija pitanja na stranici poslije plaćanja.
  if (!parseJson(lead.consent).sms) {
    await env.DB.prepare(`UPDATE leads SET deposit = json_set(deposit, '$.smsSkipped', 'no consent') WHERE id = ?`).bind(lead.id).run();
    return;
  }
  const d = parseJson(client.data);
  const first = String(lead.name || '').trim().split(/\s+/)[0] || 'there';
  const piece = pieceName(parseJson(lead.answers));
  const store = d.ghl?.storeName || client.name;
  try {
    await ghlSendSms(conf.token, contactId, `Hi ${first}, thank you for your deposit with ${store}! One quick step so we know how to get your ${piece} to you: ${link}`, ghlFetch(env));
    await env.DB.prepare(`UPDATE leads SET deposit = json_set(deposit, '$.smsAt', ?) WHERE id = ?`).bind(Date.now(), lead.id).run();
  } catch (e) {
    await env.DB.prepare(`UPDATE leads SET deposit = json_set(deposit, '$.smsError', ?) WHERE id = ?`).bind(String(e.message).slice(0, 200), lead.id).run();
    await ghlNote(env, client.id, false, `Text after deposit: ${e.message}`);
  }
}
// Termin -> GHL: kontakt, termin u izabranom GHL kalendaru, bilješka i tagovi; otkazan termin se otkazuje i tamo.
async function ghlSyncAppointment(env, apptId, { cancel = [], origin = ORIGIN_BASE } = {}) {
  const a = await env.DB.prepare(`SELECT a.*, l.name, l.email, l.phone, l.page_key, l.lead_no, l.ghl AS lead_ghl, c.id AS cid, c.data AS client_data, c.name AS client_name, f.data AS form_data
      FROM appointments a JOIN leads l ON l.id = a.lead_id JOIN forms f ON f.id = l.form_id JOIN clients c ON c.id = a.client_id WHERE a.id = ?`).bind(apptId).first();
  if (!a) return;
  const conf = await ghlConfig(env, { id: a.cid, data: a.client_data });
  if (!conf) return;
  const f = ghlFetch(env);
  const cfg = bookingSettings(parseJson(a.client_data).booking);
  const sync = parseJson(a.ghl);
  try {
    for (const oid of cancel) {
      const o = await env.DB.prepare('SELECT ghl FROM appointments WHERE id = ?').bind(oid).first();
      const os = parseJson(o?.ghl);
      if (os.eventId && !os.cancelled) {
        await ghlCancelAppointment(conf.token, os.eventId, f).catch((e) => console.error('ghl cancel old', oid, e.message));
        await env.DB.prepare(`UPDATE appointments SET ghl = json_set(ghl, '$.cancelled', 1) WHERE id = ?`).bind(oid).run();
      }
    }
    sync.contactId ||= parseJson(a.lead_ghl).contactId || await ghlEnsureContact(conf.token, conf.cfg, a, f);
    const ref = leadRef(a.lead_no);
    const what = `${KIND_LABEL[a.kind]}${a.kind === 'online' ? ` (${a.via === 'video' ? 'video call' : 'phone call'})` : a.purpose === 'mold' ? ' for the mold' : a.purpose === 'pickup' ? ' to pick up' : ''}`;
    if (a.status === 'cancelled') {
      if (sync.eventId && !sync.cancelled) { await ghlCancelAppointment(conf.token, sync.eventId, f); sync.cancelled = 1; }
      if (sync.noted && !sync.cancelNoted) { await ghlAddNote(conf.token, sync.contactId, `JewelryLead${ref ? ` ${ref}` : ''}: ${what} on ${whenText(a.start_at, cfg.tz)} was cancelled.`, f); sync.cancelNoted = 1; }
    } else {
      // Bilješka i tagovi prvo (26.11.2026): CRM zna za termin i kad upis u GHL kalendar padne.
      if (!sync.noted) {
        await ghlAddNote(conf.token, sync.contactId, `JewelryLead${ref ? ` ${ref}` : ''}: ${what} booked for ${whenText(a.start_at, cfg.tz)}, from their design page.${a.note ? `\nCustomer note: "${a.note}"` : ''}\nDesign and quote: ${origin}/p/${a.page_key}?preview=1`, f);
        sync.noted = 1;
      }
      if (!sync.tagged) {
        await ghlPushTags(conf.token, { contactId: sync.contactId }, ['jewelrylead appointment', a.kind === 'online' ? 'jewelrylead online consultation' : 'jewelrylead studio visit'], f);
        sync.tagged = 1;
      }
      const calId = conf.cfg.calendars?.[a.kind];
      if (calId && !sync.eventId) {
        const meet = a.kind === 'online' && a.via === 'video' && cfg.kinds.online.meet === true;
        const store = storeOf({ form_data: a.form_data, client_data: a.client_data, client_name: a.client_name });
        sync.eventId = await ghlBookAppointment(conf.token, conf.cfg, { calendarId: calId, contactId: sync.contactId, start: a.start_at, end: a.end_at, tz: cfg.tz, meet,
          title: `${ref ? `${ref} · ` : ''}${KIND_LABEL[a.kind]} · ${a.name}`,
          address: a.kind === 'visit' ? store.address : a.via === 'video' ? (meet ? '' : cfg.kinds.online.video) : a.phone ? `Call ${a.phone}` : '' }, f);
        if (meet && sync.eventId) {
          // GHL pravi Meet link pri upisu; pročitamo ga (polje address) da ga kupac vidi na stranici i u porukama.
          const ev = await ghlGetAppointment(conf.token, sync.eventId, f).catch(() => null);
          if (/^https:\/\/meet\.google\.com\//.test(ev?.address || '')) sync.meet = ev.address;
          else sync.meetMissing = 1;
        }
      }
    }
    delete sync.error;
    sync.at = Date.now();
    await env.DB.prepare('UPDATE appointments SET ghl = ? WHERE id = ?').bind(JSON.stringify(sync), apptId).run();
  } catch (e) {
    const hint = e.status === 401 || e.status === 403 ? ' Add the "Edit Calendar Events" scope to the Private Integration token.' : '';
    const next = { ...sync, error: `${String(e.message).slice(0, 380)}${hint}`, tries: (sync.tries || 0) + 1, at: Date.now() };
    await env.DB.prepare('UPDATE appointments SET ghl = ? WHERE id = ?').bind(JSON.stringify(next), apptId).run();
    await ghlNote(env, a.cid, false, `Appointment: ${e.message}`);
  }
}
// Odgovori poslije depozita -> GHL: bilješka, tagovi (za grananje njihovih workflowa) i adresa za slanje na kontaktu.
async function ghlSyncFulfillment(env, leadId) {
  const row = await notifyRow(env, leadId);
  if (!row) return;
  const conf = await ghlConfig(env, { id: row.client_id, data: row.client_data });
  if (!conf) return;
  const f = ghlFetch(env);
  const ff = parseJson(row.fulfillment, null);
  if (!ff) return;
  const cfg = bookingSettings(parseJson(row.client_data).booking);
  const grillz = parseJson(row.answers).type === 'grillz';
  const contactId = parseJson(row.ghl).contactId || await ghlEnsureContact(conf.token, conf.cfg, row, f);
  const ref = leadRef(row.lead_no);
  await ghlAddNote(conf.token, contactId, `JewelryLead${ref ? ` ${ref}` : ''}: after the deposit the customer answered: ${fulfillmentText(ff, { grillz, region: cfg.region })}`, f);
  const area = cfg.region ? cfg.region.toLowerCase() : 'area';
  const tags = [ff.local ? `jewelrylead in ${area}` : `jewelrylead out of ${cfg.region ? 'state' : 'area'}`, ff.method === 'visit' ? 'jewelrylead studio visit' : ff.kit ? 'jewelrylead ship mold kit' : 'jewelrylead ship piece'];
  await ghlPushTags(conf.token, { contactId }, tags, f);
  if (ff.address) await ghlSetAddress(conf.token, contactId, ff.address, f).catch((e) => console.error('ghl address', leadId, e.message));
}
// ---------- GHL workflowi: događaji iz JewelryLeada (27.11.2026, src/automations.js, docs/ghl-workflows.md) ----------
const validTz = (v) => { const t = String(v || '').slice(0, 60); if (!/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){1,2}$/.test(t)) return ''; try { new Intl.DateTimeFormat('en-US', { timeZone: t }); return t; } catch { return ''; } };
const usd = (n) => (Number(n) > 0 ? `$${Math.round(Number(n)).toLocaleString('en-US')}` : '');

// Bez GHL-a: zlatar u portalu vidi klik na depozit bez uplate (20 min), osvježenu ponudu (otključana / treba nova
// cijena) i termin koji je prošao a nije označen Done ili No-show.
async function storeSweep(env, now = Date.now()) {
  const pend = (await env.DB.prepare(`SELECT l.id, l.quotes, c.data AS client_data FROM leads l JOIN forms f ON f.id = l.form_id JOIN clients c ON c.id = f.client_id
      WHERE l.archived_at IS NULL AND json_extract(l.quotes, '$.refresh.status') = 'pending' AND json_extract(l.quotes, '$.refresh.moved') IS NULL
        AND json_extract(l.quotes, '$.refresh.at') < ? ORDER BY json_extract(l.quotes, '$.refresh.at') LIMIT 20`).bind(now - 60 * 60_000).all()).results;
  for (const r of pend) await decideRefresh(env, r.id, parseJson(r.quotes), parseJson(r.client_data).pricing || {}, now).catch((e) => console.error('refresh decide', r.id, e.message));
  const clicks = (await env.DB.prepare(`SELECT l.id, json_extract(l.page, '$.depositClickAt') AS at FROM leads l WHERE l.archived_at IS NULL
      AND json_extract(l.page, '$.depositClickAt') BETWEEN ? AND ? AND json_extract(l.deposit, '$.paidAt') IS NULL
      AND NOT EXISTS (SELECT 1 FROM lead_events e WHERE e.lead_id = l.id AND e.type = 'deposit_unpaid' AND e.at >= json_extract(l.page, '$.depositClickAt')) LIMIT 20`)
    .bind(now - 3 * 3600_000, now - 20 * 60_000).all()).results;
  for (const r of clicks) await logEvent(env, r.id, 'deposit_unpaid', null, Number(r.at) + 20 * 60_000);
  const late = (await env.DB.prepare(`SELECT id, lead_id, kind, start_at FROM appointments WHERE status = 'booked' AND unmarked_at IS NULL AND end_at < ? AND end_at > ? LIMIT 20`)
    .bind(now - 30 * 60_000, now - 3 * 864e5).all()).results;
  for (const a of late) {
    await env.DB.prepare('UPDATE appointments SET unmarked_at = ? WHERE id = ?').bind(now, a.id).run();
    if (a.lead_id) await logEvent(env, a.lead_id, 'appointment_unmarked', { kind: a.kind, start: a.start_at });
  }
}

// Termin promijenjen u GHL-u (Enrique ga pomjeri, otkaže ili označi Showed / No-show u kalendaru): isto i kod nas, pa
// podsjetnici idu za novo vrijeme. Budući termini i oni od zadnja 2 dana, najduže neprovjereni prvi, 15 po krugu.
const GHL_TO_STATUS = { cancelled: 'cancelled', invalid: 'cancelled', showed: 'done', noshow: 'noshow' };
async function ghlApptPoll(env, now = Date.now()) {
  const rows = (await env.DB.prepare(`SELECT a.id, a.lead_id, a.status, a.start_at, a.end_at, a.ghl, c.id AS cid, c.data AS client_data FROM appointments a JOIN clients c ON c.id = a.client_id
      WHERE json_extract(c.data, '$.ghl.enabled') = 1 AND a.status = 'booked' AND json_extract(a.ghl, '$.eventId') IS NOT NULL AND a.end_at > ?
        AND COALESCE(json_extract(a.ghl, '$.polledAt'), 0) < ? ORDER BY COALESCE(json_extract(a.ghl, '$.polledAt'), 0) LIMIT 15`).bind(now - 2 * 864e5, now - 15 * 60_000).all()).results;
  for (const a of rows) {
    const conf = await ghlConfig(env, { id: a.cid, data: a.client_data });
    if (!conf) continue;
    const sync = parseJson(a.ghl);
    try {
      const ev = await ghlGetAppointment(conf.token, sync.eventId, ghlFetch(env));
      const st = GHL_TO_STATUS[String(ev.appointmentStatus || ev.status || '').toLowerCase()];
      const start = Date.parse(ev.startTime || '');
      const end = Date.parse(ev.endTime || '');
      const meet = /^https:\/\/meet\.google\.com\//.test(ev.address || '') ? ev.address : null;
      if (st) {
        await env.DB.prepare(`UPDATE appointments SET status = ?, updated_at = ?, ghl = json_set(ghl, '$.polledAt', ?, '$.byGhl', 1${st === 'cancelled' ? ", '$.cancelled', 1" : ''}) WHERE id = ? AND status = 'booked'`).bind(st, now, now, a.id).run();
        if (a.lead_id) await logEvent(env, a.lead_id, st === 'cancelled' ? 'appointment_cancelled' : 'appointment_status', { status: st, by: 'ghl' });
      } else if (Number.isFinite(start) && Number.isFinite(end) && (Math.abs(start - a.start_at) > 60_000 || Math.abs(end - a.end_at) > 60_000)) {
        await env.DB.prepare(`UPDATE appointments SET start_at = ?, end_at = ?, updated_at = ?, unmarked_at = NULL, ghl = json_set(ghl, '$.polledAt', ?, '$.movedInGhl', ?) WHERE id = ?`).bind(start, end, now, now, now, a.id).run();
        if (a.lead_id) await logEvent(env, a.lead_id, 'appointment_booked', { start, moved: true, by: 'ghl' });
      } else {
        await env.DB.prepare(`UPDATE appointments SET ghl = json_set(ghl, '$.polledAt', ?${meet && meet !== sync.meet ? ", '$.meet', ?" : ''}) WHERE id = ?`).bind(now, ...(meet && meet !== sync.meet ? [meet] : []), a.id).run();
      }
    } catch (e) {
      await env.DB.prepare(`UPDATE appointments SET ghl = json_set(ghl, '$.polledAt', ?) WHERE id = ?`).bind(now, a.id).run();
      if (e.status === 404) await env.DB.prepare(`UPDATE appointments SET status = 'cancelled', updated_at = ?, ghl = json_set(ghl, '$.byGhl', 1, '$.cancelled', 1) WHERE id = ? AND status = 'booked'`).bind(now, a.id).run();
      else console.error('ghl appt poll', a.id, e.message);
    }
  }
}

// Done / No-show iz portala -> status termina u GHL kalendaru (Showed / No-show), da njihovi izvještaji budu tačni.
async function ghlApptOutcome(env, client, apptId, status) {
  const conf = await ghlConfig(env, client);
  if (!conf) return;
  const a = await env.DB.prepare('SELECT ghl FROM appointments WHERE id = ?').bind(apptId).first();
  const sync = parseJson(a?.ghl);
  if (!sync.eventId) return;
  await ghlSetApptStatus(conf.token, sync.eventId, status === 'done' ? 'showed' : 'noshow', ghlFetch(env));
}

// Polja kontakta za tekst poruka. Prazno polje se upisuje kao prazno (stari termin ne ostaje u poruci).
async function autoFields(env, row, { tl, appt, storeTz, origin = ORIGIN_BASE } = {}) {
  const a = parseJson(row.answers);
  const q = parseJson(row.quotes);
  const o = row.order_no ? parseOrder(row.order_data) : null;
  const img = await env.DB.prepare(`SELECT image_key FROM renders WHERE lead_id = ? AND status = 'ok' AND image_key IS NOT NULL AND COALESCE(kind, '') != 'tryon' ORDER BY created_at DESC LIMIT 1`).bind(row.id).first().catch(() => null);
  const page = row.page_key ? `${origin}/p/${row.page_key}` : '';
  const store = storeOf({ form_data: row.form_data, client_data: row.client_data, client_name: row.client_name });
  const v = {
    jl_lead_id: leadRef(row.lead_no), jl_piece: pieceName(a), jl_page_url: page, jl_render_url: img?.image_key ? `${origin}/media/${img.image_key}` : '',
    jl_price: usd(quotePrice(q.picked?.price) || q.picked?.total), jl_option_2_price: q.fit?.show ? usd(quotePrice(q.fit?.price) || q.fit?.total) : '',
    jl_offer_expires: tl?.deadline ? whenText(tl.deadline, storeTz) : '',
    jl_quote_message: typeof q.picked?.msg === 'string' ? q.picked.msg : '', jl_order_no: row.order_no || '', jl_order_status: o ? (o.pickedAt ? 'Picked up' : ORDER_STAGES[o.stage].label) : '', jl_occasion_date: o?.occasion || '',
    jl_tracking_url: row.order_no ? trackingUrl(autoOf(parseJson(row.client_data)).trackUrl, row.order_no) : '',
  };
  if (appt) {
    const video = appt.kind === 'online' && appt.via === 'video';
    v.jl_appt_type = appt.kind === 'online' ? `${KIND_LABEL.online} (${video ? 'video call' : 'phone call'})` : KIND_LABEL.visit;
    v.jl_appt_time = whenText(appt.start_at, storeTz);
    v.jl_meet_link = video ? appt.meet || '' : '';
    v.jl_appt_location = appt.kind === 'visit' ? store.address || store.name : video ? (appt.meet || 'Video link coming by text and email') : `${store.name} calls you at ${row.phone || 'your number'}`;
    v.jl_reschedule_url = page ? `${page}#appts` : '';
  }
  return v;
}

// ---------- Workflows: slanje događaja (GHL tag i/ili SMS preko Quo-a, 28.11.2026) ----------
const autoOf = (d) => autoSettings(d?.automation ?? d?.ghl?.auto);
const TAG_LOWER = new Map(Object.values(EVENTS).map((e) => [e[0].toLowerCase(), e[0]]));
const QUO_TAG = 'jl texts via quo';
// Samo lokalno (DEV_MODE): QUO_BASE šalje pozive lažnom Quo serveru (scripts/mock-quo.mjs).
const quoFetch = (env) => (env.DEV_MODE === '1' && env.QUO_BASE ? (url, init) => fetch(String(url).replace(QUO_BASE, env.QUO_BASE), init) : fetch);
async function quoConfig(env, client) {
  const q = parseJson(client.data).quo;
  if (!q?.key || !(q.fromId || q.from)) return null;
  const key = await openQuoKey(env, client.id, q.key).catch(() => '');
  return key ? { key, cfg: q, from: q.fromId || q.from } : null;
}
// ---------- Metal movement: upozorenja timu (4.12.2026, Ognjen) ----------
// Kad cron upiše upozorenje (isto kao u Notifications), ista poruka ide:
//  1) SMS preko Quo broja radnje na brojeve iz kartice Price alerts (ne leadu; radi i bez A2P-a u GHL-u),
//  2) GHL: interni kontakt "Metal price alerts" (DND, bez poruka prema njemu) dobija polje JL Metal Alert i tag `jl metal alert`;
//     GHL workflow na taj tag šalje In-App obavještenje u LeadConnector aplikaciju i skida tag.
// Svako slanje je red u metal_alert_sends (kartica Recent alerts); Quo webhook upisuje isporuku. Bez ponovnog pokušaja: cijena ide dalje.
// Vrijeme slanja = vrijeme upozorenja (r.at), da se u Recent alerts slanja vežu za svoj red.
async function notifyMetalHits(env, r, now = r?.at || Date.now()) {
  let n = 0;
  for (const h of r?.hits || []) {
    try { const o = await notifyMetalTeam(env, { id: h.id, name: h.name, data: JSON.stringify(h.data) }, h.data, h.fired, now); n += o.sent; }
    catch (e) { console.error('metal notify', h.id, e.message); }
  }
  return n;
}
async function storeOfClient(env, client, d) {
  const row = await env.DB.prepare('SELECT data FROM forms WHERE client_id = ? ORDER BY rowid LIMIT 1').bind(client.id).first().catch(() => null);
  return parseJson(row?.data).brand?.name || d.ghl?.storeName || client.name || '';
}
// fired = null: probna poruka iz portala.
async function notifyMetalTeam(env, client, d, fired, now = Date.now()) {
  const nt = metalNotify(d);
  const out = { sent: 0, failed: 0 };
  if (!nt.sms.length && !nt.ghl) return out;
  const store = await storeOfClient(env, client, d);
  const tz = bookingSettings(d.booking).tz || 'America/Denver';
  const text = fired ? metalAlertText(store, fired, tz, now) : `${store ? `${store}: ` : ''}Test. Metal price alerts will come to this number when gold, silver or platinum moves ±${metalSettings(d).alerts.threshold}%.`;
  const log = (channel, target, status, extra = {}) => env.DB.prepare('INSERT INTO metal_alert_sends (id, client_id, at, channel, target, body, ext_id, status, error) VALUES (?,?,?,?,?,?,?,?,?)')
    .bind(`${channel}:${now}:${target || '-'}:${rid(6)}`, client.id, now, fired ? channel : `${channel}-test`, target || null, text.slice(0, 1600), extra.ext || null, status, extra.error ? String(extra.error).slice(0, 300) : null).run().catch((e) => console.error('metal send log', e.message));
  if (nt.sms.length) {
    const quo = await quoConfig(env, client);
    if (!quo) { await log('sms', null, 'skipped', { error: 'Quo is not connected, so no text was sent. Connect it in the Workflows tab.' }); out.failed++; }
    else {
      for (const to of nt.sms) {
        if (to === toE164(quo.cfg.from)) { await log('sms', to, 'skipped', { error: 'This is your Quo number itself; Quo cannot text a number from itself.' }); out.failed++; continue; }
        try { const r = await quoSend(quo.key, quo.from, to, text, quoFetch(env)); await log('sms', to, 'sent', { ext: r.id }); out.sent++; }
        catch (e) { await log('sms', to, 'failed', { error: e.message }); out.failed++; }
      }
    }
  }
  if (nt.ghl) {
    const conf = await ghlConfig(env, client);
    if (conf) {
      try {
        const f = ghlFetch(env);
        const m = d.metals || {};
        let cid = m.ghlContact;
        if (!cid) {
          const c = await ghlCall(conf.token, 'POST', '/contacts/upsert', { locationId: conf.cfg.locationId, firstName: 'Metal price alerts', lastName: '(JewelryLead)', name: 'Metal price alerts (JewelryLead)', email: 'metal-alerts@jewelrylead.com', source: 'JewelryLead', dnd: true, tags: ['jl internal'] }, f);
          cid = c.contact?.id || c.id;
          if (!cid) throw new Error('GHL did not return a contact id');
          await env.DB.prepare(`UPDATE clients SET data = json_set(COALESCE(data, '{}'), '$.metals.ghlContact', ?) WHERE id = ?`).bind(cid, client.id).run();
        }
        let field = m.ghlField;
        if (!field?.id) {
          field = (await ghlEnsureFields(conf.token, conf.cfg.locationId, [METAL_FIELD], f).catch((e) => { console.error('metal field', e.message); return {}; }))[METAL_FIELD[0]] || null;
          if (field?.id) await env.DB.prepare(`UPDATE clients SET data = json_set(COALESCE(data, '{}'), '$.metals.ghlField', json(?)) WHERE id = ?`).bind(JSON.stringify(field), client.id).run();
        }
        if (field?.id) await ghlSetFields(conf.token, cid, { [METAL_FIELD[0]]: field }, { [METAL_FIELD[0]]: text }, {}, f);
        await ghlFireTag(conf.token, cid, METAL_TAG, f);
        await log('ghl', METAL_TAG, 'sent', field?.id ? {} : { error: 'Tag sent, but the JL Metal Alert field could not be created (token needs the Custom Fields scopes).' });
        out.sent++;
      } catch (e) {
        // Kontakt obrisan u GHL-u: sljedeći put pravimo novi.
        if (/not found|404/i.test(e.message)) await env.DB.prepare(`UPDATE clients SET data = json_remove(data, '$.metals.ghlContact') WHERE id = ?`).bind(client.id).run().catch(() => {});
        await log('ghl', METAL_TAG, 'failed', { error: e.message }); out.failed++;
      }
    }
  }
  return out;
}
async function metalSends(env, clientId, limit = 60) {
  return (await env.DB.prepare('SELECT at, channel, target, status, error, done_at FROM metal_alert_sends WHERE client_id = ? ORDER BY at DESC LIMIT ?').bind(clientId, limit).all().catch(() => ({ results: [] }))).results
    .map((r) => ({ at: r.at, channel: r.channel, target: r.channel.startsWith('sms') ? r.target : null, label: r.channel.startsWith('sms') && r.target ? fmtUs(r.target) : null, status: r.status, error: r.error, doneAt: r.done_at }));
}

async function quoNote(env, clientId, ok, error) {
  const q = ok ? `json_set(COALESCE(data, '{}'), '$.quo.lastOk', ?, '$.quo.lastError', json('null'))` : `json_set(COALESCE(data, '{}'), '$.quo.lastError', json(?))`;
  await env.DB.prepare(`UPDATE clients SET data = ${q} WHERE id = ? AND json_extract(data, '$.quo') IS NOT NULL`)
    .bind(ok ? Date.now() : JSON.stringify({ at: Date.now(), msg: String(error).slice(0, 200) }), clientId).run().catch(() => {});
}

// Potvrda iz GHL workflowa (jl_ack): zadnji korak workflowa javlja da je tag stvarno obrađen.
async function ghlAck(env, client, pl, note) {
  const tag = TAG_LOWER.get(pl.tag);
  if (!tag) { await note({ matched: false, ignored: 'jl_ack without a known tag' }); return json({ ok: true, ack: false }); }
  const now = Date.now();
  const acks = { ...(parseJson(client.data).ghl?.acks || {}), [tag]: now };
  await env.DB.prepare(`UPDATE clients SET data = json_set(COALESCE(data, '{}'), '$.ghl.acks', json(?)) WHERE id = ?`).bind(JSON.stringify(acks), client.id).run();
  // Kupac se nalazi po kontaktu (na leadu ili na terminu, jer lead dobije contactId tek kad završi prvo slanje u GHL) ili po mejlu.
  // 4.12.2026: SVI upiti tog kupca, ne samo najnoviji. Kupac sa dva upita (Braylon, dva "Hold ended" 2.12.) je dobijao potvrdu
  // na pogrešan upit, pa je pravi red zauvijek ostajao "No confirmation from GHL".
  const ids = new Set();
  const addIds = async (sql, v) => { for (const x of (await env.DB.prepare(sql).bind(client.id, v).all()).results || []) if (x.id) ids.add(x.id); };
  if (pl.contactId) {
    await addIds(`SELECT l.id FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND json_extract(l.ghl, '$.contactId') = ?`, pl.contactId);
    await addIds(`SELECT lead_id AS id FROM appointments WHERE client_id = ? AND lead_id IS NOT NULL AND json_extract(ghl, '$.contactId') = ?`, pl.contactId);
  }
  if (pl.email) await addIds(`SELECT l.id FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND lower(l.email) = ?`, pl.email);
  const open = `client_id = ? AND tag = ? AND at > ? AND acked_at IS NULL AND COALESCE(channel, 'ghl') != 'quo'`;
  let how = null;
  if (ids.size) {
    const r = await env.DB.prepare(`UPDATE ghl_events SET acked_at = ? WHERE id = (SELECT id FROM ghl_events WHERE ${open} AND lead_id IN (SELECT value FROM json_each(?)) ORDER BY at DESC LIMIT 1)`)
      .bind(now, client.id, tag, now - 3 * 864e5, JSON.stringify([...ids])).run();
    if (r.meta?.changes) how = 'customer';
  }
  // Kupac nije nađen (drugi kontakt u GHL-u, promijenjen mejl): ako je u zadnjih 30 min tačno jedno nepotvrđeno slanje tog taga, to je ono.
  if (!how) {
    const recent = (await env.DB.prepare(`SELECT id FROM ghl_events WHERE ${open} LIMIT 2`).bind(client.id, tag, now - 30 * 60_000).all()).results || [];
    if (recent.length === 1) {
      await env.DB.prepare('UPDATE ghl_events SET acked_at = ? WHERE id = ? AND acked_at IS NULL').bind(now, recent[0].id).run();
      how = 'only-recent';
    }
  }
  await note({ matched: !!how, ack: tag, how, leads: ids.size });
  return json({ ok: true, ack: true });
}

// Kupac je već kupio (Won, narudžba ili plaćen depozit): prodajne poruke (podsjetnici na ponudu, "Done, no deposit") više ne idu.
// 1.12.2026, L-0270: "24 h left" otišla kupcu koji je na terminu naručio komad (Ognjen: "označeno je već da je krenula izrada").
const isBuyer = (r) => !!r && (r.status === 'won' || !!r.order_no || !!parseJson(r.deposit).paidAt);
// Termin koji drži ponudu: zakazan, obavljen, ili otkazan tek POSLIJE svog vremena (čišćenje kalendara u GHL-u poslije posjete,
// a ne pravo otkazivanje; isto pravilo kao appt_cancelled u automations.js). No-show ne zaustavlja podsjetnike.
const APPT_HELD = `(status IN ('booked', 'done') OR (status = 'cancelled' AND updated_at >= start_at))`;

// Isti kupac, drugi upit (1.12.2026, L-0269/L-0270 Sel): dva upita jedan za drugim, Won i posjeta na jednom, a "24 h left"
// otišla sa drugog. Kupac = isti mejl ili isti telefon (zadnjih 10 cifara), upiti napravljeni u razmaku do 14 dana
// (stari kupac koji se vrati za par mjeseci sa novim upitom ponovo dobija podsjetnike).
const SIB_GAP = 14 * 864e5;
async function siblingStops(env, clientId, now = Date.now()) {
  return (await env.DB.prepare(`SELECT l.id, l.lead_no, lower(l.email) AS em, l.phone, l.created_at, l.status, json_extract(l.answers, '$.type') AS piece, l.order_no, json_extract(l.deposit, '$.paidAt') AS paid,
        json_extract(l.page, '$.repliedAt') AS replied, EXISTS (SELECT 1 FROM appointments a WHERE a.lead_id = l.id AND ${APPT_HELD.replace(/\b(status|updated_at|start_at)\b/g, 'a.$1')}) AS held
      FROM leads l JOIN forms f ON f.id = l.form_id WHERE f.client_id = ? AND l.created_at > ?
        AND (l.status = 'won' OR l.order_no IS NOT NULL OR json_extract(l.deposit, '$.paidAt') IS NOT NULL OR json_extract(l.page, '$.repliedAt') IS NOT NULL
          OR EXISTS (SELECT 1 FROM appointments a WHERE a.lead_id = l.id AND ${APPT_HELD.replace(/\b(status|updated_at|start_at)\b/g, 'a.$1')}))`)
    .bind(clientId, now - 90 * 864e5).all()).results;
}
// Razlog zašto drugi upit istog kupca gasi prodajne poruke ovog leada (ili null). from = početak ponude ovog leada.
// Samo isti komad (Ognjen 1.12.2026: "ako isti lead napravi novi piece, ipak treba da krene sve"): kupac koji je
// naručio grillz, a onda dizajnira lanac, za lanac normalno dobija podsjetnike.
function siblingStop(sibs, r, from = 0) {
  const em = String(r.email || '').trim().toLowerCase();
  const ph = digits10(r.phone);
  const piece = String(parseJson(r.answers).type || '');
  for (const x of sibs || []) {
    if (x.id === r.id || Math.abs(Number(x.created_at) - Number(r.created_at)) > SIB_GAP) continue;
    if (piece && x.piece && String(x.piece) !== piece) continue;
    if (!((em && x.em && x.em.trim() === em) || (ph.length === 10 && digits10(x.phone) === ph))) continue;
    const ref = leadRef(x.lead_no);
    if (isBuyer({ status: x.status, order_no: x.order_no, deposit: x.paid ? JSON.stringify({ paidAt: x.paid }) : null })) return `Stopped: same customer ordered (${ref})`;
    if (x.held) return `Stopped: same customer booked (${ref})`;
    if (Number(x.replied) > 0 && Number(x.replied) >= from) return `Stopped: same customer replied (${ref})`;
  }
  return null;
}

async function autoSweep(env, now = Date.now()) {
  const clients = (await env.DB.prepare(`SELECT id, name, data FROM clients WHERE json_extract(data, '$.automation.on') = 1
      OR (json_extract(data, '$.automation') IS NULL AND json_extract(data, '$.ghl.enabled') = 1 AND json_extract(data, '$.ghl.auto.on') = 1)`).all()).results;
  for (const c of clients) await autoClient(env, c, now).catch((e) => console.error('auto', c.id, e.message));
  await approvalReminders(env, now).catch((e) => console.error('approval reminders', e.message));
}
// Poslovi automatskih poruka (ponuda, termini, preuzimanje i recenzija) za radnju; onlyLeads = samo ti leadovi (jedan: Workflow box na kartici; stranica leada: sažetak).
// Isto što koristi sweep, bez slanja i bez provjere šta je već poslato.
async function collectAutoJobs(env, client, d, st, now, onlyLeads = null) {
  const storeTz = bookingSettings(d.booking).tz;
  const pricing = d.pricing || {};
  const ids = onlyLeads ? [].concat(onlyLeads).slice(0, 60) : null;
  if (ids && !ids.length) return { jobs: [], leads: new Map() };
  const ph = ids ? ids.map(() => '?').join(',') : '';
  const only = ids ? ` AND l.id IN (${ph})` : '';
  const onlyArg = ids || [];
  const SEL = `SELECT l.*, f.data AS form_data, c.name AS client_name, c.data AS client_data FROM leads l JOIN forms f ON f.id = l.form_id JOIN clients c ON c.id = f.client_id WHERE f.client_id = ? AND l.archived_at IS NULL`;
  const leads = new Map();
  const jobs = [];
  const since = st.since;
  // Ponuda (napuštena ponuda, A1-A5).
  if (st.offer) {
    const rows = (await env.DB.prepare(`${SEL}${only} AND COALESCE(l.status, 'new') NOT IN ('won', 'lost') AND l.order_no IS NULL AND l.page_key IS NOT NULL
        AND (l.created_at > ? OR json_extract(l.quotes, '$.picked.at') > ? OR json_extract(l.quotes, '$.refresh.at') > ?) ORDER BY l.created_at DESC LIMIT 400`)
      .bind(client.id, ...onlyArg, now - 20 * 864e5, now - 20 * 864e5, now - 5 * 864e5).all()).results;
    const withAppt = new Set((await env.DB.prepare(`SELECT DISTINCT lead_id FROM appointments WHERE client_id = ? AND ${APPT_HELD}`).bind(client.id).all()).results.map((r) => r.lead_id));
    const sibs = rows.length ? await siblingStops(env, client.id, now) : [];
    for (const r of rows) {
      leads.set(r.id, r);
      const pg = parseJson(r.page);
      const qs = parseJson(r.quotes);
      const tl = offerTimeline({ pricing, quotes: qs, lead: { createdAt: r.created_at } }, now);
      // Prva ponuda još nije poslata (čeka Approve & send): rok i podsjetnici kreću tek od slanja. Stari leadovi se ne diraju.
      if (qs.sent?.at) jobs.push({ ev: 'quote_ready', key: `quote_ready:${r.id}:${qs.sent.at}`, at: Number(qs.sent.at), until: Number(qs.sent.at) + 48 * 3600_000, lead: r.id, tl, tz: validTz(pg.tz) || storeTz });
      // Bez slanja kroz sistem nema podsjetnika na ponudu, ni za stare leadove (Ognjen 28.11.2026: "workflow kreće kad Enrique
      // krene slati kroz ovaj sistem"). Stari lead se uključuje tako što mu Enrique pošalje ponudu preko Approve & send.
      else if (!st.disabled.quote_ready) continue;
      // Isti kupac je na drugom upitu naručio, zakazao ili odgovorio: prodajni podsjetnici sa ovog upita ne idu (prva ponuda iznad ostaje).
      if (siblingStop(sibs, r, tl.from)) continue;
      const clicks = (Array.isArray(pg.actions) ? pg.actions : []).filter((x) => x.action === 'deposit').map((x) => x.at);
      for (const e of offerEvents({ tl, leadId: r.id, views: pg.views || 0, clicks, paid: !!parseJson(r.deposit).paidAt, booked: withAppt.has(r.id), replied: Number(pg.repliedAt) || 0 })) jobs.push({ ...e, lead: r.id, tl, tz: validTz(pg.tz) || storeTz });
    }
  }
  // Termini (T2-T5, T7).
  if (st.appts) {
    const appts = (await env.DB.prepare(`SELECT a.*, json_extract(a.ghl, '$.replaced') AS replaced, json_extract(a.ghl, '$.meet') AS meet FROM appointments a WHERE a.client_id = ?${ids ? ` AND a.lead_id IN (${ph})` : ''}
        AND ((a.status = 'booked' AND a.start_at > ? AND a.start_at < ?) OR (a.status != 'booked' AND a.updated_at > ?))`).bind(client.id, ...onlyArg, now - 3600_000, now + 8 * 864e5, now - 3 * 864e5).all()).results;
    for (const a of appts) {
      if (!a.lead_id) continue;
      // Samo termini zakazani poslije paljenja Automations; stari termini ne dobijaju podsjetnike naknadno.
      if (since && Number(a.created_at) < since) continue;
      let r = leads.get(a.lead_id);
      if (!r) { r = await env.DB.prepare(`${SEL} AND l.id = ?`).bind(client.id, a.lead_id).first(); if (!r) continue; leads.set(r.id, r); }
      const evs = apptEvents({ id: a.id, kind: a.kind, start: a.start_at, end: a.end_at, created: a.created_at, updated: a.updated_at, status: a.status, replaced: !!a.replaced },
        // "Done, no deposit" ne ide kupcu koji već ima narudžbu ili je Won (30.11.2026: L-0267 dobio "Picked up" pa "Done, no deposit").
        isBuyer(r));
      for (const e of evs) jobs.push({ ...e, lead: r.id, appt: a, tz: storeTz });
    }
  }
  // Preuzimanje i recenzija (R1-R3).
  if (st.reviews) {
    const rows = (await env.DB.prepare(`${SEL}${only} AND l.order_no IS NOT NULL AND (json_extract(l.order_data, '$.at.placed') > ? OR json_extract(l.order_data, '$.at.ready') > ? OR json_extract(l.order_data, '$.pickedAt') > ?)`)
      .bind(client.id, ...onlyArg, now - 5 * 864e5, now - 5 * 864e5, now - 120 * 864e5).all()).results;
    for (const r of rows) {
      leads.set(r.id, r);
      const o = parseOrder(r.order_data);
      // Preuzimanje prije paljenja Automations ne dobija zahvalu ni molbu za recenziju naknadno.
      if (since && o.pickedAt && Number(o.pickedAt) < since) continue;
      const evs = reviewEvents({ leadId: r.id, placedAt: Number(o.at.placed) || null, readyAt: o.stage === LAST_STAGE ? Number(o.at.ready) || null : null, pickedAt: o.pickedAt, gift: o.gift, occasion: o.occasion, remake: o.remake, grillz: parseJson(r.answers).type === 'grillz' }, st, storeTz);
      for (const e of evs) jobs.push({ ...e, lead: r.id, tz: validTz(parseJson(r.page).tz) || storeTz });
    }
  }
  return { jobs, leads };
}
const AUTO_MAX = 25;
async function autoClient(env, client, now) {
  const d = parseJson(client.data);
  const st = autoOf(d);
  if (!st.on) return;
  // Kanali: GHL (tag + polja) kad je povezan i uključen; Quo (SMS iz našeg Workera) kad je izabran i povezan.
  const conf = await ghlConfig(env, client);
  const quo = st.texts === 'quo' ? await quoConfig(env, client) : null;
  if (!conf && !quo) return;
  const storeTz = bookingSettings(d.booking).tz;
  const pricing = d.pricing || {};
  const since = st.since;
  const { jobs, leads } = await collectAutoJobs(env, client, d, st, now);
  if (!jobs.length) return;
  const seen = new Map((await env.DB.prepare('SELECT id, status, tries FROM ghl_events WHERE client_id = ? AND at > ?').bind(client.id, now - 150 * 864e5).all()).results.map((r) => [r.id, r]));
  const done = (k) => { const x = seen.get(k); return !!x && (x.status !== 'failed' || x.tries >= 3); };
  const due = jobs.filter((j) => !st.disabled[j.ev] && (conf || (quo && DEFAULT_TEMPLATES[j.ev])) && dueNow([j], { now, since, tz: j.tz, done }).length).sort((a, b) => a.at - b.at).slice(0, AUTO_MAX);
  const c = { st, conf, quo, storeTz, pricing };
  for (const j of due) await deliverAuto(env, client, c, leads.get(j.lead), j, now);
}

// New -> Contacted kad kupcu stvarno ode poruka kroz sistem (Ognjen 29.11.2026). Isto kao ručna promjena statusa; ne spušta contacted/quoted/won/lost.
async function markContacted(env, client, leadId, now = Date.now()) {
  try {
    const r = await env.DB.prepare(`UPDATE leads SET status = 'contacted', status_at = ? WHERE id = ? AND (status IS NULL OR status = 'new')`).bind(now, leadId).run();
    if (!r.meta?.changes) return false;
    await logEvent(env, leadId, 'status', { from: 'new', to: 'contacted', auto: true }, now);
    await markReply(env, leadId, now);
    await ghlLeadChange(env, client, leadId, { status: 'contacted' }).catch((e) => console.error('ghl contacted', leadId, e.message));
    return true;
  } catch (e) { console.error('contacted', leadId, e.message); return false; }
}

// Jedan događaj kupcu: SMS preko Quo-a (ako je izabran) i/ili polja + tag u GHL-u. Koristi ga sweep i Approve & send.
// Vraća { status: 'sent' | 'failed' | 'skipped' | 'holdout' | 'locked', error, text: 'quo' | null, ghl: bool }.
async function deliverAuto(env, client, c, r, j, now) {
  const { st, conf, quo, storeTz, pricing } = c;
  const f = ghlFetch(env);
  const [tag, group] = EVENTS[j.ev];
  const viaQuo = !!quo && !!DEFAULT_TEMPLATES[j.ev];
  // Svježe stanje tik prije slanja (sweep je skupio poslove na početku kruga): Won, narudžba ili depozit u međuvremenu = prodajna poruka ne ide.
  // Prva ponuda (Approve & send) i interni "Metal moved" nisu prodajni podsjetnik i ne prolaze ovu provjeru.
  if ((group === 'offer' && j.ev !== 'quote_ready' && j.ev !== 'refresh_moved') || j.ev === 'appt_showed') {
    const now2 = await env.DB.prepare('SELECT status, order_no, deposit, archived_at FROM leads WHERE id = ?').bind(j.lead).first();
    if (!now2 || now2.archived_at || now2.status === 'lost' || isBuyer(now2)) {
      return { status: 'skipped', error: !now2 || now2.archived_at ? 'the lead is archived' : now2.status === 'lost' ? 'the lead is marked Lost' : 'the customer already ordered (Won, order or deposit), so sales follow-ups stop' };
    }
  }
  // Kontrolna grupa: samo ponude (ne i prva ponuda, koju kupac mora dobiti); zapis ostaje da se vidi koliko poruka nije poslato.
  const hold = group === 'offer' && j.ev !== 'refresh_moved' && j.ev !== 'quote_ready' && inHoldout(j.lead, st.holdout);
  const lock = await env.DB.prepare(`INSERT INTO ghl_events (id, client_id, lead_id, appt_id, ev, tag, at, status, tries, channel) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      ON CONFLICT(id) DO UPDATE SET tries = ghl_events.tries + 1, status = 'sending', at = excluded.at, channel = excluded.channel WHERE ghl_events.status = 'failed' AND ghl_events.tries < 3`)
    .bind(j.key, client.id, j.lead, j.appt?.id || null, j.ev, tag, now, hold ? 'holdout' : 'sending', viaQuo ? 'quo' : 'ghl').run();
  if (!lock.meta?.changes || hold) return { status: hold ? 'holdout' : 'locked' };
  try {
    const sync = parseJson(r.ghl);
    const appt = j.appt || (await env.DB.prepare(`SELECT *, json_extract(ghl, '$.meet') AS meet FROM appointments WHERE lead_id = ? AND status = 'booked' AND start_at > ? ORDER BY start_at LIMIT 1`).bind(r.id, now).first());
    const values = await autoFields(env, r, { tl: j.tl || offerTimeline({ pricing, quotes: parseJson(r.quotes), lead: { createdAt: r.created_at } }, now), appt, storeTz });
    // SMS preko Quo-a prvi: ako padne, tag se ne šalje (ponovni pokušaj radi oba), a već poslata poruka se ne šalje dvaput.
    let q = null;
    if (viaQuo) {
      q = await autoQuoSend(env, client, quo, st, r, values, j);
      if (q.status === 'failed') {
        await env.DB.prepare(`UPDATE ghl_events SET status = 'failed', error = ? WHERE id = ?`).bind(String(q.error).slice(0, 300), j.key).run();
        return { status: 'failed', error: q.error };
      }
    }
    let ghlDone = false;
    if (conf) {
      let contactId = sync.contactId || parseJson(j.appt?.ghl).contactId;
      if (!contactId) {
        contactId = await ghlEnsureContact(conf.token, conf.cfg, r, f);
        await env.DB.prepare(`UPDATE leads SET ghl = json_set(COALESCE(ghl, '{}'), '$.contactId', ?) WHERE id = ? AND json_extract(ghl, '$.contactId') IS NULL`).bind(contactId, r.id).run();
      }
      // Dok SMS ide preko Quo-a, kontakt nosi tag koji GHL workflow čita: "SMS samo bez ovog taga, inače mejl".
      if (quo && !sync.quoTag) {
        await ghlPushTags(conf.token, { contactId }, [QUO_TAG], f);
        await env.DB.prepare(`UPDATE leads SET ghl = json_set(COALESCE(ghl, '{}'), '$.quoTag', 1) WHERE id = ?`).bind(r.id).run();
      }
      const tz = validTz(parseJson(r.page).tz);
      await ghlSetFields(conf.token, contactId, conf.cfg.fields, values, tz ? { timezone: tz } : {}, f);
      await ghlFireTag(conf.token, contactId, tag, f);
      ghlDone = true;
    }
    const sentQuo = q?.status === 'sent';
    if (!sentQuo && !ghlDone) { await env.DB.prepare(`UPDATE ghl_events SET status = 'skipped', error = ? WHERE id = ?`).bind(String(q?.error || 'not sent').slice(0, 300), j.key).run(); return { status: 'skipped', error: q?.error || 'not sent' }; }
    // Quo preskočio SMS (pristanak, odjava), a GHL tag je otišao (mejl ili workflow): ostaje "sent", razlog se vidi u istoriji.
    const note = q?.status === 'skipped' ? `Text not sent: ${q.error}` : null;
    await env.DB.prepare(`UPDATE ghl_events SET status = 'sent', error = ?, channel = ? WHERE id = ?`).bind(note, sentQuo ? 'quo' : 'ghl', j.key).run();
    if (j.ev !== 'refresh_moved') await markContacted(env, client, j.lead);
    return { status: 'sent', error: note, text: sentQuo ? 'quo' : null, ghl: ghlDone };
  } catch (e) {
    await env.DB.prepare(`UPDATE ghl_events SET status = 'failed', error = ? WHERE id = ?`).bind(String(e.message).slice(0, 300), j.key).run();
    if (conf) await ghlNote(env, client.id, false, `Automation ${tag}: ${e.message}`);
    return { status: 'failed', error: e.message };
  }
}

// Promjenljive za šablone (SMS i mejl) iz polja kontakta.
function tplVars(st, r, values) {
  const store = storeOf({ form_data: r.form_data, client_data: r.client_data, client_name: r.client_name }).name;
  return {
    first_name: String(r.name || '').trim().split(/\s+/)[0] || 'there', piece: values.jl_piece, page_url: values.jl_page_url, price: values.jl_price, offer_expires: values.jl_offer_expires,
    appt_type: values.jl_appt_type, appt_time: values.jl_appt_time, appt_location: values.jl_appt_location, meet_link: values.jl_meet_link, reschedule_url: values.jl_reschedule_url,
    order_no: values.jl_order_no, tracking_url: values.jl_tracking_url, store, review_link: st.reviewLink, sender: st.sender || store, quote_message: values.jl_quote_message,
  };
}
// Tačan tekst SMS-a za događaj (isti za slanje i za pregled prije slanja).
async function quoSmsText(env, client, st, r, values, j) {
  let text = renderTemplate(st.templates[j.ev] || DEFAULT_TEMPLATES[j.ev], tplVars(st, r, values));
  // Prva poruka kupcu u životu nosi uputu za odjavu (A2P), osim ako je tekst već ima.
  const earlier = await env.DB.prepare(`SELECT 1 AS x FROM ghl_events WHERE client_id = ? AND lead_id = ? AND channel = 'quo' AND status = 'sent' AND ev != 'test' AND id != ? LIMIT 1`).bind(client.id, r.id, j.key).first();
  if (!earlier && !/\bSTOP\b/i.test(text)) text += ' Reply STOP to opt out.';
  return text;
}

// ---------- Approve & send: prva ponuda ide kupcu tek kad zlatar odobri (ili odmah, u načinu "automatically") ----------
// Kanali bez dešifrovanja ključeva (za listu leadova): GHL povezan i uključen, Quo spreman i izabran za SMS.
function quoteChannelsLite(d, st) {
  const g = d.ghl || {};
  const q = d.quo || {};
  const ghl = g.enabled === true && !!g.token && !!g.locationId;
  const quo = st.texts === 'quo' && !!q.key && !!(q.fromId || q.from);
  return { ghl, quo, textVia: quo ? 'quo' : ghl ? 'ghl' : null, emailVia: ghl ? 'ghl' : null };
}
// Razlog zašto se ne može slati ('' = može).
function quoteBlock(st, ch, quotes, archived) {
  if (!st.on) return 'Turn on Automations in Workflows first';
  if (st.offer === false || st.disabled.quote_ready) return 'The Quote sent step is turned off in Workflows';
  if (!ch.ghl && !ch.quo) return 'Connect GoHighLevel or Quo in Workflows';
  if (!(typeof quotes?.picked?.msg === 'string' && quotes.picked.msg.trim())) return 'Write the Estimated price message first';
  if (archived) return 'This lead is archived';
  return '';
}
// textFailed: operater nije isporučio SMS (Quo webhook); textDelivered: Quo potvrdio isporuku. Oboje stiže poslije klika.
const sentView = (x) => (x && Number(x.at) ? { at: Number(x.at), by: x.by === 'auto' ? 'auto' : 'portal', count: Number(x.count) || 1, text: x.text || null, email: x.email || null, note: x.note || '', textFailed: x.textFailed || '', textDelivered: Number(x.textDelivered) || null } : null);
// Za karticu leada: može li se slati, zašto ne, je li poslato, čeka li odobrenje.
function quoteSendView(l, st, ch) {
  const quotes = parseJson(l.quotes);
  const reason = quoteBlock(st, ch, quotes, !!l.archived_at);
  const sent = sentView(quotes.sent);
  return { sent, can: !reason, reason, mode: st.quoteMode, via: { text: ch.textVia, email: ch.emailVia }, toApprove: !reason && !sent && st.quoteMode === 'approve' && !!st.since && Number(l.created_at) >= st.since };
}
async function quoteChannels(env, client) {
  const d = parseJson(client.data);
  const st = autoOf(d);
  const conf = await ghlConfig(env, client);
  const quo = st.texts === 'quo' ? await quoConfig(env, client) : null;
  return { d, st, conf, quo, ch: { ghl: !!conf, quo: !!quo, textVia: quo ? 'quo' : conf ? 'ghl' : null, emailVia: conf ? 'ghl' : null } };
}
const clientOf = (row) => ({ id: row.client_id, name: row.client_name, data: row.client_data });

// Pregled prije slanja: kome ide, tačan tekst SMS-a, naslov mejla i odakle ide.
async function quotePreview(env, leadId, clientId, now = Date.now()) {
  const row = await notifyRow(env, leadId);
  if (!row || row.client_id !== clientId) return null;
  const client = clientOf(row);
  const { d, st, conf, quo, ch } = await quoteChannels(env, client);
  const quotes = parseJson(row.quotes);
  const reason = quoteBlock(st, ch, quotes, !!row.archived_at);
  const storeTz = bookingSettings(d.booking).tz;
  const pricing = d.pricing || {};
  const withSent = { ...quotes, sent: { at: now } };
  const values = await autoFields(env, row, { tl: offerTimeline({ pricing, quotes: withSent, lead: { createdAt: row.created_at } }, now), storeTz });
  const vars = tplVars(st, row, values);
  const to = toE164(row.phone);
  const consent = parseJson(row.consent, {});
  let smsWhy = '';
  if (!consent.sms) smsWhy = 'no SMS consent';
  else if (!to) smsWhy = 'no phone number';
  else if (await env.DB.prepare('SELECT 1 AS x FROM sms_optouts WHERE client_id = ? AND phone = ?').bind(client.id, to).first()) smsWhy = 'opted out of texts';
  const j = { ev: 'quote_ready', key: 'preview' };
  const text = DEFAULT_TEMPLATES.quote_ready ? await quoSmsText(env, client, st, row, values, j) : '';
  const [subj, body] = STEP_CONTENT.quote_ready.email;
  const q = d.quo || {};
  const from = ch.quo && ch.ghl ? `Text from your Quo number ${prettyPhone(q.from)} · email from GoHighLevel`
    : ch.quo ? `Text from your Quo number ${prettyPhone(q.from)}` : ch.ghl ? 'Text and email from GoHighLevel' : '';
  return {
    can: !reason, reason, resend: !!quotes.sent?.at, mode: st.quoteMode,
    to: { name: row.name || '', email: row.email || '', phone: to ? maskPhone(to) : '' },
    sms: { text, willSend: !smsWhy, why: smsWhy, via: ch.textVia },
    email: { subject: renderTemplate(subj, vars), body: renderTemplate(body, vars), via: ch.emailVia },
    from,
  };
}

// Šalje prvu ponudu. by: 'portal' (klik) ili 'auto'. Vraća { status, error } ili { ok, sent, delivery }.
async function sendQuote(env, leadId, { by = 'portal', clientId = null, onlyOnce = false, now = Date.now() } = {}) {
  const row = await notifyRow(env, leadId);
  if (!row || (clientId && row.client_id !== clientId)) return { status: 404, error: 'Not found' };
  const client = clientOf(row);
  const { d, st, conf, quo, ch } = await quoteChannels(env, client);
  const quotes = parseJson(row.quotes);
  const why = quoteBlock(st, ch, quotes, !!row.archived_at);
  if (why) return { status: 400, error: `${why}.` };
  const prev = quotes.sent?.at ? quotes.sent : null;
  if (prev && onlyOnce) return { status: 200, ok: true, already: true };
  const sent = { at: now, by, ...(prev ? { count: (Number(prev.count) || 1) + 1 } : {}), text: ch.textVia, email: ch.emailVia };
  const set = await env.DB.prepare(`UPDATE leads SET quotes = json_set(COALESCE(quotes, '{}'), '$.sent', json(?)) WHERE id = ?${prev ? '' : " AND json_type(COALESCE(quotes, '{}'), '$.sent') IS NULL"}`).bind(JSON.stringify(sent), leadId).run();
  if (!set.meta.changes) return { status: 409, error: 'This quote was already sent.' };
  const fresh = await notifyRow(env, leadId);
  const storeTz = bookingSettings(d.booking).tz;
  const pricing = d.pricing || {};
  const key = `quote_ready:${leadId}:${now}`;
  const tl = offerTimeline({ pricing, quotes: parseJson(fresh.quotes), lead: { createdAt: fresh.created_at } }, now);
  const j = { ev: 'quote_ready', key, at: now, until: now + 48 * 3600_000, lead: leadId, tl, tz: validTz(parseJson(fresh.page).tz) || storeTz };
  const res = await deliverAuto(env, client, { st, conf, quo, storeTz, pricing }, fresh, j, now);
  if (res.status !== 'sent') {
    // Ništa nije stiglo do kupca: slanje se poništava da zlatar može ponovo (a rok ponude ne kreće).
    const back = prev ? JSON.stringify(prev) : null;
    await env.DB.prepare(`UPDATE leads SET quotes = ${back ? "json_set(quotes, '$.sent', json(?))" : "json_remove(quotes, '$.sent')"} WHERE id = ?`).bind(...(back ? [back] : []), leadId).run();
    const msg = res.status === 'failed' ? `Could not send: ${res.error}` : res.status === 'skipped' ? `Nothing was sent (${res.error}). You can copy the message and send it yourself.` : 'This quote is already being sent.';
    return { status: res.status === 'failed' ? 502 : 400, error: msg };
  }
  if (res.error) await env.DB.prepare(`UPDATE leads SET quotes = json_set(quotes, '$.sent.note', ?) WHERE id = ?`).bind(String(res.error).slice(0, 160), leadId).run();
  if (ch.textVia === 'quo' && !res.text) await env.DB.prepare(`UPDATE leads SET quotes = json_set(quotes, '$.sent.text', json('null')) WHERE id = ?`).bind(leadId).run();
  await markReply(env, leadId, now);
  await logEvent(env, leadId, 'quote_sent', { by, again: !!prev }, now);
  return { status: 200, ok: true, delivery: res };
}

// Poslije nove Estimated price poruke za nov lead (poslije uključenja Automations): ili ode odmah (auto), ili čeka odobrenje.
async function afterPickedQuote(env, leadId) {
  const row = await notifyRow(env, leadId);
  if (!row || row.archived_at) return;
  const d = parseJson(row.client_data);
  const st = autoOf(d);
  if (!st.on || !st.since || row.created_at < st.since) return;
  const quotes = parseJson(row.quotes);
  if (quotes.sent?.at) return;
  const why = quoteBlock(st, quoteChannelsLite(d, st), quotes, false);
  if (why) return;
  if (st.quoteMode === 'auto') {
    const r = await sendQuote(env, leadId, { by: 'auto', onlyOnce: true });
    if (r.error) console.error('auto quote send', leadId, r.error);
    return;
  }
  const had = await env.DB.prepare(`SELECT 1 AS x FROM lead_events WHERE lead_id = ? AND type = 'quote_awaiting' LIMIT 1`).bind(leadId).first();
  if (!had) await logEvent(env, leadId, 'quote_awaiting', null);
}

// Podsjetnik zlataru: ponuda čeka odobrenje 2 sata, jednom po leadu, samo od 9 do 19 po vremenu radnje (inače ujutro).
async function approvalReminders(env, now = Date.now()) {
  const clients = (await env.DB.prepare(`SELECT id, name, data FROM clients WHERE json_extract(data, '$.automation.on') = 1`).all()).results;
  for (const c of clients) {
    const d = parseJson(c.data);
    const st = autoOf(d);
    if (st.quoteMode !== 'approve' || st.offer === false || st.disabled.quote_ready || !st.since) continue;
    const tz = bookingSettings(d.booking).tz;
    const h = localHour(now, tz);
    if (h < 9 || h >= 19) continue;
    const rows = (await env.DB.prepare(`SELECT l.id, l.name, l.answers FROM leads l JOIN forms f ON f.id = l.form_id
        WHERE f.client_id = ? AND l.archived_at IS NULL AND l.created_at >= ? AND l.created_at > ? AND json_type(COALESCE(l.quotes, '{}'), '$.picked') = 'object' AND json_type(COALESCE(l.quotes, '{}'), '$.sent') IS NULL
          AND EXISTS (SELECT 1 FROM lead_events e WHERE e.lead_id = l.id AND e.type = 'quote_awaiting' AND e.at <= ?)
          AND NOT EXISTS (SELECT 1 FROM lead_events e WHERE e.lead_id = l.id AND e.type = 'quote_reminder') LIMIT 10`).bind(c.id, st.since, now - 3 * 864e5, now - 2 * 3600_000).all()).results;
    for (const r of rows) {
      await logEvent(env, r.id, 'quote_reminder', null, now);
      const alert = emailList(d.pricing?.alertEmails);
      if (mailOn(env) && alert.length) {
        const text = `${r.name || 'A customer'} is still waiting for their ${pieceName(parseJson(r.answers))} quote. Open your portal, check the message and tap Approve & send: ${ORIGIN_BASE}/portal`;
        await sendMail(env, { to: alert, subject: `Waiting for your OK: quote for ${r.name || 'a lead'}`, text, html: textToHtml(text), fromName: `${c.name} leads` }).catch((e) => console.error('approval reminder', r.id, e.message));
      }
    }
  }
}

// Jedna SMS poruka preko Quo-a za događaj. Vraća { status: 'sent' | 'skipped' | 'failed', error }.
async function autoQuoSend(env, client, quo, st, r, values, j) {
  const prev = await env.DB.prepare('SELECT ext_id FROM ghl_events WHERE id = ?').bind(j.key).first();
  if (prev?.ext_id) return { status: 'sent', again: true };
  const skip = (error) => ({ status: 'skipped', error });
  const consent = parseJson(r.consent, {});
  // Prodajni korak traži i pristanak za marketinške SMS-ove; kupac koji je dao samo osnovni dobija mejl (30.11.2026: natpis je govorio "no SMS consent").
  if (!consent.sms) return skip('no SMS consent');
  if (STEP_INFO[j.ev].mkt && !consent.mkt) return skip('no marketing text consent');
  const to = toE164(r.phone);
  if (!to) return skip('no phone number');
  if (await env.DB.prepare('SELECT 1 AS x FROM sms_optouts WHERE client_id = ? AND phone = ?').bind(client.id, to).first()) return skip('opted out of texts');
  if (j.ev === 'review_request' && !st.reviewLink) return skip('Add your Google review link');
  const text = await quoSmsText(env, client, st, r, values, j);
  try {
    const out = await quoSend(quo.key, quo.from, to, text, quoFetch(env));
    await env.DB.prepare(`UPDATE ghl_events SET ext_id = ?, target = ?, body = ?, channel = 'quo' WHERE id = ?`).bind(out.id || null, maskPhone(to), text.slice(0, 1600), j.key).run();
    await quoNote(env, client.id, true);
    return { status: 'sent' };
  } catch (e) {
    if (e.code === '0201400') {
      await env.DB.prepare('INSERT OR IGNORE INTO sms_optouts (client_id, phone, at, source) VALUES (?, ?, ?, ?)').bind(client.id, to, Date.now(), 'quo-error').run();
      await logEvent(env, r.id, 'sms_optout', { via: 'quo' });
      return skip('opted out of texts');
    }
    // Greške koje nisu do kupca (kredit, A2P, ključ, brzina) se vide i na kartici Quo.
    if (!['0202400', '0203400'].includes(e.code)) await quoNote(env, client.id, false, e.message);
    return { status: 'failed', error: e.message };
  }
}


// Cron: termini čiji upis u GHL nije prošao (do GHL_RETRY puta, samo budući).
async function ghlApptSweep(env) {
  const rows = (await env.DB.prepare(`SELECT id FROM appointments WHERE json_extract(ghl, '$.error') IS NOT NULL AND COALESCE(json_extract(ghl, '$.tries'), 0) < ${GHL_RETRY} AND start_at > ? ORDER BY start_at LIMIT 10`).bind(Date.now()).all()).results;
  for (const r of rows) await ghlSyncAppointment(env, r.id).catch(() => null);
}
// Portal: podešavanje kalendara (smije i admin u pregledu klijenta, kao cijene).
async function portalBooking(request, env, client) {
  const d = parseJson(client.data);
  if (request.method === 'PUT') {
    const b = await request.json().catch(() => ({}));
    const next = cleanBooking(b.settings, d.booking);
    if (next.enabled && !kindsOn(next).length) return json({ error: 'Turn on at least one kind of appointment.' }, 400);
    if (next.enabled && !Object.values(next.hours).some(Boolean)) return json({ error: 'Add your opening hours for at least one day.' }, 400);
    await env.DB.prepare(`UPDATE clients SET data = json_set(COALESCE(data, '{}'), '$.booking', json(?)) WHERE id = ?`).bind(JSON.stringify(next), client.id).run();
    return json({ settings: next, timezones: TIMEZONES });
  }
  return json({ settings: bookingSettings(d.booking), timezones: TIMEZONES });
}
// Termin, depozit i odgovor poslije depozita na kartici leada u portalu.
function leadBookingInfo(l, cfg) {
  const ap = parseJson(l.appt, null);
  const dep = parseJson(l.deposit, null);
  const ff = parseJson(l.fulfillment, null);
  let type = '';
  try { type = JSON.parse(l.answers || '{}').type || ''; } catch {}
  return {
    appt: ap ? { kind: ap.kind, label: KIND_LABEL[ap.kind], start: ap.start, when: whenText(ap.start, cfg.tz), via: ap.via || '', purpose: ap.purpose || '' } : null,
    deposit: dep && (dep.paidAt || dep.returnedAt) ? { paidAt: dep.paidAt || null, amount: dep.amount ?? null, returnedAt: dep.returnedAt || null } : null,
    fulfillment: ff ? { text: fulfillmentText(ff, { grillz: type === 'grillz', region: cfg.region }), method: ff.method, kit: !!ff.kit } : null,
    nextUrl: l.page_key ? `/p/${l.page_key}?next=1` : '',
    chat: (() => { const c = parseJson(l.chat, null); return c?.turns ? { turns: c.turns, handoff: !!c.handoff, at: c.at } : null; })(),
  };
}
async function portalApptStatus(request, env, ctx, client, id) {
  const b = await request.json().catch(() => ({}));
  if (!['booked', 'done', 'noshow', 'cancelled'].includes(b.status)) return json({ error: 'Unknown status.' }, 400);
  const a = await env.DB.prepare('SELECT * FROM appointments WHERE id = ? AND client_id = ?').bind(id, client.id).first();
  if (!a) return json({ error: 'Not found' }, 404);
  if (a.status === 'cancelled' && b.status !== 'cancelled') return json({ error: 'A cancelled appointment cannot be reopened. Ask the customer to book again.' }, 409);
  await env.DB.prepare('UPDATE appointments SET status = ?, updated_at = ? WHERE id = ?').bind(b.status, Date.now(), id).run();
  if (b.status !== a.status) await logEvent(env, a.lead_id, b.status === 'cancelled' ? 'appointment_cancelled' : 'appointment_status', { status: b.status, by: 'store' });
  if (b.status === 'cancelled') ctx?.waitUntil?.(ghlSyncAppointment(env, id).catch((e) => console.error('ghl appt cancel', id, e.message)));
  if (b.status === 'done' || b.status === 'noshow') ctx?.waitUntil?.(ghlApptOutcome(env, client, id, b.status).catch((e) => console.error('ghl appt outcome', id, e.message)));
  return json({ ok: true });
}

// ---------- Praćenje narudžbe (23.11.2026) ----------
// Broj se dodjeljuje Won leadu jednom (prefiks radnje, npr. DJ-7K4Q9); sudar sa postojećim brojem = novi pokušaj.
async function assignOrder(env, leadId, client) {
  const cur = await env.DB.prepare('SELECT order_no, order_data FROM leads WHERE id = ?').bind(leadId).first();
  if (!cur) return null;
  if (cur.order_no) return { no: cur.order_no, data: cur.order_data };
  let d = {};
  try { d = JSON.parse(client.data || '{}') || {}; } catch {}
  const prefix = orderPrefix(client.name, d);
  const data = JSON.stringify(nextOrder(null, { stage: 0 }));
  for (let i = 0; i < 5; i++) {
    const no = newOrderNo(prefix);
    try {
      const r = await env.DB.prepare('UPDATE leads SET order_no = ?, order_data = ? WHERE id = ? AND order_no IS NULL').bind(no, data, leadId).run();
      if (r.meta.changes) { await logEvent(env, leadId, 'order_created', { no }); return { no, data }; }
      const again = await env.DB.prepare('SELECT order_no, order_data FROM leads WHERE id = ?').bind(leadId).first();
      return again?.order_no ? { no: again.order_no, data: again.order_data } : null;
    } catch (e) {
      if (!/UNIQUE/i.test(e.message)) throw e;
    }
  }
  return null;
}

const ORDER_LOOKUPS_PER_HOUR = 20;
const TRACK_CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' };
const trackJson = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...TRACK_CORS } });

// Kupac na sajtu radnje: broj narudžbe + mejl iz upita. Nema kolačića ni prijave, pa je CORS otvoren za sve sajtove;
// oba podatka moraju da se poklope, a pogrešni pokušaji su ograničeni po mreži (pogađanje brojeva).
async function orderTrack(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: TRACK_CORS });
  if (request.method !== 'POST') return trackJson({ error: 'Not found' }, 404);
  const net = ipNet(request);
  const now = Date.now();
  const tries = await env.DB.prepare('SELECT COUNT(*) AS n FROM order_lookups WHERE net = ? AND at > ? AND ok = 0').bind(net, now - 3600_000).first();
  if ((tries?.n || 0) >= ORDER_LOOKUPS_PER_HOUR) return trackJson({ error: 'Too many attempts. Please try again in an hour or call the store.' }, 429);
  const b = await request.json().catch(() => ({}));
  const no = normalizeOrderNo(b.order);
  const email = String(b.email ?? '').trim().toLowerCase();
  const row = no && email ? await env.DB.prepare(`SELECT l.id, l.name, l.email, l.answers, l.order_no, l.order_data, f.data AS form_data, c.name AS client_name,
      (SELECT r.image_key FROM renders r WHERE r.lead_id = l.id AND r.status = 'ok' AND r.kind IS NULL AND r.image_key IS NOT NULL ORDER BY r.created_at DESC LIMIT 1) AS img
      FROM leads l JOIN forms f ON f.id = l.form_id JOIN clients c ON c.id = f.client_id WHERE l.order_no = ?`).bind(no).first() : null;
  const hit = !!row && safeEqual(String(row.email || '').trim().toLowerCase(), email);
  await env.DB.prepare('INSERT INTO order_lookups (net, at, ok) VALUES (?,?,?)').bind(net, now, hit ? 1 : 0).run();
  if (!hit) return trackJson({ error: 'We could not find an order with that number and email. Check the order ID in your order confirmation (text or email) and use the email you gave us.' }, 404);
  let form = {};
  try { form = JSON.parse(row.form_data || '{}') || {}; } catch {}
  let a = {};
  try { a = JSON.parse(row.answers || '{}') || {}; } catch {}
  const v = orderView(row.order_no, row.order_data);
  const piece = typeof a.type === 'string' ? a.type.replace(/[-_]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase()) : '';
  return trackJson({
    order: v.no, name: String(row.name || '').trim().split(/\s+/)[0] || '', piece, store: form.brand?.name || row.client_name,
    stage: v.stage, stages: v.stages.map((s, i) => ({ ...s, text: ORDER_STAGES[i].text })), note: v.note, updatedAt: v.updatedAt,
    image: row.img ? `${ORIGIN_BASE}/media/${row.img}` : null,
  });
}
