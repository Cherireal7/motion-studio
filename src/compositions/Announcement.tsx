import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {z} from 'zod';
import {announcementSchema} from '../schemas/Announcement';
import {AnimatedText} from '../components/AnimatedText';
import {Background} from '../components/Background';
import {CallToAction} from '../components/CallToAction';
import {Music} from '../components/Music';
import {Scene} from '../components/Scene';
import {FONT_FAMILY} from '../theme/fonts';
import {fitFontSize, useUnit, useVideoWidthInner} from '../utils/layout';


/** 10 s offer/news card: badge drops in, headline builds, details + date, CTA, accent bars animate. */
export const Announcement: React.FC<z.infer<typeof announcementSchema>> = (p) => {
	const u = useUnit();
	const inner = useVideoWidthInner();
	const {fps} = useVideoConfig();
	return (
		<>
			<Background base={p.brand.background} colorA={p.brand.primary} colorB={p.brand.accent} intensity={0.4} />
			<Bars color={p.brand.primary} accent={p.brand.accent} />
			<Scene style={{justifyContent: 'center', gap: u * 4}}>
				<Badge text={p.label} color={p.brand.accent} textColor={p.brand.background} size={u * 4.5} />
				<AnimatedText text={p.headline} fontSize={fitFontSize(p.headline, inner, 4, u * 10)} color={p.brand.text} delay={0.5 * fps} stagger={3} />
				{p.details ? <AnimatedText text={p.details} fontSize={u * 4.4} color={`${p.brand.text}d0`} weight={400} delay={2.4 * fps} stagger={1} motion="fade" /> : null}
				{p.date ? <AnimatedText text={p.date} fontSize={u * 4.4} color={p.brand.accent} weight={600} delay={3.4 * fps} motion="fade" /> : null}
				{p.cta ? <div><CallToAction text={p.cta} color={p.brand.primary} textColor={p.brand.text} fontSize={u * 5} delay={4.4 * fps} /></div> : null}
			</Scene>
			<Music src={p.music} />
		</>
	);
};

const Badge: React.FC<{readonly text: string; readonly color: string; readonly textColor: string; readonly size: number}> = ({text, color, textColor, size}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const p = spring({frame, fps, config: {damping: 9, stiffness: 120}});
	return (
		<div style={{alignSelf: 'flex-start', fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: size, color: textColor, background: color,
			padding: `${size * 0.25}px ${size * 0.7}px`, borderRadius: size * 0.4, letterSpacing: '0.08em',
			translate: `0 ${interpolate(p, [0, 1], [-size * 3, 0])}px`, rotate: `${interpolate(p, [0, 1], [-14, -3])}deg`}}>
			{text}
		</div>
	);
};

const Bars: React.FC<{readonly color: string; readonly accent: string}> = ({color, accent}) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const bar = (i: number, c: string) => (
		<div key={i} style={{position: 'absolute', height: height * 0.012, borderRadius: 99, background: c, opacity: 0.8,
			top: height * (0.06 + i * 0.025), left: 0,
			width: interpolate(frame, [i * 4, i * 4 + fps], [0, width * (0.55 - i * 0.12)], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
				easing: (t) => 1 - (1 - t) ** 3})}} />
	);
	return <>{[bar(0, color), bar(1, accent), bar(2, color)]}</>;
};

export {announcementSchema};
