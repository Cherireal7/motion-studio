import {z} from 'zod';
import {brandSchema} from '../theme/brand';

const at = z.number().min(0).max(600).describe('Seconds from the start (sync to narration)');
const timed = z.object({text: z.string().min(1).max(60), at});

const scene = z.discriminatedUnion('type', [
	z.object({type: z.literal('map'), start: at, from: z.string().max(24), to: z.string().max(24), distance: z.string().max(12),
		distanceAt: at, region: z.string().max(30), note: z.string().max(50), noteAt: at}),
	z.object({type: z.literal('problem'), start: at, wants: z.array(timed).max(4), items: z.array(z.object({label: z.string().max(24), icon: z.enum(['phone', 'courier']), at})).min(1).max(3),
		verdict: z.string().max(40), verdictAt: at}),
	z.object({type: z.literal('notebook'), start: at, title: z.string().max(40), lines: z.array(timed).min(1).max(4)}),
	z.object({type: z.literal('counter'), start: at, value: z.number().int().min(1).max(100000), suffix: z.string().max(4), countAt: at,
		label: z.string().max(40), tags: z.array(timed).max(4)}),
	z.object({type: z.literal('findings'), start: at, title: z.string().max(40), items: z.array(timed).min(1).max(5)}),
	z.object({type: z.literal('gap'), start: at, existing: z.string().max(60), needed: z.string().max(80), title: z.string().max(20),
		existingLabel: z.string().max(30).optional().describe('Default "WHAT EXISTED"'), neededLabel: z.string().max(30).optional().describe('Default "WHAT PEOPLE NEEDED"')}),
	z.object({type: z.literal('stamp'), start: at, title: z.string().max(20), sub: z.string().max(24)}),
	z.object({type: z.literal('services'), start: at, title: z.string().max(40), items: z.array(timed.extend({
		icon: z.enum(['food', 'groceries', 'pharmacy', 'parcels']).optional().describe('Default: guessed from the English text'),
	})).min(1).max(5)}),
	z.object({type: z.literal('screens'), start: at, items: z.array(z.object({image: z.string().max(200), label: z.string().max(30), at})).min(1).max(3)}),
	z.object({type: z.literal('photo'), start: at, image: z.string().max(200), caption: z.string().max(60), captionAt: at}),
]);

export const voxStorySchema = z.object({
	brand: brandSchema,
	narration: z.string().max(200),
	music: z.string().max(200),
	musicVolume: z.number().min(0).max(1),
	duration: z.number().min(5).max(600).describe('Total seconds'),
	scenes: z.array(scene).min(1).max(30),
	sfx: z.boolean(),
	captions: z.array(z.object({text: z.string().min(1).max(40), start: at, end: at, cue: z.number().int().min(0)})).max(3000)
		.describe('Burned-in word-by-word captions (from scripts/align-captions.py); empty = none'),
});

export type VoxStoryProps = z.infer<typeof voxStorySchema>;
export type VoxScene = VoxStoryProps['scenes'][number];
