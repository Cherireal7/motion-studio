import type {ReactNode} from 'react';
import {Easing, interpolate, spring, useVideoConfig} from 'remotion';
import type {DeskClusterItem} from '../../schemas/DeskStory';
import {clamp01} from '../../utils/desk';
import {CARD, CREAM, F, INK, Pic, Tape, clamp, emsOf, useDesk} from './kit';

// The small drawn animations inside cluster panels. Each one fills a stage of `w` x `h` pixels and runs on
// `s`, the seconds since the camera arrived on its panel. They start about a third of a second BEFORE the
// camera lands and have made their point within about a second, because a panel may only be on screen for
// a little over a second. Before that they show a calm starting state, so a panel that is only peeking into
// the frame still looks finished.
export type VignetteProps = {readonly w: number; readonly h: number; readonly s: number; readonly item: DeskClusterItem};

const EARLY = -0.3;
const PENCIL = '#3b3a35';
/** A spring on the vignette's own clock. */
const useLocalSpring = (s: number) => {
	const {fps} = useVideoConfig();
	return (at: number, damping = 14, stiffness = 170) => spring({frame: (s - at) * fps, fps, config: {damping, stiffness}});
};
const ramp = (s: number, from: number, to: number) => interpolate(s, [from, to], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
/** A stroke that draws itself: `q` from 0 to 1. */
const Stroke: React.FC<{readonly d: string; readonly q: number; readonly color?: string; readonly width: number; readonly dash?: string; readonly fill?: string}> = ({d, q, color = PENCIL, width, dash, fill = 'none'}) =>
	q <= 0 ? null : dash
		? <path d={d} fill={fill} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash} opacity={q} />
		: <path d={d} fill={fill} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - q} />;
const roundRect = (x: number, y: number, w: number, h: number, r: number) =>
	`M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;

/** A rubber stamp on the vignette clock. */
const LocalStamp: React.FC<{readonly text: string; readonly s: number; readonly at: number; readonly rot?: number; readonly size?: number}> = ({text, s, at, rot = -7, size = 3.6}) => {
	const {u, stamp} = useDesk();
	const p = useLocalSpring(s)(at, 11, 210);
	if (p <= 0.001) return null;
	return (
		<div style={{fontFamily: F.cond, fontWeight: 700, fontSize: u * size, letterSpacing: '0.08em', textTransform: 'uppercase', color: stamp, border: `${u * 0.42}px solid ${stamp}`, borderRadius: u * 0.9, padding: `${u * 0.4}px ${u * 1.5}px ${u * 0.6}px`,
			whiteSpace: 'nowrap', rotate: `${rot}deg`, scale: interpolate(p, [0, 1], [1.9, 1]), opacity: Math.min(1, p * 1.5), background: '#f6f1e4', boxShadow: `0 ${u * 0.4}px ${u * 1.2}px #0003`}}>{text}</div>
	);
};

/** Lines of one language turn into another, word by word, as a highlighter passes over them. */
export const VTranslate: React.FC<VignetteProps> = ({w, h, s, item}) => {
	const {u, accent} = useDesk();
	const pop = useLocalSpring(s);
	const from = item.from?.length ? item.from : ['Littera scripta manet,', 'verba volant.'];
	const to = item.to?.length ? item.to : ['The written word stays,', 'spoken words fly.'];
	const n = Math.max(from.length, to.length);
	const widest = Math.max(...from.map((l) => emsOf(l, 0.5)), ...to.map((l) => emsOf(l, 0.6) + l.split(/\s+/).length * 0.3));
	const fs = Math.min(u * 6.4, (w * 0.8) / widest, (h * 0.52) / (n * 1.55));
	const step = 0.42, dur = 0.55;
	const done = EARLY + (n - 1) * step + dur;
	return (
		<div style={{position: 'relative', width: w, height: h}}>
			<div style={{position: 'absolute', left: w * 0.03, top: h * 0.04, width: w * 0.94, height: h * 0.9, background: '#E9DFC6', rotate: '-1.2deg', boxShadow: `0 ${u * 0.8}px ${u * 2.4}px #0004`, overflow: 'hidden', isolation: 'isolate'}}>
				{item.picture ? <Pic src={item.picture} focus={item.focus ?? '50% 20%'} label="Old page" style={{mixBlendMode: 'multiply', opacity: 0.6, filter: 'sepia(0.5) contrast(1.05)'}} /> : null}
				<div style={{position: 'absolute', inset: u * 1.6, border: `${u * 0.18}px solid #6b5a3a88`, outline: `${u * 0.1}px solid #6b5a3a55`, outlineOffset: u * 0.5}} />
				{/* faint lines of the rest of the page, above and below */}
				{[0.1, 0.16, 0.22, 0.8, 0.86].map((y, k) => <div key={y} style={{position: 'absolute', left: '10%', width: `${k % 2 ? 62 : 80}%`, top: `${y * 100}%`, height: u * 0.22, background: '#6b5a3a', opacity: 0.22, borderRadius: u}} />)}
			</div>
			<div style={{position: 'absolute', left: 0, right: 0, top: h * 0.27, height: h * 0.5, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: fs * 0.5}}>
				{Array.from({length: n}, (_, i) => {
					const src = (from[i] ?? '').split(/\s+/).filter(Boolean), dst = (to[i] ?? '').split(/\s+/).filter(Boolean);
					const t0 = EARLY + i * step;
					const q = clamp01((s - t0) / dur);
					const shown = Math.round(q * dst.length), gone = Math.round(q * src.length);
					return (
						<div key={i} style={{display: 'flex', alignItems: 'baseline', gap: fs * 0.26, height: fs * 1.25, whiteSpace: 'nowrap', background: '#EFE6CFf0', padding: `${fs * 0.12}px ${fs * 0.4}px ${fs * 0.2}px`, boxShadow: `0 ${u * 0.3}px ${u * 0.9}px #0003`, rotate: `${i % 2 ? 0.6 : -0.8}deg`}}>
							{dst.slice(0, shown).map((word, j) => {
								const p = pop(t0 + (dur * (j + 0.5)) / dst.length, 13, 240);
								return <span key={`d${j}`} style={{display: 'inline-block', fontFamily: F.sans, fontWeight: 800, fontSize: fs * 0.92, letterSpacing: '-0.02em', color: INK, background: accent, padding: `0 ${fs * 0.14}px`, borderRadius: u * 0.4,
									scale: interpolate(p, [0, 1], [0.6, 1]), rotate: `${(1 - p) * -6}deg`}}>{word}</span>;
							})}
							{src.slice(gone).map((word, j) => <span key={`s${j}`} style={{fontFamily: F.serif, fontStyle: 'italic', fontWeight: 700, fontSize: fs, color: '#4d3d24'}}>{word}</span>)}
						</div>
					);
				})}
			</div>
			{item.stamp ? <div style={{position: 'absolute', right: w * 0.06, bottom: h * 0.07}}><LocalStamp text={item.stamp} s={s} at={done + 0.12} size={Math.min(4, (w * 0.4) / (u * Math.max(4, emsOf(item.stamp, 0.6))))} /></div> : null}
		</div>
	);
};

/** Book spines slide onto a stack; on top an open book keeps turning a page (or a taped book cover with a ribbon). */
export const VRead: React.FC<VignetteProps> = ({w, h, s, item}) => {
	const {u, accent, stamp} = useDesk();
	const pop = useLocalSpring(s);
	const books = [{c: stamp, w: 0.5, x: 0.02}, {c: '#2F3E57', w: 0.43, x: 0.06}, {c: accent, w: 0.52, x: 0}, {c: '#55634A', w: 0.38, x: 0.08}];
	const bh = h * 0.118, bottom = h * 0.95;
	// the open book
	const bx = w * 0.66, by = h * 0.36, pw = Math.min(w * 0.27, h * 0.36), ph = pw * 1.28;
	const settle = pop(EARLY + 0.1, 14, 150); // the book is there from the start and gives a small nod when the camera lands
	const loop = 1.15, turnT = s - 0.15;
	const phase = turnT < 0 ? 0 : ((turnT % loop) / loop) / 0.5; // the first half of every loop is the turn
	const theta = phase >= 1 ? Math.PI : Math.PI * (phase < 0.5 ? 2 * phase * phase : 1 - Math.pow(-2 * phase + 2, 2) / 2);
	const tipX = Math.cos(theta) * pw, lift = Math.sin(theta) * ph * 0.1;
	const page = (dir: 1 | -1) => `M0 ${-ph / 2} Q${dir * pw * 0.5} ${-ph / 2 - ph * 0.06} ${dir * pw} ${-ph / 2 + ph * 0.02} V${ph / 2 + ph * 0.02} Q${dir * pw * 0.5} ${ph / 2 - ph * 0.06} 0 ${ph / 2} Z`;
	const sway = Math.sin(s * 2.1) * 3;
	return (
		<div style={{position: 'relative', width: w, height: h}}>
			{books.map((b, k) => {
				const p = pop(EARLY + k * 0.1, 15, 140);
				if (p <= 0.001) return null;
				const bw = w * b.w;
				return (
					<div key={k} style={{position: 'absolute', left: w * (0.05 + b.x), top: bottom - (k + 1) * bh, width: bw, height: bh * 0.94, background: b.c, borderRadius: `${u * 0.5}px ${u * 1.1}px ${u * 1.1}px ${u * 0.5}px`,
						boxShadow: `0 ${u * 0.5}px ${u * 1.2}px #0005, inset 0 ${-u * 0.5}px 0 #0003`, translate: `${(1 - p) * -w * 0.7}px 0`, rotate: `${(1 - p) * -9 + [0.8, -1.2, 0.5, -0.6][k]}deg`, opacity: Math.min(1, p * 3)}}>
						<div style={{position: 'absolute', left: '8%', top: 0, bottom: 0, width: u * 0.5, background: CREAM, opacity: 0.75}} />
						<div style={{position: 'absolute', left: '12%', top: 0, bottom: 0, width: u * 0.22, background: CREAM, opacity: 0.6}} />
						<div style={{position: 'absolute', left: '26%', width: '42%', top: '42%', height: u * 0.5, background: CREAM, opacity: 0.8, borderRadius: u}} />
					</div>
				);
			})}
			{item.picture ? (
				<div style={{position: 'absolute', left: w * 0.34, top: h * 0.04, width: w * 0.62, height: h * 0.64, background: CARD, padding: u * 0.9, boxSizing: 'border-box', rotate: `${4 + (1 - settle) * 3}deg`, scale: interpolate(settle, [0, 1], [0.94, 1]), boxShadow: `0 ${u}px ${u * 3}px #0005`}}>
					<div style={{position: 'relative', width: '100%', height: '100%', overflow: 'hidden'}}><Pic src={item.picture} focus={item.focus} label="Cover" /></div>
					<Tape w={8} rot={-5} style={{left: '30%', top: -u * 1.4}} />
				</div>
			) : null}
			<svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
				{item.picture ? null : (
					<g transform={`translate(${bx} ${by}) rotate(${-5 - (1 - settle) * 3}) scale(${interpolate(settle, [0, 1], [0.94, 1])})`}>
						<path d={`M${-pw - u * 0.8} ${-ph / 2 + u * 1.2} H${pw + u * 0.8} V${ph / 2 + u * 1.4} H${-pw - u * 0.8} Z`} fill={INK} opacity={0.9} />
						{([-1, 1] as const).map((dir) => <path key={dir} d={page(dir)} fill={CARD} stroke={INK} strokeWidth={u * 0.3} strokeLinejoin="round" />)}
						{([-1, 1] as const).flatMap((dir) => [0.22, 0.34, 0.46, 0.58, 0.7].map((y, k) => (
							<line key={`${dir}-${y}`} x1={dir * pw * 0.14} x2={dir * pw * (k === 4 ? 0.56 : 0.86)} y1={-ph / 2 + ph * y} y2={-ph / 2 + ph * y + dir * ph * 0.008} stroke={INK} strokeWidth={u * 0.28} strokeLinecap="round" opacity={0.42} />
						)))}
						{phase > 0 && phase < 1 ? <path d={`M0 ${-ph / 2} L${tipX} ${-ph / 2 + ph * 0.02 - lift} L${tipX} ${ph / 2 + ph * 0.02 - lift} L0 ${ph / 2} Z`} fill={theta < Math.PI / 2 ? CARD : '#ECE5D4'} stroke={INK} strokeWidth={u * 0.3} strokeLinejoin="round" /> : null}
						<line x1={0} y1={-ph / 2} x2={0} y2={ph / 2} stroke={INK} strokeWidth={u * 0.35} />
					</g>
				)}
				{/* ribbon bookmark */}
				<path d={item.picture ? `M${w * 0.86} ${h * 0.03} q${u * 1.5 + sway} ${h * 0.4} ${-u + sway * 2} ${h * 0.78} l${u * 1.6} ${-u * 1.6} l${u * 1.6} ${u * 1.8} q${u * 2} ${-h * 0.4} ${-u * 0.4 - sway} ${-h * 0.78} Z`
					: `M${bx - u * 0.6} ${by + ph * 0.3} q${sway} ${ph * 0.28} ${-u * 2 + sway * 2} ${ph * 0.5} l${u * 1.4} ${-u * 1.2} l${u * 1.6} ${u * 1.6} q${u * 1.6} ${-ph * 0.26} ${u * 1.4 - sway} ${-ph * 0.5} Z`}
					fill={stamp} />
			</svg>
		</div>
	);
};

/** Pencil lines draw a phone or browser wireframe, then the real screen wipes in (or the blocks are coloured in). */
export const VSketch: React.FC<VignetteProps> = ({w, h, s, item}) => {
	const {u, accent, stamp} = useDesk();
	const pop = useLocalSpring(s);
	const browser = item.device === 'browser';
	const lw = u * 0.34;
	const dh = h * (browser ? 0.8 : 0.9), dw = browser ? Math.min(w * 0.82, dh * 1.5) : dh * 0.5;
	const x0 = (w - dw) / 2, y0 = (h - dh) / 2;
	const X = (v: number) => x0 + dw * v, Y = (v: number) => y0 + dh * v;
	const r = dw * (browser ? 0.03 : 0.13);
	const top = browser ? 0.1 : 0.05, pad = browser ? 0 : dw * 0.05;
	const wipe = ramp(s, 0.3, 0.62);
	const colour = ramp(s, 0.25, 0.6);
	const q = (from: number, to: number) => ramp(s, EARLY + from * 0.62, EARLY + to * 0.62); // everything is on paper about 0.4 s after the camera lands
	const parts: ReactNode = browser ? (
		<>
			<Stroke d={`M${X(0)} ${Y(0.1)} H${X(1)}`} q={q(0.25, 0.45)} width={lw} />
			{[0.035, 0.07, 0.105].map((v) => <Stroke key={v} d={`M${X(v) - u * 0.5} ${Y(0.05)} a${u * 0.5} ${u * 0.5} 0 1 0 ${u} 0 a${u * 0.5} ${u * 0.5} 0 1 0 ${-u} 0`} q={q(0.35, 0.5)} width={lw} />)}
			<Stroke d={`M${X(0.24)} ${Y(0.1)} V${Y(1)}`} q={q(0.4, 0.6)} width={lw} />
			{[0.2, 0.28, 0.36, 0.44].map((v) => <Stroke key={v} d={`M${X(0.04)} ${Y(v)} H${X(v > 0.3 ? 0.16 : 0.2)}`} q={q(0.5, 0.7)} width={lw} />)}
			<Stroke d={roundRect(X(0.29), Y(0.17), dw * 0.66, dh * 0.34, u * 0.8)} q={q(0.55, 0.85)} width={lw} />
			<Stroke d={`M${X(0.29)} ${Y(0.17)} L${X(0.95)} ${Y(0.51)} M${X(0.95)} ${Y(0.17)} L${X(0.29)} ${Y(0.51)}`} q={q(0.75, 0.95)} width={lw * 0.7} />
			{[0.29, 0.52, 0.75].map((v) => <Stroke key={v} d={roundRect(X(v), Y(0.58), dw * 0.2, dh * 0.3, u * 0.6)} q={q(0.8, 1.05)} width={lw} />)}
		</>
	) : (
		<>
			<Stroke d={`M${X(0.12)} ${Y(0.11)} H${X(0.55)}`} q={q(0.3, 0.45)} width={lw * 1.3} />
			<Stroke d={`M${X(0.76)} ${Y(0.11)} a${dw * 0.06} ${dw * 0.06} 0 1 0 ${dw * 0.12} 0 a${dw * 0.06} ${dw * 0.06} 0 1 0 ${-dw * 0.12} 0`} q={q(0.35, 0.55)} width={lw} />
			<Stroke d={roundRect(X(0.1), Y(0.19), dw * 0.8, dh * 0.3, u * 0.9)} q={q(0.45, 0.75)} width={lw} />
			<Stroke d={`M${X(0.1)} ${Y(0.19)} L${X(0.9)} ${Y(0.49)} M${X(0.9)} ${Y(0.19)} L${X(0.1)} ${Y(0.49)}`} q={q(0.65, 0.85)} width={lw * 0.7} />
			{[[0.56, 0.8], [0.62, 0.68], [0.68, 0.46]].map(([y, len]) => <Stroke key={y} d={`M${X(0.1)} ${Y(y)} H${X(0.1 + len)}`} q={q(0.75, 0.95)} width={lw} />)}
			<Stroke d={roundRect(X(0.1), Y(0.76), dw * 0.52, dh * 0.075, dh * 0.035)} q={q(0.85, 1.05)} width={lw} />
			{[0.25, 0.5, 0.75].map((v) => <Stroke key={v} d={`M${X(v) - dw * 0.04} ${Y(0.925)} a${dw * 0.04} ${dw * 0.04} 0 1 0 ${dw * 0.08} 0 a${dw * 0.04} ${dw * 0.04} 0 1 0 ${-dw * 0.08} 0`} q={q(0.95, 1.1)} width={lw} />)}
		</>
	);
	// notes in the margins: colour swatches and a type sample on the left, a measure and a tiny flow on the right
	const mx = x0 * 0.5, side = Math.min(x0 * 0.7, u * 12);
	const swatches = [INK, accent, stamp];
	const hasMargin = x0 > u * 9;
	return (
		<div style={{position: 'relative', width: w, height: h}}>
			<div style={{position: 'absolute', left: w * 0.02, top: h * 0.02, width: w * 0.96, height: h * 0.96, background: '#F6F3EA', rotate: '0.8deg', boxShadow: `0 ${u * 0.8}px ${u * 2.4}px #0003`,
				backgroundImage: `linear-gradient(#3b6ea52e ${u * 0.14}px, transparent ${u * 0.14}px), linear-gradient(90deg, #3b6ea52e ${u * 0.14}px, transparent ${u * 0.14}px)`, backgroundSize: `${u * 3.2}px ${u * 3.2}px`}} />
			{/* the screen itself: a screenshot wiping in, or the blocks being coloured */}
			<div style={{position: 'absolute', left: x0 + pad, top: Y(top) + (browser ? 0 : pad * 0.2), width: dw - pad * 2, height: (dh * (1 - top) - pad) * (item.picture ? wipe : 1), overflow: 'hidden',
				borderRadius: browser ? `0 0 ${r}px ${r}px` : `${r * 0.5}px ${r * 0.5}px ${r * 0.7}px ${r * 0.7}px`}}>
				{item.picture ? <div style={{position: 'absolute', left: 0, top: 0, width: dw - pad * 2, height: dh * (1 - top) - pad}}><Pic src={item.picture} focus={item.focus ?? '50% 0%'} label="Screen" /></div> : null}
			</div>
			<svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', filter: 'url(#desk-rough)'}}>
				{item.picture ? null : browser ? (
					<g opacity={colour}>
						<rect x={X(0.29)} y={Y(0.17)} width={dw * 0.66} height={dh * 0.34} rx={u * 0.8} fill={accent} />
						{[0.29, 0.52, 0.75].map((v, k) => <rect key={v} x={X(v)} y={Y(0.58)} width={dw * 0.2} height={dh * 0.3} rx={u * 0.6} fill={k === 1 ? stamp : '#D9D2C2'} />)}
					</g>
				) : (
					<g opacity={colour}>
						<rect x={X(0.1)} y={Y(0.19)} width={dw * 0.8} height={dh * 0.3} rx={u * 0.9} fill={accent} />
						<rect x={X(0.1)} y={Y(0.76)} width={dw * 0.52} height={dh * 0.075} rx={dh * 0.035} fill={stamp} />
					</g>
				)}
				<Stroke d={roundRect(x0, y0, dw, dh, r)} q={q(0, 0.4)} width={lw * 1.5} />
				<g opacity={item.picture ? 1 - wipe : 1}>{parts}</g>
				{hasMargin ? (
					<>
						{swatches.map((c, k) => {
							const p = pop(EARLY + 0.4 + k * 0.1, 12, 200);
							return <circle key={c + k} cx={mx - side * 0.36 + k * side * 0.36} cy={h * 0.26} r={side * 0.13 * p} fill={c} stroke={PENCIL} strokeWidth={lw * 0.7} />;
						})}
						<Stroke d={`M${mx - side * 0.5} ${h * 0.36} H${mx + side * 0.5}`} q={q(0.6, 0.8)} width={lw} />
						<text x={mx} y={h * 0.6} textAnchor="middle" fontFamily={F.serif} fontWeight={700} fontSize={side * 0.62} fill={PENCIL} opacity={q(0.6, 0.9)}>Aa</text>
						<Stroke d={`M${mx - side * 0.42} ${h * 0.68} H${mx + side * 0.42} M${mx - side * 0.42} ${h * 0.74} H${mx + side * 0.2}`} q={q(0.8, 1)} width={lw} />
						<Stroke d={`M${w - mx} ${Y(0.04)} V${Y(0.96)} M${w - mx - u} ${Y(0.04)} h${u * 2} M${w - mx - u} ${Y(0.96)} h${u * 2}`} q={q(0.5, 0.9)} width={lw * 0.8} />
						<Stroke d={`M${w - mx - u * 0.9} ${Y(0.1)} L${w - mx} ${Y(0.04)} L${w - mx + u * 0.9} ${Y(0.1)} M${w - mx - u * 0.9} ${Y(0.9)} L${w - mx} ${Y(0.96)} L${w - mx + u * 0.9} ${Y(0.9)}`} q={q(0.8, 1)} width={lw * 0.8} />
					</>
				) : null}
			</svg>
		</div>
	);
};

const KEYWORDS = /^(const|let|var|function|return|import|from|export|await|async|if|else|for|new|class)$/;
const tokens = (line: string, base: string, accent: string): {text: string; color: string}[] => {
	const out: {text: string; color: string}[] = [];
	const re = /(\/\/.*$)|(["'`][^"'`]*["'`]?)|([A-Za-z_]\w*)|(\d+(?:\.\d+)?)/g;
	let last = 0;
	for (let m = re.exec(line); m; m = re.exec(line)) {
		if (m.index > last) out.push({text: line.slice(last, m.index), color: base});
		out.push({text: m[0], color: m[1] ? '#8f8b7f' : m[2] || m[4] ? accent : KEYWORDS.test(m[0]) ? '#F08A6B' : base});
		last = m.index + m[0].length;
	}
	if (last < line.length) out.push({text: line.slice(last), color: base});
	return out;
};

/** A few lines type themselves into a small editor; a paw print can be stamped on it when they are done. */
export const VCode: React.FC<VignetteProps> = ({w, h, s, item}) => {
	const {u, accent, stamp} = useDesk();
	const pop = useLocalSpring(s);
	const lines = item.lines?.length ? item.lines : ['const idea = sketch();', 'build(idea);', 'test(idea); // twice', 'ship(idea);'];
	const cw = w * 0.92, chh = h * 0.86, bar = u * 3.6, gutter = u * 4.4;
	const longest = Math.max(12, ...lines.map((l) => l.length));
	const fs = Math.min(u * 4.8, (cw - gutter - u * 3) / (longest * 0.61), (chh - bar - u * 3) / (lines.length * 1.62));
	const rate = 58, pause = 5; // characters a second; a line break costs a few
	const typed = Math.max(0, Math.floor((s - EARLY) * rate));
	const total = lines.reduce((n, l) => n + l.length + pause, 0);
	const doneAt = EARLY + total / rate;
	let budget = typed;
	const shown = lines.map((l) => {
		const k = Math.max(0, Math.min(l.length, budget));
		budget -= l.length + pause;
		return k;
	});
	const cursorLine = Math.max(0, shown.findIndex((k, i) => k < lines[i].length));
	const active = typed < total ? cursorLine : lines.length - 1;
	const blink = typed < total || Math.floor(s * 2.6) % 2 === 0;
	const paw = pop(doneAt + 0.12, 10, 230);
	return (
		<div style={{position: 'relative', width: w, height: h}}>
			<div style={{position: 'absolute', left: (w - cw) / 2, top: (h - chh) / 2, width: cw, height: chh, background: INK, borderRadius: u * 1.6, rotate: '-1deg', boxShadow: `${u * 0.9}px ${u * 0.9}px 0 #0004, 0 ${u * 1.4}px ${u * 3.6}px #0006`, overflow: 'hidden'}}>
				<div style={{height: bar, display: 'flex', alignItems: 'center', gap: u * 0.8, padding: `0 ${u * 1.5}px`, borderBottom: `${u * 0.2}px solid #F4F1E826`}}>
					{[stamp, accent, CREAM].map((c, k) => <div key={k} style={{width: u * 1.15, height: u * 1.15, borderRadius: '50%', background: c, opacity: 0.9}} />)}
					<div style={{marginLeft: u * 1.2, width: u * 9, height: u * 0.4, background: CREAM, opacity: 0.3, borderRadius: u}} />
				</div>
				<div style={{padding: `${u * 1.4}px 0`, fontFamily: F.mono, fontSize: fs, lineHeight: 1.62}}>
					{lines.map((l, i) => {
						let left = shown[i];
						return (
							<div key={i} style={{display: 'flex', whiteSpace: 'pre'}}>
								<span style={{width: gutter, textAlign: 'right', paddingRight: u * 1.2, color: CREAM, opacity: 0.32, boxSizing: 'border-box', flexShrink: 0}}>{i + 1}</span>
								<span>
									{tokens(l, CREAM, accent).map((tk, k) => {
										const part = tk.text.slice(0, Math.max(0, left));
										left -= tk.text.length;
										return part ? <span key={k} style={{color: tk.color, fontWeight: tk.color === CREAM ? 400 : 700}}>{part}</span> : null;
									})}
									{i === active && blink && s > EARLY ? <span style={{display: 'inline-block', width: fs * 0.55, height: fs * 1.05, background: accent, verticalAlign: 'text-bottom', marginLeft: fs * 0.06}} /> : null}
								</span>
							</div>
						);
					})}
				</div>
			</div>
			{item.paw && paw > 0.001 ? (
				<svg width={u * 13} height={u * 13} viewBox="0 0 100 100" style={{position: 'absolute', right: w * 0.07, bottom: h * 0.06, rotate: '16deg', scale: interpolate(paw, [0, 1], [1.9, 1]), opacity: Math.min(0.92, paw * 1.4)}}>
					<g fill={stamp}>
						<path d="M50 48 C33 48 22 62 25 75 C28 88 41 86 50 84 C59 86 72 88 75 75 C78 62 67 48 50 48 Z" />
						<ellipse cx="22" cy="43" rx="9" ry="12" transform="rotate(-20 22 43)" />
						<ellipse cx="40" cy="25" rx="9" ry="13" transform="rotate(-6 40 25)" />
						<ellipse cx="60" cy="25" rx="9" ry="13" transform="rotate(6 60 25)" />
						<ellipse cx="78" cy="43" rx="9" ry="12" transform="rotate(20 78 43)" />
					</g>
				</svg>
			) : null}
		</div>
	);
};

/** Sticky notes pop in one by one and are joined by a drawn line; the last one gets a tick. */
export const VThink: React.FC<VignetteProps> = ({w, h, s, item}) => {
	const {u, accent, stamp} = useDesk();
	const pop = useLocalSpring(s);
	const notes = item.notes?.length ? item.notes : ['Who is it for?', 'What hurts?', 'Smallest fix', 'Ship it'];
	const n = notes.length;
	const size = Math.min((w / n) * 0.9, h * 0.56);
	const pts = notes.map((_, k) => ({x: w * ((k + 0.5) / n), y: h * (n === 1 ? 0.5 : k % 2 === 0 ? 0.36 : 0.63)}));
	const at = (k: number) => EARLY + k * 0.27;
	const colors = [accent, '#F3C3AE', '#C9DDCB', CARD];
	const tick = ramp(s, at(n - 1) + 0.25, at(n - 1) + 0.5);
	const last = pts[n - 1];
	return (
		<div style={{position: 'relative', width: w, height: h}}>
			<svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', filter: 'url(#desk-rough)'}}>
				{pts.map((c, k) => <rect key={`g${k}`} x={c.x - size * 0.46} y={c.y - size * 0.46} width={size * 0.92} height={size * 0.92} fill="none" stroke={PENCIL} strokeWidth={u * 0.24} strokeDasharray={`${u * 1.1} ${u * 1.1}`} opacity={0.32} transform={`rotate(${[-5, 4, -3, 6][k % 4]} ${c.x} ${c.y})`} />)}
				{pts.slice(0, -1).map((a, k) => {
					const b = pts[k + 1], bend = (k % 2 === 0 ? -1 : 1) * h * 0.22;
					return <Stroke key={k} d={`M${a.x} ${a.y} Q${(a.x + b.x) / 2} ${(a.y + b.y) / 2 + bend} ${b.x} ${b.y}`} q={ramp(s, at(k) + 0.12, at(k + 1) + 0.05)} width={u * 0.5} />;
				})}
			</svg>
			{notes.map((text, k) => {
				const p = pop(at(k), 11, 190);
				if (p <= 0.001) return null;
				const words = text.split(/\s+/);
				const fs = Math.min(size * 0.27, (size * 0.84) / Math.max(...words.map((x) => emsOf(x, 0.4))), (size * 0.8) / (Math.ceil(emsOf(text, 0.4) / 6.5) * 1.05));
				return (
					<div key={k} style={{position: 'absolute', left: pts[k].x - size / 2, top: pts[k].y - size / 2, width: size, height: size, background: colors[k % colors.length], rotate: `${[-5, 4, -3, 6][k % 4] + (1 - p) * 12}deg`, scale: interpolate(p, [0, 1], [0.4, 1]), opacity: Math.min(1, p * 3),
						boxShadow: `0 ${u * 0.9}px ${u * 2}px #0005`, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: size * 0.08, boxSizing: 'border-box',
						fontFamily: F.hand, fontWeight: 700, fontSize: fs, lineHeight: 1, color: INK, textWrap: 'balance'}}>
						<div style={{position: 'absolute', left: 0, right: 0, top: 0, height: '14%', background: '#0000000f'}} />
						{text}
					</div>
				);
			})}
			<svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
				<Stroke d={`M${last.x + size * 0.1} ${last.y + size * 0.26} l${size * 0.13} ${size * 0.14} l${size * 0.27} ${-size * 0.36}`} q={tick} color={stamp} width={u * 1.15} />
			</svg>
		</div>
	);
};

/** No animation: the panel's picture as a taped cut-out. */
export const VNone: React.FC<VignetteProps> = ({w, h, s, item}) => {
	const {u} = useDesk();
	const p = useLocalSpring(s)(EARLY, 15, 130);
	return (
		<div style={{position: 'relative', width: w, height: h}}>
			<div style={{position: 'absolute', left: w * 0.04, top: h * 0.05, width: w * 0.92, height: h * 0.9, background: CARD, padding: u * 1.1, boxSizing: 'border-box', rotate: `${-1.5 + (1 - p) * 4}deg`, scale: interpolate(p, [0, 1], [0.9, 1]), boxShadow: `0 ${u * 1.2}px ${u * 3.4}px #0005`}}>
				<div style={{position: 'relative', width: '100%', height: '100%', overflow: 'hidden'}}><Pic src={item.picture} focus={item.focus} label="Picture" style={{scale: 1 + 0.012 * Math.max(0, s + 1)}} /></div>
				<Tape rot={-4} style={{left: '12%', top: -u * 1.5}} />
				<Tape rot={5} style={{right: '10%', top: -u * 1.4}} />
			</div>
		</div>
	);
};

export const VIGNETTES: Record<DeskClusterItem['vignette'], React.FC<VignetteProps>> = {translate: VTranslate, read: VRead, sketch: VSketch, code: VCode, think: VThink, none: VNone};
