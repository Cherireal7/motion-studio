import {Audio} from '@remotion/media';
import type {CSSProperties, ReactNode} from 'react';
import {AbsoluteFill, type CalculateMetadataFunction, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {DynamicCaptions} from '../components/DynamicCaptions';
import {EditCredit} from '../components/EditCredit';
import {Burst, Camera, Flash, Float3D, Grain, Grid3D, Shapes3D, Sparkles, Text3D, Vignette, extrudeShadow} from '../components/fx';
import {PAPER, PaperBg, has} from '../components/minimal/textures';
import {introReelSchema, type IntroReelProps, type IntroScene} from '../schemas/IntroReel';
import {sfxPicker} from '../theme/sfx';
import {TYPEFACES} from '../theme/typefaces';
import {useFormat, useSafeArea, useUnit} from '../utils/layout';
import {PathStory} from './Journeys';
import {MapJourney} from './MapJourney';

export const calculateIntroReelMetadata: CalculateMetadataFunction<IntroReelProps> = ({props}) => ({fps: 30, durationInFrames: Math.round(props.duration * 30)});

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const F = {sans: TYPEFACES.inter.stack, display: TYPEFACES.bebas.stack, cond: TYPEFACES.oswald.stack, serif: TYPEFACES.playfair.stack, hand: TYPEFACES.caveat.stack, mono: TYPEFACES.mono.stack};
const DARK = '#0E0C16', INK = PAPER.light.ink;
type Ctx = {readonly accent: string; readonly accent2: string; readonly len: number; readonly beat: number; readonly credit?: string};
type P<T extends IntroScene['type']> = {readonly s: Extract<IntroScene, {type: T}>; readonly c: Ctx};
/** Scenes with a dark background (captions and credit switch to light ink over them). */
export const isDarkScene = (s: IntroScene) => s.type === 'hook' || s.type === 'stats' || s.type === 'end' || s.type === 'map' || s.type === 'screens' || (s.type === 'photo' && (s.look === 'fisheye' || s.look === 'full')) || ((s.type === 'tags' || s.type === 'journey') && s.paper === 'dark');

const useNow = () => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return {frame, fps, t: frame / fps, pop: (at: number, damping = 13, stiffness = 170) => spring({frame: frame - Math.round(at * fps), fps, config: {damping, stiffness}})};
};
/** Content area: clear of the platform UI and of the caption band at the bottom. */
const Stage: React.FC<{readonly children: ReactNode; readonly style?: CSSProperties}> = ({children, style}) => {
	const s = useSafeArea();
	const {height} = useVideoConfig();
	const land = useFormat() === 'landscape';
	return <AbsoluteFill style={{padding: land ? `${s.top * 0.8}px ${s.left}px ${height * 0.28}px` : `${s.top}px ${s.left}px ${s.bottom + height * 0.19}px`, alignItems: 'center', justifyContent: 'center', ...style}}>{children}</AbsoluteFill>;
};
const DarkBg: React.FC<{readonly c: Ctx; readonly grid?: boolean; readonly children?: ReactNode}> = ({c, grid, children}) => (
	<AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 35%, #231d3a 0%, ${DARK} 68%)`}}>
		{grid ? <Grid3D color={c.accent2} opacity={0.22} speed={3} horizon={0.56} /> : null}
		<Shapes3D colors={[c.accent, c.accent2, '#ffffff']} count={9} seed="intro" opacity={0.5} />
		{children}
		<Vignette strength={0.45} />
	</AbsoluteFill>
);
const Title: React.FC<{readonly text: string; readonly color: string; readonly accent: string}> = ({text, color, accent}) => {
	const {t, pop} = useNow();
	const u = useUnit();
	const p = pop(0.05, 200, 140);
	const line = interpolate(t, [0.2, 0.6], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	return (
		<div style={{alignSelf: 'stretch', marginBottom: u * 4}}>
			<div style={{fontFamily: F.cond, fontWeight: 700, fontSize: u * 4.2, letterSpacing: '0.14em', textTransform: 'uppercase', color, opacity: p, translate: `0 ${(1 - p) * u * 2}px`}}>{text}</div>
			<div style={{width: u * 14 * line, height: u * 0.7, background: accent, marginTop: u * 1, borderRadius: u}} />
		</div>
	);
};

const HookScene: React.FC<P<'hook'>> = ({s, c}) => {
	const {fps, pop} = useNow();
	const u = useUnit();
	const land = useFormat() === 'landscape';
	const hits = s.lines.map((_, i) => Math.round((0.12 + i * c.beat * 2) * fps));
	const last = hits[hits.length - 1];
	return (
		<DarkBg c={c} grid>
			<Camera impacts={hits.map((h) => h + 6)} power={0.8}>
				<Stage>
					<div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: u * 0.6, alignSelf: 'stretch'}}>
						{s.lines.map((line, i) => (
							<Text3D key={i} text={line} at={hits[i]} depthColor={i === s.lines.length - 1 ? '#7a2a10' : '#2a2350'} depth={9}
								style={{fontSize: u * (land ? 13 : Math.min(16, 150 / Math.max(6, line.length))), color: i === s.lines.length - 1 ? c.accent : '#fff', textTransform: 'uppercase'}} />
						))}
						{s.sub ? <div style={{marginTop: u * 3, fontFamily: F.serif, fontStyle: 'italic', fontSize: u * 5, color: '#ffffffcc', opacity: pop((last + 14) / fps, 200, 120)}}>{s.sub}</div> : null}
					</div>
				</Stage>
			</Camera>
			<Sparkles at={last + 4} color={c.accent} count={16} radius={u * 34} seed="hook" />
			<Flash at={hits} strength={0.22} length={5} />
		</DarkBg>
	);
};

const NameScene: React.FC<P<'name'>> = ({s, c}) => {
	const {t, pop} = useNow();
	const u = useUnit();
	const land = useFormat() === 'landscape';
	const p = pop(0.1, 14, 130);
	const i = s.mark ? s.role.toLowerCase().indexOf(s.mark.toLowerCase()) : -1;
	const draw = interpolate(t, [0.9, 1.35], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	const words = s.name.split(' ');
	return (
		<PaperBg tone="light">
			<Stage>
				<Float3D sway={3.5} bob={5} style={{alignSelf: 'stretch'}}>
					<div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-start'}}>
						{s.kicker ? <div style={{fontFamily: F.cond, fontWeight: 600, fontSize: u * 3.4, letterSpacing: '0.18em', textTransform: 'uppercase', color: '#5E5A4E', opacity: pop(0, 200, 150)}}>{s.kicker}</div> : null}
						<div style={{position: 'relative', marginTop: u * 1.5}}>
							{words.map((w, k) => {
								const wp = pop(0.12 + k * c.beat * 0.5, 13, 150);
								return <div key={k} style={{fontFamily: k === 0 ? F.sans : F.serif, fontStyle: k === 0 ? 'normal' : 'italic', fontWeight: k === 0 ? 800 : 700, fontSize: u * (land ? 15 : Math.min(19, 150 / Math.max(6, w.length))), lineHeight: 0.95, letterSpacing: '-0.035em',
									color: INK, opacity: Math.min(1, wp * 1.6), translate: `${(1 - wp) * -u * 6}px 0`, textShadow: extrudeShadow(4, '#16150F22')}}>{w}</div>;
							})}
							{s.nick ? (
								<div style={{position: 'absolute', right: land ? -u * 30 : -u * 2, top: -u * 5.5, display: 'flex', alignItems: 'flex-end', gap: u * 0.5, fontFamily: F.hand, fontWeight: 700, fontSize: u * 5.6, color: c.accent, rotate: '-6deg', opacity: pop(c.beat * 2, 200, 140)}}>
									<span>{s.nick}</span>
									<svg width={u * 6} height={u * 5} viewBox="0 0 60 50"><path d="M52 6 C 30 4, 12 16, 8 40 M2 30 L8 42 L18 34" fill="none" stroke={c.accent} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" /></svg>
								</div>
							) : null}
						</div>
						<div style={{marginTop: u * 3.5, fontFamily: F.sans, fontWeight: 600, fontSize: u * 4.6, lineHeight: 1.25, color: INK, opacity: pop(0.7, 200, 130), maxWidth: u * 78}}>
							{i < 0 || !s.mark ? s.role : <>{s.role.slice(0, i)}<span style={{padding: '0 0.12em', backgroundImage: `linear-gradient(${c.accent2}, ${c.accent2})`, backgroundRepeat: 'no-repeat', backgroundSize: `${draw * 100}% 74%`, backgroundPosition: '0 62%', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone'}}>{s.role.slice(i, i + s.mark.length)}</span>{s.role.slice(i + s.mark.length)}</>}
						</div>
						<div style={{display: 'flex', flexWrap: 'wrap', gap: u * 1.4, marginTop: u * 4}}>
							{s.chips.map((chip, k) => {
								const cp = pop(1.0 + k * c.beat * 0.5, 12, 200);
								return <div key={chip} style={{fontFamily: F.cond, fontWeight: 700, fontSize: u * 3.3, letterSpacing: '0.08em', textTransform: 'uppercase', color: k % 2 ? INK : '#fff', background: k % 2 ? 'transparent' : INK, border: `${u * 0.4}px solid ${INK}`,
									borderRadius: u * 0.9, padding: `${u * 0.5}px ${u * 1.6}px ${u * 0.7}px`, rotate: `${k % 2 ? 1.5 : -1.5}deg`, scale: interpolate(cp, [0, 1], [1.7, 1]), opacity: Math.min(1, cp * 1.6)}}>{chip}</div>;
							})}
						</div>
					</div>
				</Float3D>
			</Stage>
			<div style={{position: 'absolute', inset: 0, scale: p, pointerEvents: 'none'}} />
		</PaperBg>
	);
};

const StatsScene: React.FC<P<'stats'>> = ({s, c}) => {
	const {t, fps, pop} = useNow();
	const u = useUnit();
	const land = useFormat() === 'landscape';
	const times = s.items.map((it, i) => (it.at === undefined ? 0.25 + i * c.beat * 2 : Math.max(0, it.at - s.start)));
	const cols = land ? Math.min(3, s.items.length) : s.items.length > 3 ? 2 : 1;
	return (
		<DarkBg c={c}>
			<Camera impacts={times.map((x) => Math.round(x * fps) + 5)} power={0.5}>
				<Stage>
					{s.title ? <Title text={s.title} color="#ffffffcc" accent={c.accent} /> : null}
					<div style={{display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: `${u * 4}px ${u * 4}px`, alignSelf: 'stretch'}}>
						{s.items.map((it, i) => {
							const p = pop(times[i], 12, 190);
							const v = it.value * interpolate(t, [times[i], times[i] + 0.7], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
							const shown = Math.abs(it.value) % 1 === 0 ? Math.round(v).toLocaleString('en-US') : v.toFixed(1);
							return (
								<div key={i} style={{opacity: Math.min(1, p * 1.8), scale: interpolate(p, [0, 1], [0.7, 1]), transformOrigin: 'left center'}}>
									<div style={{fontFamily: F.display, fontSize: u * (cols === 1 ? 21 : 15), lineHeight: 0.9, color: i % 2 ? c.accent2 : c.accent, fontVariantNumeric: 'tabular-nums', textShadow: extrudeShadow(5, '#00000066')}}>{it.prefix ?? ''}{shown}{it.suffix ?? ''}</div>
									<div style={{fontFamily: F.sans, fontWeight: 600, fontSize: u * 3.5, lineHeight: 1.2, color: '#ffffffd9', marginTop: u * 0.8}}>{it.label}</div>
								</div>
							);
						})}
					</div>
				</Stage>
			</Camera>
			<Flash at={times.map((x) => Math.round(x * fps))} strength={0.12} length={4} />
		</DarkBg>
	);
};

const TagsScene: React.FC<P<'tags'>> = ({s, c}) => {
	const {pop} = useNow();
	const u = useUnit();
	const dark = s.paper === 'dark';
	const ink = dark ? '#fff' : INK;
	const body = (
		<Stage>
			<Title text={s.title} color={dark ? '#ffffffcc' : '#5E5A4E'} accent={c.accent} />
			<Float3D sway={4} bob={6} style={{alignSelf: 'stretch'}}>
				<div style={{display: 'flex', flexWrap: 'wrap', gap: `${u * 1.8}px ${u * 1.6}px`, alignItems: 'center'}}>
					{s.items.map((it, i) => {
						const p = pop(it.at === undefined ? 0.2 + i * c.beat * 0.5 : Math.max(0, it.at - s.start), 12, 200);
						if (p <= 0.001) return null;
						const kind = i % 4;
						const big = i % 3 === 0;
						const style: CSSProperties = kind === 0 ? {background: c.accent, color: '#16150F'} : kind === 1 ? {background: ink, color: dark ? '#16150F' : '#fff'} : kind === 2 ? {border: `${u * 0.45}px solid ${ink}`, color: ink} : {background: c.accent2, color: '#16150F'};
						return <div key={`${i}-${it.text}`} style={{fontFamily: big ? F.display : F.cond, fontWeight: big ? 400 : 700, fontSize: u * (big ? 7.6 : 4.8), letterSpacing: big ? '0.02em' : '0.05em', textTransform: 'uppercase', lineHeight: 1.05, whiteSpace: 'nowrap',
							padding: `${u * 0.8}px ${u * 2}px ${u * 1}px`, borderRadius: u * 1.1, boxSizing: 'border-box', rotate: `${((i * 37) % 7) - 3}deg`, scale: interpolate(p, [0, 1], [0.5, 1]), opacity: Math.min(1, p * 2),
							boxShadow: kind === 2 ? 'none' : `0 ${u * 0.8}px ${u * 2}px #0003`, ...style}}>{it.text}</div>;
					})}
				</div>
			</Float3D>
		</Stage>
	);
	return dark ? <DarkBg c={c}>{body}</DarkBg> : <PaperBg tone="light">{body}</PaperBg>;
};

const ScreensScene: React.FC<P<'screens'>> = ({s, c}) => {
	const {pop} = useNow();
	const u = useUnit();
	const land = useFormat() === 'landscape';
	const n = s.images.length;
	const w = u * (land ? 21 : n === 1 ? 42 : 25), h = w * 2.05;
	return (
		<DarkBg c={c}>
			<Stage>
				<Title text={s.title} color="#ffffffcc" accent={c.accent} />
				<div style={{display: 'flex', gap: u * 2.4, perspective: 1600, alignItems: 'center', justifyContent: 'center'}}>
					{s.images.map((src, i) => {
						const p = pop(0.15 + i * c.beat * 0.75, 14, 120);
						const side = i - (n - 1) / 2;
						return (
							<div key={i} style={{width: w, height: h, borderRadius: u * 3.2, background: '#0b0b0f', padding: u * 0.7, boxSizing: 'border-box', boxShadow: `0 ${u * 2.5}px ${u * 6}px #000a`, opacity: Math.min(1, p * 1.5),
								transform: `translateY(${(1 - p) * u * 26 + Math.abs(side) * u * 2.5}px) rotateY(${side * -16}deg) rotateZ(${side * 2}deg)`}}>
								<div style={{width: '100%', height: '100%', borderRadius: u * 2.6, overflow: 'hidden', background: '#1c1b22', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
									{has(src) ? <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top'}} /> : <span style={{fontFamily: F.cond, fontSize: u * 2.6, color: '#8c889a'}}>Screen {i + 1}</span>}
								</div>
							</div>
						);
					})}
				</div>
				{s.caption ? <div style={{marginTop: u * 3.5, fontFamily: F.serif, fontStyle: 'italic', fontSize: u * 4.4, color: '#ffffffd9', opacity: pop(0.9, 200, 130), textAlign: 'center'}}>{s.caption}</div> : null}
			</Stage>
		</DarkBg>
	);
};

const EndScene: React.FC<P<'end'>> = ({s, c}) => {
	const {fps, pop} = useNow();
	const u = useUnit();
	const land = useFormat() === 'landscape';
	return (
		<DarkBg c={c} grid>
			<Stage>
				<div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-start', alignSelf: 'stretch'}}>
					<Text3D text={s.headline} at={4} depthColor="#7a2a10" depth={8} style={{fontSize: u * (land ? 12 : Math.min(14, 190 / Math.max(8, s.headline.length))), color: c.accent, textTransform: 'uppercase'}} />
					<div style={{display: 'flex', flexDirection: 'column', gap: u * 1.6, marginTop: u * 5}}>
						{s.links.map((link, i) => {
							const p = pop(0.7 + i * c.beat * 0.5, 200, 150);
							return (
								<div key={link} style={{display: 'flex', alignItems: 'center', gap: u * 1.6, opacity: p, translate: `${(1 - p) * -u * 4}px 0`}}>
									<div style={{width: u * 2.2, height: u * 2.2, borderRadius: '50%', background: i % 2 ? c.accent2 : c.accent, flexShrink: 0}} />
									<div style={{fontFamily: F.mono, fontWeight: 700, fontSize: u * (land ? 3.4 : Math.min(3.9, 150 / Math.max(20, link.length))), color: '#fff'}}>{link}</div>
								</div>
							);
						})}
					</div>
					{s.note ? <div style={{marginTop: u * 4.5, fontFamily: F.cond, fontWeight: 700, fontSize: u * 3.2, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#16150F', background: c.accent2, padding: `${u * 0.6}px ${u * 1.8}px ${u * 0.8}px`, borderRadius: u,
						rotate: '-1.5deg', opacity: pop(1.6, 12, 190), scale: interpolate(pop(1.6, 12, 190), [0, 1], [1.6, 1])}}>{s.note}</div> : null}
					<EditCredit text={c.credit} from={1.9} color="#ffffff" inline style={{marginTop: u * 5}} />
				</div>
			</Stage>
			<Burst at={10} colors={[c.accent, c.accent2, '#ffffff']} count={36} power={0.9} />
			<Flash at={[Math.round(0.1 * fps)]} strength={0.2} length={5} />
		</DarkBg>
	);
};

/** Punchline for a picture beat. 'label' is one tilted block; the others set the key word big and the rest small. */
const PunchLine: React.FC<{readonly text: string; readonly look: 'label' | 'stack' | 'serif' | 'block'; readonly at: number; readonly c: Ctx; readonly ink: string; readonly max: number}> = ({text, look, at, c, ink, max}) => {
	const {t, pop} = useNow();
	const u = useUnit();
	const cp = pop(at, look === 'serif' ? 200 : 11, look === 'serif' ? 110 : 210);
	const words = text.split(/\s+/).filter(Boolean);
	if (look === 'label' || words.length < 2) {
		return <div style={{fontFamily: F.display, fontSize: u * Math.min(max, 130 / Math.max(8, text.length)), lineHeight: 1, letterSpacing: '0.02em', textTransform: 'uppercase', color: '#16150F', background: c.accent, whiteSpace: 'nowrap',
			padding: `${u * 0.8}px ${u * 2.4}px ${u * 1}px`, rotate: '-3deg', scale: interpolate(cp, [0, 1], [1.8, 1]), opacity: Math.min(1, cp * 1.8), boxShadow: `0 ${u}px ${u * 2.4}px #0005`}}>{text}</div>;
	}
	// the key phrase is the last one or two words (where a punchline lands)
	const keyN = words[words.length - 1].length <= 3 && words.length > 2 ? 2 : 1;
	const lead = words.slice(0, -keyN).join(' '), key = words.slice(-keyN).join(' ');
	const lp = pop(Math.max(0, at - c.beat * 0.75), 200, 160);
	const draw = interpolate(t, [at + 0.25, at + 0.75], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	const halo = ink === '#fff' ? '0 2px 16px #000c, 0 0 4px #0009' : 'none';
	if (look === 'block') {
		return (
			<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: u * 0.9}}>
				<div style={{fontFamily: F.cond, fontWeight: 700, fontSize: u * 4.6, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#fff', background: '#16150F', padding: `${u * 0.5}px ${u * 1.6}px ${u * 0.7}px`, rotate: '1.2deg', opacity: lp, translate: `0 ${(1 - lp) * -u * 2}px`}}>{lead}</div>
				<div style={{fontFamily: F.display, fontSize: u * Math.min(max * 1.9, 150 / Math.max(4, key.length)), lineHeight: 0.95, textTransform: 'uppercase', color: '#16150F', background: c.accent, padding: `${u * 0.4}px ${u * 2.6}px ${u * 0.8}px`, rotate: '-2.5deg',
					scale: interpolate(cp, [0, 1], [2.2, 1]), opacity: Math.min(1, cp * 2), boxShadow: `0 ${u}px ${u * 2.6}px #0006`}}>{key}</div>
			</div>
		);
	}
	const serif = look === 'serif';
	return (
		<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: u * 0.2, color: ink, textShadow: halo}}>
			<div style={{fontFamily: F.sans, fontWeight: 600, fontSize: u * 4.8, opacity: lp, translate: `0 ${(1 - lp) * u * 1.5}px`}}>{lead}</div>
			<div style={{position: 'relative', fontFamily: serif ? F.serif : F.sans, fontStyle: serif ? 'italic' : 'normal', fontWeight: serif ? 700 : 800, fontSize: u * Math.min(max * 1.5, 120 / Math.max(4, key.length)), lineHeight: 1.05, letterSpacing: serif ? '0' : '-0.03em',
				opacity: Math.min(1, cp * 1.6), translate: `0 ${(1 - cp) * u * 2.5}px`}}>
				{key}
				<span style={{position: 'absolute', left: 0, right: 0, bottom: '-2%', height: u * 0.8, background: c.accent, borderRadius: u, transformOrigin: 'left center', scale: `${draw} 1`}} />
			</div>
		</div>
	);
};

/** A humorous picture beat: punctuation between the factual scenes. The picture is treated, never plain. */
const PhotoScene: React.FC<P<'photo'>> = ({s, c}) => {
	const {t, fps, pop} = useNow();
	const u = useUnit();
	const safe = useSafeArea();
	const land = useFormat() === 'landscape';
	const p = pop(0.05, 12, 150);
	const shake = (s.motion ?? (s.look === 'full' ? 'push' : 'shake')) === 'shake';
	// shake = a quick punch-in that settles; push = one slow, confident move
	const push = shake ? 1.16 - 0.1 * interpolate(t, [0, 0.35], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)}) + 0.03 * (t / Math.max(1, c.len)) : interpolate(t, [0, c.len], [1.0, 1.1]);
	const impacts = shake ? [2, Math.round(c.beat * fps) + 3] : [];
	const at = shake ? c.beat : c.beat * 1.5;
	const size = u * (land ? 52 : 70);
	const img = (filter: string, style: CSSProperties = {}) => has(s.image)
		? <Img src={staticFile(s.image)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: s.focus ?? '50% 40%', scale: push, filter, ...style}} />
		: <div style={{width: '100%', height: '100%', background: '#3a3846', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.cond, fontSize: u * 3, color: '#a7a3b5'}}>Picture</div>;
	const look = s.captionLook ?? 'label';
	const kicker = s.kicker ? <div style={{fontFamily: F.hand, fontWeight: 700, fontSize: u * 5.4, rotate: '-4deg', opacity: pop(0.1, 200, 150), alignSelf: 'flex-start', marginLeft: u * 2}}>{s.kicker}</div> : null;
	if (s.look === 'full') {
		const tall = !land;
		return (
			<AbsoluteFill style={{background: '#050507'}}>
				<Camera impacts={impacts} power={0.9}>
					{tall ? <AbsoluteFill style={{overflow: 'hidden'}}>{img('contrast(1.08) saturate(1.1)', {transformOrigin: s.focus ?? '50% 60%'})}</AbsoluteFill> : (
						<>
							<AbsoluteFill style={{overflow: 'hidden', filter: 'blur(40px) brightness(0.45)', scale: 1.2}}>{img('saturate(1.1)')}</AbsoluteFill>
							<div style={{position: 'absolute', left: safe.left, top: '6%', height: '88%', aspectRatio: String(s.imageAspect), borderRadius: u * 2, overflow: 'hidden', boxShadow: `0 ${u * 2}px ${u * 6}px #000a`}}>{img('contrast(1.08) saturate(1.1)')}</div>
						</>
					)}
				</Camera>
				<AbsoluteFill style={{background: tall ? 'linear-gradient(180deg, #000a 0%, #0006 22%, transparent 40%), radial-gradient(ellipse at 50% 60%, transparent 55%, #0008 100%)' : 'none'}} />
				<Grain opacity={0.22} id="intro-photo-grain" />
				<div style={tall ? {position: 'absolute', left: safe.left, right: safe.right, top: safe.top + u * 3, display: 'flex', justifyContent: 'center'} : {position: 'absolute', right: safe.right, width: '48%', top: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
					<PunchLine text={s.caption} look={look} at={at} c={c} ink="#fff" max={land ? 9 : 12} />
				</div>
			</AbsoluteFill>
		);
	}
	if (s.look === 'fisheye') {
		return (
			<AbsoluteFill style={{background: '#050507'}}>
				<Camera impacts={impacts} power={0.9}>
					<Stage>
						<div style={{color: '#fff', alignSelf: 'stretch', display: 'flex'}}>{kicker}</div>
						<div style={{position: 'relative', width: size, height: size, marginTop: u * 2, scale: interpolate(p, [0, 1], [0.6, 1]), opacity: Math.min(1, p * 1.6)}}>
							<div style={{width: '100%', height: '100%', borderRadius: '50%', overflow: 'hidden', boxShadow: `0 0 0 ${u * 0.5}px #1d1c24, 0 0 ${u * 8}px ${c.accent2}55`}}>
								{img('contrast(1.18) saturate(1.15)')}
								<div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: 'radial-gradient(circle at 50% 50%, transparent 52%, #000a 92%, #000 100%)'}} />
								<div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: 'radial-gradient(ellipse at 32% 22%, #ffffff3d 0%, transparent 34%)'}} />
							</div>
						</div>
						<div style={{marginTop: u * 3}}><PunchLine text={s.caption} look={look} at={at} c={c} ink="#fff" max={land ? 8 : 11} /></div>
					</Stage>
				</Camera>
				<Grain opacity={0.2} id="intro-photo-grain" />
			</AbsoluteFill>
		);
	}
	const duo = s.look === 'duotone';
	const colour = s.look === 'frame';
	const w = u * (land ? 60 : 76) * (s.imageAspect >= 1.2 ? 1 : 0.86), h = Math.min(w / s.imageAspect, u * (land ? 46 : 60));
	return (
		<PaperBg tone="light">
			<Camera impacts={impacts} power={0.8}>
				<Stage>
					<div style={{color: INK, alignSelf: 'stretch', display: 'flex'}}>{kicker}</div>
					<div style={{position: 'relative', marginTop: u * 2, rotate: `${-2.5 + (1 - p) * 6}deg`, scale: interpolate(p, [0, 1], [0.8, 1]), opacity: Math.min(1, p * 1.6)}}>
						<div style={{width: h * s.imageAspect, height: h, background: '#fbf9f3', padding: u * 1.4, paddingBottom: u * 3.6, boxSizing: 'border-box', boxShadow: `0 ${u * 1.8}px ${u * 5}px #0006`}}>
							<div style={{position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#222'}}>
								{img(colour ? 'contrast(1.12) saturate(1.12)' : duo ? 'grayscale(1) contrast(1.35) brightness(1.05)' : 'grayscale(1) contrast(1.3) brightness(0.92)')}
								{duo ? <><div style={{position: 'absolute', inset: 0, background: c.accent, mixBlendMode: 'multiply'}} /><div style={{position: 'absolute', inset: 0, background: '#1b1440', mixBlendMode: 'lighten'}} /></> : null}
								<Grain opacity={colour ? 0.26 : 0.34} id="intro-photo-grain" />
								<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 45%, transparent 55%, #0009 100%)'}} />
							</div>
						</div>
						{[[-4, '10%'], [3, '66%']].map(([r, left]) => <div key={left} style={{position: 'absolute', top: -u * 1.7, left, width: u * 12, height: u * 3.6, background: '#e9dfae', opacity: 0.85, rotate: `${r}deg`}} />)}
					</div>
					<div style={{marginTop: u * 3.5}}><PunchLine text={s.caption} look={look} at={at} c={c} ink={INK} max={land ? 8 : 11} /></div>
				</Stage>
			</Camera>
		</PaperBg>
	);
};

const JourneyScene: React.FC<P<'journey'>> = ({s, c}) => (
	<PathStory title={s.title} duration={c.len} lineColor={c.accent} tilt={20} zoom={1.35} overview music="" paper={s.paper} items={s.items} credit="" />
);
const MapSceneI: React.FC<P<'map'>> = ({s, c}) => (
	<MapJourney map={s.map} mapWidth={s.mapWidth} mapHeight={s.mapHeight} stops={s.stops} title={s.title} duration={c.len} lineColor={c.accent} labelColor="#FFFFFF" dashed curve={0.3} tilt={s.tilt} zoom={s.zoom} overview music="" credit="" />
);

const SCENES = {hook: HookScene, name: NameScene, journey: JourneyScene, stats: StatsScene, tags: TagsScene, screens: ScreensScene, photo: PhotoScene, map: MapSceneI, end: EndScene} as const;

const Fx: React.FC<{readonly at: number; readonly name: string; readonly volume: number}> = ({at, name, volume}) => {
	const {fps} = useVideoConfig();
	const src = `audio/sfx/${name}.wav`;
	if (!has(src)) return null;
	return <Sequence from={Math.max(0, Math.round(at * fps))} layout="none" name={`SFX ${name}`}><Audio src={staticFile(src)} volume={volume} /></Sequence>;
};

/** Varied, quiet sound design on the beat: one cue per scene change and per item that lands. */
const ReelSfx: React.FC<{readonly scenes: IntroScene[]; readonly ends: number[]; readonly beat: number}> = ({scenes, ends, beat}) => {
	const pick = sfxPicker();
	const cues: ReactNode[] = [];
	scenes.forEach((s, i) => {
		if (i > 0) cues.push(<Fx key={`t${i}`} at={s.start - 0.03} name={pick('transition')} volume={0.2} />);
		if (s.type === 'hook') s.lines.forEach((_, k) => cues.push(<Fx key={`h${i}-${k}`} at={s.start + 0.12 + k * beat * 2 + 0.15} name={pick('stamp')} volume={0.26} />));
		if (s.type === 'name') s.chips.forEach((_, k) => cues.push(<Fx key={`n${i}-${k}`} at={s.start + 1.0 + k * beat * 0.5} name={pick('text')} volume={0.16} />));
		if (s.type === 'stats') s.items.forEach((it, k) => cues.push(<Fx key={`s${i}-${k}`} at={it.at ?? s.start + 0.25 + k * beat * 2} name={pick(k % 2 ? 'pin' : 'stamp')} volume={0.22} />));
		if (s.type === 'tags') s.items.forEach((it, k) => { if (k % 2 === 0) cues.push(<Fx key={`g${i}-${k}`} at={it.at ?? s.start + 0.2 + k * beat * 0.5} name={pick(k % 4 ? 'text' : 'pin')} volume={0.15} />); });
		if (s.type === 'photo') { cues.push(<Fx key={`f${i}`} at={s.start + 0.05} name={pick('picture')} volume={0.2} />); cues.push(<Fx key={`fp${i}`} at={s.start + beat} name={pick('stamp')} volume={0.26} />); }
		if (s.type === 'screens') s.images.forEach((_, k) => cues.push(<Fx key={`p${i}-${k}`} at={s.start + 0.15 + k * beat * 0.75} name={pick('picture')} volume={0.18} />));
		if (s.type === 'journey') s.items.forEach((_, k) => cues.push(<Fx key={`j${i}-${k}`} at={s.start + 0.8 + ((ends[i] - s.start - 3.4) * k) / Math.max(1, s.items.length - 1) - 0.1} name={pick('pin')} volume={0.18} />));
		if (s.type === 'map') s.stops.forEach((_, k) => cues.push(<Fx key={`m${i}-${k}`} at={s.start + 0.8 + ((ends[i] - s.start - 3.4) * k) / Math.max(1, s.stops.length - 1) - 0.1} name={pick('pin')} volume={0.18} />));
		if (s.type === 'end') cues.push(<Fx key={`e${i}`} at={s.start + 0.3} name={pick('end')} volume={0.24} />);
	});
	return <>{cues}</>;
};

/**
 * Introduction reel. Scenes cut on their `start` times (put them on beats) with a circular wipe; story
 * lines run as dynamic captions in the band at the bottom; quiet varied SFX land with the items.
 */
export const IntroReel: React.FC<IntroReelProps> = (p) => {
	const {fps, width, height} = useVideoConfig();
	const frame = useCurrentFrame();
	const scenes = [...p.scenes].sort((a, b) => a.start - b.start);
	const ends = scenes.map((s, i) => scenes[i + 1]?.start ?? p.duration);
	const beat = 60 / p.bpm;
	const reach = Math.hypot(width, height) / 2 + 40;
	return (
		<AbsoluteFill style={{backgroundColor: DARK}}>
			{scenes.map((s, i) => {
				const from = Math.round(s.start * fps);
				const len = ends[i] - s.start;
				const Scene = SCENES[s.type] as React.FC<{s: IntroScene; c: Ctx}>;
				const e = i === 0 ? 1 : interpolate(frame - from, [0, 0.42 * fps], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
				// odd scenes open as a circle from the centre, even ones slide up: smooth, never a hard jump
				const wipe: CSSProperties = i % 2 ? {clipPath: `circle(${e * reach}px at 50% 46%)`} : {translate: `0 ${(1 - e) * height * 0.08}px`, opacity: Math.min(1, e * 1.6)};
				return (
					<Sequence key={`${s.type}-${s.start}`} from={from} durationInFrames={Math.max(1, Math.round((len + 0.45) * fps))} name={`${s.type} @${s.start}s`}>
						<AbsoluteFill style={e < 1 ? wipe : undefined}>
							<Scene s={s} c={{accent: p.accent, accent2: p.accent2, len, beat, credit: p.credit}} />
						</AbsoluteFill>
					</Sequence>
				);
			})}
			<DynamicCaptions words={p.captions} accent={p.accent} overrides={p.captionOverrides}
				tone={(t) => { const cur = [...scenes].reverse().find((sc) => sc.start <= t); return cur && !isDarkScene(cur) ? 'light' : 'dark'; }} />
			{p.narration && has(p.narration) ? <Audio src={staticFile(p.narration)} /> : null}
			{has(p.music) ? <Audio src={staticFile(p.music)} volume={(f) => p.musicVolume * interpolate(f, [0, 0.4 * fps, (p.duration - 1.6) * fps, p.duration * fps], [0, 1, 1, 0], clamp)} /> : null}
			{p.sfx ? <ReelSfx scenes={scenes} ends={ends} beat={beat} /> : null}
		</AbsoluteFill>
	);
};

export {introReelSchema};
