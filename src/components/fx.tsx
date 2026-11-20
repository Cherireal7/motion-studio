import type {CSSProperties, ReactNode} from 'react';
import {AbsoluteFill, Easing, Img, interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {FONT_FAMILY} from '../theme/fonts';

/*
 * Visual-effects kit (all frame-driven, DOM/SVG only, so it renders the same in Studio and headless).
 * Camera (drift + impact shake + RGB split), Shot (13 scene transitions, 5 of them 3D), LightLeaks, Dust, Flash,
 * Burst (confetti), Shockwave, LightRays, Shine, Odometer, Kinetic (word slide-up), Typewriter,
 * 3D: Logo3D (real thickness), Text3D, Float3D, Shapes3D, Grid3D; plus Bokeh, Sparkles, SpeedLines, Vignette, Grain.
 */

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const out3 = Easing.out(Easing.cubic);
const inOut = Easing.inOut(Easing.cubic);

/* ------------------------------------------------------------------ camera */

/** Channel-split filter: red shifted right, blue left. Apply with `filter: url(#id)`. */
export const RgbSplitFilter: React.FC<{readonly id: string; readonly dx: number}> = ({id, dx}) => (
	<svg style={{position: 'absolute', width: 0, height: 0}} aria-hidden>
		<filter id={id} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
			<feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
			<feOffset in="r" dx={dx} dy={0} result="r2" />
			<feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
			<feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
			<feOffset in="b" dx={-dx} dy={0} result="b2" />
			<feBlend in="r2" in2="g" mode="screen" result="rg" />
			<feBlend in="rg" in2="b2" mode="screen" />
		</filter>
	</svg>
);

/**
 * Handheld camera: slow drift always, a decaying shake + RGB split on every impact frame.
 * Wrap the whole picture (not the captions) in it.
 */
export const Camera: React.FC<{readonly impacts: number[]; readonly children: ReactNode; readonly drift?: number; readonly power?: number}> = ({
	impacts, children, drift = 1, power = 1,
}) => {
	const f = useCurrentFrame();
	let sx = 0;
	let sy = 0;
	let sr = 0;
	let split = 0;
	for (const at of impacts) {
		const d = f - at;
		if (d < 0 || d > 16) continue;
		const amp = 26 * power * (1 - d / 16) ** 2;
		sx += amp * (random(`sx${at}-${f}`) * 2 - 1);
		sy += amp * (random(`sy${at}-${f}`) * 2 - 1);
		sr += amp * 0.04 * (random(`sr${at}-${f}`) * 2 - 1);
		if (d < 7) split = Math.max(split, 16 * power * (1 - d / 7));
	}
	const dx = drift * (7 * Math.sin(f / 47) + 3 * Math.sin(f / 19 + 2));
	const dy = drift * (6 * Math.sin(f / 53 + 1) + 2 * Math.sin(f / 23));
	const rot = drift * 0.22 * Math.sin(f / 71 + 0.5);
	return (
		<AbsoluteFill style={{transform: `translate(${dx + sx}px, ${dy + sy}px) rotate(${rot + sr}deg) scale(1.03)`,
			filter: split > 0.5 ? 'url(#cam-rgb)' : undefined}}>
			{split > 0.5 ? <RgbSplitFilter id="cam-rgb" dx={split} /> : null}
			{children}
		</AbsoluteFill>
	);
};

/* ------------------------------------------------------------------ transitions */

export type TransitionKind =
	| 'none' | 'zoom' | 'whip' | 'iris' | 'glitch' | 'wipe' | 'slideUp' | 'flip' | 'spin'
	// 3D: door swinging down from its top hinge, rising off a tilted floor, cube face turning in, flying out of a tunnel
	| 'swing' | 'rise3d' | 'cube' | 'tunnel';

/**
 * One scene with an entrance transition (drawn over the previous scene, which keeps playing
 * `enter` frames longer), a slow push-in, and a zoom-blur exit as the next scene arrives.
 */
export const Shot: React.FC<{
	readonly id: string; readonly kind: TransitionKind; readonly duration: number; readonly enter: number; readonly exit: number;
	readonly color: string; readonly background: string; readonly push?: number; readonly children: ReactNode;
}> = ({id, kind, duration, enter, exit, color, background, push = 0.05, children}) => {
	const f = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const raw = kind === 'none' ? 1 : interpolate(f, [0, enter], [0, 1], clamp);
	const t = out3(raw);
	const e = exit > 0 ? interpolate(f, [duration - exit, duration], [0, 1], {...clamp, easing: Easing.in(Easing.quad)}) : 0;
	const active = raw < 1;

	const tf: string[] = [];
	const filters: string[] = [];
	let clipPath: string | undefined;
	let opacity = 1;
	let svg: ReactNode = null;
	let shade = 0; // darkening while a 3D face is turned away from the light
	if (active) {
		switch (kind) {
			case 'zoom': tf.push(`scale(${interpolate(t, [0, 1], [1.8, 1])})`); filters.push(`blur(${(1 - t) * 26}px)`); opacity = Math.min(1, raw * 2.2); break;
			case 'spin': tf.push(`rotate(${interpolate(t, [0, 1], [-28, 0])}deg) scale(${interpolate(t, [0, 1], [0.35, 1])})`); filters.push(`blur(${(1 - t) * 18}px)`); opacity = Math.min(1, raw * 2); break;
			case 'slideUp': tf.push(`translateY(${(1 - t) * 100}%)`); break;
			case 'flip': tf.push(`perspective(2200px) rotateY(${interpolate(t, [0, 1], [-100, 0])}deg)`); shade = (1 - t) * 0.5; break;
			case 'whip': {
				tf.push(`translateX(${(1 - t) * 100}%)`);
				svg = (
					<svg style={{position: 'absolute', width: 0, height: 0}} aria-hidden>
						<filter id={`${id}-whip`} x="-20%" y="0" width="140%" height="100%"><feGaussianBlur stdDeviation={`${(1 - t) * 90} 0`} /></filter>
					</svg>
				);
				filters.push(`url(#${id}-whip)`);
				break;
			}
			case 'glitch': {
				const j = (1 - raw);
				tf.push(`translateX(${(random(`${id}gx${f}`) * 2 - 1) * 90 * j}px) skewX(${(random(`${id}gk${f}`) * 2 - 1) * 14 * j}deg)`);
				opacity = f % 3 === 1 && raw < 0.7 ? 0.25 : 1;
				svg = <RgbSplitFilter id={`${id}-rgb`} dx={34 * j + 4} />;
				filters.push(`url(#${id}-rgb)`);
				break;
			}
			case 'swing': {
				const b = Easing.out(Easing.back(1.5))(raw);
				tf.push(`perspective(1800px) rotateX(${interpolate(b, [0, 1], [-96, 0])}deg)`);
				shade = (1 - t) * 0.6;
				break;
			}
			case 'rise3d':
				tf.push(`perspective(1600px) translateY(${(1 - t) * 55}%) translateZ(${(1 - t) * -900}px) rotateX(${(1 - t) * 58}deg)`);
				opacity = Math.min(1, raw * 2.5);
				shade = (1 - t) * 0.5;
				break;
			case 'cube':
				tf.push(`perspective(2000px) translateZ(${-width / 2}px) rotateY(${(1 - t) * 90}deg) translateZ(${width / 2}px)`);
				shade = (1 - t) * 0.7;
				break;
			case 'tunnel':
				tf.push(`perspective(1400px) translateZ(${(1 - t) * -2600}px) rotateZ(${(1 - t) * -40}deg)`);
				filters.push(`blur(${(1 - t) * 12}px)`);
				opacity = Math.min(1, raw * 2.2);
				break;
			case 'iris': clipPath = `circle(${t * 80}% at 50% 42%)`; break;
			case 'wipe': { const x = interpolate(t, [0, 1], [-30, 130]); clipPath = `polygon(0 0, ${x + 20}% 0, ${x - 20}% 100%, 0 100%)`; break; }
			default: break;
		}
	}
	if (e > 0) {
		tf.push(`scale(${1 + 0.1 * e})`);
		filters.push(`blur(${e * 10}px)`);
	}
	const pushScale = interpolate(f, [0, Math.max(1, duration)], [1, 1 + push], clamp);
	const diag = Math.hypot(width, height) / Math.SQRT2;
	return (
		<AbsoluteFill>
			{svg}
			<AbsoluteFill style={{background, transform: tf.join(' ') || undefined, filter: filters.join(' ') || undefined, clipPath, opacity,
				boxShadow: kind === 'slideUp' && active ? '0 -40px 80px #0005' : undefined, transformOrigin: kind === 'flip' ? 'left center' : kind === 'swing' ? 'center top' : kind === 'rise3d' ? 'center bottom' : 'center'}}>
				<AbsoluteFill style={{scale: pushScale}}>{children}</AbsoluteFill>
				{shade > 0.01 ? <AbsoluteFill style={{background: '#000', opacity: shade}} /> : null}
			</AbsoluteFill>
			{active && kind === 'iris' ? (
				<div style={{position: 'absolute', left: width / 2, top: height * 0.42, width: 2 * t * 0.8 * diag, height: 2 * t * 0.8 * diag,
					translate: '-50% -50%', borderRadius: '50%', border: `18px solid ${color}`, boxShadow: `0 0 60px ${color}`}} />
			) : null}
			{active && kind === 'wipe' ? (
				<div style={{position: 'absolute', top: '-10%', height: '120%', width: 120, background: color,
					left: (interpolate(t, [0, 1], [-30, 130]) / 100) * width - 60, transform: `skewX(${-Math.atan((0.4 * width) / height) * (180 / Math.PI)}deg)`,
					boxShadow: `0 0 50px ${color}`}} />
			) : null}
		</AbsoluteFill>
	);
};

/* ------------------------------------------------------------------ overlays */

/** Warm light leaks that sweep across the frame at each given frame (scene cuts). */
export const LightLeaks: React.FC<{readonly at: number[]; readonly colors: [string, string]}> = ({at, colors}) => {
	const f = useCurrentFrame();
	const {width, height} = useVideoConfig();
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			{at.map((a, i) => {
				const d = f - a + 6;
				if (d < 0 || d > 34) return null;
				const p = d / 34;
				const o = Math.sin(p * Math.PI);
				const fromLeft = i % 2 === 0;
				const x = interpolate(p, [0, 1], fromLeft ? [-0.3, 1.1] : [1.2, -0.2]) * width;
				const y = interpolate(p, [0, 1], [0.15, 0.55]) * height;
				return (
					<AbsoluteFill key={a}>
						<AbsoluteFill style={{mixBlendMode: 'multiply', opacity: 0.2 * o,
							background: `radial-gradient(ellipse 900px 1300px at ${x}px ${y}px, ${colors[0]} 0%, ${colors[0]}00 70%)`}} />
						<AbsoluteFill style={{mixBlendMode: 'screen', opacity: 0.55 * o,
							background: `radial-gradient(ellipse 500px 800px at ${x + (fromLeft ? 120 : -120)}px ${y - 100}px, ${colors[1]} 0%, ${colors[1]}00 70%)`}} />
					</AbsoluteFill>
				);
			})}
		</AbsoluteFill>
	);
};

/** Slow floating dust specks (paper fibres), deterministic. */
export const Dust: React.FC<{readonly count?: number; readonly color: string}> = ({count = 26, color}) => {
	const f = useCurrentFrame();
	const {width, height} = useVideoConfig();
	return (
		<AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'multiply'}}>
			{Array.from({length: count}, (_, i) => {
				const speed = 0.4 + random(`ds${i}`) * 1.1;
				const y = ((random(`dy${i}`) * height - f * speed) % height + height) % height;
				const x = random(`dx${i}`) * width + 30 * Math.sin(f / (40 + i * 3) + i);
				const s = 3 + random(`dz${i}`) * 7;
				return <div key={i} style={{position: 'absolute', left: x, top: y, width: s, height: s, borderRadius: '50%', background: color,
					opacity: 0.1 + random(`do${i}`) * 0.18, filter: s > 7 ? 'blur(1.5px)' : undefined}} />;
			})}
		</AbsoluteFill>
	);
};

/** Full-frame flash that decays over `length` frames after each given frame. */
export const Flash: React.FC<{readonly at: number[]; readonly color?: string; readonly length?: number; readonly strength?: number}> = ({
	at, color = '#fff', length = 8, strength = 0.85,
}) => {
	const f = useCurrentFrame();
	const o = Math.max(0, ...at.map((a) => (f >= a && f < a + length ? (1 - (f - a) / length) ** 2 : 0)));
	return o > 0 ? <AbsoluteFill style={{background: color, opacity: strength * o, pointerEvents: 'none'}} /> : null;
};

/* ------------------------------------------------------------------ accents */

/** Confetti burst from the centre of its box at local frame `at` (drag + gravity, closed form). */
export const Burst: React.FC<{readonly at: number; readonly colors: string[]; readonly count?: number; readonly power?: number}> = ({at, colors, count = 46, power = 1}) => {
	const f = useCurrentFrame();
	const d = f - at;
	if (d < 0 || d > 70) return null;
	const k = 0.92;
	return (
		<div style={{position: 'absolute', left: '50%', top: '50%', width: 0, height: 0}}>
			{Array.from({length: count}, (_, i) => {
				const ang = random(`ba${i}`) * Math.PI * 2;
				const v = (16 + random(`bv${i}`) * 34) * power;
				const travel = (v * (1 - k ** d)) / (1 - k);
				const x = Math.cos(ang) * travel;
				const y = Math.sin(ang) * travel + 0.55 * d * d * 0.5;
				const w = 10 + random(`bw${i}`) * 14;
				return <div key={i} style={{position: 'absolute', left: x, top: y, width: w, height: w * (random(`bh${i}`) > 0.5 ? 1.8 : 1),
					background: colors[i % colors.length], borderRadius: random(`br${i}`) > 0.6 ? '50%' : 3,
					rotate: `${random(`bt${i}`) * 360 + d * (random(`bs${i}`) * 30 - 15)}deg`, opacity: interpolate(d, [45, 70], [1, 0], clamp),
					translate: '-50% -50%'}} />;
			})}
		</div>
	);
};

/** Expanding ring (impact shockwave) centred in its box. */
export const Shockwave: React.FC<{readonly at: number; readonly color: string; readonly size?: number}> = ({at, color, size = 420}) => {
	const f = useCurrentFrame();
	const d = f - at;
	if (d < 0 || d > 26) return null;
	const p = out3(d / 26);
	return (
		<div style={{position: 'absolute', left: '50%', top: '50%', width: size, height: size, translate: '-50% -50%', borderRadius: '50%',
			border: `${interpolate(p, [0, 1], [28, 2])}px solid ${color}`, scale: interpolate(p, [0, 1], [0.3, 3.4]), opacity: 1 - p}} />
	);
};

/** Slowly rotating sun-burst rays, faded towards the edges. */
export const LightRays: React.FC<{readonly color: string; readonly opacity?: number; readonly at?: number}> = ({color, opacity = 0.5, at = 0}) => {
	const f = useCurrentFrame();
	const o = interpolate(f, [at, at + 14], [0, opacity], clamp);
	return (
		<AbsoluteFill style={{opacity: o, rotate: `${f * 0.35}deg`, scale: 2,
			background: `repeating-conic-gradient(from 0deg at 50% 50%, ${color} 0deg 7deg, transparent 7deg 18deg)`,
			maskImage: 'radial-gradient(circle at 50% 50%, black 0%, transparent 55%)', WebkitMaskImage: 'radial-gradient(circle at 50% 50%, black 0%, transparent 55%)'}} />
	);
};

/** Diagonal glare that sweeps across its parent box once, starting at local frame `at`. */
export const Shine: React.FC<{readonly at: number; readonly length?: number; readonly radius?: number}> = ({at, length = 22, radius = 0}) => {
	const f = useCurrentFrame();
	const p = interpolate(f, [at, at + length], [-0.4, 1.4], {...clamp, easing: inOut});
	if (f < at || f > at + length) return null;
	return (
		<div style={{position: 'absolute', inset: 0, borderRadius: radius, overflow: 'hidden', pointerEvents: 'none'}}>
			<div style={{position: 'absolute', top: '-20%', bottom: '-20%', width: '35%', left: `${p * 100}%`, rotate: '18deg',
				background: 'linear-gradient(90deg, #fff0, #ffffffb0, #fff0)', mixBlendMode: 'screen'}} />
		</div>
	);
};

/* ------------------------------------------------------------------ type */

/** Rolling mechanical counter: every digit column rolls continuously towards `value`. */
export const Odometer: React.FC<{readonly value: number; readonly digits: number; readonly size: number; readonly color: string}> = ({value, digits, size, color}) => {
	const lh = size * 1.0;
	return (
		<div style={{display: 'flex', fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: size, color, lineHeight: `${lh}px`, height: lh, overflow: 'hidden',
			fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.03em'}}>
			{Array.from({length: digits}, (_, i) => {
				const place = 10 ** (digits - 1 - i);
				const v = (value / place) % 10;
				const hidden = value < place && i < digits - 1;
				return (
					<div key={i} style={{height: lh, width: hidden ? 0 : '0.62em', overflow: 'hidden'}}>
						<div style={{translate: `0 ${-v * lh}px`}}>
							{[...'01234567890'].map((d, j) => <div key={j} style={{height: lh}}>{d}</div>)}
						</div>
					</div>
				);
			})}
		</div>
	);
};

/** Words slide up out of a mask one after another, starting at local frame `at`. */
export const Kinetic: React.FC<{readonly text: string; readonly at: number; readonly stagger?: number; readonly style?: CSSProperties}> = ({text, at, stagger = 3, style}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	return (
		<span style={{display: 'inline', ...style}}>
			{text.split(' ').map((w, i) => {
				const s = spring({frame: f - at - i * stagger, fps, config: {damping: 16, stiffness: 190}});
				return (
					<span key={i} style={{display: 'inline-block', overflow: 'hidden', verticalAlign: 'top', paddingBottom: '0.08em', marginBottom: '-0.08em'}}>
						<span style={{display: 'inline-block', translate: `0 ${(1 - s) * 110}%`, rotate: `${(1 - s) * 8}deg`, opacity: f < at + i * stagger ? 0 : 1}}>{w}{' '}</span>
					</span>
				);
			})}
		</span>
	);
};

/** Left-to-right reveal (handwriting / typing feel) over `length` frames from local frame `at`. */
export const Typewriter: React.FC<{readonly at: number; readonly length: number; readonly children: ReactNode}> = ({at, length, children}) => {
	const f = useCurrentFrame();
	const p = interpolate(f, [at, at + length], [0, 100], clamp);
	return <div style={{clipPath: `inset(-10% ${100 - p}% -10% 0)`}}>{children}</div>;
};

/* ------------------------------------------------------------------ 3D */

/** Puts children in a perspective box and floats them in 3D (sway + bob) around a base pose. */
export const Float3D: React.FC<{
	readonly children: ReactNode; readonly rx?: number; readonly ry?: number; readonly rz?: number; readonly z?: number;
	readonly sway?: number; readonly bob?: number; readonly phase?: number; readonly perspective?: number; readonly style?: CSSProperties;
}> = ({children, rx = 0, ry = 0, rz = 0, z = 0, sway = 6, bob = 10, phase = 0, perspective = 1800, style}) => {
	const f = useCurrentFrame();
	const ay = ry + sway * Math.sin(f / 38 + phase);
	const ax = rx + sway * 0.5 * Math.sin(f / 51 + phase + 1);
	return (
		<div style={{perspective, ...style}}>
			<div style={{transform: `translateY(${bob * Math.sin(f / 29 + phase)}px) translateZ(${z}px) rotateX(${ax}deg) rotateY(${ay}deg) rotateZ(${rz}deg)`,
				transformStyle: 'preserve-3d'}}>
				{children}
			</div>
		</div>
	);
};

/** `text-shadow` that extrudes type down-right by `depth` px in `color`, plus a soft drop shadow. */
export const extrudeShadow = (depth: number, color: string) =>
	[
		...Array.from({length: Math.round(depth)}, (_, i) => `${((i + 1) * 0.55).toFixed(2)}px ${i + 1}px 0 ${color}`),
		`${depth * 0.6}px ${depth * 1.7}px ${depth * 1.8}px #0007`,
	].join(', ');

/** Headline whose words stand up in 3D off the floor one after another, with extruded depth. Size/colour via `style`. */
export const Text3D: React.FC<{
	readonly text: string; readonly at: number; readonly depthColor: string; readonly stagger?: number; readonly depth?: number;
	readonly style?: CSSProperties;
}> = ({text, at, depthColor, stagger = 3, depth = 8, style}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	return (
		<div style={{fontFamily: FONT_FAMILY, fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.08, perspective: 900, display: 'flex',
			flexWrap: 'wrap', justifyContent: 'center', gap: '0 0.26em', textAlign: 'center', ...style}}>
			{text.split(' ').map((w, i) => {
				const start = at + i * stagger;
				const s = spring({frame: f - start, fps, config: {damping: 13, stiffness: 170}});
				return (
					<span key={i} style={{display: 'inline-block', transformOrigin: '50% 100%', opacity: f < start ? 0 : Math.min(1, s * 3),
						transform: `translateZ(${(1 - s) * -380}px) rotateX(${(1 - s) * 88}deg)`, textShadow: extrudeShadow(depth, depthColor)}}>
						{w}
					</span>
				);
			})}
		</div>
	);
};

/** One copy of an image recoloured to a flat `color` (drop-shadow trick: no CSS masks, so the render waits for it). */
const Tinted: React.FC<{readonly src: string; readonly size: number; readonly color: string; readonly style?: CSSProperties}> = ({src, size, color, style}) => (
	<div style={{position: 'absolute', inset: 0, overflow: 'hidden', ...style}}>
		<Img src={src} style={{width: size, height: size, objectFit: 'contain', translate: `${-size}px 0`, filter: `drop-shadow(${size}px 0 0 ${color})`}} />
	</div>
);

/**
 * A flat logo (PNG with alpha) with real 3D thickness: tinted copies stacked along Z behind it.
 * Flies in from deep space spinning `spin` degrees at `at`, then keeps a slow 3D sway.
 */
export const Logo3D: React.FC<{
	readonly src: string; readonly size: number; readonly depthColor: string; readonly at?: number; readonly layers?: number;
	readonly spin?: number; readonly sway?: number;
}> = ({src, size, depthColor, at = 0, layers = 12, spin = 360, sway = 16}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const s = spring({frame: f - at, fps, config: {damping: 12, stiffness: 95, mass: 0.9}});
	const d = Math.max(0, f - at);
	const ry = (1 - s) * spin + sway * Math.sin(d / 34);
	const rx = 9 * Math.sin(d / 47 + 0.6);
	const step = size * 0.0075;
	return (
		<div style={{width: size, height: size, perspective: size * 4, opacity: f < at ? 0 : Math.min(1, s * 4)}}>
			<div style={{position: 'relative', width: '100%', height: '100%', transformStyle: 'preserve-3d',
				transform: `translateZ(${(1 - s) * -1800}px) rotateX(${rx}deg) rotateY(${ry}deg)`}}>
				{Array.from({length: layers}, (_, i) => (
					<Tinted key={i} src={src} size={size} color={depthColor} style={{transform: `translateZ(${-(i + 1) * step}px)`}} />
				))}
				<Img src={src} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', transform: 'translateZ(0.5px)'}} />
			</div>
		</div>
	);
};

/** Floating 3D rings, glossy spheres and pills drifting up through depth (near = bigger, faster; out of focus = blurred). */
export const Shapes3D: React.FC<{readonly colors: string[]; readonly count?: number; readonly seed?: string; readonly opacity?: number}> = ({
	colors, count = 14, seed = 's3', opacity = 0.8,
}) => {
	const f = useCurrentFrame();
	const {width, height} = useVideoConfig();
	return (
		<AbsoluteFill style={{pointerEvents: 'none', perspective: 1200, overflow: 'hidden', opacity}}>
			{Array.from({length: count}, (_, i) => {
				const r = (k: string) => random(`${seed}${k}${i}`);
				const depth = r('z');
				const size = 50 + depth * 170;
				const span = height + size * 2;
				const y = (((r('y') * span - f * (0.5 + depth * 2)) % span) + span) % span - size;
				const x = r('x') * width + 40 * Math.sin(f / (50 + i * 4) + i);
				const color = colors[i % colors.length];
				const rot = `rotateX(${r('a') * 360 + f * (0.8 + r('b') * 1.6)}deg) rotateY(${r('c') * 360 + f * (0.6 + r('d') * 1.4)}deg)`;
				const blur = Math.abs(depth - 0.55) * 10;
				const base: CSSProperties = {position: 'absolute', left: x - size / 2, top: y, width: size, height: size,
					filter: blur > 1.5 ? `blur(${blur.toFixed(1)}px)` : undefined, opacity: 0.35 + depth * 0.5};
				const kind = i % 3;
				if (kind === 0) return <div key={i} style={{...base, borderRadius: '50%', border: `${size * 0.13}px solid ${color}`, boxSizing: 'border-box', transform: rot}} />;
				if (kind === 1) return <div key={i} style={{...base, borderRadius: '50%', background: `radial-gradient(circle at 34% 30%, #ffffffee 0%, ${color} 36%, ${color} 62%, #00000070 100%)`}} />;
				return <div key={i} style={{...base, height: size * 0.42, borderRadius: size, background: `linear-gradient(180deg, #ffffff99, ${color} 45%, #00000055)`, transform: rot}} />;
			})}
		</AbsoluteFill>
	);
};

/** Perspective floor grid rushing towards the camera (retro 3D stage). `horizon` = vanishing point height (0..1). */
export const Grid3D: React.FC<{readonly color: string; readonly opacity?: number; readonly speed?: number; readonly horizon?: number; readonly cell?: number}> = ({
	color, opacity = 0.3, speed = 4, horizon = 0.45, cell = 130,
}) => {
	const f = useCurrentFrame();
	const fade = `linear-gradient(to bottom, transparent ${horizon * 100}%, black ${horizon * 100 + 28}%)`;
	return (
		<AbsoluteFill style={{pointerEvents: 'none', perspective: 700, perspectiveOrigin: `50% ${horizon * 100}%`, overflow: 'hidden', opacity,
			maskImage: fade, WebkitMaskImage: fade}}>
			<div style={{position: 'absolute', left: '-150%', width: '400%', bottom: 0, height: '400%', transformOrigin: '50% 100%', transform: 'rotateX(82deg)',
				backgroundImage: `linear-gradient(${color} 3px, transparent 3px), linear-gradient(90deg, ${color} 3px, transparent 3px)`,
				backgroundSize: `${cell}px ${cell}px`, backgroundPosition: `0 ${(f * speed) % cell}px`}} />
		</AbsoluteFill>
	);
};

/* ------------------------------------------------------------------ light & texture */

/** Soft out-of-focus light discs drifting slowly (screen blend: brightens, never muddies). */
export const Bokeh: React.FC<{readonly color: string; readonly count?: number; readonly opacity?: number; readonly seed?: string}> = ({
	color, count = 12, opacity = 0.35, seed = 'bk',
}) => {
	const f = useCurrentFrame();
	const {width, height} = useVideoConfig();
	return (
		<AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'screen', opacity}}>
			{Array.from({length: count}, (_, i) => {
				const r = (k: string) => random(`${seed}${k}${i}`);
				const size = 60 + r('s') * 180;
				const x = r('x') * width + 50 * Math.sin(f / (70 + i * 5) + i);
				const y = ((r('y') * (height + size) - f * (0.3 + r('v') * 0.6)) % (height + size) + height + size) % (height + size) - size / 2;
				const tw = 0.55 + 0.45 * Math.sin(f / (18 + r('t') * 20) + i * 2);
				return <div key={i} style={{position: 'absolute', left: x - size / 2, top: y, width: size, height: size, borderRadius: '50%', opacity: tw,
					background: `radial-gradient(circle, ${color}66 0%, ${color}44 55%, ${color}00 71%)`, filter: `blur(${4 + r('b') * 8}px)`}} />;
			})}
		</AbsoluteFill>
	);
};

/** Four-point star sparkles twinkling around the centre of their box, from local frame `at`. */
export const Sparkles: React.FC<{readonly at: number; readonly color?: string; readonly count?: number; readonly radius?: number; readonly seed?: string}> = ({
	at, color = '#fff', count = 10, radius = 260, seed = 'sk',
}) => {
	const f = useCurrentFrame();
	return (
		<div style={{position: 'absolute', left: '50%', top: '50%', width: 0, height: 0, pointerEvents: 'none'}}>
			{Array.from({length: count}, (_, i) => {
				const r = (k: string) => random(`${seed}${k}${i}`);
				const life = 16 + r('l') * 14;
				const cycle = life + 14 + r('c') * 20;
				const d = f - at - Math.floor(r('d') * 20);
				if (d < 0) return null;
				const c = d % cycle;
				if (c > life) return null;
				const k = Math.sin((c / life) * Math.PI);
				const ang = r('a') * Math.PI * 2;
				const rad = radius * (0.55 + r('r') * 0.6);
				const s = 18 + r('s') * 30;
				return (
					<svg key={i} width={s} height={s} viewBox="-10 -10 20 20" style={{position: 'absolute', left: Math.cos(ang) * rad - s / 2, top: Math.sin(ang) * rad - s / 2,
						scale: k, rotate: `${c * 4}deg`, filter: `drop-shadow(0 0 6px ${color})`, overflow: 'visible'}}>
						<path d="M0 -10 Q1.3 -1.3 10 0 Q1.3 1.3 0 10 Q-1.3 1.3 -10 0 Q-1.3 -1.3 0 -10Z" fill={color} />
					</svg>
				);
			})}
		</div>
	);
};

/** Comic-style radial speed lines that burst outward for `length` frames from local frame `at`. */
export const SpeedLines: React.FC<{readonly at: number; readonly color: string; readonly length?: number}> = ({at, color, length = 12}) => {
	const f = useCurrentFrame();
	const d = f - at;
	if (d < 0 || d > length) return null;
	const p = d / length;
	const mask = `radial-gradient(circle at 50% 50%, transparent ${16 + p * 26}%, black ${40 + p * 26}%)`;
	return (
		<AbsoluteFill style={{pointerEvents: 'none', opacity: (1 - p) * 0.9, scale: 1.6 + p * 0.8, rotate: `${at * 7}deg`,
			background: `repeating-conic-gradient(from 0deg at 50% 50%, ${color} 0deg 1.1deg, transparent 1.1deg 6.5deg)`, maskImage: mask, WebkitMaskImage: mask}} />
	);
};

/** Dark edges that pull the eye to the centre. */
export const Vignette: React.FC<{readonly strength?: number; readonly color?: string}> = ({strength = 0.4, color = '#000'}) => (
	<AbsoluteFill style={{pointerEvents: 'none', opacity: strength, background: `radial-gradient(ellipse 78% 62% at 50% 46%, transparent 50%, ${color} 135%)`}} />
);

/** Static film grain (frame-by-frame noise looks nice but makes files ~10x bigger). */
export const Grain: React.FC<{readonly opacity?: number; readonly blend?: CSSProperties['mixBlendMode']; readonly id?: string}> = ({
	opacity = 0.12, blend = 'overlay', id = 'fx-grain',
}) => {
	const {width, height} = useVideoConfig();
	return (
		<svg width={width} height={height} style={{position: 'absolute', inset: 0, mixBlendMode: blend, opacity, pointerEvents: 'none'}}>
			<filter id={id}>
				<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={7} stitchTiles="stitch" />
				<feColorMatrix type="saturate" values="0" />
			</filter>
			<rect width="100%" height="100%" filter={`url(#${id})`} />
		</svg>
	);
};
