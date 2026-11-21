import {AbsoluteFill, getStaticFiles, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Brand} from '../theme/brand';
import {FONT_FAMILY} from '../theme/fonts';
import {useSafeArea, useUnit} from '../utils/layout';
import {EditCredit} from './EditCredit';
import {Burst, Kinetic, LightRays, Logo3D, Shapes3D, Shockwave, Sparkles, Text3D} from './fx';

const has = (src: string) => src !== '' && getStaticFiles().some((f) => f.name === src);

/** Moment (local frames) the logo lands; parents sync shake/flash/SFX to it. */
export const END_LOGO_LANDS = 14;

/**
 * Brand end card: 3D logo flies in spinning and lands with shockwaves + confetti + sparkles,
 * extruded 3D title, subtitle, shining CTA. Transparent: put a background (or video) behind it.
 * Centred in the vertical safe area so the platform UI never covers it.
 */
export const EndCard3D: React.FC<{
	readonly brand: Brand; readonly title: string; readonly subtitle: string; readonly cta: string; readonly rays?: boolean; readonly credit?: string;
}> = ({brand, title, subtitle, cta, rays = true, credit}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const u = useUnit();
	const safe = useSafeArea();
	const L = END_LOGO_LANDS;
	const ctaPop = spring({frame: f - (L + 16), fps, config: {damping: 10, stiffness: 160}});
	const breathe = 1 + 0.03 * Math.sin((Math.max(0, f - L - 46) / fps) * Math.PI * 1.6);
	return (
		<AbsoluteFill>
			{rays ? <LightRays color="#ffffff" opacity={0.13} at={L - 4} /> : null}
			<Shapes3D colors={['#ffffff', brand.accent, brand.secondary]} count={12} seed="end" opacity={0.75} />
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingTop: safe.top, paddingBottom: safe.bottom, gap: u * 3}}>
				<div style={{position: 'relative'}}>
					<Burst at={L} colors={['#ffffff', brand.accent, '#FFD166', brand.secondary]} count={50} power={1.05} />
					<Shockwave at={L} color="#ffffff" size={u * 34} />
					<Shockwave at={L + 5} color={brand.accent} size={u * 30} />
					{has(brand.logo) ? <Logo3D src={staticFile(brand.logo)} size={u * 30} depthColor={brand.secondary} at={0} spin={540} /> : null}
					<Sparkles at={L + 4} radius={u * 24} />
				</div>
				<Text3D text={title} at={L - 2} stagger={3} depth={10} depthColor={brand.secondary} style={{fontSize: u * 10.5, color: brand.text}} />
				{subtitle ? (
					<div style={{fontFamily: FONT_FAMILY, fontWeight: 600, fontSize: u * 4.6, color: brand.text, textAlign: 'center', textShadow: '0 3px 12px #0005'}}>
						<Kinetic text={subtitle} at={L + 8} stagger={2} />
					</div>
				) : null}
				{cta ? (
					<div style={{position: 'relative', marginTop: u * 2, borderRadius: 999, scale: interpolate(ctaPop, [0, 1], [0.4, 1]) * breathe,
						opacity: interpolate(ctaPop, [0, 0.3], [0, 1], {extrapolateRight: 'clamp'})}}>
						<div style={{background: brand.text, color: brand.primary, fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: u * 5.2,
							padding: `${u * 2.9}px ${u * 6.2}px`, borderRadius: 999, boxShadow: `0 ${u * 2}px ${u * 6}px #0006, inset 0 -${u * 0.8}px 0 #0002`}}>
							{cta}
						</div>
						{/* attention ring: pulses out of the button every second once it has landed */}
						{f > L + 40 ? (
							<div style={{position: 'absolute', inset: 0, borderRadius: 999, border: `${u * 0.6}px solid ${brand.text}`,
								scale: 1 + 0.35 * (((f - L - 40) % fps) / fps), opacity: 0.7 * (1 - ((f - L - 40) % fps) / fps)}} />
						) : null}
					</div>
				) : null}
			</AbsoluteFill>
			<EditCredit text={credit} from={(L + 34) / fps} color={brand.text} />
		</AbsoluteFill>
	);
};
