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
ffmpeg -i out/vlog.mp4 -c:v libx264 -preset fast -crf 21 -maxrate 8500k -bufsize 17000k -pix_fmt yuv420p \
  -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:a aac -b:a 192k -movflags +faststart out/splash-day-vlog.mp4
```

The last step sets the loudness and keeps the file under GitHub's 100 MB limit.

`prep_clips.py` needs an FFmpeg with `zscale`; it also converts iPhone HDR to SDR.
Whisper output is in `transcripts/`. Most clips have no clear speech, so "Terima kasih
kerana menonton" there is a Whisper hallucination, not something anyone said.

All text stays within y 270-1248 and x 60-900, clear of the TikTok and Reels interface.
Set the `guides` prop to `true` to show that box in Remotion Studio.
