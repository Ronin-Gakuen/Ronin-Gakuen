#!/usr/bin/env python3
"""Android emülatöründe açık uygulamanın WebView'ına (Chrome DevTools Protokolü) bağlanıp durum toplar.
Yalnız CI'daki test derlemesinde çalışır (webContentsDebuggingEnabled açık). Kullanım: android-probe.py <çıktı klasörü>"""
import json, os, subprocess, sys, time, base64, urllib.request
import websocket  # pip install websocket-client

OUT = sys.argv[1] if len(sys.argv) > 1 else 'probe'
os.makedirs(OUT, exist_ok=True)
log = open(os.path.join(OUT, 'probe.txt'), 'w')
def p(*a):
    s = ' '.join(str(x) for x in a); print(s); log.write(s + '\n'); log.flush()

def sh(c): return subprocess.run(c, shell=True, capture_output=True, text=True).stdout

sock = None
for _ in range(30):
    for line in sh('adb shell cat /proc/net/unix').splitlines():
        if 'webview_devtools_remote' in line:
            sock = line.split()[-1].lstrip('@')
    if sock: break
    time.sleep(2)
p('socket', sock)
if not sock: sys.exit(0)
sh(f'adb forward tcp:9222 localabstract:{sock}')
pages = []
for _ in range(15):
    try:
        pages = json.load(urllib.request.urlopen('http://127.0.0.1:9222/json'))
        if pages: break
    except Exception as e: p('json err', e)
    time.sleep(2)
p('pages', [(x.get('type'), x.get('url')) for x in pages])
page = [x for x in pages if x.get('type') == 'page'][0]
ws = websocket.create_connection(page['webSocketDebuggerUrl'], timeout=60, suppress_origin=True)
mid = [0]
def cdp(method, **params):
    mid[0] += 1; i = mid[0]
    ws.send(json.dumps({'id': i, 'method': method, 'params': params}))
    while True:
        m = json.loads(ws.recv())
        if m.get('id') == i: return m.get('result', m)
        if m.get('method') == 'Runtime.consoleAPICalled':
            p('console', m['params']['type'], [a.get('value', a.get('description')) for a in m['params']['args']])
        if m.get('method') == 'Runtime.exceptionThrown':
            p('exception', m['params']['exceptionDetails'].get('exception', {}).get('description'))
def js(expr, wait=True):
    r = cdp('Runtime.evaluate', expression=expr, awaitPromise=wait, returnByValue=True)
    return r.get('result', {}).get('value', r)
def shot(name):
    r = cdp('Page.captureScreenshot', format='png')
    if 'data' in r:
        open(os.path.join(OUT, name + '.png'), 'wb').write(base64.b64decode(r['data']))
cdp('Runtime.enable'); cdp('Page.enable')

steps = json.load(open(os.environ.get('PROBE_STEPS', 'tools/android-probe-steps.json')))
for st in steps:
    if 'sleep' in st: time.sleep(st['sleep'])
    if 'js' in st:
        try: p(st.get('name', 'js'), '=>', json.dumps(js(st['js']), ensure_ascii=False)[:3000])
        except Exception as e: p(st.get('name', 'js'), 'ERR', e)
    if 'shot' in st: shot(st['shot'])
    if 'adbshot' in st: sh(f"adb exec-out screencap -p > {OUT}/{st['adbshot']}.png")
    if 'adb' in st: p('adb', st['adb'], sh('adb ' + st['adb'])[:500])
ws.close()
