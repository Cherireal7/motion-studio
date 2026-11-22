# Motion Studio

Personal, local-first motion graphics with **Remotion + React + TypeScript**: reusable templates in
**English and Amharic**, previewed in Remotion Studio, rendered on your Mac, finished in your editor (DaVinci Resolve or CapCut).

Part of a 3-tool pipeline (see [docs/PIPELINE.md](docs/PIPELINE.md)):
**Higgsfield** (AI images/clips) → **Motion Studio** (animated graphics) → **resolve-assist + Resolve** (edit, grade, deliver).

## Quick start

```bash
npm install
npm run dev                                   # Remotion Studio: preview + edit props in the sidebar
npm run make -- examples/nail-promo.json      # render a config to out/
npm run make -- examples/nail-promo.json --format 1x1
npm run make -- examples/name-lower-third.json --to-resolve   # transparent overlay → shared asset library
npm run make -- examples/text-overlay-title.json --to-resolve # transparent title (text kit below)
npm run pack                                  # generic graphics pack → shared asset library
npm test                                      # typecheck + config validation tests
```

## Templates

| Template | Formats | Length | Use |
|---|---|---|---|
| `ProductPromo` | 9x16, 1x1, 16x9 | 15 s | Hook → product + price → features → logo + CTA |
| `LogoReveal` | 9x16, 16x9 | 5 s | Ring draw, logo pop, name, tagline, light sweep |
| `Announcement` | 9x16, 1x1 | 10 s | Offer/news: badge, headline, details, date, CTA |
| `KineticText` | 9x16, 1x1 | 10 s | One punchy line at a time (2–8 lines) |
| `AppShowcase` | 9x16, 16x9 | 18 s | Phone mockup with 1–5 screens + captions, CTA |
| `MapJourney` | 9x16 | 3–120 s | A map image (or drawn placeholder) on a 3D-tilted plane; a curved route draws from stop to stop while the camera follows without stopping, pins and labels pop up, optional pull-back overview. Stops are `{x, y, label, at?}` with x/y from 0 to 1 on the image |
| `PathStory` | 9x16 | 3–120 s | Camera-follow: a line travels through steps or milestones (`items`: tag, label, detail; automatic zigzag or own x/y), cards appear as it arrives, pull-back at the end |
| `GraphRide` | 9x16 | 3–120 s | Camera-follow: a chart line draws from `values` while the camera rides its tip and the current number travels with it |
| `ImageTour` | 9x16 | 3–120 s | Camera-follow: glide between hotspots (`spots`) on any image with a glowing ring and label at each |
| `DocStory` | 9x16, 16x9 | 3–600 s | Documentary short in an editorial collage style, timed against a narration: scenes `title`, `photo`, `document` (highlighter marks), `map` (camera-follow route), `quote`, `collage` (cut-outs and typed cards landing one after another), `stats` (rubber-stamp numbers), `end` (optional emblem, links); picture treatments (`plain`, `mono`, `duotone`, `grain`), `sfxVolume` for quiet SFX-only pieces; date stamps, handwritten notes, quiet SFX, per-line dynamic captions (`captionOverrides` to force a look/entrance), editor credit on the end card (`credit`) |
| `DeskStory` | 9x16, 16x9 | 3–600 s | One continuous take over a paper desk, timed against a narration. Every scene is a tile lying on the desk and the camera glides from tile to tile (eased move, zoom dip, 3D lean, real depth layers) and never cuts: `title`, `photo` (full-bleed print with a layered subject), `wall` (the camera rides along screenshots, phones, prints and index cards), `cluster` (panels with drawn vignettes: `translate`, `read`, `sketch`, `code`, `think`), `stats`, `words` (big kinetic words), `quote`, `map`, `end`; stickers, cut-outs that peek in from the screen edge, stamps, handwritten notes, per-line dynamic captions, quiet tactile SFX. Field reference below |
| `IntroReel` | 9x16, 16x9 | 3–300 s | Music-driven introduction for a person, studio or product. Scenes cut on the beat: `hook` (3D type), `name`, `journey` (camera-follow path), `stats` (count-ups), `tags`, `screens` (3D phone fan), `photo` (treated picture beat: fisheye, lofi, duotone, frame, full), `map` (camera-follow), `end` (links + credit); story lines as dynamic captions; varied SFX |
| `LowerThird` | 16x9, 9x16 | 6 s | **Transparent** name/role overlay (ProRes 4444) |
| `TextOverlay` | 9x16 | 1.5–15 s | **Transparent** text overlay: pick a text type, a font style, a typeface and a motion (below) |
| `MotionElement` | 9x16 | 1–6 s | **Transparent** generic animation: arrow/circle/underline draw-on, tap, swipe up, heart burst, follow button, checkmark, confetti, countdown, progress bar, REC, pin drop, notification |
| `MinimalStory` | 9x16 | any (set `duration`) | Premium minimal talking-head edit: A-roll with cinematic captions plus nine cut-away scene types (below) |
| `Graphic` | 9x16 | still | **Transparent PNG**: arrows, highlights, callouts, speech bubbles, badges/stickers, frames, progress bar, stars, icons |

Promo templates take a `brand` (name, colors, optional logo); every template has validated props (Zod, `src/schemas/`).

## Text kit: types, styles, typefaces, motions

One config field each (see `examples/text-overlay-title.json`); all four combine freely and work in English, Amharic and mixed lines.

| Field | Values |
|---|---|
| `kind` (text type) | `title` `subtitle` `quote` `callout` `chapter` `stat` `list` `cta` `price` `stamp` (location/date) `handle` (social handle) |
| `style` (font style) | `headline` `rounded` `impact` `condensed` `editorial` `elegant` `handwritten` `marker` `mono` `outline` `gradient` `neon` `shadow3d` `highlight` `caption` `subtitle-bar` `price-tag` `amharic-serif` |
| `typeface` | `auto` (the style's own) or `inter` `poppins` `bebas` `oswald` `playfair` `mono` `caveat` `kalam` `noto-sans-ethiopic` `noto-serif-ethiopic` `abyssinica` |
| `motion` | `rise` `fade` `pop` `blur` `slide-left` `slide-right` `drop` `slam` `letters` `wave` `tracking` `flip` `mask` `glitch` `typewriter` |

Only the three Ethiopic faces contain Amharic glyphs; the Latin faces draw Amharic with their Ethiopic partner
(Noto Sans Ethiopic, or Noto Serif Ethiopic for Playfair), so nothing renders as boxes. There is no handwritten or
condensed Amharic font in the set: in `handwritten`, `marker`, `impact` and `condensed` the Amharic part stays a regular sans.
In code: `AnimatedText` (`textStyle`, `typeface`, `motion`), `StyledText`, `theme/textStyles.ts`, `theme/typefaces.ts`.
Type specimen: `npm run pack -- --only specimen` → `out/specimen.png`.

## DeskStory tiles

`DeskStory` is one unbroken camera move over a desk. Each entry of `tiles` is a sheet, print or board lying on that desk; the
camera is on a tile from its `at` (seconds, absolute) until it leaves for the next one. All times are absolute seconds, so they can
come straight from narration word times. Pictures are paths under `public/` (for a project: `projects/<slug>/cat.jpg`, the folder
is git-ignored); an empty or missing path draws a placeholder.

**Top level**: `narration` (voice file or `""`), `duration`, `accent` (highlighter), `stampColor`, `sfx`, `captions`
(`{text, start, end, cue}`; words sharing a `cue` are one line), `tiles`. Optional: `music`, `musicVolume`, `sfxVolume`,
`lineColor` (map route), `desk` (desk colour), `motionBlur` (0 = every frame crisp, 1 = a whip; default 0.3),
`captionOverrides` (per line: `look`, `entrance`, `align`, `key`), `peeks` (below), `credit` (default "Edit by Cheri", `""` hides it).

**Every tile**: `type`, `at` (second the camera has ARRIVED). Optional: `travel` (seconds of the move into the tile, default 0.8;
the previous tile is left at `at - travel`), `x` + `y` (tile centre in frame widths / heights; omit both and the tile is laid next to
the previous one, in a direction that changes from move to move), `rot` (degrees; the camera rolls to match), `paper`
(`plain`, `grid`, `ruled`, `dots`), `stickers`.

| Tile | Fields (**bold** = required) |
|---|---|
| `title` | **`heading`**, `kicker` (small handwritten line above), `sub`, `mark` (part of `sub` to highlight), `picture` (`{src, focus?, treatment?}`: a taped cut-out), `stamp`, `stampAt`, `note`, `noteAt`, `headingAt` |
| `photo` | **`picture`** `{src, fg?, focus?, treatment?}`: fills the whole frame. With `fg` (a cut-out PNG of the subject, same pixel size as `src`, and `src` with the subject painted out) the subject floats in front of its background. `kicker` (big words), `kickerAt`, `kickerPosition` (`top` / `bottom`), `enter` (`punch`: lands with a 1.15 to 1 scale and a two-frame shake; `calm`: slow push; `none`), `stamp`, `stampAt`, `stampX`, `stampY`, `note`, `noteAt`, `noteX`, `noteY` (positions as shares of the frame) |
| `wall` | **`items`** (2 to 14) of `{`**`frame`**`: browser / phone / print / card, `**`title`**`, `**`at`**`, image?, imageAspect?, focus?, treatment?, sub?, stamp?}`; `heading`, `mark`, `axis` (`auto`: the ride goes down in 9:16 and right in 16:9). The camera rides along the items without stopping; each one lands just after the camera has passed the one before |
| `cluster` | **`items`** (2 to 8) of `{`**`vignette`**`, `**`label`**`, `**`at`**`, note?, picture?, focus?, sticker?}` plus the vignette's own fields: `translate` `from[]`, `to[]`, `stamp`, `picture` (old page); `read` `picture` (a cover instead of the open book); `sketch` `device` (`phone` / `browser`), `picture` (screenshot that wipes in); `code` `lines[]`, `paw`; `think` `notes[]`; `none` `picture`. `heading`, `mark` |
| `stats` | **`items`** (1 to 6) of `{`**`value`**`, `**`label`**`, at?}`; `heading`, `mark` |
| `words` | **`items`** (1 to 5) of `{`**`text`**`, note?, at?}`: big words that slam onto the sheet one after another and fill it, taking turns (highlighter, stamp box, underline), each with an optional handwritten line; `heading`, `mark` |
| `list` | **`heading`**, **`items`** (2 to 18) of `{`**`name`**`, note?, group?}`: a checklist ticked off row by row that fills the sheet and holds, made to be screenshotted (`group` starts a labelled group); `mark`, `sub` (handwritten, e.g. "screenshot this"), `rowsAt`, `footer`, `credit: true` when it is the last tile. Bring the camera here when the voice is nearly done: captions would sit on its rows |
| `chat` | **`name`**, **`messages`** (1 to 7) of `{`**`from`**`: them / me, `**`text`**`, at?}`: a message thread on a note pad, their messages on the left with typing dots first, yours on the right; `status`, `avatar`, `avatarFocus`, `stamp`, `stampAt` |
| `terminal` | **`lines`** (1 to 9) of `{`**`text`**`, kind?: cmd / say / out / ok, at?}`: a big terminal window that types commands (`$`), what you ask for (`>`), and prints output; `progress` `{label, total, unit?, at, seconds, done?}` (a bar that fills with a counter), `title`, `note`, `stamp` |
| `kit` | **`heading`**, **`items`** (2 to 8) of `{`**`name`**`, icon? (spark, hex, film, laptop, wand, tools, terminal, mic, image, heart) or image?, note?, tag?, at?}`: big labelled cards dealt onto the sheet, a short "what you need" list; `mark`, `sub`, `credit: true` when it is the last tile |
| `clip` | **`video`** (plays without sound, fills the frame like a photo), `length` (seconds to play; then the last frame is held), `from`, `loops`, `focus`, `treatment`, `kicker`, `kickerAt`, `kickerPosition`, `kickerStyle`, `labels` of `{text, x, y, at?, arrow?}` (handwritten names with arrows), `stamp`, `credit: true` when it is the last tile |
| `quote` | **`text`**, `mark`, `attribution` (the one dark sheet) |
| `map` | **`map`**, **`mapWidth`**, **`mapHeight`**, **`stops`** (2 to 8) of `{x, y, label, date?, at?}`; `dashed`, `curve`, `zoom`, `tilt`, `overview`, `follow`, `places`, `region` (the DocStory map ride on a tile) |
| `end` | **`heading`**, `sub`, `line`, `mark` (part of `line`), `lineAt`, `links[]`, `picture`, `note`, `noteAt`, `credits` (picture credits) |

**Stickers** (any tile): `{src, x, y, w, rot?, at?, z?, outline?}`: a transparent PNG that pops in and keeps wiggling. `x` / `y` are
the centre in frame widths / heights from the top-left of the tile's view (0 to 1 is on screen; on a wall or cluster, the view at its
first stop), `w` the width as a share of the frame width, `z` the height above the paper in pixels (default 120).

**Kicker styles** (`photo`, `clip`): `kickerStyle: "labels"` puts every word on its own strip of cut paper instead of white words on a dark scrim.

**Bubbles** (top level): `{text, at, until, side?, y?, avatar?, name?}`: a message bubble that slides in from the side of the screen and leaves again,
for someone reacting to the film while it plays. Screen space, like the peeks.

**Peeks** (top level): `{src, at, until, side?, w?, y?, sink?, rot?, outline?}`: a transparent PNG that leans in from an edge of the
screen at `at` and ducks out at `until` (`side`: `bottom-left`, `bottom-right`, `left`, `right`; `sink` = the share of it that
stays outside the frame). They are in screen space, above the desk and under the captions, so they do not move with the camera:
use them for a running gag (a cat that keeps checking in) and to give the strip below the captions something to look at.
In 9:16 keep a bottom peek under about 80 % of the height so it does not sit behind the captions.

**Things to know**: the bottom of a 9:16 frame belongs to the captions (about 63 % to 80 % of the height) and the platform UI,
so tile content sits above it. A picture made in the frame shape is shown almost whole on a `photo` tile (the print is 5 % larger
than the frame). A wall evens out uneven `at` gaps so the ride never stops and starts: the camera is within a fraction of a second
of every item's `at`. Vignettes start a third of a second before the camera lands and have made their point about a second later.
Caption lines of more than four words are set in the compact look automatically. Sounds are cues from the shared palette
(clicks, paper, stamps, pens; no whooshes); `sfxVolume` about 0.4 under a voice.

## MinimalStory scene types

`examples/minimal-story-demo.json` uses all ten. Top level: `aroll` (talking-head video in `public/`, its sound
plays throughout; `''` = placeholder), `narration` (audio, used when there is no A-roll), `music`, `musicVolume`,
`duration` (seconds), `accent` (the one blue), `sfx`, `scenes`.

**Timing:** every scene has `start` (seconds from the start of the video, taken from the transcript) and lasts
until the next scene's `start`. Text lines and items take an optional `at` (also absolute seconds); without it
they are staggered from the scene start. `enter` is `cut`, `slide` or `fade` (default: `cut` for `aroll`,
`slide` for the rest; never longer than 0.3 s).

**A text line** is `{text, at?, emphasis?, serif?}`: five words or fewer. `emphasis` = word indexes shown large
in the centre (picked automatically when omitted), the other words go small above and below; `serif: true`
makes the key words bold serif italic instead of bold sans. The component is `CinematicText`.

| `type` | Required fields | What it shows |
|---|---|---|
| `aroll` | `captions` (lines, shown one at a time) | The talking head with cinematic captions |
| `broll` | `media` (image or video), `lines` (1–3) | Clip with paper texture, dark blurred edges, text on top |
| `painting` | `image`, `lines` (1–3: first above, rest below) | Framed picture with canvas texture, camera slides in |
| `line-text` | `paper` (`light`/`dark`), `items` (1–4 lines) | A blue line runs down through each text; camera follows |
| `line-illustration` | `paper` (`light`/`dark`), `variant` (`horizontal`/`zigzag`), `items` (1–4 of `{label, illustration, at?}`) | The line leads to dots, labels and drawings; zigzag = phases on both sides |
| `quote` | `paper` (`light`/`blue`), `lines` (1–2) | Quotation marks around the text |
| `center-illustration` | `paper`, `illustration`, `lines` (1–2); optional `cycle` (words) | Big drawing in the lower half, text above, optional cycling word |
| `side-illustration` | `paper`, `illustration`, `side` (`left`/`right`), `lines` (1–3); optional `arcText` | Drawing hanging off one side, text on the other, text along its edge |
| `object-callout` | `paper`, `lines` (1–2), and `image` or `illustration`; optional `labels` (≤2) | One object with a rough reveal, text above/below, side notes |
| `graph` | `mode` (`steps`/`flat`/`points`), `lines` (1–2); optional `steps`, `stepAts`, `points` | Dark grid, a blue ball draws the line, camera follows |

`paper` is `light`, `dark` or `blue`. `illustration` ids: `figure` `profile` `brain` `spiral` `rings`
`half-circle` `circle` `mountain` `stairs` `sprout` `door` `key` `clock` `bulb` `book`.
Textures (`public/textures/`) are generated, not downloaded, and are attached to the layer they belong to.

## Graphics pack for your editor (Resolve or CapCut)

```bash
npm run pack                      # everything in presets/library-pack.json that is not there yet
npm run pack -- --only graphics   # 73 transparent PNG stills  → ~/Documents/resolve-assist/library/graphics
npm run pack -- --only motion     # 15 transparent .mov clips   → ~/Documents/resolve-assist/library/motion
npm run pack -- --match arrow --force
```

Add a line to `presets/library-pack.json` (or write a config and `npm run make -- <config> --to-resolve`) for your own colours/words.
Stills are plain PNG with alpha and work in any editor. The `.mov` overlays are ProRes 4444 with an alpha channel (checked in the files with ffprobe), the format DaVinci Resolve reads as
transparent; **check one in CapCut desktop before relying on it** (not verified there; if CapCut shows a black background, use the PNG stills
or a blend mode instead). Installable TTF copies of every typeface (for Text+ in Resolve or text in CapCut) are in
`~/Documents/resolve-assist/library/fonts/<Family>/` with their `OFL.txt`.

## Make a new video

1. Copy an example: `cp examples/nail-promo.json examples/my-video.json`
2. Edit text, colors, image paths (files go in `public/images`, `public/audio`, `public/brands`).
3. `npm run make -- examples/my-video.json` → `out/my-video-9x16.mp4`

Missing images render a labeled placeholder instead of failing; missing music = silence.

## Folders

```
public/   fonts/ (11 OFL typefaces, EN + Amharic) · images/ · audio/ · brands/ · videos/
src/      compositions/ (templates) · components/ (animation primitives) · schemas/ (Zod)
          theme/ (fonts, brands) · utils/ (formats, safe areas, text fitting)
examples/ render configs · presets/ formats + library-pack.json · scripts/ render.mjs, render-pack.mjs · out/ renders (git-ignored)
```

## Licensing

- **Remotion:** free for individuals (incl. commercial) and organizations of up to 3 people; no account needed.
  Work for a company with more headcount needs a Company License (remotion.dev/license). Delivering only
  an MP4 to a client does not count the client's headcount (FAQ, checked 2026-11-20).
- **Fonts:** Inter, Poppins, Bebas Neue, Oswald, Playfair Display, JetBrains Mono, Caveat, Kalam, Noto Sans Ethiopic,
  Noto Serif Ethiopic, Abyssinica SIL: all SIL Open Font License 1.1 (`public/fonts/LICENSE-*`), free for commercial video.
- **Graphics:** every shape and icon in `src/components/graphics.tsx` is drawn in this repo (no third-party artwork, no brand logos).
- **Music in examples:** generated by resolve-assist, free to use.

Docs: [PIPELINE](docs/PIPELINE.md) · [EDITABILITY](docs/EDITABILITY.md) · [TROUBLESHOOTING](docs/TROUBLESHOOTING.md) · [Authoring templates](CLAUDE.md)
