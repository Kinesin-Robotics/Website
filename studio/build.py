"""Publish the standalone landing page to the static site directory."""
import os
from pathlib import Path
import re

root = Path(__file__).resolve().parent.parent
out = root / "site"
page = (root / "Kinesin-Preseed.html").read_text(encoding="utf-8")
base = os.environ.get("SITE_URL", "").rstrip("/")
if base and not re.fullmatch(r"https://[a-zA-Z0-9.-]+", base):
    raise ValueError("Use an HTTPS origin for SITE_URL")

out.mkdir(exist_ok=True)
robots = "User-agent: *\nAllow: /\n"
sitemap = out / "sitemap.xml"
if base:
    page = page.replace("<style>", f'<link rel="canonical" href="{base}/">\n'
                        f'<meta property="og:url" content="{base}/">\n<style>', 1)
    robots += f"Sitemap: {base}/sitemap.xml\n"
    sitemap.write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
                       f'<url><loc>{base}/</loc></url></urlset>\n')
else:
    sitemap.unlink(missing_ok=True)
(out / "robots.txt").write_text(robots)
(out / "index.html").write_text(page, encoding="utf-8")
