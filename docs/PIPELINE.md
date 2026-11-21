# The video pipeline

```
 ┌──────────────┐    images / AI clips    ┌────────────────┐   MP4 + transparent .mov   ┌──────────────────────┐
 │  Higgsfield  │ ──────────────────────▶ │  Motion Studio │ ─────────────────────────▶ │ resolve-assist +     │
 │  (credits!)  │   public/images, …      │  (Remotion)    │   --to-resolve             │ DaVinci Resolve Free │
 └──────────────┘                         └────────────────┘                            └──────────┬───────────┘
        ▲                                         ▲                                              │ edit, grade,
        │ prompts                                 │ configs                                      │ captions, music
        └──────────────── Claude Code (you talk; Claude runs every step) ───────────────────────┘ → Deliver → post
```

| Tool | Job | Where |
|---|---|---|
| **Higgsfield** (Basic plan, 80 credits) | AI product shots, backgrounds, short b-roll clips, image→video, upscales | `higgsfield` CLI + skills (`higgsfield-generate`, `higgsfield-product-photoshoot`, …) |
| **Motion Studio** | Animated graphics: promos, logo intros, offers, kinetic text, app tours, lower thirds | `~/Documents/Github/motion-studio` |
| **resolve-assist** | Bridge to Resolve: analyze footage, grade, beat/match-cut edits, captions, formats, asset library | `~/Documents/resolve-assist` (MCP tools in Claude) |
| **DaVinci Resolve Free** | Final edit, review, export | Workspace → Scripts → Utility → resolve-assist Bridge |

## Credit rules (Higgsfield)

Costs checked 2026-11-20 (`higgsfield generate cost …`):

| Job | Credits |
|---|---|
| Image, GPT Image 2.6 | 0.25 |
| Image, Nano Banana 2 | 2 |
| 5 s video, Kling 3.0 Turbo | 7.5 |
| 5 s video, Kling 2.6 | 10 |
| 5 s video, Seedance 2.5 (default) | 35 |

1. **Always price first** (`higgsfield generate cost <model> …`) and get an OK before `generate create`.
2. Images first (cheap): iterate on stills, then animate only the winner (image→video).
3. Prefer Kling 3.0 Turbo for b-roll; Seedance/Veo only for hero shots.
4. Save results to `~/Documents/resolve-assist/library/ai-generated/` (Resolve) or
   `motion-studio/public/images/` (templates). Check balance: `higgsfield account status`.

## Recipes

### A. Product promo with AI product shot
1. *"Make a product photo of <product> on a soft pink background"* → Higgsfield product-photoshoot
   (price shown first) → saved to `motion-studio/public/images/product.png`.
2. *"Make a 15 s 9:16 promo for it, price 1,200 ETB, CTA Book now"* → Claude edits
   `examples/<name>.json` → `npm run make -- examples/<name>.json` → `out/<name>-9x16.mp4`.
3. Preview/tweak in Studio (`npm run dev`), render again.

### B. Real footage + motion graphics in Resolve
1. Put footage in `~/Documents/resolve-assist/projects/<name>/footage`, import into Resolve.
2. Start the bridge (Scripts menu). *"Make a 9x16 version, grade naturally, golden-hour look 60%"*.
3. *"Build a beat edit from my clips with calm-lofi, whoosh on cuts"* (match cuts + markers).
4. *"Make a lower third 'Your Name · Nail artist' and an end card"* → Motion Studio renders with
   `--to-resolve` → *"import them into Resolve"* → place on V2 above the clips.
5. Captions (*"caption this timeline"*), then Deliver → TikTok/Instagram preset → `projects/<name>/exports`.

### C. Faceless/explainer or ad
Use the Higgsfield skills directly (`higgsfield-faceless-video`, Marketing Studio ads), then
finish in Resolve like B. These are credit-heavy: price the whole job first.

## Where files go

| Kind | Folder |
|---|---|
| Footage per project | `~/Documents/resolve-assist/projects/<name>/footage` |
| Motion renders for the editor (Resolve or CapCut) | `~/Documents/resolve-assist/library/motion` (`--to-resolve`, `npm run pack`) |
| Transparent PNG graphics (arrows, badges, icons…) | `~/Documents/resolve-assist/library/graphics` (`npm run pack`) |
| Typefaces as TTF for the editor's own text tool | `~/Documents/resolve-assist/library/fonts/<Family>` (+ `specimen.png`) |
| AI images/clips for Resolve | `~/Documents/resolve-assist/library/ai-generated` |
| AI images for templates | `motion-studio/public/images` |
| Exports to post | `~/Documents/resolve-assist/projects/<name>/exports` |

After adding files to `library/`, run `resolve-assist library` (or ask Claude) to index them.
