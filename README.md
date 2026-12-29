# Nasi Pak Man – vertical review edit

Finished video: `renders/nasi-pakman-review.mp4` (1080x1920, 30 fps, H.264/AAC).

| Path | What it is |
| --- | --- |
| `edit/edit.json` | The edit: which clip, in/out times, B-roll, corrected caption text |
| `edit/transcripts/` | Raw Whisper large-v3 word-level transcripts of every clip |
| `scripts/build_base.py` | Cuts + HDR→SDR + audio clean-up → `public/base.mp4`, and caption timing → `src/timeline.json` |
| `scripts/make_sfx.py` | Generates the sound effects |
| `src/` | Remotion project: captions and motion graphics |

## Changing something

- **Caption wording:** edit `text` in `edit/edit.json`, then run `python3 scripts/build_base.py RAW_DIR WORK_DIR --align-only`.
- **Cuts:** edit `in` / `out`, then run the same command without `--align-only`. `RAW_DIR` is the folder of original `IMG_*.MOV` files.
- **Render:** `npm install && npm run render`. `public/base.mp4` is not in git, so build it first.

Python needs `faster-whisper` and `numpy`; ffmpeg needs `zscale`.

## Safe zone

All text stays inside x 120–960, y 235–1440, clear of the TikTok and Instagram Reels interface.
The `ReviewGuides` composition draws that box on screen (`npm run studio`).

# Golden Bliss – 3D product film

Finished video: `renders/golden-bliss.mp4` (1080x1920, 24 fps, 17.7 s, first version without the founder scene).

| Path | What it is |
| --- | --- |
| `src/golden/beats.ts` | The five Three.js scenes: stone podium, macro, latte swirl, founder in the studio, bean island |
| `src/golden/engine.ts` | Cut times and the multi-sample renderer (depth of field, soft shadows, motion blur) |
| `src/golden/GoldenBliss.tsx` | All the words and the end card (Remotion) |
| `scripts/make_box_textures.py` | Turns the four box photos into flat textures |
| `scripts/make_golden_sound.py` | Synthesises the soundtrack |

- **Change words or sound:** edit, then `scripts/render_golden.sh words` (needs `public/golden/film3d.mp4`, which is not in git).
- **Change 3D:** delete the affected `out/golden-x2/part_*.mp4`, then `scripts/render_golden.sh all`. Default output is 4K (`renders/golden-bliss-4k.mp4`); use `SCALE=1` for a 1080p-sized render.
- **Portrait:** the photo layers are not in git. Rebuild them with `scripts/make_portrait_layers.py PHOTO isnet-general-use.onnx` before rendering.
