import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {AnimatedText} from '../components/AnimatedText';
import {Background} from '../components/Background';
import {BRANDS} from '../theme/brand';

/** Phase 1 acceptance: a 5-second render with English + Amharic text. */
export const SmokeTest: React.FC = () => {
	const frame = useCurrentFrame();
	const {fps, width} = useVideoConfig();
	const b = BRANDS.studio;
	return (
		<AbsoluteFill>
			<Background base={b.background} colorA={b.primary} colorB={b.accent} />
			<AbsoluteFill style={{justifyContent: 'center', padding: width * 0.08, gap: width * 0.04}}>
				<AnimatedText text="Motion Studio is ready" fontSize={width * 0.09} color={b.text} />
				<AnimatedText text="ሞሽን ስቱዲዮ ዝግጁ ነው" fontSize={width * 0.075} color={b.accent} delay={fps} />
				<div style={{height: 8, borderRadius: 4, background: b.primary,
					width: `${interpolate(frame, [0, 5 * fps - 1], [0, 100], {extrapolateRight: 'clamp'})}%`}} />
			</AbsoluteFill>
		</AbsoluteFill>
	);
};
