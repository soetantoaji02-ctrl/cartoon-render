#!/usr/bin/env bash
set -e
mkdir -p out frames
if [ ! -f mix_raw.wav ]; then base64 -d mix.opus.b64 > mix.opus; ffmpeg -v error -y -i mix.opus -af "loudnorm=I=-14:TP=-1.5:LRA=7" -ar 48000 -ac 2 mix.wav; else ffmpeg -v error -y -i mix_raw.wav -af "loudnorm=I=-14:TP=-1.5:LRA=7" -ar 48000 -ac 2 mix.wav; fi
ffmpeg -v error -y -framerate 30 -i frames/f%04d.jpg -i mix.wav -vf "ass=subtitle.ass" -map 0:v:0 -map 1:a:0 -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart out/hujan-uang-asep.mp4
ffprobe -v error -show_entries format=duration -show_entries stream=width,height,r_frame_rate -of compact out/hujan-uang-asep.mp4
echo "--- QA (empty = no black/frozen spans)"; ffmpeg -i out/hujan-uang-asep.mp4 -vf "freezedetect=n=0.0005:d=0.4,blackdetect=d=0.05" -an -f null - 2>&1 | grep -E "freeze_start|black_start" || true
ffmpeg -i out/hujan-uang-asep.mp4 -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1
