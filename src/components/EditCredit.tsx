import type {CSSProperties} from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {EDIT_CREDIT} from '../theme/credit';
import {TYPEFACES} from '../theme/typefaces';
import {useSafeArea, useUnit} from '../utils/layout';

/**
 * The editor credit. `inline` flows with the surrounding layout; otherwise it sits bottom-centre just
 * inside the safe area. `from` = second it fades in (same clock as the caller: local in a Sequence).
 */
export const EditCredit: React.FC<{readonly text?: string; readonly from?: number; readonly color?: string; readonly inline?: boolean; readonly style?: CSSProperties}> = ({text, from = 0, color = '#ffffff', inline, style}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const u = useUnit();
	const safe = useSafeArea();
	const label = text ?? EDIT_CREDIT;
	if (!label) return null;
	const o = interpolate(frame / fps, [from, from + 0.6], [0, 0.82], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	return (
		<div style={{fontFamily: TYPEFACES.oswald.stack, fontWeight: 600, fontSize: u * 2.5, letterSpacing: '0.16em', textTransform: 'uppercase', color, opacity: o, whiteSpace: 'nowrap',
			...(inline ? {} : {position: 'absolute', left: 0, right: 0, bottom: safe.bottom + u * 1.2, textAlign: 'center', pointerEvents: 'none'}), ...style}}>{label}</div>
	);
};
