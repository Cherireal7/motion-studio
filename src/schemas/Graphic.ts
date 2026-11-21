import {zColor} from '@remotion/zod-types';
import {z} from 'zod';

export const GRAPHIC_KINDS = [
	'arrow-straight-right', 'arrow-straight-down', 'arrow-curved-right', 'arrow-curved-down', 'arrow-hand-drawn', 'arrow-loop',
	'circle-highlight', 'ellipse-wide', 'underline-straight', 'underline-scribble', 'underline-double', 'scribble-zigzag',
	'cross-out', 'bracket-pair',
	'callout-box-dark', 'callout-box-light', 'speech-bubble-left', 'speech-bubble-right', 'thought-bubble', 'label-pointer',
	'badge-burst', 'badge-circle', 'badge-ribbon', 'badge-pill',
	'frame-polaroid', 'frame-phone', 'frame-rounded-border', 'frame-corners',
	'progress-bar', 'rating-stars',
	'icon-heart', 'icon-bell', 'icon-play', 'icon-share', 'icon-location-pin', 'icon-check', 'icon-cross', 'icon-star', 'icon-comment',
] as const;
export type GraphicKind = (typeof GRAPHIC_KINDS)[number];

/** A single transparent still (PNG) for your editor: arrows, highlights, callouts, badges, frames, icons. */
export const graphicSchema = z.object({
	kind: z.enum(GRAPHIC_KINDS),
	color: zColor().describe('Main colour (stroke, icon, or label text on badges)'),
	accent: zColor().describe('Fill colour of badges, bars, stars, accents'),
	text: z.string().max(24).describe('Optional word on badges, bubbles and callouts (EN or Amharic)'),
	strokeWidth: z.number().min(6).max(60),
	value: z.number().min(0).max(5).describe('progress-bar: 0..1, rating-stars: 0..5'),
});
