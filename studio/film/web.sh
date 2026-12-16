set -eu
frames=${FRAMES:-/tmp/kcurve}
for width in 1440 800; do
 "${FFMPEG:-ffmpeg}" -y -loglevel error -framerate 24 -start_number 1 -i "$frames/%04d.png" -frames:v 528 -vf "eq=contrast=1.055:saturation=0.92:brightness=-0.015,colorbalance=rm=0.035:bm=-0.028:rh=0.02:bh=-0.015,scale=$width:-2:out_color_matrix=bt709,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -preset medium -crf 20 -force_key_frames "expr:lte(t,1.25)" -g 48 -movflags +faststart "film/workcell-$width.mp4"
done
