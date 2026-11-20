import {Audio, Video} from '@remotion/media';
import {linearTiming, TransitionSeries} from '@remotion/transitions';
import {slide} from '@remotion/transitions/slide';
import {
	AbsoluteFill, Img, Sequence, getStaticFiles, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig,
	type CalculateMetadataFunction,
} from 'remotion';
import {AnimatedText} from '../components/AnimatedText';
import {Background} from '../components/Background';
import {CallToAction} from '../components/CallToAction';
import {ImageReveal} from '../components/ImageReveal';
import {Music} from '../components/Music';
import {PhoneMockup} from '../components/PhoneMockup';
import {FLOW_TIMING, type AppFlowPromoProps} from '../schemas/AppFlowPromo';
import {FONT_FAMILY} from '../theme/fonts';
import {useUnit} from '../utils/layout';

export {appFlowPromoSchema} from '../schemas/AppFlowPromo';

const has = (src: string) => src !== '' && getStaticFiles().some((f) => f.name === src);

export const calculateAppFlowMetadata: CalculateMetadataFunction<AppFlowPromoProps> = ({props}) => {
	const fps = 30;
	const T = FLOW_TIMING;
	return {fps, durationInFrames: Math.round((props.openerSeconds + props.screens.length * T.perScreen + T.end) * fps)};
};

/** App update promo: opener → real app screens in a phone with taps + captions → logo end card, with SFX. */
export const AppFlowPromo: React.FC<AppFlowPromoProps> = (p) => {
	const {fps} = useVideoConfig();
	const opener = Math.round(p.openerSeconds * fps);
	const per = Math.round(FLOW_TIMING.perScreen * fps);
	const flow = per * p.screens.length;
	return (
		<AbsoluteFill style={{backgroundColor: p.brand.background}}>
			<Sequence durationInFrames={opener} name="Opener">
				<Opener p={p} />
			</Sequence>
			<Sequence from={opener} durationInFrames={flow} name="Flow">
				<Flow p={p} per={per} />
			</Sequence>
			<Sequence from={opener + flow} name="End card">
				<EndCard p={p} />
			</Sequence>
			<Music src={p.music} volume={0.45} />
			{p.sfx ? <Sfx p={p} opener={opener} per={per} flow={flow} /> : null}
		</AbsoluteFill>
	);
};

const Opener: React.FC<{readonly p: AppFlowPromoProps}> = ({p}) => {
	const u = useUnit();
	const frame = useCurrentFrame();
	const {fps, durationInFrames} = useVideoConfig();
	const useVideo = has(p.opener);
	return (
		<AbsoluteFill>
			{useVideo ? (
				<>
					<Video src={staticFile(p.opener)} muted style={{width: '100%', height: '100%', objectFit: 'cover',
						scale: interpolate(frame, [0, durationInFrames], [1.08, 1])}} />
					<AbsoluteFill style={{background: `linear-gradient(180deg, transparent 35%, ${p.brand.primary}ee 100%)`}} />
				</>
			) : (
				<>
					<Background base={p.brand.primary} colorA={p.brand.accent} colorB={p.brand.secondary} intensity={0.5} />
					<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
						<BrandLogo p={p} size={u * 30} delay={0} />
					</AbsoluteFill>
				</>
			)}
			<AbsoluteFill style={{justifyContent: 'flex-end', padding: `0 ${u * 8}px ${u * 34}px`, gap: u * 2}}>
				<AnimatedText text={p.hook} fontSize={u * 12} color={p.brand.text} delay={0.15 * fps} stagger={4} />
				{p.hookSub ? <AnimatedText text={p.hookSub} fontSize={u * 4.6} color={p.brand.text} weight={600} delay={0.5 * fps} motion="fade" stagger={1} /> : null}
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

const Flow: React.FC<{readonly p: AppFlowPromoProps; readonly per: number}> = ({p, per}) => {
	const u = useUnit();
	const T = Math.round(FLOW_TIMING.transition * 30);
	return (
		<AbsoluteFill>
			<Background base={p.brand.primary} colorA={p.brand.accent} colorB={p.brand.secondary} intensity={0.35} />
			{/* caption */}
			<div style={{position: 'absolute', top: u * 22, left: u * 7, right: u * 7, height: u * 26}}>
				{p.screens.map((s, i) => (
					<Sequence key={`${i}-${s.caption}`} from={i * per} durationInFrames={per} layout="none">
						<AbsoluteFill>
							<AnimatedText text={s.caption} fontSize={u * 8.4} color={p.brand.text} align="center" stagger={2} />
						</AbsoluteFill>
					</Sequence>
				))}
			</div>
			{/* phone with screens */}
			<AbsoluteFill style={{alignItems: "center", top: u * 47}}>
				<PhoneMockup height={u * 108}>
					<TransitionSeries>
						{p.screens.flatMap((s, i) => [
							...(i > 0 ? [<TransitionSeries.Transition key={`t${i}`} presentation={slide({direction: 'from-right'})} timing={linearTiming({durationInFrames: T})} />] : []),
							<TransitionSeries.Sequence
								key={`s${i}`}
								durationInFrames={per + (i > 0 ? T : 0)}
								name={`Screen ${i + 1}`}
								style={{
									scale: 1.012
								}}
							>
								<Screen image={s.image} tap={s.tap} per={per} accent={p.brand.primary} offset={i > 0 ? T : 0} />
							</TransitionSeries.Sequence>,
						])}
					</TransitionSeries>
				</PhoneMockup>
			</AbsoluteFill>
			{/* step dots */}
			<Dots count={p.screens.length} per={per} color={p.brand.text} />
		</AbsoluteFill>
	);
};

const Screen: React.FC<{readonly image: string; readonly tap: {x: number; y: number} | null; readonly per: number; readonly accent: string; readonly offset: number}> = ({
	image, tap, per, accent, offset,
}) => {
	const frame = useCurrentFrame() - offset; // local time inside this screen's own slot
	const tapAt = per - 16;
	const t = frame - tapAt;
	return (
		<AbsoluteFill style={{backgroundColor: '#fff'}}>
			{has(image) ? (
				<Img src={staticFile(image)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top'}} />
			) : (
				<ImageReveal src={image} accent={accent} radius={0} style={{width: '100%', height: '100%'}} />
			)}
			{tap && t > -6 ? (
				<div style={{position: 'absolute', left: `${tap.x * 100}%`, top: `${tap.y * 100}%`, translate: '-50% -50%', pointerEvents: 'none'}}>
					{/* finger dot */}
					<div style={{position: 'absolute', width: 64, height: 64, left: -32, top: -32, borderRadius: '50%',
						background: '#ffffffcc', border: '3px solid #00000022', boxShadow: '0 6px 18px #0004',
						scale: interpolate(t, [-6, 0, 4, 10], [1.3, 0.85, 1, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
						opacity: interpolate(t, [-6, -2, 12, 16], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}} />
					{/* ripple */}
					<div style={{position: 'absolute', width: 64, height: 64, left: -32, top: -32, borderRadius: '50%', border: `4px solid ${accent}`,
						scale: interpolate(t, [0, 12], [0.6, 2.6], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
						opacity: interpolate(t, [0, 12], [0.9, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}} />
				</div>
			) : null}
		</AbsoluteFill>
	);
};

const Dots: React.FC<{readonly count: number; readonly per: number; readonly color: string}> = ({count, per, color}) => {
	const frame = useCurrentFrame();
	const u = useUnit();
	const active = Math.min(count - 1, Math.floor(frame / per));
	return (
		<AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: u * 6}}>
			<div style={{display: 'flex', gap: u * 1.6}}>
				{Array.from({length: count}, (_, i) => (
					<div key={i} style={{height: u * 1.6, borderRadius: 99, background: color, opacity: i === active ? 1 : 0.4,
						width: i === active ? u * 6 : u * 1.6}} />
				))}
			</div>
		</AbsoluteFill>
	);
};

const BrandLogo: React.FC<{readonly p: AppFlowPromoProps; readonly size: number; readonly delay: number}> = ({p, size, delay}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const pop = spring({frame: frame - delay, fps, config: {damping: 11, stiffness: 140}});
	if (!has(p.brand.logo)) return null;
	return (
		<Img src={staticFile(p.brand.logo)} style={{width: size, height: size, objectFit: 'contain',
			scale: interpolate(pop, [0, 1], [0.3, 1]), opacity: interpolate(pop, [0, 0.4], [0, 1], {extrapolateRight: 'clamp'})}} />
	);
};

const EndCard: React.FC<{readonly p: AppFlowPromoProps}> = ({p}) => {
	const u = useUnit();
	const {fps} = useVideoConfig();
	return (
		<AbsoluteFill>
			<Background base={p.brand.primary} colorA={p.brand.accent} colorB={p.brand.secondary} intensity={0.45} />
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', gap: u * 3.5}}>
				<BrandLogo p={p} size={u * 34} delay={0} />
				<AnimatedText text={p.endTitle} fontSize={u * 10} color={p.brand.text} align="center" delay={0.25 * fps} motion="blur" stagger={3} />
				{p.endSubtitle ? <AnimatedText text={p.endSubtitle} fontSize={u * 4.4} color={p.brand.text} weight={600} align="center" delay={0.5 * fps} motion="fade" stagger={1} /> : null}
				{p.cta ? <div style={{marginTop: u * 2}}><CallToAction text={p.cta} color={p.brand.text} textColor={p.brand.primary} fontSize={u * 5.2} delay={0.7 * fps} /></div> : null}
			</AbsoluteFill>
			<AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: u * 8, fontFamily: FONT_FAMILY,
				color: `${p.brand.text}cc`, fontSize: u * 3}}>
				{p.brand.name}
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

/** Sound design: swell into the flow, whoosh per screen change, click per tap, ding on the last screen, hit on the logo. */
const Sfx: React.FC<{readonly p: AppFlowPromoProps; readonly opener: number; readonly per: number; readonly flow: number}> = ({p, opener, per, flow}) => {
	const fx = (name: string) => `audio/sfx/${name}.wav`;
	const at = (from: number, name: string, volume: number, key: string) =>
		has(fx(name)) ? (
			<Sequence key={key} from={Math.max(0, Math.round(from))} name={`SFX ${name}`} layout="none">
				<Audio src={staticFile(fx(name))} volume={volume} />
			</Sequence>
		) : null;
	const T = Math.round(FLOW_TIMING.transition * 30);
	const n = p.screens.length;
	return (
		<>
			{at(opener - 48, 'reverse-swell', 0.6, 'swell')}
			{at(opener - 4, 'whoosh-medium', 0.8, 'in')}
			{p.screens.map((s, i) => (
				<Sequence key={`fx${i}`} layout="none">
					{s.tap ? at(opener + i * per + (per - 16) + (i > 0 ? 0 : 0), 'click-ui', 0.9, `tap${i}`) : null}
					{i > 0 ? at(opener + i * per - T, 'swoosh-fast', 0.7, `sw${i}`) : null}
				</Sequence>
			))}
			{at(opener + (n - 1) * per + 4, 'ding-bell', 0.7, 'ding')}
			{at(opener + flow - 4, 'whoosh-medium', 0.7, 'out')}
			{at(opener + flow + 2, 'hit-punch', 0.8, 'hit')}
		</>
	);
};
