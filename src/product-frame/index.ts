/**
 * Living Product Frame (chapter 22, B10). The landing package defines the ProductFrame block and the
 * scene contract; site applications may register renderers through a build-time port. The package never
 * imports a product UI package (LND-PFR-01). The synthetic launch scenes are the default renderer.
 */
import { esc, html, raw, type SafeHtml } from '../render/html.js';
import { icon } from '../render/icons.js';
import { checkSyntheticData, renderScene, sceneAccent, sceneTranscript, SCENE_IDS } from './scenes.js';
import type { AccentId, BlockProps, Locale, RenderContext } from '../types.js';

export { sceneAccent, renderScene, sceneTranscript, checkSyntheticData, sceneHtml } from './scenes.js';
export type { SceneOutput, SceneOptions, SceneId } from './scenes.js';

export interface Annotation { n: number; label: string; detail?: string }

export interface ProductScene {
  scene_id: string;
  product_id: 'hq' | 'ld3' | 'alran-ai' | 'alran-work' | 'alran-code' | 'console';
  surface: string;
  ui_version_range: string;
  design_size: { width: number; height: number };
  density: 'comfortable' | 'compact';
  states: string[];
  alt_key: string;
  transcript_key: string;
}

export interface SceneRendererPort {
  renderScene(sceneId: string, ctx: { locale: Locale; brand: string }): { html: string; label: string; accent: AccentId } | undefined;
}

let registered: SceneRendererPort | undefined;
/** Sites register scene packs from product repositories here (22.2). */
export function registerSceneRenderer(port: SceneRendererPort | undefined): void { registered = port; }

export function frameFigure(ctx: RenderContext, sceneId: string, o: { markers?: boolean; crop?: boolean } = {}): { figure: SafeHtml; transcript: string; accent: AccentId } {
  const external = registered?.renderScene(sceneId, { locale: ctx.locale, brand: ctx.brand.id });
  const scene = external ?? renderScene(sceneId, ctx.locale, { markers: o.markers });
  const accent = (external?.accent ?? sceneAccent(sceneId)) as AccentId;
  const synthetic = checkSyntheticData(scene.html.replace(/<[^>]+>/g, ' '));
  if (synthetic.length) throw new Error(`Scene ${sceneId} is not synthetic: ${synthetic.join('; ')}`);
  const transcript = sceneTranscript(scene.html);
  // role="img" makes the interior presentational; the label, the transcript and the annotation list carry the meaning (22.6)
  const figure = raw(`<figure class="pf" role="img" aria-label="${esc(scene.label)}" data-scene="${esc(sceneId)}" data-sample="true" data-ac="${accent}">${scene.html}</figure>`);
  return { figure, transcript, accent };
}

/** Decorative status cards that float over the product frame. Synthetic, hidden from assistive tech (the frame carries the text alternative). */
export function frameFloaters(ctx: RenderContext, items?: BlockProps[]): SafeHtml {
  if (!items?.length) return raw('');
  const list = items.slice(0, 3);
  return html`<div class="fx-floats" aria-hidden="true" data-sample>${list.map((it, i) => html`<span class="fx-float f${i + 1}" data-i="${it.tone ?? 'ok'}"><span class="fxi">${icon(it.icon ?? 'check')}</span><span class="fxt"><b>${ctx.tx(it.title)}</b><i>${ctx.tx(it.text)}</i></span></span>`)}</div>`;
}

/** B10: frame + annotation list in DOM order + transcript disclosure. No visible caption (D-026). */
export function productFrame(ctx: RenderContext, p: BlockProps): SafeHtml {
  ctx.collect.frames++;
  if (ctx.collect.frames > 3) throw new Error(`${ctx.page.page_id}: at most three product frames per page (LND-PFR-03)`);
  const { figure, transcript, accent } = frameFigure(ctx, p.scene, { markers: !!p.markers, crop: !!p.crop });
  const ann = (p.annotations ?? []) as Array<{ n?: number; label: any; detail?: any }>;
  const legend = ann.length
    ? html`<ol class="pf-legend" data-ac="${accent}" aria-label="${ctx.t('frame.annotations')}">${ann.map((a, i) => html`<li><span class="mkn" aria-hidden="true">${a.n ?? i + 1}</span><span>${ctx.rich(a.label)}</span></li>`)}</ol>`
    : raw('');
  const zone = p.zone !== false && ctx.brand.bold?.frame_zone;
  const loading = p.lazy ? ' loading="lazy"' : '';
  void loading;
  return html`<div class="${p.zone !== false && zone ? 'fz-wrap' : 'fz-wrap plain'}" data-frame-wrap>
    ${zone ? raw('<div class="fz-band" data-pattern="frame-zone" aria-hidden="true"></div>') : ''}
    <div class="pf-host${p.crop ? ' crop' : ''}">${figure}</div>
    ${frameFloaters(ctx, p.floaters)}
  </div>
  ${legend}
  <details class="pf-transcript"><summary>${ctx.t('frame.transcript')}</summary><pre class="pf-tx">${transcript}</pre></details>`;
}

export { SCENE_IDS };
