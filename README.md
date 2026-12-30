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

---

# CITRA – 3D logo intro

Finished videos: `renders/citra-intro.mp4` (1920x1080) and `renders/citra-intro-vertical.mp4` (1080x1920), 20 s, 30 fps.
4K masters: `renders/citra-intro-4k.mp4` (3840x2160) and `renders/citra-intro-vertical-4k.mp4` (2160x3840).

| Path | What it is |
| --- | --- |
| `assets/citra/logo.jpg` | The original artwork |
| `scripts/trace_logo.py` | Traces the artwork into vector shapes → `src/citra/logo.json`, plus its colours → `public/citra/logo-map*.png` |
| `scripts/make_citra_music.py` | Synthesises the original music → `public/citra/music.wav` |
| `src/citra/timing.ts` | Every cue: scenes, drum hits, camera path |
| `src/citra/world.ts`, `textures.ts` | The Three.js world: wayang kulit screen, wau bulan, rebana ubi, sea, sky, logo |
| `src/citra/Words.tsx` | The Remotion words: scene titles (`TITLES`), name and motto |

- **Scene titles:** edit `TITLES` in `src/citra/Words.tsx`.
- **Render:** `npm install && npm run render:citra` (or `render:citra-vertical`). Add `-4k` to either name for true 4K.
- **Python** needs `numpy`, `scipy` and `opencv-python-headless`; only for re-tracing the logo or changing the music.
