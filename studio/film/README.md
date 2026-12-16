# Kinesin workcell film and platform tour

The standalone page in Website/Kinesin-Lab.html embeds a 22-second film, the rotatable three.js model, platform screenshots, fonts, founder links, a results chart and an export of the illustrated run. No server is required. The version with the previous dye placement test is preserved in studio/dye-backup.

## Data and images

Co-Scientist experiment 4, run 3 is a completed virtual plate-reader check. The four images in platform/ are captures of the local Co-Scientist interface with only that experiment in its notebook. The workspace and charts show simulated data. No data from a physical instrument is represented.

From Website/studio, run python3 film/measurements.py to export the selected readings from the local read-only database to film/curve.json. For each concentration the chart averages the two recorded fluorescence values and subtracts the mean of the three blanks. The ratio uses the unrounded corrected means. Only those 15 readings are in the website CSV.

## Rebuilding

Run sh build.sh from Website/studio after changing page.html, style.css, the platform images or scene.js. The script uses the three.js and esbuild dependencies from Co-scientist/frontend and embeds the SVGs in Assets. Newsreader and DM Sans are bundled with their licenses.

Website/Kinesin-Workcell.blend contains the animated workcell and camera cuts. Its movements illustrate the handoff rather than reproducing the original simulator trajectory. The browser model shows a full return trip. The film switches from the bench to the data graphic after the scan.

To regenerate the Blender scene from the interactive animation, run sh film/export.sh and execute film/blender.py in Blender background mode. This replaces film/Standard.blend, so save any custom edits elsewhere first. The render script uses that file. Run film/check.py in Blender on the scene to verify that the highlighted wells match the saved data.

For a new render use an empty /tmp/kcurve directory. On the local Apple Metal installation run sh film/render.sh to produce frames 1–352. Run node film/chart.cjs to draw frames 353–528 with the saved results. This uses local Chrome and Playwright. Then run sh film/encode.sh with FFMPEG pointing at the ffmpeg binary with libass support. The script adds film/captions.ass, exports the MP4, creates stills and rebuilds the HTML.
