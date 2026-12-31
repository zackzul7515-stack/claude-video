#!/bin/sh
# full-size master and a light copy for messaging apps
cd "$(dirname "$0")"
ffmpeg -v error -y -i out/a.wav -af "highpass=f=38,bass=g=-6:f=130,equalizer=f=1200:t=q:w=0.8:g=3,treble=g=7:f=3000,loudnorm=I=-14:TP=-2:LRA=9,aresample=48000" -c:a aac -b:a 192k out/a.m4a
V="-framerate 30 -i out/f/%05d.jpg -i out/a.m4a -c:a copy -c:v libx264 -preset veryfast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart"
ffmpeg -v error -y $V -vf format=yuv420p -crf 20 -maxrate 12M -bufsize 18M out/allstar-pendikir-v2.mp4 &
ffmpeg -v error -y $V -vf scale=720:-2,format=yuv420p -crf 26 out/allstar-pendikir-v2-whatsapp.mp4 &
wait
