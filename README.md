# Family Day vlog

Final video: `out/family-day-vlog.mp4` (1080x1920, 30 fps).

## Music credit (required when you post)

> "Reunited" Kevin MacLeod (incompetech.com)
> Licensed under Creative Commons: By Attribution 4.0 License
> http://creativecommons.org/licenses/by/4.0/

The song is 120 BPM, so shot lengths in `edl.json` are multiples of 0.5 s to keep cuts on the beat.
The drums come in at 38 s. The original camera sound is not used.


| To change | Edit |
|---|---|
| Caption words and chapter titles | `src/captions.ts` |
| Shots, cut points, speed, transition into each shot (`tr`) | `src/edl.json` |
| Transition lengths (re-run `prep_clips.py` after) | `src/transitions.json` |
| Look, motion graphics, safe zone | `src/Vlog.tsx` |

The raw footage and cut clips are not in the repo. To rebuild:

```
npm install
python3 scripts/prep_clips.py <folder with the raw .MOV files>
npm run render
ffmpeg -i out/vlog.mp4 -c:v libx264 -preset fast -crf 21 -maxrate 10000k -bufsize 20000k -pix_fmt yuv420p \
  -af volume=-2.2dB,alimiter=limit=0.84:level=false -ar 48000 -c:a aac -b:a 256k -movflags +faststart out/family-day-vlog.mp4
```

The last step sets the loudness and keeps the file under GitHub's 100 MB limit.

`prep_clips.py` needs an FFmpeg with `zscale`; it also converts iPhone HDR to SDR.
Whisper output is in `transcripts/`. Most clips have no clear speech, so "Terima kasih
kerana menonton" there is a Whisper hallucination, not something anyone said.

All text stays within y 270-1248 and x 60-900, clear of the TikTok and Reels interface.
Set the `guides` prop to `true` to show that box in Remotion Studio.
