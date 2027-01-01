/**
 * Data binding and truth rules (chapter 24): projection envelopes, pure verification with WebCrypto,
 * claim lifecycle and degradation. The package never fetches; fetching happens in site-owned ports.
 */
import type { ClaimRecord, ClaimStatus, ProjectionHealth, TrustRecord } from '../types.js';

export interface ProjectionEnvelope<T = unknown> {
  schema_version: string;
  revision: number;
  issued_at: string;
  expires_at: string;
  key_id: string;
  algorithm: 'Ed25519' | 'none';
  digest: string;
  payload: T;
  signature?: string | null;
}

/** Stable JSON: sorted keys, no whitespace. The digest and the signature cover this form. */
export function canonicalize(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonicalize).join(',') + ']';
  const o = value as Record<string, unknown>;
  return '{' + Object.keys(o).sort().filter((k) => o[k] !== undefined).map((k) => JSON.stringify(k) + ':' + canonicalize(o[k])).join(',') + '}';
}

const toHex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromB64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const toB64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf)));

export async function sha256Hex(text: string): Promise<string> {
  return toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

export interface VerifyResult { health: ProjectionHealth; ok: boolean; reasons: string[] }

/** Verify signature, expiry, schema and digest (LND-TRT-01). Unsigned seeds are reported as `unsigned-seed`, never as valid. */
export async function verifyEnvelope(env: ProjectionEnvelope, opts: { trustRoot?: JsonWebKey; now?: Date; schema?: string }): Promise<VerifyResult> {
  const reasons: string[] = [];
  const now = opts.now ?? new Date();
  if (opts.schema && env.schema_version !== opts.schema) reasons.push(`schema ${env.schema_version} is not ${opts.schema}`);
  if (new Date(env.expires_at) < now) reasons.push('projection expired at ' + env.expires_at);
  const digest = 'sha256:' + await sha256Hex(canonicalize(env.payload));
  if (env.digest !== digest) reasons.push('digest mismatch');
  if (env.algorithm === 'none' || !env.signature) {
    return { health: reasons.length ? 'invalid' : 'unsigned-seed', ok: false, reasons: reasons.concat(['not signed by the Platform trust root']) };
  }
  if (!opts.trustRoot) return { health: 'invalid', ok: false, reasons: reasons.concat(['no trust root configured']) };
  try {
    const key = await crypto.subtle.importKey('jwk', opts.trustRoot, { name: 'Ed25519' }, false, ['verify']);
    const message = new TextEncoder().encode(canonicalize({ ...env, signature: undefined, payload: env.payload }));
    const valid = await crypto.subtle.verify('Ed25519', key, fromB64(env.signature), message);
    if (!valid) reasons.push('signature invalid');
  } catch (e) {
    reasons.push('verification failed: ' + (e as Error).message);
  }
  return { health: reasons.length ? 'invalid' : 'signed', ok: reasons.length === 0, reasons };
}

/** Sign an envelope (fake projection server, tests, seeds that the Platform owner signs). */
export async function signEnvelope<T>(payload: T, meta: { schema_version: string; revision: number; issued_at: string; expires_at: string; key_id: string }, privateKey: JsonWebKey): Promise<ProjectionEnvelope<T>> {
  const digest = 'sha256:' + await sha256Hex(canonicalize(payload));
  const base: ProjectionEnvelope<T> = { ...meta, algorithm: 'Ed25519', digest, payload, signature: null };
  const key = await crypto.subtle.importKey('jwk', privateKey, { name: 'Ed25519' }, false, ['sign']);
  const sig = await crypto.subtle.sign('Ed25519', key, new TextEncoder().encode(canonicalize({ ...base, signature: undefined })));
  return { ...base, signature: toB64(sig) };
}

/** Unsigned seed envelope used while the Platform projection service does not exist yet. */
export async function seedEnvelope<T>(payload: T, schema_version: string, revision: number, issued_at: string, expires_at: string): Promise<ProjectionEnvelope<T>> {
  return { schema_version, revision, issued_at, expires_at, key_id: 'seed-unsigned', algorithm: 'none', digest: 'sha256:' + await sha256Hex(canonicalize(payload)), payload, signature: null };
}

/* ---------- claims (24.3) ---------- */

const DAY = 86_400_000;
export const CLAIM_TTL_DAYS: Record<ClaimRecord['kind'], number> = { metric: 90, comparison: 90, performance: 90, capability: 180, compliance: 365, customer: 365 };

export function claimExpiry(c: ClaimRecord): Date | null {
  if (c.expires_at) return new Date(c.expires_at);
  if (!c.verified_at) return null;
  return new Date(new Date(c.verified_at).getTime() + CLAIM_TTL_DAYS[c.kind] * DAY);
}

/** Effective status at a point in time: a verified claim past its expiry is expired (G19). */
export function claimStatusAt(c: ClaimRecord, now: Date = new Date()): ClaimStatus {
  if (c.status === 'retired' || c.status === 'draft') return c.status;
  const exp = claimExpiry(c);
  if (exp && exp < now) return 'expired';
  return c.status;
}

export function claimsExpiringWithin(claims: ClaimRecord[], days: number, now: Date = new Date()): ClaimRecord[] {
  return claims.filter((c) => {
    const exp = claimExpiry(c);
    return exp && claimStatusAt(c, now) === 'verified' && exp.getTime() - now.getTime() < days * DAY;
  });
}

/** Evidence rules (19.5): attested and certified states need evidence naming issuer, scope and period (LND-TRU-01). */
export function validateTrustRecords(records: TrustRecord[]): string[] {
  const errors: string[] = [];
  for (const r of records) {
    if ((r.state === 'attested' || r.state === 'certified') && (!r.evidence_refs || r.evidence_refs.length === 0)) {
      errors.push(`trust record ${r.trust_id} is ${r.state} but has no evidence record`);
    }
  }
  return errors;
}

/** Status projection older than five minutes: the Family Bar dot goes neutral (24.6). */
export function statusIsStale(asOf: string | null, now: Date = new Date()): boolean {
  if (!asOf) return true;
  return now.getTime() - new Date(asOf).getTime() > 5 * 60_000;
}

/** Meta tag content for a page: projection revisions it was built from (LND-TRT-02). */
export function revisionsMeta(revisions: Record<string, number | string>): string {
  return Object.keys(revisions).sort().map((k) => `${k}=${revisions[k]}`).join(';');
}
