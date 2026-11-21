import type {ReactNode} from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Pt} from '../utils/route';

/** What a scene needs to draw things that keep their on-screen size and stand upright on the tilted plane. */
export type Cam = {readonly z: number; readonly stand: string; readonly out: number};

/**
 * Timing for a camera that rides along a route: `headF` is the (fractional) index of the route point the
 * head has reached, `out` goes 0 → 1 during the optional pull-back at the end.
 */
export const useRide = (times: number[], stopIndex: number[], duration: number, overview: boolean, ease = true) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame / fps;
	const headF = interpolate(t, times, stopIndex, {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease ? Easing.inOut(Easing.cubic) : Easing.inOut(Easing.quad)});
	const end = times[times.length - 1];
	const out = overview ? interpolate(t, [end + 0.2, duration - 0.3], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)}) : 0;
	return {t, headF, out};
};

/** Evenly spread arrival times, leaving room for the intro and (if wanted) the pull-back. */
export const spreadTimes = (count: number, duration: number, overview: boolean, given: (number | undefined)[] = []) => {
	const first = 0.8, last = duration - (overview ? 2.6 : 1.2);
	return Array.from({length: count}, (_, i) => given[i] ?? first + ((last - first) * i) / Math.max(1, count - 1));
};

export const boundsOf = (pts: Pt[]) => {
	const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
	return {cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2,
		w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys)};
};

type Props = {
	readonly worldW: number;
	readonly worldH: number;
	readonly target: Pt; // world point the camera follows
	readonly bounds: {cx: number; cy: number; w: number; h: number}; // what the pull-back should show
	readonly zoom: number;
	readonly tilt: number; // degrees
	readonly out: number; // 0 = following, 1 = overview
	readonly background: string;
	readonly anchorY?: number; // where the target sits on screen (0 top, 1 bottom)
	readonly vignette?: boolean; // dark corners (off for light backgrounds)
	readonly haze?: number; // 0..1, how much the far edge fades into the background
	readonly children: (cam: Cam) => ReactNode;
};

/**
 * A flat world on a 3D-tilted plane with a camera that glides after `target`. The camera never fully
 * rests (slow sway and breathing zoom), so a ride reads as one continuous move. Children are drawn in
 * world pixels; use `cam.stand` to make labels stand upright and divide sizes by `cam.z` to keep them
 * the same size on screen.
 */
export const FollowCamera: React.FC<Props> = ({worldW, worldH, target, bounds, zoom, tilt, out, background, anchorY = 0.56, vignette = true, haze = 1, children}) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const t = frame / fps;
	const fitZoom = Math.min(zoom, (width * 0.86) / Math.max(1, bounds.w), (height * 0.58) / Math.max(1, bounds.h));
	const intro = interpolate(t, [0, 1.4], [0.72, 1], {extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
	const z = zoom * intro * (1 - out) + fitZoom * out + 0.04 * Math.sin(t * 0.7);
	const cam = {x: target.x * (1 - out) + bounds.cx * out, y: target.y * (1 - out) + bounds.cy * out};
	const sway = 2.2 * Math.sin(t * 0.45) * (1 - out * 0.6);
	const tiltNow = tilt * (1 - out * 0.45);
	const stand = `rotateZ(${-sway}deg) rotateX(${-tiltNow}deg)`;
	return (
		<AbsoluteFill style={{background, overflow: 'hidden'}}>
			<AbsoluteFill style={{perspective: height * 1.1, perspectiveOrigin: '50% 45%'}}>
				<div style={{position: 'absolute', left: width / 2, top: height * anchorY, width: 0, height: 0, transformStyle: 'preserve-3d',
					transform: `rotateX(${tiltNow}deg) rotateZ(${sway}deg) scale(${z})`}}>
					<div style={{position: 'absolute', left: -cam.x, top: -cam.y, width: worldW, height: worldH, transformStyle: 'preserve-3d'}}>
						{children({z, stand, out})}
					</div>
				</div>
			</AbsoluteFill>
			<AbsoluteFill style={{background: `linear-gradient(180deg, ${background} 0%, ${background}ee ${(6 + tiltNow * 0.22) * haze}%, transparent ${(18 + tiltNow * 0.5) * haze}%)${vignette ? ', radial-gradient(ellipse at 50% 58%, transparent 55%, #0b0c0f88 100%)' : ''}`}} />
		</AbsoluteFill>
	);
};

/** Route drawn up to the head: glow, line (optionally dashed) and a head dot. */
export const RouteLine: React.FC<{readonly pts: Pt[]; readonly headF: number; readonly head: Pt; readonly color: string; readonly lw: number;
	readonly dashed?: boolean; readonly w: number; readonly h: number; readonly headOpacity?: number; readonly fill?: {baseline: number; id: string}}> = ({pts, headF, head, color, lw, dashed, w, h, headOpacity = 1, fill}) => {
	const drawn = [...pts.slice(0, Math.floor(headF) + 1), head];
	const d = drawn.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
	return (
		<svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
			{fill ? (
				<>
					<defs><linearGradient id={fill.id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity={0.35} /><stop offset="1" stopColor={color} stopOpacity={0} /></linearGradient></defs>
					<path d={`${d} L${head.x.toFixed(1)} ${fill.baseline} L${pts[0].x.toFixed(1)} ${fill.baseline} Z`} fill={`url(#${fill.id})`} />
				</>
			) : null}
			<path d={d} fill="none" stroke={color} strokeWidth={lw * 3.2} strokeLinecap="round" strokeLinejoin="round" opacity={0.22} />
			<path d={d} fill="none" stroke={color} strokeWidth={lw} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dashed ? `${lw * 2.4} ${lw * 2.2}` : undefined} />
			<circle cx={head.x} cy={head.y} r={lw * 1.5} fill="#fff" stroke={color} strokeWidth={lw * 0.7} opacity={headOpacity} />
		</svg>
	);
};
