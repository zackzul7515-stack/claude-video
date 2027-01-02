# Nasi Pak Man – vertical review edit

Finished video: `renders/nasi-pakman-review.mp4` (1080x1920, 30 fps, H.264/AAC).

| Path | What it is |
| --- | --- |
| `edit/edit.json` | The edit: which clip, in/out times, B-roll, corrected caption text |
| `edit/transcripts/` | Raw Whisper large-v3 word-level transcripts of every clip |
| `scripts/build_base.py` | Cuts + HDR→SDR + audio clean-up → `public/base.mp4`, and caption timing → `src/timeline.json` |
| `scripts/make_sfx.py` | Generates the sound effects |
| `src/` | Remotion project: captions and motion graphics |

## Second edit: "Kejar" (chase skit + 8 dishes)

Finished video: `renders/nasi-pakman-kejar.mp4` (1080x1920, 30 fps). Same pipeline, own files:
`edit/kejar.json` (cuts and caption text), `edit/kejar-labels.json` (food label positions), `edit/transcripts-kejar/`, `src/kejar/`.

```
python3 scripts/build_base.py RAW_DIR WORK_DIR --edit kejar   # cuts + caption timing (spaces in clip names become _)
python3 scripts/track_labels.py kejar                          # food pointers follow the plate
npm run render:kejar
```

Menu-only version, slow motion and nothing else (original iPhone HDR colour, no text, no sound): `python3 scripts/build_clean_menu.py RAW_DIR renders/nasi-pakman-menu.mp4 renders/nasi-pakman-menu-sdr.mp4`. A version with dish names on it: `npm run render:menu`.

`scripts/make_music.py` generates the music loop. Label tracking also needs `opencv-python-headless`.

## Changing something

- **Caption wording:** edit `text` in `edit/edit.json`, then run `python3 scripts/build_base.py RAW_DIR WORK_DIR --align-only`.
- **Cuts:** edit `in` / `out`, then run the same command without `--align-only`. `RAW_DIR` is the folder of original `IMG_*.MOV` files.
- **Render:** `npm install && npm run render`. `public/base.mp4` is not in git, so build it first.

Python needs `faster-whisper` and `numpy`; ffmpeg needs `zscale`.

## Safe zone

All text stays inside x 120–960, y 235–1440, clear of the TikTok and Instagram Reels interface.
The `ReviewGuides` composition draws that box on screen (`npm run studio`).
