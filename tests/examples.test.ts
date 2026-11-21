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
