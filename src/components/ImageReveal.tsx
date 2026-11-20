import type {CSSProperties} from 'react';
import {Img, getStaticFiles, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {FONT_FAMILY} from '../theme/fonts';

type Props = {
	readonly src: string; // path in public/ ('' = placeholder)
	readonly delay?: number;
	readonly radius?: number;
	readonly direction?: 'up' | 'left' | 'center';
	readonly accent: string;
	readonly label?: string;
	readonly style?: CSSProperties;
};

const exists = (src: string) => src !== '' && getStaticFiles().some((f) => f.name === src);

/** Image with a mask wipe + slow push-in. Missing images render a labeled placeholder instead of failing. */
export const ImageReveal: React.FC<Props> = ({src, delay = 0, radius = 32, direction = 'up', accent, label = 'Your image', style}) => {
	const frame = useCurrentFrame();
	const {fps, durationInFrames} = useVideoConfig();
	const p = spring({frame: frame - delay, fps, config: {damping: 200}, durationInFrames: Math.round(0.9 * fps)});
	const hidden = (1 - p) * 100;
	const clip = direction === 'up' ? `inset(${hidden}% 0 0 0 round ${radius}px)`
		: direction === 'left' ? `inset(0 ${hidden}% 0 0 round ${radius}px)`
		: `inset(${hidden / 2}% ${hidden / 2}% ${hidden / 2}% ${hidden / 2}% round ${radius}px)`;
	const push = interpolate(frame, [delay, durationInFrames], [1.12, 1.0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	return (
		<div style={{position: 'relative', overflow: 'hidden', borderRadius: radius, clipPath: clip, ...style}}>
			{exists(src) ? (
				<Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', scale: push}} />
			) : (
				<div
					style={{
						width: '100%', height: '100%', scale: push,
						background: `linear-gradient(135deg, ${accent}55, ${accent}11)`,
						display: 'flex', alignItems: 'center', justifyContent: 'center',
						fontFamily: FONT_FAMILY, color: '#ffffffaa', fontSize: 28, fontWeight: 600,
						border: `2px dashed ${accent}88`, borderRadius: radius, boxSizing: 'border-box',
					}}
				>
					{label}
				</div>
			)}
		</div>
	);
};
