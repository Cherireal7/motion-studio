import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {test} from 'node:test';
import {announcementSchema} from '../src/schemas/Announcement';
import {appFlowPromoSchema} from '../src/schemas/AppFlowPromo';
import {brandSizzleSchema} from '../src/schemas/BrandSizzle';
import {voxStorySchema} from '../src/schemas/VoxStory';
import {appShowcaseSchema} from '../src/schemas/AppShowcase';
import {kineticTextSchema} from '../src/schemas/KineticText';
import {logoRevealSchema} from '../src/schemas/LogoReveal';
import {lowerThirdSchema} from '../src/schemas/LowerThird';
import {productPromoSchema} from '../src/schemas/ProductPromo';
import {graphicSchema} from '../src/schemas/Graphic';
import {motionElementSchema} from '../src/schemas/MotionElement';
import {ILLUSTRATION_IDS, MINIMAL_SCENE_TYPES, minimalStorySchema} from '../src/schemas/MinimalStory';
import {mapJourneySchema} from '../src/schemas/MapJourney';
import {SFX_PALETTE, pickSfx, sfxPicker} from '../src/theme/sfx';
import {LOOK_IDS, gradeTables, isGraded} from '../src/utils/grade';
import {existsSync} from 'node:fs';
import {timelineSchema} from '../src/schemas/Timeline';
import {DOC_SCENE_TYPES, docStorySchema} from '../src/schemas/DocStory';
import {DESK_TILE_TYPES, DESK_VIGNETTES, deskStorySchema} from '../src/schemas/DeskStory';
import {DESK, cameraAt, captionBackdrop, deskCues, deskDressing, deskGap, glide, isVisible, layoutDesk, poseAt, rideProgress, toDesk, wallLandAt} from '../src/utils/desk';
import {INTRO_SCENE_TYPES, introReelSchema} from '../src/schemas/IntroReel';
import {CAPTION_ENTRANCES, CAPTION_LOOKS, planCaptions} from '../src/utils/captionPlan';
import {EDIT_CREDIT} from '../src/theme/credit';
import {graphRideSchema, imageTourSchema, pathStorySchema} from '../src/schemas/Journeys';
import {routePoints} from '../src/utils/route';
import {layoutLine, pickEmphasis} from '../src/utils/cinematic';
import {TEXT_OVERLAY_KINDS, textOverlaySchema} from '../src/schemas/TextOverlay';
import {TEXT_MOTIONS, TEXT_STYLE_IDS, resolveTextStyle} from '../src/theme/textStyles';
import {FONT_FILES, TYPEFACES, TYPEFACE_IDS, fontStack, nearestWeight} from '../src/theme/typefaces';
import {fitFontSize} from '../src/utils/layout';

const SCHEMAS = {
	ProductPromo: productPromoSchema,
	Announcement: announcementSchema,
	KineticText: kineticTextSchema,
	LogoReveal: logoRevealSchema,
	AppShowcase: appShowcaseSchema,
	LowerThird: lowerThirdSchema,
	AppFlowPromo: appFlowPromoSchema,
	BrandSizzle: brandSizzleSchema,
	VoxStory: voxStorySchema,
	MinimalStory: minimalStorySchema,
	MapJourney: mapJourneySchema,
	Timeline: timelineSchema,
	DocStory: docStorySchema,
	DeskStory: deskStorySchema,
	IntroReel: introReelSchema,
	PathStory: pathStorySchema,
	GraphRide: graphRideSchema,
	ImageTour: imageTourSchema,
	TextOverlay: textOverlaySchema,
	MotionElement: motionElementSchema,
	Graphic: graphicSchema,
} as const;

const root = readFileSync('src/Root.tsx', 'utf8');
const script = readFileSync('scripts/render.mjs', 'utf8');
const examples = readdirSync('examples').filter((f) => f.endsWith('.json'));

test('every example config is valid for its template schema', () => {
	assert.ok(examples.length >= 5);
	for (const f of examples) {
		const cfg = JSON.parse(readFileSync(join('examples', f), 'utf8'));
		const schema = SCHEMAS[cfg.template as keyof typeof SCHEMAS];
		assert.ok(schema, `${f}: unknown template ${cfg.template}`);
		const r = schema.safeParse(cfg.props);
		assert.ok(r.success, `${f}: ${r.success ? '' : JSON.stringify(r.error.issues)}`);
		assert.ok(root.includes(`id="${cfg.template}-${cfg.format}"`), `${f}: composition ${cfg.template}-${cfg.format} not registered`);
	}
});

test('render script knows every registered template format', () => {
	for (const m of root.matchAll(/id="([A-Za-z]+)-(\w+)"/g)) {
		assert.ok(script.includes(`${m[1]}: [`), `render.mjs is missing template ${m[1]}`);
		assert.ok(script.includes(`'${m[2]}'`), `render.mjs is missing format ${m[2]}`);
	}
});

test('schemas reject bad input with clear errors', () => {
	const bad = productPromoSchema.safeParse({hook: ''});
	assert.equal(bad.success, false);
	const tooLong = kineticTextSchema.shape.lines.safeParse(['x'.repeat(61), 'ok']);
	assert.equal(tooLong.success, false);
});

test('fitFontSize shrinks long headlines and accounts for wider Ethiopic glyphs', () => {
	const short = fitFontSize('Book now', 900, 2, 120);
	const long = fitFontSize('An extremely long headline that would never fit on two lines at this size', 900, 2, 120);
	assert.equal(short, 120);
	assert.ok(long < 60, `long headline should shrink, got ${long}`);
	const latin = fitFontSize('a'.repeat(40), 900, 1, 200);
	const ethiopic = fitFontSize('ሀ'.repeat(40), 900, 1, 200);
	assert.ok(ethiopic < latin);
	assert.ok(fitFontSize('', 900, 1, 50) <= 50);
});

test('every typeface has its font files, a license and an Ethiopic fallback', () => {
	const fonts = readdirSync('public/fonts');
	for (const f of FONT_FILES) assert.ok(fonts.includes(f.file), `public/fonts/${f.file} is missing`);
	for (const fam of new Set(FONT_FILES.map((f) => f.file.split('-')[0]))) {
		const lic = readFileSync(join('public/fonts', `LICENSE-${fam}.txt`), 'utf8');
		assert.match(lic, /SIL Open Font License/i, `${fam} must be OFL`);
	}
	for (const id of TYPEFACE_IDS) {
		const t = TYPEFACES[id];
		assert.match(t.stack, /Ethiopic|Abyssinica/, `${id} needs an Ethiopic font in its stack`);
		for (const w of t.weights) {
			const family = t.stack.split(',')[0].replace(/'/g, '').trim();
			assert.ok(FONT_FILES.some((f) => f.family === family && f.weight === String(w)), `${id} ${w} has no font file`);
		}
	}
	assert.equal(fontStack('nope'), TYPEFACES.inter.stack);
	assert.equal(nearestWeight('bebas', 800), 400);
	assert.equal(nearestWeight('oswald', 800), 700);
});

test('every text style resolves to CSS and unknown ids fall back', () => {
	assert.ok(TEXT_STYLE_IDS.length >= 12 && TEXT_MOTIONS.length >= 12);
	for (const id of TEXT_STYLE_IDS) {
		const r = resolveTextStyle(id, {color: '#ffffff', accent: '#ff0000', fontSize: 100});
		assert.ok(TYPEFACE_IDS.includes(r.typeface), `${id}: typeface`);
		assert.equal(r.container.fontSize, 100);
		assert.ok(String(r.container.fontFamily).length > 0);
	}
	assert.equal(resolveTextStyle('nope', {color: '#fff', accent: '#000', fontSize: 10}).typeface, 'inter');
	assert.equal(resolveTextStyle('impact', {color: '#fff', accent: '#000', fontSize: 10, typeface: 'kalam'}).typeface, 'kalam');
	assert.ok(resolveTextStyle('outline', {color: '#fff', accent: '#000', fontSize: 100}).outline);
});

test('TextOverlay accepts every kind, style and motion; rejects unknown ones', () => {
	const base = JSON.parse(readFileSync('examples/text-overlay-title.json', 'utf8')).props;
	for (const kind of TEXT_OVERLAY_KINDS) assert.ok(textOverlaySchema.safeParse({...base, kind}).success, kind);
	for (const style of TEXT_STYLE_IDS) assert.ok(textOverlaySchema.safeParse({...base, style}).success, style);
	for (const motion of TEXT_MOTIONS) assert.ok(textOverlaySchema.safeParse({...base, motion}).success, motion);
	for (const typeface of TYPEFACE_IDS) assert.ok(textOverlaySchema.safeParse({...base, typeface}).success, typeface);
	assert.equal(textOverlaySchema.safeParse({...base, style: 'comic-sans'}).success, false);
	assert.equal(textOverlaySchema.safeParse({...base, kind: 'nope'}).success, false);
});

test('library pack entries are valid and have unique kebab-case names', () => {
	const pack = JSON.parse(readFileSync('presets/library-pack.json', 'utf8'));
	const names = new Set<string>();
	for (const [list, schema] of [[pack.graphics, graphicSchema], [pack.motion, motionElementSchema]] as const) {
		for (const item of list) {
			assert.match(item.name, /^[a-z0-9]+(-[a-z0-9]+)*$/, item.name);
			assert.ok(!names.has(item.name), `duplicate ${item.name}`);
			names.add(item.name);
			const r = schema.safeParse(item.props);
			assert.ok(r.success, `${item.name}: ${r.success ? '' : JSON.stringify(r.error.issues)}`);
		}
	}
	assert.ok(pack.graphics.length >= 40 && pack.motion.length >= 12);
});

test('cinematic text puts the key word in the centre and the rest above and below', () => {
	assert.deepEqual(pickEmphasis(['Start', 'again', 'from', 'zero'], [3]), [3]);
	assert.deepEqual(pickEmphasis(['there', 'are', 'four', 'patterns']), [3]); // longest word that is not a filler
	assert.deepEqual(pickEmphasis(['go', 'slowly', 'now'], [9, -1]), [1]); // invalid indexes are ignored, then auto-pick
	const l = layoutLine('It becomes daily practice now', [2, 3]);
	assert.deepEqual(l.above, ['It', 'becomes']);
	assert.deepEqual(l.center.map((c) => c.word), ['daily', 'practice']);
	assert.deepEqual(l.below, ['now']);
	const gap = layoutLine('big and bold', [0, 2]);
	assert.deepEqual(gap.center.map((c) => c.strong), [true, false, true]);
	assert.equal(layoutLine('ትዕግስት ያሸንፋል').center.length, 1); // Amharic words count as words
	assert.deepEqual(layoutLine('   '), {above: [], center: [], below: []});
});

test('MinimalStory: the demo uses all ten scene types and the schema rejects bad scenes', () => {
	const cfg = JSON.parse(readFileSync(join('examples', 'minimal-story-demo.json'), 'utf8'));
	const used = new Set(cfg.props.scenes.map((s: {type: string}) => s.type));
	for (const t of MINIMAL_SCENE_TYPES) assert.ok(used.has(t), `demo is missing scene type ${t}`);
	assert.equal(MINIMAL_SCENE_TYPES.length, 10);
	assert.ok(ILLUSTRATION_IDS.includes('spiral') && ILLUSTRATION_IDS.includes('profile'));
	const withScene = (scene: unknown) => minimalStorySchema.safeParse({...cfg.props, scenes: [scene]}).success;
	assert.equal(withScene({type: 'quote', start: 0, paper: 'blue', lines: [{text: 'ok'}]}), true);
	assert.equal(withScene({type: 'quote', start: 0, paper: 'dark', lines: [{text: 'no dark quotes'}]}), false);
	assert.equal(withScene({type: 'center-illustration', start: 0, paper: 'light', illustration: 'unicorn', lines: [{text: 'x'}]}), false);
	assert.equal(withScene({type: 'graph', start: 0, mode: 'steps', lines: []}), false);
	assert.equal(withScene({type: 'made-up', start: 0}), false);
});

test('MapJourney: the route passes through every stop and bends between them', () => {
	const stops = [{x: 0, y: 0}, {x: 100, y: 0}, {x: 100, y: 100}];
	const {pts, stopIndex} = routePoints(stops, 0.25);
	assert.equal(stopIndex.length, stops.length);
	stops.forEach((s, i) => {
		assert.ok(Math.hypot(pts[stopIndex[i]].x - s.x, pts[stopIndex[i]].y - s.y) < 0.01, `stop ${i}`);
	});
	assert.ok(pts.some((p) => Math.abs(p.y) > 10 && p.x > 20 && p.x < 80), 'first leg should bow away from the straight line');
	const straight = routePoints(stops, 0).pts;
	assert.ok(straight.slice(0, stopIndex[1] / 2).every((p) => Math.abs(p.y) < 1), 'no bend when curve is 0');
	assert.equal(mapJourneySchema.safeParse({stops: [{x: 2, y: 0, label: ''}]}).success, false);
});

test('DocStory: the demo uses every scene type and bad scenes are rejected', () => {
	const cfg = JSON.parse(readFileSync(join('examples', 'doc-story-demo.json'), 'utf8'));
	const used = new Set(cfg.props.scenes.map((s: {type: string}) => s.type));
	for (const type of DOC_SCENE_TYPES) assert.ok(used.has(type), `demo is missing a ${type} scene`);
	assert.equal(docStorySchema.safeParse({...cfg.props, scenes: [{type: 'map', start: 0, stops: []}]}).success, false);
	assert.equal(docStorySchema.safeParse({...cfg.props, scenes: [{type: 'nope', start: 0}]}).success, false);
});

test('captions: plans are deterministic, varied, treat numbers as big type and honour overrides', () => {
	const lines = [['In', '1483,'], ['a', 'boy', 'was', 'born'], ['into', 'a', 'copper-mining', 'family:'], ['Martin', 'Luther.'], ['His', 'father', 'wanted', 'a'], ['lawyer.'], ['ቪተንበርግ', 'ዩኒቨርሲቲ'], ['he', 'entered', 'a', 'monastery']];
	const a = planCaptions(lines), b = planCaptions(lines);
	assert.deepEqual(a, b);
	assert.equal(a[0].look, 'number');
	assert.equal(a[0].key, 1);
	assert.equal(lines[2][a[2].key], 'copper-mining');
	for (let i = 1; i < a.length; i++) {
		assert.notEqual(a[i].entrance, a[i - 1].entrance, `line ${i} repeats the entrance`);
		if (a[i].look !== 'number') assert.notEqual(a[i].look, a[i - 1].look, `line ${i} repeats the look`);
	}
	assert.ok(new Set(a.map((p) => p.look)).size >= 3 && new Set(a.map((p) => p.entrance)).size >= 4);
	for (const p of a) assert.ok(CAPTION_LOOKS.includes(p.look) && CAPTION_ENTRANCES.includes(p.entrance));
	const forced = planCaptions(lines, {'1': {look: 'block', entrance: 'slam', align: 'left', key: 3}})[1];
	assert.deepEqual([forced.look, forced.entrance, forced.align, forced.key], ['block', 'slam', 'left', 3]);
});

test('credit: the default text is set and templates accept an override or an empty string', () => {
	assert.equal(EDIT_CREDIT, 'Edit by Cheri');
	const cfg = JSON.parse(readFileSync(join('examples', 'doc-story-demo.json'), 'utf8'));
	assert.ok(docStorySchema.safeParse({...cfg.props, credit: ''}).success);
	assert.ok(docStorySchema.safeParse({...cfg.props, captionOverrides: {'0': {look: 'serif'}}}).success);
	assert.equal(docStorySchema.safeParse({...cfg.props, captionOverrides: {'0': {look: 'nope'}}}).success, false);
});

test('Timeline: clips are checked by kind and bad edits are rejected', () => {
	const ok = JSON.parse(readFileSync('examples/timeline-demo.json', 'utf8')).props;
	assert.ok(timelineSchema.safeParse(ok).success);
	const bad = structuredClone(ok);
	bad.tracks[0].clips[0].motion = 'teleport';
	assert.equal(timelineSchema.safeParse(bad).success, false);
	const neg = structuredClone(ok);
	neg.tracks[1].clips[0].start = -1;
	assert.equal(timelineSchema.safeParse(neg).success, false);
});

test('sound palette: every sound exists, cues rotate, whooshes stay rare', () => {
	const all = Object.values(SFX_PALETTE).flat();
	for (const name of all) assert.ok(existsSync(`public/audio/sfx/${name}.wav`), `missing sound ${name}`);
	assert.ok(all.filter((n) => /whoosh|swoosh|swipe/.test(n)).length <= 1, 'at most one whoosh-like sound in the palette');
	for (const role of Object.keys(SFX_PALETTE) as (keyof typeof SFX_PALETTE)[]) assert.notEqual(pickSfx(role, 0), pickSfx(role, 1), role);
	const pick = sfxPicker();
	const run = Array.from({length: 12}, () => pick('transition'));
	assert.ok(run.every((n, i) => i === 0 || n !== run[i - 1]));
	assert.ok(new Set(run).size >= 5);
});

test('grade tables: neutral by default, looks and sliders move them the right way', () => {
	assert.equal(isGraded({}), false);
	const flat = gradeTables({});
	assert.deepEqual([flat.r[0], flat.r[8], flat.r[16], flat.saturate], [0, 0.5, 1, 1]);
	assert.ok(LOOK_IDS.includes('golden-hour'));
	const warm = gradeTables({look: 'golden-hour'});
	assert.ok(warm.r[12] > warm.b[12], 'golden hour is warmer in the highlights');
	const half = gradeTables({look: 'golden-hour', lookStrength: 0.5});
	assert.ok(Math.abs(half.r[12] - (flat.r[12] + warm.r[12]) / 2) < 0.01, 'strength mixes look and original');
	assert.equal(gradeTables({look: 'bw-contrast'}).saturate, 0);
	assert.ok(gradeTables({exposure: 1}).g[6] > flat.g[6]);
	assert.ok(gradeTables({contrast: 0.5}).g[2] < flat.g[2] && gradeTables({contrast: 0.5}).g[14] > flat.g[14]);
	const cool = gradeTables({temperature: -1});
	assert.ok(cool.b[8] > cool.r[8]);
	assert.ok(gradeTables({balance: [1.2, 1, 0.9]}).r[8] > gradeTables({balance: [1.2, 1, 0.9]}).b[8]);
	assert.ok(isGraded({saturation: 0.5}) && !isGraded({saturation: 1}));
});

test('ducking: full volume away from speech, lowered inside it, ramped at the edges', async () => {
	const {duckGain} = await import('../src/utils/duck');
	const ranges: [number, number][] = [[2, 4], [6, 7]];
	assert.equal(duckGain(0.5, ranges, 0.3), 1);
	assert.ok(Math.abs(duckGain(3, ranges, 0.3) - 0.3) < 1e-9);
	const edge = duckGain(1.825, ranges, 0.3);
	assert.ok(edge > 0.3 && edge < 1);
	assert.equal(duckGain(5, ranges, 0.3), 1);
});

test('keyframes hold at the ends and ease between; wheels and curve bend the tables', async () => {
	const {keyValue} = await import('../src/utils/keys');
	const {curveAt} = await import('../src/utils/grade');
	const keys = [{t: 1, v: 10}, {t: 3, v: 20}];
	assert.deepEqual([keyValue(undefined, 2, 7), keyValue(keys, 0, 7), keyValue(keys, 2, 7), keyValue(keys, 9, 7)], [7, 10, 15, 20]);
	assert.ok(keyValue(keys, 1.5, 0) < 12.5, 'eased, slower at the start');
	assert.equal(curveAt([[0, 0], [0.5, 0.7], [1, 1]], 0.5), 0.7);
	assert.equal(curveAt(undefined, 0.3), 0.3);
	const flat = gradeTables({});
	const lifted = gradeTables({wheels: {shadows: [0.1, 0, 0]}});
	assert.ok(lifted.r[1] > flat.r[1] && Math.abs(lifted.r[16] - flat.r[16]) < 1e-6 && lifted.g[1] === flat.g[1], 'shadow wheel lifts red near black only');
	assert.ok(gradeTables({curve: [[0, 0], [0.5, 0.7], [1, 1]]}).g[8] > flat.g[8]);
	assert.ok(isGraded({wheels: {mids: [0, 0.05, 0]}}) && isGraded({curve: [[0, 0.1], [1, 1]]}) && !isGraded({wheels: {mids: [0, 0, 0]}}));
});

test('IntroReel: the demo uses every scene type, has no personal data, and bad scenes are rejected', () => {
	const raw = readFileSync(join('examples', 'intro-reel-demo.json'), 'utf8');
	const cfg = JSON.parse(raw);
	const used = new Set(cfg.props.scenes.map((s: {type: string}) => s.type));
	for (const type of INTRO_SCENE_TYPES) assert.ok(used.has(type), `demo is missing a ${type} scene`);
	assert.ok(!/cherinet|linkedin\.com|github\.com/i.test(raw), 'the example must stay neutral');
	assert.equal(introReelSchema.safeParse({...cfg.props, scenes: [{type: 'stats', start: 0, items: []}]}).success, false);
	assert.ok(introReelSchema.safeParse({...cfg.props, credit: ''}).success);
});

test('Timeline accepts the paper kit: cut-outs, stamps, notes and spoken captions', () => {
	const ok = JSON.parse(readFileSync('examples/timeline-demo.json', 'utf8')).props;
	const doc = structuredClone(ok);
	doc.paper = 'light';
	Object.assign(doc.tracks[1].clips[0], {frame: 'tape', frameWidth: 64, rotate: -4, treatment: 'mono'});
	Object.assign(doc.tracks[0].clips[0], {box: 'stamp', rotate: 6});
	doc.tracks[0].clips.push({id: 'cap', kind: 'captions', start: 0, length: 3, accent: '#F5C451', tone: 'light', words: [{text: 'Hi,', start: 0.2, end: 0.5, cue: 0}, {text: 'there', start: 0.5, end: 0.9, cue: 0}]});
	assert.ok(timelineSchema.safeParse(doc).success, JSON.stringify(timelineSchema.safeParse(doc).error?.issues));
	doc.tracks[1].clips[0].frame = 'gold';
	assert.equal(timelineSchema.safeParse(doc).success, false);
});

const deskDemo = () => JSON.parse(readFileSync(join('examples', 'desk-story-demo.json'), 'utf8')).props;
const PORTRAIT = {w: 1080, h: 1920}, LANDSCAPE = {w: 1920, h: 1080};

test('DeskStory: the demo uses every tile type and vignette, stays fictional, and bad input is rejected', () => {
	const raw = readFileSync(join('examples', 'desk-story-demo.json'), 'utf8');
	const props = deskDemo();
	const types = new Set(props.tiles.map((t: {type: string}) => t.type));
	for (const type of DESK_TILE_TYPES) assert.ok(types.has(type), `demo is missing a ${type} tile`);
	const vignettes = new Set(props.tiles.flatMap((t: {items?: {vignette?: string}[]}) => (t.items ?? []).map((i) => i.vignette)));
	for (const v of DESK_VIGNETTES) assert.ok(vignettes.has(v), `demo is missing the ${v} vignette`);
	assert.ok(!/cherinet|linkedin\.com|github\.com|projects\//i.test(raw), 'the example must stay neutral and use placeholders');
	const withTiles = (tiles: unknown[]) => deskStorySchema.safeParse({...props, tiles}).success;
	assert.equal(withTiles([]), false);
	assert.equal(withTiles([{type: 'nope', at: 0}]), false);
	assert.equal(withTiles([{type: 'photo', at: 0}]), false, 'a photo tile needs a picture');
	assert.equal(withTiles([{type: 'wall', at: 0, items: [{frame: 'card', title: 'One', at: 0}]}]), false, 'a wall needs two items');
	assert.equal(withTiles([{type: 'wall', at: 0, items: [{frame: 'poster', title: 'One', at: 0}, {frame: 'card', title: 'Two', at: 1}]}]), false);
	assert.equal(withTiles([{type: 'cluster', at: 0, items: [{vignette: 'dance', label: 'A', at: 0}, {vignette: 'none', label: 'B', at: 1}]}]), false);
	assert.equal(withTiles([{type: 'stats', at: 0, items: Array.from({length: 7}, () => ({value: '1', label: 'x'}))}]), false);
	assert.ok(withTiles([{type: 'stats', at: 0, items: Array.from({length: 6}, () => ({value: '1', label: 'x'}))}]), 'six stats are allowed');
	assert.equal(withTiles([{type: 'words', at: 0, items: []}]), false, 'a words tile needs a word');
	assert.equal(withTiles([{type: 'list', at: 0, heading: 'Kit', items: [{name: 'One'}]}]), false, 'a list needs two rows');
	assert.equal(withTiles([{type: 'chat', at: 0, name: 'A', messages: []}]), false, 'a chat needs a message');
	assert.equal(withTiles([{type: 'chat', at: 0, name: 'A', messages: [{from: 'robot', text: 'hi'}]}]), false);
	assert.equal(withTiles([{type: 'terminal', at: 0, lines: [{text: 'x', kind: 'shout'}]}]), false);
	assert.equal(withTiles([{type: 'kit', at: 0, heading: 'Kit', items: [{name: 'One', icon: 'unicorn'}, {name: 'Two'}]}]), false);
	assert.equal(withTiles([{type: 'clip', at: 0}]), false, 'a clip needs a video path');
	assert.ok(deskStorySchema.safeParse({...props, bubbles: [{text: 'wait what', at: 1, until: 3, side: 'left'}]}).success);
	assert.ok(withTiles([{type: 'list', at: 0, heading: 'Kit', credit: true, items: [{group: 'Frame', name: 'One', note: 'a'}, {name: 'Two'}]}]));
	assert.ok(withTiles([{type: 'words', at: 0, items: [{text: 'Light', note: 'paper beats plastic'}]}]));
	assert.ok(deskStorySchema.safeParse({...props, peeks: [{src: 'cat.png', at: 1, until: 3, side: 'left', y: 0.4}]}).success);
	assert.equal(deskStorySchema.safeParse({...props, peeks: [{src: 'cat.png', at: 1, until: 3, side: 'top'}]}).success, false);
	assert.ok(deskStorySchema.safeParse({...props, credit: '', motionBlur: 0}).success);
	assert.equal(deskStorySchema.safeParse({...props, motionBlur: 2}).success, false);
});

test('DeskStory layout: every tile next to the one before, none overlapping, own positions honoured, deterministic', () => {
	const props = deskDemo();
	for (const f of [PORTRAIT, LANDSCAPE]) {
		const placed = layoutDesk(props.tiles, f, props.duration);
		assert.deepEqual(placed, layoutDesk(props.tiles, f, props.duration));
		assert.equal(placed.length, props.tiles.length);
		for (let a = 0; a < placed.length; a++) for (let b = a + 1; b < placed.length; b++) {
			const A = placed[a], B = placed[b];
			assert.ok(Math.abs(A.cx - B.cx) >= (A.w + B.w) / 2 - 1 || Math.abs(A.cy - B.cy) >= (A.h + B.h) / 2 - 1, `tiles ${a} and ${b} overlap`);
		}
		const dirs = new Set<string>();
		for (let i = 1; i < placed.length; i++) {
			const from = toDesk(placed[i - 1], placed[i - 1].stops[placed[i - 1].stops.length - 1]), to = toDesk(placed[i], placed[i].stops[0]);
			const d = Math.hypot(to.x - from.x, to.y - from.y);
			assert.ok(d < Math.hypot(f.w, f.h) * 1.6, `the move into tile ${i} is too long (${Math.round(d)} px)`);
			dirs.add(`${Math.sign(Math.round(to.x - from.x))},${Math.sign(Math.round(to.y - from.y))}`);
			assert.ok(placed[i - 1].leave <= placed[i].at && placed[i].travel > 0);
		}
		assert.ok(dirs.size >= 3, 'the camera should not always travel the same way');
		// two plain neighbours lie one gap apart
		const [a, b] = placed;
		assert.ok(Math.abs(b.cx - a.cx - (a.w + b.w) / 2 - deskGap(f)) < 1 && Math.abs(b.cy - a.cy) < 1);
		// a plain tile is the frame plus its bleed, a photo print a little less
		assert.ok(Math.abs(a.w - f.w * (1 + 2 * DESK.bleed)) < 1 && Math.abs(b.w - f.w * (1 + 2 * DESK.photoBleed)) < 1);
	}
	const own = layoutDesk([{type: 'quote', at: 0, text: 'a'}, {type: 'quote', at: 4, text: 'b', x: 3, y: -1, rot: 5}], PORTRAIT, 8);
	assert.deepEqual([own[1].cx, own[1].cy, own[1].rot], [3 * 1080, -1920, 5]);
	// tiles are visited in order of `at`, whatever order they are written in
	assert.deepEqual(layoutDesk([{type: 'quote', at: 5, text: 'late'}, {type: 'quote', at: 0, text: 'early'}], PORTRAIT, 9).map((p) => p.at), [0, 5]);
});

test('DeskStory camera: on each tile at its time, a zoom dip and a lean while moving, never a jump', () => {
	const tiles = [{type: 'quote' as const, at: 0, text: 'a'}, {type: 'quote' as const, at: 4, text: 'b'}, {type: 'quote' as const, at: 8, text: 'c'}];
	for (const f of [PORTRAIT, LANDSCAPE]) {
		const placed = layoutDesk(tiles, f, 12);
		placed.forEach((p) => {
			const pose = poseAt(placed, p.at);
			assert.ok(Math.hypot(pose.x - p.cx, pose.y - p.cy) < 0.01 && Math.abs(pose.zoom - 1) < 1e-9 && pose.roll === p.rot && pose.cur === p.i, `tile ${p.i}`);
		});
		const mid = poseAt(placed, 4 - DESK.travel / 2);
		assert.ok(Math.abs(mid.zoom - (1 - DESK.dip)) < 0.03, `zoom dips in the middle of a move (${mid.zoom})`);
		assert.ok(Math.abs(mid.x - (placed[0].cx + placed[1].cx) / 2) < 1 && mid.from === 0 && mid.cur === 1);
		const still = cameraAt(placed, 2, f), moving = cameraAt(placed, 4 - DESK.travel / 2, f);
		assert.ok(Math.abs(still.tiltX) < 0.1 && Math.abs(still.tiltY) < 0.1, 'no lean while holding');
		assert.ok(Math.hypot(moving.tiltX, moving.tiltY) > 4 && Math.hypot(moving.tiltX, moving.tiltY) <= DESK.tilt * Math.SQRT2);
		assert.ok(moving.tiltY > 0, 'moving right: the right side falls away');
		assert.ok(cameraAt(placed, 3, f).zoom > 1 && cameraAt(placed, 3, f).zoom < 1.07, 'slow push while holding');
		let far = 0;
		for (let frame = 0; frame < 12 * 30; frame++) {
			const a = cameraAt(placed, frame / 30, f), b = cameraAt(placed, (frame + 1) / 30, f);
			far = Math.max(far, Math.hypot(b.x - a.x, b.y - a.y));
			assert.ok(Math.hypot(b.x - a.x, b.y - a.y) > 0, `the camera never fully stops (frame ${frame})`);
			assert.ok(isVisible(placed[a.cur], a, f), 'the current tile is always mounted');
		}
		assert.ok(far < Math.hypot(f.w, f.h) * 0.2, `no jump between two frames (${Math.round(far)} px)`);
		assert.equal(isVisible(placed[2], cameraAt(placed, 1, f), f), false, 'a tile far away is not mounted');
	}
});

test('DeskStory rides: a wall is passed without stopping, a cluster is hopped, uneven gaps are eased', () => {
	const T = [0, 0.7, 2.2, 2.9, 4.4], V = [0, 100, 200, 300, 400];
	T.forEach((t, k) => assert.ok(Math.abs(glide(T, V, t) - V[k]) < 1e-9));
	for (let t = 0.05; t < 4.35; t += 0.05) assert.ok(glide(T, V, t + 0.05) > glide(T, V, t), `glide stalls at ${t.toFixed(2)}`);
	const wall = {type: 'wall' as const, at: 2, items: [0, 0.7, 2.2, 2.9, 4.4].map((d, k) => ({frame: (['browser', 'phone', 'card', 'print', 'browser'] as const)[k], title: `Item ${k}`, at: 2 + d}))};
	for (const f of [PORTRAIT, LANDSCAPE]) {
		const [p] = layoutDesk([wall], f, 10);
		assert.equal(p.stops.length, 5);
		assert.ok(f.w > f.h ? p.w > f.w * 2 : p.h > f.h * 2, 'a wall is longer than the frame along the ride');
		p.times.forEach((t, k) => {
			assert.ok(Math.abs(rideProgress(p, t) - k) < 1e-6, `at its time the camera is on item ${k}`);
			assert.ok(Math.abs(t - wall.items[k].at) < 0.5, 'evened-out times stay near the given ones');
			assert.ok(wallLandAt(p, k) < t, 'an item has landed before the camera arrives');
		});
		const gaps = p.times.slice(1).map((t, k) => t - p.times[k]);
		assert.ok(Math.max(...gaps) / Math.min(...gaps) < 1.5 / 0.7, 'uneven gaps are evened out');
		for (let t = p.times[0] + 0.1; t < p.times[4] - 0.1; t += 0.1) assert.ok(rideProgress(p, t + 0.1) > rideProgress(p, t), 'the ride never stops between the first and last item');
		const wl = p.wall;
		assert.ok(wl && wl.tags[1] !== 'below-left' && wl.tags[0] === 'below-left', 'a phone has its label beside it');
	}
	const cluster = {type: 'cluster' as const, at: 1, items: [1, 3, 5, 7, 9].map((at, k) => ({vignette: DESK_VIGNETTES[k], label: `Panel ${k}`, at}))};
	const [c] = layoutDesk([cluster], PORTRAIT, 12);
	assert.equal(rideProgress(c, 2), 0, 'the camera holds on a panel');
	assert.equal(rideProgress(c, 3), 1);
	assert.ok(rideProgress(c, 3 - DESK.hop / 2) > 0.3 && rideProgress(c, 3 - DESK.hop / 2) < 0.7, 'and hops to the next just before its time');
	const cl = c.cluster;
	assert.ok(cl && cl.cols === 2 && cl.rows === 3);
	for (let k = 1; k < 5; k++) assert.ok(Math.hypot(c.stops[k].x - c.stops[k - 1].x, c.stops[k].y - c.stops[k - 1].y) < PORTRAIT.h * 0.6, 'every hop goes to a neighbour');
});

test('DeskStory extras: caption backdrop follows the tile, dressing sits in the gaps, sounds come from the palette', () => {
	const props = deskDemo();
	const placed = layoutDesk(props.tiles, PORTRAIT, props.duration);
	const at = (type: string) => placed.find((p) => p.tile.type === type)?.at ?? 0;
	assert.deepEqual(captionBackdrop(placed, at('photo') + 1), {dark: 1, paper: 0, tone: 'dark'});
	assert.equal(captionBackdrop(placed, at('quote') + 1).tone, 'dark');
	assert.equal(captionBackdrop(placed, at('wall') + 1).paper, 1);
	assert.deepEqual(captionBackdrop(placed, at('title') + 1), {dark: 0, paper: 0, tone: 'light'});
	const doodles = deskDressing(placed, PORTRAIT);
	assert.deepEqual(doodles, deskDressing(placed, PORTRAIT));
	assert.equal(doodles.filter((d) => d.kind === 'arrow').length, placed.length - 1, 'one arrow for every move');
	for (const d of doodles.filter((x) => x.kind === 'arrow')) {
		assert.ok(placed.every((p) => Math.abs(d.x - p.cx) > p.w / 2 - 60 || Math.abs(d.y - p.cy) > p.h / 2 - 60), 'arrows lie on the desk, not under a tile');
	}
	const cues = deskCues(placed);
	assert.ok(cues.length > 20 && cues.every((c, i) => i === 0 || c.at >= cues[i - 1].at));
	const pick = sfxPicker();
	for (const c of cues) {
		assert.ok(c.role in SFX_PALETTE && c.volume <= 0.3, `cue role ${c.role}`);
		assert.ok(!/whoosh|swoosh|swipe/.test(pick(c.role)));
	}
});
