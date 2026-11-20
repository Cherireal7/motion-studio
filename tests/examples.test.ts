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
