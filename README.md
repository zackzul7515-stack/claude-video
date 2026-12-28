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

# Duson Coffee – "Abe & Adik" music video

Finished video: `renders/duson-music-video.mp4` (1080x1920, 30 fps, H.264/AAC).

The clips are lip-sync takes to one song played on set, so repeated takes are treated as extra camera angles:
every clip is locked to the song's clock and cut on the beat (95.3 BPM).

| Path | What it is |
| --- | --- |
| `edit/duson-mv/edit.json` | Clip offsets (`cams`), shots in beats (`b0`/`b1`), punch-ins (`z`, `cx`, `cy`), slow motion (`speed`, only for shots where nobody is singing to camera), which take supplies the sound |
| `edit/duson-mv/*.cube` | Colour grades (iPhone HLG → finished look), made by `scripts/make_lut.py`: `emerald-moody` (current, dark green) and `teal-orange` (first, brighter). Pick one with `lut` in `edit.json` |
| `edit/duson-mv/transcripts/` | Raw Whisper large-v3 output from isolated vocals. Kelantanese singing: treat as a rough guide, not as lyrics |
| `scripts/build_mv.py` | Cuts, grade and sound → `public/duson-base.mp4` + `src/mv/timeline.json` |
| `src/mv/` | Remotion graphics. All on-screen words (title, singer tags, lyrics) are off; set `text: true` in `src/Root.tsx` to bring them back |

Rebuild: `python3 scripts/build_mv.py RAW_DIR WORK_DIR && npm run render:mv`.
4K (2160x3840): `python3 scripts/build_mv.py RAW_DIR WORK_DIR_4K --4k && npm run render:mv4k`. Needs `opencv-python-headless` for the slow motion (`scripts/slowmo.py`).
The finished 4K file, `renders/duson-music-video-4k.mp4`, still has the first `teal-orange` grade and the on-screen text, and is stored with Git LFS: run `git lfs pull` after cloning.
`MusicVideoGuides` shows the safe-zone box (x 120–960, y 250–1440).
