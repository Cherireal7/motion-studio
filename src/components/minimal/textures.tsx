import type {CSSProperties, ReactNode} from 'react';
import {AbsoluteFill, Img, getStaticFiles, staticFile} from 'remotion';

export const has = (src?: string) => Boolean(src) && getStaticFiles().some((f) => f.name === src);

export const PAPER = {
	light: {bg: '#EFEAE0', ink: '#16150F', soft: '#5E5A4E'},
	dark: {bg: '#0D0D10', ink: '#F4F1E8', soft: '#A8A59A'},
	blue: {bg: '#2452D6', ink: '#FFFFFF', soft: '#D4DEFF'},
} as const;
export type PaperTone = keyof typeof PAPER;

const TEX = {light: 'textures/paper-rough-light.png', dark: 'textures/paper-rough-dark.png', canvas: 'textures/canvas-paint.png'} as const;

/** A texture image that fills its parent, so it moves, scales and fades with that layer. */
export const Texture: React.FC<{readonly kind: keyof typeof TEX; readonly blend: CSSProperties['mixBlendMode']; readonly opacity?: number}> = ({kind, blend, opacity = 1}) =>
	has(TEX[kind]) ? (
		<Img src={staticFile(TEX[kind])} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', mixBlendMode: blend, opacity, pointerEvents: 'none'}} />
	) : null;

/** Rough paper background (light, dark or blue) with soft darker edges. Missing texture file = flat colour. */
export const PaperBg: React.FC<{readonly tone: PaperTone; readonly children?: ReactNode; readonly style?: CSSProperties}> = ({tone, children, style}) => (
	<AbsoluteFill style={{backgroundColor: PAPER[tone].bg, overflow: 'hidden', ...style}}>
		{tone === 'dark' ? <Texture kind="dark" blend="screen" opacity={0.9} /> : <Texture kind="light" blend="multiply" opacity={tone === 'blue' ? 0.85 : 1} />}
		<AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,${tone === 'dark' ? 0.5 : 0.16}) 100%)`}} />
		{children}
	</AbsoluteFill>
);

/** Darkened and slightly blurred edges: keeps the eye on the middle of a clip. */
export const EdgeFocus: React.FC<{readonly strength?: number}> = ({strength = 1}) => (
	<>
		<AbsoluteFill style={{backdropFilter: 'blur(7px)', WebkitBackdropFilter: 'blur(7px)', maskImage: 'radial-gradient(ellipse at 50% 48%, transparent 48%, black 92%)', WebkitMaskImage: 'radial-gradient(ellipse at 50% 48%, transparent 48%, black 92%)'}} />
		<AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 48%, rgba(0,0,0,${0.12 * strength}) 30%, rgba(0,0,0,${0.78 * strength}) 100%)`}} />
	</>
);

/** SVG filter that roughens edges and adds a noisy, printed-ink texture. Use with filter: url(#id). */
export const RoughFilter: React.FC<{readonly id: string; readonly seed?: number; readonly warp?: number}> = ({id, seed = 3, warp = 16}) => (
	<filter id={id} x="-8%" y="-8%" width="116%" height="116%" colorInterpolationFilters="sRGB">
		<feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed={seed} result="warp" />
		<feDisplacementMap in="SourceGraphic" in2="warp" scale={warp} xChannelSelector="R" yChannelSelector="G" result="shape" />
		<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed + 4} result="grain" />
		<feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 2.4 -0.7" result="speck" />
		<feComposite in="shape" in2="speck" operator="arithmetic" k1="0.45" k2="0.62" k3="0" k4="0" />
	</filter>
);
