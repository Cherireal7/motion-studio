// Pure route geometry for MapJourney (no Remotion imports, so tests can use it).
export type Pt = {x: number; y: number};
export const SAMPLES = 48; // points per leg

/** Smooth route through the stops: every leg bends sideways (alternating), then Catmull-Rom smooths the joins. */
export const routePoints = (stops: readonly Pt[], curve: number): {pts: Pt[]; stopIndex: number[]} => {
	const ctrl: Pt[] = [];
	stops.forEach((s, i) => {
		ctrl.push(s);
		const n = stops[i + 1];
		if (n) {
			const dx = n.x - s.x, dy = n.y - s.y;
			const side = i % 2 === 0 ? 1 : -1;
			ctrl.push({x: (s.x + n.x) / 2 - dy * curve * side, y: (s.y + n.y) / 2 + dx * curve * side});
		}
	});
	const at = (i: number) => ctrl[Math.max(0, Math.min(ctrl.length - 1, i))];
	const pts: Pt[] = [];
	const stopIndex: number[] = [0];
	for (let i = 0; i < ctrl.length - 1; i++) {
		const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
		const n = SAMPLES / 2;
		for (let k = 0; k < n; k++) {
			const t = k / n, t2 = t * t, t3 = t2 * t;
			pts.push({
				x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
				y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
			});
		}
		if (i % 2 === 1) stopIndex.push(pts.length);
	}
	pts.push(ctrl[ctrl.length - 1]);
	stopIndex[stopIndex.length - 1] = pts.length - 1;
	return {pts, stopIndex};
};

export const lerpPt = (pts: Pt[], f: number): Pt => {
	const c = Math.max(0, Math.min(pts.length - 1, f));
	const i = Math.min(pts.length - 2, Math.floor(c));
	const t = c - i;
	return {x: pts[i].x + (pts[i + 1].x - pts[i].x) * t, y: pts[i].y + (pts[i + 1].y - pts[i].y) * t};
};
