// Colour for timeline clips, as numbers an SVG filter can use: one lookup table per channel plus a
// saturation factor. Pure functions (tested); the same tables drive the app's preview and the render.
import looksFile from '../../presets/looks.json';

export type LookCurve = {description: string; saturation: number; r: number[]; g: number[]; b: number[]};
export const LOOKS = (looksFile as {looks: Record<string, LookCurve>}).looks;
export const LOOK_IDS = Object.keys(LOOKS) as [string, ...string[]];

export type GradeInput = {
	look?: string;
	lookStrength?: number; // 0..1
	exposure?: number; // stops, -2..2
	contrast?: number; // -1..1
	saturation?: number; // 0..2
	temperature?: number; // -1 cool .. 1 warm
	tint?: number; // -1 green .. 1 magenta
	balance?: number[]; // per-channel gain from auto balance
};

const POINTS = 17;
const PIVOT = 0.435;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export const isGraded = (g: GradeInput) =>
	Boolean((g.look && LOOKS[g.look] && (g.lookStrength ?? 1) > 0) || g.exposure || g.contrast || (g.saturation ?? 1) !== 1 || g.temperature || g.tint || g.balance);

/** Tables for feFuncR/G/B (type="table") and the value for feColorMatrix type="saturate". */
export const gradeTables = (g: GradeInput): {r: number[]; g: number[]; b: number[]; saturate: number} => {
	const look = g.look ? LOOKS[g.look] : undefined;
	const k = look ? clamp01(g.lookStrength ?? 1) : 0;
	const gain = 2 ** (g.exposure ?? 0);
	const con = 1 + (g.contrast ?? 0);
	const temp = g.temperature ?? 0, tint = g.tint ?? 0;
	const bal = g.balance && g.balance.length === 3 ? g.balance : [1, 1, 1];
	const channel = (curve: number[] | undefined, mul: number) => Array.from({length: POINTS}, (_, i) => {
		const x = i / (POINTS - 1);
		let v = x * mul * gain; // balance, white balance and exposure act on the picture first
		v = (v - PIVOT) * con + PIVOT;
		v = clamp01(v);
		if (curve) { // then the look's tone curve, mixed in by strength
			const f = v * (POINTS - 1), a = Math.floor(f), t = f - a;
			const looked = curve[a] + ((curve[Math.min(POINTS - 1, a + 1)] ?? curve[a]) - curve[a]) * t;
			v = v + (looked - v) * k;
		}
		return Number(clamp01(v).toFixed(4));
	});
	return {
		r: channel(look?.r, bal[0] * (1 + 0.14 * temp) * (1 + 0.06 * tint)),
		g: channel(look?.g, bal[1] * (1 - 0.1 * tint)),
		b: channel(look?.b, bal[2] * (1 - 0.14 * temp) * (1 + 0.06 * tint)),
		saturate: Number((Math.max(0, g.saturation ?? 1) * (look ? 1 + (look.saturation - 1) * k : 1)).toFixed(3)),
	};
};
