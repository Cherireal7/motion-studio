import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {z} from 'zod';
import {lowerThirdSchema} from '../schemas/LowerThird';
import {FONT_FAMILY} from '../theme/fonts';
import {useSafeArea, useUnit} from '../utils/layout';


/**
 * TRANSPARENT overlay for DaVinci Resolve / CapCut: name + role that slides in, holds, slides out.
 * Render with ProRes 4444 (alpha): npm run render:overlay
 */
export const LowerThird: React.FC<z.infer<typeof lowerThirdSchema>> = ({title, subtitle, accent, panel, text}) => {
	const frame = useCurrentFrame();
	const {fps, durationInFrames} = useVideoConfig();
	const u = useUnit();
	const s = useSafeArea();
	const inP = spring({frame, fps, config: {damping: 200}});
	const outP = spring({frame: frame - (durationInFrames - 0.8 * fps), fps, config: {damping: 200}});
	const shown = inP - outP;
	return (
		<AbsoluteFill style={{justifyContent: 'flex-end', padding: `0 0 ${s.bottom}px ${s.left}px`}}>
			<div style={{display: 'flex', alignItems: 'stretch', gap: 0, clipPath: `inset(0 ${(1 - shown) * 100}% 0 0)`}}>
				<div style={{width: u * 1.2, background: accent, borderRadius: u * 0.4}} />
				<div style={{background: `${panel}e6`, padding: `${u * 1.8}px ${u * 3}px`, borderRadius: `0 ${u}px ${u}px 0`,
					display: 'flex', flexDirection: 'column', gap: u * 0.6}}>
					<div style={{fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: u * 5, color: text,
						translate: `${interpolate(shown, [0, 1], [-u * 6, 0])}px 0`}}>{title}</div>
					{subtitle ? <div style={{fontFamily: FONT_FAMILY, fontWeight: 400, fontSize: u * 3.2, color: `${text}cc`,
						opacity: interpolate(frame, [0.3 * fps, 0.7 * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}) * shown}}>{subtitle}</div> : null}
				</div>
			</div>
		</AbsoluteFill>
	);
};

export {lowerThirdSchema};
