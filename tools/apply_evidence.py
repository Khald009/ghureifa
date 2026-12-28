import json, re
ROOT='/workspace/yt'
ev = json.load(open(ROOT+'/state/evidence.json', encoding='utf-8'))
d = json.load(open(ROOT+'/app/data/channels.json', encoding='utf-8'))
def first_sentence(s, n=160):
    s = re.sub(r'\s+',' ', s or '').strip()
    if not s: return ''
    s = re.sub(r'^(مرحب[اً]?|أهلاً|اهلا|Welcome|Hi|Hello)[^.!؟]{0,20}[!.,،]?\s*','',s, flags=re.I)
    parts = re.split(r'(?<=[.!؟])\s+', s)
    out = parts[0]
    if len(out) < 45 and len(parts) > 1: out = out + ' ' + parts[1]
    return out[:n].strip()
def from_titles(titles, n=3):
    ts = [t for t in titles if t][:n]
    if not ts: return ''
    return 'من آخر فيديوهاتها: ' + '، '.join('«'+t[:60]+'»' for t in ts) + '.'
updated = 0
for c in d:
    h = c.get('handle','')
    e = ev.get(h)
    if not e: continue
    if not c.get('avatar') and e.get('avatar'):
        c['avatar'] = re.sub(r'=s\d+', '=s176', e['avatar']); updated += 1
    if not c.get('description') and e.get('description'):
        c['description'] = e['description']
    if not c.get('summary'):
        c['summary'] = first_sentence(c.get('description','')) or from_titles(e.get('titles') or [])
    c['titles'] = (e.get('titles') or [])[:8]
json.dump(d, open(ROOT+'/app/data/channels.json','w',encoding='utf-8'), ensure_ascii=False, indent=1)
print('avatars filled', updated, 'with summary', sum(1 for c in d if c['summary']), 'of', len(d))
