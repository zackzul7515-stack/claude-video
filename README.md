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

# Carta Organisasi – Persatuan Citra Budaya Kelantan

Video: `renders/carta-citra-budaya.mp4` (1080x1920, 30 fps, 60 s). Poster: `renders/carta-citra-budaya.png` (2160x3840).

- **Names, roles, lines, order:** `src/carta/data.ts`. **Look and chart layout:** `src/carta/Carta.tsx`.
- **Photos and logo:** cut-outs in `public/carta/`.
- **Music:** original, made by `scripts/make_carta_music.py` (its reveal timing follows the bars in `data.ts`).
- **Render:** `npm run render:carta` and `npm run poster:carta`.
