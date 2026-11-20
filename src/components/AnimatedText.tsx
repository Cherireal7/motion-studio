import type {CSSProperties} from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {FONT_FAMILY} from '../theme/fonts';

export type TextMotion = 'rise' | 'fade' | 'pop' | 'blur';

type Props = {
	readonly text: string;
	readonly fontSize: number;
	readonly color: string;
	readonly weight?: 400 | 600 | 800;
	readonly delay?: number; // frames
	readonly stagger?: number; // frames between words
	readonly motion?: TextMotion;
	readonly align?: CSSProperties['textAlign'];
	readonly highlight?: {readonly word: number; readonly color: string};
	readonly style?: CSSProperties;
};

/** Kinetic headline: words enter one by one (works for English, Amharic and mixed lines). */
export const AnimatedText: React.FC<Props> = ({
	text, fontSize, color, weight = 800, delay = 0, stagger = 4, motion = 'rise', align = 'left', highlight, style,
}) => {
	const words = text.split(/\s+/).filter(Boolean);
	return (
		<div
			style={{
				fontFamily: FONT_FAMILY, fontSize, fontWeight: weight, color, lineHeight: 1.12,
				letterSpacing: weight >= 800 ? '-0.02em' : '0', textAlign: align,
				display: 'flex', flexWrap: 'wrap', gap: `0 ${fontSize * 0.28}px`,
				justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
				...style,
			}}
		>
			{words.map((w, i) => (
				<Word key={`${i}-${w}`} word={w} start={delay + i * stagger} motion={motion}
					color={highlight && highlight.word === i ? highlight.color : undefined} />
			))}
		</div>
	);
};

const Word: React.FC<{readonly word: string; readonly start: number; readonly motion: TextMotion; readonly color?: string}> = ({
	word, start, motion, color,
}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const p = spring({frame: frame - start, fps, config: {damping: 200, stiffness: 120}});
	return (
		<span
			style={{
				display: 'inline-block',
				color,
				opacity: interpolate(p, [0, 1], [0, 1]),
				translate: motion === 'rise' ? `0 ${interpolate(p, [0, 1], [0.6, 0])}em` : undefined,
				scale: motion === 'pop' ? interpolate(p, [0, 1], [0.6, 1]) : undefined,
				filter: motion === 'blur' ? `blur(${interpolate(p, [0, 1], [12, 0])}px)` : undefined,
			}}
		>
			{word}
		</span>
	);
};
