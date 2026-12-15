from pathlib import Path
import time,subprocess,sys,threading,os
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from timeline import BLACK,FPS
os.chdir(Path(__file__).resolve().parent)
subprocess.run(['../../node_modules/.bin/esbuild','movie.js','--bundle','--format=iife','--outfile=bundle.js'],check=True)
script=Path('bundle.js').read_bytes()
preview='full' not in sys.argv
width=960 if preview else 1920
dir=Path('proof' if preview else 'frames')
dir.mkdir(exist_ok=True)
class H(BaseHTTPRequestHandler):
 def do_GET(self):
  src=script if self.path=='/bundle.js' else b'<!doctype html><meta charset="utf-8"><body><script src="./bundle.js"></script></body>'
  self.send_response(200);self.send_header('Content-Type','application/javascript' if self.path=='/bundle.js' else 'text/html')
  self.send_header('Content-Length',str(len(src)));self.end_headers();self.wfile.write(src)
 def do_POST(self):
  ix=int(self.path[1:])
  data=self.rfile.read(int(self.headers['Content-Length']))
  assert data[:2]==b'\xff\xd8' and data[-2:]==b'\xff\xd9'
  (dir/f'{ix:04d}.jpg').write_bytes(data)
  self.send_response(204);self.end_headers()
 def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),H)
threading.Thread(target=server.serve_forever,daemon=True).start()
indices=[0,33,61,67,98,106,134,146,153,176,183,194,208,228,249,259,273,289,301,312,325,353,381,414,461]
if not preview:indices=range(BLACK)
if any(x.isdigit() for x in sys.argv[1:]):indices=[int(x) for x in sys.argv[1:] if x.isdigit()]
with sync_playwright() as pw:
 b=pw.webkit.launch(headless=True) if 'chrome' not in sys.argv else pw.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader','--enable-webgl'])
 page=b.new_page(viewport={'width':width,'height':width*9//16})
 page.on('pageerror',lambda e: print('ERROR',e,flush=True))
 page.on('console',lambda m:print(m.type,m.text[:1700],flush=True) if m.type in ('error','warning') else None)
 page.goto('http://127.0.0.1:%d/?width=%d'%(server.server_port,width))
 print('loaded',flush=True);tic=time.time()
 for j,i in enumerate(indices):
  if 'resume' in sys.argv and (dir/f'{i:04d}.jpg').exists():continue
  page.evaluate('''async ([i,fps])=>{let canvas=frame(i/fps);let body=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.968));await fetch('/'+i,{body,method:'POST'})}''',[i,FPS])
  if j%16==0 or preview:print(i,'%.2f'%(time.time()-tic),flush=True)
 b.close()
print('done %.2f'%(time.time()-tic))
server.shutdown()
