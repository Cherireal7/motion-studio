import {zColor} from '@remotion/zod-types';
import {z} from 'zod';

// MinimalStory: a premium minimal talking-head edit built from ten scene types.
// Times are seconds from the start of the video (sync them to the A-roll / narration transcript).
// A scene lasts until the next scene's `start` (the last one until `duration`).

export const MINIMAL_SCENE_TYPES = [
	'aroll', 'broll', 'painting', 'line-text', 'line-illustration', 'quote',
	'center-illustration', 'side-illustration', 'object-callout', 'graph',
] as const;

export const ILLUSTRATION_IDS = [
	'figure', 'profile', 'brain', 'spiral', 'rings', 'half-circle', 'circle',
	'mountain', 'stairs', 'sprout', 'door', 'key', 'clock', 'bulb', 'book',
] as const;

const at = z.number().min(0).max(600).describe('Seconds from the start of the video');
const media = z.string().max(200).describe("Path in public/ ('' = placeholder)");
const paper = z.enum(['light', 'dark', 'blue']);
const enter = z.enum(['cut', 'slide', 'fade']).optional().describe("How the scene arrives (default: 'cut' for aroll, 'slide' otherwise)");
const illustration = z.enum(ILLUSTRATION_IDS);

/** One line of cinematic text: keep it to five words or fewer. */
export const cinematicLine = z.object({
	text: z.string().min(1).max(60),
	at: at.optional().describe('When it appears (default: staggered from the scene start)'),
	emphasis: z.array(z.number().int().min(0).max(11)).max(4).optional().describe('Word indexes shown large (default: picked automatically)'),
	serif: z.boolean().optional().describe('Key words in bold serif italic instead of bold sans'),
});

const lines = (max: number) => z.array(cinematicLine).min(1).max(max);
const base = {start: at, enter};

const scene = z.discriminatedUnion('type', [
	z.object({...base, type: z.literal('aroll'), captions: z.array(cinematicLine).max(12).describe('Shown one at a time over the talking head')}),
	z.object({...base, type: z.literal('broll'), media, lines: lines(3)}),
	z.object({...base, type: z.literal('painting'), image: media, lines: lines(3).describe('First line sits above the picture, the rest below')}),
	z.object({...base, type: z.literal('line-text'), paper: paper.exclude(['blue']), items: lines(4).describe('Texts the line runs through, top to bottom')}),
	z.object({...base, type: z.literal('line-illustration'), paper: paper.exclude(['blue']), variant: z.enum(['horizontal', 'zigzag']),
		items: z.array(z.object({label: z.string().min(1).max(30), illustration, at: at.optional()})).min(1).max(4)}),
	z.object({...base, type: z.literal('quote'), paper: paper.exclude(['dark']), lines: lines(2)}),
	z.object({...base, type: z.literal('center-illustration'), paper, illustration, lines: lines(2),
		cycle: z.array(z.string().min(1).max(18)).max(6).optional().describe('Words that cycle in a ring above the illustration')}),
	z.object({...base, type: z.literal('side-illustration'), paper, illustration, side: z.enum(['left', 'right']), lines: lines(3),
		arcText: z.string().max(60).optional().describe('Small text that follows the edge of the illustration')}),
	z.object({...base, type: z.literal('object-callout'), paper, image: media.optional(), illustration: illustration.optional(),
		lines: lines(2).describe('First line above the object, second below'),
		labels: z.array(z.string().min(1).max(22)).max(2).optional().describe('Small side notes with a leader line')}),
	z.object({...base, type: z.literal('graph'), mode: z.enum(['steps', 'flat', 'points']),
		steps: z.number().int().min(2).max(12).optional().describe("mode 'steps': number of steps up"),
		stepAts: z.array(at).max(12).optional().describe("mode 'steps': when each step happens (e.g. every spoken 'up')"),
		points: z.array(z.number().min(0).max(1)).min(2).max(24).optional().describe("mode 'points': values from 0 (bottom) to 1 (top)"),
		lines: lines(2)}),
]);

export const minimalStorySchema = z.object({
	aroll: media.describe('Talking-head video in public/ (its sound plays for the whole video)'),
	narration: media.describe('Audio in public/ when there is no A-roll video'),
	music: media,
	musicVolume: z.number().min(0).max(1),
	duration: z.number().min(3).max(600).describe('Total seconds'),
	accent: zColor().describe('Line / ball / highlight colour (the style uses one blue)'),
	sfx: z.boolean().describe('Quiet text ticks, graph swooshes and transition whooshes'),
	credit: z.string().max(40).optional().describe('Editor credit at the end. Default "Edit by Cheri"; empty string hides it'),
	scenes: z.array(scene).min(1).max(40),
});

export type MinimalStoryProps = z.infer<typeof minimalStorySchema>;
export type MinimalScene = MinimalStoryProps['scenes'][number];
export type CinematicLine = z.infer<typeof cinematicLine>;
export type IllustrationId = (typeof ILLUSTRATION_IDS)[number];
