import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';

type Props = {
	readonly base: string;
	readonly colorA: string;
	readonly colorB: string;
	readonly intensity?: number; // 0..1
};

/** Slow drifting light blobs over a solid base: a calm, premium motion background. */
export const Background: React.FC<Props> = ({base, colorA, colorB, intensity = 0.55}) => {
	const frame = useCurrentFrame();
	const {width, height, fps} = useVideoConfig();
	const t = frame / fps;
	const size = Math.max(width, height) * 0.9;
	const blob = (color: string, x: number, y: number) => (
		<div
			style={{
				position: 'absolute', width: size, height: size, left: x - size / 2, top: y - size / 2,
				borderRadius: '50%', background: `radial-gradient(circle, ${color} 0%, transparent 62%)`,
				opacity: intensity, filter: 'blur(40px)',
			}}
		/>
	);
	return (
		<AbsoluteFill style={{backgroundColor: base, overflow: 'hidden'}}>
			{blob(colorA, width * (0.2 + 0.1 * Math.sin(t * 0.6)), height * (0.25 + 0.08 * Math.cos(t * 0.5)))}
			{blob(colorB, width * (0.85 + 0.08 * Math.cos(t * 0.45)), height * (0.8 + 0.06 * Math.sin(t * 0.7)))}
		</AbsoluteFill>
	);
};
