# Splash Day vlog

Final video: `out/splash-day-vlog.mp4` (1080x1920, 30 fps).

| To change | Edit |
|---|---|
| Caption words and chapter titles | `src/captions.ts` |
| Shots, cut points, speed | `src/edl.json` |
| Look, motion graphics, safe zone | `src/Vlog.tsx` |

The raw footage and cut clips are not in the repo. To rebuild:

```
npm install
python3 scripts/prep_clips.py <folder with the raw .MOV files>
npm run render
```

`prep_clips.py` needs an FFmpeg with `zscale`; it also converts iPhone HDR to SDR.
Whisper output is in `transcripts/`. Most clips have no clear speech, so "Terima kasih
kerana menonton" there is a Whisper hallucination, not something anyone said.

All text stays within y 270-1248 and x 60-900, clear of the TikTok and Reels interface.
Set the `guides` prop to `true` to show that box in Remotion Studio.
