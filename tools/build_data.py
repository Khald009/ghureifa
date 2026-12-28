#!/usr/bin/env python3
"""Bundle data/*.json into data/bundle.js so the WebView can read it from file://
   Usage: build_data.py [--channels PATH]"""
import json, os, argparse
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser()
ap.add_argument('--channels', default=os.path.join(ROOT,'app/data/channels.json'))
a = ap.parse_args()
def rd(p):
    with open(p, encoding='utf-8') as f: return json.load(f)
bundle = {
  'app': rd(os.path.join(ROOT,'app/data/app.json')),
  'rooms': rd(os.path.join(ROOT,'app/data/rooms.json')),
  'channels': rd(a.channels),
  'news': rd(os.path.join(ROOT,'app/data/news.json')) if os.path.exists(os.path.join(ROOT,'app/data/news.json')) else [],
  'exams': rd(os.path.join(ROOT,'app/data/exams.json')) if os.path.exists(os.path.join(ROOT,'app/data/exams.json')) else {'decks':[]},
}
out = os.path.join(ROOT,'app/data/bundle.js')
with open(out,'w',encoding='utf-8') as f:
    f.write('window.GHREEFA = ')
    json.dump(bundle, f, ensure_ascii=False, separators=(',',':'))
    f.write(';\n')
print('bundle:', len(bundle['rooms']), 'rooms,', len(bundle['channels']), 'channels ->', out)
