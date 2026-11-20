import {linearTiming, TransitionSeries} from '@remotion/transitions';
import {slide} from '@remotion/transitions/slide';
import {AbsoluteFill, Sequence, useVideoConfig} from 'remotion';
import {z} from 'zod';
import {appShowcaseSchema} from '../schemas/AppShowcase';
import {AnimatedText} from '../components/AnimatedText';
import {Background} from '../components/Background';
import {CallToAction} from '../components/CallToAction';
import {ImageReveal} from '../components/ImageReveal';
import {LogoMark} from '../components/LogoMark';
import {Music} from '../components/Music';
import {PhoneMockup} from '../components/PhoneMockup';
import {Scene} from '../components/Scene';
import {useFormat, useUnit} from '../utils/layout';


type Props = z.infer<typeof appShowcaseSchema>;

/** App walkthrough: headline, phone with screens sliding + captions, logo + CTA. Duration follows the screen count. */
export const AppShowcase: React.FC<Props> = (p) => {
	const {fps, durationInFrames} = useVideoConfig();
	const u = useUnit();
	const f = useFormat();
	const intro = Math.round(2.5 * fps);
	const outro = Math.round(3 * fps);
	const per = Math.round((durationInFrames - intro - outro) / p.screens.length);
	const phoneH = f === 'landscape' ? u * 82 : u * 120;
	return (
		<>
			<Background base={p.brand.background} colorA={p.brand.primary} colorB={p.brand.accent} />
			<Sequence durationInFrames={intro} name="Headline">
				<Scene style={{justifyContent: 'center'}}>
					<AnimatedText text={p.headline} fontSize={u * 10} color={p.brand.text} />
				</Scene>
			</Sequence>
			<Sequence from={intro} durationInFrames={per * p.screens.length} name="Screens">
				<Scene style={{flexDirection: f === 'landscape' ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: u * 5}}>
					<PhoneMockup height={phoneH}>
						<TransitionSeries>
							{p.screens.flatMap((s, i) => [
								...(i > 0 ? [<TransitionSeries.Transition key={`t${i}`} presentation={slide({direction: 'from-right'})} timing={linearTiming({durationInFrames: 10})} />] : []),
								<TransitionSeries.Sequence key={`s${i}`} durationInFrames={per + (i > 0 ? 10 : 0)}>
									<ImageReveal src={s.image} accent={p.brand.primary} radius={0} direction="center" label={`Screen ${i + 1}`}
										style={{width: '100%', height: '100%'}} />
								</TransitionSeries.Sequence>,
							])}
						</TransitionSeries>
					</PhoneMockup>
					<div style={{position: 'relative', width: f === 'landscape' ? '40%' : '100%', height: u * 22}}>
						{p.screens.map((s, i) => (
							<Sequence key={s.caption} from={i * per} durationInFrames={per} layout="none">
								<AbsoluteFill>
									<AnimatedText text={s.caption} fontSize={u * 6} color={p.brand.text} weight={600} align={f === 'landscape' ? 'left' : 'center'} />
								</AbsoluteFill>
							</Sequence>
						))}
					</div>
				</Scene>
			</Sequence>
			<Sequence from={intro + per * p.screens.length} name="CTA">
				<Scene style={{alignItems: 'center', justifyContent: 'center', gap: u * 5}}>
					<LogoMark brand={p.brand} size={u * 24} />
					<CallToAction text={p.cta} color={p.brand.accent} textColor={p.brand.background} fontSize={u * 5.5} delay={0.6 * fps} />
					{p.ctaDetail ? <AnimatedText text={p.ctaDetail} fontSize={u * 4} color={p.brand.text} weight={400} align="center" delay={fps} motion="fade" /> : null}
				</Scene>
			</Sequence>
			<Music src={p.music} />
		</>
	);
};

export {appShowcaseSchema};
