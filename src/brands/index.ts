export { validateBrandProfile } from './schema.js';
export type { RampParams, BrandProfile } from './schema.js';
export { ottili } from './ottili.js';
export { alran } from './alran.js';
import { ottili } from './ottili.js';
import { alran } from './alran.js';
import type { BrandProfile } from './schema.js';
export const brandProfiles: Record<string, BrandProfile> = { ottili, alran };
export function getBrand(id: string): BrandProfile {
  const b = brandProfiles[id];
  if (!b) throw new Error(`Unknown brand profile: ${id}`);
  return b;
}
