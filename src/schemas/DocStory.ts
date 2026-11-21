import {zColor} from '@remotion/zod-types';
import {z} from 'zod';
import {CAPTION_ALIGNS, CAPTION_ENTRANCES, CAPTION_LOOKS} from '../utils/captionPlan';

// Documentary short in an editorial collage style: paper, cut-out pictures with tape, date stamps,
// highlighter marks, quote cards and camera-follow map rides, timed in seconds against a narration.
const at = z.number().min(0).max(900);
const img = z.string().max(200).describe('Image in public/. Empty or missing = labelled placeholder');
const base = {start: at.describe('Second the scene starts; it lasts until the next scene starts')};
const stamp = {stamp: z.string().max(28).optional().describe('Date/place stamp, e.g. "WORMS · 1521"'), stampAt: at.optional()};
const caption = {caption: z.string().max(80).optional(), mark: z.string().max(40).optional().describe('Part of the caption to highlight'), captionAt: at.optional()};

export const DOC_SCENE_TYPES = ['title', 'photo', 'document', 'map', 'quote', 'collage', 'stats', 'end'] as const;
const treatment = {treatment: z.enum(['plain', 'mono', 'duotone', 'grain']).optional().describe('How the picture is printed: plain, grainy black-and-white, two-colour, or colour with grain')};

const titleScene = z.object({...base, type: z.literal('title'), image: img, focus: z.string().max(30).optional().describe('CSS object-position, e.g. "50% 20%"'),
	title: z.string().min(1).max(40), titleAt: at.optional(), subtitle: z.string().max(70), ...stamp, ...treatment,
	note: z.string().max(40).optional().describe('Small handwritten note with an arrow, above the picture'), noteAt: at.optional()});
const photoScene = z.object({...base, type: z.literal('photo'), image: img, imageAspect: z.number().min(0.3).max(3).describe('Width / height of the picture'),
	focus: z.string().max(30).optional(), ...stamp, ...caption, note: z.string().max(40).optional().describe('Small handwritten note'), noteAt: at.optional(), ...treatment});
const documentScene = z.object({...base, type: z.literal('document'), image: img, imageAspect: z.number().min(0.3).max(3), ...stamp, ...caption,
	marks: z.array(z.object({x: z.number().min(0).max(1), y: z.number().min(0).max(1), w: z.number().min(0).max(1), h: z.number().min(0).max(1), at: at.optional()})).max(6)
		.describe('Highlighter boxes on the document, as fractions of the image')});
const mapScene = z.object({...base, type: z.literal('map'), map: img, mapWidth: z.number().min(100).max(20000), mapHeight: z.number().min(100).max(20000),
	stops: z.array(z.object({x: z.number().min(0).max(1), y: z.number().min(0).max(1), label: z.string().max(30), date: z.string().max(30).optional(), at: at.optional()})).min(2).max(8),
	dashed: z.boolean(), curve: z.number().min(0).max(0.5), zoom: z.number().min(1).max(6), tilt: z.number().min(0).max(65), overview: z.boolean(),
	follow: z.number().min(0).max(1).optional().describe('1 = camera glued to the route head, lower keeps more of the whole route in view (default 0.75)'),
	places: z.array(z.object({x: z.number().min(0).max(1), y: z.number().min(0).max(1), label: z.string().max(24)})).max(24).optional().describe('Faint context towns drawn on the map'),
	region: z.object({x: z.number().min(0).max(1), y: z.number().min(0).max(1), text: z.string().max(40)}).optional().describe('Large spaced label across the map')});
const quoteScene = z.object({...base, type: z.literal('quote'), text: z.string().min(1).max(140), mark: z.string().max(40).optional(), attribution: z.string().max(70), paper: z.enum(['light', 'dark'])});
const collageScene = z.object({...base, type: z.literal('collage'), title: z.string().max(60).optional(), mark: z.string().max(40).optional(),
	items: z.array(z.object({image: img.optional(), imageAspect: z.number().min(0.3).max(3).optional(), focus: z.string().max(30).optional(), label: z.string().min(1).max(30), stamp: z.string().max(24).optional(), at: at.optional(), ...treatment})).min(2).max(6)
		.describe('Cut-outs (with an image) or typed cards (without) that land one after another')});
const statsScene = z.object({...base, type: z.literal('stats'), title: z.string().max(60).optional(), mark: z.string().max(40).optional(),
	items: z.array(z.object({value: z.string().min(1).max(12), label: z.string().max(40), at: at.optional()})).min(1).max(4)});
const endScene = z.object({...base, type: z.literal('end'), image: img, title: z.string().max(40), subtitle: z.string().max(70), line: z.string().max(80), mark: z.string().max(40).optional(),
	lineAt: at.optional(), credits: z.string().max(160), links: z.array(z.string().max(60)).max(4).optional()});

export const docSceneSchema = z.discriminatedUnion('type', [titleScene, photoScene, documentScene, mapScene, quoteScene, collageScene, statsScene, endScene]);

export const docStorySchema = z.object({
	narration: z.string().max(200),
	music: z.string().max(200),
	musicVolume: z.number().min(0).max(1),
	duration: z.number().min(3).max(600),
	accent: zColor().describe('Highlighter colour'),
	stampColor: zColor(),
	lineColor: zColor().describe('Route colour on maps'),
	sfx: z.boolean(),
	sfxVolume: z.number().min(0).max(1).optional().describe('Multiplier for every sound effect (default 1). Use about 0.3 for an SFX-only piece without music'),
	captions: z.array(z.object({text: z.string().min(1).max(40), start: at, end: at, cue: z.number().int().min(0)})).max(3000),
	scenes: z.array(docSceneSchema).min(1).max(40),
	captionStyle: z.enum(['dynamic', 'karaoke']).optional().describe('dynamic (default): size, look and entrance change per line'),
	captionOverrides: z.record(z.string(), z.object({look: z.enum(CAPTION_LOOKS).optional(), entrance: z.enum(CAPTION_ENTRANCES).optional(), align: z.enum(CAPTION_ALIGNS).optional(), key: z.number().int().min(0).optional()})).optional()
		.describe('Per caption line (key = line number from 0): force a look, entrance, alignment or key word'),
	credit: z.string().max(40).optional().describe('Editor credit on the end card. Default "Edit by Cheri"; empty string hides it'),
});

export type DocStoryProps = z.infer<typeof docStorySchema>;
export type DocScene = z.infer<typeof docSceneSchema>;
