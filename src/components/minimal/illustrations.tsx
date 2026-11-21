import type {CSSProperties} from 'react';
import type {IllustrationId} from '../../schemas/MinimalStory';
import {RoughFilter} from './textures';

const spiralPath = (() => {
	const pts: string[] = [];
	for (let i = 0; i <= 220; i++) {
		const a = i * 0.115;
		const r = 6 + i * 0.78;
		pts.push(`${i === 0 ? 'M' : 'L'}${(200 + r * Math.cos(a)).toFixed(1)},${(200 + r * Math.sin(a)).toFixed(1)}`);
	}
	return pts.join(' ');
})();

type Draw = (c: string, a: string) => React.ReactNode;

// All drawings live in a 400×400 box. c = main colour, a = accent.
const DRAW: Record<IllustrationId, Draw> = {
	figure: (c) => (
		<>
			<circle cx="200" cy="92" r="56" fill={c} />
			<path d="M52,400 C52,250 118,176 200,176 C282,176 348,250 348,400 Z" fill={c} />
		</>
	),
	profile: (c) => (
		<path d="M128,400 L128,318 C82,290 58,236 62,178 C68,92 140,40 220,46 C288,51 330,98 334,160 L364,226 C368,236 361,243 350,243 L336,243 L336,278 C336,303 318,315 294,312 L262,308 L262,400 Z" fill={c} />
	),
	brain: (c, a) => (
		<>
			<ellipse cx="200" cy="200" rx="150" ry="172" fill={c} />
			<g fill="none" stroke={a} strokeWidth="7" strokeLinecap="round">
				<path d="M200,40 C190,110 212,160 198,220 C188,280 208,320 200,362" />
				<path d="M150,86 C120,120 168,150 132,186 C104,214 160,244 126,286" />
				<path d="M92,170 C120,196 86,232 112,262" />
				<path d="M250,86 C282,120 232,150 268,186 C296,214 240,244 274,286" />
				<path d="M308,170 C280,196 314,232 288,262" />
			</g>
		</>
	),
	spiral: (c) => <path d={spiralPath} fill="none" stroke={c} strokeWidth="13" strokeLinecap="round" />,
	rings: (c, a) => (
		<>
			{[28, 58, 88, 118, 148, 178].map((r) => <circle key={r} cx="200" cy="200" r={r} fill="none" stroke={c} strokeWidth="2.5" />)}
			<circle cx="200" cy="200" r="9" fill={a} />
		</>
	),
	'half-circle': (c) => <path d="M200,14 A186,186 0 0 1 200,386 Z" fill={c} />,
	circle: (c) => <circle cx="200" cy="200" r="176" fill={c} />,
	mountain: (c, a) => (
		<>
			<circle cx="292" cy="96" r="34" fill={a} />
			<path d="M10,372 L146,112 L214,226 L266,156 L390,372 Z" fill={c} />
		</>
	),
	stairs: (c) => <path d="M30,372 L30,300 L115,300 L115,228 L200,228 L200,156 L285,156 L285,84 L370,84 L370,372 Z" fill={c} />,
	sprout: (c, a) => (
		<>
			<path d="M200,380 C196,300 204,250 200,180" fill="none" stroke={c} strokeWidth="14" strokeLinecap="round" />
			<path d="M200,236 C150,236 96,204 84,140 C150,136 198,170 200,236 Z" fill={c} />
			<path d="M200,190 C246,190 306,154 318,84 C246,82 202,124 200,190 Z" fill={a} />
			<path d="M96,380 L304,380" stroke={c} strokeWidth="14" strokeLinecap="round" />
		</>
	),
	door: (c, a) => (
		<>
			<path d="M96,372 L96,40 L304,40 L304,372 Z" fill="none" stroke={c} strokeWidth="14" strokeLinejoin="round" />
			<path d="M96,40 L244,84 L244,372 L96,372 Z" fill={c} />
			<circle cx="214" cy="216" r="12" fill={a} />
		</>
	),
	key: (c, a) => (
		<>
			<circle cx="112" cy="200" r="66" fill="none" stroke={c} strokeWidth="30" />
			<path d="M178,200 L372,200 M300,200 L300,258 M346,200 L346,246" fill="none" stroke={c} strokeWidth="30" strokeLinecap="round" />
			<circle cx="112" cy="200" r="14" fill={a} />
		</>
	),
	clock: (c, a) => (
		<>
			<circle cx="200" cy="200" r="168" fill="none" stroke={c} strokeWidth="18" />
			<path d="M200,200 L200,92" stroke={c} strokeWidth="16" strokeLinecap="round" />
			<path d="M200,200 L276,238" stroke={a} strokeWidth="16" strokeLinecap="round" />
			<circle cx="200" cy="200" r="14" fill={c} />
		</>
	),
	bulb: (c, a) => (
		<>
			<path d="M200,40 C122,40 76,98 76,158 C76,208 108,236 130,264 C142,280 146,296 146,312 L254,312 C254,296 258,280 270,264 C292,236 324,208 324,158 C324,98 278,40 200,40 Z" fill={c} />
			<path d="M152,338 L248,338 M164,370 L236,370" stroke={c} strokeWidth="16" strokeLinecap="round" />
			<path d="M168,176 L200,220 L232,176" fill="none" stroke={a} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
		</>
	),
	book: (c, a) => (
		<>
			<path d="M200,104 C150,70 86,66 28,84 L28,330 C86,312 150,316 200,350 Z" fill={c} />
			<path d="M200,104 C250,70 314,66 372,84 L372,330 C314,312 250,316 200,350 Z" fill={c} opacity="0.82" />
			<path d="M200,104 L200,350" stroke={a} strokeWidth="6" />
		</>
	),
};

type Props = {
	readonly id: IllustrationId;
	readonly size: number;
	readonly color: string;
	readonly accent: string;
	/** false = clean edges (small sizes read better without the rough filter). */
	readonly rough?: boolean;
	readonly flip?: boolean;
	readonly style?: CSSProperties;
};

/** Abstract illustration drawn in code, with rough edges and a noisy printed texture. */
export const Illustration: React.FC<Props> = ({id, size, color, accent, rough = true, flip = false, style}) => {
	const fid = `rough-${id}`;
	return (
		<svg viewBox="0 0 400 400" width={size} height={size} style={{overflow: 'visible', display: 'block', scale: flip ? '-1 1' : undefined, ...style}}>
			<defs>
				<RoughFilter id={fid} seed={id.length * 3 + 1} warp={id === 'rings' || id === 'spiral' ? 5 : 14} />
			</defs>
			<g filter={rough ? `url(#${fid})` : undefined}>{DRAW[id](color, accent)}</g>
		</svg>
	);
};
