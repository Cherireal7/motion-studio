import type {CSSProperties} from 'react';
import {interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {FONT_FAMILY} from '../theme/fonts';
import {resolveTextStyle, type TextMotion} from '../theme/textStyles';
import {OutlineFilter} from './StyledText';

export type {TextMotion};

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
	/** Named look from theme/textStyles (e.g. 'outline', 'neon'). Omit for the classic Inter headline. */
	readonly textStyle?: string;
	/** Typeface id from theme/typefaces; overrides the look's own typeface. */
	readonly typeface?: string;
	/** Second colour used by looks (gradient end, glow, box). */
	readonly accent?: string;
};

const LETTER_MOTIONS: readonly TextMotion[] = ['letters', 'wave', 'typewriter'];
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/**
 * Kinetic headline: words (or letters) enter one by one. Works for English, Amharic and mixed lines.
 * `motion` picks the entrance, `textStyle` + `typeface` pick the look.
 */
export const AnimatedText: React.FC<Props> = ({
	text, fontSize, color, weight = 800, delay = 0, stagger = 4, motion = 'rise', align = 'left', highlight, style,
	textStyle, typeface, accent,
}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const words = text.split(/\s+/).filter(Boolean);
	const look = textStyle || typeface ? resolveTextStyle(textStyle, {color, accent: accent ?? color, fontSize, typeface}) : null;
	const base: CSSProperties = look
		? look.container
		: {fontFamily: FONT_FAMILY, fontSize, fontWeight: weight, color, lineHeight: 1.12, letterSpacing: weight >= 800 ? '-0.02em' : '0'};
	// 'tracking': the whole line starts widely spaced and tightens.
	const track = motion === 'tracking' ? 1 - spring({frame: frame - delay, fps, config: {damping: 200, stiffness: 70}}) : 0;
	const letterSpacing = track > 0.001 ? `calc(${base.letterSpacing ?? '0em'} + ${(track * 0.45).toFixed(4)}em)` : base.letterSpacing;
	const perLetter = LETTER_MOTIONS.includes(motion);
	const letterStep = motion === 'typewriter' ? Math.max(1, stagger / 2) : Math.max(1, stagger / 3);
	let charIndex = 0;

	const line = (
		<div
			style={{
				...base, letterSpacing, textAlign: align,
				display: 'flex', flexWrap: 'wrap', gap: `0 ${fontSize * 0.28}px`,
				justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
				...(look?.box ? {} : style),
			}}
		>
			<OutlineFilter outline={look?.outline} />
			{words.map((w, i) => {
				const wordColor = highlight && highlight.word === i ? highlight.color : undefined;
				if (!perLetter) {
					return (
						<Unit key={`${i}-${w}`} start={delay + i * stagger} motion={motion} index={i} color={wordColor} unitStyle={look?.unit}>
							{w}
						</Unit>
					);
				}
				return (
					<span key={`${i}-${w}`} style={{display: 'inline-block', whiteSpace: 'nowrap'}}>
						{Array.from(w).map((ch, k) => {
							const idx = charIndex++;
							return (
								<Unit key={k} start={delay + idx * letterStep} motion={motion} index={idx} color={wordColor} unitStyle={look?.unit}>
									{ch}
								</Unit>
							);
						})}
					</span>
				);
			})}
		</div>
	);
	if (!look?.box) return line;
	const boxIn = spring({frame: frame - delay, fps, config: {damping: 16, stiffness: 180}});
	return (
		<div style={{display: 'flex', justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start', ...style}}>
			<div style={{...look.box, scale: interpolate(boxIn, [0, 1], [0.7, 1]), opacity: interpolate(boxIn, [0, 0.4], [0, 1], clamp)}}>{line}</div>
		</div>
	);
};

const Unit: React.FC<{
	readonly children: string; readonly start: number; readonly motion: TextMotion; readonly index: number;
	readonly color?: string; readonly unitStyle?: CSSProperties;
}> = ({children, start, motion, index, color, unitStyle}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const t = frame - start;
	const p = spring({frame: t, fps, config: {damping: 200, stiffness: 120}});
	const s: CSSProperties = {display: 'inline-block', ...unitStyle, ...(color ? {color, backgroundImage: 'none'} : {}), opacity: interpolate(p, [0, 1], [0, 1])};
	const quick = interpolate(t, [0, 3], [0, 1], clamp);

	switch (motion) {
		case 'rise':
		case 'letters':
			s.translate = `0 ${interpolate(p, [0, 1], [0.6, 0])}em`;
			break;
		case 'pop':
			s.scale = interpolate(p, [0, 1], [0.6, 1]);
			break;
		case 'blur':
			s.filter = `blur(${interpolate(p, [0, 1], [12, 0])}px)`;
			break;
		case 'slide-left':
			s.translate = `${interpolate(p, [0, 1], [1.2, 0])}em 0`;
			break;
		case 'slide-right':
			s.translate = `${interpolate(p, [0, 1], [-1.2, 0])}em 0`;
			break;
		case 'drop': {
			const b = spring({frame: t, fps, config: {damping: 11, stiffness: 170}});
			s.translate = `0 ${(b - 1) * 1.4}em`;
			s.opacity = quick;
			break;
		}
		case 'slam': {
			const b = spring({frame: t, fps, config: {damping: 18, stiffness: 260}});
			s.scale = interpolate(b, [0, 1], [2.6, 1]);
			s.filter = `blur(${Math.max(0, (1 - b) * 6)}px)`;
			s.opacity = quick;
			break;
		}
		case 'wave':
			s.translate = `0 ${((1 - p) * 0.5 + Math.sin((frame / fps) * Math.PI * 1.8 - index * 0.55) * 0.07 * p).toFixed(4)}em`;
			break;
		case 'flip':
			s.transform = `perspective(700px) rotateX(${interpolate(p, [0, 1], [90, 0])}deg)`;
			s.transformOrigin = '50% 100%';
			break;
		case 'mask': {
			const b = spring({frame: t, fps, config: {damping: 16, stiffness: 190}});
			return (
				<span style={{display: 'inline-block', overflow: 'hidden', verticalAlign: 'top', padding: '0.14em 0.1em', margin: '-0.14em -0.1em'}}>
					<span style={{...s, opacity: t < 0 ? 0 : 1, translate: `0 ${(1 - b) * 115}%`}}>{children}</span>
				</span>
			);
		}
		case 'glitch': {
			const live = t >= 0 && t < 9;
			const k = live ? 1 - t / 9 : 0;
			s.opacity = t < 0 ? 0 : live && random(`go-${index}-${frame}`) < 0.25 ? 0.35 : 1;
			if (live) {
				s.translate = `${((random(`gx-${index}-${frame}`) - 0.5) * 0.5 * k).toFixed(4)}em ${((random(`gy-${index}-${frame}`) - 0.5) * 0.12 * k).toFixed(4)}em`;
				s.textShadow = `${(0.06 * k).toFixed(4)}em 0 #ff0050, ${(-0.06 * k).toFixed(4)}em 0 #00e5ff`;
			}
			break;
		}
		case 'typewriter':
			s.opacity = t >= 0 ? 1 : 0;
			break;
		case 'fade':
		case 'tracking':
		default:
			break;
	}
	return <span style={s}>{children}</span>;
};
