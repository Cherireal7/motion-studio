# What stays editable where

| Where | Editable? |
|---|---|
| **Remotion source** (`src/`, `examples/*.json`) | Everything: text, colors, timing, layout, animation. This is the master. |
| **Remotion Studio** | Props in the sidebar (schema fields, color pickers); timing via code. |
| **Exported MP4** in Resolve/CapCut | **Flattened pixels.** No editable text, shapes or keyframes. You can trim, grade, scale, add effects on top. |
| **Transparent overlay (.mov ProRes 4444)** | Still flattened, but it sits on its own track, so you can move/trim/fade it over any footage. |

To change a word in a rendered video: edit the config, render again, replace the clip in Resolve
(right-click → Replace Clip). For text you want to keep editing inside Resolve, use Resolve's own
Text+ titles instead.
