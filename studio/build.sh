set -eu
export NODE_PATH=../../Co-scientist/frontend/node_modules
"$NODE_PATH/.bin/esbuild" scene.js --bundle --minify --outfile=scene.min.js
"$NODE_PATH/.bin/esbuild" ui.js --bundle --minify --outfile=ui.min.js
python3 build.py
