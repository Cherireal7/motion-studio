import {zColor} from '@remotion/zod-types';
import {z} from 'zod';
import {TEXT_MOTIONS, TEXT_STYLE_IDS} from '../theme/textStyles';
import {TYPEFACE_IDS} from '../theme/typefaces';

export const TEXT_OVERLAY_KINDS = [
	'title', 'subtitle', 'quote', 'callout', 'chapter', 'stat', 'list', 'cta', 'price', 'stamp', 'handle',
] as const;
export type TextOverlayKind = (typeof TEXT_OVERLAY_KINDS)[number];

/**
 * One transparent text overlay (ProRes 4444) for your editor. `kind` = what it is (text type),
 * `style` = how it looks (font style), `typeface` = which font, `motion` = how it enters.
 */
export const textOverlaySchema = z.object({
	kind: z.enum(TEXT_OVERLAY_KINDS),
	text: z.string().min(1).max(140).describe('Main line (title, quote, label, price, handle...)'),
	secondary: z.string().max(100).describe('Second line: subtitle, quote author, chapter number, old price, date, button hint'),
	items: z.array(z.string().min(1).max(60)).max(6).describe('Bullet list items (kind "list")'),
	value: z.number().min(0).max(1_000_000_000).describe('Number to count up to (kind "stat")'),
	prefix: z.string().max(6),
	suffix: z.string().max(8),
	style: z.enum(TEXT_STYLE_IDS),
	typeface: z.enum(['auto', ...TYPEFACE_IDS]).describe('"auto" = the typeface of the style'),
	motion: z.enum(TEXT_MOTIONS),
	position: z.enum(['top', 'center', 'bottom']),
	align: z.enum(['left', 'center', 'right']),
	color: zColor(),
	accent: zColor(),
	panel: zColor().describe('Background of boxes (callout, handle, list bullets)'),
	size: z.number().min(0.5).max(2).describe('Scale of the text, 1 = default'),
	seconds: z.number().min(1.5).max(15),
});
