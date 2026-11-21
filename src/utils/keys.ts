// Keyframes on timeline clips: a property changes over the clip's length. Pure (tested).
export type Key = {t: number; v: number};
export type Keys = Partial<Record<'scale' | 'x' | 'y' | 'opacity' | 'size' | 'volume', Key[]>>;

/** Value at `t` seconds into the clip: held before the first key and after the last, eased between keys. */
export const keyValue = (keys: Key[] | undefined, t: number, fallback: number): number => {
	if (!keys || keys.length === 0) return fallback;
	const ks = [...keys].sort((a, b) => a.t - b.t);
	if (t <= ks[0].t) return ks[0].v;
	for (let i = 1; i < ks.length; i++) {
		if (t <= ks[i].t) {
			const a = ks[i - 1], b = ks[i];
			const u = b.t === a.t ? 1 : (t - a.t) / (b.t - a.t);
			const e = u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2; // ease in and out
			return a.v + (b.v - a.v) * e;
		}
	}
	return ks[ks.length - 1].v;
};
