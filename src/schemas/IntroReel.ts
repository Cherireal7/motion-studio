import {zColor} from '@remotion/zod-types';
import {z} from 'zod';
import {CAPTION_ALIGNS, CAPTION_ENTRANCES, CAPTION_LOOKS} from '../utils/captionPlan';

// Music-driven introduction reel for a person, a studio or a product: hook, name card, journey
// (camera-follow), numbers, tag clouds, screens, map (camera-follow), end card with links.
const at = z.number().min(0).max(600);
const base = {start: at.describe('Second the scene starts (put it on a beat); it lasts until the next scene')};
const img = z.string().max(200).describe('Image in public/. Empty or missing = placeholder');

export const INTRO_SCENE_TYPES = ['hook', 'name', 'journey', 'stats', 'tags', 'screens', 'photo', 'map', 'end'] as const;

const hook = z.object({...base, type: z.literal('hook'), lines: z.array(z.string().min(1).max(28)).min(1).max(3), sub: z.string().max(60).optional()});
const name = z.object({...base, type: z.literal('name'), kicker: z.string().max(40).optional(), name: z.string().min(1).max(40), nick: z.string().max(30).optional().describe('Handwritten side note, e.g. a nickname'),
	role: z.string().max(70), mark: z.string().max(40).optional().describe('Part of the role to highlight'), chips: z.array(z.string().max(40)).max(4)});
const journey = z.object({...base, type: z.literal('journey'), title: z.string().max(50), paper: z.enum(['light', 'dark']),
	items: z.array(z.object({tag: z.string().max(16), label: z.string().min(1).max(40), detail: z.string().max(90)})).min(2).max(8)});
const stats = z.object({...base, type: z.literal('stats'), title: z.string().max(50).optional(),
	items: z.array(z.object({value: z.number(), prefix: z.string().max(4).optional(), suffix: z.string().max(6).optional(), label: z.string().max(40), at: at.optional()})).min(1).max(6)});
const tags = z.object({...base, type: z.literal('tags'), title: z.string().max(50), paper: z.enum(['light', 'dark']),
	items: z.array(z.object({text: z.string().min(1).max(30), at: at.optional()})).min(2).max(16)});
const screens = z.object({...base, type: z.literal('screens'), title: z.string().max(50), images: z.array(img).min(1).max(3), caption: z.string().max(70)});
const photo = z.object({...base, type: z.literal('photo'), image: img, imageAspect: z.number().min(0.3).max(3), focus: z.string().max(30).optional().describe('CSS object-position: keep faces inside the crop'),
	look: z.enum(['fisheye', 'lofi', 'duotone', 'frame', 'full']).describe('fisheye = round lens crop on black; lofi = grainy black-and-white snapshot with tape; duotone = two-colour print; frame = taped colour print with grain; full = fills the screen (vertical pictures), caption at the top'),
	captionLook: z.enum(['label', 'stack', 'serif', 'block']).optional().describe('How the punchline is set: one label, or key word big with the rest small (sans, serif italic, or blocks)'),
	motion: z.enum(['shake', 'push']).optional().describe('shake = punch-in with a jolt; push = slow confident push-in'),
	kicker: z.string().max(30).optional().describe('Small handwritten lead-in'), caption: z.string().max(40).describe('The punchline')});
const map = z.object({...base, type: z.literal('map'), title: z.string().max(50), map: img, mapWidth: z.number().min(100).max(20000), mapHeight: z.number().min(100).max(20000),
	stops: z.array(z.object({x: z.number().min(0).max(1), y: z.number().min(0).max(1), label: z.string().max(40)})).min(2).max(8), zoom: z.number().min(1).max(6), tilt: z.number().min(0).max(65)});
const end = z.object({...base, type: z.literal('end'), headline: z.string().min(1).max(40), links: z.array(z.string().max(60)).max(4), note: z.string().max(60).optional()});

export const introSceneSchema = z.discriminatedUnion('type', [hook, name, journey, stats, tags, screens, photo, map, end]);

export const introReelSchema = z.object({
	music: z.string().max(200),
	musicVolume: z.number().min(0).max(1),
	duration: z.number().min(3).max(300),
	bpm: z.number().min(40).max(220).describe('Tempo of the music: items without their own time land one per beat'),
	accent: zColor(),
	accent2: zColor(),
	sfx: z.boolean(),
	captions: z.array(z.object({text: z.string().min(1).max(40), start: at, end: at, cue: z.number().int().min(0)})).max(2000).describe('Story lines shown as dynamic captions (timed to the music when there is no narration)'),
	captionOverrides: z.record(z.string(), z.object({look: z.enum(CAPTION_LOOKS).optional(), entrance: z.enum(CAPTION_ENTRANCES).optional(), align: z.enum(CAPTION_ALIGNS).optional(), key: z.number().int().min(0).optional()})).optional(),
	narration: z.string().max(200).optional(),
	scenes: z.array(introSceneSchema).min(1).max(30),
	credit: z.string().max(40).optional().describe('Editor credit on the end card. Default "Edit by Cheri"; empty string hides it'),
});

export type IntroReelProps = z.infer<typeof introReelSchema>;
export type IntroScene = z.infer<typeof introSceneSchema>;
