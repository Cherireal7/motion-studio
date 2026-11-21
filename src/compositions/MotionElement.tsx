import type {ReactNode} from 'react';
import {AbsoluteFill, Easing, type CalculateMetadataFunction, interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {z} from 'zod';
import {Icon, STROKES} from '../components/graphics';
import {motionElementSchema, type MotionElementKind} from '../schemas/MotionElement';
import {fontStack} from '../theme/typefaces';

type Props = z.infer<typeof motionElementSchema>;
type El = {readonly color: string; readonly accent: string; readonly text: string};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const calculateMotionElementMetadata: CalculateMetadataFunction<Props> = ({props}) => ({
	durationInFrames: Math.round(props.seconds * 30),
});

const Canvas: React.FC<{readonly children: ReactNode}> = ({children}) => (
	<svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

/** Stroke paths that draw themselves one after another. */
const DrawOn: React.FC<{readonly paths: readonly string[]; readonly color: string; readonly sw?: number; readonly frames?: number}> = ({
	paths, color, sw = 22, frames = 18,
}) => {
	const f = useCurrentFrame();
	return (
		<Canvas>
			{paths.map((d, i) => {
				const from = 4 + (i === 0 ? 0 : frames + (i - 1) * 5);
				const p = interpolate(f, [from, from + (i === 0 ? frames : 6)], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
				return (
					<path key={d} d={d} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
						pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} opacity={p > 0 ? 1 : 0} />
				);
			})}
		</Canvas>
	);
};

const Tap: React.FC<El> = ({color, accent}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const cycle = Math.round(fps * 1.1);
	const t = f % cycle;
	const press = interpolate(t, [6, 10, 16], [1, 0.78, 1], clamp);
	const ring = interpolate(t, [9, 30], [0, 1], clamp);
	const show = interpolate(f, [0, 5], [0, 1], clamp);
	return (
		<Canvas>
			<circle cx={540} cy={960} r={60 + ring * 120} fill="none" stroke={accent} strokeWidth={10 * (1 - ring)} opacity={(1 - ring) * show} />
			<circle cx={540} cy={960} r={56 * press} fill={color} opacity={0.92 * show} />
			<circle cx={540} cy={960} r={56 * press} fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth={4} opacity={show} />
		</Canvas>
	);
};

const SwipeUp: React.FC<El> = ({color, accent, text}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const cycle = Math.round(fps * 1.5);
	const t = (f % cycle) / cycle;
	const y = interpolate(t, [0.1, 0.7], [1180, 820], {...clamp, easing: Easing.inOut(Easing.cubic)});
	const a = interpolate(t, [0, 0.1, 0.7, 0.9], [0, 1, 1, 0], clamp);
	return (
		<Canvas>
			{[0, 1, 2].map((i) => {
				const ca = interpolate((t + 1 - i * 0.14) % 1, [0, 0.3, 0.6], [0.15, 1, 0.15], clamp);
				return <path key={i} d={`M470 ${760 - i * 70} L540 ${700 - i * 70} L610 ${760 - i * 70}`} fill="none" stroke={accent} strokeWidth={16}
					strokeLinecap="round" strokeLinejoin="round" opacity={ca} />;
			})}
			<rect x={512} y={y} width={56} height={1180 - y + 56} rx={28} fill={color} opacity={0.28 * a} />
			<circle cx={540} cy={y + 28} r={42} fill={color} opacity={0.95 * a} />
			{text ? <text x={540} y={1330} textAnchor="middle" fontFamily={fontStack('poppins')} fontWeight={600} fontSize={52} fill={color}>{text}</text> : null}
		</Canvas>
	);
};

const HeartBurst: React.FC<El> = ({color, accent}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const pop = spring({frame: f - 4, fps, config: {damping: 9, stiffness: 180}});
	const fly = interpolate(f, [8, 34], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
			{Array.from({length: 14}, (_, i) => {
				const a = (i / 14) * Math.PI * 2 + random(`ha${i}`) * 0.3;
				const d = (240 + random(`hd${i}`) * 180) * fly;
				const size = 40 + random(`hs${i}`) * 44;
				return (
					<div key={i} style={{position: 'absolute', translate: `${Math.cos(a) * d}px ${Math.sin(a) * d - fly * 40}px`, opacity: f < 8 ? 0 : 1 - fly ** 2,
						rotate: `${(random(`hr${i}`) - 0.5) * 60}deg`}}>
						{i % 3 === 0 ? <div style={{width: size * 0.4, height: size * 0.4, borderRadius: '50%', background: color}} /> : <Icon name="heart" size={size} color={i % 2 ? accent : color} />}
					</div>
				);
			})}
			<div style={{scale: pop, filter: 'drop-shadow(0 16px 30px rgba(0,0,0,0.3))'}}><Icon name="heart" size={360} color={accent} /></div>
		</AbsoluteFill>
	);
};

const FollowButton: React.FC<El> = ({color, accent, text}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const inP = spring({frame: f - 3, fps, config: {damping: 13, stiffness: 170}});
	const at = Math.round(fps * 1.1);
	const press = interpolate(f, [at - 4, at, at + 6], [1, 0.9, 1], clamp);
	const done = spring({frame: f - at, fps, config: {damping: 200}});
	const cursor = interpolate(f, [at - 16, at - 3], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	const label = text || 'Follow';
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
			<div style={{position: 'relative', scale: inP * press, display: 'flex', alignItems: 'center', gap: 28, padding: '44px 84px', borderRadius: 120,
				background: done > 0.5 ? color : accent, boxShadow: '0 20px 50px rgba(0,0,0,0.3)',
				fontFamily: fontStack('poppins'), fontWeight: 800, fontSize: 84, color: done > 0.5 ? '#101014' : color}}>
				{done > 0.5 ? <div style={{scale: interpolate(done, [0.5, 1], [0, 1])}}><Icon name="check" size={84} color="#101014" strokeWidth={15} /></div> : <span style={{fontSize: 96, lineHeight: 0.8}}>+</span>}
				<span>{label}</span>
			</div>
			<div style={{position: 'absolute', left: 540 + (1 - cursor) * 260 + 150, top: 960 + (1 - cursor) * 320 + 30, width: 70, height: 70, borderRadius: '50%',
				background: 'rgba(255,255,255,0.85)', border: '5px solid rgba(0,0,0,0.25)', opacity: interpolate(f, [at - 16, at - 12, at + 8, at + 14], [0, 1, 1, 0], clamp),
				scale: interpolate(f, [at - 3, at, at + 5], [1, 0.75, 1], clamp)}} />
		</AbsoluteFill>
	);
};

const Checkmark: React.FC<El> = ({color, accent}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const pop = spring({frame: f - 3, fps, config: {damping: 11, stiffness: 180}});
	const draw = interpolate(f, [10, 22], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	const ring = interpolate(f, [10, 34], [0, 1], clamp);
	return (
		<Canvas>
			<circle cx={540} cy={960} r={200 + ring * 130} fill="none" stroke={accent} strokeWidth={14 * (1 - ring)} opacity={f < 10 ? 0 : 1 - ring} />
			<g transform={`translate(540 960) scale(${pop}) translate(-540 -960)`}>
				<circle cx={540} cy={960} r={200} fill={accent} />
				<path d="M440 965 L512 1040 L650 880" fill="none" stroke={color} strokeWidth={34} strokeLinecap="round" strokeLinejoin="round"
					pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} opacity={draw > 0 ? 1 : 0} />
			</g>
		</Canvas>
	);
};

const Confetti: React.FC<El> = ({color, accent}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = Math.max(0, f - 3) / fps;
	const colors = [accent, color, '#FFD400', '#34C759', '#3B82F6', '#FF3B30'];
	return (
		<AbsoluteFill>
			{Array.from({length: 90}, (_, i) => {
				const a = -Math.PI / 2 + (random(`ca${i}`) - 0.5) * 1.9;
				const v = 900 + random(`cv${i}`) * 1500;
				const drag = 1 - Math.exp(-t * 2.2);
				const x = 540 + (Math.cos(a) * v * drag) / 2.2 + Math.sin(t * 5 + i) * 18;
				const y = 1300 + (Math.sin(a) * v * drag) / 2.2 + 620 * t * t;
				const w = 16 + random(`cw${i}`) * 20;
				return (
					<div key={i} style={{position: 'absolute', left: x, top: y, width: w, height: w * (i % 3 === 0 ? 1 : 0.45), background: colors[i % colors.length],
						borderRadius: i % 3 === 0 ? '50%' : 3, opacity: f < 3 ? 0 : interpolate(t, [1.6, 2.5], [1, 0], clamp),
						transform: `rotate(${t * (200 + random(`cr${i}`) * 500)}deg) rotateX(${t * (300 + random(`cx${i}`) * 400)}deg)`}} />
				);
			})}
		</AbsoluteFill>
	);
};

const Countdown: React.FC<El> = ({color, accent}) => {
	const f = useCurrentFrame();
	const {fps, durationInFrames} = useVideoConfig();
	const per = Math.floor(durationInFrames / 3);
	const n = Math.min(2, Math.floor(f / per));
	const t = f - n * per;
	const slam = spring({frame: t, fps, config: {damping: 14, stiffness: 220}});
	const sweep = interpolate(t, [0, per], [0, 1], clamp);
	const C = 2 * Math.PI * 300;
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
			<Canvas>
				<circle cx={540} cy={960} r={300} fill="rgba(10,10,14,0.55)" />
				<circle cx={540} cy={960} r={300} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth={18} />
				<circle cx={540} cy={960} r={300} fill="none" stroke={accent} strokeWidth={18} strokeLinecap="round" strokeDasharray={C}
					strokeDashoffset={C * (1 - sweep)} transform="rotate(-90 540 960)" />
			</Canvas>
			<div style={{fontFamily: fontStack('bebas'), fontSize: 420, color, lineHeight: 1, marginTop: 30, scale: interpolate(slam, [0, 1], [1.9, 1]),
				opacity: interpolate(t, [0, 3, per - 5, per], [0, 1, 1, n === 2 ? 1 : 0.2], clamp)}}>{3 - n}</div>
		</AbsoluteFill>
	);
};

const ProgressFill: React.FC<El> = ({color, accent}) => {
	const f = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const p = interpolate(f, [6, durationInFrames - 16], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
	return (
		<AbsoluteFill>
			<Canvas>
				<rect x={140} y={930} width={800} height={60} rx={30} fill="rgba(255,255,255,0.28)" />
				<rect x={140} y={930} width={60 + 740 * p} height={60} rx={30} fill={accent} />
			</Canvas>
			<div style={{position: 'absolute', left: 0, right: 0, top: 1020, textAlign: 'center', fontFamily: fontStack('mono'), fontWeight: 700, fontSize: 64, color}}>
				{Math.round(p * 100)}%
			</div>
		</AbsoluteFill>
	);
};

const Rec: React.FC<El> = ({color}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const on = Math.floor(f / (fps * 0.5)) % 2 === 0;
	const sec = Math.floor(f / fps);
	return (
		<AbsoluteFill>
			<div style={{position: 'absolute', left: 90, top: 215, display: 'flex', alignItems: 'center', gap: 22, fontFamily: fontStack('mono'), fontWeight: 700,
				fontSize: 58, color, textShadow: '0 2px 10px rgba(0,0,0,0.5)'}}>
				<div style={{width: 44, height: 44, borderRadius: '50%', background: '#FF3B30', opacity: on ? 1 : 0.15, boxShadow: on ? '0 0 24px #FF3B30' : 'none'}} />
				<span>REC</span>
				<span style={{opacity: 0.85, marginLeft: 12}}>00:00:{String(sec).padStart(2, '0')}</span>
			</div>
		</AbsoluteFill>
	);
};

const PinDrop: React.FC<El> = ({color, accent, text}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const drop = spring({frame: f - 4, fps, config: {damping: 10, stiffness: 150}});
	const ring = interpolate(f, [12, 40], [0, 1], clamp);
	const lab = spring({frame: f - 20, fps, config: {damping: 200}});
	return (
		<AbsoluteFill>
			<Canvas>
				<ellipse cx={540} cy={1090} rx={70 + ring * 180} ry={(70 + ring * 180) * 0.3} fill="none" stroke={accent} strokeWidth={8} opacity={f < 12 ? 0 : 1 - ring} />
				<ellipse cx={540} cy={1090} rx={70 * drop} ry={18 * drop} fill="rgba(0,0,0,0.35)" />
			</Canvas>
			<div style={{position: 'absolute', left: 540 - 150, top: 800 - (1 - drop) * 700, opacity: f < 4 ? 0 : 1, filter: 'drop-shadow(0 14px 22px rgba(0,0,0,0.3))'}}>
				<Icon name="location-pin" size={300} color={accent} />
			</div>
			{text ? (
				<div style={{position: 'absolute', left: 0, right: 0, top: 1160, display: 'flex', justifyContent: 'center', opacity: lab, translate: `0 ${(1 - lab) * 30}px`}}>
					<div style={{background: 'rgba(12,12,18,0.88)', color, padding: '22px 46px', borderRadius: 60, fontFamily: fontStack('poppins'), fontWeight: 600, fontSize: 56}}>{text}</div>
				</div>
			) : null}
		</AbsoluteFill>
	);
};

const Notification: React.FC<El> = ({color, accent, text}) => {
	const f = useCurrentFrame();
	const {fps, durationInFrames} = useVideoConfig();
	const inP = spring({frame: f - 4, fps, config: {damping: 14, stiffness: 160}});
	const outP = spring({frame: f - (durationInFrames - 14), fps, config: {damping: 200}});
	const ringing = Math.sin(Math.max(0, f - 8) * 0.9) * 14 * Math.exp(-Math.max(0, f - 8) / 14);
	return (
		<AbsoluteFill>
			<div style={{position: 'absolute', left: 70, right: 70, top: 210, translate: `0 ${(1 - inP + outP) * -520}px`, display: 'flex', alignItems: 'center', gap: 34,
				background: 'rgba(250,250,252,0.96)', borderRadius: 54, padding: '40px 46px', boxShadow: '0 24px 60px rgba(0,0,0,0.35)'}}>
				<div style={{width: 130, height: 130, borderRadius: 36, background: accent, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
					<div style={{rotate: `${ringing}deg`, transformOrigin: '50% 10%'}}><Icon name="bell" size={78} color={color} /></div>
				</div>
				<div style={{display: 'flex', flexDirection: 'column', gap: 18, flex: 1, minWidth: 0}}>
					<div style={{fontFamily: fontStack('inter'), fontWeight: 800, fontSize: 52, color: '#101014', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{text || 'New notification'}</div>
					<div style={{height: 22, width: '78%', borderRadius: 11, background: 'rgba(16,16,20,0.18)'}} />
				</div>
			</div>
		</AbsoluteFill>
	);
};

const RENDER: Record<MotionElementKind, (p: El) => ReactNode> = {
	'arrow-draw-on': (p) => <DrawOn paths={STROKES['arrow-curved-right']} color={p.color} />,
	'circle-draw-on': (p) => <DrawOn paths={STROKES['circle-highlight']} color={p.color} frames={20} />,
	'underline-draw-on': (p) => <DrawOn paths={STROKES['underline-scribble']} color={p.color} frames={16} />,
	'tap-indicator': (p) => <Tap {...p} />,
	'swipe-up': (p) => <SwipeUp {...p} />,
	'heart-burst': (p) => <HeartBurst {...p} />,
	'follow-button-press': (p) => <FollowButton {...p} />,
	'checkmark-pop': (p) => <Checkmark {...p} />,
	'confetti-burst': (p) => <Confetti {...p} />,
	'countdown-3-2-1': (p) => <Countdown {...p} />,
	'progress-bar-fill': (p) => <ProgressFill {...p} />,
	'rec-indicator': (p) => <Rec {...p} />,
	'location-pin-drop': (p) => <PinDrop {...p} />,
	'notification-pop': (p) => <Notification {...p} />,
};
// Loops and self-ending elements skip the global fade-out.
const NO_FADE: readonly MotionElementKind[] = ['rec-indicator', 'swipe-up', 'tap-indicator', 'confetti-burst', 'notification-pop'];

/** TRANSPARENT generic animated overlay (render with alpha: ProRes 4444). */
export const MotionElement: React.FC<Props> = ({kind, color, accent, text}) => {
	const f = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const render = RENDER[kind] ?? RENDER['checkmark-pop'];
	const fade = NO_FADE.includes(kind) ? 1 : interpolate(f, [durationInFrames - 9, durationInFrames - 1], [1, 0], clamp);
	return <AbsoluteFill style={{opacity: fade}}>{render({color, accent, text})}</AbsoluteFill>;
};

export {motionElementSchema};
