import {zColor} from '@remotion/zod-types';
import {z} from 'zod';
import {TEXT_MOTIONS, TEXT_STYLE_IDS} from '../theme/textStyles';
import {TYPEFACE_IDS} from '../theme/typefaces';
import {LOOK_IDS} from '../utils/grade';

// The edit document (edit.json): one neutral timeline that the Tibeb editor, the assistant and the
// renderer all read and write. Times are seconds. Tracks are listed top layer first.
const base = {
	id: z.string().min(1).max(40),
	start: z.number().min(0).max(3600).describe('When the clip begins on the timeline'),
	length: z.number().min(0.1).max(3600).describe('How long it stays'),
};
const key = z.array(z.object({t: z.number().min(0).max(3600), v: z.number().min(-1000).max(1000)})).max(40).optional();
const rgb = z.array(z.number().min(-0.5).max(0.5)).length(3).optional();
const src = z.string().min(1).max(300).describe('File in public/ (project files: projects/<slug>/…) or a full URL');

export const mediaClipSchema = z.object({
	...base,
	kind: z.enum(['video', 'image']),
	src,
	in: z.number().min(0).max(36000).describe('Seconds skipped at the start of the source (videos)'),
	volume: z.number().min(0).max(2).describe('Sound of a video clip: 0 = muted, 1 = as recorded'),
	fit: z.enum(['cover', 'contain']),
	scale: z.number().min(0.1).max(8),
	x: z.number().min(-100).max(100).describe('Shift right, in % of the frame'),
	y: z.number().min(-100).max(100).describe('Shift down, in % of the frame'),
	opacity: z.number().min(0).max(1),
	zoom: z.number().min(-0.5).max(0.5).describe('Slow push in (+) or pull out (-) over the clip'),
	look: z.enum(LOOK_IDS).optional().describe('Colour look'),
	lookStrength: z.number().min(0).max(1).optional().describe('How much of the look: 0 to 1'),
	exposure: z.number().min(-2).max(2).optional().describe('Brighter (+) or darker (-), in stops'),
	contrast: z.number().min(-1).max(1).optional(),
	saturation: z.number().min(0).max(2).optional().describe('1 = unchanged, 0 = black and white'),
	temperature: z.number().min(-1).max(1).optional().describe('Cooler (-) or warmer (+)'),
	tint: z.number().min(-1).max(1).optional().describe('Greener (-) or more magenta (+)'),
	balance: z.array(z.number().min(0.2).max(5)).length(3).optional().describe('Auto balance result (red, green, blue gain)'),
	wheels: z.object({shadows: rgb, mids: rgb, highlights: rgb}).optional().describe('Colour wheels: red, green, blue offsets per tonal range'),
	curve: z.array(z.array(z.number().min(0).max(1)).length(2)).min(2).max(8).optional().describe('Tone curve points [x, y]'),
	keys: z.object({scale: key, x: key, y: key, opacity: key}).optional().describe('Keyframes: t = seconds into the clip'),
	frame: z.enum(['none', 'tape', 'polaroid']).optional().describe('Show the picture as a cut-out on the page instead of filling the frame'),
	frameWidth: z.number().min(10).max(100).optional().describe('Cut-out width in % of the frame (default 70)'),
	frameAspect: z.number().min(0.3).max(3).optional().describe('Cut-out shape: width divided by height (default 0.8)'),
	rotate: z.number().min(-30).max(30).optional().describe('Tilt of the cut-out in degrees'),
	treatment: z.enum(['plain', 'mono', 'duotone', 'grain']).optional().describe('Cut-out finish'),
});
export const textClipSchema = z.object({
	...base,
	kind: z.literal('text'),
	text: z.string().min(1).max(200),
	style: z.enum(TEXT_STYLE_IDS),
	typeface: z.enum(TYPEFACE_IDS).optional(),
	motion: z.enum(TEXT_MOTIONS),
	size: z.number().min(1).max(30).describe('Text size in % of the shorter side'),
	color: zColor(),
	accent: zColor(),
	x: z.number().min(0).max(100).describe('Centre of the text, % from the left'),
	y: z.number().min(0).max(100).describe('Centre of the text, % from the top'),
	align: z.enum(['left', 'center', 'right']),
	keys: z.object({x: key, y: key, size: key, opacity: key}).optional().describe('Keyframes: t = seconds into the clip'),
	box: z.enum(['none', 'stamp', 'note']).optional().describe('stamp = rubber stamp, note = handwritten; replaces the style and motion'),
	rotate: z.number().min(-30).max(30).optional().describe('Tilt in degrees (stamps and notes)'),
});
export const captionsClipSchema = z.object({
	...base,
	kind: z.literal('captions'),
	accent: zColor(),
	tone: z.enum(['light', 'dark']).describe('light = dark ink for paper or bright pictures; dark = light ink'),
	words: z.array(z.object({text: z.string().min(1).max(40), start: z.number().min(0), end: z.number().min(0), cue: z.number().int().min(0)})).max(3000)
		.describe('Spoken words with times in seconds from the clip start; cue = caption line number'),
});
export const audioClipSchema = z.object({
	...base,
	kind: z.literal('audio'),
	src,
	in: z.number().min(0).max(36000),
	volume: z.number().min(0).max(2),
	fadeIn: z.number().min(0).max(20),
	fadeOut: z.number().min(0).max(20),
	keys: z.object({volume: key}).optional().describe('Keyframes: t = seconds into the clip'),
});
export const clipSchema = z.discriminatedUnion('kind', [mediaClipSchema, textClipSchema, captionsClipSchema, audioClipSchema]);
export const trackSchema = z.object({
	id: z.string().min(1).max(40),
	name: z.string().max(40),
	kind: z.enum(['video', 'text', 'audio']),
	muted: z.boolean().optional(),
	duck: z.object({
		under: z.string().min(1).max(40).describe('Track that should stay clear, usually the voice track'),
		amount: z.number().min(0).max(1).describe('Volume while ducked: 0.3 = 30 %'),
		ranges: z.array(z.tuple([z.number().min(0), z.number().min(0)])).max(400).optional().describe('Seconds where speech was found; without it the whole length of the other track\'s clips is used'),
	}).optional(),
	clips: z.array(clipSchema).max(400),
});
export const timelineSchema = z.object({
	version: z.literal(1),
	duration: z.number().min(1).max(3600),
	background: zColor(),
	paper: z.enum(['none', 'light', 'dark']).optional().describe('Paper backdrop behind everything (the editorial look)'),
	credit: z.string().max(40).optional().describe('Editor credit at the end. Default "Edit by Cheri"; empty string hides it'),
	tracks: z.array(trackSchema).min(1).max(24),
});

export type TimelineProps = z.infer<typeof timelineSchema>;
export type TimelineClip = z.infer<typeof clipSchema>;
export type TimelineTrack = z.infer<typeof trackSchema>;
