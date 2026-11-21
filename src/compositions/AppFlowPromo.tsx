import {Audio, Video} from '@remotion/media';
import type {CSSProperties, ReactNode} from 'react';
import {
	AbsoluteFill, Easing, Img, Sequence, getStaticFiles, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig,
	type CalculateMetadataFunction,
} from 'remotion';
import {Background} from '../components/Background';
import {END_LOGO_LANDS, EndCard3D} from '../components/EndCard3D';
import {
	Bokeh, Burst, Camera, Flash, Grain, Grid3D, Kinetic, LightLeaks, LightRays, Logo3D, Shapes3D, Shockwave, Shot, Sparkles, Text3D, Vignette,
} from '../components/fx';
import {ImageReveal} from '../components/ImageReveal';
import {Music} from '../components/Music';
import {FLOW_TIMING, type AppFlowPromoProps} from '../schemas/AppFlowPromo';
import {FONT_FAMILY} from '../theme/fonts';
import {useSafeArea, useUnit} from '../utils/layout';

export {appFlowPromoSchema} from '../schemas/AppFlowPromo';

/*
 * App update promo, vertical 9:16: opener (AI clip or 3D logo) → real app screens in a 3D phone
 * (taps, four kinds of screen change) → 3D logo end card. Camera drift + impact shake, light leaks,
 * floating 3D shapes, perspective floor, bokeh, confetti; music with SFX kept under it.
 */

const ENTER = 10; // frames a scene transition overlaps the previous scene
const SWAP = 10; // frames a screen change takes inside the phone
const SWAPS = ['slide', 'cube', 'flip', 'zoom'] as const;
type Swap = (typeof SWAPS)[number];
const PHONE = {top: 482, height: 990}; // phone ends above the bottom platform-UI zone (y 1536)
const MUSIC_VOLUME = 0.8;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const has = (src: string) => src !== '' && getStaticFiles().some((f) => f.name === src);

/** Local frame (inside the flow) where screen i's tap lands. */
const tapFrame = (i: number, per: number) => i * per + per - 22;
/** How the phone changes into screen i (i ≥ 1). */
const swapOf = (i: number): Swap => SWAPS[(i - 1) % SWAPS.length];

export const calculateAppFlowMetadata: CalculateMetadataFunction<AppFlowPromoProps> = ({props}) => {
	const fps = 30;
	const T = FLOW_TIMING;
	return {fps, durationInFrames: Math.round((props.openerSeconds + props.screens.length * T.perScreen + props.endSeconds) * fps)};
};

export const AppFlowPromo: React.FC<AppFlowPromoProps> = (p) => {
	const {fps, durationInFrames} = useVideoConfig();
	const opener = Math.round(p.openerSeconds * fps);
	const per = Math.round(FLOW_TIMING.perScreen * fps);
	const n = p.screens.length;
	const flow = per * n;
	const endStart = opener + flow;
	const endLen = durationInFrames - endStart;
	const hookAt = Math.round((p.hookDelay + 0.15) * fps);
	const video = has(p.opener);
	const impacts = [video ? hookAt + 6 : 14, opener + (n - 1) * per + 4, endStart + END_LOGO_LANDS];
	const bg = p.brand.primary;
	return (
		<AbsoluteFill style={{backgroundColor: p.brand.background}}>
			<Camera impacts={impacts} power={0.6}>
				<Sequence durationInFrames={opener + ENTER} name="Opener">
					<Shot id="opener" kind="none" duration={opener + ENTER} enter={0} exit={ENTER} color={p.brand.text} background={bg} push={0.04}>
						<Opener p={p} hookAt={hookAt} />
					</Shot>
				</Sequence>
				<Sequence from={opener} durationInFrames={flow + ENTER} name="Flow">
					<Shot id="flow" kind={video ? 'cube' : 'rise3d'} duration={flow + ENTER} enter={ENTER} exit={ENTER} color={p.brand.text} background={bg} push={0.025}>
						<Flow p={p} per={per} />
					</Shot>
				</Sequence>
				<Sequence from={endStart} durationInFrames={endLen} name="End card">
					<Shot id="end" kind="tunnel" duration={endLen} enter={ENTER} exit={0} color={p.brand.text} background={bg} push={0.03}>
						<End p={p} />
					</Shot>
				</Sequence>
			</Camera>
			<LightLeaks at={[opener, endStart]} colors={[p.brand.accent, '#FFE3B0']} />
			<Flash at={[endStart + END_LOGO_LANDS]} length={6} strength={0.55} />
			<Vignette strength={0.38} />
			<Grain opacity={0.1} />
			<Music src={p.music} volume={MUSIC_VOLUME} />
			{p.sfx ? <Sfx p={p} opener={opener} per={per} hookAt={hookAt} /> : null}
		</AbsoluteFill>
	);
};

/* ------------------------------------------------------------------ opener */

const Opener: React.FC<{readonly p: AppFlowPromoProps; readonly hookAt: number}> = ({p, hookAt}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const u = useUnit();
	const safe = useSafeArea();
	return (
		<AbsoluteFill>
			{has(p.opener) ? (
				<>
					<Video src={staticFile(p.opener)} muted objectFit="cover" style={{width: '100%', height: '100%', scale: interpolate(f, [0, 6 * fps], [1.12, 1], clamp)}} />
					<AbsoluteFill style={{background: `linear-gradient(180deg, transparent 35%, ${p.brand.primary}ee 100%)`,
						opacity: interpolate(f, [p.hookDelay * fps, (p.hookDelay + 0.5) * fps], [0, 1], clamp)}} />
					<Bokeh color="#FFE3B0" count={8} opacity={0.25} seed="opv" />
				</>
			) : (
				<>
					<Background base={p.brand.primary} colorA={p.brand.accent} colorB={p.brand.secondary} intensity={0.5} />
					<LightRays color="#ffffff" opacity={0.12} at={8} />
					<Grid3D color="#ffffff" opacity={0.16} horizon={0.5} />
					<Shapes3D colors={['#ffffff', p.brand.accent, p.brand.secondary]} count={12} seed="op" />
					<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingBottom: u * 44}}>
						<div style={{position: 'relative'}}>
							<Shockwave at={14} color="#ffffff" size={u * 32} />
							{has(p.brand.logo) ? <Logo3D src={staticFile(p.brand.logo)} size={u * 32} depthColor={p.brand.secondary} spin={540} /> : null}
							<Sparkles at={16} radius={u * 24} />
						</div>
					</AbsoluteFill>
				</>
			)}
			<AbsoluteFill style={{justifyContent: 'flex-end', padding: `0 ${safe.right}px ${safe.bottom + u * 3}px ${safe.left}px`, gap: u * 2.4}}>
				<Text3D text={p.hook} at={hookAt} stagger={4} depth={9} depthColor={p.brand.secondary}
					style={{fontSize: u * 12, color: p.brand.text, justifyContent: 'flex-start', textAlign: 'left'}} />
				{p.hookSub ? (
					<div style={{fontFamily: FONT_FAMILY, fontWeight: 600, fontSize: u * 4.6, color: p.brand.text, textShadow: '0 3px 12px #0006'}}>
						<Kinetic text={p.hookSub} at={hookAt + 10} stagger={1} />
					</div>
				) : null}
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

/* ------------------------------------------------------------------ flow */

const Flow: React.FC<{readonly p: AppFlowPromoProps; readonly per: number}> = ({p, per}) => {
	const u = useUnit();
	const safe = useSafeArea();
	const {width} = useVideoConfig();
	const n = p.screens.length;
	return (
		<AbsoluteFill>
			<Background base={p.brand.primary} colorA={p.brand.accent} colorB={p.brand.secondary} intensity={0.35} />
			<Grid3D color="#ffffff" opacity={0.14} horizon={0.4} speed={3} />
			<Shapes3D colors={['#ffffff', p.brand.accent, p.brand.secondary]} count={10} seed="flow" opacity={0.6} />
			<Bokeh color="#ffffff" count={9} opacity={0.28} seed="flowb" />
			<div style={{position: 'absolute', top: safe.top + u, left: safe.left, right: safe.right}}>
				{p.screens.map((s, i) => {
					const from = i === 0 ? 0 : i * per - SWAP / 2;
					const to = i === n - 1 ? n * per + ENTER : (i + 1) * per - SWAP / 2;
					return (
						<Sequence key={`${i}-${s.caption}`} from={from} durationInFrames={to - from} layout="none" name={`Caption ${i + 1}`}>
							<Caption text={s.caption} dur={to - from} last={i === n - 1} p={p} />
						</Sequence>
					);
				})}
			</div>
			<Phone p={p} per={per} />
			{/* the order goes through: confetti + sparkles over the confirmation screen */}
			<Sequence from={(n - 1) * per} layout="none" name="Confirmed burst">
				<div style={{position: 'absolute', left: width / 2, top: PHONE.top + PHONE.height * 0.24, width: 0, height: 0}}>
					<Burst at={4} colors={['#ffffff', p.brand.accent, '#FFD166', p.brand.secondary]} count={44} power={0.95} />
					<Sparkles at={6} radius={u * 30} seed="conf" />
				</div>
			</Sequence>
			<Progress count={n} per={per} color={p.brand.text} />
		</AbsoluteFill>
	);
};

const Caption: React.FC<{readonly text: string; readonly dur: number; readonly last: boolean; readonly p: AppFlowPromoProps}> = ({text, dur, last, p}) => {
	const f = useCurrentFrame();
	const u = useUnit();
	const out = last ? 0 : interpolate(f, [dur - 5, dur], [0, 1], clamp);
	return (
		<div style={{position: 'absolute', inset: 0, opacity: 1 - out, translate: `0 ${-out * 30}px`, filter: out > 0 ? `blur(${out * 8}px)` : undefined}}>
			<Text3D text={text} at={0} stagger={2} depth={7} depthColor={p.brand.secondary} style={{fontSize: u * 8.4, color: p.brand.text}} />
		</div>
	);
};

/** A phone with real depth that floats in 3D; screens change by slide / cube / phone flip / zoom. */
const Phone: React.FC<{readonly p: AppFlowPromoProps; readonly per: number}> = ({p, per}) => {
	const f = useCurrentFrame();
	const {fps, width} = useVideoConfig();
	const n = p.screens.length;
	const H = PHONE.height;
	const W = H * 0.49;
	const bezel = H * 0.018;
	const radius = H * 0.075;

	// Is a screen change running? Window for screen k: [k*per - SWAP, k*per).
	const k = Math.floor((f + SWAP) / per);
	const swapping = k >= 1 && k < n && f >= k * per - SWAP && f < k * per;
	const from = swapping ? k - 1 : Math.min(n - 1, Math.floor(f / per));
	const to = swapping ? k : from;
	const e = swapping ? Easing.inOut(Easing.cubic)((f - (k * per - SWAP)) / SWAP) : 1;
	const kind: Swap = swapping ? swapOf(k) : 'slide';

	// Pose: rises in, then floats; 'flip' turns the whole phone and swaps the screen while it is edge-on.
	const enter = spring({frame: f, fps, config: {damping: 14, stiffness: 80}});
	let ry = -13 + 7 * Math.sin(f / 40) - (1 - enter) * 60;
	const rx = 8 + 3 * Math.sin(f / 57 + 1) + (1 - enter) * 25;
	const bob = 8 * Math.sin(f / 31);
	let showing = to;
	if (swapping && kind === 'flip') {
		const total = ry + e * 180;
		if (total < 90) {
			ry = total;
			showing = from;
		} else {
			ry = total - 180;
			showing = to;
		}
	}
	let press = 0;
	p.screens.forEach((s, i) => {
		const d = f - tapFrame(i, per);
		if (s.tap && d >= 0 && d < 10) press = Math.sin((d / 10) * Math.PI);
	});

	const screen = (i: number, style?: CSSProperties, shade = 0) => (
		<AbsoluteFill key={i} style={style}>
			<Screen p={p} index={i} per={per} />
			{shade > 0.01 ? <AbsoluteFill style={{background: '#000', opacity: shade}} /> : null}
		</AbsoluteFill>
	);
	let content: ReactNode;
	if (!swapping) content = screen(to);
	else if (kind === 'flip') content = screen(showing);
	else if (kind === 'slide') {
		const blur = Math.sin(e * Math.PI) * 28;
		content = (
			<AbsoluteFill style={{filter: blur > 0.5 ? 'url(#swap-blur)' : undefined}}>
				<svg style={{position: 'absolute', width: 0, height: 0}} aria-hidden>
					<filter id="swap-blur" x="-10%" y="0" width="120%" height="100%"><feGaussianBlur stdDeviation={`${blur} 0`} /></filter>
				</svg>
				{screen(from, {translate: `${-e * 100}% 0`})}
				{screen(to, {translate: `${(1 - e) * 100}% 0`})}
			</AbsoluteFill>
		);
	} else if (kind === 'cube') {
		content = (
			<AbsoluteFill style={{perspective: 900}}>
				{screen(from, {transformOrigin: '100% 50%', transform: `translateX(${-e * 100}%) rotateY(${-e * 90}deg)`}, e * 0.55)}
				{screen(to, {transformOrigin: '0% 50%', transform: `translateX(${(1 - e) * 100}%) rotateY(${(1 - e) * 90}deg)`}, (1 - e) * 0.55)}
			</AbsoluteFill>
		);
	} else {
		content = (
			<>
				{screen(from, {scale: 1 - 0.15 * e, opacity: 1 - e, filter: `blur(${e * 10}px)`})}
				{screen(to, {scale: 1.25 - 0.25 * e, opacity: Math.min(1, e * 1.6), filter: `blur(${(1 - e) * 12}px)`})}
			</>
		);
	}

	return (
		<>
			{/* soft floor shadow that follows the phone */}
			<div style={{position: 'absolute', top: PHONE.top + H - 22, left: width / 2 - W * 0.7 + ry * 2, width: W * 1.4, height: 64, borderRadius: '50%',
				background: 'radial-gradient(ellipse at center, #00000080 0%, #0000 70%)', filter: 'blur(6px)', opacity: enter * (1 - bob / 40)}} />
			<div style={{position: 'absolute', top: PHONE.top, left: (width - W) / 2, width: W, height: H, perspective: 2400}}>
				<div style={{position: 'relative', width: '100%', height: '100%', transformStyle: 'preserve-3d', opacity: Math.min(1, enter * 3),
					transform: `translateY(${bob + (1 - enter) * 500}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${1 - 0.03 * press})`}}>
					{/* body thickness: stacked plates behind the front */}
					{[6, 5, 4, 3, 2, 1].map((d) => (
						<div key={d} style={{position: 'absolute', inset: 0, borderRadius: radius, background: d === 6 ? '#050507' : '#2a2a33', transform: `translateZ(${-d * 3}px)`}} />
					))}
					<div style={{position: 'absolute', inset: 0, borderRadius: radius, background: '#0b0b0f', padding: bezel, boxSizing: 'border-box',
						boxShadow: 'inset 0 0 0 2px #3a3a44'}}>
						<div style={{position: 'relative', width: '100%', height: '100%', borderRadius: H * 0.06, overflow: 'hidden', background: '#fff'}}>
							{content}
							{/* glass glare that slides as the phone turns */}
							<div style={{position: 'absolute', top: '-20%', bottom: '-20%', width: '45%', left: `${20 + ry * 2.4}%`, rotate: '16deg',
								background: 'linear-gradient(90deg, #fff0, #ffffff38, #fff0)', mixBlendMode: 'screen', pointerEvents: 'none'}} />
							<div style={{position: 'absolute', top: bezel, left: '50%', translate: '-50% 0', width: W * 0.28, height: H * 0.022, borderRadius: 99, background: '#000'}} />
						</div>
					</div>
				</div>
			</div>
		</>
	);
};

const Screen: React.FC<{readonly p: AppFlowPromoProps; readonly index: number; readonly per: number}> = ({p, index, per}) => {
	const f = useCurrentFrame();
	const s = p.screens[index];
	const t = f - tapFrame(index, per);
	return (
		<AbsoluteFill style={{backgroundColor: '#fff'}}>
			{has(s.image) ? (
				<Img src={staticFile(s.image)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top'}} />
			) : (
				<ImageReveal src={s.image} accent={p.brand.primary} radius={0} style={{width: '100%', height: '100%'}} />
			)}
			{s.tap && t > -6 && t < 18 ? (
				<div style={{position: 'absolute', left: `${s.tap.x * 100}%`, top: `${s.tap.y * 100}%`, pointerEvents: 'none'}}>
					<div style={{position: 'absolute', width: 64, height: 64, left: -32, top: -32, borderRadius: '50%',
						background: '#ffffffcc', border: '3px solid #00000022', boxShadow: '0 6px 18px #0004',
						scale: interpolate(t, [-6, 0, 4, 10], [1.3, 0.85, 1, 1], clamp), opacity: interpolate(t, [-6, -2, 12, 16], [0, 1, 1, 0], clamp)}} />
					<div style={{position: 'absolute', width: 64, height: 64, left: -32, top: -32, borderRadius: '50%', border: `4px solid ${p.brand.primary}`,
						scale: interpolate(t, [0, 12], [0.6, 2.8], clamp), opacity: interpolate(t, [0, 12], [0.9, 0], clamp)}} />
				</div>
			) : null}
		</AbsoluteFill>
	);
};

/** Stories-style progress: one segment per screen, filling while it is on. */
const Progress: React.FC<{readonly count: number; readonly per: number; readonly color: string}> = ({count, per, color}) => {
	const f = useCurrentFrame();
	const {width} = useVideoConfig();
	const u = useUnit();
	const total = u * 44;
	const gap = u * 1.2;
	const seg = (total - gap * (count - 1)) / count;
	return (
		<div style={{position: 'absolute', top: PHONE.top + PHONE.height + u * 3.4, left: (width - total) / 2, display: 'flex', gap}}>
			{Array.from({length: count}, (_, i) => (
				<div key={i} style={{width: seg, height: u * 1.1, borderRadius: 99, background: `${color}4d`, overflow: 'hidden'}}>
					<div style={{height: '100%', borderRadius: 99, background: color, width: `${interpolate(f, [i * per, (i + 1) * per], [0, 100], clamp)}%`}} />
				</div>
			))}
		</div>
	);
};

/* ------------------------------------------------------------------ end */

const End: React.FC<{readonly p: AppFlowPromoProps}> = ({p}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const video = has(p.endVideo);
	return (
		<AbsoluteFill>
			{video ? (
				<>
					<Video src={staticFile(p.endVideo)} muted trimBefore={Math.round(p.endVideoStart * fps)} objectFit="cover" style={{width: '100%', height: '100%'}} />
					{/* brand-red veil fades in so the logo reads, while the clip stays visible */}
					<AbsoluteFill style={{background: `linear-gradient(180deg, ${p.brand.primary}55 0%, ${p.brand.primary}dd 55%, ${p.brand.primary}f2 100%)`,
						opacity: interpolate(f, [0, 0.35 * fps], [0, 1], clamp)}} />
				</>
			) : (
				<Background base={p.brand.primary} colorA={p.brand.accent} colorB={p.brand.secondary} intensity={0.5} />
			)}
			<EndCard3D brand={p.brand} title={p.endTitle} subtitle={p.endSubtitle} cta={p.cta} rays={!video} credit={p.credit} />
		</AbsoluteFill>
	);
};

/* ------------------------------------------------------------------ sound */

const Fx: React.FC<{readonly at: number; readonly name: string; readonly volume: number}> = ({at, name, volume}) => {
	const src = `audio/sfx/${name}.wav`;
	if (!has(src)) return null;
	return (
		<Sequence from={Math.max(0, Math.round(at))} layout="none" name={`SFX ${name}`}>
			<Audio src={staticFile(src)} volume={volume} />
		</Sequence>
	);
};

/** Sound design kept under the music: a hit on the hook/logo, whooshes on changes, clicks on taps, a ding on "confirmed". */
const Sfx: React.FC<{readonly p: AppFlowPromoProps; readonly opener: number; readonly per: number; readonly hookAt: number}> = ({p, opener, per, hookAt}) => {
	const n = p.screens.length;
	const flow = n * per;
	const cues: [number, string, number][] = [];
	cues.push(has(p.opener) ? [hookAt + 4, 'hit-punch', 0.22] : [12, 'hit-punch', 0.28]);
	if (opener >= 50) cues.push([opener - 46, 'reverse-swell', 0.18]);
	cues.push([opener - 5, 'whoosh-medium', 0.28]);
	p.screens.forEach((s, i) => {
		if (s.tap) cues.push([opener + tapFrame(i, per), 'click-ui', 0.4]);
		if (i > 0) cues.push([opener + i * per - SWAP, swapOf(i) === 'flip' ? 'whoosh-medium' : 'swoosh-fast', 0.2]);
	});
	cues.push([opener + (n - 1) * per + 4, 'ding-bell', 0.28], [opener + (n - 1) * per + 5, 'pop-bubble', 0.2]);
	cues.push([opener + flow - 5, 'whoosh-medium', 0.26], [opener + flow + END_LOGO_LANDS - 1, 'impact-boom', 0.3]);
	return <>{cues.map(([at, name, v], i) => <Fx key={`${name}${i}`} at={at} name={name} volume={v} />)}</>;
};
