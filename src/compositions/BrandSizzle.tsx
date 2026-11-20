import {Audio} from '@remotion/media';
import {
	AbsoluteFill, Img, Sequence, getStaticFiles, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig,
	type CalculateMetadataFunction,
} from 'remotion';
import {AnimatedText} from '../components/AnimatedText';
import {Background} from '../components/Background';
import {CallToAction} from '../components/CallToAction';
import {Music} from '../components/Music';
import {SIZZLE_BEATS, sizzleBeats, type BrandSizzleProps} from '../schemas/BrandSizzle';
import {FONT_FAMILY} from '../theme/fonts';
import {useUnit} from '../utils/layout';

export {brandSizzleSchema} from '../schemas/BrandSizzle';

const FPS = 30;
const has = (src: string) => src !== '' && getStaticFiles().some((f) => f.name === src);

export const calculateSizzleMetadata: CalculateMetadataFunction<BrandSizzleProps> = ({props}) => ({
	fps: FPS,
	durationInFrames: Math.round((sizzleBeats(props) * 60 * FPS) / props.bpm),
});

/** Beat-synced brand sizzle: word slams → logo statement → UI close-up cards → animated delivery route → end card. */
export const BrandSizzle: React.FC<BrandSizzleProps> = (p) => {
	const beat = (60 * FPS) / p.bpm; // frames per beat (fractional is fine)
	const f = (beats: number) => Math.round(beats * beat);
	const B = SIZZLE_BEATS;
	const tWords = 0;
	const tStatement = p.words.length * B.word;
	const tCards = tStatement + B.statement;
	const tRoute = tCards + p.cards.length * B.card;
	const tEnd = tRoute + B.route;
	return (
		<AbsoluteFill style={{backgroundColor: p.brand.primary}}>
			{p.words.map((w, i) => (
				<Sequence key={`w${i}`} from={f(tWords + i)} durationInFrames={f(1)} name={`Word ${w}`}>
					<WordSlam word={w} index={i} p={p} />
				</Sequence>
			))}
			<Sequence from={f(tStatement)} durationInFrames={f(B.statement)} name="Statement">
				<Statement p={p} />
			</Sequence>
			{p.cards.map((c, i) => (
				<Sequence key={`c${i}`} from={f(tCards + i * B.card)} durationInFrames={f(B.card)} name={`Card ${c.label}`}>
					<UiCard card={c} p={p} index={i} />
				</Sequence>
			))}
			<Sequence from={f(tRoute)} durationInFrames={f(B.route)} name="Route">
				<Route p={p} />
			</Sequence>
			<Sequence from={f(tEnd)} name="End card">
				<End p={p} />
			</Sequence>
			<Music src={p.music} volume={0.55} />
			{p.sfx ? (
				<>
					{p.words.map((_, i) => <Fx key={`fw${i}`} at={f(tWords + i)} name="hit-punch" volume={0.9} />)}
					<Fx at={f(tStatement)} name="impact-boom" volume={0.5} />
					{p.cards.map((_, i) => <Fx key={`fc${i}`} at={f(tCards + i * B.card) - 3} name="swoosh-fast" volume={0.75} />)}
					{p.cards.map((_, i) => <Fx key={`fp${i}`} at={f(tCards + i * B.card) + 6} name="pop-bubble" volume={0.5} />)}
					<Fx at={f(tRoute) - 3} name="whoosh-medium" volume={0.7} />
					<Fx at={f(tRoute + B.route) - 10} name="ding-bell" volume={0.7} />
					<Fx at={f(tEnd)} name="hit-punch" volume={0.9} />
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

const WordSlam: React.FC<{readonly word: string; readonly index: number; readonly p: BrandSizzleProps}> = ({word, index, p}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const u = useUnit();
	const s = spring({frame, fps, config: {damping: 14, stiffness: 260}});
	const schemes = [
		{bg: p.brand.primary, fg: p.brand.text},
		{bg: p.brand.text, fg: p.brand.primary},
		{bg: p.brand.secondary, fg: p.brand.text},
	];
	const c = schemes[index % schemes.length];
	return (
		<AbsoluteFill style={{backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center'}}>
			<div style={{fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: u * 17, color: c.fg, letterSpacing: '-0.03em',
				scale: interpolate(s, [0, 1], [1.6, 1]), opacity: interpolate(s, [0, 0.25], [0, 1], {extrapolateRight: 'clamp'}),
				filter: `blur(${interpolate(s, [0, 1], [10, 0])}px)`}}>
				{word}
			</div>
		</AbsoluteFill>
	);
};

const Logo: React.FC<{readonly p: BrandSizzleProps; readonly size: number; readonly delay?: number}> = ({p, size, delay = 0}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const s = spring({frame: frame - delay, fps, config: {damping: 10, stiffness: 150}});
	if (!has(p.brand.logo)) return null;
	return <Img src={staticFile(p.brand.logo)} style={{width: size, height: size, objectFit: 'contain', scale: interpolate(s, [0, 1], [0.2, 1]),
		rotate: `${interpolate(s, [0, 1], [-25, 0])}deg`}} />;
};

const Statement: React.FC<{readonly p: BrandSizzleProps}> = ({p}) => {
	const u = useUnit();
	return (
		<AbsoluteFill>
			<Background base={p.brand.primary} colorA={p.brand.accent} colorB={p.brand.secondary} intensity={0.5} />
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', gap: u * 4}}>
				<Logo p={p} size={u * 34} />
				<AnimatedText text={p.statement} fontSize={u * 8.5} color={p.brand.text} align="center" delay={4} stagger={2} />
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

const UiCard: React.FC<{readonly card: BrandSizzleProps['cards'][number]; readonly p: BrandSizzleProps; readonly index: number}> = ({card, p, index}) => {
	const frame = useCurrentFrame();
	const {fps, width, durationInFrames} = useVideoConfig();
	const u = useUnit();
	const s = spring({frame, fps, config: {damping: 16, stiffness: 170}});
	const cardW = width * 0.84;
	const imgW = cardW / card.focus.w;
	const imgH = imgW / card.imageAspect;
	const cardH = Math.min(card.focus.h * imgH, u * 120);
	const dir = index % 2 === 0 ? 1 : -1;
	return (
		<AbsoluteFill>
			<Background base={p.brand.primary} colorA={p.brand.accent} colorB={p.brand.secondary} intensity={0.35} />
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', gap: u * 6}}>
				<div style={{width: cardW, height: cardH, borderRadius: u * 4, overflow: 'hidden', background: '#fff',
					boxShadow: `0 ${u * 3}px ${u * 8}px #0005`,
					translate: `${interpolate(s, [0, 1], [dir * width * 0.9, 0])}px 0`,
					rotate: `${interpolate(s, [0, 1], [dir * 9, 0]) + interpolate(frame, [0, durationInFrames], [0, -dir * 1.2])}deg`}}>
					{has(card.image) ? (
						<Img src={staticFile(card.image)} style={{position: 'absolute', width: imgW, height: imgH, maxWidth: 'none',
							left: -card.focus.x * imgW, top: -card.focus.y * imgH,
							scale: interpolate(frame, [0, durationInFrames], [1, 1.06]), transformOrigin: `${(card.focus.x + card.focus.w / 2) * 100}% ${(card.focus.y + card.focus.h / 2) * 100}%`}} />
					) : null}
				</div>
				<AnimatedText text={card.label} fontSize={u * 7.4} color={p.brand.text} align="center" delay={5} stagger={2} />
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

/** Quadratic bezier route from store to door: line draws on, rider dot travels, pins pop. */
const Route: React.FC<{readonly p: BrandSizzleProps}> = ({p}) => {
	const frame = useCurrentFrame();
	const {fps, width, height, durationInFrames} = useVideoConfig();
	const u = useUnit();
	const P0 = {x: width * 0.2, y: height * 0.68};
	const P1 = {x: width * 0.15, y: height * 0.3};
	const P2 = {x: width * 0.8, y: height * 0.42};
	const t = interpolate(frame, [0.3 * fps, durationInFrames - 0.45 * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
		easing: (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2)});
	const pt = (k: number) => ({
		x: (1 - k) ** 2 * P0.x + 2 * (1 - k) * k * P1.x + k * k * P2.x,
		y: (1 - k) ** 2 * P0.y + 2 * (1 - k) * k * P1.y + k * k * P2.y,
	});
	let len = 0;
	for (let i = 1; i <= 60; i++) {
		const a = pt((i - 1) / 60);
		const b = pt(i / 60);
		len += Math.hypot(b.x - a.x, b.y - a.y);
	}
	const rider = pt(t);
	const arrive = spring({frame: frame - (durationInFrames - 0.45 * fps), fps, config: {damping: 9, stiffness: 160}});
	const pin = (x: number, y: number, label: string, delay: number, filled: boolean) => {
		const s = spring({frame: frame - delay, fps, config: {damping: 11}});
		return (
			<div style={{position: 'absolute', left: x, top: y, translate: '-50% -50%', display: 'flex', flexDirection: 'column', alignItems: 'center',
				gap: u * 1.5, scale: interpolate(s, [0, 1], [0, 1])}}>
				<div style={{width: u * 9, height: u * 9, borderRadius: '50%', background: filled ? p.brand.text : p.brand.primary,
					border: `${u * 1.1}px solid ${p.brand.text}`, boxSizing: 'border-box',
					boxShadow: filled ? `0 0 0 ${interpolate(arrive, [0, 1], [0, u * 4])}px ${p.brand.text}44` : 'none'}} />
				<div style={{fontFamily: FONT_FAMILY, fontWeight: 700, fontSize: u * 4.2, color: p.brand.text, whiteSpace: "nowrap"}}>{label}</div>
			</div>
		);
	};
	return (
		<AbsoluteFill>
			<Background base={p.brand.secondary} colorA={p.brand.primary} colorB={p.brand.accent} intensity={0.5} />
			<div style={{position: 'absolute', top: height * 0.12, left: width * 0.08, right: width * 0.08}}>
				<AnimatedText text={p.route.caption} fontSize={u * 8.5} color={p.brand.text} align="center" stagger={2} />
			</div>
			<svg width={width} height={height} style={{position: 'absolute', inset: 0}}>
				<path d={`M ${P0.x} ${P0.y} Q ${P1.x} ${P1.y} ${P2.x} ${P2.y}`} fill="none" stroke={`${p.brand.text}40`} strokeWidth={u * 1.4}
					strokeDasharray={`${u * 2} ${u * 2.4}`} strokeLinecap="round" />
				<path d={`M ${P0.x} ${P0.y} Q ${P1.x} ${P1.y} ${P2.x} ${P2.y}`} fill="none" stroke={p.brand.text} strokeWidth={u * 1.4}
					strokeDasharray={len} strokeDashoffset={len * (1 - t)} strokeLinecap="round" />
			</svg>
			{pin(P0.x, P0.y, p.route.from, 2, false)}
			{pin(P2.x, P2.y, p.route.to, 6, true)}
			<div style={{position: 'absolute', left: rider.x, top: rider.y, translate: '-50% -50%', width: u * 6, height: u * 6, borderRadius: '50%',
				background: p.brand.accent, border: `${u * 0.9}px solid ${p.brand.text}`, boxShadow: `0 0 ${u * 4}px ${p.brand.accent}`,
				opacity: t > 0 && t < 1 ? 1 : 0}} />
		</AbsoluteFill>
	);
};

const End: React.FC<{readonly p: BrandSizzleProps}> = ({p}) => {
	const u = useUnit();
	const {fps} = useVideoConfig();
	return (
		<AbsoluteFill>
			<Background base={p.brand.primary} colorA={p.brand.accent} colorB={p.brand.secondary} intensity={0.5} />
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', gap: u * 3.5}}>
				<Logo p={p} size={u * 32} />
				<AnimatedText text={p.endTitle} fontSize={u * 10} color={p.brand.text} align="center" delay={0.2 * fps} motion="blur" stagger={3} />
				{p.endSubtitle ? <AnimatedText text={p.endSubtitle} fontSize={u * 4.6} color={p.brand.text} weight={600} align="center" delay={0.45 * fps} motion="fade" stagger={1} /> : null}
				{p.cta ? <div style={{marginTop: u * 2}}><CallToAction text={p.cta} color={p.brand.text} textColor={p.brand.primary} fontSize={u * 5.2} delay={0.65 * fps} /></div> : null}
			</AbsoluteFill>
		</AbsoluteFill>
	);
};
