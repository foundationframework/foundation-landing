import { TEMPLATES, GENERIC_BLOCKS } from './catalog.js';
import { BLOCKS } from '../blocks/index.js';
import type { PageSpec, Tone } from '../types.js';

/** Page spec validation against the template contract (LND-TPL-01) and the page-level rules of chapters 8, 11 and 22. */
export function validatePageSpec(spec: PageSpec, opts: { brand?: string } = {}): string[] {
  const errors: string[] = [];
  const t = TEMPLATES[spec.template];
  const id = spec.page_id;
  if (!t) return [`${id}: unknown template ${spec.template}`];
  const topTypes = spec.blocks.map((b) => b.type);
  const types = spec.blocks.flatMap((b) => (b.type === 'stack' ? (b.props?.children ?? []).map((c: { type: string }) => c.type) : [b.type]));
  for (const t of types.concat(topTypes)) if (!BLOCKS[t]) errors.push(`${id}: unknown block type ${t}`);
  // required blocks appear in order (as a subsequence)
  let pos = -1;
  for (const req of t.required) {
    const at = types.indexOf(req, pos + 1);
    if (at < 0) {
      // a required block may be absent when it is data-optional
      if (['proofStrip', 'statusPulse', 'receipt'].includes(req)) continue;
      errors.push(`${id}: template ${t.id} (${t.name}) requires block ${req} in order`);
    } else pos = at;
  }
  const allowed = new Set([...t.required, ...(t.optional ?? []), ...GENERIC_BLOCKS, 'stack']);
  for (const ty of types) if (!allowed.has(ty)) errors.push(`${id}: block ${ty} is not part of template ${t.id}`);
  // exactly one hero first
  const heroIdx = types.findIndex((x) => x.startsWith('hero'));
  if (t.required[0]?.startsWith('hero') && heroIdx !== 0) errors.push(`${id}: the hero comes first`);
  if (types.filter((x) => x.startsWith('hero')).length > 1) errors.push(`${id}: more than one hero`);
  if (!spec.title || !spec.description) errors.push(`${id}: title and description are required`);
  for (const l of ['de', 'en'] as const) {
    if (spec.localeOnly && spec.localeOnly !== l) continue;
    if (!spec.path[l]) errors.push(`${id}: missing ${l} path`);
    else if (!/^\/(de|en)(\/[a-z0-9-]+)*$/.test(spec.path[l]) || spec.path[l].endsWith('/')) errors.push(`${id}: path ${spec.path[l]} must be locale-prefixed, lowercase, without trailing slash (13.1)`);
    else if (!spec.path[l].startsWith('/' + l)) errors.push(`${id}: path ${spec.path[l]} does not start with /${l}`);
  }
  // rhythm: two adjacent sections never share a tone unless one of them is sunken (8.4)
  const tones: Tone[] = spec.blocks.map((b) => b.tone ?? 'canvas');
  const tt = topTypes;
  for (let i = 1; i < tones.length; i++) {
    if (tones[i] === tones[i - 1] && tones[i] !== 'sunken' && !['receipt'].includes(tt[i]) && !['receipt'].includes(tt[i - 1])) {
      errors.push(`${id}: sections ${i} (${tt[i - 1]}) and ${i + 1} (${tt[i]}) share the tone ${tones[i]} (8.4)`);
    }
  }
  if ((t.reading || spec.reading) && tones.includes('inverse')) errors.push(`${id}: reading templates stay light in the brand view (8.4)`);
  if (spec.blocks.filter((b) => b.props?.frame || b.type === 'productFrame').length > 3) errors.push(`${id}: more than three product frames (LND-PFR-03)`);
  return errors;
}
