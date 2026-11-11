#!/usr/bin/env python3
"""Register a non-screenshot image (a diagram pulled from docs, a photo) as a shot the engine can pan/zoom:
  register_image.py NAME path/to/image.png   -> copies to remotion/public/shots/NAME.png, adds {w,h,targets:[]} to remotion/src/shots.json
Use `fitWidth` on the scene to show only part of a wide diagram across the 1080 px frame, and `callouts` (image px) for boxes."""
import json, os, shutil, sys
from PIL import Image
name, path = sys.argv[1:3]
os.makedirs('remotion/public/shots', exist_ok=True)
shutil.copy(path, f'remotion/public/shots/{name}.png')
p = 'remotion/src/shots.json'
S = json.load(open(p)) if os.path.exists(p) else {}
w, h = Image.open(path).size
S[name] = {'url': '', 'w': w, 'h': h, 'targets': []}
json.dump(S, open(p, 'w'), indent=1); print(name, w, h)
