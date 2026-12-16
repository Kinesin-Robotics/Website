set -e
python3 film/export.py
NODE_PATH=../../Co-scientist/frontend/node_modules ../../Co-scientist/frontend/node_modules/.bin/esbuild rig-temp.js --platform=node --bundle --outfile=/tmp/k-rig.cjs
node /tmp/k-rig.cjs >/tmp/k-rig.json
mv rig-temp.js /tmp/k-rig-src.js
