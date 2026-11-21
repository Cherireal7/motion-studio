import type {CSSProperties, ReactNode} from 'react';
import '../theme/fonts';
import {resolveTextStyle} from '../theme/textStyles';

/** SVG filter used by hollow-outline looks: the glyph grown by `radius`, minus the glyph itself. */
export const OutlineFilter: React.FC<{readonly outline?: {readonly id: string; readonly radius: number; readonly color: string}}> = ({outline}) =>
	outline ? (
		<svg width={0} height={0} style={{position: 'absolute'}} aria-hidden>
			<filter id={outline.id} x="-20%" y="-30%" width="140%" height="160%">
				<feMorphology in="SourceAlpha" operator="dilate" radius={outline.radius} result="grown" />
				<feComposite in="grown" in2="SourceAlpha" operator="out" result="ring" />
				<feFlood floodColor={outline.color} />
				<feComposite in2="ring" operator="in" />
			</filter>
		</svg>
	) : null;

/**
 * Static text in a named look (theme/textStyles). For animated entrances use `AnimatedText`
 * with `textStyle`. Unknown style ids fall back to `headline`.
 */
export const StyledText: React.FC<{
	readonly children: ReactNode;
	readonly textStyle?: string;
	readonly typeface?: string;
	readonly fontSize: number;
	readonly color: string;
	readonly accent?: string;
	readonly align?: CSSProperties['textAlign'];
	readonly style?: CSSProperties;
}> = ({children, textStyle, typeface, fontSize, color, accent, align = 'left', style}) => {
	const look = resolveTextStyle(textStyle, {color, accent: accent ?? color, fontSize, typeface});
	const text = <div style={{...look.container, textAlign: align, ...(look.box ? {} : style)}}><OutlineFilter outline={look.outline} /><span style={{display: 'inline-block', ...look.unit}}>{children}</span></div>;
	if (!look.box) return text;
	return (
		<div style={{display: 'flex', justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start', ...style}}>
			<div style={look.box}>{text}</div>
		</div>
	);
};
