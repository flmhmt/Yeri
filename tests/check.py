import os
os.makedirs("test-output",exist_ok=True)
import threading,http.server,functools
server=http.server.ThreadingHTTPServer(("127.0.0.1",8345),functools.partial(http.server.SimpleHTTPRequestHandler,directory="assets"))
threading.Thread(target=server.serve_forever,daemon=True).start()
from playwright.sync_api import sync_playwright
import sys
def run(p):
 b=p.chromium.launch(executable_path=os.getenv('YERI_CHROME'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 t=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,permissions=['camera'])
 t.on('pageerror',lambda e:print('ERROR',e,e.stack));t.on('console',lambda m:print(m.type,m.text[:280]) if m.type in ('error','warning') else None)
 t.on('requestfailed',lambda r:print('failed',r.url[:80]));t.set_default_timeout(4000)
 def snap(n):t.wait_for_timeout(380);t.screenshot(path='test-output/'+n+'.png')
 def press(a):t.locator('[data-act="'+a+'"]:visible').first.click()
 def tap(x,y):t.touchscreen.tap(x,y)
 t.goto('http://127.0.0.1:8345/')
 if len(sys.argv)==1:sys.argv.append('tests/roomcheck.py')
 if len(sys.argv)>1:
  exec(open(sys.argv[1]).read(),dict(globals(),**locals()));b.close();return
with sync_playwright() as p:run(p)
