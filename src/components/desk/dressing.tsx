import type {ReactNode} from 'react';
import type {Camera, Doodle, Placed} from '../../utils/desk';
import {DESK, clamp01, easeInOut} from '../../utils/desk';
import {INK, TexFill, useDesk} from './kit';

// The desk itself: kraft paper with a texture that stays fixed to the world, scraps of grid and ruled paper
// poking out from under the tiles, and hand-drawn doodles in the gaps. Everything here is one flat layer.

const STROKE = {fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round'} as const;
/** Hand-drawn marks in a 100 x 100 box around the origin. `q` (0 to 1) draws the arrow; `ink` is the pen colour. */
export const DOODLES: Record<string, (q: number, ink: string) => ReactNode> = {
	arrow: (q, ink) => (
		<>
			<path d="M-46 6 C -22 -12, 12 -10, 40 0" stroke={ink} strokeWidth={4.6} {...STROKE} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp01(q * 1.4)} />
			<path d="M22 -16 L42 0 L24 18" stroke={ink} strokeWidth={4.6} {...STROKE} opacity={clamp01(q * 3 - 1.6)} />
		</>
	),
	ring: () => (
		<>
			<circle r={40} stroke="#7a4f2a" strokeWidth={6} fill="none" opacity={0.2} />
			<path d="M-38 -14 A 41 41 0 0 1 20 -36" stroke="#7a4f2a" strokeWidth={3} {...STROKE} opacity={0.26} />
			<circle r={33} fill="#7a4f2a" opacity={0.05} />
		</>
	),
	asterisk: (_q, ink) => <path d="M0 -40 V40 M-35 -20 L35 20 M-35 20 L35 -20" stroke={ink} strokeWidth={5} {...STROKE} />,
	scribble: (_q, ink) => <path d="M-44 -8 L-30 14 L-16 -14 L-2 14 L12 -14 L26 14 L42 -6" stroke={ink} strokeWidth={4.6} {...STROKE} />,
	cross: (_q, ink) => <path d="M-42 -10 l16 20 m0 -20 l-16 20 M-8 -10 l16 20 m0 -20 l-16 20 M26 -10 l16 20 m0 -20 l-16 20" stroke={ink} strokeWidth={4.4} {...STROKE} />,
	spiral: (_q, ink) => <path d="M0 0 C 9 -9, 21 0, 12 12 C 0 24, -22 12, -16 -8 C -10 -30, 24 -32, 34 -6 C 42 16, 22 38, -4 38" stroke={ink} strokeWidth={4.4} {...STROKE} />,
	ticks: (_q, ink) => <path d="M-36 -24 V24 M-18 -24 V24 M0 -24 V24 M18 -24 V24 M-44 16 L28 -18" stroke={ink} strokeWidth={4.4} {...STROKE} />,
};

/**
 * The visible part of the desk: a square window that follows the camera, with everything in it placed in
 * world coordinates. `t` draws the arrow of the move that is under way.
 */
export const DeskSurface: React.FC<{readonly cam: Camera; readonly placed: readonly Placed[]; readonly doodles: readonly Doodle[]; readonly color: string; readonly t: number}> = ({cam, placed, doodles, color, t}) => {
	const {W, H, u} = useDesk();
	const S = (Math.hypot(W, H) / (1 - DESK.dip)) * 1.3;
	const ox = cam.x - S / 2, oy = cam.y - S / 2;
	const near = doodles.filter((d) => Math.abs(d.x - cam.x) < S / 2 + d.size && Math.abs(d.y - cam.y) < S / 2 + d.size);
	const ink = '#27496d3d';
	return (
		<div style={{position: 'absolute', left: ox, top: oy, width: S, height: S, backgroundColor: color, overflow: 'hidden', isolation: 'isolate'}}>
			{near.filter((d) => d.kind === 'scrap').map((d, k) => (
				<div key={`s${k}`} style={{position: 'absolute', left: d.x - ox - d.size / 2, top: d.y - oy - d.size * 0.36, width: d.size, height: d.size * 0.72, rotate: `${d.rot}deg`, backgroundColor: '#F1ECE1', boxShadow: `0 ${u * 0.6}px ${u * 2}px #0004`,
					backgroundImage: d.pattern === 'grid' ? `linear-gradient(${ink} ${u * 0.16}px, transparent ${u * 0.16}px), linear-gradient(90deg, ${ink} ${u * 0.16}px, transparent ${u * 0.16}px)` : `linear-gradient(${ink} ${u * 0.18}px, transparent ${u * 0.18}px)`,
					backgroundSize: d.pattern === 'grid' ? `${u * 3.4}px ${u * 3.4}px` : `100% ${u * 4.6}px`}} />
			))}
			<TexFill w={S} h={S} ox={ox} oy={oy} />
			<svg width={S} height={S} viewBox={`0 0 ${S} ${S}`} style={{position: 'absolute', left: 0, top: 0, filter: 'url(#desk-rough)', opacity: 0.6}}>
				{near.filter((d) => d.kind !== 'scrap').map((d, k) => {
					const to = placed[d.move];
					const q = d.kind === 'arrow' ? easeInOut((t - (to.at - to.travel)) / Math.max(0.1, to.travel * 0.7)) : 1;
					return <g key={`d${k}`} transform={`translate(${d.x - ox} ${d.y - oy}) rotate(${d.rot}) scale(${d.size / 100})`}>{DOODLES[d.kind](q, INK)}</g>;
				})}
			</svg>
		</div>
	);
};
