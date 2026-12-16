set -e
NODE_PATH=../../../Co-scientist/frontend/node_modules ../../../Co-scientist/frontend/node_modules/.bin/esbuild motion.js --bundle --minify --outfile=motion.min.js
python3 assemble.py
