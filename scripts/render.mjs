#!/usr/bin/env node
// Render a video from a config file:  npm run make -- examples/nail-promo.json [--format 1x1] [--to-resolve]
// A config = {template, format, name, props, alpha?}. Props are validated by the composition schema.
import {execFileSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {homedir, tmpdir} from 'node:os';
import {basename, join, resolve} from 'node:path';

const TEMPLATES = {
	ProductPromo: ['9x16', '1x1', '16x9'],
	LogoReveal: ['9x16', '16x9'],
	Announcement: ['9x16', '1x1'],
	KineticText: ['9x16', '1x1'],
	AppShowcase: ['9x16', '16x9'],
	LowerThird: ['16x9', '9x16'],
	AppFlowPromo: ['9x16'],
	BrandSizzle: ['9x16'],
};

const args = process.argv.slice(2);
const file = args.find((a) => a.endsWith('.json'));
if (!file) {
	console.error('Usage: npm run make -- <config.json> [--format 9x16|1x1|16x9] [--to-resolve]');
	process.exit(2);
}
const cfg = JSON.parse(readFileSync(file, 'utf8'));
const fi = args.indexOf('--format');
const format = fi >= 0 ? args[fi + 1] : cfg.format;
if (!TEMPLATES[cfg.template]) {
	console.error(`Unknown template "${cfg.template}". Available: ${Object.keys(TEMPLATES).join(', ')}`);
	process.exit(2);
}
if (!TEMPLATES[cfg.template].includes(format)) {
	console.error(`${cfg.template} supports formats: ${TEMPLATES[cfg.template].join(', ')} (got "${format}")`);
	process.exit(2);
}
const name = (cfg.name || basename(file, '.json')).replace(/[^A-Za-z0-9_-]+/g, '-');
const id = `${cfg.template}-${format}`;
const alpha = Boolean(cfg.alpha);
const out = join('out', `${name}-${format}${alpha ? '.mov' : '.mp4'}`);
const propsFile = join(tmpdir(), `motion-studio-props-${process.pid}.json`);
writeFileSync(propsFile, JSON.stringify(cfg.props ?? {}));

const flags = ['remotion', 'render', id, out, `--props=${propsFile}`];
if (alpha) flags.push('--codec=prores', '--prores-profile=4444', '--pixel-format=yuva444p10le', '--image-format=png');
else flags.push('--codec=h264', '--audio-codec=aac');

console.log(`Rendering ${id} → ${out}`);
execFileSync('npx', flags, {stdio: 'inherit'});

if (args.includes('--to-resolve')) {
	// Hand the render to resolve-assist: library/motion is imported by "import_assets".
	const dest = join(process.env.RESOLVE_ASSIST_OUTPUT || join(homedir(), 'Documents/resolve-assist'), 'library', 'motion');
	mkdirSync(dest, {recursive: true});
	const target = join(dest, basename(out));
	copyFileSync(out, target);
	console.log(`Copied to ${target}`);
	console.log('In Claude: "import <name> from the library into Resolve" (run "resolve-assist library" to index it).');
}
console.log(existsSync(out) ? `Done: ${resolve(out)}` : 'Render finished but the output file is missing');
