import json, re, sys, collections
sys.path.insert(0,'/workspace/yt/tools')
from map_extra import MAP
MERGE = {'music':'ent','sport':'ent','food':'ent'}
def first_sentence(s, n=160):
    s = re.sub(r'\s+',' ', s or '').strip()
    if not s: return ''
    s = re.sub(r'^(مرحب[اً]?|أهلاً|اهلا|Welcome|Hi|Hello)[^.!؟]{0,20}[!.,،]?\s*','',s, flags=re.I)
    parts = re.split(r'(?<=[.!؟])\s+', s)
    out = parts[0]
    if len(out) < 45 and len(parts) > 1: out = out + ' ' + parts[1]
    return out[:n].strip()
d = json.load(open('/workspace/yt/app/data/fetched.json', encoding='utf-8'))
for c in d:
    if c['id'] in MAP: c['rooms'] = [MAP[c['id']]]
    if c['rooms'] and c['rooms'][0] in MERGE: c['rooms'] = [MERGE[c['rooms'][0]]]
    if not c['rooms']: c['rooms'] = ['misc']
    c['summary'] = first_sentence(c['description'])
json.dump(d, open('/workspace/yt/app/data/channels.json','w',encoding='utf-8'), ensure_ascii=False, indent=1)
print(dict(collections.Counter(c['rooms'][0] for c in d)), len(d))
print('no summary', sum(1 for c in d if not c['summary']))
