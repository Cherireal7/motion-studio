import type {CSSProperties} from 'react';
import {fontStack, nearestWeight, type TypefaceId} from './typefaces';

// Named text looks ("font styles") and entrance animations ("text motions").
// Pure data + pure functions: importable by schemas and tests. Configs say e.g. "style": "outline".

export const TEXT_STYLE_IDS = [
	'headline', 'rounded', 'impact', 'condensed', 'editorial', 'elegant', 'handwritten', 'marker', 'mono',
	'outline', 'gradient', 'neon', 'shadow3d', 'highlight', 'caption', 'subtitle-bar', 'price-tag', 'amharic-serif',
] as const;
export type TextStyleId = (typeof TEXT_STYLE_IDS)[number];

export const TEXT_MOTIONS = [
	'rise', 'fade', 'pop', 'blur', 'slide-left', 'slide-right', 'drop', 'slam', 'letters', 'wave',
	'tracking', 'flip', 'mask', 'glitch', 'typewriter',
] as const;
export type TextMotion = (typeof TEXT_MOTIONS)[number];

export type TextStyleInput = {
	readonly color: string;
	readonly accent: string;
	readonly fontSize: number;
	/** Override the style's typeface ('auto'/undefined = the style's own). */
	readonly typeface?: string;
	/** Dark colour used by box styles for text on the accent (default near-black). */
	readonly ink?: string;
};

export type ResolvedTextStyle = {
	readonly typeface: TypefaceId;
	/** Line box: font, case, tracking, rotation. */
	readonly container: CSSProperties;
	/** Applied to every animated unit (word or letter): fill, stroke, shadow, gradient. */
	readonly unit: CSSProperties;
	/** Optional box drawn behind the whole line (highlight, bar, tag). */
	readonly box?: CSSProperties;
	/** Hollow-outline looks: an SVG filter the component must render once (see OutlineFilter). */
	readonly outline?: {readonly id: string; readonly radius: number; readonly color: string};
};

type Def = {
	readonly label: string;
	readonly typeface: TypefaceId;
	readonly weight: number;
	readonly build: (i: Required<Pick<TextStyleInput, 'color' | 'accent' | 'fontSize' | 'ink'>>) => {
		container?: CSSProperties; unit?: CSSProperties; box?: CSSProperties; outline?: {radius: number; color: string};
	};
};

const longShadow = (depth: number, color: string) =>
	Array.from({length: Math.max(1, Math.round(depth))}, (_, k) => `${k + 1}px ${k + 1}px 0 ${color}`).join(', ');

const DEFS: Record<TextStyleId, Def> = {
	headline: {label: 'Bold headline', typeface: 'inter', weight: 800, build: () => ({container: {letterSpacing: '-0.02em'}})},
	rounded: {label: 'Rounded friendly headline', typeface: 'poppins', weight: 800, build: () => ({container: {letterSpacing: '-0.01em'}})},
	impact: {label: 'Condensed impact (all caps)', typeface: 'bebas', weight: 400, build: () => ({container: {textTransform: 'uppercase', letterSpacing: '0.02em', lineHeight: 1}})},
	condensed: {label: 'Condensed title', typeface: 'oswald', weight: 700, build: () => ({container: {textTransform: 'uppercase', letterSpacing: '0.01em', lineHeight: 1.08}})},
	editorial: {label: 'Editorial serif', typeface: 'playfair', weight: 700, build: () => ({container: {letterSpacing: '-0.01em'}})},
	elegant: {label: 'Elegant serif italic', typeface: 'playfair', weight: 700, build: () => ({container: {fontStyle: 'italic'}})},
	handwritten: {label: 'Handwritten note', typeface: 'caveat', weight: 700, build: () => ({container: {lineHeight: 1.05}})},
	marker: {label: 'Marker pen', typeface: 'kalam', weight: 700, build: () => ({container: {rotate: '-2deg', lineHeight: 1.15}})},
	mono: {label: 'Mono / tech', typeface: 'mono', weight: 700, build: ({accent}) => ({container: {letterSpacing: '-0.02em'}, unit: {textShadow: `0 0 0.02em ${accent}`}})},
	outline: {label: 'Outline (hollow)', typeface: 'inter', weight: 800, build: ({color, fontSize}) => ({
		container: {letterSpacing: '-0.01em'},
		// A real outline (dilate minus glyph) instead of -webkit-text-stroke: stroked text shows the
		// overlapping contours inside Ethiopic and variable-font glyphs.
		outline: {radius: Math.max(1.5, Math.round(fontSize * 0.04 * 2) / 2), color},
	})},
	gradient: {label: 'Gradient fill', typeface: 'poppins', weight: 800, build: ({color, accent}) => ({
		unit: {backgroundImage: `linear-gradient(100deg, ${color}, ${accent})`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', paddingBottom: '0.08em'},
	})},
	neon: {label: 'Neon glow', typeface: 'poppins', weight: 600, build: ({accent, fontSize}) => ({
		unit: {textShadow: `0 0 ${fontSize * 0.06}px ${accent}, 0 0 ${fontSize * 0.18}px ${accent}, 0 0 ${fontSize * 0.42}px ${accent}`},
	})},
	shadow3d: {label: '3D long shadow', typeface: 'poppins', weight: 800, build: ({accent, fontSize}) => ({
		unit: {textShadow: longShadow(fontSize * 0.07, accent)},
	})},
	highlight: {label: 'Highlight box', typeface: 'inter', weight: 800, build: ({accent, ink, fontSize}) => ({
		container: {color: ink, letterSpacing: '-0.01em'},
		box: {background: accent, padding: `${fontSize * 0.12}px ${fontSize * 0.3}px`, borderRadius: fontSize * 0.12, rotate: '-1.5deg'},
	})},
	caption: {label: 'Social caption with stroke', typeface: 'poppins', weight: 800, build: ({fontSize, ink}) => ({
		unit: {WebkitTextStroke: `${Math.max(4, fontSize * 0.14)}px ${ink}`, paintOrder: 'stroke fill', textShadow: `0 ${fontSize * 0.05}px ${fontSize * 0.1}px rgba(0,0,0,0.45)`},
	})},
	'subtitle-bar': {label: 'Subtitle on a dark bar', typeface: 'inter', weight: 600, build: ({fontSize}) => ({
		box: {background: 'rgba(8,8,12,0.78)', padding: `${fontSize * 0.28}px ${fontSize * 0.55}px`, borderRadius: fontSize * 0.22},
	})},
	'price-tag': {label: 'Price tag', typeface: 'poppins', weight: 800, build: ({accent, ink, fontSize}) => ({
		container: {color: ink},
		box: {background: accent, padding: `${fontSize * 0.16}px ${fontSize * 0.5}px`, borderRadius: fontSize, rotate: '-3deg', boxShadow: `0 ${fontSize * 0.08}px ${fontSize * 0.25}px rgba(0,0,0,0.3)`},
	})},
	'amharic-serif': {label: 'Amharic serif headline', typeface: 'noto-serif-ethiopic', weight: 800, build: () => ({container: {lineHeight: 1.25}})},
};

const outlineId = (o: {radius: number; color: string}) => `ms-outline-${String(o.radius).replace('.', '_')}-${o.color.replace(/[^A-Za-z0-9]/g, '')}`;

export const TEXT_STYLE_LABELS: Record<TextStyleId, string> = Object.fromEntries(
	TEXT_STYLE_IDS.map((id) => [id, DEFS[id].label]),
) as Record<TextStyleId, string>;

/** Resolve a named style to CSS. Unknown ids fall back to `headline` (never crash a render). */
export const resolveTextStyle = (id: string | undefined, input: TextStyleInput): ResolvedTextStyle => {
	const def = DEFS[id as TextStyleId] ?? DEFS.headline;
	const typeface = (input.typeface && input.typeface !== 'auto' ? input.typeface : def.typeface) as TypefaceId;
	const ink = input.ink ?? '#101014';
	const built = def.build({color: input.color, accent: input.accent, fontSize: input.fontSize, ink});
	return {
		typeface,
		container: {
			fontFamily: fontStack(typeface), fontWeight: nearestWeight(typeface, def.weight), fontSize: input.fontSize,
			color: input.color, lineHeight: 1.12, ...built.container,
		},
		unit: built.outline ? {...built.unit, filter: `url(#${outlineId(built.outline)})`} : built.unit ?? {},
		box: built.box,
		outline: built.outline ? {...built.outline, id: outlineId(built.outline)} : undefined,
	};
};
