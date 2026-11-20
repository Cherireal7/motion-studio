# Motion Studio: notes for Claude

Read README.md and docs/PIPELINE.md first. Remotion Agent Skills are installed in `.claude/skills`
(start with `remotion-best-practices`); follow them over general React habits.

## Rules
- Videos are **vertical 9:16 only** (the user's call, 2026-11-20). Example configs use `9x16`; don't add landscape/square renders unless asked.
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
- Text: use `FONT_FAMILY` (Inter + Noto Sans Ethiopic). Headlines go through `fitFontSize` and `Scene`
  (safe areas for 9:16). Verify Amharic in a rendered frame, not only in Studio.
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
