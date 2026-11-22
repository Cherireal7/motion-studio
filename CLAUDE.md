# Motion Studio: notes for Claude

Read README.md and docs/PIPELINE.md first. Remotion Agent Skills are installed in `.claude/skills`
(start with `remotion-best-practices`); follow them over general React habits.

## Rules
- Videos are **vertical 9:16 only** (the user's call, 2026-11-20). Example configs use `9x16`; don't add landscape/square renders unless asked.
- One render per video (the user's call, 2026-11-21): no alternate versions on your own initiative, neither other shapes nor a
  "safe" picture set. Use the pictures the user gives as they are; do not raise their licences unless asked.
- Effects kit: `src/components/fx.tsx` (Camera shake/RGB split, Shot transitions incl. 3D swing/rise3d/cube/tunnel, LightLeaks, Dust,
  Flash, Burst, Shockwave, LightRays, Shine, Odometer, Kinetic, Typewriter; 3D: Logo3D, Text3D, Float3D, Shapes3D, Grid3D; Bokeh,
  Sparkles, SpeedLines, Vignette, Grain) + `EndCard3D` + `KaraokeCaptions`. Reuse these in new templates instead of one-off effects.
- Sound: music carries the video (volume ~0.8); SFX stay under it (volume ~0.15–0.4, never 0.7+; the user wants "normal" SFX).
  `npm run make` normalises the final mix to -14 LUFS (config `loudness`, null = off), so don't boost volumes to make things loud.
- Captions from a script: `python3 scripts/align-captions.py <whisper.json> <script.md> <out_base> <audio>` (see its docstring).
- Animations are frame-driven (`useCurrentFrame`, `interpolate`, `spring`). No CSS transitions/animations.
- Schemas live in `src/schemas/<Template>.ts` (pure Zod, importable by tests). Compositions import them.
- `defaultProps` stay inline object literals on each `<Composition>` (Studio can save edits back).
- Branding (`brand`), content (props) and animation (components) stay separate.
- Text: default is `FONT_FAMILY` (Inter + Noto Sans Ethiopic). Other looks come from the text kit, not one-off CSS:
  typefaces in `src/theme/typefaces.ts` (11 OFL faces; every stack ends in an Ethiopic font), named styles + motions in
  `src/theme/textStyles.ts` (`TEXT_STYLE_IDS`, `TEXT_MOTIONS`), used via `AnimatedText` (`textStyle`, `typeface`, `motion`) or `StyledText`.
  Hollow text uses the `outline` style (SVG filter), never `-webkit-text-stroke` with a transparent fill (Ethiopic glyphs show
  their overlapping contours). Headlines go through `fitFontSize` and `Scene` (safe areas for 9:16).
  Verify Amharic in a rendered frame, not only in Studio. Adding a font: `@fontsource/*` devDep (OFL only) → woff2 + LICENSE into
  `public/fonts` → `FONT_FILES`/`TYPEFACES`; `npm test` checks files, licenses and Ethiopic fallbacks.
- `MinimalStory` (minimal talking-head edit): ten scene types in `src/schemas/MinimalStory.ts`, scenes in `src/compositions/MinimalStory.tsx`,
  parts in `src/components/minimal/` (`CinematicText`, `PaperBg`/`Texture`/`EdgeFocus`/`RoughFilter`, `Illustration`). Rules of the style: lines of
  five words or fewer through `CinematicText`; one accent blue; textures live inside the layer they belong to (they must move with it);
  scenes arrive by cut or a slide/fade of at most 0.3 s; stay on A-roll when a new idea is announced, cut away when it is described.
  Field reference: README "MinimalStory scene types". No real person's name, likeness or footage in examples.
- Overlays for the editor: `TextOverlay` (text types), `MotionElement` (generic animations), `Graphic` (PNG stills); shapes/icons live in
  `src/components/graphics.tsx` (drawn here: no third-party art, no brand logos). `npm run pack` renders `presets/library-pack.json`
  into the shared library (`graphics/`, `motion/`, `fonts/specimen.png`). The user edits in DaVinci Resolve **or CapCut**: say
  "your editor", and note that the ProRes 4444 alpha overlays have not been verified in CapCut (check once; PNG stills are safe everywhere).
- Missing media must degrade gracefully (placeholders), never crash a render.
- Never claim an MP4 keeps editable layers in Resolve/CapCut (see docs/EDITABILITY.md).
- Only render when asked; `npm test` must pass before committing.
- Higgsfield costs credits: run `higgsfield generate cost ...` and get the user's OK before `generate create`.
- License: free for personal use / orgs ≤ 3 people; flag company work for a Company License.

## Add a template
1. `src/schemas/MyTemplate.ts` (Zod, reuse `brandSchema`), export from `src/schemas/index.ts`.
2. `src/compositions/MyTemplate.tsx` using components in `src/components/`.
3. Register formats in `src/Root.tsx` (inline defaultProps) and add it to `TEMPLATES` in `scripts/render.mjs`.
4. Add `examples/my-template.json`; `npm test` checks it validates and is registered.
5. Render once and look at frames (`ffmpeg -ss <t> -i out/x.mp4 -frames:v 1 frame.png`).

## Camera-follow presets (the user's favourite kind of animation)
`MapJourney`, `PathStory`, `GraphRide`, `ImageTour` share one core: `src/utils/route.ts` (curved route through
stops), `src/components/FollowCamera.tsx` (`FollowCamera` tilted world + gliding camera, `useRide` timing,
`spreadTimes`, `RouteLine`). A new preset is a world drawn in pixels inside `<FollowCamera>` plus a target
point per frame: do not write another camera. Rules learned while building them: keep the camera moving
(sway/breathing are built in), look slightly ahead of the head, size labels with `cam.stand` and either
`/ cam.z` (constant on screen) or `/ zoom` (shrinks in the pull-back; use this when there are many labels),
flip labels near the right edge, and always check frames mid-ride and in the overview.

## DocStory (documentary shorts)
Scenes are absolute-timed (`start`, plus `stampAt` / `captionAt` / `noteAt` / stop `at`) so they can be driven from narration
word times. Project media goes in `public/projects/<name>/` (git-ignored); the config lives in the video's project folder and is
rendered with `npm run make -- <path>/docstory.json`. Lessons from the first one: keep stamps off the pictures (solid background),
leave the lower third free for the spoken-word captions, show map context (zoom about 2) and compute stop positions from
coordinates, label later paintings as such, and say when a map uses modern borders.

## Credit and captions
- Every video ends with the editor credit: `EDIT_CREDIT` in `src/theme/credit.ts` ("Edit by Cheri"), drawn by `EditCredit`. Templates with an
  ending take an optional `credit` prop (omit = default, `""` = hidden). New templates must do the same. Keep it small, inside the safe area.
- Spoken-word captions: use `DynamicCaptions` (looks and entrances planned per line by `src/utils/captionPlan.ts`, deterministic, overridable
  per line with `captionOverrides`). Do not go back to one size and one animation for every line. `KaraokeCaptions` stays for `captionStyle: "karaoke"`.
- `DocStory` has 9x16 and 16x9: scenes use `Split` (stacked vs. side by side) and leave the caption band free (above the platform UI / lower third).

## Sound effects
The user finds whoosh-on-everything tiresome (2026-11-21). Use `src/theme/sfx.ts`: `sfxPicker()` gives a
different sound per cue from a role palette (transition, text, stamp, highlight, pin, picture, draw, end):
clicks, taps, paper, pens, stamps, plucks, small bells. Never hard-code one SFX for a repeated cue, never
use a whoosh for text, and keep at most one whoosh-like sound in the palette. New sounds come from the
resolve-assist library (`library/sfx`, search "tactile"); copy them into `public/audio/sfx/`.

## IntroReel (introductions, showreels)
Text-led and cut to the music: put every scene `start` on a bar and item `at` times on beats (`bpm` in the config; for generated
library tracks use the preset's tempo, the beat detector can misread syncopated ones). Personal data never goes in the repo: the
config and media live in the workspace project and `public/projects/<name>/`; `examples/intro-reel-demo.json` stays fictional (a
test enforces it). Picture beats (`photo`) are punctuation between facts: one bar each, always treated (grain, crop, frame),
faces inside the crop, punchline below or above the face. `render.mjs` now limits peaks when a linear gain would exceed -1 dBTP.

## DeskStory (one continuous take over a paper desk)
The answer to "more motion, 3D moving, no negative space" inside the paper look: every scene is a tile on one desk and the camera
never cuts. Field reference: README "DeskStory tiles". Where things live: geometry and timing are pure functions in
`src/utils/desk.ts` (`layoutDesk`, `cameraAt`, `rideProgress`, `glide`, `deskCues`, `deskDressing`; unit-tested), tiles in
`src/components/desk/tiles.tsx`, vignettes in `vignettes.tsx`, shared parts in `kit.tsx`, the desk itself in `dressing.tsx`.
- Depth is real CSS 3D. A `Depth` layer is a LEAF: opacity, filters, `overflow: hidden`, blend modes and clip paths are fine inside
  it and flatten the scene when put on anything between the world and a layer. Layers that overlap need different `z`; a transformed
  element directly inside a `preserve-3d` parent must be a `Depth` (coplanar layers can flicker). Clip only at the composition root.
- "3D" here means camera lean (7 degrees), parallax between layers and the subject floating over its photo. No decorative 3D objects.
- Photo tiles fill the frame: give plates in the frame shape (`src` with the subject painted out, `fg` the subject as a same-size
  transparent PNG). The fg starts at scale 1.012 and grows faster than the background; never put a subject right at a plate edge.
- Keep the caption band free: tile content ends at about 62 % of the height in 9:16 (76 % in 16:9). Walls and clusters let the next
  item show through a soft paper band there; photo tiles get a dark scrim and light caption ink.
- Check a new tile in BOTH formats, at a hold and mid-move (`npx remotion still` or a strip of frames); mid-move is where a clipped
  edge or an empty frame would show. The demo must stay fictional and use placeholders (a test enforces it).
- Timing from a narration: tile `at` = when the camera has arrived, so set it on the word that names the thing; wall items about
  0.7 to 1.5 s apart; cluster panels need at least 1.2 s each.
- Lessons from the first real cut (2026-11-21): a small quote on a dark sheet left half the frame empty, so short lists of values
  go on a `words` tile (one item per spoken word); a landscape map must be tall enough to cover a 9:16 frame at the chosen `zoom`
  (about 4 for a 1.6:1 map); put the first stat on the tile's arrival so the sheet is never bare; move a face up or down in its
  plate until the caption band (63 to 80 % of the height) falls on the nose or chin, never the eyes; `peeks` fill the strip under
  the captions with something alive.
- Second real cut (2026-11-22): the user did not want the same scenes and pictures twice ("use more unique and different ones than
  previous video, same style but a little different"). So vary the furniture from video to video: `chat` (a friend's messages as the
  hook), `terminal` (typed prompt, render bar), `kit` (a short "what you need" card grid), `clip` (a film print that plays and holds,
  with handwritten name labels), `kickerStyle: "labels"` (cut-paper words), `bubbles` (a friend reacting from the screen edge).
  Use new pictures every time; never reuse the cats or screenshots of an earlier video unless asked.
- Pacing (the user's call, 2026-11-22): fast. Do not add pauses before scenes or topics; cut the voice's own silences down to about
  a quarter of a second (the trimming code is in the workspace project `How I Make Videos/build2_am.py`). Hold only where something
  must be read or screenshotted.
- Amharic alternatives (2026-11-22): the same video with the short on-screen words in Amharic, `captions: []`, `narration: ""`,
  `loudness: null`: he records his own voice over the export. No Amharic subtitles ("it could be wrong often").
- The user's own picture (2026-11-22): only ever as a tiny round portrait (`creditPicture` beside the editor credit, `avatarMe` in a
  chat). Never full-frame, never a large print, never cut into depth layers ("tiny circle if you want it").

## Personal and story pieces: use DocStory, not glossy 3D
The user rejected the dark/neon IntroReel look for his own intro ("don't do generic 3d, follow VOX style"). For first-person
stories use `DocStory`: paper, cut-outs with tape, highlighter, red stamps, handwritten notes, one dark quote card at most,
camera-follow only as a flat route on paper. Tell it as a story with connective lines, narrate it (cue markers drive the scenes),
no music unless a track is clearly good: sound effects only at `sfxVolume` about 0.4 under a voice (about 0.3 without one, and
then set `loudness: null` so quiet SFX are not normalised up). Fun pictures are welcome as beats: always treated (`treatment`),
always with a note or caption, faces never cropped. `DeskStory` keeps exactly this look and adds a moving camera, depth and full-frame
pictures: choose it when the piece should feel alive (the user asked for more motion and less empty paper, 2026-11-21).
