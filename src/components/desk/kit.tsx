import {createContext, useContext} from 'react';
import type {CSSProperties, ReactNode} from 'react';
import {Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {DeskSticker} from '../../schemas/DeskStory';
import {TYPEFACES} from '../../theme/typefaces';
import {DESK_AT} from '../../utils/desk';
import {EditCredit} from '../EditCredit';
import {has} from '../minimal/textures';

// Shared pieces of the DeskStory world: the context every tile reads, depth layers, paper sheets, pictures
// with placeholders, stickers, handwritten notes and the drawn frames for screenshots.

export type Desk = {
	/** frame size in pixels: one world unit is one frame pixel at zoom 1 */
	readonly W: number;
	readonly H: number;
	/** 1 % of the shorter frame side */
	readonly u: number;
	readonly land: boolean;
	/** CSS perspective of the world, in pixels */
	readonly P: number;
	readonly accent: string;
	readonly stamp: string;
	readonly line: string;
	/** the user's own portrait, shown small beside the editor credit */
	readonly face?: string;
};
const DeskContext = createContext<Desk | null>(null);
export const DeskProvider = DeskContext.Provider;
export const useDesk = (): Desk => {
	const d = useContext(DeskContext);
	if (!d) throw new Error('DeskStory parts must be rendered inside <DeskProvider>');
	return d;
};

export const INK = '#16150F', SHEET = '#EFEAE0', CARD = '#FBF8F0', NIGHT = '#0D0D10', CREAM = '#F4F1E8';
export const F = {display: TYPEFACES.bebas.stack, cond: TYPEFACES.oswald.stack, serif: TYPEFACES.playfair.stack, hand: TYPEFACES.caveat.stack, marker: TYPEFACES.kalam.stack,
	mono: TYPEFACES.mono.stack, sans: TYPEFACES.inter.stack};
export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
/** Every element between the world and a `Depth` layer needs this, or the layer is flattened onto its parent. */
export const P3D: CSSProperties = {transformStyle: 'preserve-3d'};

/** Seconds on the video clock (all DeskStory times are absolute) and a spring that starts at second `at`. */
export const useClock = () => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return {t: frame / fps, frame, fps, pop: (at: number, damping = 14, stiffness = 150) => spring({frame: frame - Math.round(at * fps), fps, config: {damping, stiffness}})};
};

/**
 * Rough width of a text in em, for fitting headings. `per` = the average width of one letter: 0.39 for the
 * condensed display face (the default), about 0.5 for the serif, 0.6 for the heavy sans. Ethiopic glyphs are
 * wider than Latin ones; spaces and small punctuation count half.
 */
export const emsOf = (text: string, per = 0.39) => Array.from(text).reduce((n, ch) => n + (/[ሀ-᎟ⶀ-⷟]/u.test(ch) ? 0.92 : /[\s.,:;!'’|·]/.test(ch) ? per * 0.5 : per), 0);
export const fitSize = (text: string, maxW: number, preferred: number, per = 0.39) => Math.min(preferred, maxW / Math.max(1.2, emsOf(text, per)));
/** Splits words into `lines` lines of nearly equal width, keeping their order (big overlay words read best in balanced lines). */
export const balanceLines = (words: readonly string[], lines: number): string[][] => {
	const n = words.length;
	if (lines <= 1 || n <= 1) return [words.slice()];
	const w = words.map((x) => emsOf(x) + 0.2);
	const span = (a: number, b: number) => w.slice(a, b).reduce((sum, v) => sum + v, 0);
	let best: number[] = [], widest = Infinity;
	const cut = (start: number, left: number, cuts: number[], max: number) => {
		if (left === 0) {
			const m = Math.max(max, span(start, n));
			if (m < widest) {
				widest = m;
				best = cuts;
			}
			return;
		}
		for (let i = start + 1; i <= n - left; i++) cut(i, left - 1, [...cuts, i], Math.max(max, span(start, i)));
	};
	cut(0, Math.min(lines, n) - 1, [], 0);
	return [...best, n].map((end, k, all) => words.slice(k === 0 ? 0 : all[k - 1], end));
};

/**
 * A layer lifted `z` pixels off the paper towards the camera. With the camera's lean and travel this is what
 * gives real parallax. Rules: a layer is a leaf (opacity, filters, clipping and blend modes are fine INSIDE
 * it, never on an element between the world and the layer), and layers that overlap need different `z`.
 * `fit` scales the layer back to its drawn size (things nearer the camera look bigger otherwise).
 */
export const Depth: React.FC<{readonly z: number; readonly fit?: boolean; readonly keep3d?: boolean; readonly style?: CSSProperties; readonly children?: ReactNode}> = ({z, fit, keep3d, style, children}) => {
	const {P} = useDesk();
	return <div style={{position: 'absolute', transform: `translateZ(${z}px)${fit ? ` scale(${((P - z) / P).toFixed(5)})` : ''}`, ...(keep3d ? P3D : null), ...style}}>{children}</div>;
};

const TEX = {light: 'textures/paper-rough-light.png', dark: 'textures/paper-rough-dark.png'} as const;
/**
 * Paper texture over a box of any size: the texture image repeats in cells that are mirrored against their
 * neighbours, so there are no seams and long sheets are not stretched. `ox`/`oy` shift the cell grid (the
 * desk uses them to keep the texture fixed to the world while its window follows the camera).
 */
export const TexFill: React.FC<{readonly w: number; readonly h: number; readonly kind?: 'light' | 'dark'; readonly opacity?: number; readonly ox?: number; readonly oy?: number}> = ({w, h, kind = 'light', opacity = 1, ox = 0, oy = 0}) => {
	const {u} = useDesk();
	if (!has(TEX[kind])) return null;
	const cw = u * 100, ch = (cw * 1280) / 720;
	const i0 = Math.floor(ox / cw), i1 = Math.floor((ox + w) / cw), j0 = Math.floor(oy / ch), j1 = Math.floor((oy + h) / ch);
	const cells: ReactNode[] = [];
	for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) cells.push(
		<Img key={`${i}-${j}`} src={staticFile(TEX[kind])} style={{position: 'absolute', left: i * cw - ox, top: j * ch - oy, width: cw + 1, height: ch + 1, scale: `${i % 2 === 0 ? 1 : -1} ${j % 2 === 0 ? 1 : -1}`}} />,
	);
	return <div style={{position: 'absolute', inset: 0, overflow: 'hidden', mixBlendMode: kind === 'dark' ? 'screen' : 'multiply', opacity, pointerEvents: 'none'}}>{cells}</div>;
};

export type Pattern = 'plain' | 'grid' | 'ruled' | 'dots';
const patternStyle = (pattern: Pattern, u: number, dark: boolean): CSSProperties => {
	const ink = dark ? '#F4F1E81f' : '#27496d24';
	if (pattern === 'grid') return {backgroundImage: `linear-gradient(${ink} ${u * 0.17}px, transparent ${u * 0.17}px), linear-gradient(90deg, ${ink} ${u * 0.17}px, transparent ${u * 0.17}px)`, backgroundSize: `${u * 4.6}px ${u * 4.6}px`};
	if (pattern === 'ruled') return {backgroundImage: `linear-gradient(${ink} ${u * 0.2}px, transparent ${u * 0.2}px)`, backgroundSize: `100% ${u * 6.4}px`};
	if (pattern === 'dots') return {backgroundImage: `radial-gradient(${dark ? '#F4F1E838' : '#16150F38'} ${u * 0.26}px, transparent ${u * 0.36}px)`, backgroundSize: `${u * 4.2}px ${u * 4.2}px`};
	return {};
};

/** The sheet of paper a tile is drawn on: colour, optional printed pattern, texture and a shadow on the desk. A leaf. */
export const Sheet: React.FC<{readonly w: number; readonly h: number; readonly tone?: 'light' | 'dark'; readonly pattern?: Pattern}> = ({w, h, tone = 'light', pattern = 'plain'}) => {
	const {u} = useDesk();
	const dark = tone === 'dark';
	return (
		<div style={{position: 'absolute', left: 0, top: 0, width: w, height: h, backgroundColor: dark ? NIGHT : SHEET, boxShadow: `0 ${u * 1.4}px ${u * 5}px #0007, 0 0 0 ${u * 0.12}px #0002`, overflow: 'hidden', isolation: 'isolate'}}>
			<div style={{position: 'absolute', inset: 0, ...patternStyle(pattern, u, dark)}} />
			{pattern === 'ruled' ? <div style={{position: 'absolute', top: 0, bottom: 0, left: u * 12, width: u * 0.24, background: '#B3261E55'}} /> : null}
			<TexFill w={w} h={h} kind={dark ? 'dark' : 'light'} opacity={dark ? 0.9 : 1} />
			<div style={{position: 'absolute', inset: 0, boxShadow: `inset 0 0 ${u * 9}px ${dark ? '#000a' : '#5a472114'}`}} />
		</div>
	);
};

/** Drawn stand-in for a missing picture: it fills its parent. */
export const Placeholder: React.FC<{readonly label: string; readonly tone?: 'light' | 'dark'}> = ({label, tone = 'light'}) => {
	const {u} = useDesk();
	const dark = tone === 'dark';
	return (
		<div style={{position: 'absolute', inset: 0, background: dark ? '#3b3a35' : '#d9d2c2', backgroundImage: `repeating-linear-gradient(135deg, ${dark ? '#ffffff0d' : '#00000010'} 0 ${u * 0.5}px, transparent ${u * 0.5}px ${u * 3}px)`,
			display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', border: `${u * 0.3}px dashed ${dark ? '#8f8b7f' : '#a59e8c'}`}}>
			<div style={{fontFamily: F.cond, fontWeight: 600, fontSize: u * 3, letterSpacing: '0.12em', textTransform: 'uppercase', color: dark ? '#cfcabb' : '#7d7768', textAlign: 'center', padding: u}}>{label}</div>
		</div>
	);
};

/** A picture that covers its parent, or the placeholder when the file is missing. */
export const Pic: React.FC<{readonly src?: string; readonly label: string; readonly focus?: string; readonly filter?: string; readonly style?: CSSProperties; readonly tone?: 'light' | 'dark'}> = ({src, label, focus = '50% 30%', filter, style, tone}) =>
	has(src) ? <Img src={staticFile(src as string)} style={{position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: focus, filter, ...style}} /> : <Placeholder label={label} tone={tone} />;

const hex = (c: string) => {
	const m = /^#?([0-9a-f]{6})/i.exec(c.length === 4 ? `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}` : c);
	const n = m ? parseInt(m[1], 16) : 0xb3261e;
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255);
};

/**
 * SVG filters for the picture treatments. They work on the picture's own pixels and keep its alpha, so a
 * cut-out subject and the plate behind it get exactly the same look. Render once, anywhere in the page.
 */
export const DeskFilters: React.FC<{readonly tint: string}> = ({tint}) => {
	const [r, g, b] = hex(tint);
	const grain = (id: string, amount: number, duo: boolean) => (
		<filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
			{duo ? (
				<>
					<feColorMatrix in="SourceGraphic" type="matrix" values="0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0 0 0 1 0" result="lum" />
					<feComponentTransfer in="lum" result="src">
						<feFuncR type="table" tableValues={`${(r * 0.55).toFixed(3)} ${r.toFixed(3)} 0.953`} />
						<feFuncG type="table" tableValues={`${(g * 0.55).toFixed(3)} ${g.toFixed(3)} 0.925`} />
						<feFuncB type="table" tableValues={`${(b * 0.55).toFixed(3)} ${b.toFixed(3)} 0.84`} />
					</feComponentTransfer>
				</>
			) : <feOffset in="SourceGraphic" dx="0" dy="0" result="src" />}
			<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="noise" />
			<feColorMatrix in="noise" type="matrix" values="0.6 0.6 0.6 0 -0.4  0.6 0.6 0.6 0 -0.4  0.6 0.6 0.6 0 -0.4  0 0 0 0 1" result="speck" />
			<feBlend in="speck" in2="src" mode="overlay" result="mixed" />
			<feComposite in="mixed" in2="src" operator="in" result="cut" />
			<feComposite in="cut" in2="src" operator="arithmetic" k1="0" k2={amount} k3={1 - amount} k4="0" />
		</filter>
	);
	return (
		<svg width="0" height="0" style={{position: 'absolute'}} aria-hidden>
			<defs>
				{grain('desk-grain', 0.5, false)}
				{grain('desk-grain-strong', 0.7, false)}
				{grain('desk-duotone', 0.6, true)}
				{/* a slight wobble, so drawn lines look made by hand */}
				<filter id="desk-rough" x="-5%" y="-5%" width="110%" height="110%">
					<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="warp" />
					<feDisplacementMap in="SourceGraphic" in2="warp" scale="5" xChannelSelector="R" yChannelSelector="G" />
				</filter>
			</defs>
		</svg>
	);
};
/** CSS filter for a picture treatment (needs `<DeskFilters>` in the page). `plain` leaves the picture alone. */
export const treatmentFilter = (treatment: string | undefined): string | undefined =>
	treatment === 'mono' ? 'grayscale(1) contrast(1.26) brightness(0.97) url(#desk-grain-strong)'
		: treatment === 'duotone' ? 'contrast(1.15) url(#desk-duotone)'
			: treatment === 'grain' ? 'contrast(1.08) saturate(0.92) url(#desk-grain)' : undefined;

/** A strip of masking tape. */
export const Tape: React.FC<{readonly w?: number; readonly rot?: number; readonly style?: CSSProperties}> = ({w = 11, rot = 0, style}) => {
	const {u} = useDesk();
	return <div style={{position: 'absolute', width: u * w, height: u * 3.3, background: 'linear-gradient(90deg, #e3d79f, #efe6b9 30%, #e6dba6 70%, #dccf93)', opacity: 0.86, rotate: `${rot}deg`, boxShadow: `0 ${u * 0.2}px ${u * 0.5}px #0003`, ...style}} />;
};

/** Handwritten note with a small arrow that draws itself. `arrow` says which way the arrow leaves the words. */
export const Scrawl: React.FC<{readonly text: string; readonly at: number; readonly color?: string; readonly size?: number; readonly arrow?: 'right-down' | 'left-down' | 'none'; readonly rot?: number; readonly halo?: string}> = ({text, at, color = INK, size = 4.6, arrow = 'right-down', rot = -3, halo}) => {
	const {u} = useDesk();
	const {pop} = useClock();
	const p = pop(at, 200, 140);
	if (p <= 0.001) return null;
	const svg = arrow === 'none' ? null : (
		<svg width={u * size * 1.5} height={u * size * 1.1} viewBox="0 0 70 50" style={{flexShrink: 0, scale: arrow === 'left-down' ? '-1 1' : undefined, overflow: 'visible'}}>
			<path d="M4 10 C 30 4, 52 14, 58 40" fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round" strokeDasharray={90} strokeDashoffset={90 * (1 - p)} />
			<path d="M48 32 L59 42 L64 28" fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" opacity={p} />
		</svg>
	);
	return (
		<div style={{display: 'flex', flexDirection: arrow === 'left-down' ? 'row-reverse' : 'row', alignItems: 'flex-end', gap: u * 0.6, fontFamily: F.hand, fontWeight: 700, fontSize: u * size, lineHeight: 1, color, opacity: p, rotate: `${rot}deg`,
			whiteSpace: 'nowrap', textShadow: halo ? `0 0 ${u * 1.2}px ${halo}, 0 0 ${u * 0.4}px ${halo}` : undefined, filter: halo ? `drop-shadow(0 0 ${u * 0.5}px ${halo})` : undefined}}>
			<span>{text}</span>
			{svg}
		</div>
	);
};

/**
 * A transparent cut-out that pops in above the tile and keeps wiggling. It sits high over the paper (`z`),
 * so it slides against the tile whenever the camera moves. `ox`/`oy` = pixel position of the tile view's
 * top-left corner inside the parent.
 */
export const Sticker: React.FC<{readonly s: DeskSticker; readonly at: number; readonly ox?: number; readonly oy?: number}> = ({s, at, ox = 0, oy = 0}) => {
	const d = useDesk();
	const {t, pop} = useClock();
	const p = pop(s.at ?? at + DESK_AT.sticker, 9, 170);
	if (p <= 0.001) return null;
	const w = s.w * d.W, e = d.u * 0.4;
	const wiggle = Math.sin(t * 1.9 + s.x * 9) * 2.4, bob = Math.sin(t * 1.3 + s.y * 7) * d.u * 0.5;
	const edge = s.outline === false ? '' : `drop-shadow(${e}px 0 0 #fff) drop-shadow(${-e}px 0 0 #fff) drop-shadow(0 ${e}px 0 #fff) drop-shadow(0 ${-e}px 0 #fff) `;
	return (
		<Depth z={s.z ?? 120} fit style={{left: ox + s.x * d.W, top: oy + s.y * d.H, width: 0, height: 0}}>
			<div style={{position: 'absolute', width: w, translate: `-50% calc(-50% + ${bob}px)`, rotate: `${(s.rot ?? 0) + wiggle + (1 - p) * -14}deg`, scale: interpolate(p, [0, 1], [0.3, 1]), opacity: Math.min(1, p * 3)}}>
				{has(s.src) ? <Img src={staticFile(s.src)} style={{display: 'block', width: '100%', filter: `${edge}drop-shadow(0 ${d.u * 0.9}px ${d.u * 1.3}px #0006)`}} />
					: <div style={{width: w, height: w, borderRadius: '50%', border: `${d.u * 0.4}px dashed #8d846f`, background: '#fbf8f0cc', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.hand, fontWeight: 700, fontSize: Math.min(d.u * 4, w * 0.24), color: '#6b6456', boxSizing: 'border-box'}}>sticker</div>}
			</div>
		</Depth>
	);
};

/** Title and small line on a paper strip with a hard shadow: the label of a wall item. */
export const Tag: React.FC<{readonly title: string; readonly sub?: string; readonly maxW: number; readonly size?: number; readonly rot?: number; readonly align?: 'left' | 'right'}> = ({title, sub, maxW, size = 6, rot = -1.5, align = 'left'}) => {
	const {u, stamp} = useDesk();
	const fs = fitSize(title, maxW - u * 4, u * size);
	return (
		<div style={{display: 'inline-block', maxWidth: maxW, background: CARD, border: `${u * 0.36}px solid ${INK}`, boxShadow: `${u * 0.7}px ${u * 0.7}px 0 ${INK}`, padding: `${u * 0.7}px ${u * 1.6}px ${u * 0.9}px`, rotate: `${rot}deg`, textAlign: align, boxSizing: 'border-box'}}>
			<div style={{fontFamily: F.display, fontSize: fs, lineHeight: 1, color: INK, whiteSpace: 'nowrap', letterSpacing: '0.01em'}}>{title}</div>
			{sub ? <div style={{marginTop: u * 0.4, fontFamily: F.cond, fontWeight: 600, fontSize: Math.min(u * 2.5, fs * 0.5), lineHeight: 1.15, letterSpacing: '0.06em', textTransform: 'uppercase', color: stamp, textWrap: 'balance'}}>{sub}</div> : null}
		</div>
	);
};

/** A drawn browser window around a screenshot. */
export const BrowserFrame: React.FC<{readonly w: number; readonly h: number; readonly src?: string; readonly focus?: string; readonly label: string; readonly filter?: string}> = ({w, h, src, focus, label, filter}) => {
	const {u, accent, stamp} = useDesk();
	const b = u * 0.4, bar = u * 4.4;
	return (
		<div style={{width: w, height: h, background: CARD, border: `${b}px solid ${INK}`, borderRadius: u * 1.7, boxShadow: `${u * 0.9}px ${u * 0.9}px 0 ${INK}, 0 ${u * 1.8}px ${u * 4}px #0005`, overflow: 'hidden', boxSizing: 'border-box'}}>
			<div style={{height: bar - b, borderBottom: `${b}px solid ${INK}`, display: 'flex', alignItems: 'center', gap: u * 0.8, padding: `0 ${u * 1.4}px`, boxSizing: 'border-box', background: '#EDE6D6'}}>
				{[stamp, accent, CARD].map((c, i) => <div key={i} style={{width: u * 1.3, height: u * 1.3, borderRadius: '50%', background: c, border: `${u * 0.22}px solid ${INK}`, boxSizing: 'border-box', flexShrink: 0}} />)}
				<div style={{flex: 1, height: u * 2.1, marginLeft: u, border: `${u * 0.22}px solid ${INK}`, borderRadius: u * 1.2, background: CARD, display: 'flex', alignItems: 'center', padding: `0 ${u}px`, gap: u * 0.6, boxSizing: 'border-box'}}>
					<div style={{width: u * 0.8, height: u * 0.8, borderRadius: '50%', background: INK, opacity: 0.7}} />
					<div style={{width: '38%', height: u * 0.32, background: INK, opacity: 0.45, borderRadius: u}} />
				</div>
			</div>
			<div style={{position: 'relative', width: '100%', height: h - bar - b, overflow: 'hidden'}}><Pic src={src} focus={focus ?? '50% 0%'} label={label} filter={filter} /></div>
		</div>
	);
};

/** A drawn phone around a screenshot. */
export const PhoneFrame: React.FC<{readonly w: number; readonly h: number; readonly src?: string; readonly focus?: string; readonly label: string; readonly filter?: string}> = ({w, h, src, focus, label, filter}) => {
	const {u} = useDesk();
	const pad = w * 0.045;
	return (
		<div style={{position: 'relative', width: w, height: h, background: INK, borderRadius: w * 0.15, padding: pad, boxSizing: 'border-box', boxShadow: `${u * 0.9}px ${u * 0.9}px 0 #0004, 0 ${u * 1.8}px ${u * 4}px #0006`}}>
			<div style={{position: 'relative', width: '100%', height: '100%', borderRadius: w * 0.11, overflow: 'hidden', background: CARD}}><Pic src={src} focus={focus ?? '50% 0%'} label={label} filter={filter} /></div>
			<div style={{position: 'absolute', left: '50%', top: pad + w * 0.03, width: w * 0.26, height: w * 0.055, marginLeft: -w * 0.13, borderRadius: w, background: INK}} />
			<div style={{position: 'absolute', right: -u * 0.35, top: '22%', width: u * 0.35, height: '9%', background: INK, borderRadius: u}} />
		</div>
	);
};

/** A typed index card for things that have no picture. */
export const IndexCard: React.FC<{readonly w: number; readonly h: number; readonly title: string; readonly sub?: string; readonly n: number}> = ({w, h, title, sub, n}) => {
	const {u, stamp} = useDesk();
	const fs = Math.min(h * 0.34, fitSize(title, w * 0.84, u * 13));
	return (
		<div style={{position: 'relative', width: w, height: h, background: CARD, border: `${u * 0.36}px solid ${INK}`, boxShadow: `${u * 0.9}px ${u * 0.9}px 0 ${INK}, 0 ${u * 1.8}px ${u * 4}px #0004`, boxSizing: 'border-box', overflow: 'hidden',
			backgroundImage: `linear-gradient(transparent ${h * 0.2}px, #B3261E66 ${h * 0.2}px, #B3261E66 ${h * 0.2 + u * 0.24}px, transparent ${h * 0.2 + u * 0.24}px), repeating-linear-gradient(transparent 0 ${u * 4.2}px, #27496d2b ${u * 4.2}px ${u * 4.4}px)`}}>
			<div style={{position: 'absolute', left: w * 0.06, top: h * 0.055, fontFamily: F.mono, fontWeight: 700, fontSize: u * 2.1, letterSpacing: '0.1em', color: stamp}}>№ {String(n).padStart(2, '0')}</div>
			<div style={{position: 'absolute', left: w * 0.06, right: w * 0.06, top: h * 0.26, bottom: h * 0.06, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: u * 0.9}}>
				<div style={{fontFamily: F.display, fontSize: fs, lineHeight: 0.95, color: INK, whiteSpace: 'nowrap', letterSpacing: '0.01em'}}>{title}</div>
				{sub ? <div style={{fontFamily: F.mono, fontSize: u * 2.5, lineHeight: 1.25, color: '#3d3a31', textWrap: 'balance'}}>{sub}</div> : null}
			</div>
		</div>
	);
};

/** The editor credit, with the editor's own small round portrait beside it when one is set (`creditPicture`). */
export const CreditLine: React.FC<{readonly text?: string; readonly from: number; readonly color: string; readonly size: number; readonly shadow?: string}> = ({text, from, color, size, shadow}) => {
	const {u, face} = useDesk();
	const {pop} = useClock();
	const fp = pop(from, 14, 170);
	const d = size * 2.5;
	return (
		<div style={{display: 'flex', alignItems: 'center', gap: u * 1.5}}>
			{has(face) && text !== '' && fp > 0.001 ? (
				<div style={{position: 'relative', width: d, height: d, flexShrink: 0, borderRadius: '50%', overflow: 'hidden', border: `${u * 0.4}px solid ${color}`, boxSizing: 'border-box', scale: fp, opacity: Math.min(1, fp * 2)}}>
					<Img src={staticFile(face as string)} style={{position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 32%'}} />
				</div>
			) : null}
			<EditCredit text={text} from={from} color={color} inline style={{fontSize: size, textShadow: shadow}} />
		</div>
	);
};
