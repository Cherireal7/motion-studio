import type {ReactNode} from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

/** A clean phone frame (no brand marks) that slides up with a slight tilt. Put any screen inside. */
export const PhoneMockup: React.FC<{readonly height: number; readonly delay?: number; readonly children: ReactNode}> = ({
	height, delay = 0, children,
}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const p = spring({frame: frame - delay, fps, config: {damping: 200}});
	const width = height * 0.49;
	const bezel = height * 0.018;
	return (
		<div
			style={{
				width, height, borderRadius: height * 0.075, background: '#0b0b0f', padding: bezel, boxSizing: 'border-box',
				boxShadow: `0 ${height * 0.04}px ${height * 0.1}px #00000088, inset 0 0 0 2px #2a2a33`,
				translate: `0 ${interpolate(p, [0, 1], [height * 0.4, 0])}px`,
				rotate: `${interpolate(p, [0, 1], [8, 0])}deg`, opacity: interpolate(p, [0, 0.2], [0, 1], {extrapolateRight: 'clamp'}),
			}}
		>
			<div style={{position: 'relative', width: '100%', height: '100%', borderRadius: height * 0.06, overflow: 'hidden', background: '#111'}}>
				{children}
				<div style={{position: 'absolute', top: bezel, left: '50%', translate: '-50% 0', width: width * 0.28, height: height * 0.022,
					borderRadius: 99, background: '#000'}} />
			</div>
		</div>
	);
};
