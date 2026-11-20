import {Audio} from '@remotion/media';
import {getStaticFiles, interpolate, staticFile, useVideoConfig} from 'remotion';

/** Optional background music from public/ with fade in/out. Missing or empty path = silence. */
export const Music: React.FC<{readonly src: string; readonly volume?: number}> = ({src, volume = 0.8}) => {
	const {durationInFrames, fps} = useVideoConfig();
	if (!src || !getStaticFiles().some((f) => f.name === src)) return null;
	return (
		<Audio
			src={staticFile(src)}
			volume={(f) =>
				volume * interpolate(f, [0, 0.5 * fps, durationInFrames - 1.2 * fps, durationInFrames], [0, 1, 1, 0], {
					extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
				})}
		/>
	);
};
