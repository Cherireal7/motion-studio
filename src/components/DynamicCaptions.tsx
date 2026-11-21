import type {CSSProperties, ReactNode} from 'react';
import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {TYPEFACES} from '../theme/typefaces';
import {planCaptions, type CaptionOverride, type CaptionPlan} from '../utils/captionPlan';
import {useFormat, useSafeArea, useUnit} from '../utils/layout';
import type {CaptionWord} from './KaraokeCaptions';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const F = {sans: TYPEFACES.inter.stack, display: TYPEFACES.bebas.stack, cond: TYPEFACES.oswald.stack, serif: TYPEFACES.playfair.stack};
const TONE = {light: {ink: '#16150F', halo: '#EFEAE0'}, dark: {ink: '#F4F1E8', halo: '#0D0D10'}} as const;
const bare = (w: string) => w.replace(/[.,:;!?።፣፤፦]+$/u, '');
const ems = (w: string) => Array.from(w).reduce((n, ch) => n + (/[ሀ-᎟]/u.test(ch) ? 0.92 : /[A-Z0-9]/.test(ch) ? 0.62 : 0.52), 0);

type Props = {
	readonly words: CaptionWord[];
	readonly accent: string;
	/** Background behind the captions at a given second, so the text flips between dark and light ink. */
	readonly tone?: (t: number) => 'light' | 'dark';
	readonly overrides?: Readonly<Record<string, CaptionOverride>>;
};

/**
 * Spoken-word captions that change from line to line: the key word large, the rest small, a rotating
 * set of looks (stack, serif, inline, block, number) and entrances (pop, slam, slide, mask, letters,
 * sweep, underline), shifting left / centre / right inside the caption zone. Every word appears at its
 * own spoken time. Vertical video: the band above the platform UI; landscape: a lower third.
 */
export const DynamicCaptions: React.FC<Props> = ({words, accent, tone, overrides}) => {
	const frame = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const u = useUnit();
	const safe = useSafeArea();
	const land = useFormat() === 'landscape';
	const t = frame / fps;
	if (words.length === 0) return null;

	const byCue = new Map<number, CaptionWord[]>();
	for (const w of words) byCue.set(w.cue, [...(byCue.get(w.cue) ?? []), w]);
	const lines = [...byCue.values()];
	let idx = -1;
	lines.forEach((l, i) => { if (l[0].start <= t + 0.05) idx = i; });
	if (idx < 0) return null;
	const line = lines[idx];
	const next = lines[idx + 1];
	const hideAt = Math.min(line[line.length - 1].end + 0.55, next ? next[0].start : Infinity);
	if (t > hideAt) return null;
	const plan = planCaptions(lines.map((l) => l.map((w) => w.text)), overrides)[idx];
	const col = TONE[tone ? tone(t) : 'light'];
	const zoneW = width - safe.left - safe.right;
	const zoneH = land ? u * 17 : u * 30;
	const k = land ? 0.66 : 1; // a lower third is shallow: everything scales down
	const bottom = land ? height * 0.055 : safe.bottom + u * 1.5;
	const exit = interpolate(t, [hideAt - 0.12, hideAt], [1, 0], clamp);
	const halo = `0 0 ${u * 1.2}px ${col.halo}, 0 0 ${u * 0.5}px ${col.halo}`;
	const justify = plan.align === 'left' ? 'flex-start' : plan.align === 'right' ? 'flex-end' : 'center';

	const small = (w: CaptionWord, i: number, size = 4.7 * (land ? 0.8 : 1)): ReactNode => {
		const p = spring({frame: frame - Math.round(w.start * fps), fps, config: {damping: 200, stiffness: 180}});
		return <span key={i} style={{display: 'inline-block', fontFamily: F.sans, fontWeight: 600, fontSize: u * size, color: col.ink, opacity: p, translate: `0 ${(1 - p) * u * 1.2}px`, textShadow: halo}}>{bare(w.text)}</span>;
	};
	const row = (ws: CaptionWord[], from: number, size?: number) => ws.length === 0 ? null : (
		<div style={{display: 'flex', flexWrap: 'wrap', gap: `0 ${u * 1.1}px`, justifyContent: justify}}>{ws.map((w, k) => small(w, from + k, size))}</div>
	);

	/** The key word, entering in the line's own way at the moment it is spoken. */
	const big = (w: CaptionWord, style: CSSProperties, maxEm: number): ReactNode => {
		const text = bare(w.text);
		const size = Math.min(maxEm * k, (zoneW * 0.94) / (u * Math.max(1.6, ems(text))));
		const f0 = frame - Math.round(w.start * fps);
		const s = f0 / fps;
		const pop = spring({frame: f0, fps, config: {damping: 12, stiffness: 190}});
		const soft = spring({frame: f0, fps, config: {damping: 200, stiffness: 150}});
		const draw = interpolate(s, [0.08, 0.5], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
		const e = plan.entrance;
		const base: CSSProperties = {position: 'relative', display: 'inline-block', fontSize: u * size, lineHeight: 1.02, color: col.ink, textShadow: halo, whiteSpace: 'nowrap', ...style};
		const motion: CSSProperties =
			e === 'pop' ? {scale: interpolate(pop, [0, 1], [0.55, 1]), opacity: Math.min(1, pop * 2)}
			: e === 'slam' ? {scale: interpolate(soft, [0, 1], [1.9, 1]), opacity: Math.min(1, soft * 3)}
			: e === 'slide' ? {translate: `${(1 - soft) * u * (plan.align === 'right' ? 9 : -9)}px 0`, opacity: soft}
			: e === 'mask' ? {clipPath: `inset(${(1 - soft) * 100 - soft * 25}% -6% -25% -6%)`, translate: `0 ${(1 - soft) * u * 2}px`}
			: {opacity: e === 'letters' ? 1 : Math.min(1, soft * 2.5)};
		return (
			<span style={{...base, ...motion}}>
				{e === 'sweep' ? <span style={{position: 'absolute', left: '-3%', right: '-3%', top: '14%', bottom: '6%', background: accent, opacity: col === TONE.dark ? 0.55 : 1, transformOrigin: 'left center', scale: `${draw} 1`, rotate: '-1deg', borderRadius: u * 0.5, zIndex: 0}} /> : null}
				<span style={{position: 'relative', zIndex: 1, textShadow: e === 'sweep' ? 'none' : halo}}>
					{e === 'letters' ? Array.from(text).map((ch, i) => {
						const lp = spring({frame: f0 - i * 1.3, fps, config: {damping: 14, stiffness: 200}});
						return <span key={i} style={{display: 'inline-block', opacity: Math.min(1, lp * 2), translate: `0 ${(1 - lp) * u * 3}px`}}>{ch === ' ' ? '\u00A0' : ch}</span>;
					}) : text}
				</span>
				{e === 'underline' ? <span style={{position: 'absolute', left: 0, right: 0, bottom: '-4%', height: u * 0.75, background: accent, transformOrigin: 'left center', scale: `${draw} 1`, borderRadius: u, boxShadow: `0 0 ${u * 0.6}px ${col.halo}`}} /> : null}
			</span>
		);
	};

	const key = line[plan.key];
	const before = line.slice(0, plan.key), after = line.slice(plan.key + 1);
	let body: ReactNode;
	if (plan.look === 'inline') {
		body = (
			<div style={{display: 'flex', flexWrap: 'wrap', gap: `${u * 0.4}px ${u * 1.5}px`, justifyContent: justify, maxWidth: zoneW}}>
				{line.map((w, k) => {
					const p = spring({frame: frame - Math.round(w.start * fps), fps, config: {damping: 15, stiffness: 220}});
					const on = t >= w.start && t < (line[k + 1]?.start ?? hideAt);
					return (
						<span key={k} style={{position: 'relative', display: 'inline-block', fontFamily: F.sans, fontWeight: 800, fontSize: u * (k === plan.key ? 7.4 : 5.6) * (land ? 0.8 : 1), letterSpacing: '-0.01em', color: col.ink, textShadow: on ? 'none' : halo,
							opacity: t >= w.start ? 1 : 0.28, scale: interpolate(p, [0, 1], [0.9, 1]), padding: `0 ${u * 0.5}px`}}>
							{on ? <span style={{position: 'absolute', inset: `8% 0 2% 0`, background: accent, opacity: col === TONE.dark ? 0.5 : 1, borderRadius: u * 0.6, rotate: '-1deg'}} /> : null}
							<span style={{position: 'relative'}}>{bare(w.text)}</span>
						</span>
					);
				})}
			</div>
		);
	} else if (plan.look === 'block') {
		body = (
			<div style={{display: 'flex', flexWrap: 'wrap', gap: `${u * 0.9}px ${u * 0.9}px`, justifyContent: justify, maxWidth: zoneW}}>
				{line.map((w, k) => {
					const p = spring({frame: frame - Math.round(w.start * fps), fps, config: {damping: 13, stiffness: 210}});
					if (p <= 0.001) return null;
					const main = k === plan.key;
					return <span key={k} style={{display: 'inline-block', fontFamily: F.cond, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.03em', fontSize: u * (main ? 7.6 : 5) * (land ? 0.8 : 1), lineHeight: 1.1,
						color: main ? '#16150F' : col.halo, background: main ? accent : col.ink, padding: `${u * 0.3}px ${u * 1.4}px ${u * 0.5}px`, rotate: `${(k % 2 ? 1 : -1) * 1.2}deg`,
						scale: interpolate(p, [0, 1], [0.7, 1]), opacity: Math.min(1, p * 2), boxShadow: `0 ${u * 0.5}px ${u * 1.4}px #0003`}}>{bare(w.text)}</span>;
				})}
			</div>
		);
	} else {
		const style: CSSProperties = plan.look === 'serif' ? {fontFamily: F.serif, fontWeight: 700, fontStyle: 'italic'}
			: plan.look === 'number' ? {fontFamily: F.display, letterSpacing: '0.01em', color: col === TONE.dark ? accent : col.ink}
			: {fontFamily: F.sans, fontWeight: 800, letterSpacing: '-0.025em'};
		body = (
			<div style={{display: 'flex', flexDirection: 'column', alignItems: justify, gap: u * 0.5 * k}}>
				{row(before, 0)}
				{big(key, style, plan.look === 'number' ? 17 : plan.look === 'serif' ? 11.5 : 12.5)}
				{row(after, plan.key + 1)}
			</div>
		);
	}
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			<div style={{position: 'absolute', left: safe.left, width: zoneW, bottom, height: zoneH, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: justify,
				textAlign: plan.align, opacity: exit, translate: `0 ${plan.shift * u * (land ? 0.8 : 2.6)}px`}}>{body}</div>
		</AbsoluteFill>
	);
};

export type {CaptionPlan};
