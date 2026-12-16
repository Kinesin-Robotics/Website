# Kinesin Robotics

Edit `Kinesin-Preseed.html`. The page includes the logo, styles, animation and arm data.

Run `python3 preview.py` from the repository root and open http://localhost:4173/ for a live preview. The preview server reloads on save.

Run `sh studio/build.sh` before committing. Commit both the source and `site/index.html`. Deploy the contents of `site/`. Set `SITE_URL` to the public HTTPS origin at build time to include a canonical URL and sitemap.

The older workcell design and its source assets remain in `studio/` for reference.
