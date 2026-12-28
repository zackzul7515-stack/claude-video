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

# Citra Budaya Kelantan – committee introduction

Composition `Citra` (1080x1920, 30 fps), code in `src/citra/`. This repository is public, so the
members' photos, the voice-over and the finished video are kept out of git (`public/citra/`, `renders/citra-*`).

1. `python3 scripts/citra_cutout.py POSTER_DIR CUT_DIR fadil=a.png poyie=b.png ...` (needs `rembg[cpu]`, `scipy`)
2. `python3 scripts/citra_assets.py CUT_DIR whisper.json voice.mp3` (Whisper JSON with word timestamps; put the official logo in CUT_DIR as `logo_src.jpg`)
3. `node scripts/citra_songket.cjs`
4. `npx remotion render src/index.ts Citra renders/citra-pengenalan.mp4`

Wording is in `src/citra/script.txt` (`*` = gold word); rerun step 2 after changing it. Names, roles and reveal times are in `MEMBERS` in `src/citra/Citra.tsx`.

`CitraShort` (`src/citra/CitraShort.tsx`) is the 45-second names-only cut, ending on the organisation chart (`Chart.tsx`). Its voice is `public/citra/voice2.wav`; reveal times are in `CAST`.
