#!/bin/bash
set -eu
encoder=${FFMPEG:-ffmpeg}
frames=${FRAMES:-/tmp/kcurve}
grade='eq=contrast=1.065:saturation=0.92:brightness=-0.02,colorbalance=rm=0.035:bm=-0.028:rh=0.02:bh=-0.015'
"$encoder" -loglevel error -y -framerate 24 -start_number 1 -i "$frames/%04d.png" -frames:v 528 -vf "$grade,ass=film/captions.ass,scale=out_color_matrix=bt709,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -preset medium -crf 16 -g 48 -movflags +faststart ../Kinesin-Workcell.mp4
for pair in 0001:cover 0064:tip 0319:read; do
 "$encoder" -y -loglevel error -i "$frames/${pair%:*}.png" -vf "$grade,scale=1200:-2" -q:v 2 "film/${pair#*:}.jpg"
done
sh build.sh
