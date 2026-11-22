import {zColor} from '@remotion/zod-types';
import {z} from 'zod';
import {CAPTION_ALIGNS, CAPTION_ENTRANCES, CAPTION_LOOKS} from '../utils/captionPlan';

// One continuous take over a paper desk: every scene is a tile (a sheet, a photo print, a wall of work, a
// cluster of small animations) lying on the desk, and the camera glides from tile to tile without a cut.
// All times are absolute seconds, so they can be driven from narration word times.
const sec = z.number().min(0).max(900);
const img = z.string().max(200).describe('Image in public/, e.g. "projects/<slug>/cat.jpg". Empty or a missing file = drawn placeholder');
const frac = z.number().min(-0.3).max(1.3);

export const DESK_TILE_TYPES = ['title', 'photo', 'wall', 'cluster', 'stats', 'words', 'list', 'chat', 'terminal', 'kit', 'clip', 'quote', 'map', 'end'] as const;
export const DESK_KIT_ICONS = ['spark', 'hex', 'film', 'laptop', 'wand', 'tools', 'terminal', 'mic', 'image', 'heart'] as const;
export const DESK_PEEK_SIDES = ['bottom-left', 'bottom-right', 'left', 'right'] as const;
export const DESK_TREATMENTS = ['plain', 'mono', 'duotone', 'grain'] as const;
export const DESK_VIGNETTES = ['translate', 'read', 'sketch', 'code', 'think', 'none'] as const;
export const DESK_FRAMES = ['browser', 'phone', 'print', 'card'] as const;
export const DESK_PAPERS = ['plain', 'grid', 'ruled', 'dots'] as const;

const treatment = z.enum(DESK_TREATMENTS).describe('How the picture is printed: plain, grainy black-and-white, two-colour, or colour with grain');
const picture = z.object({
	src: img,
	fg: img.optional().describe('Cut-out PNG of the subject with the same pixel size as src. With it the picture gets real depth: src (subject painted out) behind, fg in front'),
	focus: z.string().max(30).optional().describe('CSS object-position of the crop, e.g. "50% 30%". Default: centre on a photo tile (a picture made in the frame shape is then shown whole), "50% 30%" on cut-outs'),
	treatment: treatment.optional(),
});
const sticker = z.object({
	src: img.describe('Transparent cut-out PNG in public/'),
	x: z.number().min(-40).max(40).describe('Centre, in frame widths from the left edge of the tile view (0 to 1 is on screen; on a wall or cluster, the view at its first stop)'),
	y: z.number().min(-40).max(40).describe('Centre, in frame heights from the top edge of the tile view'),
	w: z.number().min(0.04).max(1.2).describe('Width as a share of the frame width'),
	rot: z.number().min(-180).max(180).optional(),
	at: sec.optional().describe('Second it pops in (default: 0.35 s after the camera arrives)'),
	z: z.number().min(0).max(300).optional().describe('Height above the paper in pixels (default 120): higher = stronger parallax'),
	outline: z.boolean().optional().describe('White die-cut edge like a sticker (default true)'),
});

const base = {
	at: sec.describe('Second the camera has ARRIVED on this tile. It stays the current tile until the camera leaves for the next one'),
	travel: z.number().min(0.15).max(4).optional().describe('Seconds of the camera move into this tile (default 0.8). The previous tile is left at at - travel'),
	x: z.number().min(-60).max(60).optional().describe('Tile centre in frame widths. Give x and y together; omit both for the automatic meander'),
	y: z.number().min(-60).max(60).optional().describe('Tile centre in frame heights'),
	rot: z.number().min(-10).max(10).optional().describe('Degrees the tile is turned on the desk; the camera rolls to match while it is current'),
	paper: z.enum(DESK_PAPERS).optional().describe('Pattern printed on the sheet (default: grid on walls, dots on clusters, plain elsewhere)'),
	stickers: z.array(sticker).max(8).optional().describe('Cut-outs that pop in and float above the tile'),
};
const stamp = {stamp: z.string().max(28).optional().describe('Rubber stamp, e.g. "SINCE 2019"'), stampAt: sec.optional()};
const note = {note: z.string().max(40).optional().describe('Small handwritten note with an arrow'), noteAt: sec.optional()};

const titleTile = z.object({...base, type: z.literal('title'),
	kicker: z.string().max(40).optional().describe('Small handwritten line above the heading, e.g. "Hi, I am"'),
	heading: z.string().min(1).max(40), headingAt: sec.optional(),
	sub: z.string().max(80).optional(), mark: z.string().max(40).optional().describe('Part of sub to highlight'),
	picture: picture.optional().describe('Taped cut-out beside (16:9) or above (9:16) the heading'), ...stamp, ...note});

const photoTile = z.object({...base, type: z.literal('photo'), picture,
	kicker: z.string().max(60).optional().describe('Big words over the picture'), kickerAt: sec.optional(),
	kickerPosition: z.enum(['top', 'bottom']).optional().describe('top (default), or bottom = just above the spoken-word captions'),
	kickerStyle: z.enum(['plain', 'labels']).optional().describe('plain (default): white words on a dark scrim. labels: every word on its own strip of cut paper'),
	enter: z.enum(['punch', 'calm', 'none']).optional().describe('punch (default): the picture lands with a quick 1.15 to 1 scale and a two-frame shake. calm: a slow push. none: still'),
	...stamp, stampX: frac.optional(), stampY: frac.optional(), ...note, noteX: frac.optional().describe('Left edge of the note, share of the frame width'), noteY: frac.optional()});

const wallItem = z.object({
	frame: z.enum(DESK_FRAMES).describe('browser: drawn window with the screenshot. phone: drawn phone. print: taped photo. card: typed index card (no image needed)'),
	image: img.optional(), imageAspect: z.number().min(0.3).max(3).optional().describe('Width / height of the picture area (default 1.6 browser, 1.4 print; a phone is always tall)'),
	focus: z.string().max(30).optional().describe('CSS object-position (default top for screenshots)'), treatment: treatment.optional(),
	title: z.string().min(1).max(32), sub: z.string().max(64).optional(), stamp: z.string().max(22).optional(),
	at: sec.describe('Second the camera arrives at this item (it lands just before)'),
});
const wallTile = z.object({...base, type: z.literal('wall'), heading: z.string().max(36).optional(), mark: z.string().max(36).optional(),
	items: z.array(wallItem).min(2).max(14).describe('The camera rides along them in this order'),
	axis: z.enum(['auto', 'x', 'y']).optional().describe('Direction of the ride. auto (default): down in 9:16, right in 16:9')});

const clusterItem = z.object({
	vignette: z.enum(DESK_VIGNETTES).describe('The small drawn animation in the panel'),
	label: z.string().min(1).max(32), note: z.string().max(48).optional(),
	picture: img.optional().describe('translate: old page behind the text. read: a book cover. sketch: screenshot that wipes into the wireframe. none: the panel picture'),
	focus: z.string().max(30).optional(), sticker: img.optional().describe('Cut-out that pops on the corner of the panel'),
	at: sec.describe('Second the camera arrives on this panel'),
	from: z.array(z.string().min(1).max(44)).max(3).optional().describe('translate: source lines'),
	to: z.array(z.string().min(1).max(44)).max(3).optional().describe('translate: the same lines translated'),
	stamp: z.string().max(22).optional().describe('translate: stamp at the end, e.g. "1619 > 2026"'),
	lines: z.array(z.string().max(40)).max(6).optional().describe('code: lines typed into the editor'),
	paw: z.boolean().optional().describe('code: a paw print is stamped on the editor at the end'),
	notes: z.array(z.string().min(1).max(18)).max(4).optional().describe('think: words on the sticky notes'),
	device: z.enum(['phone', 'browser']).optional().describe('sketch: what the pencil draws (default phone)'),
});
const clusterTile = z.object({...base, type: z.literal('cluster'), heading: z.string().max(36).optional(), mark: z.string().max(36).optional(),
	items: z.array(clusterItem).min(2).max(8).describe('Panels in a compact grid; the camera hops from one to the next')});

const statsTile = z.object({...base, type: z.literal('stats'), heading: z.string().max(60).optional(), mark: z.string().max(40).optional(),
	items: z.array(z.object({value: z.string().min(1).max(12), label: z.string().max(40), at: sec.optional()})).min(1).max(6)});

const wordsTile = z.object({...base, type: z.literal('words'), heading: z.string().max(60).optional(), mark: z.string().max(40).optional(),
	items: z.array(z.object({text: z.string().min(1).max(16).describe('One or two big words'), note: z.string().max(48).optional().describe('Small handwritten line under it'), at: sec.optional()})).min(1).max(5)
		.describe('Big words that slam onto the sheet one after another and fill it (highlighter, stamp box, underline in turn)')});

const listTile = z.object({...base, type: z.literal('list'),
	heading: z.string().min(1).max(40), mark: z.string().max(40).optional(), sub: z.string().max(40).optional().describe('Small handwritten line beside the heading, e.g. "screenshot this"'),
	items: z.array(z.object({
		name: z.string().min(1).max(36), note: z.string().max(56).optional().describe('One short line under the name'),
		group: z.string().max(14).optional().describe('Starts a new group: a small label beside this row'),
	})).min(2).max(18).describe('A checklist that is ticked off row by row and fills the sheet, made to be paused and screenshotted'),
	rowsAt: sec.optional().describe('Second the first row is ticked (default: on arrival). The rest follow 0.15 s apart'),
	credit: z.boolean().optional().describe('Show the editor credit under the list: set it when this is the last tile'),
	footer: z.string().max(80).optional().describe('Small line under the list')});

const chatTile = z.object({...base, type: z.literal('chat'),
	name: z.string().min(1).max(30).describe('Who is writing, shown in the header'), status: z.string().max(30).optional().describe('Small line under the name (default "online")'),
	avatar: img.optional(), avatarFocus: z.string().max(30).optional(),
	avatarMe: img.optional().describe('Your own picture, shown beside your messages'), avatarMeFocus: z.string().max(30).optional(),
	typing: z.string().max(24).optional().describe('Status text while they are typing (default "typing…")'),
	messages: z.array(z.object({from: z.enum(['them', 'me']), text: z.string().min(1).max(90), at: sec.optional()})).min(1).max(7)
		.describe('A message thread on a note pad: their messages on the left (typing dots first), yours on the right'),
	...stamp});

const terminalTile = z.object({...base, type: z.literal('terminal'), title: z.string().max(40).optional().describe('Text in the window bar'),
	lines: z.array(z.object({text: z.string().max(60), kind: z.enum(['cmd', 'say', 'out', 'ok']).optional().describe('cmd (default): typed after a $. say: typed after a >, in the highlight colour. out: plain output. ok: output with a tick'),
		at: sec.optional().describe('Second it starts (default: right after the line before)')})).min(1).max(9),
	progress: z.object({label: z.string().max(30), total: z.number().int().min(1).max(999999), unit: z.string().max(12).optional(), at: sec, seconds: z.number().min(0.3).max(20), done: z.string().max(40).optional()}).optional()
		.describe('A progress bar that fills under the lines: label, a counter up to total, and a final line when it is done'),
	...note, ...stamp});

const kitTile = z.object({...base, type: z.literal('kit'), heading: z.string().min(1).max(40), mark: z.string().max(40).optional(), sub: z.string().max(40).optional(),
	items: z.array(z.object({icon: z.enum(DESK_KIT_ICONS).optional().describe('Drawn icon (default spark)'), image: img.optional().describe('A picture instead of the icon'), focus: z.string().max(30).optional(),
		name: z.string().min(1).max(22), note: z.string().max(44).optional(), tag: z.string().max(12).optional().describe('Small stamp on the corner, e.g. "optional"'), at: sec.optional()})).min(2).max(8)
		.describe('A few big labelled cards dealt onto the sheet: a short "what you need" list'),
	credit: z.boolean().optional().describe('Show the editor credit under the cards (when this is the last tile)')});

const clipTile = z.object({...base, type: z.literal('clip'), video: z.string().max(200).describe('Video file in public/. It plays without sound'), focus: z.string().max(30).optional(), treatment: treatment.optional(),
	from: z.number().min(0).max(600).optional().describe('Seconds into the file to start from'), length: z.number().min(0.2).max(600).optional().describe('Seconds of the file to play. Give it: after that the last frame is held'),
	loops: z.number().int().min(1).max(12).optional().describe('Times it plays before holding its last frame (default 1)'),
	kicker: z.string().max(60).optional(), kickerAt: sec.optional(), kickerPosition: z.enum(['top', 'bottom']).optional(), kickerStyle: z.enum(['plain', 'labels']).optional(),
	labels: z.array(z.object({text: z.string().min(1).max(24), x: frac, y: frac, at: sec.optional(), arrow: z.enum(['right-down', 'left-down', 'none']).optional()})).max(5).optional().describe('Handwritten names with an arrow, placed as shares of the frame'),
	...stamp, stampX: frac.optional(), stampY: frac.optional(),
	credit: z.boolean().optional().describe('Show the editor credit at the bottom (when this is the last tile)')});

const quoteTile = z.object({...base, type: z.literal('quote'), text: z.string().min(1).max(140), mark: z.string().max(40).optional(), attribution: z.string().max(70).optional()});

const mapTile = z.object({...base, type: z.literal('map'), map: img, mapWidth: z.number().min(100).max(20000), mapHeight: z.number().min(100).max(20000),
	stops: z.array(z.object({x: z.number().min(0).max(1), y: z.number().min(0).max(1), label: z.string().max(30), date: z.string().max(30).optional(), at: sec.optional()})).min(2).max(8),
	dashed: z.boolean().optional(), curve: z.number().min(0).max(0.5).optional(), zoom: z.number().min(1).max(6).optional(), tilt: z.number().min(0).max(65).optional(),
	overview: z.boolean().optional(), follow: z.number().min(0).max(1).optional(),
	places: z.array(z.object({x: z.number().min(0).max(1), y: z.number().min(0).max(1), label: z.string().max(24)})).max(24).optional(),
	region: z.object({x: z.number().min(0).max(1), y: z.number().min(0).max(1), text: z.string().max(40)}).optional()});

const endTile = z.object({...base, type: z.literal('end'), heading: z.string().min(1).max(40), sub: z.string().max(70).optional(),
	line: z.string().max(80).optional(), mark: z.string().max(40).optional().describe('Part of line to highlight'), lineAt: sec.optional(),
	links: z.array(z.string().max(60)).max(4).optional(), picture: picture.optional(), ...note,
	credits: z.string().max(220).optional().describe('Small picture-credit line')});

export const deskTileSchema = z.discriminatedUnion('type', [titleTile, photoTile, wallTile, clusterTile, statsTile, wordsTile, listTile, chatTile, terminalTile, kitTile, clipTile, quoteTile, mapTile, endTile]);

const peek = z.object({
	src: img.describe('Transparent cut-out PNG in public/'),
	at: sec.describe('Second it leans in'), until: sec.describe('Second it ducks out again'),
	side: z.enum(DESK_PEEK_SIDES).optional().describe('Edge it comes from (default bottom-right)'),
	w: z.number().min(0.1).max(0.9).optional().describe('Width as a share of the frame width (default 0.4)'),
	y: z.number().min(0).max(1).optional().describe('left / right: height of its centre as a share of the frame (default 0.5)'),
	sink: z.number().min(0).max(0.8).optional().describe('Share of it that stays outside the frame while it is in (default 0.2): a bigger value shows only the head'),
	rot: z.number().min(-45).max(45).optional(),
	outline: z.boolean().optional().describe('White die-cut edge like a sticker (default true)'),
});

export const deskStorySchema = z.object({
	narration: z.string().max(200).describe('Voice file in public/. Empty = none'),
	music: z.string().max(200).optional().describe('Optional music bed in public/'),
	musicVolume: z.number().min(0).max(1).optional(),
	duration: z.number().min(3).max(600),
	accent: zColor().describe('Highlighter colour'),
	stampColor: zColor().describe('Rubber stamps, underlines, route arrows'),
	lineColor: zColor().optional().describe('Route colour on a map tile (default: stampColor)'),
	desk: zColor().optional().describe('Colour of the desk under the sheets (default kraft paper, #CDBFA2)'),
	motionBlur: z.number().min(0).max(1).optional().describe('Blur along the direction of travel while the camera moves between tiles. 0 = none, every frame crisp; 1 = a whip. Default 0.3'),
	sfx: z.boolean(),
	sfxVolume: z.number().min(0).max(1).optional().describe('Multiplier for every sound effect (default 1). About 0.4 under a voice'),
	captions: z.array(z.object({text: z.string().min(1).max(40), start: sec, end: sec, cue: z.number().int().min(0)})).max(3000).describe('Spoken words; words sharing a cue are one caption line'),
	captionOverrides: z.record(z.string(), z.object({look: z.enum(CAPTION_LOOKS).optional(), entrance: z.enum(CAPTION_ENTRANCES).optional(), align: z.enum(CAPTION_ALIGNS).optional(), key: z.number().int().min(0).optional()})).optional()
		.describe('Per caption line (key = line number from 0): force a look, entrance, alignment or key word'),
	tiles: z.array(deskTileSchema).min(1).max(40).describe('Visited in order of `at`'),
	bubbles: z.array(z.object({text: z.string().min(1).max(40), at: sec, until: sec, side: z.enum(['left', 'right']).optional(), y: z.number().min(0).max(1).optional().describe('Height of its centre as a share of the frame (default 0.5)'),
		avatar: img.optional(), name: z.string().max(20).optional()})).max(8).optional().describe('Message bubbles that slide in from the side of the screen for a moment: someone reacting to the film (screen space, under the captions)'),
	peeks: z.array(peek).max(12).optional().describe('Cut-outs that lean in from an edge of the screen for a moment (screen space, under the captions): a running gag outside the desk'),
	credit: z.string().max(40).optional().describe('Editor credit on the end tile. Default "Edit by Cheri"; empty string hides it'),
	creditPicture: img.optional().describe('Your own picture, shown as a small round portrait beside the editor credit'),
});

export type DeskStoryProps = z.infer<typeof deskStorySchema>;
export type DeskBubble = NonNullable<DeskStoryProps['bubbles']>[number];
export type DeskTile = z.infer<typeof deskTileSchema>;
export type DeskTileOf<T extends DeskTile['type']> = Extract<DeskTile, {type: T}>;
export type DeskPicture = z.infer<typeof picture>;
export type DeskSticker = z.infer<typeof sticker>;
export type DeskPeek = z.infer<typeof peek>;
export type DeskWallItem = z.infer<typeof wallItem>;
export type DeskClusterItem = z.infer<typeof clusterItem>;
