import {Audio} from '@remotion/media';
import type {CSSProperties, ReactNode} from 'react';
import {
	AbsoluteFill, Easing, Img, Sequence, getStaticFiles, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig,
	type CalculateMetadataFunction,
} from 'remotion';
import {KaraokeCaptions} from '../components/KaraokeCaptions';
import {
	Burst, Camera, Dust, Flash, Kinetic, LightLeaks, LightRays, Odometer, Shine, Shockwave, Shot, Typewriter, type TransitionKind,
} from '../components/fx';
import type {VoxScene, VoxStoryProps} from '../schemas/VoxStory';
import {FONT_FAMILY} from '../theme/fonts';
import {useSafeArea} from '../utils/layout';

export {voxStorySchema} from '../schemas/VoxStory';

/*
 * Vox-style explainer, vertical 9:16: paper + grain, bold ink type, highlighter swipes, cut-out photos
 * with tape, rubber stamps — plus a camera (drift, impact shake, RGB split), a different transition
 * per scene, light leaks, dust, confetti, shockwaves and burned-in karaoke captions.
 * Every scene and cue is time-coded in seconds so it syncs to the narration.
 * Layout: scene content lives in ZONE (above the captions); captions sit above the platform UI.
 */

const PAPER = '#F1EBDD';
const INK = '#141414';
const MARKER = '#FFDE3B';
const ENTER = 12; // frames each transition overlaps the previous scene
const ZONE = {top: 210, bottom: 1290};
const has = (src: string) => src !== '' && getStaticFiles().some((f) => f.name === src);
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const inOut = Easing.inOut(Easing.cubic);

const TRANSITION: Record<VoxScene['type'], TransitionKind> = {
	map: 'zoom', problem: 'whip', notebook: 'slideUp', counter: 'iris', findings: 'wipe', gap: 'glitch',
	stamp: 'zoom', services: 'flip', screens: 'whip', photo: 'spin',
};

export const calculateVoxMetadata: CalculateMetadataFunction<VoxStoryProps> = ({props}) => ({
	fps: 30,
	durationInFrames: Math.round(props.duration * 30),
});

/** Moments that hit: camera shake + RGB split (seconds). */
const impactsOf = (scenes: VoxScene[]) => scenes.flatMap((s) => {
	if (s.type === 'map') return [s.distanceAt];
	if (s.type === 'problem') return [s.verdictAt];
	if (s.type === 'counter') return [s.countAt + 0.3];
	if (s.type === 'gap') return [s.start + 1.1];
	if (s.type === 'stamp') return [s.start];
	return [];
});

export const VoxStory: React.FC<VoxStoryProps> = (p) => {
	const {fps} = useVideoConfig();
	const scenes = [...p.scenes].sort((a, b) => a.start - b.start);
	const fr = (sec: number) => Math.round(sec * fps);
	return (
		<AbsoluteFill style={{backgroundColor: PAPER}}>
			<Camera impacts={impactsOf(scenes).map(fr)}>
				{scenes.map((s, i) => {
					const last = i + 1 >= scenes.length;
					const end = last ? p.duration : scenes[i + 1].start;
					const dur = Math.max(1, fr(end - s.start) + (last ? 0 : ENTER));
					return (
						<Sequence key={`${s.type}-${i}`} from={fr(s.start)} durationInFrames={dur} name={`${i + 1}. ${s.type}`}>
							<Shot id={`shot${i}`} kind={TRANSITION[s.type]} duration={dur} enter={ENTER} exit={last ? 0 : ENTER}
								color={p.brand.primary} background={PAPER} push={s.type === 'photo' ? 0 : 0.045}>
								<SceneView scene={s} p={p} />
							</Shot>
						</Sequence>
					);
				})}
				<Dust color={INK} />
			</Camera>
			<LightLeaks at={scenes.map((s) => fr(s.start))} colors={[p.brand.accent, '#FFE9A8']} />
			<Flash at={scenes.filter((s) => s.type === 'stamp').map((s) => fr(s.start))} />
			<Grain />
			<KaraokeCaptions words={p.captions} accent={MARKER} />
			{has(p.narration) ? <Audio src={staticFile(p.narration)} /> : null}
			{has(p.music) ? (
				<Audio src={staticFile(p.music)} volume={(f) => p.musicVolume * interpolate(f, [0, fps, (p.duration - 2.5) * fps, p.duration * fps], [0, 1, 1, 0], clamp)} />
			) : null}
			{p.sfx ? <SceneSfx scenes={scenes} /> : null}
		</AbsoluteFill>
	);
};

/* ------------------------------------------------------------------ look */

const Grain: React.FC = () => {
	const {width, height} = useVideoConfig();
	// Static paper texture: frame-by-frame noise looked nice but made the file ~10x bigger.
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			<svg width={width} height={height} style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', opacity: 0.16}}>
				<filter id="grain3">
					<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={3} stitchTiles="stitch" />
					<feColorMatrix type="saturate" values="0" />
				</filter>
				<rect width="100%" height="100%" filter="url(#grain3)" />
			</svg>
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 50%, #5a4a2a40 100%)'}} />
		</AbsoluteFill>
	);
};

/** Seconds → local frame inside the current scene. */
const useCue = (scene: VoxScene) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return {frame, fps, local: (at: number) => Math.round((at - scene.start) * fps)};
};

/** The scene's content area: inside the side safe margins, above the captions. */
const Zone: React.FC<{readonly children: ReactNode; readonly style?: CSSProperties}> = ({children, style}) => {
	const safe = useSafeArea();
	return (
		<div style={{position: 'absolute', left: safe.left, right: safe.right, top: ZONE.top, height: ZONE.bottom - ZONE.top, display: 'flex',
			flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', ...style}}>
			{children}
		</div>
	);
};

const Heading: React.FC<{readonly children: ReactNode; readonly size?: number; readonly style?: CSSProperties}> = ({children, size = 84, style}) => (
	<div style={{fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: size, color: INK, letterSpacing: '-0.025em', lineHeight: 1.06, ...style}}>
		{children}
	</div>
);

/** Text with a highlighter stroke that swipes in at `startFrame`. */
const Highlight: React.FC<{readonly children: ReactNode; readonly startFrame: number; readonly color?: string}> = ({children, startFrame, color = MARKER}) => {
	const frame = useCurrentFrame();
	const w = interpolate(frame, [startFrame, startFrame + 9], [0, 100], {...clamp, easing: (t) => 1 - (1 - t) ** 3});
	return (
		<span style={{backgroundImage: `linear-gradient(${color}, ${color})`, backgroundRepeat: 'no-repeat', backgroundPosition: '0 72%',
			backgroundSize: `${w}% 46%`, padding: '0 0.08em', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone'}}>
			{children}
		</span>
	);
};

const Appear: React.FC<{readonly at: number; readonly children: ReactNode; readonly from?: 'up' | 'left' | 'right' | 'pop'; readonly style?: CSSProperties}> = ({
	at, children, from = 'up', style,
}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const s = spring({frame: frame - at, fps, config: {damping: 14, stiffness: 170}});
	const slide = from === 'up' ? `0 ${interpolate(s, [0, 1], [50, 0])}px` : from === 'left' ? `${interpolate(s, [0, 1], [-140, 0])}px 0`
		: from === 'right' ? `${interpolate(s, [0, 1], [140, 0])}px 0` : undefined;
	return (
		<div style={{opacity: interpolate(s, [0, 0.35], [0, 1], clamp), translate: slide, scale: from === 'pop' ? interpolate(s, [0, 1], [0.4, 1]) : undefined,
			filter: s < 0.6 ? `blur(${(0.6 - s) * 14}px)` : undefined, ...style}}>
			{children}
		</div>
	);
};

const Tape: React.FC<{readonly style: CSSProperties}> = ({style}) => (
	<div style={{position: 'absolute', width: 130, height: 38, background: '#efe2b8cc', boxShadow: '0 1px 3px #0002', ...style}} />
);

/** Photo print cut-out: white border, shadow, slight 3D tilt, tape, glare sweep. */
const CutOut: React.FC<{readonly src: string; readonly width: number; readonly height: number; readonly rotate: number; readonly at: number;
	readonly objectPosition?: string; readonly tilt?: number}> = ({src, width, height, rotate, at, objectPosition = 'center', tilt = 0}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const s = spring({frame: frame - at, fps, config: {damping: 13, stiffness: 140}});
	const bob = Math.sin((frame - at) / 22) * 8;
	return (
		<div style={{position: 'relative', width, height, padding: 14, background: '#fff', boxShadow: '0 30px 60px #0004, 0 2px 6px #0002',
			transform: `perspective(1600px) rotateY(${tilt * (1 - s * 0.4)}deg) rotateX(${(1 - s) * 30}deg) translateY(${bob * s}px)`,
			rotate: `${rotate + interpolate(s, [0, 1], [10, 0])}deg`, scale: interpolate(s, [0, 1], [1.35, 1]),
			opacity: interpolate(s, [0, 0.3], [0, 1], clamp)}}>
			<div style={{position: 'relative', width: '100%', height: '100%', overflow: 'hidden'}}>
				{has(src) ? <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition}} />
					: <div style={{width: '100%', height: '100%', background: '#ddd'}} />}
				<Shine at={at + 10} length={26} />
			</div>
			<Tape style={{top: -18, left: '50%', translate: '-50% 0', rotate: '-4deg'}} />
		</div>
	);
};

const Stamp: React.FC<{readonly text: string; readonly at: number; readonly color: string; readonly size?: number; readonly rotate?: number}> = ({
	text, at, color, size = 64, rotate = -8,
}) => {
	const frame = useCurrentFrame();
	const t = frame - at;
	return (
		<div style={{display: 'inline-block', fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: size, color, letterSpacing: '0.08em',
			border: `${size * 0.09}px solid ${color}`, borderRadius: size * 0.18, padding: `${size * 0.1}px ${size * 0.35}px`,
			rotate: `${rotate}deg`, scale: interpolate(t, [0, 4, 7], [2.4, 0.92, 1], clamp), opacity: interpolate(t, [0, 3], [0, 0.94], clamp),
			mixBlendMode: 'multiply'}}>
			{text}
		</div>
	);
};

/* ------------------------------------------------------------------ scenes */

const SceneView: React.FC<{readonly scene: VoxScene; readonly p: VoxStoryProps}> = ({scene, p}) => {
	switch (scene.type) {
		case 'map': return <MapScene s={scene} p={p} />;
		case 'problem': return <ProblemScene s={scene} p={p} />;
		case 'notebook': return <NotebookScene s={scene} />;
		case 'counter': return <CounterScene s={scene} p={p} />;
		case 'findings': return <FindingsScene s={scene} p={p} />;
		case 'gap': return <GapScene s={scene} p={p} />;
		case 'stamp': return <StampScene s={scene} p={p} />;
		case 'services': return <ServicesScene s={scene} p={p} />;
		case 'screens': return <ScreensScene s={scene} />;
		case 'photo': return <PhotoScene s={scene} p={p} />;
		default: return null;
	}
};

type S<T extends VoxScene['type']> = Extract<VoxScene, {type: T}>;

const MapScene: React.FC<{readonly s: S<'map'>; readonly p: VoxStoryProps}> = ({s, p}) => {
	const {frame, local} = useCue(s);
	const {width} = useVideoConfig();
	const safe = useSafeArea();
	const A = {x: width * 0.28, y: 470};
	const C = {x: width * 0.9, y: 520};
	const B = {x: width * 0.6, y: 900};
	const at = local(s.distanceAt);
	const draw = interpolate(frame, [at - 12, at + 26], [0, 1], {...clamp, easing: inOut});
	const q = (t: number) => ({x: (1 - t) ** 2 * A.x + 2 * (1 - t) * t * C.x + t * t * B.x, y: (1 - t) ** 2 * A.y + 2 * (1 - t) * t * C.y + t * t * B.y});
	const pts = Array.from({length: 41}, (_, i) => q(i / 40));
	const len = pts.slice(1).reduce((acc, pt, i) => acc + Math.hypot(pt.x - pts[i].x, pt.y - pts[i].y), 0);
	const d = `M ${A.x} ${A.y} Q ${C.x} ${C.y} ${B.x} ${B.y}`;
	const rider = q(draw);
	// map camera: close on Addis, pulls out as the route draws
	const zoom = interpolate(frame, [0, at - 14, at + 34], [1.5, 1.32, 1], {...clamp, easing: inOut});
	const contours = Array.from({length: 7}, (_, k) => {
		const r = 120 + k * 95;
		const pth = Array.from({length: 49}, (_, i) => {
			const a = (i / 48) * Math.PI * 2;
			const rr = r * (1 + 0.08 * Math.sin(a * 3 + k) + 0.05 * Math.sin(a * 5 - k * 2));
			return `${i ? 'L' : 'M'} ${width * 0.55 + Math.cos(a) * rr * 1.1} ${720 + Math.sin(a) * rr}`;
		}).join(' ');
		return <path key={k} d={`${pth} Z`} fill="none" stroke={`${INK}14`} strokeWidth={3} />;
	});
	const dot = (x: number, y: number, label: string, appear: number, big: boolean) => (
		<div style={{position: 'absolute', left: x, top: y, translate: '-50% -50%'}}>
			<Appear at={appear} from="pop">
				<div style={{display: 'flex', flexDirection: big ? 'column' : 'row', alignItems: 'center', gap: big ? 22 : 18}}>
					<div style={{width: big ? 40 : 26, height: big ? 40 : 26, borderRadius: '50%', background: big ? p.brand.primary : INK,
						boxShadow: big ? `0 0 0 12px ${p.brand.primary}33, 0 0 40px ${p.brand.primary}` : 'none'}} />
					<Heading size={big ? 74 : 46} style={{whiteSpace: 'nowrap', marginTop: big ? 6 : 0}}>{label}</Heading>
				</div>
			</Appear>
		</div>
	);
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{scale: zoom, transformOrigin: `${A.x}px ${A.y}px`}}>
				<AbsoluteFill style={{backgroundImage: `linear-gradient(${INK}0d 1px, transparent 1px), linear-gradient(90deg, ${INK}0d 1px, transparent 1px)`,
					backgroundSize: '72px 72px'}} />
				<svg width={width} height={1920} style={{position: 'absolute', inset: 0}}>
					<defs><filter id="routeGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="10" /></filter></defs>
					{contours}
					<path d={d} fill="none" stroke={p.brand.primary} strokeWidth={22} strokeLinecap="round" opacity={0.45} filter="url(#routeGlow)"
						strokeDasharray={len} strokeDashoffset={len * (1 - draw)} />
					<path d={d} fill="none" stroke={p.brand.primary} strokeWidth={9} strokeLinecap="round" strokeDasharray={`${len}`} strokeDashoffset={len * (1 - draw)} />
				</svg>
				{/* pulsing rings on the destination */}
				{[0, 1, 2].map((k) => {
					const ph = (((frame - 6 + k * 14) % 42) + 42) % 42 / 42;
					return frame < 6 ? null : <div key={k} style={{position: 'absolute', left: B.x, top: B.y, width: 120, height: 120, translate: '-50% -50%',
						borderRadius: '50%', border: `5px solid ${p.brand.primary}`, scale: 0.3 + ph * 2.4, opacity: (1 - ph) * 0.7}} />;
				})}
				{draw > 0 && draw < 1 ? (
					<div style={{position: 'absolute', left: rider.x, top: rider.y, width: 34, height: 34, translate: '-50% -50%', borderRadius: '50%',
						background: '#fff', border: `8px solid ${p.brand.primary}`, boxShadow: `0 0 30px ${p.brand.primary}`}} />
				) : null}
				{dot(A.x, A.y, s.from, 4, false)}
				{dot(B.x, B.y + 30, s.to, 2, true)}
				<div style={{position: 'absolute', left: 300, top: 690, translate: '-50% -50%'}}>
					<Appear at={at} from="pop"><Stamp text={s.distance} at={at} color={p.brand.primary} size={62} rotate={-7} /></Appear>
				</div>
			</AbsoluteFill>
			<div style={{position: 'absolute', left: safe.left, top: ZONE.top}}>
				<Appear at={0} from="left">
					<div style={{fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: 30, letterSpacing: '0.3em', color: `${INK}99`}}>{s.region}</div>
				</Appear>
			</div>
			<div style={{position: 'absolute', left: safe.left, right: safe.right, top: 1090, textAlign: 'center'}}>
				<Heading size={70}><Highlight startFrame={local(s.noteAt) + 8}><Kinetic text={s.note} at={local(s.noteAt)} /></Highlight></Heading>
			</div>
		</AbsoluteFill>
	);
};

const PhoneIcon: React.FC<{readonly color: string}> = ({color}) => (
	<svg width={150} height={200} viewBox="0 0 170 220">
		<rect x={30} y={10} width={110} height={200} rx={22} fill="none" stroke={color} strokeWidth={10} />
		<rect x={62} y={26} width={46} height={8} rx={4} fill={color} />
		<circle cx={85} cy={186} r={9} fill={color} />
	</svg>
);

const CourierIcon: React.FC<{readonly color: string}> = ({color}) => (
	<svg width={220} height={200} viewBox="0 0 240 220">
		<circle cx={55} cy={160} r={40} fill="none" stroke={color} strokeWidth={10} />
		<circle cx={185} cy={160} r={40} fill="none" stroke={color} strokeWidth={10} />
		<path d="M55 160 L100 95 L150 95 L185 160 M100 95 L120 160 L150 95" fill="none" stroke={color} strokeWidth={10} strokeLinejoin="round" />
		<rect x={70} y={40} width={60} height={50} rx={6} fill={color} />
	</svg>
);

const Cross: React.FC<{readonly at: number; readonly color: string; readonly size?: number}> = ({at, color, size = 260}) => {
	const frame = useCurrentFrame();
	const a = interpolate(frame, [at, at + 6], [0, 1], clamp);
	const b = interpolate(frame, [at + 4, at + 10], [0, 1], clamp);
	const L = size;
	return (
		<svg width={L} height={L} viewBox={`0 0 ${L} ${L}`}>
			<line x1={24} y1={24} x2={L - 24} y2={L - 24} stroke={color} strokeWidth={24} strokeLinecap="round" strokeDasharray={L * 1.4} strokeDashoffset={L * 1.4 * (1 - a)} />
			<line x1={L - 24} y1={24} x2={24} y2={L - 24} stroke={color} strokeWidth={24} strokeLinecap="round" strokeDasharray={L * 1.4} strokeDashoffset={L * 1.4 * (1 - b)} />
		</svg>
	);
};

const ProblemScene: React.FC<{readonly s: S<'problem'>; readonly p: VoxStoryProps}> = ({s, p}) => {
	const {local} = useCue(s);
	return (
		<Zone style={{gap: 64}}>
			<div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 20}}>
				{s.wants.map((w, i) => (
					<Appear key={w.text} at={local(w.at)} from="pop">
						<div style={{rotate: `${[-3, 2, -2, 3][i % 4]}deg`, border: `5px solid ${INK}`, borderRadius: 999, padding: '10px 34px', background: '#fffdf6',
							boxShadow: `6px 6px 0 ${INK}`}}>
							<Heading size={58}>{w.text}</Heading>
						</div>
					</Appear>
				))}
			</div>
			<div style={{display: 'flex', gap: 36, alignItems: 'flex-start'}}>
				{s.items.map((it, i) => (
					<Appear key={it.label} at={local(it.at)} from={i % 2 ? 'right' : 'left'}>
						<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22, width: 400}}>
							<div style={{position: 'relative', width: 380, height: 300, background: '#fffdf6', border: `5px solid ${INK}`, borderRadius: 30,
								display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `10px 10px 0 ${INK}`, rotate: `${i % 2 ? 2 : -2}deg`}}>
								{it.icon === 'phone' ? <PhoneIcon color={INK} /> : <CourierIcon color={INK} />}
								<div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
									<Cross at={local(s.verdictAt) + i * 5} color={p.brand.primary} />
								</div>
							</div>
							<Heading size={46}>{it.label}</Heading>
						</div>
					</Appear>
				))}
			</div>
			<Heading size={74}><Highlight startFrame={local(s.verdictAt) + 6}><Kinetic text={s.verdict} at={local(s.verdictAt)} stagger={2} /></Highlight></Heading>
		</Zone>
	);
};

const NotebookScene: React.FC<{readonly s: S<'notebook'>}> = ({s}) => {
	const {frame, local} = useCue(s);
	return (
		<Zone>
			<div style={{position: 'relative', width: 880, padding: '70px 50px 90px 120px', background: '#fffdf6', rotate: `${-2 + Math.sin(frame / 40) * 0.6}deg`,
				boxShadow: '0 30px 70px #0004', backgroundImage: 'repeating-linear-gradient(transparent 0 85px, #7aa7d633 85px 88px)',
				backgroundPosition: '0 150px', textAlign: 'left'}}>
				<div style={{position: 'absolute', left: 92, top: 0, bottom: 0, width: 4, background: '#e5737388'}} />
				{[0, 1, 2, 3, 4, 5].map((k) => <div key={k} style={{position: 'absolute', left: 30, top: 120 + k * 150, width: 30, height: 30, borderRadius: '50%',
					background: PAPER, boxShadow: 'inset 0 3px 6px #0003'}} />)}
				<Tape style={{top: -16, right: 60, rotate: '6deg'}} />
				<Heading size={66} style={{marginBottom: 44}}><Kinetic text={s.title} at={4} /></Heading>
				{s.lines.map((l) => (
					<div key={l.text} style={{fontFamily: FONT_FAMILY, fontWeight: 600, fontSize: 54, color: '#1d3557', lineHeight: '88px'}}>
						<Typewriter at={local(l.at) - 2} length={Math.min(18, 4 + l.text.length * 0.6)}>
							<Highlight startFrame={local(l.at) + 16}>{l.text}</Highlight>
						</Typewriter>
					</div>
				))}
			</div>
		</Zone>
	);
};

const CounterScene: React.FC<{readonly s: S<'counter'>; readonly p: VoxStoryProps}> = ({s, p}) => {
	const {frame, fps, local} = useCue(s);
	const c = local(s.countAt);
	const v = interpolate(frame, [c - 18, c + 10], [0, s.value], {...clamp, easing: Easing.out(Easing.cubic)});
	const landed = frame >= c + 10;
	const suffix = spring({frame: frame - c - 10, fps, config: {damping: 10, stiffness: 240}});
	const cols = 20;
	const rows = 10;
	// dots light up in a ripple from the centre
	const order = Array.from({length: cols * rows}, (_, i) => ({i, d: Math.hypot((i % cols) - cols / 2 + 0.5, Math.floor(i / cols) - rows / 2 + 0.5) + random(`dot${i}`) * 1.5}))
		.sort((a, b) => a.d - b.d).reduce<Record<number, number>>((acc, o, rank) => ({...acc, [o.i]: rank}), {});
	return (
		<Zone style={{gap: 26, justifyContent: 'flex-start', paddingTop: 10}}>
			<div style={{display: 'flex', alignItems: 'flex-start'}}>
				<Odometer value={v} digits={String(s.value).length} size={300} color={p.brand.primary} />
				<div style={{fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: 200, color: p.brand.primary, lineHeight: 1.2, scale: landed ? suffix : 0}}>{s.suffix}</div>
			</div>
			<Heading size={56}><Kinetic text={s.label} at={c - 6} stagger={2} /></Heading>
			<div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 16}}>
				{s.tags.map((t) => (
					<Appear key={t.text} at={local(t.at)} from="pop">
						<div style={{fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: 36, color: INK, border: `4px solid ${INK}`, borderRadius: 999, padding: '8px 26px',
							background: '#fffdf6', boxShadow: `4px 4px 0 ${INK}`}}>{t.text}</div>
					</Appear>
				))}
			</div>
			<div style={{marginTop: 14, display: 'grid', gridTemplateColumns: `repeat(${cols}, 30px)`, gap: 12}}>
				{Array.from({length: cols * rows}, (_, i) => {
					const lit = c - 18 + (order[i] / (cols * rows)) * 28;
					const k = frame - lit;
					return <div key={i} style={{width: 30, height: 30, borderRadius: '50%', background: k >= 0 ? (i % 9 === 4 ? p.brand.primary : INK) : `${INK}14`,
						scale: k >= 0 ? interpolate(k, [0, 4, 9], [0.2, 1.4, 1], clamp) : 0.7}} />;
				})}
			</div>
		</Zone>
	);
};

const FindingsScene: React.FC<{readonly s: S<'findings'>; readonly p: VoxStoryProps}> = ({s, p}) => {
	const {frame, local} = useCue(s);
	return (
		<Zone style={{gap: 24}}>
			<Heading size={84} style={{marginBottom: 18}}><Kinetic text={s.title} at={3} /></Heading>
			{s.items.map((it, i) => {
				const at = local(it.at) - 4;
				const check = interpolate(frame, [at + 8, at + 16], [0, 1], clamp);
				return (
					<Appear key={it.text} at={at} from={i % 2 ? 'right' : 'left'} style={{width: '100%'}}>
						<div style={{display: 'flex', alignItems: 'center', gap: 24, background: '#fffdf6', border: `5px solid ${INK}`, borderRadius: 26,
							padding: '20px 26px', boxShadow: `8px 8px 0 ${INK}`, rotate: `${i % 2 ? 1 : -1}deg`, textAlign: 'left'}}>
							<div style={{flex: 'none', width: 72, height: 72, borderRadius: '50%', background: p.brand.primary, display: 'flex', alignItems: 'center',
								justifyContent: 'center'}}>
								<svg width={44} height={44} viewBox="0 0 44 44">
									<path d="M8 23 L18 33 L37 11" fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round"
										strokeDasharray={48} strokeDashoffset={48 * (1 - check)} />
								</svg>
							</div>
							<Heading size={48}><Highlight startFrame={at + 10}>{it.text}</Highlight></Heading>
						</div>
					</Appear>
				);
			})}
		</Zone>
	);
};

const GapScene: React.FC<{readonly s: S<'gap'>; readonly p: VoxStoryProps}> = ({s, p}) => {
	const {frame, fps} = useCue(s);
	const open = interpolate(frame, [0.3 * fps, 1.2 * fps], [0, 1], {...clamp, easing: Easing.out(Easing.back(1.6))});
	const label: CSSProperties = {color: `${INK}88`, letterSpacing: '0.2em', marginBottom: 14};
	return (
		<Zone>
			<Appear at={2}>
				<Heading size={30} style={label}>{s.existingLabel ?? 'WHAT EXISTED'}</Heading>
				<Heading size={56}>{s.existing}</Heading>
			</Appear>
			<div style={{width: '100%', height: interpolate(open, [0, 1], [30, 400]), margin: '40px 0', position: 'relative', overflow: 'hidden',
				borderTop: `12px solid ${p.brand.primary}`, borderBottom: `12px solid ${p.brand.primary}`, display: 'flex', alignItems: 'center', justifyContent: 'center',
				backgroundImage: `repeating-linear-gradient(45deg, ${p.brand.primary}26 0 18px, transparent 18px 36px)`, backgroundPosition: `${frame * 2}px 0`}}>
				<div style={{opacity: open > 0.6 ? 1 : 0}}><Stamp text={s.title} at={Math.round(1.1 * fps)} color={p.brand.primary} size={96} rotate={-6} /></div>
			</div>
			<Appear at={Math.round(0.9 * fps)}>
				<Heading size={30} style={label}>{s.neededLabel ?? 'WHAT PEOPLE NEEDED'}</Heading>
				<Heading size={56}>{s.needed}</Heading>
			</Appear>
		</Zone>
	);
};

const Logo: React.FC<{readonly p: VoxStoryProps; readonly size: number; readonly shineAt?: number}> = ({p, size, shineAt}) => (
	<div style={{position: 'relative', width: size, height: size, borderRadius: size * 0.22, background: p.brand.primary, display: 'flex', alignItems: 'center',
		justifyContent: 'center', boxShadow: `0 20px 50px #0004, 0 0 80px ${p.brand.primary}66`, overflow: 'hidden'}}>
		{has(p.brand.logo) ? <Img src={staticFile(p.brand.logo)} style={{width: '68%', height: '68%', objectFit: 'contain'}} /> : null}
		{shineAt === undefined ? null : <Shine at={shineAt} length={20} radius={size * 0.22} />}
	</div>
);

const StampScene: React.FC<{readonly s: S<'stamp'>; readonly p: VoxStoryProps}> = ({s, p}) => {
	const {frame} = useCue(s);
	return (
		<Zone style={{gap: 40}}>
			<div style={{position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
				<div style={{position: 'absolute', width: 1500, height: 1500}}><LightRays color={`${p.brand.primary}40`} opacity={1} at={2} /></div>
				<Shockwave at={3} color={p.brand.primary} size={380} />
				<Shockwave at={7} color={MARKER} size={380} />
				<div style={{scale: interpolate(frame, [0, 5, 9], [2.8, 0.93, 1], clamp), rotate: `${interpolate(frame, [0, 9], [-16, -3], clamp)}deg`,
					opacity: interpolate(frame, [0, 3], [0, 1], clamp)}}>
					<Logo p={p} size={340} shineAt={14} />
				</div>
				<Burst at={4} colors={[p.brand.primary, MARKER, p.brand.accent, INK, '#ffffff']} count={56} />
			</div>
			<Heading size={170} style={{letterSpacing: '-0.04em'}}><Kinetic text={s.title} at={8} /></Heading>
			<Stamp text={s.sub} at={14} color={p.brand.primary} size={54} rotate={4} />
		</Zone>
	);
};

/** `name` is the explicit icon, or the item text (English keywords) when no icon is set. */
const ServiceIcon: React.FC<{readonly name: string; readonly color: string}> = ({name, color}) => {
	const n = name.toLowerCase();
	const st = {fill: 'none', stroke: color, strokeWidth: 9, strokeLinecap: 'round', strokeLinejoin: 'round'} as const;
	return (
		<svg width={110} height={110} viewBox="0 0 120 120">
			{n.includes('food') ? <><path d="M14 58 H106 A46 46 0 0 1 14 58 Z" {...st} /><path d="M44 40 C38 30 50 24 44 14 M64 40 C58 30 70 24 64 14 M84 40 C78 30 90 24 84 14" {...st} /></>
				: n.includes('grocer') ? <><path d="M14 46 H106 L94 104 H26 Z" {...st} /><path d="M38 46 L52 14 M82 46 L68 14 M44 66 V86 M60 66 V86 M76 66 V86" {...st} /></>
				: n.includes('pharm') ? <><rect x={14} y={14} width={92} height={92} rx={24} {...st} /><path d="M60 36 V84 M36 60 H84" {...st} strokeWidth={14} /></>
				: <><path d="M14 38 L60 16 L106 38 V86 L60 108 L14 86 Z M14 38 L60 60 L106 38 M60 60 V108" {...st} /><path d="M37 27 L83 49" {...st} /></>}
		</svg>
	);
};

const ServicesScene: React.FC<{readonly s: S<'services'>; readonly p: VoxStoryProps}> = ({s, p}) => {
	const {frame, fps, local} = useCue(s);
	return (
		<Zone style={{gap: 60}}>
			<Heading size={88}><Highlight startFrame={8}><Kinetic text={s.title} at={2} /></Highlight></Heading>
			<div style={{display: 'grid', gridTemplateColumns: 'repeat(2, 410px)', gap: 34, perspective: 1600}}>
				{s.items.map((it, i) => {
					const at = local(it.at) - 4;
					const sp = spring({frame: frame - at, fps, config: {damping: 12, stiffness: 150}});
					const red = i === 0 || i === 3;
					return (
						<div key={it.text} style={{position: 'relative', height: 300, background: red ? p.brand.primary : '#fffdf6', border: `5px solid ${INK}`, borderRadius: 32,
							display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18, boxShadow: `10px 10px 0 ${INK}`,
							transform: `rotateX(${(1 - sp) * -110}deg) rotate(${[-3, 2, 2, -3][i % 4]}deg)`, transformOrigin: 'top center', opacity: sp > 0.02 ? 1 : 0,
							overflow: 'hidden'}}>
							<ServiceIcon name={it.icon ?? it.text} color={red ? '#fff' : INK} />
							<Heading size={54} style={{color: red ? '#fff' : INK}}>{it.text}</Heading>
							<Shine at={at + 12} />
						</div>
					);
				})}
			</div>
		</Zone>
	);
};

const ScreensScene: React.FC<{readonly s: S<'screens'>}> = ({s}) => {
	const {local} = useCue(s);
	return (
		<Zone style={{flexDirection: 'row', gap: 30, alignItems: 'flex-start'}}>
			{s.items.map((it, i) => (
				<div key={it.label} style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 44, marginTop: i % 2 ? 90 : 0}}>
					<CutOut src={it.image} width={390} height={780} rotate={i % 2 ? 3 : -3} at={local(it.at) - 4} objectPosition="top" tilt={i % 2 ? -14 : 14} />
					<Appear at={local(it.at) + 4}><Heading size={50}><Highlight startFrame={local(it.at) + 10}>{it.label}</Highlight></Heading></Appear>
				</div>
			))}
		</Zone>
	);
};

const PhotoScene: React.FC<{readonly s: S<'photo'>; readonly p: VoxStoryProps}> = ({s, p}) => {
	const {frame, local} = useCue(s);
	const {durationInFrames} = useVideoConfig();
	const safe = useSafeArea();
	const kb = interpolate(frame, [0, durationInFrames], [1.2, 1], clamp);
	const focus = interpolate(frame, [0, 26], [16, 0], {...clamp, easing: Easing.out(Easing.quad)});
	return (
		<AbsoluteFill style={{background: INK}}>
			{has(s.image) ? <Img src={staticFile(s.image)} style={{width: '100%', height: '100%', objectFit: 'cover', scale: kb, filter: focus > 0.2 ? `blur(${focus}px)` : undefined}} />
				: null}
			<AbsoluteFill style={{background: 'linear-gradient(to bottom, #0000 30%, #000000c0 62%, #000000e0 100%)'}} />
			<div style={{position: 'absolute', left: safe.left, right: safe.right, top: 840, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 40,
				textAlign: 'center'}}>
				<Appear at={8} from="pop"><Logo p={p} size={170} shineAt={22} /></Appear>
				<Heading size={84} style={{color: '#fff'}}>
					<Highlight startFrame={local(s.captionAt) + 8} color={p.brand.primary}><Kinetic text={s.caption} at={local(s.captionAt)} stagger={2} /></Highlight>
				</Heading>
			</div>
		</AbsoluteFill>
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

/** Editorial sound design: a whoosh per transition, pops on highlights, stamps on stamps, a riser into the logo. */
const SceneSfx: React.FC<{readonly scenes: VoxScene[]}> = ({scenes}) => (
	<>
		{scenes.map((s, i) => (
			<Fx key={`sw${i}`} at={Math.max(0, s.start - 0.1)} name={TRANSITION[s.type] === 'whip' || TRANSITION[s.type] === 'spin' ? 'whoosh-medium' : 'swoosh-fast'}
				volume={0.25} />
		))}
		{scenes.flatMap((s, i) => {
			const cues: {at: number; name: string; v: number}[] = [];
			if (s.type === 'map') cues.push({at: s.distanceAt, name: 'hit-punch', v: 0.35});
			if (s.type === 'problem') {
				s.wants.forEach((w) => cues.push({at: w.at, name: 'pop-bubble', v: 0.22}));
				cues.push({at: s.verdictAt, name: 'hit-punch', v: 0.4});
			}
			if (s.type === 'notebook') s.lines.forEach((l) => cues.push({at: l.at, name: 'typing', v: 0.18}));
			if (s.type === 'counter') cues.push({at: s.countAt + 0.3, name: 'pop-bubble', v: 0.35});
			if (s.type === 'findings') s.items.forEach((it) => cues.push({at: it.at + 0.13, name: 'pop-bubble', v: 0.22}));
			if (s.type === 'gap') cues.push({at: s.start, name: 'click-ui', v: 0.35}, {at: s.start + 1.1, name: 'impact-boom', v: 0.3});
			if (s.type === 'stamp') cues.push({at: Math.max(0, s.start - 1.0), name: 'reverse-swell', v: 0.28}, {at: s.start, name: 'impact-boom', v: 0.45});
			if (s.type === 'services') s.items.forEach((it) => cues.push({at: it.at - 0.1, name: 'pop-bubble', v: 0.25}));
			if (s.type === 'screens') s.items.forEach((it) => cues.push({at: it.at - 0.13, name: 'click-ui', v: 0.4}));
			if (s.type === 'photo') cues.push({at: s.captionAt, name: 'ding-bell', v: 0.3});
			return cues.map((c, j) => <Fx key={`c${i}-${j}`} at={c.at} name={c.name} volume={c.v} />);
		})}
	</>
);
