import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

// Inter (Latin) + Noto Sans Ethiopic (Amharic/Ge'ez), both SIL OFL 1.1 (see public/fonts/LICENSE-*).
// The browser picks the right font per character, so mixed English/Amharic lines just work.
const WEIGHTS = ['400', '600', '800'] as const;

export const fontsLoaded = Promise.all(
	WEIGHTS.flatMap((weight) => [
		loadFont({family: 'Inter', url: staticFile(`fonts/Inter-${weight}.woff2`), weight}),
		loadFont({family: 'Noto Sans Ethiopic', url: staticFile(`fonts/NotoSansEthiopic-${weight}.woff2`), weight}),
	]),
);

export const FONT_FAMILY = "Inter, 'Noto Sans Ethiopic', system-ui, sans-serif";
