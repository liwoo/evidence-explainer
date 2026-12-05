#!/usr/bin/env python3
"""Contact sheets (run from W).
  sheet.py stills [--zones] [--comp PartN] -> preview/sheet.jpg (or preview/sheet-PartN.jpg) from remotion/stills.mjs output, labelled with time;
                                      --zones tints TikTok's UI zones red (top tabs, right action rail, bottom caption block)
  sheet.py video FILE.mp4 t1 t2 ... -> out/contact-sheet.jpg sampled from the rendered file"""
import glob, subprocess, sys, os
from PIL import Image, ImageDraw

def zones(im):
    s = im.width / 1080; ov = Image.new('RGBA', im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    d.rectangle([0, int(1540 * s), im.width, im.height], fill=(255, 0, 0, 70))            # username + caption
    d.rectangle([int(960 * s), int(880 * s), im.width, int(1540 * s)], fill=(255, 0, 0, 70))  # like/comment/share rail
    d.rectangle([0, 0, im.width, int(120 * s)], fill=(255, 0, 0, 70))                     # Following | For You
    return Image.alpha_composite(im.convert('RGBA'), ov).convert('RGB')

def grid(ims, labels, out, cols=7, w=300):
    h = int(w * 16 / 9); S = Image.new('RGB', (cols * w, ((len(ims) + cols - 1) // cols) * (h + 22)), 'white'); d = ImageDraw.Draw(S)
    for i, (im, lb) in enumerate(zip(ims, labels)):
        x, y = (i % cols) * w, (i // cols) * (h + 22); S.paste(im.resize((w, h)), (x, y + 22)); d.text((x + 4, y + 4), lb, fill='black')
    os.makedirs(os.path.dirname(out), exist_ok=True); S.save(out, quality=85); print(out)

if sys.argv[1] == 'stills':
    comp = sys.argv[sys.argv.index('--comp') + 1] if '--comp' in sys.argv else ''
    fs = sorted(glob.glob(f'preview/{comp + "-" if comp else ""}f[0-9]*.png'))
    ims = [Image.open(f).convert('RGB') for f in fs]
    if '--zones' in sys.argv: ims = [zones(im) for im in ims]
    grid(ims, [f"{int(os.path.basename(f).split('f')[-1][:4]) / 30:.1f}s" for f in fs], f'preview/sheet{"-" + comp if comp else ""}.jpg')
else:
    f, ts = sys.argv[2], sys.argv[3:]; ims = []
    for i, t in enumerate(ts):
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', t, '-i', f, '-frames:v', '1', '-vf', 'scale=540:-1', f'/tmp/cs{i}.png'], check=True)
        ims.append(Image.open(f'/tmp/cs{i}.png').convert('RGB'))
    grid(ims, [f'{t}s' for t in ts], 'out/contact-sheet.jpg')
