import type {CSSProperties, ReactNode} from 'react';
import {AbsoluteFill} from 'remotion';
import {useSafeArea} from '../utils/layout';

/** Full-frame scene with safe-area padding (keeps text clear of platform UI). */
export const Scene: React.FC<{readonly children: ReactNode; readonly style?: CSSProperties}> = ({children, style}) => {
	const s = useSafeArea();
	return (
		<AbsoluteFill style={{padding: `${s.top}px ${s.right}px ${s.bottom}px ${s.left}px`, boxSizing: 'border-box', ...style}}>
			{children}
		</AbsoluteFill>
	);
};
