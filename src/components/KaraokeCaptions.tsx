import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {FONT_FAMILY} from '../theme/fonts';
import {useSafeArea} from '../utils/layout';

/** One spoken word with times in seconds; words sharing a `cue` are shown together. */
export type CaptionWord = {readonly text: string; readonly start: number; readonly end: number; readonly cue: number};

/**
 * Social-style captions: one short phrase at a time on a dark pill, the word being spoken
 * lights up. Sits just above the platform UI zone (safe area bottom) and never overlaps it.
 * Word timings come from scripts/align-captions.py (script spelling + whisper timing).
 */
export const KaraokeCaptions: React.FC<{readonly words: CaptionWord[]; readonly accent: string; readonly size?: number}> = ({words, accent, size = 56}) => {
	const f = useCurrentFrame();
	const {fps, width} = useVideoConfig();
	const safe = useSafeArea();
	const t = f / fps;
	if (words.length === 0) return null;

	// Current cue: the last one that has started, kept on screen until 0.5 s after its last word.
	const cues = new Map<number, CaptionWord[]>();
	for (const w of words) cues.set(w.cue, [...(cues.get(w.cue) ?? []), w]);
	const list = [...cues.values()];
	let idx = -1;
	list.forEach((c, i) => { if (c[0].start <= t + 0.05) idx = i; });
	if (idx < 0) return null;
	const cue = list[idx];
	const next = list[idx + 1];
	const hideAt = Math.min(cue[cue.length - 1].end + 0.5, next ? next[0].start : Infinity);
	if (t > hideAt) return null;

	const inS = spring({frame: f - Math.round(cue[0].start * fps), fps, config: {damping: 17, stiffness: 220}});
	const outO = interpolate(t, [hideAt - 0.12, hideAt], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	return (
		<AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: safe.bottom + 24, pointerEvents: 'none'}}>
			<div style={{maxWidth: width - safe.left - safe.right + 40, background: '#141414e8', borderRadius: 30, padding: '16px 28px 20px',
				boxShadow: '0 14px 40px #0005', textAlign: 'center', opacity: Math.min(inS * 1.6, outO), translate: `0 ${(1 - inS) * 40}px`,
				scale: interpolate(inS, [0, 1], [0.92, 1])}}>
				<div style={{fontFamily: FONT_FAMILY, fontWeight: 800, fontSize: size, lineHeight: 1.22, color: '#fff', letterSpacing: '-0.01em'}}>
					{cue.map((w, i) => {
						const nextStart = cue[i + 1]?.start ?? hideAt;
						const on = t >= w.start && t < nextStart;
						const said = t >= w.start;
						const pop = spring({frame: f - Math.round(w.start * fps), fps, config: {damping: 12, stiffness: 260}});
						return (
							<span key={i} style={{display: 'inline-block', padding: '0 0.12em', margin: '0 0.02em', borderRadius: 12,
								background: on ? accent : 'transparent', color: on ? '#141414' : said ? '#fff' : '#ffffff8c',
								scale: on ? interpolate(pop, [0, 1], [0.9, 1.06]) : 1}}>
								{w.text}
							</span>
						);
					})}
				</div>
			</div>
		</AbsoluteFill>
	);
};
