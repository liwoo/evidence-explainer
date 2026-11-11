#!/usr/bin/env python3
"""voicewords.json -> remotion/src/words.json (subtitle words in ms), applying fixes (run from W).
  words.py [fixes.json]
fixes.json: {"replace": {"PawaPay.": "pawaPay.", "kwacha": "Kwacha"},
             "insertBefore": [{"word": "Follow", "add": ["You", "can"], "lower": true}]}
Whisper on the full cut sometimes DROPS a short phrase (here "You can" before "Follow"): re-transcribe that window
alone with tx.sh to confirm the audio has it, then insert it. Captions spell names right even if the speaker says them oddly."""
import json, sys
d = json.load(open('voicewords.json'))
fx = json.load(open(sys.argv[1])) if len(sys.argv) > 1 else {}
W = [{'text': s['text'].strip(), 'startMs': s['offsets']['from'], 'endMs': s['offsets']['to']} for s in d['transcription'] if s['text'].strip()]
rep = fx.get('replace', {})
for w in W: w['text'] = rep.get(w['text'], w['text'])
for ins in fx.get('insertBefore', []):
    for i, w in enumerate(W):
        if w['text'] == ins['word']:
            n = len(ins['add']); step = 130
            new = [{'text': a, 'startMs': w['startMs'] - step * (n - j), 'endMs': w['startMs'] - step * (n - j - 1)} for j, a in enumerate(ins['add'])]
            if ins.get('lower'): w['text'] = w['text'][0].lower() + w['text'][1:]
            W[i:i] = new; break
for a, b in zip(W, W[1:]):
    if a['endMs'] > b['startMs']: a['endMs'] = b['startMs']
json.dump(W, open('remotion/src/words.json', 'w'))
print(len(W), 'words ->', ' '.join(w['text'] for w in W))
