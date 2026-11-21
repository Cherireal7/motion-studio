import {Audio} from '@remotion/media';
import {sfxPicker} from '../theme/sfx';
import type {CSSProperties, ReactNode} from 'react';
import {AbsoluteFill, type CalculateMetadataFunction, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {DynamicCaptions} from '../components/DynamicCaptions';
import {EditCredit} from '../components/EditCredit';
import {Grain} from '../components/fx';
import {FollowCamera, RouteLine, boundsOf, spreadTimes, useRide} from '../components/FollowCamera';
import {KaraokeCaptions} from '../components/KaraokeCaptions';
import {PAPER, PaperBg, Texture, has} from '../components/minimal/textures';
import {docStorySchema, type DocScene, type DocStoryProps} from '../schemas/DocStory';
import {TYPEFACES} from '../theme/typefaces';
import {useFormat, useSafeArea, useUnit} from '../utils/layout';
import {SAMPLES, lerpPt, routePoints} from '../utils/route';

export const calculateDocStoryMetadata: CalculateMetadataFunction<DocStoryProps> = ({props}) => ({fps: 30, durationInFrames: Math.round(props.duration * 30)});

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const INK = PAPER.light.ink;
export const F = {display: TYPEFACES.bebas.stack, cond: TYPEFACES.oswald.stack, serif: TYPEFACES.playfair.stack, hand: TYPEFACES.caveat.stack, mono: TYPEFACES.mono.stack};
export type Ctx = {readonly accent: string; readonly stampColor: string; readonly lineColor: string; readonly len: number; readonly credit?: string};
const useLand = () => useFormat() === 'landscape';
/** Picture size that fits the layout: tall pictures are height-limited, wide ones width-limited. */
const fitPicture = (aspect: number, u: number, land: boolean, maxH: number) => {
	const h = land ? (aspect >= 1 ? Math.min(52 * u, (84 * u) / aspect) : 52 * u) : Math.min((aspect >= 1 ? 80 * u : 66 * u) / aspect, maxH * u);
	return {w: h * aspect, h};
};
type P<T extends DocScene['type']> = {readonly s: Extract<DocScene, {type: T}>; readonly c: Ctx};

/** Seconds since the scene started, and a spring that starts at `at` (seconds, relative to the scene). */
const useNow = () => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return {t: frame / fps, pop: (at: number, damping = 14, stiffness = 150) => spring({frame: frame - Math.round(at * fps), fps, config: {damping, stiffness}})};
};
const rel = (s: DocScene, at: number | undefined, fallback: number) => (at === undefined ? fallback : Math.max(0, at - s.start));

/** A picture cut out of a magazine: white border, tape, soft shadow, slow push-in. */
export const Cutout: React.FC<{readonly src: string; readonly w: number; readonly h: number; readonly rotate: number; readonly at: number; readonly focus?: string;
	readonly label: string; readonly tape?: boolean; readonly children?: ReactNode; readonly style?: CSSProperties; readonly treatment?: 'plain' | 'mono' | 'duotone' | 'grain'; readonly tint?: string}> = ({src, w, h, rotate, at, focus, label, tape = true, children, style, treatment = 'plain', tint = '#B3261E'}) => {
	const {t, pop} = useNow();
	const u = useUnit();
	const p = pop(at, 15, 130);
	const push = interpolate(t, [at, at + 10], [1, 1.09], clamp);
	return (
		<div style={{position: 'relative', width: w, height: h, rotate: `${rotate + (1 - p) * 5}deg`, scale: interpolate(p, [0, 1], [0.86, 1]), opacity: Math.min(1, p * 2),
			background: '#fbf9f3', padding: u * 1.3, boxSizing: 'border-box', boxShadow: `0 ${u * 1.6}px ${u * 4.5}px #0005`, ...style}}>
			<div style={{position: 'relative', width: '100%', height: '100%', overflow: 'hidden', background: '#d9d2c2'}}>
				{has(src) ? <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: focus ?? '50% 30%', scale: push, filter: treatment === 'mono' || treatment === 'duotone' ? 'grayscale(1) contrast(1.28) brightness(0.96)' : treatment === 'grain' ? 'contrast(1.1) saturate(0.92) sepia(0.08)' : 'sepia(0.12) contrast(1.04)'}} />
					: <div style={{width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.cond, fontSize: u * 3, color: '#7d7768', border: `${u * 0.3}px dashed #a59e8c`, boxSizing: 'border-box'}}>{label}</div>}
				{treatment === 'duotone' ? <><div style={{position: 'absolute', inset: 0, background: tint, mixBlendMode: 'screen', opacity: 0.85}} /><div style={{position: 'absolute', inset: 0, background: '#f3ecd6', mixBlendMode: 'multiply'}} /></> : null}
				{treatment !== 'plain' ? <Grain opacity={treatment === 'grain' ? 0.24 : 0.32} id="doc-cutout-grain" /> : null}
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
export const Stamp: React.FC<{readonly text: string; readonly at: number; readonly color: string; readonly rotate?: number; readonly size?: number; readonly style?: CSSProperties}> = ({text, at, color, rotate = -6, size = 4.6, style}) => {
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
export const Marked: React.FC<{readonly text: string; readonly mark?: string; readonly at: number; readonly accent: string; readonly size: number; readonly color?: string; readonly font?: string;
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
				// An inline span with a growing background: the stroke follows the words when the mark wraps onto two lines.
				<span key={k} style={{padding: '0 0.12em', backgroundImage: `linear-gradient(${accent}, ${accent})`, backgroundRepeat: 'no-repeat', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone',
					backgroundSize: underline ? `${draw * 100}% 0.09em` : `${draw * 100}% 76%`, backgroundPosition: underline ? '0 96%' : '0 62%', color: underline ? accent : undefined, borderRadius: u * 0.3}}>{part}</span>
			) : <span key={k}>{part}</span>)}
		</div>
	);
};

export const Note: React.FC<{readonly text: string; readonly at: number; readonly style?: CSSProperties}> = ({text, at, style}) => {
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
	const land = useLand();
	// The bottom band belongs to the spoken-word captions (a lower third in landscape).
	return (
		<PaperBg tone={tone}>
			<AbsoluteFill style={{padding: land ? `${s.top * 0.8}px ${s.left}px ${height * 0.3}px` : `${s.top}px ${s.left}px ${s.bottom + height * 0.19}px`, alignItems: 'center', justifyContent: land ? 'center' : 'flex-start'}}>{children}</AbsoluteFill>
		</PaperBg>
	);
};

/** Picture and text: stacked in vertical video, side by side in landscape. */
const Split: React.FC<{readonly media: ReactNode; readonly children: ReactNode; readonly gap?: number}> = ({media, children, gap = 5}) => {
	const u = useUnit();
	const land = useLand();
	return (
		<div style={{display: 'flex', flexDirection: land ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: u * (land ? 9 : gap), width: '100%'}}>
			<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0}}>{media}</div>
			<div style={{display: 'flex', flexDirection: 'column', alignItems: land ? 'flex-start' : 'center', maxWidth: land ? u * 66 : u * 80, minWidth: 0}}>{children}</div>
		</div>
	);
};

const TitleScene: React.FC<P<'title'>> = ({s, c}) => {
	const {t, pop} = useNow();
	const u = useUnit();
	const land = useLand();
	const ta = rel(s, s.titleAt, 1.2);
	const p = pop(ta, 13, 140);
	const line = interpolate(t, [ta + 0.3, ta + 0.8], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
	const al = land ? 'left' : 'center';
	return (
		<Frame>
			<Split gap={4} media={(
				<div style={{position: 'relative', marginTop: land ? 0 : u * 2}}>
					{s.note ? <Note text={s.note} at={rel(s, s.noteAt, 0.9)} style={{position: 'absolute', left: u * 1, top: -u * 7, height: u * 6, zIndex: 2}} /> : null}
					<Cutout src={s.image} w={u * (land ? 44 : 50)} h={u * (land ? 52 : 58)} rotate={-3} at={0.15} focus={s.focus} label="Portrait" treatment={s.treatment} />
					{s.stamp ? <Stamp text={s.stamp} at={rel(s, s.stampAt, 0.7)} color={c.stampColor} rotate={7} style={{position: 'absolute', right: -u * 8, bottom: -u * 2.5}} /> : null}
				</div>
			)}>
				<div style={{fontFamily: F.display, fontSize: u * Math.min(land ? 18 : 16, (land ? 150 : 195) / Math.max(8, s.title.length)), lineHeight: 0.96, color: INK, letterSpacing: '0.01em', textAlign: al, whiteSpace: 'nowrap', opacity: Math.min(1, p * 1.4), scale: interpolate(p, [0, 1], [1.25, 1]), transformOrigin: land ? 'left center' : 'center'}}>{s.title}</div>
				<div style={{width: u * 46 * line, height: u * 0.9, background: c.stampColor, marginTop: u * 1.2, rotate: '-1deg', borderRadius: u}} />
				{s.subtitle ? <div style={{marginTop: u * 2.2}}><Marked text={s.subtitle} at={ta + 0.5} accent={c.accent} size={4.6} italic weight={400} align={al} /></div> : null}
			</Split>
		</Frame>
	);
};

const PhotoScene: React.FC<P<'photo'>> = ({s, c}) => {
	const u = useUnit();
	const land = useLand();
	const {w, h} = fitPicture(s.imageAspect, u, land, 62);
	return (
		<Frame>
			<Split media={(
				<>
					{s.note ? <Note text={s.note} at={rel(s, s.noteAt, 1.1)} style={{alignSelf: 'flex-start', marginLeft: u * 3, marginBottom: u * 1.6, height: u * 6}} /> : <div style={{height: land ? 0 : u * 7.6}} />}
					<div style={{position: 'relative'}}>
						<Cutout src={s.image} w={w} h={h} rotate={s.imageAspect >= 1 ? -2 : 2.5} at={0.1} focus={s.focus} label="Picture" treatment={s.treatment} tint={c.stampColor} />
						{s.stamp ? <Stamp text={s.stamp} at={rel(s, s.stampAt, 0.8)} color={c.stampColor} style={{position: 'absolute', left: -u * 3, bottom: -u * 3}} /> : null}
					</div>
				</>
			)}>
				{s.caption ? <Marked text={s.caption} mark={s.mark} at={rel(s, s.captionAt, 1.3)} accent={c.accent} size={land ? 7.4 : 6.2} align={land ? 'left' : 'center'} /> : null}
			</Split>
		</Frame>
	);
};

const DocumentScene: React.FC<P<'document'>> = ({s, c}) => {
	const {t} = useNow();
	const u = useUnit();
	const land = useLand();
	const {w, h} = fitPicture(s.imageAspect, u, land, 67);
	return (
		<Frame>
			<Split media={(
				<div style={{position: 'relative', marginTop: land ? 0 : u * 3}}>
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
			)}>
				{s.caption ? <Marked text={s.caption} mark={s.mark} at={rel(s, s.captionAt, 1.5)} accent={c.accent} size={land ? 7.4 : 6} align={land ? 'left' : 'center'} /> : null}
			</Split>
		</Frame>
	);
};

export const MapScene: React.FC<P<'map'>> = ({s, c}) => {
	const frame = useCurrentFrame();
	const {fps, width} = useVideoConfig();
	const u = useUnit();
	const land = useLand();
	const W = width * (land ? 0.85 : 1.5), H = (W * s.mapHeight) / s.mapWidth;
	const {pts, stopIndex} = routePoints(s.stops.map((p) => ({x: p.x * W, y: p.y * H})), s.curve);
	const times = spreadTimes(s.stops.length, c.len, s.overview, s.stops.map((p) => (p.at === undefined ? undefined : Math.max(0, p.at - s.start))));
	const {headF, out} = useRide(times, stopIndex, c.len, s.overview);
	const head = lerpPt(pts, headF);
	const look = lerpPt(pts, headF + SAMPLES * 0.18);
	const bg = '#d9d3c4';
	// `follow` < 1 keeps the camera partly on the whole route, so a short ride keeps both ends in view.
	const b = boundsOf(pts), fo = s.follow ?? 0.75;
	const tx = b.cx + (head.x * 0.55 + look.x * 0.45 - b.cx) * fo, ty = b.cy + (head.y * 0.55 + look.y * 0.45 - b.cy) * fo;
	const camX = tx * (1 - out) + b.cx * out;
	return (
		<AbsoluteFill>
			<FollowCamera worldW={W} worldH={H} target={{x: tx, y: ty}} bounds={b} zoom={s.zoom} tilt={s.tilt} out={out} background={bg} vignette={false} haze={0.5} anchorY={land ? 0.42 : 0.44}>
				{(cam) => (
					<>
						<div style={{position: 'relative', boxShadow: `0 ${u * 2}px ${u * 7}px #0004`}}>
							{has(s.map) ? <Img src={staticFile(s.map)} style={{width: W, height: H, display: 'block'}} />
								: <div style={{width: W, height: H, background: '#efe8d6', backgroundImage: 'linear-gradient(#0000000f 2px, transparent 2px), linear-gradient(90deg, #0000000f 2px, transparent 2px)', backgroundSize: `${W / 12}px ${W / 12}px`}} />}
							<Texture kind="light" blend="multiply" opacity={0.4} />
						</div>
						{(s.places ?? []).map((pl, i) => (
							<div key={`pl${i}`} style={{position: 'absolute', left: pl.x * W, top: pl.y * H, width: 0, height: 0}}>
								<div style={{position: 'absolute', left: -u * 0.35 / s.zoom * 2, top: -u * 0.35 / s.zoom * 2, width: (u * 1.4) / s.zoom, height: (u * 1.4) / s.zoom, borderRadius: '50%', border: `${(u * 0.3) / s.zoom}px solid #6b6456`, boxSizing: 'border-box'}} />
								<div style={{position: 'absolute', left: (u * 1.8) / s.zoom, top: -(u * 2.2) / s.zoom, whiteSpace: 'nowrap', fontFamily: F.serif, fontStyle: 'italic', fontSize: (u * 3.1) / s.zoom, color: '#6b6456'}}>{pl.label}</div>
							</div>
						))}
						{s.region ? <div style={{position: 'absolute', left: s.region.x * W, top: s.region.y * H, translate: '-50% -50%', whiteSpace: 'nowrap', fontFamily: F.cond, fontWeight: 600, fontSize: (u * 4.2) / s.zoom, letterSpacing: '0.42em', textTransform: 'uppercase', color: '#8d846f', opacity: 0.4, rotate: '-8deg'}}>{s.region.text}</div> : null}
						<RouteLine pts={pts} headF={headF} head={head} color={c.lineColor} lw={(u * 0.9) / s.zoom + u * 0.22} dashed={s.dashed} w={W} h={H} headOpacity={1 - out} />
						{s.stops.map((p, i) => {
							const sp = spring({frame: frame - Math.round((times[i] - 0.12) * fps), fps, config: {damping: 13, stiffness: 160}});
							if (sp <= 0.001) return null;
							const k = 1 / cam.z;
							const left = (p.x * W - camX) * cam.z > width * 0.08; // decided on screen, so a label never runs off the frame edge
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
			{/* a soft paper band so the spoken-word captions stay readable over map detail */}
			<AbsoluteFill style={{background: land
				? 'linear-gradient(180deg, transparent 66%, #e9e2d0d9 78%, #e9e2d0d9 100%)'
				: 'linear-gradient(180deg, transparent 56%, #e9e2d0d9 63%, #e9e2d0d9 82%, transparent 90%)'}} />
		</AbsoluteFill>
	);
};

const QuoteScene: React.FC<P<'quote'>> = ({s, c}) => {
	const {pop} = useNow();
	const u = useUnit();
	const land = useLand();
	const ink = PAPER[s.paper].ink;
	const q = pop(0.1, 12, 160);
	return (
		<Frame tone={s.paper}>
			<div style={{flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: u * 3, maxWidth: u * (land ? 130 : 80)}}>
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
	const land = useLand();
	const safe = useSafeArea();
	const p = pop(0.15, 11, 120);
	const tp = pop(0.7, 14, 150);
	const al = land ? 'left' : 'center';
	return (
		<Frame>
			<Split gap={4} media={s.image === '' ? null : (
				<div style={{marginTop: land ? 0 : u * 5, width: u * (land ? 44 : 38), height: u * (land ? 44 : 38), rotate: `${(1 - p) * -90 + Math.sin(t * 0.6) * 1.5}deg`, scale: p, filter: `drop-shadow(0 ${u * 1.4}px ${u * 2.4}px #0004)`}}>
					{has(s.image) ? <Img src={staticFile(s.image)} style={{width: '100%', height: '100%', objectFit: 'contain'}} />
						: <div style={{width: '100%', height: '100%', borderRadius: '50%', border: `${u * 0.5}px dashed #a59e8c`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.cond, fontSize: u * 3, color: '#7d7768'}}>Emblem</div>}
				</div>
			)}>
				<div style={{fontFamily: F.display, fontSize: u * 14, lineHeight: 1, color: INK, opacity: tp, scale: interpolate(tp, [0, 1], [1.2, 1]), transformOrigin: land ? 'left center' : 'center'}}>{s.title}</div>
				{s.subtitle ? <div style={{marginTop: u * 1}}><Marked text={s.subtitle} at={1.1} accent={c.accent} size={4.2} italic weight={400} align={al} /></div> : null}
				{s.line ? <div style={{marginTop: u * 3.5}}><Marked text={s.line} mark={s.mark} at={rel(s, s.lineAt, 2.2)} accent={c.accent} size={5.6} align={al} /></div> : null}
				{(s.links ?? []).length ? (
					<div style={{display: 'flex', flexDirection: 'column', gap: u * 1.2, marginTop: u * 3.5, alignItems: land ? 'flex-start' : 'center'}}>
						{(s.links ?? []).map((link, i) => {
							const lp = pop(rel(s, s.lineAt, 2.2) + 0.5 + i * 0.3, 200, 150);
							return <div key={link} style={{fontFamily: F.mono, fontWeight: 700, fontSize: u * Math.min(3.6, 130 / Math.max(20, link.length)), color: INK, whiteSpace: 'nowrap', borderBottom: `${u * 0.35}px solid ${c.accent}`, paddingBottom: u * 0.3, opacity: lp, translate: `0 ${(1 - lp) * u * 1.5}px`}}>{link}</div>;
						})}
					</div>
				) : null}
				<EditCredit text={c.credit} from={1.4} color={INK} inline style={{marginTop: u * 3.2}} />
				{s.credits && s.image === '' ? <div style={{marginTop: u * 1.6, fontFamily: F.mono, fontSize: u * 1.9, color: '#5E5A4E', opacity: interpolate(t, [1.6, 2.2], [0, 0.9], clamp), textAlign: al}}>{s.credits}</div> : null}
			</Split>
			{s.credits && s.image !== '' ? <div style={{position: 'absolute', left: 0, right: 0, top: safe.top * (land ? 0.5 : 0.96), textAlign: 'center', fontFamily: F.mono, fontSize: u * (land ? 1.8 : 2.05), color: '#5E5A4E',
				opacity: interpolate(t, [1.6, 2.2], [0, 0.9], clamp), padding: `0 ${u * 8}px`}}>{s.credits}</div> : null}
		</Frame>
	);
};

/** "Things like this": cut-outs and typed cards land one after another and stay, building a collage. */
const CollageScene: React.FC<P<'collage'>> = ({s, c}) => {
	const {pop} = useNow();
	const u = useUnit();
	const land = useLand();
	const n = s.items.length;
	const cols = land ? Math.min(4, n) : n <= 2 ? 1 : 2;
	const rowH = u * (land ? 30 : n <= 4 ? 36 : 28);
	return (
		<Frame>
			{s.title ? <div style={{alignSelf: 'stretch', marginBottom: u * 3}}><Marked text={s.title} mark={s.mark} at={0.1} accent={c.accent} size={land ? 6.4 : 6.6} align="left" /></div> : null}
			<div style={{display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: `${u * 3.5}px ${u * 2}px`, alignSelf: 'stretch', justifyItems: 'center', alignItems: 'center'}}>
				{s.items.map((it, i) => {
					const at = rel(s, it.at, 0.5 + i * 0.9);
					const p = pop(at, 14, 150);
					const rot = ((i * 37) % 7) - 3;
					const aspect = it.imageAspect ?? 1.4;
					const h = rowH - u * 6, w = Math.min(h * aspect, u * (land ? 40 : cols === 1 ? 74 : 40));
					return (
						<div key={`${i}-${it.label}`} style={{position: 'relative', height: rowH, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start', translate: `${(i % 2 ? 1 : -1) * u * 0.8}px ${(i % 3) * u * 0.6}px`}}>
							{it.image ? <Cutout src={it.image} w={w} h={w / aspect > h ? h : w / aspect} rotate={rot} at={at} focus={it.focus ?? '50% 0%'} label={it.label} tape={i % 2 === 0} treatment={it.treatment} tint={c.stampColor} />
								: <div style={{width: Math.min(u * 38, w), height: h * 0.82, background: '#fbf9f3', border: `${u * 0.4}px solid ${INK}`, boxShadow: `${u * 0.8}px ${u * 0.8}px 0 ${INK}`, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: u * 1.5, boxSizing: 'border-box',
									rotate: `${rot + (1 - p) * 5}deg`, scale: interpolate(p, [0, 1], [0.8, 1]), opacity: Math.min(1, p * 2), fontFamily: F.display, fontSize: u * 6.2, lineHeight: 1, textAlign: 'center', color: INK, textTransform: 'uppercase'}}>{it.label}</div>}
							{it.image ? <div style={{marginTop: u * 1.2, fontFamily: F.cond, fontWeight: 700, fontSize: u * 3.3, letterSpacing: '0.06em', textTransform: 'uppercase', color: INK, opacity: pop(at + 0.2, 200, 150), textAlign: 'center'}}>{it.label}</div> : null}
							{it.stamp ? <Stamp text={it.stamp} at={at + 0.25} color={c.stampColor} rotate={i % 2 ? 6 : -7} size={3.4} style={{position: 'absolute', right: -u * 1, top: -u * 2}} /> : null}
						</div>
					);
				})}
			</div>
		</Frame>
	);
};

/** A row of rubber-stamp numbers with a plain label under each. */
const StatsScene: React.FC<P<'stats'>> = ({s, c}) => {
	const {pop} = useNow();
	const u = useUnit();
	const land = useLand();
	return (
		<Frame>
			<div style={{flex: land ? undefined : 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignSelf: 'stretch', gap: u * 4}}>
				{s.title ? <Marked text={s.title} mark={s.mark} at={0.1} accent={c.accent} size={6.4} align="left" /> : null}
				<div style={{display: 'flex', flexDirection: land ? 'row' : 'column', gap: u * (land ? 6 : 4.5), alignItems: land ? 'flex-start' : 'flex-start', justifyContent: 'center'}}>
					{s.items.map((it, i) => {
						const at = rel(s, it.at, 0.5 + i * 0.8);
						const p = pop(at, 11, 210);
						return (
							<div key={`${i}-${it.value}`} style={{display: 'flex', flexDirection: land ? 'column' : 'row', alignItems: land ? 'flex-start' : 'center', gap: u * (land ? 1.5 : 3), marginLeft: land ? 0 : (i % 2) * u * 6}}>
								<div style={{fontFamily: F.display, fontSize: u * (land ? 13 : 18), lineHeight: 0.95, color: c.stampColor, border: `${u * 0.7}px solid ${c.stampColor}`, borderRadius: u * 1.4, padding: `${u * 0.6}px ${u * 2.4}px ${u * 0.2}px`, background: '#f6f1e4',
									rotate: `${i % 2 ? 3 : -4}deg`, scale: interpolate(p, [0, 1], [1.9, 1]), opacity: Math.min(1, p * 1.6), boxShadow: `0 ${u * 0.5}px ${u * 1.4}px #0003`, whiteSpace: 'nowrap'}}>{it.value}</div>
								<div style={{fontFamily: F.hand, fontWeight: 700, fontSize: u * (land ? 5.2 : 6.6), lineHeight: 1.05, color: INK, maxWidth: u * 34, opacity: pop(at + 0.25, 200, 150), rotate: '-2deg'}}>{it.label}</div>
							</div>
						);
					})}
				</div>
			</div>
		</Frame>
	);
};

export const FxRaw: React.FC<{readonly at: number; readonly name: string; readonly volume: number}> = ({at, name, volume}) => {
	const {fps} = useVideoConfig();
	const src = `audio/sfx/${name}.wav`;
	if (!has(src)) return null;
	return <Sequence from={Math.max(0, Math.round(at * fps))} layout="none" name={`SFX ${name}`}><Audio src={staticFile(src)} volume={volume} /></Sequence>;
};

/**
 * Quiet, varied sound design from the shared palette (theme/sfx): tactile sounds that change from cue to
 * cue (clicks, paper, stamps, marker strokes, plucks) instead of one whoosh for everything.
 */
const SceneSfx: React.FC<{readonly scenes: DocScene[]; readonly ends: number[]; readonly gain: number}> = ({scenes, ends, gain}) => {
	const pick = sfxPicker();
	const Fx: React.FC<{readonly at: number; readonly name: string; readonly volume: number}> = (q) => <FxRaw {...q} volume={q.volume * gain} />;
	return (
	<>
		{scenes.flatMap((s, i) => {
			const out: ReactNode[] = [];
			if (i > 0) out.push(<Fx key={`e${i}`} at={s.start - 0.05} name={pick(s.type === 'photo' || s.type === 'document' ? 'picture' : 'transition')} volume={0.2} />);
			if ('stamp' in s && s.stamp) out.push(<Fx key={`s${i}`} at={s.start + rel(s, s.stampAt, 0.75)} name={pick('stamp')} volume={0.28} />);
			if ('caption' in s && s.caption && s.mark) out.push(<Fx key={`c${i}`} at={s.start + rel(s, s.captionAt, 1.3) + 0.3} name={pick('highlight')} volume={0.16} />);
			if (s.type === 'document') s.marks.forEach((m, k) => out.push(<Fx key={`m${i}-${k}`} at={s.start + rel(s, m.at, 0.9 + k * 0.45)} name={pick('highlight')} volume={0.15} />));
			if (s.type === 'map') spreadTimes(s.stops.length, ends[i] - s.start, s.overview, s.stops.map((p) => (p.at === undefined ? undefined : Math.max(0, p.at - s.start))))
				.forEach((at, k) => out.push(<Fx key={`p${i}-${k}`} at={s.start + at - 0.1} name={pick('pin')} volume={0.22} />));
			if (s.type === 'collage') s.items.forEach((it, k) => out.push(<Fx key={`g${i}-${k}`} at={s.start + rel(s, it.at, 0.5 + k * 0.9)} name={pick(it.image ? 'picture' : 'stamp')} volume={0.2} />));
			if (s.type === 'stats') s.items.forEach((it, k) => out.push(<Fx key={`n${i}-${k}`} at={s.start + rel(s, it.at, 0.5 + k * 0.8)} name={pick('stamp')} volume={0.24} />));
			if (s.type === 'end' || s.type === 'title') out.push(<Fx key={`t${i}`} at={s.start + (s.type === 'title' ? rel(s, s.titleAt, 1.2) : 0.2)} name={pick(s.type === 'end' ? 'end' : 'stamp')} volume={0.24} />);
			return out;
		})}
	</>
	);
};

const SCENES = {title: TitleScene, photo: PhotoScene, document: DocumentScene, map: MapScene, quote: QuoteScene, collage: CollageScene, stats: StatsScene, end: EndScene} as const;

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
							<Scene s={s} c={{accent: p.accent, stampColor: p.stampColor, lineColor: p.lineColor, len, credit: p.credit}} />
						</AbsoluteFill>
					</Sequence>
				);
			})}
			{p.captionStyle === 'karaoke' ? <KaraokeCaptions words={p.captions} accent={p.accent} size={50} />
				: <DynamicCaptions words={p.captions} accent={p.accent} overrides={p.captionOverrides}
					tone={(t) => { const cur = [...scenes].reverse().find((sc) => sc.start <= t); return cur?.type === 'quote' && cur.paper === 'dark' ? 'dark' : 'light'; }} />}
			{has(p.narration) ? <Audio src={staticFile(p.narration)} /> : null}
			{has(p.music) ? <Audio src={staticFile(p.music)} volume={(f) => p.musicVolume * interpolate(f, [0, fps, (p.duration - 2) * fps, p.duration * fps], [0, 1, 1, 0], clamp)} /> : null}
			{p.sfx ? <SceneSfx scenes={scenes} ends={ends} gain={p.sfxVolume ?? 1} /> : null}
		</AbsoluteFill>
	);
};

export {docStorySchema};
