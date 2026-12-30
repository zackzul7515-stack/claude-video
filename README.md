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

# CITRA – 3D logo film

Finished videos: `renders/citra-logo-4k.mp4` (2160x3840) and `renders/citra-logo.mp4` (1080x1920); 24 fps, 14 s, H.264/AAC.

| Path | What it is |
| --- | --- |
| `assets/citra/logo.jpg` | The original logo |
| `scripts/trace_citra.py` | Traces the logo into vector outlines → `src/citra/logo.json` |
| `scripts/make_citra_sound.py` | Generates the original soundtrack → `public/citra-sound.wav` |
| `src/citra/timing.ts` | Every beat of the film, in seconds |
| `src/citra/scene.ts` | Three.js: geometry, metal, lighting, choreography, camera |
| `src/citra/post.ts` | Motion blur, lens blur, bloom, film tone |
| `src/citra/Words.tsx` | Remotion: the association's name and tagline |

- **Preview:** `npm run studio`, composition `CitraLogo`. Lower `quality` and `scale` in the props panel for speed.
- **Render:** `npm install && npm run render:citra` (1080p) or `npm run render:citra:4k`.
- If a beat in `timing.ts` moves, move the matching sound in `make_citra_sound.py` too.
