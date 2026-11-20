import {Img, getStaticFiles, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Brand} from '../theme/brand';
import {FONT_FAMILY} from '../theme/fonts';

const initials = (name: string) =>
	name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0]).join('').toUpperCase();

/** Logo animation: ring draws on, mark pops in. Uses brand.logo if present, else initials. */
export const LogoMark: React.FC<{readonly brand: Brand; readonly size: number; readonly delay?: number}> = ({brand, size, delay = 0}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const ring = interpolate(frame - delay, [0, 0.8 * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const pop = spring({frame: frame - delay - 0.35 * fps, fps, config: {damping: 12, stiffness: 140}});
	const r = size / 2 - 6;
	const c = 2 * Math.PI * r;
	const hasLogo = brand.logo !== '' && getStaticFiles().some((f) => f.name === brand.logo);
	return (
		<div style={{position: 'relative', width: size, height: size}}>
			<svg width={size} height={size} style={{position: 'absolute', inset: 0, rotate: '-90deg'}}>
				<circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={brand.accent} strokeWidth={6}
					strokeDasharray={c} strokeDashoffset={c * (1 - ring)} strokeLinecap="round" />
			</svg>
			<div
				style={{
					position: 'absolute', inset: size * 0.12, borderRadius: '50%', background: brand.primary,
					display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
					scale: interpolate(pop, [0, 1], [0, 1]),
				}}
			>
				{hasLogo ? (
					<Img src={staticFile(brand.logo)} style={{width: '70%', height: '70%', objectFit: 'contain'}} />
				) : (
					<span style={{fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: size * 0.3, color: brand.text}}>
						{initials(brand.name)}
					</span>
				)}
			</div>
		</div>
	);
};
