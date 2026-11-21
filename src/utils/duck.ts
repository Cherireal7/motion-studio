// Pure ducking maths (tested).
/** Volume factor at time t: `amount` inside a range, 1 outside, with a short ramp on both sides. */
export const duckGain = (t: number, ranges: [number, number][], amount: number, ramp = 0.35): number => {
	let g = 1;
	for (const [a, b] of ranges) {
		if (t <= a - ramp || t >= b + ramp) continue;
		const k = t < a ? (t - (a - ramp)) / ramp : t > b ? ((b + ramp) - t) / ramp : 1;
		g = Math.min(g, 1 - (1 - amount) * k);
	}
	return g;
};
