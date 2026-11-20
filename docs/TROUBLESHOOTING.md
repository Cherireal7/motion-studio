# Troubleshooting

| Problem | Fix |
|---|---|
| `npm run dev` shows nothing | Open the URL it prints (usually http://localhost:3000). |
| First render is slow | Remotion downloads its headless browser once (~2 min). Later renders take seconds. |
| Amharic shows boxes | Fonts didn't load: check `public/fonts/NotoSansEthiopic-*.woff2` exist. |
| Text too long / clipped | Schemas cap lengths; headlines auto-shrink. Shorten copy or use `\|` line ideas in KineticText. |
| Image shows "Product image" placeholder | File not found in `public/`. Paths are relative to `public/`, e.g. `images/product.png`. |
| "props invalid" warning when rendering | Fix the field named in the warning (`npm test` validates all examples). |
| Overlay not transparent in Resolve | Use the `.mov` (ProRes 4444) from an `"alpha": true` config, not an MP4. |
| Video too big for upload | Re-export from Resolve (Deliver → H.264, ~10–16 Mbps for 1080p) or use `--crf` in Remotion. |
