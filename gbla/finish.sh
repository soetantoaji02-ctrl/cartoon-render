#!/usr/bin/env bash
set -e
mkdir -p out frames
cat mix.opus.b64.part* | base64 -d > mix.opus
ffmpeg -v error -y -i mix.opus -af "loudnorm=I=-14:TP=-1.5:LRA=7" -ar 48000 -ac 2 mix.wav
ffmpeg -v error -y -framerate 30 -i frames/f%04d.jpg -i mix.wav -map 0:v:0 -map 1:a:0 -c:v libx264 -preset medium -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart out/gbla.mp4
ffprobe -v error -show_entries format=duration,size -show_entries stream=width,height,r_frame_rate,codec_name -of compact out/gbla.mp4
ffmpeg -i out/gbla.mp4 -vf "freezedetect=n=0.0005:d=0.4,blackdetect=d=0.05" -an -f null - 2>&1 | grep -E "freeze_start|black_start" || true
ffmpeg -i out/gbla.mp4 -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1
ls -lh out/gbla.mp4
