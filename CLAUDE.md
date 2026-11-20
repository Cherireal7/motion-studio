# Motion Studio: notes for Claude

Read README.md and docs/PIPELINE.md first. Remotion Agent Skills are installed in `.claude/skills`
(start with `remotion-best-practices`); follow them over general React habits.

## Rules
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
