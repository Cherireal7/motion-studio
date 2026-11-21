import type {ReactNode} from 'react';
import '../theme/fonts';
import {GRAPHIC_KINDS, type GraphicKind} from '../schemas/Graphic';
import {fontStack} from '../theme/typefaces';

// Hand-made vector shapes (no third-party artwork, no brand logos). All drawn on a 1080x1920
// canvas around the centre (540, 960) so stills and animations share the same geometry.

export {GRAPHIC_KINDS, type GraphicKind};

type P = {readonly color: string; readonly accent: string; readonly sw: number; readonly text: string; readonly value: number};

/** Arrow head (two strokes) at tip (x, y) pointing along (dx, dy). */
export const arrowHead = (x: number, y: number, dx: number, dy: number, size = 120) => {
	const a = Math.atan2(dy, dx);
	const pt = (off: number) => `${(x - Math.cos(a + off) * size).toFixed(1)} ${(y - Math.sin(a + off) * size).toFixed(1)}`;
	return `M${pt(0.55)} L${x} ${y} L${pt(-0.55)}`;
};

/** Stroke paths reused by the draw-on animations: [shaft, head?]. */
export const STROKES = {
	'arrow-straight-right': ['M240 960 L820 960', arrowHead(830, 960, 1, 0)],
	'arrow-straight-down': ['M540 640 L540 1260', arrowHead(540, 1270, 0, 1)],
	'arrow-curved-right': ['M240 1100 C380 760 660 760 820 940', arrowHead(826, 947, 160, 180)],
	'arrow-curved-down': ['M300 620 C760 640 800 1000 560 1280', arrowHead(554, 1287, -240, 280)],
	'arrow-hand-drawn': ['M230 1010 C330 930 420 1040 520 960 S700 900 830 950', arrowHead(838, 953, 130, 50)],
	'arrow-loop': ['M240 1080 C420 1100 600 1000 600 880 C600 780 470 780 470 880 C470 1010 700 1040 840 900', arrowHead(846, 894, 140, -140)],
	'circle-highlight': ['M780 800 C620 700 300 760 270 950 C250 1130 560 1210 760 1120 C900 1050 880 850 700 790 C640 770 560 770 500 790'],
	'underline-straight': ['M200 1000 L880 1000'],
	'underline-scribble': ['M200 1000 C380 960 560 1030 880 980 C620 1020 420 1040 260 1052'],
	'underline-double': ['M200 990 C420 970 660 975 880 992', 'M240 1040 C440 1022 640 1026 840 1042'],
	'scribble-zigzag': ['M200 960 L290 1010 L380 950 L470 1010 L560 950 L650 1010 L740 950 L830 1010 L880 975'],
	'cross-out': ['M250 700 C420 860 640 1060 830 1230', 'M820 690 C660 860 440 1070 260 1220'],
} as const;

const star = (cx: number, cy: number, r: number) =>
	'M' + Array.from({length: 10}, (_, i) => {
		const a = -Math.PI / 2 + (i * Math.PI) / 5;
		const rr = i % 2 ? r * 0.42 : r;
		return `${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`;
	}).join(' L') + ' Z';

const burst = (cx: number, cy: number, r: number, points = 16) =>
	'M' + Array.from({length: points * 2}, (_, i) => {
		const a = (i * Math.PI) / points;
		const rr = i % 2 ? r * 0.84 : r;
		return `${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`;
	}).join(' L') + ' Z';

/** Icons on a 100x100 box. `fill` = filled shapes, `stroke` = line icons. */
export const ICONS: Record<string, {readonly fill?: string; readonly stroke?: string; readonly rule?: 'evenodd'}> = {
	heart: {fill: 'M50 88 C20 64 8 47 8 31 C8 17 19 8 31 8 C39 8 46 12 50 20 C54 12 61 8 69 8 C81 8 92 17 92 31 C92 47 80 64 50 88 Z'},
	bell: {fill: 'M50 8 a6 6 0 0 1 6 6 v1 C68 19 76 29 76 43 L76 58 L86 72 L14 72 L24 58 L24 43 C24 29 32 19 44 15 v-1 a6 6 0 0 1 6 -6 Z M39 79 L61 79 a11 11 0 0 1 -22 0 Z'},
	play: {fill: 'M50 4 a46 46 0 1 0 0.01 0 Z M40 29 L74 50 L40 71 Z', rule: 'evenodd'},
	share: {fill: 'M14 84 C14 56 32 40 58 38 L58 18 L92 48 L58 78 L58 58 C40 58 26 66 14 84 Z'},
	'location-pin': {fill: 'M50 5 C30 5 15 20 15 40 C15 63 50 95 50 95 C50 95 85 63 85 40 C85 20 70 5 50 5 Z M50 27 a13 13 0 1 0 0.01 0 Z', rule: 'evenodd'},
	check: {stroke: 'M16 54 L40 77 L86 25'},
	cross: {stroke: 'M22 22 L78 78 M78 22 L22 78'},
	star: {fill: star(50, 52, 46)},
	comment: {fill: 'M18 14 h64 a10 10 0 0 1 10 10 v38 a10 10 0 0 1 -10 10 h-34 l-20 17 v-17 h-10 a10 10 0 0 1 -10 -10 v-38 a10 10 0 0 1 10 -10 Z'},
};

export const Icon: React.FC<{readonly name: string; readonly size: number; readonly color: string; readonly strokeWidth?: number}> = ({name, size, color, strokeWidth = 13}) => {
	const ic = ICONS[name] ?? ICONS.star;
	return (
		<svg width={size} height={size} viewBox="0 0 100 100" style={{display: 'block', overflow: 'visible'}}>
			{ic.fill ? <path d={ic.fill} fill={color} fillRule={ic.rule} /> : null}
			{ic.stroke ? <path d={ic.stroke} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" /> : null}
		</svg>
	);
};

const stroked = (paths: readonly string[], color: string, sw: number) =>
	paths.map((d) => <path key={d} d={d} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />);

const label = (text: string, x: number, y: number, size: number, fill: string, rotate = 0): ReactNode =>
	text ? (
		<text x={x} y={y} fontFamily={fontStack('poppins')} fontWeight={800} fontSize={size} fill={fill} textAnchor="middle"
			dominantBaseline="central" transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}>{text}</text>
	) : null;

const SHADOW = 'drop-shadow(0 12px 28px rgba(0,0,0,0.35))';
const fitLabel = (text: string, max: number, room: number) => Math.min(max, (room / Math.max(1, Array.from(text).length)) * 1.45);

const DRAW: Record<GraphicKind, (p: P) => ReactNode> = {
	'arrow-straight-right': (p) => stroked(STROKES['arrow-straight-right'], p.color, p.sw),
	'arrow-straight-down': (p) => stroked(STROKES['arrow-straight-down'], p.color, p.sw),
	'arrow-curved-right': (p) => stroked(STROKES['arrow-curved-right'], p.color, p.sw),
	'arrow-curved-down': (p) => stroked(STROKES['arrow-curved-down'], p.color, p.sw),
	'arrow-hand-drawn': (p) => stroked(STROKES['arrow-hand-drawn'], p.color, p.sw),
	'arrow-loop': (p) => stroked(STROKES['arrow-loop'], p.color, p.sw),
	'circle-highlight': (p) => stroked(STROKES['circle-highlight'], p.color, p.sw),
	'ellipse-wide': (p) => <ellipse cx={540} cy={960} rx={400} ry={130} fill="none" stroke={p.color} strokeWidth={p.sw} transform="rotate(-4 540 960)" />,
	'underline-straight': (p) => stroked(STROKES['underline-straight'], p.color, p.sw),
	'underline-scribble': (p) => stroked(STROKES['underline-scribble'], p.color, p.sw),
	'underline-double': (p) => stroked(STROKES['underline-double'], p.color, p.sw),
	'scribble-zigzag': (p) => stroked(STROKES['scribble-zigzag'], p.color, p.sw),
	'cross-out': (p) => stroked(STROKES['cross-out'], p.color, p.sw),
	'bracket-pair': (p) => stroked(['M300 720 L220 720 L220 1200 L300 1200', 'M780 720 L860 720 L860 1200 L780 1200'], p.color, p.sw),
	'callout-box-dark': (p) => (
		<g style={{filter: SHADOW}}>
			<rect x={180} y={820} width={720} height={280} rx={36} fill="rgba(12,12,18,0.88)" />
			<rect x={180} y={820} width={18} height={280} rx={9} fill={p.accent} />
			{label(p.text, 548, 960, fitLabel(p.text, 96, 620), p.color)}
		</g>
	),
	'callout-box-light': (p) => (
		<g style={{filter: SHADOW}}>
			<rect x={180} y={820} width={720} height={280} rx={36} fill="#FFFFFF" />
			<rect x={180} y={820} width={18} height={280} rx={9} fill={p.accent} />
			{label(p.text, 548, 960, fitLabel(p.text, 96, 620), '#101014')}
		</g>
	),
	'speech-bubble-left': (p) => (
		<g style={{filter: SHADOW}}>
			<path d="M230 760 h620 a50 50 0 0 1 50 50 v260 a50 50 0 0 1 -50 50 h-430 l-150 130 l30 -130 h-70 a50 50 0 0 1 -50 -50 v-260 a50 50 0 0 1 50 -50 Z" fill={p.color} />
			{label(p.text, 540, 940, fitLabel(p.text, 110, 620), '#101014')}
		</g>
	),
	'speech-bubble-right': (p) => (
		<g style={{filter: SHADOW}}>
			<path d="M850 760 h-620 a50 50 0 0 0 -50 50 v260 a50 50 0 0 0 50 50 h430 l150 130 l-30 -130 h70 a50 50 0 0 0 50 -50 v-260 a50 50 0 0 0 -50 -50 Z" fill={p.color} />
			{label(p.text, 540, 940, fitLabel(p.text, 110, 620), '#101014')}
		</g>
	),
	'thought-bubble': (p) => (
		<g style={{filter: SHADOW}} fill={p.color}>
			<ellipse cx={560} cy={900} rx={340} ry={200} />
			<circle cx={300} cy={1150} r={52} />
			<circle cx={220} cy={1250} r={28} />
			{label(p.text, 560, 900, fitLabel(p.text, 100, 560), '#101014')}
		</g>
	),
	'label-pointer': (p) => (
		<g>
			<path d="M300 1240 L460 1040 L560 1040" fill="none" stroke={p.color} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
			<circle cx={300} cy={1240} r={22} fill={p.accent} stroke={p.color} strokeWidth={8} />
			<rect x={520} y={970} width={400} height={140} rx={28} fill="rgba(12,12,18,0.88)" stroke={p.color} strokeWidth={6} />
			{label(p.text, 720, 1040, fitLabel(p.text, 64, 340), p.color)}
		</g>
	),
	'badge-burst': (p) => (
		<g style={{filter: SHADOW}} transform="rotate(-8 540 960)">
			<path d={burst(540, 960, 330)} fill={p.accent} stroke="#FFFFFF" strokeWidth={16} strokeLinejoin="round" />
			{label(p.text, 540, 960, fitLabel(p.text, 190, 480), p.color)}
		</g>
	),
	'badge-circle': (p) => (
		<g style={{filter: SHADOW}} transform="rotate(-8 540 960)">
			<circle cx={540} cy={960} r={300} fill={p.accent} stroke="#FFFFFF" strokeWidth={16} />
			<circle cx={540} cy={960} r={258} fill="none" stroke={p.color} strokeWidth={6} strokeDasharray="4 18" strokeLinecap="round" />
			{label(p.text, 540, 960, fitLabel(p.text, 180, 440), p.color)}
		</g>
	),
	'badge-ribbon': (p) => (
		<g style={{filter: SHADOW}} transform="rotate(-5 540 960)">
			<path d="M130 860 L950 860 L880 960 L950 1060 L130 1060 L200 960 Z" fill={p.accent} stroke="#FFFFFF" strokeWidth={14} strokeLinejoin="round" />
			{label(p.text, 540, 960, fitLabel(p.text, 130, 560), p.color)}
		</g>
	),
	'badge-pill': (p) => (
		<g style={{filter: SHADOW}}>
			<rect x={220} y={870} width={640} height={180} rx={90} fill={p.accent} stroke="#FFFFFF" strokeWidth={14} />
			{p.text.toUpperCase() === 'LIVE' ? <circle cx={330} cy={960} r={26} fill={p.color} /> : null}
			{label(p.text, p.text.toUpperCase() === 'LIVE' ? 580 : 540, 962, fitLabel(p.text, 120, 460), p.color)}
		</g>
	),
	'frame-polaroid': () => (
		<g style={{filter: SHADOW}} transform="rotate(-3 540 960)">
			<path d="M140 440 h800 a14 14 0 0 1 14 14 v1012 a14 14 0 0 1 -14 14 h-800 a14 14 0 0 1 -14 -14 v-1012 a14 14 0 0 1 14 -14 Z M190 500 v720 h700 v-720 Z" fill="#FAFAF7" fillRule="evenodd" />
		</g>
	),
	'frame-phone': () => (
		<g style={{filter: SHADOW}}>
			<path d="M280 250 h520 a100 100 0 0 1 100 100 v1220 a100 100 0 0 1 -100 100 h-520 a100 100 0 0 1 -100 -100 v-1220 a100 100 0 0 1 100 -100 Z M286 278 a78 78 0 0 0 -78 78 v1208 a78 78 0 0 0 78 78 h508 a78 78 0 0 0 78 -78 v-1208 a78 78 0 0 0 -78 -78 Z" fill="#15151A" fillRule="evenodd" />
			<rect x={450} y={300} width={180} height={44} rx={22} fill="#15151A" />
		</g>
	),
	'frame-rounded-border': (p) => <rect x={60} y={60} width={960} height={1800} rx={64} fill="none" stroke={p.color} strokeWidth={p.sw * 0.7} />,
	'frame-corners': (p) => stroked([
		'M90 290 L90 110 L270 110', 'M810 110 L990 110 L990 290', 'M990 1630 L990 1810 L810 1810', 'M270 1810 L90 1810 L90 1630',
	], p.color, p.sw * 0.7),
	'progress-bar': (p) => {
		const v = Math.max(0, Math.min(1, p.value));
		return (
			<g>
				<rect x={140} y={930} width={800} height={60} rx={30} fill="rgba(255,255,255,0.28)" />
				<rect x={140} y={930} width={Math.max(60, 800 * v)} height={60} rx={30} fill={p.accent} />
			</g>
		);
	},
	'rating-stars': (p) => {
		const n = Math.round(Math.max(0, Math.min(5, p.value)));
		return (
			<g>
				{[0, 1, 2, 3, 4].map((i) => (
					<path key={i} d={star(220 + i * 160, 960, 70)} fill={i < n ? p.accent : 'none'} stroke={p.accent} strokeWidth={8} strokeLinejoin="round" />
				))}
			</g>
		);
	},
	'icon-heart': (p) => iconAt('heart', p),
	'icon-bell': (p) => iconAt('bell', p),
	'icon-play': (p) => iconAt('play', p),
	'icon-share': (p) => iconAt('share', p),
	'icon-location-pin': (p) => iconAt('location-pin', p),
	'icon-check': (p) => iconAt('check', p),
	'icon-cross': (p) => iconAt('cross', p),
	'icon-star': (p) => iconAt('star', p),
	'icon-comment': (p) => iconAt('comment', p),
};

function iconAt(name: string, p: P): ReactNode {
	const ic = ICONS[name];
	return (
		<g transform="translate(290 710) scale(5)">
			{ic.fill ? <path d={ic.fill} fill={p.color} fillRule={ic.rule} /> : null}
			{ic.stroke ? <path d={ic.stroke} fill="none" stroke={p.color} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" /> : null}
		</g>
	);
}

/** One static graphic on the full 1080x1920 canvas (scales with the composition). */
export const GraphicShape: React.FC<{
	readonly kind: string; readonly color: string; readonly accent: string; readonly strokeWidth?: number;
	readonly text?: string; readonly value?: number;
}> = ({kind, color, accent, strokeWidth = 22, text = '', value = 0.5}) => {
	const draw = DRAW[kind as GraphicKind] ?? DRAW['icon-star'];
	return (
		<svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
			{draw({color, accent, sw: strokeWidth, text, value})}
		</svg>
	);
};
