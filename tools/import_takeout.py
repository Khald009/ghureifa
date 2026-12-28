#!/usr/bin/env python3
"""Merge Google Takeout subscriptions.csv into app/data/channels.json."""
import csv, json, sys, collections
ROOT = '/workspace/yt'
path = sys.argv[1]
write = '--write' in sys.argv
rows = []
with open(path, encoding='utf-8-sig', newline='') as f:
    for r in csv.DictReader(f):
        cid = (r.get('Channel Id') or '').strip()
        name = (r.get('Channel Title') or '').strip()
        url = (r.get('Channel Url') or '').strip()
        if cid and name:
            rows.append({'id': cid, 'name': name, 'url': url or ('https://www.youtube.com/channel/' + cid)})
print('takeout rows', len(rows))
cur = json.load(open(ROOT + '/app/data/channels.json', encoding='utf-8'))
by_id = {c['id']: c for c in cur}
added = 0
for r in rows:
    if r['id'] in by_id: continue
    by_id[r['id']] = {'id': r['id'], 'name': r['name'], 'handle': '', 'url': r['url'],
        'avatar': '', 'banner': '', 'subs': '', 'videos': '', 'description': '', 'summary': '',
        'tagline': '', 'tags': [], 'rooms': []}
    added += 1
out = list(by_id.values())
if write:
    json.dump(out, open(ROOT + '/app/data/channels.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('added', added, 'total', len(out), 'written', write)
print(dict(collections.Counter((c['rooms'][0] if c['rooms'] else '?') for c in out)))
