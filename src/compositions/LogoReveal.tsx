import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {z} from 'zod';
import {logoRevealSchema} from '../schemas/LogoReveal';
import {AnimatedText} from '../components/AnimatedText';
import {Background} from '../components/Background';
import {LogoMark} from '../components/LogoMark';
import {Music} from '../components/Music';
import {useUnit} from '../utils/layout';


/** 5 s brand intro: ring draws, mark pops, name rises, tagline fades, light sweep across. */
export const LogoReveal: React.FC<z.infer<typeof logoRevealSchema>> = ({brand, tagline, music}) => {
	const u = useUnit();
	const {fps} = useVideoConfig();
	return (
		<AbsoluteFill>
			<Background base={brand.background} colorA={brand.primary} colorB={brand.secondary} intensity={0.45} />
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', gap: u * 5}}>
				<LogoMark brand={brand} size={u * 34} delay={0.2 * fps} />
				<AnimatedText text={brand.name} fontSize={u * 9} color={brand.text} align="center" delay={1.1 * fps} motion="blur" stagger={3} />
				{tagline ? <AnimatedText text={tagline} fontSize={u * 4.2} color={brand.accent} weight={600} align="center" delay={1.8 * fps} motion="fade" /> : null}
			</AbsoluteFill>
			<Sweep color={brand.text} />
			<Music src={music} />
		</AbsoluteFill>
	);
};

const Sweep: React.FC<{readonly color: string}> = ({color}) => {
	const frame = useCurrentFrame();
	const {fps, width} = useVideoConfig();
	return (
		<AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'overlay'}}>
			<div style={{position: 'absolute', top: '-20%', bottom: '-20%', width: width * 0.25, rotate: '18deg',
				background: `linear-gradient(90deg, transparent, ${color}55, transparent)`,
				left: interpolate(frame, [2.2 * fps, 3.4 * fps], [-0.4 * width, 1.2 * width], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}} />
		</AbsoluteFill>
	);
};

export {logoRevealSchema};
