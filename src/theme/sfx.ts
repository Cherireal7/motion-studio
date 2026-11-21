// Sound-design palette. Each role has several different sounds; `pickSfx` rotates through them so two
// cues in a row never sound the same. Whooshes are rare on purpose: one option among the transitions,
// and never for text. Files live in public/audio/sfx (copied from the resolve-assist library).
export const SFX_PALETTE = {
	/** scene changes */
	transition: ['click-switch', 'paper-slide', 'tap-wood', 'page-turn', 'click-mechanical', 'swipe-short', 'shutter-soft'],
	/** a caption or text line appearing */
	text: ['click-soft', 'tap-wood-high', 'pencil-tick', 'typewriter-key', 'wood-block', 'ui-tick'],
	/** stamps, titles and other things that land */
	stamp: ['stamp-thunk', 'impact-thud', 'typewriter-bell'],
	/** highlighter and underline marks */
	highlight: ['marker-stroke', 'pen-scribble', 'tap-glass'],
	/** map pins, list items, small pop-ins */
	pin: ['pluck-accent', 'pluck-accent-high', 'pop-bubble', 'tap-glass'],
	/** a picture or document arriving */
	picture: ['paper-slide', 'tape-stick', 'shutter-soft'],
	/** graphs and lines drawing */
	draw: ['pen-scribble', 'marker-stroke', 'pencil-tick'],
	/** the last line or end card */
	end: ['bell-tiny', 'typewriter-bell', 'impact-thud'],
} as const;

export type SfxRole = keyof typeof SFX_PALETTE;

/** The n-th sound for a role (n = running count of cues of that role). Deterministic. */
export const pickSfx = (role: SfxRole, n: number): string => {
	const list = SFX_PALETTE[role];
	return list[((n % list.length) + list.length) % list.length];
};

/** A counter per role, for composing a whole video's cues in order. */
export const sfxPicker = () => {
	const counts: Partial<Record<SfxRole, number>> = {};
	return (role: SfxRole): string => {
		const n = counts[role] ?? 0;
		counts[role] = n + 1;
		return pickSfx(role, n);
	};
};
