import {linearTiming, TransitionSeries} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {slide} from '@remotion/transitions/slide';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {z} from 'zod';
import {productPromoSchema} from '../schemas/ProductPromo';
import {AnimatedText} from '../components/AnimatedText';
import {Background} from '../components/Background';
import {CallToAction} from '../components/CallToAction';
import {ImageReveal} from '../components/ImageReveal';
import {LogoMark} from '../components/LogoMark';
import {Music} from '../components/Music';
import {Scene} from '../components/Scene';
import type {Brand} from '../theme/brand';
import {FONT_FAMILY} from '../theme/fonts';
import {fitFontSize, useFormat, useUnit, useVideoWidthInner} from '../utils/layout';


type Props = z.infer<typeof productPromoSchema>;

const T = 10; // transition length in frames

export const ProductPromo: React.FC<Props> = (p) => {
	const {fps} = useVideoConfig();
	return (
		<>
			<Background base={p.brand.background} colorA={p.brand.primary} colorB={p.brand.accent} />
			<TransitionSeries>
				<TransitionSeries.Sequence name="Hook" durationInFrames={Math.round(3.3 * fps)}>
					<Hook brand={p.brand} text={p.hook} />
				</TransitionSeries.Sequence>
				<TransitionSeries.Transition presentation={slide({direction: 'from-bottom'})} timing={linearTiming({durationInFrames: T})} />
				<TransitionSeries.Sequence name="Product" durationInFrames={Math.round(4.8 * fps)}>
					<Product p={p} />
				</TransitionSeries.Sequence>
				<TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: T})} />
				<TransitionSeries.Sequence name="Features" durationInFrames={Math.round(4.3 * fps)}>
					<Features brand={p.brand} features={p.features} />
				</TransitionSeries.Sequence>
				<TransitionSeries.Transition presentation={slide({direction: 'from-right'})} timing={linearTiming({durationInFrames: T})} />
				{/* 3.3 + 4.8 + 4.3 + 3.6 s minus 3 transitions of 10 frames = 15.0 s at 30 fps */}
				<TransitionSeries.Sequence name="CTA" durationInFrames={Math.round(3.6 * fps)}>
					<Cta p={p} />
				</TransitionSeries.Sequence>
			</TransitionSeries>
			<Music src={p.music} />
		</>
	);
};

const Hook: React.FC<{readonly brand: Brand; readonly text: string}> = ({brand, text}) => {
	const u = useUnit();
	const inner = useVideoWidthInner();
	const size = fitFontSize(text, inner, 3, u * 11);
	return (
		<Scene style={{justifyContent: 'center'}}>
			<AnimatedText text={text} fontSize={size} color={brand.text} motion="rise" stagger={3}
				highlight={{word: text.split(/\s+/).length - 1, color: brand.accent}} />
		</Scene>
	);
};

const Product: React.FC<{readonly p: Props}> = ({p}) => {
	const u = useUnit();
	const f = useFormat();
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const tag = spring({frame: frame - 0.9 * fps, fps, config: {damping: 11, stiffness: 150}});
	const image = (
		<ImageReveal src={p.productImage} accent={p.brand.primary} label="Product image"
			style={f === 'landscape' ? {width: '48%', height: '100%'} : {width: '100%', height: f === 'vertical' ? '58%' : '55%'}} />
	);
	const info = (
		<div style={{display: 'flex', flexDirection: 'column', gap: u * 3, flex: 1, justifyContent: 'center'}}>
			<AnimatedText text={p.productName} fontSize={u * 8} color={p.brand.text} delay={0.4 * fps} />
			{p.price ? (
				<div style={{alignSelf: 'flex-start', fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: u * 6, color: p.brand.background,
					background: p.brand.accent, padding: `${u}px ${u * 3}px`, borderRadius: u * 2,
					scale: interpolate(tag, [0, 1], [0, 1]), rotate: `${interpolate(tag, [0, 1], [-12, -3])}deg`}}>
					{p.price}
				</div>
			) : null}
		</div>
	);
	return (
		<Scene style={{flexDirection: f === 'landscape' ? 'row' : 'column', gap: u * 4}}>
			{image}
			{info}
		</Scene>
	);
};

const Features: React.FC<{readonly brand: Brand; readonly features: readonly string[]}> = ({brand, features}) => {
	const u = useUnit();
	const {fps} = useVideoConfig();
	return (
		<Scene style={{justifyContent: 'center', gap: u * 5}}>
			{features.map((t, i) => (
				<FeatureRow key={t} text={t} brand={brand} delay={Math.round(0.25 * fps + i * 0.7 * fps)} size={u * 6.5} />
			))}
		</Scene>
	);
};

const FeatureRow: React.FC<{readonly text: string; readonly brand: Brand; readonly delay: number; readonly size: number}> = ({
	text, brand, delay, size,
}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const p = spring({frame: frame - delay, fps, config: {damping: 14, stiffness: 160}});
	return (
		<div style={{display: 'flex', alignItems: 'center', gap: size * 0.6}}>
			<div style={{width: size * 1.2, height: size * 1.2, flexShrink: 0, borderRadius: '50%', background: brand.primary,
				display: 'flex', alignItems: 'center', justifyContent: 'center', color: brand.text, fontSize: size * 0.7,
				fontWeight: 800, fontFamily: FONT_FAMILY, scale: interpolate(p, [0, 1], [0, 1])}}>
				✓
			</div>
			<AnimatedText text={text} fontSize={size} color={brand.text} weight={600} delay={delay + 3} stagger={2} motion="fade" />
		</div>
	);
};

const Cta: React.FC<{readonly p: Props}> = ({p}) => {
	const u = useUnit();
	const {fps} = useVideoConfig();
	return (
		<Scene style={{alignItems: 'center', justifyContent: 'center', gap: u * 5}}>
			<LogoMark brand={p.brand} size={u * 26} />
			<AnimatedText text={p.brand.name} fontSize={u * 7} color={p.brand.text} align="center" delay={0.4 * fps} />
			<CallToAction text={p.cta} color={p.brand.accent} textColor={p.brand.background} fontSize={u * 5.5} delay={0.9 * fps} />
			{p.ctaDetail ? (
				<AnimatedText text={p.ctaDetail} fontSize={u * 4} color={`${p.brand.text}cc`} weight={400} align="center"
					delay={1.3 * fps} motion="fade" />
			) : null}
		</Scene>
	);
};

export {productPromoSchema};
