import json, collections
R = '/workspace/yt/'
diff = json.load(open('/tmp/diff2.json', encoding='utf-8'))
mp = diff['map']
cur = json.load(open(R + 'app/data/channels.json', encoding='utf-8'))
newrecs = json.load(open('/tmp/new_records.json', encoding='utf-8'))
newrecs += json.load(open('/tmp/fetched_c.json', encoding='utf-8'))
got = {x['id'] for x in newrecs}
missing = [x for x in diff['add'] if x['id'] not in got]

# 1. normalise ids
remapped = 0
for c in cur:
    real = mp.get(c['id'])
    if real and real != c['id']:
        c['id'] = real
        remapped += 1

# 2. dedupe (same real id twice -> keep the richer one)
def richness(c):
    return (bool(c.get('summary')), bool(c.get('avatar')), len(c.get('description') or ''))
best = {}
for c in cur:
    k = c['id']
    if k not in best or richness(c) > richness(best[k]):
        best[k] = c
deduped = list(best.values())
dupes = len(cur) - len(deduped)

# 3. drop channels that are not in the export
remove_ids = {r['id'] for r in diff['remove']}
remove_ids |= set()  # ids were already normalised above for matched ones
kept = [c for c in deduped if c['id'] not in remove_ids]
removed = len(deduped) - len(kept)

# 4. add the new ones
have = {c['id'] for c in kept}
added = 0
for rec in newrecs:
    if rec['id'] in have:
        continue
    kept.append(rec)
    have.add(rec['id'])
    added += 1
for rec in missing:  # metadata fetch failed - keep the subscription with its title
    if rec['id'] in have:
        continue
    kept.append({'id': rec['id'], 'name': rec['name'], 'handle': '', 'url': 'https://www.youtube.com/channel/' + rec['id'],
                 'avatar': '', 'banner': '', 'subs': '', 'videos': '', 'description': '', 'summary': '',
                 'tagline': '', 'tags': [], 'rooms': ['misc']})
    have.add(rec['id'])
    added += 1

json.dump(kept, open(R + 'app/data/channels.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

print('start', len(cur))
print('ids normalised to real channel ids:', remapped)
print('duplicates merged:', dupes)
print('removed (not subscribed):', removed)
print('added:', added, '(with metadata', len(newrecs), '/ name only', len(missing), ')')
print('final total:', len(kept))
print('without summary:', sum(1 for c in kept if not c.get('summary')))
print('without avatar:', sum(1 for c in kept if not c.get('avatar')))
print('per room:', dict(collections.Counter((c.get('rooms') or ['?'])[0] for c in kept)))
