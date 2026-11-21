// Cinematic caption logic (pure, importable by tests): one short line is split into the key word(s),
// shown large in the centre, and the remaining words, shown small in the gaps above and below.

const STOP = new Set(('a an the and or but so of to in on at for from with by as is are was were be been am it its this that these those ' +
	'i you he she we they me my your our their his her them us who what when where why how not no do does did have has had will would can could ' +
	'just kind like very really there here then than too also into over up down out about every some any all more most').split(' '));

export const splitWords = (text: string): string[] => text.trim().split(/\s+/).filter(Boolean);

/** Word indexes to emphasise. Given indexes win; otherwise the longest word that is not a filler word. */
export const pickEmphasis = (words: readonly string[], given?: readonly number[]): number[] => {
	const valid = [...new Set((given ?? []).filter((i) => Number.isInteger(i) && i >= 0 && i < words.length))].sort((a, b) => a - b);
	if (valid.length > 0 || words.length === 0) return valid;
	let best = 0;
	let score = -1;
	words.forEach((w, i) => {
		const bare = w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
		if (!bare) return;
		const s = (STOP.has(bare) ? 0 : 10) + Math.min(bare.length, 12) + i * 0.01;
		if (s > score) {
			score = s;
			best = i;
		}
	});
	return [best];
};

export type CinematicLayout = {
	readonly above: string[];
	readonly center: {readonly word: string; readonly strong: boolean}[];
	readonly below: string[];
};

/** above = words before the first key word, center = first..last key word, below = the rest. */
export const layoutLine = (text: string, emphasis?: readonly number[]): CinematicLayout => {
	const words = splitWords(text);
	if (words.length === 0) return {above: [], center: [], below: []};
	const e = pickEmphasis(words, emphasis);
	const first = e[0];
	const last = e[e.length - 1];
	return {
		above: words.slice(0, first),
		center: words.slice(first, last + 1).map((word, k) => ({word, strong: e.includes(first + k)})),
		below: words.slice(last + 1),
	};
};
