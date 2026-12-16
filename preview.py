"""Run python3 preview.py and visit http://localhost:4173/."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
page = Path(__file__).with_name("Kinesin-Preseed.html")

class Preview(BaseHTTPRequestHandler):
    def do_GET(self):
        version = str(page.stat().st_mtime_ns)
        if self.path == '/version':
            data = version.encode()
        elif self.path in ('/', '/Kinesin-Preseed.html'):
            reload_script = """<script>
setInterval(async () => {
  try {
    const response = await fetch('/version')
    if(response.ok && await response.text() !== 'VERSION') location.reload()
  } catch {}
}, 750)
</script>"""
            data = page.read_text().replace('</body>',reload_script.replace('VERSION',version)+'</body>').encode()
        else:
            return self.send_error(404)
        self.send_response(200)
        self.send_header('Content-Type','text/html; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def log_message(self,*args):
        pass
ThreadingHTTPServer(('127.0.0.1',4173), Preview).serve_forever()
