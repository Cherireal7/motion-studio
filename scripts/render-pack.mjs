#!/usr/bin/env node
// Render the generic graphics pack (presets/library-pack.json) into the shared asset library:
//   transparent PNG stills  → <library>/graphics/      (Graphic-9x16)
//   transparent ProRes 4444 → <library>/motion/        (MotionElement-9x16)
//   type specimen           → <library>/fonts/specimen.png + out/specimen.png
// Usage: npm run pack [-- --only graphics|motion|specimen] [--force] [--match <text>]
// The library is ~/Documents/resolve-assist/library (override the root with RESOLVE_ASSIST_OUTPUT).
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import {copyFileSync, existsSync, mkdirSync, readFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {join, resolve} from 'node:path';

const args = process.argv.slice(2);
const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const only = opt('--only');
const match = opt('--match');
const force = args.includes('--force');
const lib = join(process.env.RESOLVE_ASSIST_OUTPUT || join(homedir(), 'Documents/resolve-assist'), 'library');
const pack = JSON.parse(readFileSync('presets/library-pack.json', 'utf8'));
const safe = (n) => n.replace(/[^a-z0-9-]+/g, '-');

console.log('Bundling…');
const serveUrl = await bundle({entryPoint: resolve('src/index.ts')});
let made = 0, kept = 0;
const wanted = (kind, name) => (!only || only === kind) && (!match || name.includes(match));

for (const g of pack.graphics) {
	if (!wanted('graphics', g.name)) continue;
	const output = join(lib, 'graphics', `${safe(g.name)}.png`);
	if (existsSync(output) && !force) { kept++; continue; }
	mkdirSync(join(lib, 'graphics'), {recursive: true});
	const composition = await selectComposition({serveUrl, id: 'Graphic-9x16', inputProps: g.props});
	await renderStill({composition, serveUrl, output, inputProps: g.props, imageFormat: 'png'});
	console.log(`  + graphics/${safe(g.name)}.png`);
	made++;
}
for (const m of pack.motion) {
	if (!wanted('motion', m.name)) continue;
	const output = join(lib, 'motion', `${safe(m.name)}-9x16.mov`);
	if (existsSync(output) && !force) { kept++; continue; }
	mkdirSync(join(lib, 'motion'), {recursive: true});
	const composition = await selectComposition({serveUrl, id: 'MotionElement-9x16', inputProps: m.props});
	await renderMedia({composition, serveUrl, outputLocation: output, inputProps: m.props, codec: 'prores', proResProfile: '4444',
		pixelFormat: 'yuva444p10le', imageFormat: 'png', muted: true, logLevel: 'error'});
	console.log(`  + motion/${safe(m.name)}-9x16.mov`);
	made++;
}
if (wanted('specimen', 'specimen')) {
	const composition = await selectComposition({serveUrl, id: 'Specimen'});
	mkdirSync('out', {recursive: true});
	await renderStill({composition, serveUrl, output: resolve('out/specimen.png'), imageFormat: 'png'});
	mkdirSync(join(lib, 'fonts'), {recursive: true});
	copyFileSync('out/specimen.png', join(lib, 'fonts', 'specimen.png'));
	console.log('  + fonts/specimen.png');
	made++;
}
console.log(`Done: ${made} rendered, ${kept} kept (use --force to re-render). Library: ${lib}`);
console.log('Index them for search/import: resolve-assist library  (or ask Claude: "rebuild the library index").');
