import {AbsoluteFill, Sequence, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {z} from 'zod';
import {kineticTextSchema} from '../schemas/KineticText';
import {AnimatedText, type TextMotion} from '../components/AnimatedText';
import {Music} from '../components/Music';
import {Scene} from '../components/Scene';
import {fitFontSize, useUnit, useVideoWidthInner} from '../utils/layout';


const MOTIONS: TextMotion[] = ['rise', 'pop', 'blur', 'rise', 'pop', 'blur', 'rise', 'pop'];

/** Text-led social video: one punchy line at a time, alternating motion and background color. */
export const KineticText: React.FC<z.infer<typeof kineticTextSchema>> = ({brand, lines, secondsPerLine, music}) => {
	const {fps} = useVideoConfig();
	const per = Math.round(secondsPerLine * fps);
	const bgs = [brand.background, brand.primary, brand.secondary];
	return (
		<AbsoluteFill style={{backgroundColor: brand.background}}>
			{lines.map((line, i) => (
				<Sequence key={`${i}-${line}`} from={i * per} durationInFrames={per} name={`Line ${i + 1}`}>
					<Line text={line} motion={MOTIONS[i % MOTIONS.length]} bg={bgs[i % bgs.length]}
						color={i % 3 === 1 ? brand.background : brand.text} accent={brand.accent} />
				</Sequence>
			))}
			<Music src={music} />
		</AbsoluteFill>
	);
};

const Line: React.FC<{readonly text: string; readonly motion: TextMotion; readonly bg: string; readonly color: string; readonly accent: string}> = ({
	text, motion, bg, color, accent,
}) => {
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	const u = useUnit();
	const inner = useVideoWidthInner();
	const words = text.split(/\s+/).length;
	return (
		<AbsoluteFill style={{backgroundColor: bg, scale: interpolate(frame, [0, durationInFrames], [1, 1.06])}}>
			<Scene style={{justifyContent: 'center', alignItems: 'center'}}>
				<AnimatedText text={text} fontSize={fitFontSize(text, inner, 3, u * 13)} color={color} align="center" motion={motion}
					stagger={Math.max(2, Math.round(10 / words))} highlight={{word: words - 1, color: accent}} />
			</Scene>
		</AbsoluteFill>
	);
};

export {kineticTextSchema};
