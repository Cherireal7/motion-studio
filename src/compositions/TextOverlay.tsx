import type {CSSProperties, ReactNode} from 'react';
import {AbsoluteFill, Easing, type CalculateMetadataFunction, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {z} from 'zod';
import {AnimatedText} from '../components/AnimatedText';
import {Icon} from '../components/graphics';
import {Scene} from '../components/Scene';
import {StyledText} from '../components/StyledText';
import {textOverlaySchema, type TextOverlayKind} from '../schemas/TextOverlay';
import {fontStack} from '../theme/typefaces';
import {fitFontSize, useUnit, useVideoWidthInner} from '../utils/layout';

type Props = z.infer<typeof textOverlaySchema>;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const calculateTextOverlayMetadata: CalculateMetadataFunction<Props> = ({props}) => ({
	durationInFrames: Math.round(props.seconds * 30),
});

/** Small supporting line (Inter), fades/rises in after `delay` frames. */
const Sub: React.FC<{readonly children: ReactNode; readonly size: number; readonly color: string; readonly delay?: number; readonly style?: CSSProperties}> = ({
	children, size, color, delay = 10, style,
}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const p = spring({frame: f - delay, fps, config: {damping: 200}});
	return <div style={{fontFamily: fontStack('inter'), fontWeight: 600, fontSize: size, color, lineHeight: 1.25, opacity: p, translate: `0 ${(1 - p) * size * 0.4}px`, ...style}}>{children}</div>;
};

/**
 * TRANSPARENT text overlay for your editor (Resolve or CapCut). Render with alpha (ProRes 4444).
 * kind = text type, style = look, typeface = font, motion = entrance.
 */
export const TextOverlay: React.FC<Props> = (props) => {
	const {kind, text, secondary, items, value, prefix, suffix, style, typeface, motion, position, align, color, accent, panel, size} = props;
	const f = useCurrentFrame();
	const {fps, durationInFrames} = useVideoConfig();
	const u = useUnit() * size;
	const inner = useVideoWidthInner();
	const out = spring({frame: f - (durationInFrames - 0.45 * fps), fps, config: {damping: 200}});
	const flex = align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start';
	const soft = `${color}d9`;
	const main = (fontSize: number, extra?: {delay?: number; style?: CSSProperties}) => (
		<AnimatedText text={text} fontSize={fontSize} color={color} accent={accent} textStyle={style} typeface={typeface} motion={motion}
			align={align} delay={extra?.delay ?? 4} style={extra?.style} />
	);
	const pop = (delay: number, bouncy = true) => spring({frame: f - delay, fps, config: bouncy ? {damping: 12, stiffness: 170} : {damping: 200}});

	const KINDS: Record<TextOverlayKind, () => ReactNode> = {
		title: () => (
			<>
				{main(fitFontSize(text, inner, 3, u * 11))}
				{secondary ? <Sub size={u * 4.2} color={soft} delay={14} style={{textAlign: align, marginTop: u * 2}}>{secondary}</Sub> : null}
			</>
		),
		subtitle: () => main(fitFontSize(text, inner, 2, u * 5.4)),
		quote: () => (
			<>
				<div style={{fontFamily: fontStack('playfair'), fontWeight: 900, fontSize: u * 24, lineHeight: 0.7, height: u * 11, color: accent, scale: pop(2), transformOrigin: flex === 'center' ? '50% 50%' : flex === 'flex-end' ? '100% 50%' : '0 50%', textAlign: align}}>“</div>
				{main(fitFontSize(text, inner, 5, u * 7.2), {delay: 8})}
				{secondary ? <Sub size={u * 3.8} color={soft} delay={26} style={{textAlign: align, marginTop: u * 3}}>— {secondary}</Sub> : null}
			</>
		),
		callout: () => {
			const line = interpolate(f, [6, 16], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
			const box = pop(12, false);
			return (
				<div style={{display: 'flex', alignItems: 'center', flexDirection: align === 'right' ? 'row-reverse' : 'row'}}>
					<div style={{width: u * 3.2, height: u * 3.2, borderRadius: '50%', background: accent, border: `${u * 0.5}px solid ${color}`, boxSizing: 'border-box', scale: pop(2), flexShrink: 0}} />
					<div style={{width: u * 9 * line, height: u * 0.5, background: color, flexShrink: 0}} />
					<div style={{background: panel, border: `${u * 0.4}px solid ${color}`, borderRadius: u * 2, padding: `${u * 1.8}px ${u * 3}px`, opacity: box,
						scale: interpolate(box, [0, 1], [0.85, 1]), transformOrigin: align === 'right' ? '100% 50%' : '0 50%', maxWidth: inner - u * 14}}>
						{main(fitFontSize(text, inner - u * 22, 2, u * 5.8), {delay: 14})}
						{secondary ? <Sub size={u * 3.6} color={soft} delay={22} style={{marginTop: u * 0.6}}>{secondary}</Sub> : null}
					</div>
				</div>
			);
		},
		chapter: () => {
			const line = interpolate(f, [4, 20], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
			return (
				<>
					{secondary ? <Sub size={u * 3.4} color={accent} delay={2} style={{fontFamily: fontStack('mono'), fontWeight: 700, letterSpacing: '0.28em', textTransform: 'uppercase', textAlign: align}}>{secondary}</Sub> : null}
					<div style={{height: u * 0.7, width: u * 22 * line, background: accent, borderRadius: u, margin: `${u * 2}px 0 ${u * 2.4}px`, alignSelf: flex}} />
					{main(fitFontSize(text, inner, 2, u * 9.5), {delay: 10})}
				</>
			);
		},
		stat: () => {
			const p = interpolate(f, [6, 6 + 1.3 * fps], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
			const shown = `${prefix}${Math.round(value * p).toLocaleString('en-US')}${suffix}`;
			const full = `${prefix}${Math.round(value).toLocaleString('en-US')}${suffix}`;
			return (
				<>
					<div style={{opacity: interpolate(f, [2, 8], [0, 1], clamp), scale: interpolate(pop(2, false), [0, 1], [0.8, 1]), transformOrigin: flex === 'center' ? '50% 50%' : '0 50%'}}>
						<StyledText textStyle={style} typeface={typeface} fontSize={fitFontSize(full, inner, 1, u * 22)} color={color} accent={accent} align={align}
							style={{fontVariantNumeric: 'tabular-nums'}}>{shown}</StyledText>
					</div>
					<Sub size={fitFontSize(text, inner, 2, u * 4.8)} color={color} delay={16} style={{textAlign: align, marginTop: u * 1.5, fontWeight: 800}}>{text}</Sub>
					{secondary ? <Sub size={u * 3.2} color={soft} delay={24} style={{textAlign: align, marginTop: u}}>{secondary}</Sub> : null}
				</>
			);
		},
		list: () => (
			<>
				{main(fitFontSize(text, inner, 2, u * 7))}
				<div style={{display: 'flex', flexDirection: 'column', gap: u * 2.2, marginTop: u * 3.5, alignItems: flex}}>
					{items.map((it, i) => {
						const p = spring({frame: f - (16 + i * 9), fps, config: {damping: 200}});
						return (
							<div key={`${i}-${it}`} style={{display: 'flex', alignItems: 'center', gap: u * 2, opacity: p, translate: `${(1 - p) * -u * 5}px 0`}}>
								<div style={{width: u * 5, height: u * 5, borderRadius: u * 1.4, background: accent, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
									<Icon name="check" size={u * 3} color={panel} strokeWidth={16} />
								</div>
								<div style={{fontFamily: fontStack(typeface === 'auto' ? 'inter' : typeface), fontWeight: 600, fontSize: fitFontSize(it, inner - u * 8, 1, u * 4.6), color, lineHeight: 1.25}}>{it}</div>
							</div>
						);
					})}
				</div>
			</>
		),
		cta: () => {
			const inP = pop(3);
			const at = Math.round(1.3 * fps);
			const press = interpolate(f, [at - 4, at, at + 7], [1, 0.93, 1], clamp);
			const fs = fitFontSize(text, inner - u * 16, 1, u * 6);
			return (
				<>
					<div style={{alignSelf: flex, scale: inP * press, background: accent, borderRadius: u * 10, padding: `${u * 2.6}px ${u * 6}px`, boxShadow: `0 ${u * 1.4}px ${u * 4}px rgba(0,0,0,0.3)`}}>
						<AnimatedText text={text} fontSize={fs} color={panel} typeface={typeface === 'auto' ? 'poppins' : typeface} motion={motion} delay={8} align="center" />
					</div>
					{secondary ? <Sub size={u * 3.4} color={soft} delay={20} style={{textAlign: align, marginTop: u * 2.4}}>{secondary}</Sub> : null}
				</>
			);
		},
		price: () => {
			const strike = interpolate(f, [14, 24], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
			return (
				<>
					{secondary ? (
						<div style={{alignSelf: flex, position: 'relative', marginBottom: u * 1.6}}>
							<Sub size={u * 5} color={soft} delay={2}>{secondary}</Sub>
							<div style={{position: 'absolute', left: '-4%', top: '52%', height: u * 0.6, width: `${108 * strike}%`, background: accent, borderRadius: u, rotate: '-4deg', transformOrigin: '0 50%'}} />
						</div>
					) : null}
					{main(fitFontSize(text, inner - u * 10, 1, u * 11), {delay: 8})}
				</>
			);
		},
		stamp: () => {
			const drop = pop(2);
			return (
				<div style={{display: 'flex', alignItems: 'center', gap: u * 2.2, flexDirection: align === 'right' ? 'row-reverse' : 'row', alignSelf: flex}}>
					<div style={{translate: `0 ${(drop - 1) * u * 14}px`, opacity: interpolate(f, [2, 6], [0, 1], clamp), filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.3))'}}>
						<Icon name="location-pin" size={u * 9} color={accent} />
					</div>
					<div style={{display: 'flex', flexDirection: 'column', gap: u * 0.6}}>
						{main(fitFontSize(text, inner - u * 14, 1, u * 5.6), {delay: 8})}
						{secondary ? <Sub size={u * 3} color={soft} delay={18} style={{fontFamily: fontStack('mono'), fontWeight: 400, letterSpacing: '0.06em', textAlign: align}}>{secondary}</Sub> : null}
					</div>
				</div>
			);
		},
		handle: () => {
			const inP = pop(3, false);
			const btn = pop(20);
			return (
				<div style={{alignSelf: flex, display: 'flex', alignItems: 'center', gap: u * 2, background: panel, borderRadius: u * 10, padding: `${u * 1.6}px ${u * 2}px`,
					boxShadow: `0 ${u}px ${u * 3}px rgba(0,0,0,0.3)`, opacity: inP, translate: `0 ${(1 - inP) * u * 6}px`, maxWidth: inner}}>
					<div style={{width: u * 9, height: u * 9, borderRadius: '50%', background: accent, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
						fontFamily: fontStack('poppins'), fontWeight: 800, fontSize: u * 5, color: panel}}>@</div>
					{main(fitFontSize(text, inner - u * (secondary ? 38 : 18), 1, u * 5.6), {delay: 8})}
					{secondary ? (
						<div style={{scale: btn, background: accent, color: panel, borderRadius: u * 6, padding: `${u * 1.1}px ${u * 2.4}px`, fontFamily: fontStack('inter'), fontWeight: 800, fontSize: u * 3.6, flexShrink: 0, marginLeft: u}}>{secondary}</div>
					) : <div style={{width: u}} />}
				</div>
			);
		},
	};

	const render = KINDS[kind] ?? KINDS.title;
	return (
		<AbsoluteFill>
			<Scene style={{justifyContent: position === 'top' ? 'flex-start' : position === 'bottom' ? 'flex-end' : 'center'}}>
				<div style={{display: 'flex', flexDirection: 'column', alignItems: 'stretch', opacity: 1 - out, translate: `0 ${out * u * 3}px`}}>
					{render()}
				</div>
			</Scene>
		</AbsoluteFill>
	);
};

export {textOverlaySchema};
