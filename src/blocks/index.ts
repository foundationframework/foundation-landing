/**
 * Block registry. Blocks take typed, serializable props, never fetch data and accept no arbitrary HTML.
 * `selfSection` blocks render their own <section>; all others are wrapped in the B01 Section by the page renderer.
 */
import type { BlockEntry, BlockProps, RenderContext } from '../types.js';
import { raw, type SafeHtml } from '../render/html.js';
import { media, prose, sectionHead, sectionShell } from './structure.js';
import { dualDoor, heroCompact, heroOutcome, heroProduct, pathCards } from './heroes.js';
import { chain, definitions, demo, featureList, featureSplit, linkCards, statement, steps, table } from './story.js';
import { caseHighlight, comparison, logoRow, proofStrip, receipt, trustGrid } from './proof.js';
import { integrationGrid, modelCard, modelTable, planLadder, planTable, usageCalculator } from './commerce.js';
import { ctaBand, faq, formBlock, statusPulse } from './action.js';
import { callout, changelogEntry, codeSample, legalDocument } from './docs.js';
import { productFrame } from '../product-frame/index.js';

export type BlockFn = (ctx: RenderContext, props: BlockProps, entry: BlockEntry) => SafeHtml;
export interface BlockDef { id: string; family: string; render: BlockFn; selfSection?: boolean; js: 'S' | 'M' | 'L'; pattern: 'none' | 'ledger' | 'void' }

const def = (id: string, family: string, render: BlockFn, js: 'S' | 'M' | 'L' = 'S', pattern: BlockDef['pattern'] = 'none', selfSection = false): BlockDef => ({ id, family, render, js, pattern, selfSection });

export const BLOCKS: Record<string, BlockDef> = {
  prose: def('B02 Prose', 'structure', prose),
  media: def('B03 Media', 'structure', media, 'M'),
  heroOutcome: def('B04 Hero.Outcome', 'heroes', heroOutcome, 'S', 'void', true),
  heroProduct: def('B05 Hero.Product', 'heroes', heroProduct, 'S', 'void', true),
  heroCompact: def('B06 Hero.Compact', 'heroes', heroCompact, 'S', 'void', true),
  dualDoor: def('B07 DualDoor', 'heroes', (c, p) => dualDoor(c, p.doors), 'M'),
  pathCards: def('B08 PathCards', 'heroes', pathCards),
  chain: def('B09 Chain', 'story', chain, 'M'),
  productFrame: def('B10 ProductFrame', 'story', (c, p) => productFrame(c, p), 'M'),
  featureSplit: def('B11 FeatureSplit', 'story', featureSplit),
  featureList: def('B12 FeatureList', 'story', featureList),
  steps: def('B13 Steps', 'story', steps),
  demo: def('B14 Demo', 'story', demo, 'L'),
  statement: def('Statement', 'story', statement),
  linkCards: def('LinkCards', 'story', linkCards),
  table: def('Table', 'story', table),
  definitions: def('Definitions', 'story', definitions),
  proofStrip: def('B15 ProofStrip', 'proof', proofStrip),
  receipt: def('B16 Receipt', 'proof', receipt),
  logoRow: def('B17 LogoRow', 'proof', logoRow),
  caseHighlight: def('B18 CaseHighlight', 'proof', caseHighlight),
  comparison: def('B19 Comparison', 'proof', comparison),
  trustGrid: def('B20 TrustGrid', 'proof', trustGrid),
  planLadder: def('B21 PlanLadder', 'commerce', planLadder, 'M'),
  planTable: def('Plan comparison table', 'commerce', planTable),
  usageCalculator: def('B22 UsageCalculator', 'commerce', usageCalculator, 'L'),
  modelTable: def('B23 ModelTable', 'commerce', modelTable),
  modelCard: def('B24 ModelCard', 'commerce', modelCard),
  integrationGrid: def('B25 IntegrationGrid', 'commerce', integrationGrid, 'M'),
  faq: def('B26 FAQ', 'action', faq),
  ctaBand: def('B27 CTABand', 'action', ctaBand, 'S', 'void', true),
  formBlock: def('B28 FormBlock', 'action', formBlock, 'L'),
  statusPulse: def('B29 StatusPulse', 'action', statusPulse, 'M'),
  codeSample: def('B30 CodeSample', 'docs', codeSample, 'M'),
  callout: def('B31 Callout', 'docs', callout),
  changelogEntry: def('B32 ChangelogEntry', 'docs', changelogEntry),
  legalDocument: def('B33 LegalDocument', 'docs', legalDocument)
};

/** Stack: several blocks in one section, in order, with the standard gap between blocks (space.7). */
function stack(ctx: RenderContext, props: BlockProps, entry: BlockEntry): SafeHtml {
  const kids = (props.children ?? []) as Array<{ type: string; props?: BlockProps }>;
  const parts = kids.map((k) => {
    const d = BLOCKS[k.type];
    if (!d) throw new Error(`stack: unknown block ${k.type}`);
    if (d.selfSection) throw new Error(`stack: ${k.type} renders its own section`);
    return `<div class="stk">${d.render(ctx, k.props ?? {}, entry).value}</div>`;
  });
  return raw(parts.join(''));
}
BLOCKS.stack = def('Stack', 'structure', stack);

export { sectionHead, sectionShell };
export { actionLabel, button, actions, arrowLink, heading, chipFor, marker, claimAttr, needClaims, uid } from './shared.js';
export type { ActionKind, ActionProp } from './shared.js';
export { prose, media, heroOutcome, heroProduct, heroCompact, dualDoor, pathCards, chain, featureSplit, featureList, steps, demo, statement, linkCards, table, definitions, proofStrip, receipt, logoRow, caseHighlight, comparison, trustGrid, planLadder, planTable, usageCalculator, modelTable, modelCard, integrationGrid, faq, ctaBand, formBlock, statusPulse, codeSample, callout, changelogEntry, legalDocument, productFrame };
