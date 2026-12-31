#!/bin/sh
# full-size master and a light copy for messaging apps
cd "$(dirname "$0")"
ffmpeg -v error -y -i out/mix.wav -af "loudnorm=I=-14:TP=-1.8:LRA=11,aresample=48000" -c:a aac -b:a 224k out/mix.m4a
V="-framerate 30 -i out/f/%05d.jpg -i out/mix.m4a -c:a copy -c:v libx264 -preset veryfast -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart"
ffmpeg -v error -y $V -vf format=yuv420p -crf 20 -maxrate 12M -bufsize 18M out/$1.mp4 &
ffmpeg -v error -y $V -vf scale=720:-2,format=yuv420p -crf 26 out/$1-whatsapp.mp4 &
wait
