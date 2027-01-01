/**
 * Forms (chapter 23): minimum data, server-side validation, honeypot, time-boxed form token, rate-limit hook,
 * idempotency key and a receipt. The package reads no environment and makes no network call itself:
 * the site passes a secret, a rate limiter and a `deliver` function (LND-PKG-04).
 * Runs on Web-standard Request/Response, so it works unchanged in Cloudflare Workers.
 */
import type { Locale } from '../types.js';

export interface FormField {
  name: string;
  type: 'text' | 'email' | 'textarea' | 'select' | 'hidden' | 'tel';
  label: string;
  required?: boolean;
  autocomplete?: string;
  inputmode?: string;
  max?: number;
  options?: Array<{ value: string; label: string }>;
}

export interface FormDef {
  id: string;
  fields: FormField[];
  submit: string;
  destination: 'lead' | 'notify' | 'newsletter' | 'support' | 'privacy';
  /** separate, unchecked marketing consent (23.2) */
  marketingConsent?: boolean;
  doubleOptIn?: boolean;
}

const TOPICS = ['sales', 'support', 'press', 'security', 'other'].map((v) => ({ value: v, label: 'topic.' + v }));
const email = (label = 'form.email'): FormField => ({ name: 'email', type: 'email', label, required: true, autocomplete: 'email', inputmode: 'email', max: 200 });
const name = (): FormField => ({ name: 'name', type: 'text', label: 'form.name', required: true, autocomplete: 'name', max: 120 });

/** Form catalog (23.1). Product and size options are filled by the site through `options` overrides. */
export const FORMS: Record<string, FormDef> = {
  contact: {
    id: 'contact', destination: 'lead', submit: 'cta.send',
    fields: [name(), email(), { name: 'topic', type: 'select', label: 'form.topic', required: true, options: TOPICS }, { name: 'message', type: 'textarea', label: 'form.message', required: true, max: 4000 }]
  },
  demo: {
    id: 'demo', destination: 'lead', submit: 'cta.send',
    fields: [name(), email(), { name: 'company', type: 'text', label: 'form.company', required: true, autocomplete: 'organization', max: 160 },
      { name: 'product', type: 'select', label: 'form.product', required: true, options: [] },
      { name: 'team_size', type: 'select', label: 'form.teamSize', options: ['1', '2-10', '11-50', '51-250', '250+'].map((v) => ({ value: v, label: 'size.' + v })) },
      { name: 'language', type: 'select', label: 'form.language', options: [{ value: 'de', label: 'lang.de' }, { value: 'en', label: 'lang.en' }] }]
  },
  notify: {
    id: 'notify', destination: 'notify', submit: 'cta.notify', doubleOptIn: true,
    fields: [email(), { name: 'product', type: 'hidden', label: 'form.product' }]
  },
  newsletter: {
    id: 'newsletter', destination: 'newsletter', submit: 'cta.subscribe', doubleOptIn: true,
    fields: [email()]
  },
  support: {
    id: 'support', destination: 'support', submit: 'cta.send',
    fields: [email(), { name: 'product', type: 'select', label: 'form.product', required: true, options: [] }, { name: 'message', type: 'textarea', label: 'form.message', required: true, max: 4000 }]
  },
  'data-request': {
    id: 'data-request', destination: 'privacy', submit: 'cta.send',
    fields: [{ name: 'request_type', type: 'select', label: 'form.requestType', required: true, options: ['access', 'rectification', 'erasure', 'restriction', 'portability', 'objection'].map((v) => ({ value: v, label: 'dsr.' + v })) }, email(), { name: 'message', type: 'textarea', label: 'form.message', max: 2000 }]
  }
};

/** Fill select options that depend on the site (products, sizes). Returns a new catalog. */
export function withFormOptions(catalog: Record<string, FormDef>, options: Record<string, Record<string, Array<{ value: string; label: string }>>>): Record<string, FormDef> {
  const out: Record<string, FormDef> = {};
  for (const [id, def] of Object.entries(catalog)) {
    out[id] = { ...def, fields: def.fields.map((f) => (options[id]?.[f.name] ? { ...f, options: options[id][f.name] } : f)) };
  }
  return out;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Server-authoritative validation. Returns field -> message key. Client checks mirror these rules. */
export function validateSubmission(def: FormDef, data: Record<string, string>): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const f of def.fields) {
    if (f.type === 'hidden') continue;
    const v = (data[f.name] ?? '').trim();
    if (f.required && !v) { errors[f.name] = 'form.error.required'; continue; }
    if (v && f.type === 'email' && !EMAIL_RE.test(v)) errors[f.name] = 'form.error.email';
    if (v && f.max && v.length > f.max) errors[f.name] = 'form.error.required';
    if (v && f.type === 'select' && f.options?.length && !f.options.some((o) => o.value === v)) errors[f.name] = 'form.error.required';
  }
  return errors;
}

/* ---------- form token ---------- */

const enc = new TextEncoder();
const b64u = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf as ArrayBuffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64uToBytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function hmac(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

/** Signed form token (23.4): replaces cookies for cross-site-post protection. Payload: form id and issue time. */
export async function createFormToken(secret: string, formId: string, now = Date.now()): Promise<string> {
  const payload = b64u(enc.encode(JSON.stringify({ f: formId, i: now })));
  const sig = await crypto.subtle.sign('HMAC', await hmac(secret), enc.encode(payload));
  return payload + '.' + b64u(sig);
}

export type TokenCheck = 'ok' | 'missing' | 'invalid' | 'too-fast' | 'expired';

export async function verifyFormToken(secret: string, token: string | undefined, formId: string, now = Date.now(), opts: { minAgeMs?: number; maxAgeMs?: number } = {}): Promise<TokenCheck> {
  if (!token) return 'missing';
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return 'invalid';
  try {
    const ok = await crypto.subtle.verify('HMAC', await hmac(secret), b64uToBytes(sig), enc.encode(payload));
    if (!ok) return 'invalid';
    const data = JSON.parse(new TextDecoder().decode(b64uToBytes(payload)));
    if (data.f !== formId) return 'invalid';
    const age = now - data.i;
    if (age < (opts.minAgeMs ?? 2000)) return 'too-fast';
    if (age > (opts.maxAgeMs ?? 4 * 3_600_000)) return 'expired';
    return 'ok';
  } catch { return 'invalid'; }
}

/* ---------- request handler ---------- */

export interface Submission {
  form_id: string;
  payload: Record<string, string>;
  locale: Locale;
  page_id: string;
  receipt_id: string;
  idempotency_key: string;
  suspect: boolean;
  reason?: string;
  marketing_consent: boolean;
}

export interface FormHandlerOptions {
  forms?: Record<string, FormDef>;
  secret: string;
  /** Hosts allowed in Origin or Referer, e.g. ['ottili.one'] */
  allowedHosts: string[];
  /** Delivers to the Platform lead intake, a queue or storage. Throw to signal a service error. */
  deliver: (s: Submission) => Promise<{ next?: 'confirmation' | 'confirm_email' } | void>;
  /** Rate limiter keyed by a hashed network address; return false to reject. */
  rateLimit?: (key: string, formId: string) => Promise<boolean>;
  /** Path of the confirmation page (T35). */
  confirmationPath?: (locale: Locale, formId: string, receipt: string) => string;
  /** Called for validation errors on requests that do not accept JSON (forms without JavaScript). */
  renderError?: (info: { formId: string; locale: Locale; errors: Record<string, string>; values: Record<string, string>; request: Request }) => Promise<Response> | Response;
  now?: () => number;
}

function receiptId(): string {
  const a = crypto.getRandomValues(new Uint8Array(6));
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return [...a].map((b) => alphabet[b % alphabet.length]).join('') + '-' + Date.now().toString(36).toUpperCase().slice(-4);
}

const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });

async function parseBody(request: Request): Promise<Record<string, string>> {
  const ct = request.headers.get('content-type') ?? '';
  const len = Number(request.headers.get('content-length') ?? 0);
  if (len > 64 * 1024) throw new Error('payload too large');
  if (ct.includes('application/json')) {
    const o = await request.json() as Record<string, unknown>;
    return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, String(v ?? '')]));
  }
  const fd = await request.formData();
  const out: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === 'string') out[k] = v;
  return out;
}

async function hashKey(secret: string, value: string): Promise<string> {
  const sig = await crypto.subtle.sign('HMAC', await hmac(secret), enc.encode(value));
  return b64u(sig).slice(0, 24);
}

/**
 * Handle POST /api/forms/{form_id} and GET /api/forms/{form_id}/token.
 * No IP address is stored: the rate-limit key is a keyed hash (29.5).
 */
export async function handleFormRequest(request: Request, opts: FormHandlerOptions): Promise<Response> {
  const forms = opts.forms ?? FORMS;
  const now = opts.now ? opts.now() : Date.now();
  const url = new URL(request.url);
  const m = /^\/api\/forms\/([a-z-]+)(\/token)?$/.exec(url.pathname);
  if (!m || !forms[m[1]]) return json({ error: 'not_found' }, 404);
  const def = forms[m[1]];

  const origin = request.headers.get('origin') ?? request.headers.get('referer') ?? '';
  let host = '';
  try { host = new URL(origin).host; } catch { host = ''; }
  const originOk = !!host && opts.allowedHosts.includes(host);

  if (m[2]) {
    if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405, { allow: 'GET' });
    return json({ token: await createFormToken(opts.secret, def.id, now) });
  }
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, { allow: 'POST' });
  if (!originOk) return json({ error: 'forbidden_origin' }, 403);

  let data: Record<string, string>;
  try { data = await parseBody(request); } catch { return json({ error: 'bad_request' }, 400); }
  const locale: Locale = data.locale === 'en' ? 'en' : 'de';
  const wantsJson = (request.headers.get('accept') ?? '').includes('application/json');

  const ip = request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for') ?? 'unknown';
  if (opts.rateLimit) {
    const key = await hashKey(opts.secret, ip + '|' + def.id);
    if (!(await opts.rateLimit(key, def.id))) return json({ error: 'rate_limited', message_key: 'form.error.rate' }, 429, { 'retry-after': '300' });
  }

  const errors = validateSubmission(def, data);
  if (Object.keys(errors).length) {
    if (!wantsJson && opts.renderError) return opts.renderError({ formId: def.id, locale, errors, values: data, request });
    return json({ error: 'validation', fields: errors }, 422);
  }

  let suspect = false; let reason: string | undefined;
  if ((data.website ?? '').trim()) { suspect = true; reason = 'honeypot'; }
  const tokenState = await verifyFormToken(opts.secret, data.ft, def.id, now);
  // no token happens on forms without JavaScript; it is allowed but not trusted for the time check
  if (!suspect && tokenState !== 'ok' && tokenState !== 'missing') { suspect = true; reason = 'token-' + tokenState; }

  const payload: Record<string, string> = {};
  for (const f of def.fields) if (f.type !== 'hidden' || data[f.name]) payload[f.name] = (data[f.name] ?? '').trim();
  const receipt = receiptId();
  const idem = request.headers.get('idempotency-key') ?? (await hashKey(opts.secret, JSON.stringify(payload) + '|' + Math.floor(now / 60_000)));
  const submission: Submission = { form_id: def.id, payload, locale, page_id: data.page ?? '', receipt_id: receipt, idempotency_key: idem, suspect, reason, marketing_consent: data.marketing === '1' };

  let next: 'confirmation' | 'confirm_email' = def.doubleOptIn ? 'confirm_email' : 'confirmation';
  try {
    const r = await opts.deliver(submission);
    if (r && r.next) next = r.next;
  } catch {
    return json({ error: 'service', message_key: 'form.error.service' }, 503);
  }
  if (suspect) {
    // neutral message with the alternative contact, no accusation (23.5); the submission went to the review queue
    return json({ receipt_id: receipt, next }, 202);
  }
  if (wantsJson) return json({ receipt_id: receipt, next }, 201);
  const path = (opts.confirmationPath ?? ((l, f, r) => `/${l}/confirmation?form=${f}&r=${r}`))(locale, def.id, receipt);
  return new Response(null, { status: 303, headers: { location: path, 'cache-control': 'no-store' } });
}
