import {Audio} from '@remotion/media';
import type {CSSProperties, ReactNode} from 'react';
import {AbsoluteFill, type CalculateMetadataFunction, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {FollowCamera, RouteLine, boundsOf, spreadTimes, useRide} from '../components/FollowCamera';
import {KaraokeCaptions} from '../components/KaraokeCaptions';
import {PAPER, PaperBg, Texture, has} from '../components/minimal/textures';
import {docStorySchema, type DocScene, type DocStoryProps} from '../schemas/DocStory';
import {TYPEFACES} from '../theme/typefaces';
import {useSafeArea, useUnit} from '../utils/layout';
import {SAMPLES, lerpPt, routePoints} from '../utils/route';

export const calculateDocStoryMetadata: CalculateMetadataFunction<DocStoryProps> = ({props}) => ({fps: 30, durationInFrames: Math.round(props.duration * 30)});

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const INK = PAPER.light.ink;
const F = {display: TYPEFACES.bebas.stack, cond: TYPEFACES.oswald.stack, serif: TYPEFACES.playfair.stack, hand: TYPEFACES.caveat.stack, mono: TYPEFACES.mono.stack};
type Ctx = {readonly accent: string; readonly stampColor: string; readonly lineColor: string; readonly len: number};
type P<T extends DocScene['type']> = {readonly s: Extract<DocScene, {type: T}>; readonly c: Ctx};

/** Seconds since the scene started, and a spring that starts at `at` (seconds, relative to the scene). */
const useNow = () => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return {t: frame / fps, pop: (at: number, damping = 14, stiffness = 150) => spring({frame: frame - Math.round(at * fps), fps, config: {damping, stiffness}})};
};
const rel = (s: DocScene, at: number | undefined, fallback: number) => (at === undefined ? fallback : Math.max(0, at - s.start));

/** A picture cut out of a magazine: white border, tape, soft shadow, slow push-in. */
const Cutout: React.FC<{readonly src: string; readonly w: number; readonly h: number; readonly rotate: number; readonly at: number; readonly focus?: string;
	readonly label: string; readonly tape?: boolean; readonly children?: ReactNode; readonly style?: CSSProperties}> = ({src, w, h, rotate, at, focus, label, tape = true, children, style}) => {
	const {t, pop} = useNow();
	const u = useUnit();
	const p = pop(at, 15, 130);
	const push = interpolate(t, [at, at + 10], [1, 1.09], clamp);
	return (
		<div style={{position: 'relative', width: w, height: h, rotate: `${rotate + (1 - p) * 5}deg`, scale: interpolate(p, [0, 1], [0.86, 1]), opacity: Math.min(1, p * 2),
			background: '#fbf9f3', padding: u * 1.3, boxSizing: 'border-box', boxShadow: `0 ${u * 1.6}px ${u * 4.5}px #0005`, ...style}}>
			<div style={{position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#d9d2c2'}}>
				{has(src) ? <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: focus ?? '50% 30%', scale: push, filter: 'sepia(0.12) contrast(1.04)'}} />
					: <div style={{width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.cond, fontSize: u * 3, color: '#7d7768', border: `${u * 0.3}px dashed #a59e8c`, boxSizing: 'border-box'}}>{label}</div>}
				<Texture kind="light" blend="multiply" opacity={0.55} />
				{children}
			</div>
			{tape ? [[-3, '12%'], [4, '68%']].map(([r, left]) => (
				<div key={left} style={{position: 'absolute', top: -u * 1.6, left, width: u * 11, height: u * 3.4, background: '#e9dfae', opacity: 0.82, rotate: `${r}deg`, boxShadow: `0 ${u * 0.2}px ${u * 0.5}px #0002`}} />
			)) : null}
		</div>
	);
};

/** Rubber-stamp label that slams in. */
const Stamp: React.FC<{readonly text: string; readonly at: number; readonly color: string; readonly rotate?: number; readonly size?: number; readonly style?: CSSProperties}> = ({text, at, color, rotate = -6, size = 4.6, style}) => {
	const {pop} = useNow();
	const u = useUnit();
	const p = pop(at, 11, 210);
	if (p <= 0.001) return null;
	return (
		<div style={{fontFamily: F.cond, fontWeight: 700, fontSize: u * size, letterSpacing: '0.08em', textTransform: 'uppercase', color, border: `${u * 0.45}px solid ${color}`, borderRadius: u * 0.9,
			padding: `${u * 0.5}px ${u * 1.8}px ${u * 0.7}px`, whiteSpace: 'nowrap', rotate: `${rotate}deg`, scale: interpolate(p, [0, 1], [1.9, 1]), opacity: Math.min(1, p * 1.5), background: '#f6f1e4', boxShadow: `0 ${u * 0.4}px ${u * 1.2}px #0003`, zIndex: 3, ...style}}>{text}</div>
	);
};

/** A line of text whose `mark` part gets a highlighter stroke drawn behind it. */
const Marked: React.FC<{readonly text: string; readonly mark?: string; readonly at: number; readonly accent: string; readonly size: number; readonly color?: string; readonly font?: string;
	readonly weight?: number; readonly italic?: boolean; readonly align?: CSSProperties['textAlign']; readonly lineHeight?: number; readonly underline?: boolean}> = ({text, mark, at, accent, size, color = INK, font = F.serif, weight = 700, italic, align = 'center', lineHeight = 1.18, underline}) => {
	const {t, pop} = useNow();
	const u = useUnit();
	const p = pop(at, 200, 120);
	const i = mark ? text.toLowerCase().indexOf(mark.toLowerCase()) : -1;
	const parts = i < 0 || !mark ? [text] : [text.slice(0, i), text.slice(i, i + mark.length), text.slice(i + mark.length)];
	const draw = interpolate(t, [at + 0.35, at + 0.8], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	return (
		<div style={{fontFamily: font, fontWeight: weight, fontStyle: italic ? 'italic' : 'normal', fontSize: u * size, lineHeight, color, textAlign: align, opacity: p, translate: `0 ${(1 - p) * u * 2}px`, textWrap: 'balance'}}>
			{parts.map((part, k) => k === 1 ? (
				<span key={k} style={{position: 'relative', display: 'inline-block', padding: '0 0.12em'}}>
					<span style={{position: 'absolute', left: 0, right: 0, ...(underline ? {bottom: '2%', height: u * 0.7} : {top: '12%', bottom: '4%'}), background: accent, transformOrigin: 'left center', scale: `${draw} 1`, rotate: '-0.8deg', borderRadius: u * 0.4, zIndex: 0}} />
					<span style={{position: 'relative', zIndex: 1, color: underline ? accent : undefined}}>{part}</span>
				</span>
			) : <span key={k}>{part}</span>)}
		</div>
	);
};

const Note: React.FC<{readonly text: string; readonly at: number; readonly style?: CSSProperties}> = ({text, at, style}) => {
	const {pop} = useNow();
	const u = useUnit();
	const p = pop(at, 200, 140);
	return (
		<div style={{display: 'flex', alignItems: 'flex-end', gap: u * 0.6, fontFamily: F.hand, fontWeight: 700, fontSize: u * 4.4, color: INK, opacity: p, rotate: '-3deg', ...style}}>
			<span>{text}</span>
			<svg width={u * 7} height={u * 5} viewBox="0 0 70 50" style={{flexShrink: 0}}>
				<path d="M4 10 C 30 4, 52 14, 58 40" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeDasharray={90} strokeDashoffset={90 * (1 - p)} />
				<path d="M48 32 L59 42 L64 28" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" opacity={p} />
			</svg>
		</div>
	);
};

const Frame: React.FC<{readonly children: ReactNode; readonly tone?: 'light' | 'dark'}> = ({children, tone = 'light'}) => {
	const s = useSafeArea();
	const {height} = useVideoConfig();
	return (
		<PaperBg tone={tone}>
			<AbsoluteFill style={{padding: `${s.top}px ${s.left}px ${s.bottom + height * 0.115}px`, alignItems: 'center'}}>{children}</AbsoluteFill>
		</PaperBg>
	);
};

const TitleScene: React.FC<P<'title'>> = ({s, c}) => {
	const {t, pop} = useNow();
	const u = useUnit();
	const ta = rel(s, s.titleAt, 1.2);
	const p = pop(ta, 13, 140);
	const line = interpolate(t, [ta + 0.3, ta + 0.8], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	return (
		<Frame>
			<div style={{position: 'relative', marginTop: u * 3}}>
				<Cutout src={s.image} w={u * 58} h={u * 70} rotate={-3} at={0.15} focus={s.focus} label="Portrait" />
				{s.stamp ? <Stamp text={s.stamp} at={rel(s, s.stampAt, 0.7)} color={c.stampColor} rotate={7} style={{position: 'absolute', right: -u * 8, bottom: -u * 2.5}} /> : null}
			</div>
			<div style={{marginTop: u * 5, fontFamily: F.display, fontSize: u * 17, lineHeight: 0.92, color: INK, letterSpacing: '0.01em', textAlign: 'center', opacity: Math.min(1, p * 1.4), scale: interpolate(p, [0, 1], [1.25, 1])}}>{s.title}</div>
			<div style={{width: u * 46 * line, height: u * 0.9, background: c.stampColor, marginTop: u * 1.2, rotate: '-1deg', borderRadius: u}} />
			{s.subtitle ? <div style={{marginTop: u * 2.2}}><Marked text={s.subtitle} at={ta + 0.5} accent={c.accent} size={4.6} italic weight={400} /></div> : null}
		</Frame>
	);
};

const PhotoScene: React.FC<P<'photo'>> = ({s, c}) => {
	const u = useUnit();
	const w = s.imageAspect >= 1 ? u * 78 : u * 62;
	const h = Math.min(w / s.imageAspect, u * 70);
	return (
		<Frame>
			{s.note ? <Note text={s.note} at={rel(s, s.noteAt, 1.1)} style={{alignSelf: 'flex-start', marginLeft: u * 3, marginBottom: u * 1.6, height: u * 6}} /> : <div style={{height: u * 7.6}} />}
			<div style={{position: 'relative'}}>
				<Cutout src={s.image} w={w} h={h} rotate={s.imageAspect >= 1 ? -2 : 2.5} at={0.1} focus={s.focus} label="Picture" />
				{s.stamp ? <Stamp text={s.stamp} at={rel(s, s.stampAt, 0.8)} color={c.stampColor} style={{position: 'absolute', left: -u * 3, bottom: -u * 3}} /> : null}
			</div>
			{s.caption ? <div style={{marginTop: u * 6, maxWidth: u * 78}}><Marked text={s.caption} mark={s.mark} at={rel(s, s.captionAt, 1.3)} accent={c.accent} size={6.2} /></div> : null}
		</Frame>
	);
};

const DocumentScene: React.FC<P<'document'>> = ({s, c}) => {
	const {t} = useNow();
	const u = useUnit();
	const w = s.imageAspect >= 1 ? u * 78 : u * 66;
	const h = Math.min(w / s.imageAspect, u * 76);
	return (
		<Frame>
			<div style={{position: 'relative', marginTop: u * 2}}>
				<Cutout src={s.image} w={w} h={h} rotate={-2.5} at={0.1} focus="50% 0%" label="Document" tape={false}>
					{s.marks.map((m, i) => {
						const a = rel(s, m.at, 0.9 + i * 0.45);
						const d = interpolate(t, [a, a + 0.45], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
						return <div key={i} style={{position: 'absolute', left: `${m.x * 100}%`, top: `${m.y * 100}%`, width: `${m.w * 100}%`, height: `${m.h * 100}%`, background: c.accent, mixBlendMode: 'multiply', opacity: 0.85,
							transformOrigin: 'left center', scale: `${d} 1`, borderRadius: u * 0.4}} />;
					})}
				</Cutout>
				{s.stamp ? <Stamp text={s.stamp} at={rel(s, s.stampAt, 0.7)} color={c.stampColor} rotate={6} size={5.2} style={{position: 'absolute', right: -u * 1.5, top: -u * 3.2}} /> : null}
			</div>
			{s.caption ? <div style={{marginTop: u * 5, maxWidth: u * 80}}><Marked text={s.caption} mark={s.mark} at={rel(s, s.captionAt, 1.5)} accent={c.accent} size={6} /></div> : null}
		</Frame>
	);
};

const MapScene: React.FC<P<'map'>> = ({s, c}) => {
	const frame = useCurrentFrame();
	const {fps, width} = useVideoConfig();
	const u = useUnit();
	const W = width * 1.5, H = (W * s.mapHeight) / s.mapWidth;
	const {pts, stopIndex} = routePoints(s.stops.map((p) => ({x: p.x * W, y: p.y * H})), s.curve);
	const times = spreadTimes(s.stops.length, c.len, s.overview, s.stops.map((p) => (p.at === undefined ? undefined : Math.max(0, p.at - s.start))));
	const {headF, out} = useRide(times, stopIndex, c.len, s.overview);
	const head = lerpPt(pts, headF);
	const look = lerpPt(pts, headF + SAMPLES * 0.18);
	const bg = '#d9d3c4';
	return (
		<AbsoluteFill>
			<FollowCamera worldW={W} worldH={H} target={{x: head.x * 0.55 + look.x * 0.45, y: head.y * 0.55 + look.y * 0.45}} bounds={boundsOf(pts)} zoom={s.zoom} tilt={s.tilt} out={out} background={bg} vignette={false} haze={0.5} anchorY={0.5}>
				{(cam) => (
					<>
						<div style={{position: 'relative', boxShadow: `0 ${u * 2}px ${u * 7}px #0004`}}>
							{has(s.map) ? <Img src={staticFile(s.map)} style={{width: W, height: H, display: 'block'}} />
								: <div style={{width: W, height: H, background: '#efe8d6', backgroundImage: 'linear-gradient(#0000000f 2px, transparent 2px), linear-gradient(90deg, #0000000f 2px, transparent 2px)', backgroundSize: `${W / 12}px ${W / 12}px`}} />}
							<Texture kind="light" blend="multiply" opacity={0.4} />
						</div>
						<RouteLine pts={pts} headF={headF} head={head} color={c.lineColor} lw={(u * 0.9) / s.zoom + u * 0.22} dashed={s.dashed} w={W} h={H} headOpacity={1 - out} />
						{s.stops.map((p, i) => {
							const sp = spring({frame: frame - Math.round((times[i] - 0.12) * fps), fps, config: {damping: 13, stiffness: 160}});
							if (sp <= 0.001) return null;
							const k = 1 / cam.z;
							const left = p.x > 0.58;
							return (
								<div key={`${i}-${p.label}`} style={{position: 'absolute', left: p.x * W, top: p.y * H, width: 0, height: 0, transformStyle: 'preserve-3d'}}>
									<div style={{position: 'absolute', left: -u * 1.5 * k, top: -u * 1.5 * k, width: u * 3 * k, height: u * 3 * k, borderRadius: '50%', background: c.lineColor, border: `${u * 0.6 * k}px solid #fbf9f3`, boxSizing: 'border-box', scale: sp}} />
									<div style={{position: 'absolute', left: 0, top: 0, width: 0, height: 0, transform: cam.stand, transformStyle: 'preserve-3d'}}>
										<div style={{position: 'absolute', ...(left ? {right: u * 2.6 * k} : {left: u * 2.6 * k}), bottom: u * 2 * k, whiteSpace: 'nowrap', background: '#fbf9f3', border: `${u * 0.35 * k}px solid ${INK}`,
											padding: `${u * 0.6 * k}px ${u * 1.6 * k}px ${u * 0.8 * k}px`, boxShadow: `${u * 0.6 * k}px ${u * 0.6 * k}px 0 ${INK}`, opacity: sp, translate: `0 ${(1 - sp) * u * 3 * k}px`, textAlign: left ? 'right' : 'left'}}>
											{p.date ? <div style={{fontFamily: F.cond, fontWeight: 700, fontSize: u * 2.9 * k, letterSpacing: '0.08em', textTransform: 'uppercase', color: c.stampColor}}>{p.date}</div> : null}
											<div style={{fontFamily: F.display, fontSize: u * 6.6 * k, lineHeight: 1, color: INK}}>{p.label}</div>
										</div>
									</div>
								</div>
							);
						})}
					</>
				)}
			</FollowCamera>
		</AbsoluteFill>
	);
};

const QuoteScene: React.FC<P<'quote'>> = ({s, c}) => {
	const {pop} = useNow();
	const u = useUnit();
	const ink = PAPER[s.paper].ink;
	const q = pop(0.1, 12, 160);
	return (
		<Frame tone={s.paper}>
			<div style={{flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: u * 3, maxWidth: u * 80}}>
				<div style={{fontFamily: F.serif, fontWeight: 900, fontSize: u * 30, lineHeight: 0.6, height: u * 13, color: c.accent, scale: q, opacity: q}}>“</div>
				<Marked text={s.text} mark={s.mark} at={0.35} accent={c.accent} underline={s.paper === 'dark'} size={8.6} color={ink} italic lineHeight={1.16} />
				<div style={{display: 'flex', alignItems: 'center', gap: u * 2, marginTop: u * 2}}>
					<div style={{width: u * 7, height: u * 0.4, background: ink, opacity: 0.6}} />
					<Marked text={s.attribution} at={1.1} accent={c.accent} size={3.3} color={ink} font={F.cond} weight={600} />
				</div>
			</div>
		</Frame>
	);
};

const EndScene: React.FC<P<'end'>> = ({s, c}) => {
	const {t, pop} = useNow();
	const u = useUnit();
	const safe = useSafeArea();
	const p = pop(0.15, 11, 120);
	const tp = pop(0.7, 14, 150);
	return (
		<Frame>
			<div style={{marginTop: u * 8, width: u * 44, height: u * 44, rotate: `${(1 - p) * -90 + Math.sin(t * 0.6) * 1.5}deg`, scale: p, filter: `drop-shadow(0 ${u * 1.4}px ${u * 2.4}px #0004)`}}>
				{has(s.image) ? <Img src={staticFile(s.image)} style={{width: '100%', height: '100%', objectFit: 'contain'}} />
					: <div style={{width: '100%', height: '100%', borderRadius: '50%', border: `${u * 0.5}px dashed #a59e8c`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.cond, fontSize: u * 3, color: '#7d7768'}}>Emblem</div>}
			</div>
			<div style={{marginTop: u * 6, fontFamily: F.display, fontSize: u * 15, lineHeight: 1, color: INK, opacity: tp, scale: interpolate(tp, [0, 1], [1.2, 1])}}>{s.title}</div>
			{s.subtitle ? <div style={{marginTop: u * 1}}><Marked text={s.subtitle} at={1.1} accent={c.accent} size={4.4} italic weight={400} /></div> : null}
			{s.line ? <div style={{marginTop: u * 5, maxWidth: u * 78}}><Marked text={s.line} mark={s.mark} at={rel(s, s.lineAt, 2.2)} accent={c.accent} size={6} /></div> : null}
			{s.credits ? <div style={{position: 'absolute', left: 0, right: 0, top: safe.top * 0.96, textAlign: 'center', fontFamily: F.mono, fontSize: u * 2.05, color: '#5E5A4E',
				opacity: interpolate(t, [1.6, 2.2], [0, 0.9], clamp), padding: `0 ${u * 8}px`}}>{s.credits}</div> : null}
		</Frame>
	);
};

const Fx: React.FC<{readonly at: number; readonly name: string; readonly volume: number}> = ({at, name, volume}) => {
	const {fps} = useVideoConfig();
	const src = `audio/sfx/${name}.wav`;
	if (!has(src)) return null;
	return <Sequence from={Math.max(0, Math.round(at * fps))} layout="none" name={`SFX ${name}`}><Audio src={staticFile(src)} volume={volume} /></Sequence>;
};

/** Quiet sound design: a swipe on scene changes, a thud on stamps, an airy stroke on highlights, a pop on map pins. */
const SceneSfx: React.FC<{readonly scenes: DocScene[]; readonly ends: number[]}> = ({scenes, ends}) => (
	<>
		{scenes.flatMap((s, i) => {
			const out: ReactNode[] = [];
			if (i > 0) out.push(<Fx key={`e${i}`} at={s.start - 0.05} name="swipe-short" volume={0.2} />);
			if ('stamp' in s && s.stamp) out.push(<Fx key={`s${i}`} at={s.start + rel(s, s.stampAt, 0.75)} name="impact-thud" volume={0.28} />);
			if ('caption' in s && s.caption && s.mark) out.push(<Fx key={`c${i}`} at={s.start + rel(s, s.captionAt, 1.3) + 0.3} name="whoosh-airy" volume={0.13} />);
			if (s.type === 'document') s.marks.forEach((m, k) => out.push(<Fx key={`m${i}-${k}`} at={s.start + rel(s, m.at, 0.9 + k * 0.45)} name="whoosh-airy" volume={0.12} />));
			if (s.type === 'map') spreadTimes(s.stops.length, ends[i] - s.start, s.overview, s.stops.map((p) => (p.at === undefined ? undefined : Math.max(0, p.at - s.start))))
				.forEach((at, k) => out.push(<Fx key={`p${i}-${k}`} at={s.start + at - 0.1} name="pop-bubble" volume={0.2} />));
			if (s.type === 'end' || s.type === 'title') out.push(<Fx key={`t${i}`} at={s.start + (s.type === 'title' ? rel(s, s.titleAt, 1.2) : 0.2)} name="impact-thud" volume={0.24} />);
			return out;
		})}
	</>
);

const SCENES = {title: TitleScene, photo: PhotoScene, document: DocumentScene, map: MapScene, quote: QuoteScene, end: EndScene} as const;

/**
 * Documentary short, editorial collage style. Scenes run back to back from their `start` times; each one
 * slides up over the previous. Captions and sound are optional layers on top.
 */
export const DocStory: React.FC<DocStoryProps> = (p) => {
	const {fps, height} = useVideoConfig();
	const frame = useCurrentFrame();
	const scenes = [...p.scenes].sort((a, b) => a.start - b.start);
	const ends = scenes.map((s, i) => scenes[i + 1]?.start ?? p.duration);
	return (
		<AbsoluteFill style={{backgroundColor: PAPER.light.bg}}>
			{scenes.map((s, i) => {
				const from = Math.round(s.start * fps);
				const len = ends[i] - s.start;
				const Scene = SCENES[s.type] as React.FC<{s: DocScene; c: Ctx}>;
				const enter = i === 0 ? 1 : interpolate(frame - from, [0, 0.32 * fps], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
				return (
					<Sequence key={`${s.type}-${s.start}`} from={from} durationInFrames={Math.max(1, Math.round((len + 0.35) * fps))} name={`${s.type} @${s.start}s`}>
						<AbsoluteFill style={{translate: `0 ${(1 - enter) * height * 0.06}px`, opacity: enter}}>
							<Scene s={s} c={{accent: p.accent, stampColor: p.stampColor, lineColor: p.lineColor, len}} />
						</AbsoluteFill>
					</Sequence>
				);
			})}
			<KaraokeCaptions words={p.captions} accent={p.accent} size={50} />
			{has(p.narration) ? <Audio src={staticFile(p.narration)} /> : null}
			{has(p.music) ? <Audio src={staticFile(p.music)} volume={(f) => p.musicVolume * interpolate(f, [0, fps, (p.duration - 2) * fps, p.duration * fps], [0, 1, 1, 0], clamp)} /> : null}
			{p.sfx ? <SceneSfx scenes={scenes} ends={ends} /> : null}
		</AbsoluteFill>
	);
};

export {docStorySchema};
