// Typeface registry (pure data: importable by schemas and tests; loading happens in fonts.ts).
// Every font is SIL OFL 1.1 (see public/fonts/LICENSE-*). Latin-only faces fall back to an
// Ethiopic font per character, so Amharic and mixed lines always render.

export const TYPEFACE_IDS = [
	'inter', 'poppins', 'bebas', 'oswald', 'playfair', 'mono', 'caveat', 'kalam',
	'noto-sans-ethiopic', 'noto-serif-ethiopic', 'abyssinica',
] as const;
export type TypefaceId = (typeof TYPEFACE_IDS)[number];

export type FontFile = {readonly family: string; readonly file: string; readonly weight: string; readonly style?: 'italic'};

export type Typeface = {
	readonly label: string;
	readonly role: string;
	/** CSS font-family stack: the face, then its Ethiopic partner, then system fallbacks. */
	readonly stack: string;
	readonly weights: readonly number[];
	readonly italic?: boolean;
	/** true = the face itself has Ethiopic glyphs; false = Amharic is drawn by the fallback font. */
	readonly ethiopic: boolean;
};

const SANS_ET = "'Noto Sans Ethiopic'";
const SERIF_ET = "'Noto Serif Ethiopic'";

export const TYPEFACES: Record<TypefaceId, Typeface> = {
	inter: {label: 'Inter', role: 'Default UI sans: body, captions, headlines', stack: `Inter, ${SANS_ET}, system-ui, sans-serif`, weights: [400, 600, 800], ethiopic: false},
	poppins: {label: 'Poppins', role: 'Rounded geometric sans: friendly headlines, social captions', stack: `Poppins, ${SANS_ET}, system-ui, sans-serif`, weights: [400, 600, 800], ethiopic: false},
	bebas: {label: 'Bebas Neue', role: 'Condensed all-caps display: hooks, impact words', stack: `'Bebas Neue', 'Noto Sans Ethiopic Display', ${SANS_ET}, Impact, sans-serif`, weights: [400], ethiopic: false},
	oswald: {label: 'Oswald', role: 'Condensed sans with weights: titles, chapter markers', stack: `Oswald, ${SANS_ET}, 'Arial Narrow', sans-serif`, weights: [400, 600, 700], ethiopic: false},
	playfair: {label: 'Playfair Display', role: 'Editorial serif: quotes, story titles (700 italic available)', stack: `'Playfair Display', ${SERIF_ET}, Georgia, serif`, weights: [400, 700, 900], italic: true, ethiopic: false},
	mono: {label: 'JetBrains Mono', role: 'Monospace: tech, code, timestamps, data', stack: `'JetBrains Mono', ${SANS_ET}, Menlo, monospace`, weights: [400, 700], ethiopic: false},
	caveat: {label: 'Caveat', role: 'Handwriting: notes, annotations, arrows labels', stack: `Caveat, ${SANS_ET}, cursive`, weights: [400, 700], ethiopic: false},
	kalam: {label: 'Kalam', role: 'Marker pen: stickers, casual emphasis', stack: `Kalam, ${SANS_ET}, cursive`, weights: [400, 700], ethiopic: false},
	'noto-sans-ethiopic': {label: 'Noto Sans Ethiopic', role: 'Amharic sans (default partner of every sans face)', stack: `${SANS_ET}, Inter, system-ui, sans-serif`, weights: [400, 600, 800], ethiopic: true},
	'noto-serif-ethiopic': {label: 'Noto Serif Ethiopic', role: 'Amharic serif: editorial, stories, quotes', stack: `${SERIF_ET}, 'Playfair Display', Georgia, serif`, weights: [400, 600, 800], ethiopic: true},
	abyssinica: {label: 'Abyssinica SIL', role: 'Traditional Ethiopic calligraphic serif (one weight)', stack: `'Abyssinica SIL', 'Playfair Display', Georgia, serif`, weights: [400], ethiopic: true},
};

/** Every font file in public/fonts (loaded once in fonts.ts). */
export const FONT_FILES: readonly FontFile[] = [
	...['400', '600', '800'].flatMap((w) => [
		{family: 'Inter', file: `Inter-${w}.woff2`, weight: w},
		{family: 'Noto Sans Ethiopic', file: `NotoSansEthiopic-${w}.woff2`, weight: w},
		{family: 'Poppins', file: `Poppins-${w}.woff2`, weight: w},
		{family: 'Noto Serif Ethiopic', file: `NotoSerifEthiopic-${w}.woff2`, weight: w},
	]),
	{family: 'Bebas Neue', file: 'BebasNeue-400.woff2', weight: '400'},
	// The heavy Ethiopic cut registered at weight 400: partner for one-weight display faces (Bebas Neue).
	{family: 'Noto Sans Ethiopic Display', file: 'NotoSansEthiopic-800.woff2', weight: '400'},
	...['400', '600', '700'].map((w) => ({family: 'Oswald', file: `Oswald-${w}.woff2`, weight: w})),
	...['400', '700', '900'].map((w) => ({family: 'Playfair Display', file: `PlayfairDisplay-${w}.woff2`, weight: w})),
	{family: 'Playfair Display', file: 'PlayfairDisplay-700-italic.woff2', weight: '700', style: 'italic'},
	...['400', '700'].flatMap((w) => [
		{family: 'JetBrains Mono', file: `JetBrainsMono-${w}.woff2`, weight: w},
		{family: 'Caveat', file: `Caveat-${w}.woff2`, weight: w},
		{family: 'Kalam', file: `Kalam-${w}.woff2`, weight: w},
	]),
	{family: 'Abyssinica SIL', file: 'AbyssinicaSIL-400.woff2', weight: '400'},
];

/** Font stack for a typeface id ('auto'/unknown = the default Inter stack). */
export const fontStack = (id?: string): string => TYPEFACES[id as TypefaceId]?.stack ?? TYPEFACES.inter.stack;

/** Closest weight a typeface really has (avoids synthetic bold on one-weight display fonts). */
export const nearestWeight = (id: string | undefined, weight: number): number => {
	const ws = TYPEFACES[id as TypefaceId]?.weights ?? TYPEFACES.inter.weights;
	return ws.reduce((best, w) => (Math.abs(w - weight) < Math.abs(best - weight) ? w : best), ws[0]);
};
