import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';
import {FONT_FILES} from './typefaces';

// All typefaces are SIL OFL 1.1 (see public/fonts/LICENSE-*). Inter (Latin) + Noto Sans Ethiopic
// (Amharic/Ge'ez) are the defaults; the others are picked per text via TYPEFACES / text styles.
// The browser picks the right font per character, so mixed English/Amharic lines just work.
export const fontsLoaded = Promise.all(
	FONT_FILES.map(({family, file, weight, style}) => loadFont({family, url: staticFile(`fonts/${file}`), weight, style: style ?? 'normal'})),
);

export const FONT_FAMILY = "Inter, 'Noto Sans Ethiopic', system-ui, sans-serif";
export {TYPEFACES, TYPEFACE_IDS, fontStack, nearestWeight, type TypefaceId} from './typefaces';
