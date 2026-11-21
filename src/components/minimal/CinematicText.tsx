import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {fontStack} from '../../theme/typefaces';
import {layoutLine} from '../../utils/cinematic';
import {fitFontSize, useUnit} from '../../utils/layout';

type Props = {
	readonly text: string;
	readonly emphasis?: readonly number[];
	/** Key words in bold serif italic (Playfair) instead of bold sans (Inter). */
	readonly serif?: boolean;
	/** Frame (inside the current Sequence) at which the line starts to appear. */
	readonly at?: number;
	readonly color: string;
	readonly accent?: string;
	readonly width: number;
	readonly size?: number;
	readonly align?: 'center' | 'left' | 'right';
	readonly shadow?: boolean;
};

const SANS = fontStack('inter');
const SERIF = fontStack('playfair');

/**
 * Cinematic text: the key word(s) large and bold in the centre, the other words small, tucked into
 * the gaps above (left) and below (right). Works for English, Amharic and mixed lines.
 */
export const CinematicText: React.FC<Props> = ({text, emphasis, serif = false, at = 0, color, accent, width, size = 1, align = 'center', shadow = false}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const u = useUnit();
	const {above, center, below} = layoutLine(text, emphasis);
	const centerText = center.map((c) => c.word).join(' ');
	const big = fitFontSize(centerText, width * (serif ? 1.08 : 1), center.length > 2 ? 2 : 1, u * 13.5 * size);
	const small = Math.max(u * 3.4, Math.min(u * 4.6 * size, big * 0.42));
	const part = (delay: number) => spring({frame: frame - at - delay, fps, config: {damping: 200, stiffness: 140}});
	const reveal = (p: number, dy: number) => ({
		opacity: p,
		translate: `0 ${interpolate(p, [0, 1], [dy, 0])}px`,
		filter: p < 0.98 ? `blur(${interpolate(p, [0, 1], [10, 0])}px)` : undefined,
	});
	const textShadow = shadow ? '0 2px 18px rgba(0,0,0,0.55), 0 1px 3px rgba(0,0,0,0.5)' : undefined;
	const smallStyle = {fontFamily: SANS, fontSize: small, fontWeight: 600, letterSpacing: '0.01em', lineHeight: 1.2, color, textShadow, maxWidth: width} as const;
	const pa = part(0);
	const pc = part(above.length > 0 ? 4 : 0);
	const pb = part(above.length > 0 ? 10 : 6);
	return (
		<div style={{display: 'flex', justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start', width}}>
			<div style={{display: 'inline-flex', flexDirection: 'column', maxWidth: width, gap: small * 0.18}}>
				{above.length > 0 ? <div style={{...smallStyle, alignSelf: 'flex-start', ...reveal(pa, 14)}}>{above.join(' ')}</div> : null}
				<div
					style={{
						fontSize: big, lineHeight: 1.02, color, textShadow, textAlign: align, textWrap: 'balance',
						scale: interpolate(pc, [0, 1], [0.94, 1]), transformOrigin: align === 'center' ? 'center' : `${align} center`,
						...reveal(pc, 26),
					}}
				>
					{center.map((c, i) => (
						<span
							key={`${i}-${c.word}`}
							style={c.strong
								? {fontFamily: serif ? SERIF : SANS, fontWeight: serif ? 700 : 800, fontStyle: serif ? 'italic' : 'normal', letterSpacing: serif ? '-0.01em' : '-0.03em', color: accent ?? color}
								: {fontFamily: SANS, fontWeight: 400, fontSize: '0.5em', letterSpacing: 0}}
						>
							{c.word}{i < center.length - 1 ? ' ' : ''}
						</span>
					))}
				</div>
				{below.length > 0 ? <div style={{...smallStyle, alignSelf: 'flex-end', textAlign: 'right', ...reveal(pb, -12)}}>{below.join(' ')}</div> : null}
			</div>
		</div>
	);
};
