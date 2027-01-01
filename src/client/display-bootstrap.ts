/**
 * Inline display bootstrap (14.3, LND-CHR-04): at most 400 bytes, runs before first paint so there is no flash of the
 * wrong theme. Sets data-theme, data-contrast, data-motion and data-js. Storage access is wrapped in try and catch.
 * Because the page is static, the script is allowed by CSP through its SHA-256 hash (see `bootstrapCspHash`).
 */
export const DISPLAY_BOOTSTRAP =
  "var d=document.documentElement,s=d.dataset,m=matchMedia,o={},t;try{o=JSON.parse(localStorage.getItem('ol.display'))||o}catch(e){}t=o.theme||'auto';s.theme=t=='auto'?m('(prefers-color-scheme:dark)').matches?'dark':'brand':t;if(o.contrast=='more'||m('(prefers-contrast:more)').matches)s.contrast='more';if(o.motion=='reduce'||m('(prefers-reduced-motion:reduce)').matches)s.motion='reduce';s.js=''";

/** CSP source expression for the inline bootstrap: 'sha256-…' */
export async function bootstrapCspHash(script: string = DISPLAY_BOOTSTRAP): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(script));
  return `'sha256-${btoa(String.fromCharCode(...new Uint8Array(digest)))}'`;
}
