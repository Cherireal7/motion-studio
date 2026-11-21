import {EditCredit} from '../components/EditCredit';
import {sfxPicker} from '../theme/sfx';
import {Audio, Video} from '@remotion/media';
import type {ReactNode} from 'react';
import {AbsoluteFill, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {CalculateMetadataFunction} from 'remotion';
import {CinematicText} from '../components/minimal/CinematicText';
import {Illustration} from '../components/minimal/illustrations';
import {EdgeFocus, PAPER, PaperBg, RoughFilter, Texture, has} from '../components/minimal/textures';
import type {PaperTone} from '../components/minimal/textures';
import {minimalStorySchema} from '../schemas/MinimalStory';
import type {CinematicLine, MinimalScene, MinimalStoryProps} from '../schemas/MinimalStory';
import {fontStack} from '../theme/typefaces';
import {useSafeArea} from '../utils/layout';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = Easing.bezier(0.22, 0.8, 0.2, 1);
const isVideo = (src: string) => /\.(mp4|mov|webm|m4v)$/i.test(src);
const OVERLAP = 0.3; // seconds a scene stays underneath while the next one slides or fades in

export const calculateMinimalMetadata: CalculateMetadataFunction<MinimalStoryProps> = ({props}) => ({
	fps: 30,
	durationInFrames: Math.round(props.duration * 30),
});

const enterOf = (s: MinimalScene) => s.enter ?? (s.type === 'aroll' ? 'cut' : 'slide');

/** Seconds (relative to the scene) at which line i appears: its own `at`, or staggered. */
const lineAt = (scene: MinimalScene, line: {at?: number}, i: number, first = 0.3, gap = 0.9) =>
	line.at === undefined ? first + i * gap : Math.max(0, line.at - scene.start);

type SceneProps<T extends MinimalScene['type']> = {readonly s: Extract<MinimalScene, {type: T}>; readonly accent: string; readonly len: number};

export const MinimalStory: React.FC<MinimalStoryProps> = (p) => {
	const {fps} = useVideoConfig();
	const scenes = [...p.scenes].sort((a, b) => a.start - b.start);
	const fr = (sec: number) => Math.round(sec * fps);
	return (
		<AbsoluteFill style={{backgroundColor: '#0B0B0D'}}>
			<ARoll src={p.aroll} />
			{scenes.map((s, i) => {
				const next = scenes[i + 1];
				const end = next ? next.start : p.duration;
				const linger = next && enterOf(next) !== 'cut' && next.type !== 'aroll' ? OVERLAP : 0;
				const len = Math.max(0.1, end - s.start);
				return (
					<Sequence key={`${s.type}-${s.start}`} from={fr(s.start)} durationInFrames={Math.max(1, fr(len + linger))} name={`${s.type} @${s.start}s`}>
						<Enter kind={i === 0 ? 'cut' : enterOf(s)}>
							<SceneView s={s} accent={p.accent} len={len} />
						</Enter>
					</Sequence>
				);
			})}
			{!has(p.aroll) && has(p.narration) ? <Audio src={staticFile(p.narration)} /> : null}
			{has(p.music) ? (
				<Audio src={staticFile(p.music)} volume={(f) => p.musicVolume * interpolate(f, [0, fps, (p.duration - 2) * fps, p.duration * fps], [0, 1, 1, 0], clamp)} />
			) : null}
			{p.sfx ? <SceneSfx scenes={scenes} /> : null}
			<Sequence from={Math.max(0, Math.round((p.duration - 3) * fps))} layout="none" name="Credit">
				<EditCredit text={p.credit} from={0.2} color={(() => { const last = scenes[scenes.length - 1]; return last && 'paper' in last && last.paper === 'light' ? '#16150F' : '#ffffff'; })()} />
			</Sequence>
		</AbsoluteFill>
	);
};

const SceneView: React.FC<{readonly s: MinimalScene; readonly accent: string; readonly len: number}> = ({s, accent, len}) => {
	switch (s.type) {
		case 'aroll': return <ARollScene s={s} accent={accent} len={len} />;
		case 'broll': return <BRollScene s={s} accent={accent} len={len} />;
		case 'painting': return <PaintingScene s={s} accent={accent} len={len} />;
		case 'line-text': return <LineTextScene s={s} accent={accent} len={len} />;
		case 'line-illustration': return <LineIllustrationScene s={s} accent={accent} len={len} />;
		case 'quote': return <QuoteScene s={s} accent={accent} len={len} />;
		case 'center-illustration': return <CenterIllustrationScene s={s} accent={accent} len={len} />;
		case 'side-illustration': return <SideIllustrationScene s={s} accent={accent} len={len} />;
		case 'object-callout': return <ObjectCalloutScene s={s} accent={accent} len={len} />;
		case 'graph': return <GraphScene s={s} accent={accent} len={len} />;
		default: return null;
	}
};

/** Scene arrival: a clean cut, a short slide up, or a short fade. Never longer than 0.3 s. */
const Enter: React.FC<{readonly kind: 'cut' | 'slide' | 'fade'; readonly children: ReactNode}> = ({kind, children}) => {
	const frame = useCurrentFrame();
	const {fps, height} = useVideoConfig();
	if (kind === 'cut') return <AbsoluteFill>{children}</AbsoluteFill>;
	const t = interpolate(frame, [0, OVERLAP * fps], [0, 1], {...clamp, easing: ease});
	return (
		<AbsoluteFill style={kind === 'slide' ? {translate: `0 ${(1 - t) * height}px`} : {opacity: t}}>
			{children}
		</AbsoluteFill>
	);
};

/* ------------------------------------------------------------------ A-roll (talking head) */

const ARoll: React.FC<{readonly src: string}> = ({src}) => {
	const {width} = useVideoConfig();
	if (has(src)) return <AbsoluteFill><Video src={staticFile(src)} objectFit="cover" style={{width: '100%', height: '100%'}} /></AbsoluteFill>;
	return (
		<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 38%, #4a4640 0%, #24221f 55%, #121110 100%)', alignItems: 'center'}}>
			<div style={{marginTop: '34%', width: width * 0.5, height: width * 0.5, borderRadius: '50%', border: '3px dashed rgba(255,255,255,0.28)', display: 'flex', alignItems: 'center', justifyContent: 'center',
				fontFamily: fontStack('inter'), fontSize: width * 0.034, fontWeight: 600, color: 'rgba(255,255,255,0.45)', textAlign: 'center'}}>
				A-roll video
			</div>
		</AbsoluteFill>
	);
};

const ARollScene: React.FC<SceneProps<'aroll'>> = ({s, len}) => {
	const {fps, width, height} = useVideoConfig();
	const safe = useSafeArea();
	const inner = width - safe.left - safe.right;
	const caps = s.captions.map((c, i) => ({c, from: lineAt(s, c, i, 0.1, 1.4)})).sort((a, b) => a.from - b.from);
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{background: 'linear-gradient(to bottom, transparent 42%, rgba(0,0,0,0.62) 82%)'}} />
			{caps.map(({c, from}, i) => {
				const to = i + 1 < caps.length ? caps[i + 1].from : len + OVERLAP;
				return (
					<Sequence key={`${i}-${c.text}`} from={Math.round(from * fps)} durationInFrames={Math.max(1, Math.round((to - from) * fps))} layout="none">
						<div style={{position: 'absolute', left: safe.left, width: inner, top: height * 0.58, height: height * 0.2, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
							<CinematicText text={c.text} emphasis={c.emphasis} serif={c.serif ?? i % 2 === 1} color="#FFFFFF" width={inner * 0.94} size={0.92} shadow />
						</div>
					</Sequence>
				);
			})}
		</AbsoluteFill>
	);
};

/* ------------------------------------------------------------------ shared pieces */

const Media: React.FC<{readonly src: string; readonly label: string}> = ({src, label}) => {
	if (has(src)) {
		return isVideo(src)
			? <Video src={staticFile(src)} muted objectFit="cover" style={{width: '100%', height: '100%'}} />
			: <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />;
	}
	return (
		<div style={{width: '100%', height: '100%', background: 'linear-gradient(160deg, #6f6a5d 0%, #3c3a34 45%, #1f1e1b 100%)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: '9%', boxSizing: 'border-box',
			fontFamily: fontStack('inter'), fontSize: 30, fontWeight: 600, color: 'rgba(255,255,255,0.4)'}}>
			{label}
		</div>
	);
};

/** Text lines stacked in a column, each appearing at its own time. */
const Lines: React.FC<{readonly s: MinimalScene; readonly lines: readonly CinematicLine[]; readonly color: string; readonly accent?: string; readonly width: number;
	readonly size?: number; readonly align?: 'center' | 'left' | 'right'; readonly shadow?: boolean; readonly serifFrom?: number}> = ({s, lines, color, accent, width, size = 1, align = 'center', shadow, serifFrom = 1}) => {
	const {fps, height} = useVideoConfig();
	return (
		<div style={{display: 'flex', flexDirection: 'column', gap: height * 0.028, width}}>
			{lines.map((l, i) => (
				<CinematicText key={`${i}-${l.text}`} text={l.text} emphasis={l.emphasis} serif={l.serif ?? i % 2 === serifFrom % 2} at={Math.round(lineAt(s, l, i) * fps)}
					color={color} accent={accent} width={width} size={i === 0 ? size : size * 0.82} align={align} shadow={shadow} />
			))}
		</div>
	);
};

/* ------------------------------------------------------------------ 2. B-roll + text */

const BRollScene: React.FC<SceneProps<'broll'>> = ({s, len}) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const safe = useSafeArea();
	const inner = width - safe.left - safe.right;
	return (
		<AbsoluteFill style={{backgroundColor: '#111', overflow: 'hidden'}}>
			{/* the paper texture sits inside the moving layer, so it travels with the picture */}
			<AbsoluteFill style={{scale: interpolate(frame, [0, (len + OVERLAP) * fps], [1.02, 1.1], clamp)}}>
				<Media src={s.media} label="B-roll clip" />
				<Texture kind="light" blend="multiply" opacity={0.42} />
			</AbsoluteFill>
			<EdgeFocus />
			<div style={{position: 'absolute', left: safe.left, top: height * 0.3, width: inner, height: height * 0.4, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
				<Lines s={s} lines={s.lines} color="#FFFFFF" width={inner * 0.92} shadow />
			</div>
		</AbsoluteFill>
	);
};

/* ------------------------------------------------------------------ 3. Painting */

const PaintingScene: React.FC<SceneProps<'painting'>> = ({s, len}) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const safe = useSafeArea();
	const inner = width - safe.left - safe.right;
	const arrive = spring({frame, fps, config: {damping: 28, stiffness: 120, mass: 0.9}});
	const drift = interpolate(frame, [0, (len + OVERLAP) * fps], [0, 1], clamp);
	const [first, ...rest] = s.lines;
	return (
		<PaperBg tone="light">
			{/* camera: slides in from the right while pulling back, then keeps drifting */}
			<AbsoluteFill style={{translate: `${(1 - arrive) * width * 0.55 - drift * 18}px 0`, scale: interpolate(arrive, [0, 1], [1.28, 1]) + drift * 0.03, transformOrigin: '50% 45%'}}>
				<div style={{position: 'absolute', left: safe.left, top: height * 0.13, width: inner}}>
					<CinematicText text={first.text} emphasis={first.emphasis} serif={first.serif ?? true} at={Math.round(lineAt(s, first, 0, 0.35) * fps)} color={PAPER.light.ink} width={inner * 0.9} size={0.8} align="left" />
				</div>
				<div style={{position: 'absolute', left: width * 0.1, top: height * 0.3, width: width * 0.76, height: height * 0.36, boxShadow: '0 30px 60px rgba(40,30,10,0.28)', rotate: '-1.2deg', overflow: 'hidden', backgroundColor: '#2b2620'}}>
					<Media src={s.image} label="Painting" />
					<Texture kind="canvas" blend="overlay" opacity={0.55} />
					<Texture kind="light" blend="multiply" opacity={0.3} />
					<div style={{position: 'absolute', inset: 0, boxShadow: 'inset 0 0 60px rgba(0,0,0,0.45)'}} />
				</div>
				<div style={{position: 'absolute', left: safe.left, top: height * 0.685, width: inner, display: 'flex', justifyContent: 'flex-end'}}>
					{rest.length > 0 ? <Lines s={{...s, lines: rest}} lines={rest.map((l, i) => ({...l, at: l.at ?? s.start + 0.9 + i * 0.8}))} color={PAPER.light.ink} width={inner * 0.86} size={0.72} align="right" serifFrom={0} /> : null}
				</div>
			</AbsoluteFill>
		</PaperBg>
	);
};

/* ------------------------------------------------------------------ 4. Line + text */

const LineTextScene: React.FC<SceneProps<'line-text'>> = ({s, accent, len}) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const safe = useSafeArea();
	const tone: PaperTone = s.paper;
	const inner = width - safe.left - safe.right;
	const cx = safe.left + inner / 2;
	const t = frame / fps;
	const STEP = height * 0.4;
	const GAP = height * 0.085; // half the height the text needs: the line stops before it and resumes after
	const ys = s.items.map((_, i) => height * 0.5 + i * STEP);
	const ats = s.items.map((it, i) => lineAt(s, it, i, 0.7, Math.max(0.9, (len - 1.2) / s.items.length)));
	// The line: segments between texts. Head position over time (piecewise linear between key moments).
	const segs: {y0: number; y1: number; t0: number; t1: number}[] = [];
	ys.forEach((y, i) => {
		const from = i === 0 ? y - height * 0.6 : ys[i - 1] + GAP;
		const t0 = i === 0 ? 0 : ats[i - 1] + 0.45;
		segs.push({y0: from, y1: y - GAP, t0, t1: Math.max(t0 + 0.2, ats[i] - 0.05)});
	});
	const lastAt = ats[ats.length - 1];
	segs.push({y0: ys[ys.length - 1] + GAP, y1: ys[ys.length - 1] + height * 0.7, t0: lastAt + 0.5, t1: Math.max(lastAt + 0.9, len + OVERLAP)});
	const active = [...segs].reverse().find((g) => t >= g.t0) ?? segs[0];
	const headY = interpolate(t, [active.t0, active.t1], [active.y0, active.y1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	// Camera follows the head, keeping it a little below the middle.
	const camTimes = segs.flatMap((g) => [g.t0, g.t1]);
	const camYs = segs.flatMap((g) => [g.y0, g.y1]);
	const mono = camTimes.map((v, i) => (i === 0 ? v : Math.max(v, camTimes[i - 1] + 0.01 * i)));
	const cam = interpolate(t, mono, camYs, {...clamp, easing: Easing.inOut(Easing.quad)}) - height * 0.52;
	const worldH = ys[ys.length - 1] + height;
	return (
		<PaperBg tone={tone}>
			<AbsoluteFill style={{translate: `0 ${-Math.max(-height * 0.1, cam)}px`, height: worldH}}>
				<svg width={width} height={worldH} style={{position: 'absolute', left: 0, top: 0}}>
					{segs.map((g, i) => {
						const y1 = interpolate(t, [g.t0, g.t1], [g.y0, g.y1], {...clamp, easing: Easing.inOut(Easing.cubic)});
						return t >= g.t0 ? <line key={i} x1={cx} y1={g.y0} x2={cx} y2={y1} stroke={accent} strokeWidth={7} strokeLinecap="round" /> : null;
					})}
					<circle cx={cx} cy={headY} r={13} fill={accent} />
				</svg>
				{s.items.map((it, i) => (
					<div key={`${i}-${it.text}`} style={{position: 'absolute', left: safe.left, width: inner, top: ys[i] - GAP, height: GAP * 2, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
						<CinematicText text={it.text} emphasis={it.emphasis} serif={it.serif ?? i % 2 === 1} at={Math.round(ats[i] * fps)} color={PAPER[tone].ink} width={inner * 0.9} size={0.82} />
					</div>
				))}
			</AbsoluteFill>
		</PaperBg>
	);
};

/* ------------------------------------------------------------------ 5. Line + illustrations */

const LineIllustrationScene: React.FC<SceneProps<'line-illustration'>> = ({s, accent, len}) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const safe = useSafeArea();
	const tone: PaperTone = s.paper;
	const ink = PAPER[tone].ink;
	const inner = width - safe.left - safe.right;
	const t = frame / fps;
	const n = s.items.length;
	const ats = s.items.map((it, i) => lineAt(s, it, i, 0.8, Math.max(0.9, (len - 1) / n)));
	const zig = s.variant === 'zigzag';
	const cxSafe = safe.left + inner / 2;
	// Stops of the line in world coordinates.
	const stops = s.items.map((_, i) => zig
		? {x: cxSafe + (i % 2 === 0 ? -1 : 1) * inner * 0.07, y: height * 0.42 + i * height * 0.36}
		: {x: cxSafe + i * width * 0.5, y: height * 0.47});
	const start = zig ? {x: cxSafe, y: -height * 0.05} : {x: -width * 0.1, y: height * 0.47};
	const endPt = zig ? {x: cxSafe, y: stops[n - 1].y + height * 0.6} : {x: stops[n - 1].x + width * 0.9, y: height * 0.47};
	const pts = [start, ...stops, endPt];
	const times = [0, ...ats, Math.max(ats[n - 1] + 0.8, len + OVERLAP)].map((v, i, arr) => (i === 0 ? v : Math.max(v, arr[i - 1] + 0.05)));
	const hx = interpolate(t, times, pts.map((q) => q.x), {...clamp, easing: Easing.inOut(Easing.quad)});
	const hy = interpolate(t, times, pts.map((q) => q.y), {...clamp, easing: Easing.inOut(Easing.quad)});
	const done = times.filter((v) => t >= v).length - 1; // index of the last point already reached
	const drawn = [...pts.slice(0, done + 1), {x: hx, y: hy}];
	const camX = zig ? 0 : Math.max(0, Math.min(hx, stops[n - 1].x) - (safe.left + inner * 0.68));
	const camY = zig ? Math.max(0, Math.min(hy, stops[n - 1].y) - height * 0.5) : 0;
	const ill = zig ? inner * 0.3 : inner * 0.42;
	return (
		<PaperBg tone={tone}>
			<AbsoluteFill style={{translate: `${-camX}px ${-camY}px`}}>
				<svg width={width} height={height} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
					<polyline points={drawn.map((q) => `${q.x},${q.y}`).join(' ')} fill="none" stroke={accent} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
					{stops.map((q, i) => {
						const pop = spring({frame: frame - ats[i] * fps, fps, config: {damping: 14, stiffness: 180}});
						return <circle key={i} cx={q.x} cy={q.y} r={15 * pop} fill={tone === 'dark' ? '#FFFFFF' : ink} stroke={PAPER[tone].bg} strokeWidth={5} />;
					})}
					<circle cx={hx} cy={hy} r={11} fill={accent} />
				</svg>
				{s.items.map((it, i) => {
					const q = stops[i];
					const left = zig ? i % 2 === 0 : false;
					const show = spring({frame: frame - (ats[i] + 0.12) * fps, fps, config: {damping: 200, stiffness: 110}});
					const boxW = zig ? inner * 0.37 : inner * 0.5;
					// zigzag: label + drawing outside the corner they belong to; horizontal: label above, drawing below
					const x = zig ? (left ? q.x - inner * 0.06 - boxW : q.x + inner * 0.06) : q.x - boxW / 2;
					return (
						<div key={`${i}-${it.label}`} style={{position: 'absolute', left: x, top: zig ? q.y - ill * 0.7 : q.y - height * 0.17, width: boxW, display: 'flex', flexDirection: 'column', alignItems: zig ? (left ? 'flex-end' : 'flex-start') : 'center', gap: zig ? height * 0.012 : height * 0.105}}>
							<CinematicText text={it.label} serif={i % 2 === 1} at={Math.round((ats[i] + 0.1) * fps)} color={ink} width={boxW} size={zig ? 0.5 : 0.56} align={zig ? (left ? 'right' : 'left') : 'center'} />
							<div style={{opacity: show, translate: `0 ${(1 - show) * 50}px`, scale: interpolate(show, [0, 1], [0.9, 1])}}>
								<Illustration id={it.illustration} size={ill} color={ink} accent={accent} />
							</div>
						</div>
					);
				})}
			</AbsoluteFill>
		</PaperBg>
	);
};

/* ------------------------------------------------------------------ 6. Quote */

const QuoteScene: React.FC<SceneProps<'quote'>> = ({s, accent}) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const safe = useSafeArea();
	const inner = width - safe.left - safe.right;
	const tone: PaperTone = s.paper;
	const mark = (delay: number) => spring({frame: frame - delay, fps, config: {damping: 16, stiffness: 150}});
	const markStyle = {fontFamily: fontStack('playfair'), fontWeight: 900, fontSize: width * 0.3, lineHeight: 0.7, color: tone === 'blue' ? '#FFFFFF' : accent, height: width * 0.13} as const;
	return (
		<PaperBg tone={tone}>
			<div style={{position: 'absolute', left: safe.left, top: height * 0.24, width: inner, height: height * 0.46, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: height * 0.02}}>
				<div style={{...markStyle, alignSelf: 'flex-start', scale: mark(2), transformOrigin: 'left top', opacity: mark(2)}}>“</div>
				<div style={{display: 'flex', justifyContent: 'center'}}>
					<Lines s={s} lines={s.lines} color={PAPER[tone].ink} width={inner * 0.9} serifFrom={0} />
				</div>
				<div style={{...markStyle, alignSelf: 'flex-end', scale: mark(14), transformOrigin: 'right top', opacity: mark(14)}}>”</div>
			</div>
		</PaperBg>
	);
};

/* ------------------------------------------------------------------ 7. Centre illustration */

const CenterIllustrationScene: React.FC<SceneProps<'center-illustration'>> = ({s, accent, len}) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const safe = useSafeArea();
	const inner = width - safe.left - safe.right;
	const tone: PaperTone = s.paper;
	const ink = PAPER[tone].ink;
	const rise = spring({frame: frame - 2, fps, config: {damping: 200, stiffness: 70}});
	const size = width * 1.04;
	const breathe = interpolate(frame, [0, (len + OVERLAP) * fps], [1, 1.05], clamp);
	const spin = s.illustration === 'spiral' || s.illustration === 'rings' ? frame * 0.35 : 0;
	const cycle = s.cycle ?? [];
	const word = cycle.length > 0 ? cycle[Math.floor(Math.max(0, frame - 0.8 * fps) / (0.55 * fps)) % cycle.length] : '';
	return (
		<PaperBg tone={tone}>
			{/* lower half, bleeding into the upper middle and off the bottom edge */}
			<div style={{position: 'absolute', left: (width - size) / 2, top: height * 0.4 + (1 - rise) * height * 0.35, opacity: interpolate(rise, [0, 0.4], [0, 1], clamp), scale: breathe, transformOrigin: '50% 60%', rotate: `${spin}deg`}}>
				<Illustration id={s.illustration} size={size} color={ink} accent={accent} />
			</div>
			<AbsoluteFill style={{background: `linear-gradient(to bottom, transparent 70%, ${PAPER[tone].bg} 100%)`}} />
			<div style={{position: 'absolute', left: safe.left, top: safe.top + height * 0.02, width: inner, height: height * 0.26, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
				<Lines s={s} lines={s.lines} color={ink} width={inner * 0.9} size={0.86} />
			</div>
			{word ? (
				<div style={{position: 'absolute', left: safe.left, width: inner, top: height * 0.355, display: 'flex', justifyContent: 'center'}}>
					<div style={{fontFamily: fontStack('inter'), fontWeight: 600, fontSize: width * 0.04, color: tone === 'light' ? '#FFFFFF' : PAPER[tone].bg, backgroundColor: tone === 'light' ? accent : '#FFFFFF', borderRadius: 999, padding: `${width * 0.012}px ${width * 0.04}px`}}>{word}</div>
				</div>
			) : null}
		</PaperBg>
	);
};

/* ------------------------------------------------------------------ 8. Side illustration */

const SideIllustrationScene: React.FC<SceneProps<'side-illustration'>> = ({s, accent, len}) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const safe = useSafeArea();
	const tone: PaperTone = s.paper;
	const ink = PAPER[tone].ink;
	const left = s.side === 'left';
	const arrive = spring({frame, fps, config: {damping: 200, stiffness: 80}});
	const size = width * 0.98;
	const half = s.illustration === 'half-circle';
	// The drawing hangs off its edge: about 55% of it is on screen.
	const x = left ? -size * 0.45 - (1 - arrive) * size * 0.4 : width - size * 0.55 + (1 - arrive) * size * 0.4;
	const y = height * 0.5 - size / 2;
	const textW = (width - safe.left - safe.right) * 0.5;
	const drift = interpolate(frame, [0, (len + OVERLAP) * fps], [0, 14], clamp);
	const cxArc = left ? x + size / 2 : x + size / 2;
	const r = size * 0.5;
	return (
		<PaperBg tone={tone}>
			<div style={{position: 'absolute', left: x, top: y, opacity: interpolate(arrive, [0, 0.5], [0, 1], clamp)}}>
				{/* a half circle always shows its flat side to the edge of the frame */}
				<Illustration id={s.illustration} size={size} color={ink} accent={accent} flip={half ? !left : left} style={half ? {translate: left ? `${-size * 0.04}px 0` : `${size * 0.04}px 0`} : undefined} />
			</div>
			{s.arcText ? (
				<svg width={width} height={height} style={{position: 'absolute', inset: 0, overflow: 'visible', opacity: interpolate(frame, [0.5 * fps, 1.1 * fps], [0, 1], clamp)}}>
					<defs>
						<path id={`arc-${s.start}`} d={`M ${cxArc},${height / 2 - r} a ${r},${r} 0 1 1 0,${2 * r} a ${r},${r} 0 1 1 0,${-2 * r}`} />
					</defs>
					<g style={{transformOrigin: `${cxArc}px ${height / 2}px`, rotate: `${(left ? 28 : -152) + drift}deg`}}>
						<text fontFamily={fontStack('inter')} fontWeight={600} fontSize={width * 0.034} letterSpacing={width * 0.004} fill={PAPER[tone].soft} dy={-width * 0.02}>
							<textPath href={`#arc-${s.start}`} startOffset="0%">{s.arcText}</textPath>
						</text>
					</g>
				</svg>
			) : null}
			<div style={{position: 'absolute', top: height * 0.3, height: height * 0.4, width: textW, left: left ? width - safe.right - textW : safe.left, display: 'flex', alignItems: 'center'}}>
				<Lines s={s} lines={s.lines.map((l, i) => ({...l, at: l.at ?? s.start + 0.5 + i * 0.8}))} color={ink} width={textW} size={0.62} align={left ? 'right' : 'left'} />
			</div>
		</PaperBg>
	);
};

/* ------------------------------------------------------------------ 9. Object call-out */

const ObjectCalloutScene: React.FC<SceneProps<'object-callout'>> = ({s, accent, len}) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const safe = useSafeArea();
	const inner = width - safe.left - safe.right;
	const tone: PaperTone = s.paper;
	const ink = PAPER[tone].ink;
	const size = inner * 0.66;
	const cx = safe.left + inner / 2;
	const cy = height * 0.47;
	const leader = (i: number) => {
		const d = i === 0 ? -1 : 1;
		const x0 = cx + d * size * 0.34;
		const y0 = cy + d * size * 0.3;
		return {d, x0, y0, x1: x0 + d * inner * 0.1, y1: y0 + d * size * 0.16};
	};
	const open = spring({frame: frame - 3, fps, config: {damping: 200, stiffness: 90}});
	const drift = interpolate(frame, [0, (len + OVERLAP) * fps], [1, 1.06], clamp);
	const [top, bottom] = s.lines;
	const labels = s.labels ?? [];
	return (
		<PaperBg tone={tone}>
			<svg width={0} height={0} style={{position: 'absolute'}}><defs><RoughFilter id={`reveal-${s.start}`} seed={9} warp={26} /></defs></svg>
			<div style={{position: 'absolute', left: safe.left, top: height * 0.13, width: inner, height: height * 0.14, display: 'flex', alignItems: 'flex-end', justifyContent: 'center'}}>
				<CinematicText text={top.text} emphasis={top.emphasis} serif={top.serif} at={Math.round(lineAt(s, top, 0, 0.45) * fps)} color={ink} width={inner * 0.9} size={0.78} />
			</div>
			{/* rough reveal: a torn-edged circle opens over the object */}
			<div style={{position: 'absolute', left: cx - size / 2, top: cy - size / 2, width: size, height: size, scale: drift, filter: `url(#reveal-${s.start})`}}>
				<div style={{width: '100%', height: '100%', clipPath: `circle(${open * 72}% at 50% 50%)`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
					{s.illustration && !has(s.image) ? <Illustration id={s.illustration} size={size * 0.92} color={ink} accent={accent} rough={false} /> : (
						<div style={{width: '100%', height: '100%', borderRadius: '50%', overflow: 'hidden', position: 'relative'}}>
							<Media src={s.image ?? ''} label="Object" />
							<Texture kind="light" blend="multiply" opacity={0.35} />
						</div>
					)}
				</div>
			</div>
			<svg width={width} height={height} style={{position: 'absolute', inset: 0}}>
				{labels.map((_, i) => {
					const p = interpolate(frame, [(1.0 + i * 0.35) * fps, (1.4 + i * 0.35) * fps], [0, 1], {...clamp, easing: ease});
					const g = leader(i);
					return <line key={i} x1={g.x0} y1={g.y0} x2={g.x0 + (g.x1 - g.x0) * p} y2={g.y0 + (g.y1 - g.y0) * p} stroke={accent} strokeWidth={4} strokeLinecap="round" />;
				})}
			</svg>
			{labels.map((label, i) => {
				const p = interpolate(frame, [(1.3 + i * 0.35) * fps, (1.7 + i * 0.35) * fps], [0, 1], clamp);
				const g = leader(i);
				const h = width * 0.05;
				return (
					<div key={`${i}-${label}`} style={{position: 'absolute', top: i === 0 ? g.y1 - h - 8 : g.y1 + 8, height: h, ...(i === 0 ? {left: safe.left, width: g.x1 - safe.left + inner * 0.04, textAlign: 'right' as const} : {left: g.x1 - inner * 0.04, width: width - safe.right - g.x1 + inner * 0.04, textAlign: 'left' as const}), opacity: p,
						fontFamily: fontStack('inter'), fontWeight: 600, fontSize: width * 0.034, lineHeight: `${h}px`, color: PAPER[tone].soft, whiteSpace: 'nowrap'}}>
						{label}
					</div>
				);
			})}
			{bottom ? (
				<div style={{position: 'absolute', left: safe.left, top: cy + size * 0.5, width: inner, display: 'flex', justifyContent: 'center'}}>
					<CinematicText text={bottom.text} emphasis={bottom.emphasis} serif={bottom.serif ?? true} at={Math.round(lineAt(s, bottom, 1, 0.45, 0.9) * fps)} color={ink} width={inner * 0.9} size={0.7} />
				</div>
			) : null}
		</PaperBg>
	);
};

/* ------------------------------------------------------------------ 10. Graph */

const GraphScene: React.FC<SceneProps<'graph'>> = ({s, accent, len}) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const safe = useSafeArea();
	const inner = width - safe.left - safe.right;
	const t = frame / fps;
	const top = height * 0.4;
	const bottom = height * 0.76;
	const span = bottom - top;
	// Build the path (world px) and the time at which the ball reaches each point.
	const pts: {x: number; y: number}[] = [];
	const times: number[] = [];
	const x0 = safe.left + inner * 0.08;
	const total = Math.max(1.2, len - 0.6);
	if (s.mode === 'steps') {
		const n = s.steps ?? s.stepAts?.length ?? 5;
		const dx = Math.max(inner * 0.2, (inner * 0.84) / n);
		const dy = Math.min(span / n, height * 0.085);
		pts.push({x: x0, y: bottom});
		times.push(0.25);
		for (let i = 0; i < n; i++) {
			const when = s.stepAts?.[i] !== undefined ? Math.max(0.3, s.stepAts[i] - s.start) : 0.5 + ((i + 0.5) * total) / (n + 0.5);
			pts.push({x: x0 + (i + 1) * dx, y: bottom - i * dy});
			times.push(when - 0.16);
			pts.push({x: x0 + (i + 1) * dx, y: bottom - (i + 1) * dy});
			times.push(when);
		}
		pts.push({x: x0 + (n + 0.7) * dx, y: bottom - n * dy});
		times.push(times[times.length - 1] + 0.5);
	} else {
		const values = s.mode === 'flat' ? Array.from({length: 9}, (_, i) => 0.42 + 0.012 * Math.sin(i * 2.1)) : (s.points ?? [0.2, 0.5, 0.35, 0.8]);
		const dx = Math.max(inner * 0.16, (inner * (s.mode === 'flat' ? 1.5 : 0.86)) / (values.length - 1));
		values.forEach((v, i) => {
			pts.push({x: x0 + i * dx, y: bottom - v * span});
			times.push(0.25 + (i * total) / (values.length - 1));
		});
	}
	const mono = times.map((v, i) => (i === 0 ? v : Math.max(v, times[i - 1] + 0.02)));
	for (let i = 1; i < mono.length; i++) mono[i] = Math.max(mono[i], mono[i - 1] + 0.02);
	const bx = interpolate(t, mono, pts.map((q) => q.x), clamp);
	const by = interpolate(t, mono, pts.map((q) => q.y), clamp);
	const done = mono.filter((v) => t >= v).length;
	const drawn = [...pts.slice(0, Math.max(1, done)), {x: bx, y: by}];
	const worldW = Math.max(width, pts[pts.length - 1].x + width * 0.5);
	// Camera keeps the ball near 60% across once it gets there, and follows it up a little.
	const camX = Math.max(0, Math.min(bx - width * 0.58, worldW - width));
	const camY = Math.min(0, (by - (top + span * 0.45)) * 0.35);
	const cell = width / 7;
	const cols = Math.ceil(worldW / cell) + 1;
	const rows = Math.ceil(height / cell) + 3;
	const gridIn = interpolate(frame, [0, 0.5 * fps], [0, 1], clamp);
	return (
		<PaperBg tone="dark">
			<AbsoluteFill style={{translate: `${-camX}px ${-camY}px`}}>
				<svg width={worldW} height={height} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
					<defs>
						<filter id={`glow-${s.start}`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
					</defs>
					<g stroke="#FFFFFF" strokeWidth={1.2} opacity={0.2 * gridIn} filter={`url(#glow-${s.start})`}>
						{Array.from({length: cols}, (_, i) => <line key={`v${i}`} x1={i * cell} y1={-cell * 2} x2={i * cell} y2={height + cell} />)}
						{Array.from({length: rows}, (_, i) => <line key={`h${i}`} x1={0} y1={(i - 1) * cell} x2={worldW} y2={(i - 1) * cell} />)}
					</g>
					<polyline points={drawn.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ')} fill="none" stroke={accent} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" filter={`url(#glow-${s.start})`} />
					<circle cx={bx} cy={by} r={21} fill={accent} filter={`url(#glow-${s.start})`} />
					<circle cx={bx - 6} cy={by - 6} r={6} fill="#FFFFFF" opacity={0.55} />
				</svg>
			</AbsoluteFill>
			<div style={{position: 'absolute', left: safe.left, top: safe.top + height * 0.03, width: inner, height: height * 0.2, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
				<Lines s={s} lines={s.lines} color={PAPER.dark.ink} width={inner * 0.9} size={0.8} />
			</div>
		</PaperBg>
	);
};

/* ------------------------------------------------------------------ sound */

const Fx: React.FC<{readonly at: number; readonly name: string; readonly volume: number}> = ({at, name, volume}) => {
	const {fps} = useVideoConfig();
	const src = `audio/sfx/${name}.wav`;
	if (!has(src)) return null;
	return (
		<Sequence from={Math.max(0, Math.round(at * fps))} layout="none" name={`SFX ${name}`}>
			<Audio src={staticFile(src)} volume={volume} />
		</Sequence>
	);
};

/** Quiet, varied sound design from the shared palette (theme/sfx); sounds rotate so cues differ. */
const SceneSfx: React.FC<{readonly scenes: MinimalScene[]}> = ({scenes}) => {
	const pick = sfxPicker();
	return (
	<>
		{scenes.flatMap((s, i) => {
			const out: ReactNode[] = [];
			if (i > 0 && enterOf(s) === 'slide') out.push(<Fx key={`w${i}`} at={s.start - 0.05} name={pick('transition')} volume={0.2} />);
			if (s.type === 'graph') out.push(<Fx key={`g${i}`} at={s.start + 0.25} name={pick('draw')} volume={0.18} />);
			if (s.type === 'painting' || s.type === 'object-callout') out.push(<Fx key={`t${i}`} at={s.start + 0.1} name={pick('picture')} volume={0.2} />);
			const texts: {at?: number}[] = s.type === 'aroll' ? [] : 'lines' in s ? s.lines : 'items' in s ? s.items : [];
			texts.forEach((l, k) => out.push(<Fx key={`l${i}-${k}`} at={s.start + lineAt(s, l, k)} name={pick('text')} volume={0.16} />));
			return out;
		})}
	</>
	);
};

export {minimalStorySchema};
