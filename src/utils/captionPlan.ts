// Pure planning for DynamicCaptions (no Remotion imports, so tests can use it).
import {pickEmphasis} from './cinematic';

export const CAPTION_LOOKS = ['stack', 'serif', 'inline', 'block', 'number'] as const;
export const CAPTION_ENTRANCES = ['pop', 'slam', 'slide', 'mask', 'letters', 'sweep', 'underline'] as const;
export const CAPTION_ALIGNS = ['center', 'left', 'right'] as const;
export type CaptionLook = (typeof CAPTION_LOOKS)[number];
export type CaptionEntrance = (typeof CAPTION_ENTRANCES)[number];
export type CaptionAlign = (typeof CAPTION_ALIGNS)[number];
export type CaptionOverride = {readonly look?: CaptionLook; readonly entrance?: CaptionEntrance; readonly align?: CaptionAlign; readonly key?: number};
export type CaptionPlan = {readonly look: CaptionLook; readonly entrance: CaptionEntrance; readonly align: CaptionAlign; readonly key: number; readonly shift: number};

const hasNumber = (w: string) => /\d/.test(w);
const hash = (s: string) => { let h = 7; for (const ch of s) h = (h * 31 + (ch.codePointAt(0) ?? 0)) % 100003; return h; };

/**
 * One plan per caption line. Deterministic: seeded by the line's position and words. A line with a
 * number or date becomes big type ('number'); otherwise looks and entrances rotate, and a line never
 * repeats the previous line's look or entrance. `overrides[lineIndex]` wins field by field.
 */
export const planCaptions = (lines: readonly (readonly string[])[], overrides: Readonly<Record<string, CaptionOverride>> = {}): CaptionPlan[] => {
	const plans: CaptionPlan[] = [];
	const free = CAPTION_LOOKS.filter((l) => l !== 'number');
	lines.forEach((words, i) => {
		const h = hash(`${i}:${words.join(' ')}`);
		const prev = plans[i - 1];
		const numberAt = words.findIndex(hasNumber);
		let look: CaptionLook = numberAt >= 0 ? 'number' : free[h % free.length];
		if (prev && look === prev.look && look !== 'number') look = free[(free.indexOf(look) + 1) % free.length];
		if (words.length === 1 && look === 'inline') look = 'stack';
		let entrance = CAPTION_ENTRANCES[Math.floor(h / 7) % CAPTION_ENTRANCES.length];
		if (prev && entrance === prev.entrance) entrance = CAPTION_ENTRANCES[(CAPTION_ENTRANCES.indexOf(entrance) + 1) % CAPTION_ENTRANCES.length];
		let align = CAPTION_ALIGNS[Math.floor(h / 53) % 4 === 3 ? 0 : Math.floor(h / 53) % 3];
		if (prev && prev.align !== 'center' && align === prev.align) align = 'center';
		const o = overrides[String(i)] ?? {};
		const key = o.key !== undefined && o.key >= 0 && o.key < words.length ? o.key : numberAt >= 0 ? numberAt : pickEmphasis(words)[0] ?? 0;
		plans.push({look: o.look ?? look, entrance: o.entrance ?? entrance, align: o.align ?? align, key, shift: ((h % 5) - 2) / 2});
	});
	return plans;
};
