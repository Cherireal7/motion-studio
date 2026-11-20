import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {FONT_FAMILY} from '../theme/fonts';

/** Pill button that pops in, then breathes gently to draw the eye. */
export const CallToAction: React.FC<{
	readonly text: string; readonly color: string; readonly textColor: string; readonly fontSize: number; readonly delay?: number;
}> = ({text, color, textColor, fontSize, delay = 0}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const p = spring({frame: frame - delay, fps, config: {damping: 10, stiffness: 160}});
	const breathe = 1 + 0.03 * Math.sin(Math.max(0, frame - delay - fps) / fps * Math.PI * 1.6);
	return (
		<div
			style={{
				display: 'inline-block', background: color, color: textColor, fontFamily: FONT_FAMILY, fontWeight: 800,
				fontSize, padding: `${fontSize * 0.55}px ${fontSize * 1.2}px`, borderRadius: 999,
				boxShadow: `0 ${fontSize * 0.4}px ${fontSize * 1.2}px ${color}66`,
				scale: interpolate(p, [0, 1], [0.4, 1]) * breathe, opacity: interpolate(p, [0, 0.3], [0, 1], {extrapolateRight: 'clamp'}),
			}}
		>
			{text}
		</div>
	);
};
