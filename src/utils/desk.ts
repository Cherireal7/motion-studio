// Pure geometry and timing for DeskStory: where every tile lies on the desk and where the camera is at
// any second. No Remotion imports, so tests can use it.
import type {DeskTile, DeskTileOf, DeskWallItem} from '../schemas/DeskStory';
import type {SfxRole} from '../theme/sfx';

export type Size = {readonly w: number; readonly h: number};
export type Pt = {readonly x: number; readonly y: number};
/** A box given by its centre, turned `rot` degrees. */
export type Box = Pt & {readonly w: number; readonly h: number; readonly rot: number};

export const DESK = {
	/** share of the frame a plain tile extends past the view on every side, so roll and drift never show its edge */
	bleed: 0.08,
	/** the same for a photo print: small, so a picture composed for the frame is shown almost whole */
	photoBleed: 0.025,
	/** desk between two neighbours, as a share of the mean frame side */
	gap: 0.12,
	/** how far the zoom drops in the middle of a move (1 → 0.84) */
	dip: 0.16,
	/** slow push-in while the camera holds on a tile */
	push: 0.035,
	/** degrees the world leans into a move */
	tilt: 7,
	/** default seconds of a move between tiles */
	travel: 0.8,
	/** seconds of a hop between cluster panels */
	hop: 0.45,
} as const;

/** Default cue times, in seconds after the camera arrives on the tile. Components and sound cues share them. */
export const DESK_AT = {heading: 0, kicker: 0.25, stamp: 0.75, note: 1, sticker: 0.35, line: 1.2, stat: 0.05, statStep: 0.45} as const;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeInOut = (p: number) => {
	const c = clamp01(p);
	return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};
const smooth = (a: number, b: number, v: number) => {
	const c = clamp01((v - a) / (b - a));
	return c * c * (3 - 2 * c);
};
const turn = (p: Pt, deg: number): Pt => {
	const r = (deg * Math.PI) / 180;
	return {x: p.x * Math.cos(r) - p.y * Math.sin(r), y: p.x * Math.sin(r) + p.y * Math.cos(r)};
};
const landscape = (f: Size) => f.w > f.h;

// ---------------------------------------------------------------------------------------------------
// Layout inside the two long tile types
// ---------------------------------------------------------------------------------------------------

/** Where a wall item's label sits: under a corner of its frame, or beside it (a phone is narrow, so its label stands next to it). */
export type WallTag = 'below-left' | 'below-right' | 'left' | 'right';
export type WallLayout = {readonly w: number; readonly h: number; readonly axis: 'x' | 'y'; readonly items: readonly Box[]; readonly stops: readonly Pt[]; readonly heading: Box | null;
	readonly tags: readonly WallTag[]; /** width kept free for a label that stands beside its frame */ readonly tagW: number};
export type ClusterLayout = {readonly w: number; readonly h: number; readonly cols: number; readonly rows: number; readonly panels: readonly Box[]; readonly stops: readonly Pt[]; readonly heading: Box | null};

const ITEM_ROTS = [-2.2, 1.8, -1.3, 2.4, -1.7, 1.2];

/** Size of one wall item's frame (without its label). Large on purpose: about 78 % of the frame width in 9:16, 40 % in 16:9. */
export const wallItemSize = (it: Pick<DeskWallItem, 'frame' | 'imageAspect'>, f: Size): Size => {
	const land = landscape(f), u = Math.min(f.w, f.h) / 100;
	if (it.frame === 'phone') {
		const h = f.h * (land ? 0.5 : 0.46);
		return {w: h * 0.49, h};
	}
	const w = f.w * (land ? {browser: 0.4, print: 0.34, card: 0.34}[it.frame] : {browser: 0.78, print: 0.7, card: 0.74}[it.frame]);
	if (it.frame === 'card') return {w, h: w * 0.56};
	const bar = it.frame === 'browser' ? u * 4.4 : 0;
	const aspect = it.imageAspect ?? (it.frame === 'browser' ? 1.6 : 1.4);
	const maxH = f.h * (land ? 0.58 : 0.42);
	const h = w / aspect + bar;
	return h <= maxH ? {w, h} : {w: (maxH - bar) * aspect, h: maxH};
};

/** Items along the ride with alternating side offsets and small turns, the camera stop for each, all relative to the tile centre. */
export const wallLayout = (tile: DeskTileOf<'wall'>, f: Size): WallLayout => {
	const land = landscape(f), u = Math.min(f.w, f.h) / 100;
	const axis = tile.axis && tile.axis !== 'auto' ? tile.axis : land ? 'x' : 'y';
	const sizes = tile.items.map((it) => wallItemSize(it, f));
	const tagW = f.w * (land ? 0.17 : 0.4), tagGap = u * 3.5;
	// a phone and the label beside it are laid out as one group
	const groupW = (k: number) => (tile.items[k].frame === 'phone' ? sizes[k].w + tagGap + tagW : sizes[k].w);
	const len = (k: number) => (axis === 'y' ? sizes[k].h : groupW(k));
	const gap = axis === 'y' ? f.h * 0.07 : f.w * 0.045;
	// where an item's centre sits on screen (share of the height): the caption band below stays free
	const lift = (0.5 - (land ? 0.4 : 0.37)) * f.h;
	let a = 0;
	const raw = sizes.map((s, k) => {
		if (k > 0) a += len(k - 1) / 2 + gap + len(k) / 2;
		const side = k % 2 === 0 ? -1 : 1, phone = tile.items[k].frame === 'phone';
		const c = side * (axis === 'y' ? f.w * (phone ? 0.01 : 0.04) : f.h * 0.05);
		const centre: Pt = axis === 'y' ? {x: c, y: a} : {x: a, y: c};
		const item: Box = {x: centre.x + (phone ? side * (groupW(k) / 2 - s.w / 2) : 0), y: centre.y, ...s, rot: ITEM_ROTS[k % ITEM_ROTS.length]};
		const stop: Pt = axis === 'y' ? {x: c * 0.35, y: a + lift} : {x: a, y: c * 0.35 + lift};
		const tag: WallTag = phone ? (side < 0 ? 'right' : 'left') : axis === 'y' && k % 2 === 1 ? 'below-right' : 'below-left';
		return {item, stop, tag};
	});
	const first = raw[0].item, n = raw.length;
	const heading: Box | null = !tile.heading ? null : axis === 'y'
		? {x: 0, y: first.y - first.h / 2 - f.h * (land ? 0.1 : 0.085), w: f.w * (land ? 0.5 : 0.84), h: f.h * (land ? 0.12 : 0.09), rot: -1.5}
		: {x: raw[0].stop.x - len(0) / 2 - f.w * (land ? 0.135 : 0.32), y: -f.h * 0.02, w: f.w * (land ? 0.2 : 0.5), h: f.h * 0.34, rot: -1.5};
	const bx = f.w * DESK.bleed, by = f.h * DESK.bleed;
	const x0 = axis === 'y' ? -f.w / 2 - bx - f.w * 0.02 : Math.min(raw[0].stop.x - f.w / 2, heading ? heading.x - heading.w / 2 : Infinity) - bx;
	const x1 = axis === 'y' ? f.w / 2 + bx + f.w * 0.02 : raw[n - 1].stop.x + f.w / 2 + bx;
	const y0 = axis === 'y' ? Math.min(raw[0].stop.y - f.h / 2, heading ? heading.y - heading.h / 2 : Infinity) - by : lift - f.h / 2 - by - f.h * 0.025;
	const y1 = axis === 'y' ? raw[n - 1].stop.y + f.h / 2 + by : lift + f.h / 2 + by + f.h * 0.025;
	const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
	const shift = <T extends Pt>(p: T): T => ({...p, x: p.x - cx, y: p.y - cy});
	return {w: x1 - x0, h: y1 - y0, axis, items: raw.map((r) => shift(r.item)), stops: raw.map((r) => shift(r.stop)), heading: heading ? shift(heading) : null, tags: raw.map((r) => r.tag), tagW};
};

/** Panels in a compact grid, visited in a zigzag so every hop goes to a neighbour. */
export const clusterLayout = (tile: DeskTileOf<'cluster'>, f: Size): ClusterLayout => {
	const land = landscape(f), n = tile.items.length;
	const cols = land ? (n <= 3 ? n : n === 4 ? 2 : 3) : n <= 2 ? 1 : 2;
	const rows = Math.ceil(n / cols);
	const pw = f.w * (land ? 0.6 : 0.86), ph = f.h * (land ? 0.6 : 0.46);
	const gx = f.w * (land ? 0.035 : 0.05), gy = f.h * (land ? 0.05 : 0.035);
	const lift = (0.5 - (land ? 0.455 : 0.395)) * f.h;
	const raw: Box[] = tile.items.map((_, k) => {
		const r = Math.floor(k / cols), i = k % cols, c = r % 2 === 0 ? i : cols - 1 - i;
		return {x: (c - (cols - 1) / 2) * (pw + gx), y: (r - (rows - 1) / 2) * (ph + gy), w: pw, h: ph, rot: [-0.7, 0.6, -0.4, 0.8][k % 4]};
	});
	const stopsRaw = raw.map((p) => ({x: p.x, y: p.y + lift}));
	const heading: Box | null = tile.heading ? {x: raw[0].x, y: raw[0].y - ph / 2 - f.h * (land ? 0.048 : 0.043), w: pw, h: f.h * (land ? 0.07 : 0.055), rot: 0} : null;
	const bx = f.w * DESK.bleed, by = f.h * DESK.bleed;
	const xs = stopsRaw.map((s) => s.x), ys = stopsRaw.map((s) => s.y);
	const x0 = Math.min(...xs) - f.w / 2 - bx, x1 = Math.max(...xs) + f.w / 2 + bx;
	const y0 = Math.min(...ys) - f.h / 2 - by, y1 = Math.max(...ys) + f.h / 2 + by;
	const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
	const shift = <T extends Pt>(p: T): T => ({...p, x: p.x - cx, y: p.y - cy});
	return {w: x1 - x0, h: y1 - y0, cols, rows, panels: raw.map(shift), stops: stopsRaw.map(shift), heading: heading ? shift(heading) : null};
};

// ---------------------------------------------------------------------------------------------------
// The desk: every tile placed, with its timing
// ---------------------------------------------------------------------------------------------------

export type TileBox = {readonly w: number; readonly h: number; readonly stops: readonly Pt[]; readonly wall?: WallLayout; readonly cluster?: ClusterLayout};

/** Outer size of a tile and the camera stops inside it (relative to its centre). Plain tiles are the frame plus a bleed margin, with one stop. */
export const tileBox = (tile: DeskTile, f: Size): TileBox => {
	if (tile.type === 'wall') {
		const wall = wallLayout(tile, f);
		return {w: wall.w, h: wall.h, stops: wall.stops, wall};
	}
	if (tile.type === 'cluster') {
		const cluster = clusterLayout(tile, f);
		return {w: cluster.w, h: cluster.h, stops: cluster.stops, cluster};
	}
	const bleed = tile.type === 'photo' || tile.type === 'clip' ? DESK.photoBleed : DESK.bleed;
	return {w: f.w * (1 + 2 * bleed), h: f.h * (1 + 2 * bleed), stops: [{x: 0, y: 0}]};
};

export type Placed = TileBox & {
	readonly i: number;
	readonly tile: DeskTile;
	/** centre on the desk, in frame pixels */
	readonly cx: number;
	readonly cy: number;
	readonly rot: number;
	/** second the camera has arrived */
	readonly at: number;
	/** seconds of the move into this tile (0 for the first) */
	readonly travel: number;
	/** second the camera leaves for the next tile (the end of the video for the last) */
	readonly leave: number;
	/** arrival second at each stop; times[0] === at */
	readonly times: readonly number[];
};

const STEP = {E: [1, 0], S: [0, 1], NE: [1, -0.5], SE: [1, 0.5], N: [0, -1], W: [-1, 0]} as const;
type Dir = keyof typeof STEP;
/** The meander: right, down, right, up-right, down, right, down-right, up. Collisions fall through to the next free direction. */
const PATTERN: readonly Dir[] = ['E', 'S', 'E', 'NE', 'S', 'E', 'SE', 'N'];
const FALLBACK: readonly Dir[] = ['E', 'S', 'SE', 'NE', 'N', 'W'];
const TILE_ROTS = [0, -1.4, 1.1, -0.7, 1.6, -1.1, 0.8];

export const deskGap = (f: Size) => ((f.w + f.h) / 2) * DESK.gap;
/** A point given relative to a tile's centre (before its turn), on the desk. */
export const toDesk = (p: Pick<Placed, 'cx' | 'cy' | 'rot'>, local: Pt): Pt => {
	const r = turn(local, p.rot);
	return {x: p.cx + r.x, y: p.cy + r.y};
};

const hits = (a: {cx: number; cy: number; w: number; h: number}, b: {cx: number; cy: number; w: number; h: number}, pad: number) =>
	Math.abs(a.cx - b.cx) < (a.w + b.w) / 2 + pad && Math.abs(a.cy - b.cy) < (a.h + b.h) / 2 + pad;

/**
 * Places every tile on the desk and works out the timing. Tiles are visited in order of `at`. A tile with
 * `x` and `y` goes exactly there (frame units); the others follow the meander so each lies next to the one
 * before it, about `DESK.gap` apart, in a direction that changes from move to move. Deterministic.
 */
export const layoutDesk = (tiles: readonly DeskTile[], f: Size, duration: number): Placed[] => {
	const order = tiles.map((tile, k) => ({tile, k})).sort((a, b) => a.tile.at - b.tile.at || a.k - b.k).map((o) => o.tile);
	const gap = deskGap(f);
	const placed: Placed[] = [];
	let auto = 0;
	order.forEach((tile, i) => {
		const box = tileBox(tile, f);
		const long = box.stops.length > 1;
		const rot = tile.rot ?? (long || tile.type === 'map' ? 0 : TILE_ROTS[i % TILE_ROTS.length]);
		const prev = placed[i - 1];
		let cx = 0, cy = 0;
		if (tile.x !== undefined && tile.y !== undefined) {
			cx = tile.x * f.w;
			cy = tile.y * f.h;
		} else if (prev) {
			const exit = toDesk(prev, prev.stops[prev.stops.length - 1]);
			const entry = turn(box.stops[0], rot);
			// a tile whose camera path runs down or right should not be entered from its far end
			const blocked: readonly Dir[] = box.wall ? (box.wall.axis === 'y' ? ['N'] : ['W']) : box.cluster ? ['N', 'W'] : [];
			const tries = [PATTERN[auto % PATTERN.length], ...FALLBACK].filter((d, k, all) => all.indexOf(d) === k && !blocked.includes(d));
			let best: {x: number; y: number; score: number} | null = null;
			for (const d of tries) {
				const [sx, sy] = STEP[d];
				let x = exit.x - entry.x, y = exit.y - entry.y;
				if (sx !== 0) x = prev.cx + sx * (prev.w / 2 + gap + box.w / 2);
				if (Math.abs(sy) === 1) y = prev.cy + sy * (prev.h / 2 + gap + box.h / 2);
				else if (sy !== 0) y += sy * f.h;
				if (placed.some((q) => hits({cx: x, cy: y, w: box.w, h: box.h}, q, gap * 0.4))) continue;
				// how long the move is, compared with a move to a plain neighbour in that direction
				const usual = Math.hypot(sx * (f.w * (1 + 2 * DESK.bleed) + gap), sy * (f.h * (1 + 2 * DESK.bleed) + gap));
				const score = Math.hypot(x + entry.x - exit.x, y + entry.y - exit.y) / usual;
				if (score <= 1.3) {
					best = {x, y, score};
					break;
				}
				if (!best || score < best.score) best = {x, y, score};
			}
			if (!best) {
				// boxed in on every side: start a new column to the right of everything
				const right = Math.max(...placed.map((q) => q.cx + q.w / 2));
				best = {x: right + gap + box.w / 2, y: exit.y - entry.y, score: 0};
			}
			cx = best.x;
			cy = best.y;
			auto++;
		}
		const prevLast = prev ? prev.times[prev.times.length - 1] : 0;
		const travel = prev ? Math.max(0.15, Math.min(tile.travel ?? DESK.travel, tile.at - prevLast - 0.2)) : 0;
		const sub = tile.type === 'wall' || tile.type === 'cluster' ? tile.items : [];
		let times: number[] = [tile.at];
		for (let k = 1; k < box.stops.length; k++) times.push(Math.max(times[k - 1] + 0.25, sub[k]?.at ?? 0));
		if (box.wall && times.length > 2) {
			// Even out uneven gaps: halfway between the given times and a ride at constant speed. The camera is then
			// within a fraction of a second of every item's `at`, and the ride has no stop-start rhythm.
			const D = stopDistances(box.stops), span = times[times.length - 1] - times[0], total = D[D.length - 1];
			times = times.map((T, k) => 0.5 * T + 0.5 * (times[0] + (span * D[k]) / total));
		}
		placed.push({...box, i, tile, cx, cy, rot, at: tile.at, travel, leave: duration, times});
	});
	return placed.map((p, i) => (placed[i + 1] ? {...p, leave: Math.max(p.at, placed[i + 1].at - placed[i + 1].travel)} : p));
};

// ---------------------------------------------------------------------------------------------------
// The camera
// ---------------------------------------------------------------------------------------------------

/**
 * Second a wall item lands on the paper: the first one while the camera is still on its way, every later
 * one just after the camera has passed the item before it, so it is already there when it comes into view.
 */
export const wallLandAt = (p: Pick<Placed, 'times' | 'at'>, k: number): number => (k === 0 ? p.at - 0.55 : p.times[k - 1] + 0.12 * (p.times[k] - p.times[k - 1]));

/**
 * A smooth, never-decreasing curve through the points (times[k], values[k]). Monotone cubic (Fritsch-Carlson)
 * with zero speed at both ends, so a ride with short and uneven gaps between its stops eases through every
 * stop instead of stopping and starting.
 */
export const glide = (times: readonly number[], values: readonly number[], t: number): number => {
	const n = times.length;
	if (n < 2 || t <= times[0]) return values[0];
	if (t >= times[n - 1]) return values[n - 1];
	const h = (k: number) => times[k + 1] - times[k];
	const secant = (k: number) => (values[k + 1] - values[k]) / h(k);
	const slope = (k: number) => {
		if (k <= 0 || k >= n - 1) return 0;
		const a = h(k - 1), b = h(k), da = secant(k - 1), db = secant(k);
		return da * db <= 0 ? 0 : (3 * (a + b)) / ((2 * b + a) / da + (b + 2 * a) / db); // weighted harmonic mean of the two secants
	};
	let k = 0;
	while (k < n - 2 && t >= times[k + 1]) k++;
	const d = h(k), s = (t - times[k]) / d, s2 = s * s, s3 = s2 * s;
	return (2 * s3 - 3 * s2 + 1) * values[k] + (s3 - 2 * s2 + s) * d * slope(k) + (-2 * s3 + 3 * s2) * values[k + 1] + (s3 - s2) * d * slope(k + 1);
};

/** Distance along the stops of a tile, from the first stop to each one. */
export const stopDistances = (stops: readonly Pt[]): number[] => {
	const out = [0];
	for (let k = 1; k < stops.length; k++) out.push(out[k - 1] + Math.hypot(stops[k].x - stops[k - 1].x, stops[k].y - stops[k - 1].y));
	return out;
};

/**
 * How far the camera has come inside a tile with several stops, as a fractional stop index. A wall is one
 * continuous ride that passes every item without stopping (its speed in pixels is what is kept smooth); a
 * cluster holds on each panel and hops to the next.
 */
export const rideProgress = (p: Pick<Placed, 'times' | 'tile' | 'stops'>, t: number): number => {
	const T = p.times, n = T.length;
	if (n < 2 || t <= T[0]) return 0;
	if (t >= T[n - 1]) return n - 1;
	let k = 0;
	if (p.tile.type !== 'cluster') {
		const D = stopDistances(p.stops);
		const d = glide(T, D, t);
		while (k < n - 2 && d >= D[k + 1]) k++;
		return k + clamp01((d - D[k]) / Math.max(1e-6, D[k + 1] - D[k]));
	}
	while (k < n - 2 && t >= T[k + 1]) k++;
	const hop = Math.min(DESK.hop, (T[k + 1] - T[k]) * 0.6);
	return k + easeInOut((t - (T[k + 1] - hop)) / hop);
};

type Hold = Pt & {readonly zoom: number};
/** Camera position (relative to the tile centre) and zoom while the tile is the current one. */
const holdPose = (p: Placed, t: number): Hold => {
	if (p.stops.length === 1) {
		const hold = Math.max(0.5, p.leave - p.at);
		const total = Math.min(0.06, DESK.push * Math.max(1, hold / 4));
		return {...p.stops[0], zoom: 1 + total * clamp01((t - p.at) / hold)};
	}
	const g = rideProgress(p, t), k = Math.min(p.stops.length - 2, Math.floor(g)), e = g - k;
	const a = p.stops[k], b = p.stops[k + 1];
	return {x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), zoom: p.tile.type === 'cluster' ? 1 - 0.05 * Math.sin(Math.PI * e) : 1};
};
const deskPose = (p: Placed, t: number): Hold => {
	const h = holdPose(p, t);
	return {...toDesk(p, h), zoom: h.zoom};
};

export type Pose = {
	readonly x: number;
	readonly y: number;
	readonly zoom: number;
	/** degrees; equals the current tile's turn while holding */
	readonly roll: number;
	/** tile the camera is on or moving to */
	readonly cur: number;
	/** tile it is coming from (same as `cur` while holding) */
	readonly from: number;
	/** eased progress of the move, 1 while holding */
	readonly e: number;
};

/** The camera without its idle drift and lean: holding on a tile, or easing from one tile's exit to the next tile's entry. */
export const poseAt = (placed: readonly Placed[], t: number): Pose => {
	let i = 0;
	while (i < placed.length - 1 && t >= placed[i + 1].at - placed[i + 1].travel) i++;
	const cur = placed[i];
	if (i > 0 && t < cur.at) {
		const prev = placed[i - 1];
		const a = deskPose(prev, cur.at - cur.travel), b = deskPose(cur, cur.at);
		const e = easeInOut((t - (cur.at - cur.travel)) / cur.travel);
		return {x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), zoom: lerp(a.zoom, b.zoom, e) * (1 - DESK.dip * Math.sin(Math.PI * e)), roll: lerp(prev.rot, cur.rot, e), cur: i, from: i - 1, e};
	}
	return {...deskPose(cur, t), roll: cur.rot, cur: i, from: i, e: 1};
};

export type Camera = Pose & {
	/** degrees for CSS rotateX / rotateY: the world leans so that the side the camera is heading for falls away */
	readonly tiltX: number;
	readonly tiltY: number;
	/** how fast the picture moves across the screen, in pixels a second (after roll and zoom) */
	readonly vx: number;
	readonly vy: number;
};

/** The camera at second `t`: pose, a small idle drift (it never fully stops) and the lean into the current move. */
export const cameraAt = (placed: readonly Placed[], t: number, f: Size): Camera => {
	const p = poseAt(placed, t);
	const a = poseAt(placed, t - 0.1), b = poseAt(placed, t + 0.1);
	const vx = (b.x - a.x) / 0.2, vy = (b.y - a.y) / 0.2;
	const r = (p.roll * Math.PI) / 180;
	const sx = vx * Math.cos(r) + vy * Math.sin(r), sy = -vx * Math.sin(r) + vy * Math.cos(r);
	return {
		...p,
		x: p.x + f.w * 0.005 * Math.sin(t * 0.53 + 1),
		y: p.y + f.h * 0.005 * Math.sin(t * 0.41 + 2.2),
		tiltY: DESK.tilt * Math.tanh(sx / f.w / 1.6),
		tiltX: -DESK.tilt * Math.tanh(sy / f.h / 1.6),
		vx: sx * p.zoom,
		vy: sy * p.zoom,
	};
};

/** Whether any part of a tile can be inside the view (a generous circle around the camera, so tilt and roll are covered). */
export const isVisible = (p: Placed, cam: Pick<Pose, 'x' | 'y' | 'zoom'>, f: Size, margin = 0.12): boolean => {
	const l = turn({x: cam.x - p.cx, y: cam.y - p.cy}, -p.rot);
	const ex = Math.max(0, Math.abs(l.x) - p.w / 2), ey = Math.max(0, Math.abs(l.y) - p.h / 2);
	return Math.hypot(ex, ey) <= (Math.hypot(f.w, f.h) / 2 / cam.zoom) * 1.15 + margin * Math.max(f.w, f.h);
};

const BACKDROP: Record<DeskTile['type'], 'dark' | 'ink' | 'paper' | 'none'> = {photo: 'dark', quote: 'ink', wall: 'paper', cluster: 'paper', map: 'none', title: 'none', stats: 'none', words: 'none', list: 'none', chat: 'none', terminal: 'none', kit: 'none', clip: 'dark', end: 'none'};

/**
 * What the spoken-word captions need behind them at second `t`: a dark scrim over photo tiles, a soft paper
 * band over walls and clusters (things pass under the captions there), and light ink on dark tiles.
 */
export const captionBackdrop = (placed: readonly Placed[], t: number): {readonly dark: number; readonly paper: number; readonly tone: 'light' | 'dark'} => {
	const p = poseAt(placed, t);
	const w = p.cur === p.from ? 1 : smooth(0.3, 0.75, p.e);
	const share = (kind: 'dark' | 'ink' | 'paper') => (BACKDROP[placed[p.cur].tile.type] === kind ? w : 0) + (p.from !== p.cur && BACKDROP[placed[p.from].tile.type] === kind ? 1 - w : 0);
	const dark = share('dark');
	return {dark, paper: share('paper'), tone: dark + share('ink') > 0.5 ? 'dark' : 'light'};
};

// ---------------------------------------------------------------------------------------------------
// Sound cues
// ---------------------------------------------------------------------------------------------------

export type DeskCue = {readonly at: number; readonly role: SfxRole; readonly volume: number};
const VIGNETTE_ROLE: Record<string, SfxRole> = {translate: 'highlight', read: 'transition', sketch: 'draw', code: 'text', think: 'pin', none: 'picture'};

/** Every sound cue of the video in time order, as roles for `sfxPicker()` (tactile sounds that rotate; no whooshes). */
export const deskCues = (placed: readonly Placed[]): DeskCue[] => {
	const out: DeskCue[] = [];
	const add = (at: number, role: SfxRole, volume: number) => {
		if (at >= 0) out.push({at, role, volume});
	};
	for (const p of placed) {
		const s = p.tile;
		if (p.i > 0) add(s.at - 0.12, s.type === 'photo' || s.type === 'clip' ? 'picture' : 'transition', 0.2);
		if ('stamp' in s && s.stamp) add(s.stampAt ?? s.at + DESK_AT.stamp, 'stamp', 0.26);
		if (s.type === 'title') add(s.headingAt ?? s.at + DESK_AT.heading, 'text', 0.16);
		if ((s.type === 'photo' || s.type === 'clip') && s.kicker) add(s.kickerAt ?? s.at + DESK_AT.kicker, 'text', 0.18);
		if (s.type === 'chat') s.messages.forEach((m, k) => add(m.at ?? s.at + 0.25 + k * 0.95, m.from === 'me' ? 'highlight' : 'text', 0.17));
		if (s.type === 'terminal') {
			let next = s.at + 0.15;
			s.lines.forEach((l) => {
				const at = l.at ?? next, typedLine = (l.kind ?? 'cmd') === 'cmd' || l.kind === 'say';
				next = at + (typedLine ? l.text.length * 0.028 + 0.3 : 0.22);
				if (typedLine) add(at, 'text', 0.13);
			});
			if (s.progress) add(s.progress.at + s.progress.seconds, 'stamp', 0.22);
		}
		if (s.type === 'kit') s.items.forEach((it, k) => add(it.at ?? s.at + 0.1 + k * 0.5, 'stamp', 0.22));
		if ((s.type === 'kit' || s.type === 'clip') && s.credit) add(s.at + 1.4, 'end', 0.18);
		if (s.type === 'wall') s.items.forEach((it, k) => {
			add(wallLandAt(p, k), it.frame === 'card' ? 'stamp' : 'picture', 0.2);
		});
		if (s.type === 'cluster') s.items.forEach((it, k) => {
			if (k > 0) add(p.times[k] - 0.2, 'transition', 0.14);
			add(p.times[k] + 0.3, VIGNETTE_ROLE[it.vignette], 0.16);
			if (it.stamp && it.vignette === 'translate') add(p.times[k] + 0.55 + 0.8 * Math.max(1, it.from?.length ?? 2), 'stamp', 0.22);
		});
		if (s.type === 'stats') s.items.forEach((it, k) => add(it.at ?? s.at + DESK_AT.stat + k * DESK_AT.statStep, 'stamp', 0.24));
		if (s.type === 'words') s.items.forEach((it, k) => add(it.at ?? s.at + DESK_AT.stat + k * 0.6, k % 3 === 1 ? 'stamp' : 'highlight', 0.24));
		if (s.type === 'list') {
			const start = s.rowsAt ?? s.at + 0.1;
			s.items.forEach((it, k) => {
				if (k === 0 || it.group) add(start + k * 0.15, 'text', 0.13);
			});
			if (s.credit) add(start + s.items.length * 0.15 + 0.3, 'end', 0.2);
		}
		if (s.type === 'quote' && s.mark) add(s.at + 0.35, 'highlight', 0.16);
		if (s.type === 'end') add(s.at + 0.2, 'end', 0.24);
		(s.stickers ?? []).forEach((st) => add(st.at ?? s.at + DESK_AT.sticker, 'pin', 0.12));
	}
	return out.sort((a, b) => a.at - b.at);
};

// ---------------------------------------------------------------------------------------------------
// Desk dressing
// ---------------------------------------------------------------------------------------------------

export const DOODLE_KINDS = ['ring', 'asterisk', 'scribble', 'cross', 'spiral', 'ticks'] as const;
export type Doodle = {
	readonly kind: 'arrow' | 'scrap' | (typeof DOODLE_KINDS)[number];
	/** centre on the desk */
	readonly x: number;
	readonly y: number;
	readonly rot: number;
	/** arrow: its length; scrap: its width; others: their diameter */
	readonly size: number;
	/** index of the tile the camera is moving to when it passes this */
	readonly move: number;
	readonly pattern?: 'grid' | 'ruled';
};

/**
 * Things lying on the desk in the gaps between tiles, so the camera never crosses bare paper: an arrow
 * along every move, a second doodle on the other side of the route, and a scrap of grid or ruled paper
 * poking out from under the tiles. Deterministic (no randomness): the same tiles give the same desk.
 */
export const deskDressing = (placed: readonly Placed[], f: Size): Doodle[] => {
	const u = Math.min(f.w, f.h) / 100, out: Doodle[] = [];
	for (let i = 1; i < placed.length; i++) {
		const prev = placed[i - 1], cur = placed[i];
		const A = toDesk(prev, prev.stops[prev.stops.length - 1]), B = toDesk(cur, cur.stops[0]);
		const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy);
		if (len < 1) continue;
		// where the straight line leaves the first tile and enters the second (tile turns are small and ignored)
		const cross = (lo: number, hi: number, a: number, d: number, leaving: boolean) => (d > 0 ? ((leaving ? hi : lo) - a) / d : d < 0 ? ((leaving ? lo : hi) - a) / d : leaving ? Infinity : -Infinity);
		const viaX = cross(prev.cx - prev.w / 2, prev.cx + prev.w / 2, A.x, dx, true), viaY = cross(prev.cy - prev.h / 2, prev.cy + prev.h / 2, A.y, dy, true);
		const leave = clamp01(Math.min(viaX, viaY));
		const enter = clamp01(Math.max(leave, cross(cur.cx - cur.w / 2, cur.cx + cur.w / 2, A.x, dx, false), cross(cur.cy - cur.h / 2, cur.cy + cur.h / 2, A.y, dy, false)));
		const mid = (leave + enter) / 2, gap = (enter - leave) * len;
		const m = {x: A.x + dx * mid, y: A.y + dy * mid};
		// The gap is a strip of desk between the two tiles. Things are spread along the strip (not across the
		// route, which on a diagonal move would push them under a tile).
		const upright = viaX <= viaY, n = upright ? {x: 0, y: 1} : {x: 1, y: 0};
		const across = upright ? f.h : f.w, side = i % 2 === 0 ? 1 : -1;
		const put = (k: number): Pt => ({x: m.x + n.x * side * across * k, y: m.y + n.y * side * across * k});
		out.push({kind: 'scrap', ...put(0.4), rot: ((i * 37) % 24) - 12, size: u * 46, move: i, pattern: i % 2 === 0 ? 'grid' : 'ruled'});
		out.push({kind: 'arrow', ...put(0.14), rot: (Math.atan2(dy, dx) * 180) / Math.PI, size: Math.max(u * 9, Math.min(u * 22, gap * 0.92)), move: i});
		out.push({kind: DOODLE_KINDS[i % DOODLE_KINDS.length], ...put(-0.22), rot: (i * 47) % 360, size: u * 12, move: i});
		if (i % 3 === 1) out.push({kind: 'ring', ...put(-0.43), rot: 0, size: u * 20, move: i});
	}
	return out;
};
