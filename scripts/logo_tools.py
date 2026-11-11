#!/usr/bin/env python3
"""Logo helpers (run from the working dir W; logos live in W/logos and are copied to W/remotion/public/logos).

  logo_tools.py wiki NAME "File:Visa Inc. logo (2021–present).svg"   # Wikimedia Commons -> logos/NAME.png (800px) + credits.json
  logo_tools.py search "Visa logo"                                    # list Commons file titles to pick from
  logo_tools.py knockout NAME [threshold=120]                         # dark logo on a light/gradient bg -> transparent PNG
  logo_tools.py crop NAME OUT x0 y0 x1 y1                             # e.g. an app icon out of an App Store screenshot
  logo_tools.py mark NAME OUT                                         # leftmost blob of a wordmark (the symbol) -> OUT
  logo_tools.py sync                                                  # copy logos/ -> remotion/public/logos + write remotion/src/logos.json
  logo_tools.py sheet                                                 # logos on white, labelled -> logos/sheet.jpg (look at it)
Commons rate-limits bursts (HTTP 429): the script sleeps 4 s between calls. Record every licence (credits.json);
CC BY / BY-SA logos need a credit line in the post copy."""
import json, os, sys, time, urllib.parse, urllib.request, glob, shutil
import numpy as np
from PIL import Image, ImageDraw

UA = {'User-Agent': 'explainer-video-research/1.0 (educational video)'}
os.makedirs('logos', exist_ok=True)

def api(params):
    u = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({**params, 'format': 'json'})
    return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA)))

cmd = sys.argv[1]
if cmd == 'search':
    d = api({'action': 'query', 'list': 'search', 'srnamespace': 6, 'srlimit': 10, 'srsearch': sys.argv[2]})
    for r in d['query']['search']: print(r['title'])
elif cmd == 'wiki':
    name, title = sys.argv[2], sys.argv[3]
    d = api({'action': 'query', 'prop': 'imageinfo', 'iiprop': 'url|extmetadata', 'iiurlwidth': 800, 'titles': title})
    info = list(d['query']['pages'].values())[0]['imageinfo'][0]
    time.sleep(4)
    open(f'logos/{name}.png', 'wb').write(urllib.request.urlopen(urllib.request.Request(info['thumburl'], headers=UA)).read())
    cr = json.load(open('logos/credits.json')) if os.path.exists('logos/credits.json') else {}
    meta = info['extmetadata']
    cr[name] = {'source': 'Wikimedia Commons', 'file': title, 'license': meta.get('LicenseShortName', {}).get('value'), 'artist': meta.get('Artist', {}).get('value', '')[:200]}
    json.dump(cr, open('logos/credits.json', 'w'), indent=1)
    print(name, cr[name]['license'])
elif cmd == 'knockout':
    name = sys.argv[2]; thr = float(sys.argv[3]) if len(sys.argv) > 3 else 120
    im = np.array(Image.open(f'logos/{name}.png').convert('RGB')).astype(float)
    lum = im.mean(2); a = np.clip((thr - lum) * 4, 0, 255)
    out = Image.fromarray(np.dstack([np.full_like(lum, 18)] * 3 + [a]).astype(np.uint8), 'RGBA')
    out.crop(out.getbbox()).save(f'logos/{name}.png'); print('knocked out', name)
elif cmd == 'crop':
    name, out, *box = sys.argv[2:]
    Image.open(name if os.path.exists(name) else f'logos/{name}.png').crop(tuple(map(int, box))).save(f'logos/{out}.png'); print('saved', out)
elif cmd == 'mark':
    name, out = sys.argv[2:4]
    L = Image.open(f'logos/{name}.png').convert('RGBA'); A = np.array(L.getchannel('A')) > 60; cols = A.any(0)
    x0 = int(np.argmax(cols)); x = x0
    while x < len(cols) and cols[x]: x += 1
    M = L.crop((x0, 0, x, L.height)); M.crop(M.getbbox()).save(f'logos/{out}.png'); print('saved', out)
elif cmd == 'sync':
    os.makedirs('remotion/public/logos', exist_ok=True)
    sizes = {}
    for f in sorted(glob.glob('logos/*.png')):
        n = os.path.basename(f)[:-4]
        if n == 'sheet': continue
        shutil.copy(f, f'remotion/public/logos/{n}.png'); sizes[n] = list(Image.open(f).size)
    json.dump(sizes, open('remotion/src/logos.json', 'w'), indent=1); print(sizes)
elif cmd == 'sheet':
    fs = [f for f in sorted(glob.glob('logos/*.png'))]
    S = Image.new('RGB', (300 * len(fs), 340), (200, 200, 200)); d = ImageDraw.Draw(S)
    for i, f in enumerate(fs):
        l = Image.open(f).convert('RGBA'); l.thumbnail((280, 280))
        bg = Image.new('RGBA', (300, 300), (255, 255, 255, 255)); bg.alpha_composite(l, ((300 - l.width) // 2, (300 - l.height) // 2))
        S.paste(bg.convert('RGB'), (i * 300, 40)); d.text((i * 300 + 5, 5), os.path.basename(f), fill='black')
    S.save('logos/sheet.jpg'); print('logos/sheet.jpg')
