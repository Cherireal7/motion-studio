import type {CSSProperties, ReactNode} from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {TYPEFACES} from '../theme/typefaces';
import {useUnit} from '../utils/layout';

// The editorial "paper" kit for timelines: paper backdrop, taped cut-out pictures, stamps and handwritten
// notes. Same look as DocStory, as small pieces a timeline clip can switch on.
export const VOX = {paper: '#EFEAE0', ink: '#16150F', dark: '#0D0D10', stamp: '#B3261E', tape: '#e9dfae'} as const;

/** Paper backdrop. The texture is a file in public/textures, so it also shows in the app's preview. */
export const Paper: React.FC<{readonly tone: 'light' | 'dark'}> = ({tone}) => (
	<AbsoluteFill style={{backgroundColor: tone === 'dark' ? VOX.dark : VOX.paper, overflow: 'hidden'}}>
		<Img src={staticFile(tone === 'dark' ? 'textures/paper-rough-dark.png' : 'textures/paper-rough-light.png')}
			style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', mixBlendMode: tone === 'dark' ? 'screen' : 'multiply', opacity: tone === 'dark' ? 0.9 : 1}} />
		<AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,${tone === 'dark' ? 0.5 : 0.16}) 100%)`}} />
	</AbsoluteFill>
);

const TREATMENT: Record<string, string | undefined> = {
	plain: undefined, mono: 'grayscale(1) contrast(1.15)', duotone: 'grayscale(1) contrast(1.2) sepia(0.55) saturate(1.6)', grain: 'contrast(1.08) saturate(0.9)',
};

/**
 * A picture as a cut-out lying on the paper: white border, slight rotation, shadow, optional tape or a
 * polaroid foot, popping in. `width` is a share of the frame width; `children` is the picture itself.
 */
export const Cutout: React.FC<{readonly frame: 'tape' | 'polaroid'; readonly width: number; readonly aspect: number; readonly rotate: number; readonly x: number; readonly y: number;
	readonly treatment?: string; readonly opacity?: number; readonly children: ReactNode}> = ({frame, width, aspect, rotate, x, y, treatment = 'plain', opacity = 1, children}) => {
	const f = useCurrentFrame();
	const {fps, width: W} = useVideoConfig();
	const u = useUnit();
	const p = spring({frame: f, fps, config: {damping: 14, stiffness: 150}});
	const w = (W * width) / 100, h = w / aspect;
	const border = u * (frame === 'polaroid' ? 1.6 : 1.1);
	return (
		<div style={{position: 'absolute', left: `${50 + x}%`, top: `${50 + y}%`, width: w, height: h + (frame === 'polaroid' ? u * 7 : 0), translate: '-50% -50%',
			rotate: `${rotate + (1 - p) * 5}deg`, scale: interpolate(p, [0, 1], [0.86, 1]), opacity: Math.min(1, p * 2) * opacity,
			background: '#fbf8f0', padding: border, boxSizing: 'content-box', boxShadow: `0 ${u * 1.2}px ${u * 3.2}px #0005`}}>
			<div style={{position: 'relative', width: w, height: h, overflow: 'hidden', filter: TREATMENT[treatment]}}>
				{children}
				{treatment === 'grain' ? <AbsoluteFill style={{backgroundImage: 'radial-gradient(#0004 0.6px, transparent 0.9px)', backgroundSize: '3px 3px', mixBlendMode: 'multiply', opacity: 0.55}} /> : null}
			</div>
			{frame === 'tape' ? [['8%', -7], ['62%', 5]].map(([left, r]) => (
				<div key={left} style={{position: 'absolute', top: -u * 1.6, left, width: u * 11, height: u * 3.4, background: VOX.tape, opacity: 0.82, rotate: `${r}deg`, boxShadow: `0 ${u * 0.2}px ${u * 0.5}px #0002`}} />
			)) : null}
		</div>
	);
};

/** Text as a rubber stamp (hits the paper) or a handwritten note (fades in). */
export const BoxedText: React.FC<{readonly kind: 'stamp' | 'note'; readonly text: string; readonly size: number; readonly color: string; readonly rotate?: number; readonly style?: CSSProperties}> = ({kind, text, size, color, rotate, style}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const u = useUnit();
	const p = spring({frame: f, fps, config: kind === 'stamp' ? {damping: 11, stiffness: 240} : {damping: 200, stiffness: 120}});
	if (kind === 'stamp') {
		return (
			<div style={{display: 'inline-block', fontFamily: TYPEFACES.oswald.stack, fontWeight: 700, fontSize: u * size, letterSpacing: '0.08em', textTransform: 'uppercase', color,
				border: `${u * 0.45}px solid ${color}`, borderRadius: u * 0.9, padding: `${u * 0.5}px ${u * 1.8}px ${u * 0.7}px`, whiteSpace: 'nowrap', background: '#f6f1e4',
				rotate: `${rotate ?? -6}deg`, scale: interpolate(p, [0, 1], [1.9, 1]), opacity: Math.min(1, p * 1.5), boxShadow: `0 ${u * 0.4}px ${u * 1.2}px #0003`, ...style}}>{text}</div>
		);
	}
	return <div style={{fontFamily: TYPEFACES.caveat.stack, fontWeight: 700, fontSize: u * size, lineHeight: 1.05, color, rotate: `${rotate ?? -3}deg`, opacity: p, translate: `0 ${(1 - p) * u}px`, ...style}}>{text}</div>;
};
