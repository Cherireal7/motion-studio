import {Audio} from '@remotion/media';
import type {ReactNode} from 'react';
import {
	AbsoluteFill, Img, Sequence, getStaticFiles, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig,
	type CalculateMetadataFunction,
} from 'remotion';
import {Background} from '../components/Background';
import {END_LOGO_LANDS, EndCard3D} from '../components/EndCard3D';
import {
	Camera, Flash, Float3D, Grain, Grid3D, LightLeaks, LightRays, Logo3D, Shapes3D, Shine, Shockwave, Shot, Sparkles, SpeedLines, Text3D, Vignette,
	extrudeShadow, type TransitionKind,
} from '../components/fx';
import {Music} from '../components/Music';
import {SIZZLE_BEATS, sizzleBeats, type BrandSizzleProps} from '../schemas/BrandSizzle';
import {FONT_FAMILY} from '../theme/fonts';
import {fitFontSize, useSafeArea, useUnit} from '../utils/layout';

export {brandSizzleSchema} from '../schemas/BrandSizzle';

/*
 * Beat-synced brand sizzle, vertical 9:16: 3D word slams → 3D logo statement → floating UI cards
 * with reflections → delivery route over a 3D city → 3D logo end card. Camera shake on the hits,
 * a different transition per scene, light leaks, speed lines, shockwaves; SFX kept under the music.
 */

const FPS = 30;
const MUSIC_VOLUME = 0.8;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const has = (src: string) => src !== '' && getStaticFiles().some((f) => f.name === src);

export const calculateSizzleMetadata: CalculateMetadataFunction<BrandSizzleProps> = ({props}) => ({
	fps: FPS,
	durationInFrames: Math.round((sizzleBeats(props) * 60 * FPS) / props.bpm),
});

type Part = {readonly key: string; readonly start: number; readonly kind: TransitionKind; readonly enter: number; readonly node: ReactNode};

export const BrandSizzle: React.FC<BrandSizzleProps> = (p) => {
	const {durationInFrames} = useVideoConfig();
	const beat = (60 * FPS) / p.bpm; // frames per beat (fractional is fine)
	const f = (beats: number) => Math.round(beats * beat);
	const B = SIZZLE_BEATS;
	const tStatement = p.words.length * B.word;
	const tCards = tStatement + B.statement;
	const tRoute = tCards + p.cards.length * B.card;
	const tEnd = tRoute + B.route;
	const wordKinds: TransitionKind[] = ['whip', 'glitch', 'zoom', 'spin'];
	const cardKinds: TransitionKind[] = ['cube', 'swing', 'flip', 'whip'];
	const parts: Part[] = [
		...p.words.map((w, i): Part => ({key: `Word ${w}`, start: f(i), kind: i === 0 ? 'none' : wordKinds[(i - 1) % wordKinds.length], enter: 5,
			node: <WordSlam word={w} index={i} p={p} />})),
		{key: 'Statement', start: f(tStatement), kind: 'iris', enter: 8, node: <Statement p={p} />},
		...p.cards.map((c, i): Part => ({key: `Card ${c.label}`, start: f(tCards + i * B.card), kind: cardKinds[i % cardKinds.length], enter: 8,
			node: <UiCard card={c} p={p} index={i} />})),
		{key: 'Route', start: f(tRoute), kind: 'rise3d', enter: 10, node: <Route p={p} />},
		{key: 'End card', start: f(tEnd), kind: 'tunnel', enter: 8, node: <End p={p} />},
	];
	const impacts = [...p.words.map((_, i) => f(i) + 3), f(tStatement) + 10, f(tEnd) + END_LOGO_LANDS];
	return (
		<AbsoluteFill style={{backgroundColor: p.brand.primary}}>
			<Camera impacts={impacts} power={0.7}>
				{parts.map((part, i) => {
					const next = parts[i + 1];
					const dur = (next ? next.start + next.enter : durationInFrames) - part.start;
					return (
						<Sequence key={part.key} from={part.start} durationInFrames={dur} name={part.key}>
							<Shot id={`sz${i}`} kind={part.kind} duration={dur} enter={part.enter} exit={next ? next.enter : 0} color={p.brand.text}
								background={p.brand.primary} push={0.03}>
								{part.node}
							</Shot>
						</Sequence>
					);
				})}
			</Camera>
			<LightLeaks at={[f(tStatement), f(tCards), f(tRoute), f(tEnd)]} colors={[p.brand.accent, '#FFE3B0']} />
			<Flash at={[f(tEnd) + END_LOGO_LANDS]} length={5} strength={0.55} />
			<Vignette strength={0.38} />
			<Grain opacity={0.1} />
			<Music src={p.music} volume={MUSIC_VOLUME} />
			{p.sfx ? (
				<>
					{p.words.map((_, i) => <Fx key={`fw${i}`} at={f(i) + 2} name="hit-punch" volume={0.3} />)}
					<Fx at={f(tStatement) + 9} name="impact-boom" volume={0.26} />
					{p.cards.map((_, i) => <Fx key={`fc${i}`} at={f(tCards + i * B.card) - 2} name="swoosh-fast" volume={0.2} />)}
					{p.cards.map((_, i) => <Fx key={`fp${i}`} at={f(tCards + i * B.card) + 10} name="pop-bubble" volume={0.16} />)}
					<Fx at={f(tRoute) - 3} name="whoosh-medium" volume={0.24} />
					<Fx at={f(tRoute + B.route) - 15} name="ding-bell" volume={0.26} />
					<Fx at={f(tEnd) - 44} name="reverse-swell" volume={0.16} />
					<Fx at={f(tEnd) + END_LOGO_LANDS - 1} name="impact-boom" volume={0.3} />
				</>
			) : null}
		</AbsoluteFill>
	);
};

const Fx: React.FC<{readonly at: number; readonly name: string; readonly volume: number}> = ({at, name, volume}) => {
	const src = `audio/sfx/${name}.wav`;
	if (!has(src)) return null;
	return (
		<Sequence from={Math.max(0, at)} layout="none" name={`SFX ${name}`}>
			<Audio src={staticFile(src)} volume={volume} />
		</Sequence>
	);
};

/* ------------------------------------------------------------------ words + statement */

/** One word per beat, flying out of the screen in 3D with extruded depth, speed lines and a shockwave. */
const WordSlam: React.FC<{readonly word: string; readonly index: number; readonly p: BrandSizzleProps}> = ({word, index, p}) => {
	const frame = useCurrentFrame();
	const {fps, width} = useVideoConfig();
	const u = useUnit();
	const safe = useSafeArea();
	// clamp the overshoot: past 1 the word would fly through the screen and fill the frame
	const s = Math.min(1.03, spring({frame, fps, config: {damping: 12, stiffness: 210}}));
	const schemes = [
		{bg: p.brand.primary, fg: p.brand.text, depth: p.brand.secondary},
		{bg: p.brand.text, fg: p.brand.primary, depth: p.brand.secondary},
		{bg: p.brand.secondary, fg: p.brand.text, depth: p.brand.primary},
	];
	const c = schemes[index % schemes.length];
	const dir = index % 2 === 0 ? -1 : 1;
	const size = fitFontSize(word, width - safe.left - safe.right, 1, u * 19);
	return (
		<AbsoluteFill style={{backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', perspective: 1000, paddingBottom: safe.bottom - safe.top}}>
			<AbsoluteFill style={{background: `radial-gradient(circle at 50% 42%, ${c.fg}26 0%, transparent 62%)`}} />
			<Shapes3D colors={[c.fg, c.depth]} count={7} seed={`w${index}`} opacity={0.4} />
			<SpeedLines at={0} color={`${c.fg}55`} length={12} />
			<Shockwave at={4} color={c.fg} size={u * 40} />
			<div style={{fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: size, color: c.fg, letterSpacing: '-0.03em', textShadow: extrudeShadow(14, c.depth),
				transform: `translateZ(${(1 - s) * -2400}px) rotateX(${(1 - s) * 50}deg) rotateY(${(1 - s) * 35 * dir}deg)`, opacity: Math.min(1, s * 3)}}>
				{word}
			</div>
		</AbsoluteFill>
	);
};

const Statement: React.FC<{readonly p: BrandSizzleProps}> = ({p}) => {
	const u = useUnit();
	const safe = useSafeArea();
	return (
		<AbsoluteFill>
			<Background base={p.brand.primary} colorA={p.brand.accent} colorB={p.brand.secondary} intensity={0.5} />
			<LightRays color="#ffffff" opacity={0.14} />
			<Shapes3D colors={['#ffffff', p.brand.accent, p.brand.secondary]} count={10} seed="st" />
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', gap: u * 5, padding: `${safe.top}px ${safe.right}px ${safe.bottom}px ${safe.left}px`}}>
				<div style={{position: 'relative'}}>
					<Shockwave at={10} color="#ffffff" size={u * 34} />
					{has(p.brand.logo) ? <Logo3D src={staticFile(p.brand.logo)} size={u * 32} depthColor={p.brand.secondary} spin={360} /> : null}
					<Sparkles at={12} radius={u * 24} seed="st" />
				</div>
				<Text3D text={p.statement} at={6} stagger={2} depth={8} depthColor={p.brand.secondary} style={{fontSize: u * 8.5, color: p.brand.text}} />
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

/* ------------------------------------------------------------------ cards */

/** A crop of a real app screen on a card that swings in and floats in 3D, with a glare and a floor reflection. */
const UiCard: React.FC<{readonly card: BrandSizzleProps['cards'][number]; readonly p: BrandSizzleProps; readonly index: number}> = ({card, p, index}) => {
	const frame = useCurrentFrame();
	const {fps, width, durationInFrames} = useVideoConfig();
	const u = useUnit();
	const safe = useSafeArea();
	const s = spring({frame, fps, config: {damping: 15, stiffness: 140}});
	const cardW = width * 0.78;
	const imgW = cardW / card.focus.w;
	const imgH = imgW / card.imageAspect;
	const cardH = Math.min(card.focus.h * imgH, u * 86);
	const dir = index % 2 === 0 ? 1 : -1;
	return (
		<AbsoluteFill>
			<Background base={p.brand.primary} colorA={p.brand.accent} colorB={p.brand.secondary} intensity={0.35} />
			<Grid3D color="#ffffff" opacity={0.14} horizon={0.55} />
			<Shapes3D colors={['#ffffff', p.brand.accent, p.brand.secondary]} count={8} seed={`c${index}`} opacity={0.6} />
			<AbsoluteFill style={{alignItems: 'center', paddingTop: safe.top + u * 2, gap: u * 5}}>
				<div style={{padding: `0 ${safe.right}px 0 ${safe.left}px`}}>
					<Text3D text={card.label} at={4} stagger={2} depth={7} depthColor={p.brand.secondary} style={{fontSize: u * 7.4, color: p.brand.text}} />
				</div>
				<Float3D rx={6 + (1 - s) * 12} ry={dir * ((1 - s) * 75 - 9)} z={(1 - s) * -700} sway={3} bob={8} phase={index * 1.7} perspective={1600}>
					<div style={{position: 'relative', width: cardW, height: cardH, borderRadius: u * 4, overflow: 'hidden', background: '#fff',
						boxShadow: `0 ${u * 3}px ${u * 8}px #0006`, WebkitBoxReflect: `below ${u * 2}px linear-gradient(transparent 62%, #ffffff40)`}}>
						{has(card.image) ? (
							<Img src={staticFile(card.image)} style={{position: 'absolute', width: imgW, height: imgH, maxWidth: 'none',
								left: -card.focus.x * imgW, top: -card.focus.y * imgH,
								scale: interpolate(frame, [0, durationInFrames], [1, 1.06]), transformOrigin: `${(card.focus.x + card.focus.w / 2) * 100}% ${(card.focus.y + card.focus.h / 2) * 100}%`}} />
						) : null}
						<Shine at={10} length={18} radius={u * 4} />
					</div>
				</Float3D>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

/* ------------------------------------------------------------------ route over a 3D city */

const MAP = 1500; // map plane size (px)
const TILT = 56; // degrees the map is laid back
const CELL = 150;

type Block = {readonly x: number; readonly y: number; readonly w: number; readonly d: number; readonly h: number; readonly delay: number};

/** City blocks on the grid, keeping clear of the route and the two pins. */
const cityBlocks = (onRoute: (x: number, y: number) => number): Block[] => {
	const blocks: Block[] = [];
	for (let cy = 0; cy < MAP / CELL; cy++) {
		for (let cx = 0; cx < MAP / CELL; cx++) {
			const r = (k: string) => random(`blk${k}${cx}-${cy}`);
			const x = cx * CELL + 26;
			const y = cy * CELL + 26;
			const w = CELL - 52;
			if (r('p') > 0.42 || onRoute(x + w / 2, y + w / 2) < 120) continue;
			blocks.push({x, y, w, d: w, h: 40 + r('h') * 130, delay: Math.floor(r('d') * 14)});
		}
	}
	return blocks;
};

const Building: React.FC<{readonly b: Block; readonly grow: number; readonly colors: {top: string; front: string; side: string; back: string}}> = ({b, grow, colors}) => {
	const h = Math.max(1, b.h * grow);
	return (
		<div style={{position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.d, transformStyle: 'preserve-3d'}}>
			<div style={{position: 'absolute', left: 0, top: b.d, width: b.w, height: h, background: colors.front, transformOrigin: '50% 0', transform: 'rotateX(90deg)'}} />
			<div style={{position: 'absolute', left: 0, top: -h, width: b.w, height: h, background: colors.back, transformOrigin: '50% 100%', transform: 'rotateX(-90deg)'}} />
			<div style={{position: 'absolute', left: b.w, top: 0, width: h, height: b.d, background: colors.side, transformOrigin: '0 50%', transform: 'rotateY(-90deg)'}} />
			<div style={{position: 'absolute', left: -h, top: 0, width: h, height: b.d, background: colors.side, transformOrigin: '100% 50%', transform: 'rotateY(90deg)'}} />
			<div style={{position: 'absolute', inset: 0, background: colors.top, transform: `translateZ(${h}px)`, boxShadow: 'inset 0 0 0 3px #ffffff30'}} />
		</div>
	);
};

/** Route from store to door over a tilted 3D city: blocks rise, the line draws, the rider travels, the camera turns and follows. */
const Route: React.FC<{readonly p: BrandSizzleProps}> = ({p}) => {
	const frame = useCurrentFrame();
	const {fps, width, height, durationInFrames} = useVideoConfig();
	const u = useUnit();
	const safe = useSafeArea();
	const P0 = {x: 430, y: 1190};
	const P1 = {x: 300, y: 520};
	const P2 = {x: 1090, y: 420};
	const pt = (k: number) => ({
		x: (1 - k) ** 2 * P0.x + 2 * (1 - k) * k * P1.x + k * k * P2.x,
		y: (1 - k) ** 2 * P0.y + 2 * (1 - k) * k * P1.y + k * k * P2.y,
	});
	const samples = Array.from({length: 61}, (_, i) => pt(i / 60));
	let len = 0;
	for (let i = 1; i < samples.length; i++) len += Math.hypot(samples[i].x - samples[i - 1].x, samples[i].y - samples[i - 1].y);
	const onRoute = (x: number, y: number) => Math.min(...samples.map((s) => Math.hypot(s.x - x, s.y - y)));
	const blocks = cityBlocks(onRoute);

	const arriveAt = durationInFrames - 0.5 * fps;
	const t = interpolate(frame, [0.3 * fps, arriveAt], [0, 1], {...clamp, easing: (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2)});
	const rider = pt(t);
	const arrive = spring({frame: frame - arriveAt, fps, config: {damping: 9, stiffness: 160}});
	const rz = interpolate(frame, [0, durationInFrames], [-20, 6]);
	const zoom = interpolate(frame, [0, durationInFrames], [0.82, 1.02]);
	const follow = {x: (MAP / 2 - rider.x) * 0.45, y: (MAP / 2 - rider.y) * 0.45};
	const billboard = `rotateZ(${-rz}deg) rotateX(${-TILT}deg)`;
	const colors = {top: '#C8161C', front: '#97111A', side: '#7A0B10', back: '#5E080C'};
	const ground = `radial-gradient(circle at 50% 50%, black 45%, transparent 72%)`;

	const pin = (x: number, y: number, label: string, delay: number, filled: boolean) => {
		const s = spring({frame: frame - delay, fps, config: {damping: 11}});
		return (
			<div style={{position: 'absolute', left: x, top: y, width: 0, height: 0, transformStyle: 'preserve-3d', transform: `translateZ(2px) ${billboard}`}}>
				<div style={{position: 'absolute', bottom: 0, left: 0, translate: '-50% 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: u * 1.2,
					scale: s, transformOrigin: '50% 100%'}}>
					<div style={{fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: u * 4.4, color: filled ? p.brand.primary : p.brand.text, whiteSpace: 'nowrap',
						background: filled ? p.brand.text : `${p.brand.secondary}e6`, padding: `${u * 1}px ${u * 2.6}px`, borderRadius: 999, boxShadow: '0 8px 20px #0006'}}>
						{label}
					</div>
					<div style={{width: u * 3, height: u * 9, borderRadius: 99, background: `linear-gradient(${p.brand.text}, ${p.brand.text}00)`}} />
				</div>
			</div>
		);
	};

	return (
		<AbsoluteFill>
			<Background base={p.brand.secondary} colorA={p.brand.primary} colorB={p.brand.accent} intensity={0.5} />
			<AbsoluteFill style={{perspective: 1500, perspectiveOrigin: '50% 30%'}}>
				<div style={{position: 'absolute', left: (width - MAP) / 2, top: height * 0.58 - MAP / 2, width: MAP, height: MAP, transformStyle: 'preserve-3d',
					transform: `rotateX(${TILT}deg) scale(${zoom}) rotateZ(${rz}deg) translate(${follow.x}px, ${follow.y}px)`}}>
					{/* ground with streets, fading out at the edges */}
					<div style={{position: 'absolute', inset: 0, background: `${p.brand.secondary}`, maskImage: ground, WebkitMaskImage: ground,
						backgroundImage: `linear-gradient(#ffffff26 6px, transparent 6px), linear-gradient(90deg, #ffffff26 6px, transparent 6px)`,
						backgroundSize: `${CELL}px ${CELL}px`, backgroundPosition: '-3px -3px'}} />
					<svg width={MAP} height={MAP} style={{position: 'absolute', inset: 0, overflow: 'visible', transform: 'translateZ(1px)'}}>
						<path d={`M ${P0.x} ${P0.y} Q ${P1.x} ${P1.y} ${P2.x} ${P2.y}`} fill="none" stroke="#ffffff55" strokeWidth={14} strokeDasharray="22 26" strokeLinecap="round" />
						<path d={`M ${P0.x} ${P0.y} Q ${P1.x} ${P1.y} ${P2.x} ${P2.y}`} fill="none" stroke={p.brand.text} strokeWidth={16} strokeLinecap="round"
							strokeDasharray={len} strokeDashoffset={len * (1 - t)} style={{filter: `drop-shadow(0 0 12px ${p.brand.accent})`}} />
						{arrive > 0.01 ? (
							<circle cx={P2.x} cy={P2.y} r={30 + arrive * 120} fill="none" stroke={p.brand.text} strokeWidth={8} opacity={Math.max(0, 1 - arrive * 0.9)} />
						) : null}
					</svg>
					{blocks.map((b, i) => (
						<Building key={i} b={b} colors={colors} grow={spring({frame: frame - b.delay, fps, config: {damping: 14, stiffness: 120}})} />
					))}
					{pin(P0.x, P0.y, p.route.from, 4, false)}
					{pin(P2.x, P2.y, p.route.to, 10, true)}
					{/* rider: a glowing marker that always faces the camera */}
					{t > 0 && t < 1 ? (
						<div style={{position: 'absolute', left: rider.x, top: rider.y, width: 0, height: 0, transformStyle: 'preserve-3d', transform: `translateZ(3px) ${billboard}`}}>
							<div style={{position: 'absolute', left: -u * 4, top: -u * 9, width: u * 8, height: u * 8, borderRadius: '50%', background: p.brand.accent,
								border: `${u * 1.1}px solid ${p.brand.text}`, boxSizing: 'border-box', boxShadow: `0 0 ${u * 5}px ${p.brand.accent}, 0 ${u}px ${u * 2}px #0007`}} />
						</div>
					) : null}
				</div>
			</AbsoluteFill>
			<div style={{position: 'absolute', top: safe.top + u, left: safe.left, right: safe.right}}>
				<Text3D text={p.route.caption} at={2} stagger={2} depth={8} depthColor={p.brand.primary} style={{fontSize: u * 8.5, color: p.brand.text}} />
			</div>
		</AbsoluteFill>
	);
};

/* ------------------------------------------------------------------ end */

const End: React.FC<{readonly p: BrandSizzleProps}> = ({p}) => (
	<AbsoluteFill>
		<Background base={p.brand.primary} colorA={p.brand.accent} colorB={p.brand.secondary} intensity={0.5} />
		<Grid3D color="#ffffff" opacity={0.12} horizon={0.6} />
		<EndCard3D brand={p.brand} title={p.endTitle} subtitle={p.endSubtitle} cta={p.cta} credit={p.credit} />
	</AbsoluteFill>
);
