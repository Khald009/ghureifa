import json, sys, re, os
sys.path.insert(0, '/workspace/yt/tools')
from fetch_many import curl, parse
from concurrent.futures import ThreadPoolExecutor
from classify import ROOMS, score

def one(item):
    cid = item['id']
    try:
        html = curl('https://www.youtube.com/channel/' + cid).decode('utf-8', 'ignore')
    except Exception:
        return None
    p = parse(html)
    if not p or not p['name']:
        return None
    desc = p.get('description') or ''
    av = p.get('avatar') or ''
    bn = p.get('banner') or ''
    # remote, small + wide variants (same convention as the later batch)
    av = re.sub(r'=s\d+.*$', '=s176', av) if av else ''
    bn = re.sub(r'=w\d+.*$', '=w1280', bn) if bn else ''
    text = p['name'] + ' ' + desc
    rooms = [r for r, kws in ROOMS if score(text, kws) > 0]
    rooms = sorted(rooms, key=lambda r: -score(text, dict(ROOMS)[r]))[:2] or ['misc']
    summ = re.sub(r'\s+', ' ', desc).strip()
    if len(summ) > 150:
        cut = summ[:150]
        cut = cut[:cut.rfind(' ')] if ' ' in cut else cut
        summ = cut + '…'
    return {'id': cid, 'name': p['name'], 'handle': p.get('handle') or '',
            'url': 'https://www.youtube.com/channel/' + cid,
            'avatar': av, 'banner': bn,
            'subs': p.get('subs') and str(p['subs']) or '',
            'videos': p.get('videos') and str(p['videos']) or '',
            'description': desc, 'summary': summ,
            'tagline': '', 'tags': [], 'rooms': rooms}

def main():
    cand = json.load(open(sys.argv[1], encoding='utf-8'))
    outp = sys.argv[2]
    threads = int(sys.argv[3]) if len(sys.argv) > 3 else 8
    out = []
    with ThreadPoolExecutor(max_workers=threads) as ex:
        for i, rec in enumerate(ex.map(one, cand)):
            if rec: out.append(rec)
            if (i+1) % 40 == 0: print('done', i+1, 'kept', len(out), flush=True)
    json.dump(out, open(outp, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('wrote', outp, len(out), 'of', len(cand))

if __name__ == '__main__':
    main()
