import {useVideoConfig} from 'remotion';

export type Format = 'vertical' | 'square' | 'landscape';

export const useFormat = (): Format => {
	const {width, height} = useVideoConfig();
	if (height > width * 1.2) return 'vertical';
	if (width > height * 1.2) return 'landscape';
	return 'square';
};

/**
 * Safe area in pixels. Vertical social video keeps clear of the platform UI
 * (top bar ~10%, caption/buttons bottom ~20%, right action column ~12%).
 */
export const useSafeArea = () => {
	const {width, height} = useVideoConfig();
	const f = useFormat();
	if (f === 'vertical') {
		return {top: height * 0.1, bottom: height * 0.2, left: width * 0.07, right: width * 0.12};
	}
	return {top: height * 0.08, bottom: height * 0.08, left: width * 0.07, right: width * 0.07};
};

/** Base unit that scales with the shorter side: keeps sizes consistent across 9:16, 1:1, 16:9. */
export const useUnit = () => {
	const {width, height} = useVideoConfig();
	return Math.min(width, height) / 100;
};

/**
 * Font size that keeps a headline inside `maxWidthPx` on `maxLines` lines.
 * Approximation: average glyph ≈ 0.55em (Latin) / 0.8em (Ethiopic) wide.
 */
export const fitFontSize = (text: string, maxWidthPx: number, maxLines: number, preferred: number) => {
	const ethiopic = (text.match(/[ሀ-᎟ⶀ-⷟꬀-꬯]/g) ?? []).length;
	const latin = text.length - ethiopic;
	const ems = latin * 0.55 + ethiopic * 0.8;
	const fits = (maxWidthPx * maxLines * 0.92) / Math.max(1, ems);
	return Math.max(12, Math.min(preferred, fits));
};

/** Width available for text inside the safe area. */
export const useVideoWidthInner = () => {
	const {width} = useVideoConfig();
	const s = useSafeArea();
	return width - s.left - s.right;
};
