# Kinesin Robotics website

- `site/` is the built static website. Deploy the contents of this folder.
- `studio/` holds the source: page copy, styles, scripts, founder details and the film and 3D model assets.

To change the site, edit the files in `studio/` and rebuild with `sh build.sh` from that folder. See [studio/README.md](studio/README.md) for build, preview and release steps.

The build expects two sibling folders next to this repository: `../Assets` for the logo SVGs and `../Co-scientist/frontend` for esbuild and three.js.
