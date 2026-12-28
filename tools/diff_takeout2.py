import csv, json, re, unicodedata, collections

def norm(s):
    s = (s or '').strip().lower()
    s = unicodedata.normalize('NFKC', s)
    s = re.sub('[\u0640\u064b-\u0652\u0670\u06d6-\u06ed]', '', s)  # tatweel + harakat
    s = re.sub(r'[إأآا]', 'ا', s)
    s = re.sub(r'[ىي]', 'ي', s)
    s = re.sub(r'[ةه]', 'ه', s)
    s = re.sub(r'[^\w\u0600-\u06ff ]+', ' ', s)
    s = re.sub(r'\s+', ' ', s).strip()
    return s

rows = {}
with open('/downloads/subscriptions-export-3b1efcd9.csv', encoding='utf-8-sig', newline='') as f:
    for r in csv.DictReader(f):
        cid = (r.get('معرّف القناة') or '').strip()
        name = (r.get('عنوان القناة') or '').strip()
        if cid:
            rows[cid] = name
print('takeout unique', len(rows))

cur = json.load(open('/workspace/yt/app/data/channels.json', encoding='utf-8'))
by_title = collections.defaultdict(list)
for cid, name in rows.items():
    by_title[norm(name)].append(cid)

matched, unmatched = {}, []
for c in cur:
    if c['id'] in rows:
        matched[c['id']] = c['id']
        continue
    cand = by_title.get(norm(c.get('name')), [])
    if len(cand) == 1:
        matched[c['id']] = cand[0]
    else:
        unmatched.append(c)

matched_takeout = set(matched.values())
to_add = [cid for cid in rows if cid not in matched_takeout]
to_remove = unmatched

print('matched by id/title', len(matched))
print('app unmatched (not in takeout)', len(to_remove))
print('takeout to add', len(to_add))
print('room breakdown of removals', dict(collections.Counter((c.get('rooms') or ['?'])[0] for c in to_remove)))
print('removals sample', [c.get('name') for c in to_remove[:15]])
print('adds sample', [rows[i] for i in to_add[:15]])

json.dump({'map': matched, 'add': [{'id': i, 'name': rows[i]} for i in to_add],
           'remove': [{'id': c['id'], 'name': c.get('name'), 'room': (c.get('rooms') or [''])[0]} for c in to_remove]},
          open('/tmp/diff2.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
