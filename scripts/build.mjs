#!/usr/bin/env node
/**
 * Package build: TypeScript -> ESM + .d.ts + source maps, CSS (cascade layers, aliases expanded, deterministic),
 * client islands (minified), tokens.json. Runtime exports never point at .ts (LND-PKG-02).
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build as esbuild } from 'esbuild';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
rmSync(dist, { recursive: true, force: true });

// 1. TypeScript
const tsc = resolve(root, '../../node_modules/.bin/tsc');
execFileSync(tsc, ['-p', join(root, 'tsconfig.json')], { stdio: 'inherit', cwd: root });

// 2. CSS
const css = await import(pathToFileURL(join(dist, 'tokens/css.js')).href);
mkdirSync(join(dist, 'brands'), { recursive: true });
const styleDir = join(root, 'src/styles');
const files = readdirSync(styleDir).filter((f) => f.endsWith('.css')).sort();
const authored = files.map((f) => `/* == ${f} == */\n${readFileSync(join(styleDir, f), 'utf8')}`).join('\n');
const minify = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '\n').replace(/\n{2,}/g, '\n').trim();
const stylesCss = css.expandAliases(authored);
writeFileSync(join(dist, 'styles.css'), '/* @ottili/foundation-landing · styles · generated */\n' + minify(stylesCss) + '\n');
writeFileSync(join(dist, 'fonts.css'), css.buildFontCss('/assets/fonts'));
for (const b of ['ottili', 'alran']) {
  writeFileSync(join(dist, `brands/${b}.css`), `@layer tokens{\n${css.buildBrandCss(b)}}\n`);
}
mkdirSync(join(dist, 'tokens'), { recursive: true });
writeFileSync(join(dist, 'tokens/tokens.json'), JSON.stringify(css.buildTokenJson(), null, 2) + '\n');

// 3. client islands
mkdirSync(join(dist, 'client'), { recursive: true });
for (const f of readdirSync(join(root, 'src/client')).filter((x) => x.endsWith('.js'))) {
  await esbuild({
    entryPoints: [join(root, 'src/client', f)], outfile: join(dist, 'client', f),
    minify: true, format: f === 'search.js' ? 'esm' : 'iife', target: ['chrome111', 'firefox115', 'safari16.4'], legalComments: 'none', logLevel: 'warning'
  });
}

// 4. report (G07: budgets per subpath)
const gz = (p) => gzipSync(readFileSync(p)).length;
const report = {};
for (const p of ['styles.css', 'fonts.css', 'brands/ottili.css', 'brands/alran.css', 'client/chrome.js', 'client/search.js', 'client/forms.js', 'client/frames.js', 'client/reveal.js']) {
  report[p] = { bytes: statSync(join(dist, p)).size, gzip: gz(join(dist, p)) };
}
writeFileSync(join(dist, 'build-report.json'), JSON.stringify(report, null, 2) + '\n');
console.log('\nbuild report (gzip bytes):');
for (const [k, v] of Object.entries(report)) console.log('  ' + k.padEnd(22) + String(v.gzip).padStart(7));
