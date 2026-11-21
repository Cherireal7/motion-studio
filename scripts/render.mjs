#!/usr/bin/env node
// Render a video from a config file:  npm run make -- examples/nail-promo.json [--format 1x1] [--to-resolve]
// A config = {template, format, name, props, alpha? (transparent ProRes 4444 .mov; Graphic always renders a transparent PNG), crf? (H.264 quality, default 20; lower = bigger/better),
//   loudness? (target LUFS for the final mix, default -14 = TikTok/Reels/Shorts; null = leave as rendered)}. Props are validated by the composition schema.
import {execFileSync, spawnSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync} from 'node:fs';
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
	VoxStory: ['9x16'],
	MinimalStory: ['9x16'],
	DocStory: ['9x16', '16x9'],
	DeskStory: ['9x16', '16x9'],
	IntroReel: ['9x16', '16x9'],
	MapJourney: ['9x16'],
	Timeline: ['9x16', '16x9'],
	PathStory: ['9x16'],
	GraphRide: ['9x16'],
	ImageTour: ['9x16'],
	TextOverlay: ['9x16'],
	MotionElement: ['9x16'],
	Graphic: ['9x16'],
};
// Templates that are a single transparent PNG (rendered with `remotion still`).
const STILLS = new Set(['Graphic']);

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
const still = STILLS.has(cfg.template);
const alpha = Boolean(cfg.alpha) && !still;
const out = join('out', `${name}-${format}${still ? '.png' : alpha ? '.mov' : '.mp4'}`);
const propsFile = join(tmpdir(), `motion-studio-props-${process.pid}.json`);
writeFileSync(propsFile, JSON.stringify(cfg.props ?? {}));

const flags = ['remotion', still ? 'still' : 'render', id, out, `--props=${propsFile}`];
if (still) flags.push('--image-format=png');
else if (alpha) flags.push('--codec=prores', '--prores-profile=4444', '--pixel-format=yuva444p10le', '--image-format=png');
else flags.push('--codec=h264', '--audio-codec=aac', `--crf=${cfg.crf ?? 20}`);

console.log(`Rendering ${id} → ${out}`);
execFileSync('npx', flags, {stdio: 'inherit'});

/**
 * Bring the whole mix to the platform loudness (two-pass EBU R128, linear gain, so the
 * music/SFX/voice balance set in the template is kept). Video is copied untouched.
 */
const normalizeLoudness = (file, target) => {
	const ff = (a) => execFileSync('ffmpeg', ['-hide_banner', '-nostats', ...a], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
	const hasAudio = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', file], {encoding: 'utf8'}).trim();
	if (!hasAudio) return;
	const spec = `I=${target}:TP=-1.5:LRA=11`;
	// Pass 1: measure (ffmpeg prints the JSON on stderr).
	const log = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', `loudnorm=${spec}:print_format=json`, '-f', 'null', '-'], {encoding: 'utf8'}).stderr ?? '';
	const m = JSON.parse(log.slice(log.lastIndexOf('{'), log.lastIndexOf('}') + 1));
	const tmp = file.replace(/(\.\w+)$/, '.loudnorm$1');
	// Pass 2: one linear gain with the measured values keeps the mix balance. If that gain would push the
	// true peak above -1 dBTP (music-only pieces with sharp transients), a limiter catches the peaks instead
	// of letting them through, so uploads do not distort.
	const gain = target - Number(m.input_i);
	const hot = Number(m.input_tp) + gain > -1.2;
	const norm = `loudnorm=${spec}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
	ff(['-y', '-i', file, '-c:v', 'copy', '-af', hot ? `volume=${gain.toFixed(2)}dB,alimiter=limit=0.84:level=false:attack=3:release=60` : norm,
		'-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', tmp]);
	renameSync(tmp, file);
	console.log(`Loudness: ${m.input_i} LUFS → ${target} LUFS`);
};

const loudness = cfg.loudness === undefined ? -14 : cfg.loudness;
if (!alpha && !still && loudness !== null) {
	try {
		normalizeLoudness(out, loudness);
	} catch (e) {
		console.warn(`Loudness step skipped (${e.message.split('\n')[0]}). Is ffmpeg installed?`);
	}
}

if (args.includes('--to-resolve')) {
	// Hand the render to the shared asset library (library/motion, stills to library/graphics):
	// resolve-assist "import_assets" brings it into Resolve; in CapCut import the file from that folder.
	const dest = join(process.env.RESOLVE_ASSIST_OUTPUT || join(homedir(), 'Documents/resolve-assist'), 'library', still ? 'graphics' : 'motion');
	mkdirSync(dest, {recursive: true});
	const target = join(dest, basename(out));
	copyFileSync(out, target);
	console.log(`Copied to ${target}`);
	console.log('In Claude: "import <name> from the library into Resolve" (run "resolve-assist library" to index it).');
}
console.log(existsSync(out) ? `Done: ${resolve(out)}` : 'Render finished but the output file is missing');
