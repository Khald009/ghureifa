#!/usr/bin/env python3
"""Fetch many channel pages in parallel and build channels.json entries."""
import json, os, re, sys, subprocess, hashlib
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, 'app/assets/img')
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36'

def curl(url, out=None):
    cmd = ['curl','-sSL','-m','35','-H','Accept-Language: ar,en;q=0.8','-H','User-Agent: '+UA, url]
    if out: cmd += ['-o', out]
    r = subprocess.run(cmd, capture_output=True)
    return r.stdout if not out else b''

def find_all(obj, key, out=None, depth=0):
    out = [] if out is None else out
    if depth > 18: return out
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k == key: out.append(v)
            find_all(v, key, out, depth+1)
    elif isinstance(obj, list):
        for v in obj: find_all(v, key, out, depth+1)
    return out

def clean(s):
    return re.sub(r'\s+', ' ', (s or '')).strip()

def parse(html):
    m = re.search(r'var ytInitialData = (\{.*?\});</script>', html, re.S)
    if not m: return None
    d = json.loads(m.group(1))
    cm = find_all(d, 'channelMetadataRenderer')
    meta = cm[0] if cm else {}
    out = {'name': clean(meta.get('title','')), 'description': clean(meta.get('description')),
           'cid': meta.get('externalId',''), 'url': meta.get('vanityChannelUrl') or meta.get('channelUrl') or '',
           'avatar': ((meta.get('avatar') or {}).get('thumbnails') or [{}])[-1].get('url',''),
           'banner': '', 'handle': '', 'subs': '', 'videos': ''}
    for key in ('imageBannerViewModel','imageBannerRenderer','banner'):
        for node in find_all(d, key):
            srcs = ((node or {}).get('image') or {}).get('sources') or []
            if srcs:
                out['banner'] = sorted(srcs, key=lambda s:(s.get('width') or 0))[-1].get('url','')
                break
        if out['banner']: break
    for ph in find_all(d, 'pageHeaderViewModel'):
        md = ph.get('metadata') or {}
        cmv = md.get('contentMetadataViewModel') or {}
        for row in cmv.get('metadataRows') or []:
            for part in row.get('metadataParts') or []:
                t = ((part.get('text') or {}).get('content') or '').strip()
                if t.startswith('@'): out['handle'] = t
                lab = part.get('accessibilityLabel') or ''
                if lab:
                    m1 = re.search(r'([\d.,]+\s*(?:[KMB]|thousand|million|billion)?)\s*subscribers?', lab, re.I)
                    if m1: out['subs'] = m1.group(1).strip()
                    m2 = re.search(r'([\d.,]+\s*(?:[KMB]|thousand|million|billion)?)\s*videos?', lab, re.I)
                    if m2: out['videos'] = m2.group(1).strip()
        break
    return out

def small(url, kind):
    if not url: return ''
    if kind == 'avatar':
        return re.sub(r'=s\d+', '=s176', url)
    return re.sub(r'=w\d+', '=w1280', url)

def fmt_num(s):
    if not s: return ''
    m = re.match(r'([\d.,]+)\s*(K|M|B|thousand|million|billion)?', s.strip(), re.I)
    if not m: return s
    n, u = m.group(1), (m.group(2) or '').lower()
    u = {'k':'ألف','m':'مليون','b':'مليار','thousand':'ألف','million':'مليون','billion':'مليار'}.get(u,'')
    return (n+' '+u).strip()

def one(item):
    key = item['key']
    try:
        html = curl('https://www.youtube.com/' + key).decode('utf-8','ignore')
    except Exception:
        return None
    p = parse(html)
    if not p or not p['name']:
        return None
    slug = re.sub(r'[^A-Za-z0-9_-]','', p['cid'] or key)[:26] or hashlib.md5(key.encode()).hexdigest()[:10]
    rec = {'id': slug, 'name': p['name'],
           'handle': p['handle'] or (key if key.startswith('@') else ''),
           'url': 'https://www.youtube.com/' + (key if key.startswith('@') else 'channel/' + (p['cid'] or '')),
           'avatar': '', 'banner': '', 'subs': fmt_num(p['subs']), 'videos': fmt_num(p['videos']),
           'description': p['description'], 'summary': '', 'tagline': '', 'tags': [], 'rooms': []}
    a = small(p['avatar'],'avatar'); b = small(p['banner'],'banner')
    if a:
        path = os.path.join(IMG, slug+'-avatar.jpg'); curl(a, path)
        if os.path.exists(path) and os.path.getsize(path) > 500: rec['avatar'] = 'assets/img/'+slug+'-avatar.jpg'
        elif os.path.exists(path): os.remove(path)
    if b:
        path = os.path.join(IMG, slug+'-banner.jpg'); curl(b, path)
        if os.path.exists(path) and os.path.getsize(path) > 800: rec['banner'] = 'assets/img/'+slug+'-banner.jpg'
        elif os.path.exists(path): os.remove(path)
    return rec

def main():
    cand, outp = sys.argv[1], sys.argv[2]
    limit = int(sys.argv[3]) if len(sys.argv) > 3 else 400
    threads = int(sys.argv[4]) if len(sys.argv) > 4 else 6
    d = json.load(open(cand, encoding='utf-8'))
    items = d['all'][:limit] if isinstance(d, dict) else d[:limit]
    os.makedirs(IMG, exist_ok=True)
    out = []
    with ThreadPoolExecutor(max_workers=threads) as ex:
        for i, rec in enumerate(ex.map(one, items)):
            if rec: out.append(rec)
            if (i+1) % 50 == 0: print('done', i+1, 'kept', len(out), flush=True)
    json.dump(out, open(outp,'w',encoding='utf-8'), ensure_ascii=False, indent=1)
    print('wrote', outp, len(out), 'of', len(items))

if __name__ == '__main__':
    main()
