#!/usr/bin/env python3
import json, os, re, sys, subprocess
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36'
def curl(url):
    cmd = ['curl','-sSL','-m','30','-H','Accept-Language: ar,en;q=0.8','-H','User-Agent: '+UA, url]
    return subprocess.run(cmd, capture_output=True).stdout
def find_all(obj, key, out=None, depth=0):
    out = [] if out is None else out
    if depth > 20: return out
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k == key: out.append(v)
            find_all(v, key, out, depth+1)
    elif isinstance(obj, list):
        for v in obj: find_all(v, key, out, depth+1)
    return out
def txt(n):
    if not n: return ''
    if isinstance(n, str): return n
    if 'simpleText' in n: return n['simpleText']
    if 'content' in n: return n['content']
    if 'runs' in n: return ''.join(r.get('text','') for r in n['runs'])
    return ''
def one(h):
    html = curl('https://www.youtube.com/' + h + '/videos').decode('utf-8','ignore')
    m = re.search(r'var ytInitialData = (\{.*?\});</script>', html, re.S)
    if not m: return h, None
    d = json.loads(m.group(1))
    cm = find_all(d, 'channelMetadataRenderer')
    meta = cm[0] if cm else {}
    avatar = ((meta.get('avatar') or {}).get('thumbnails') or [{}])[-1].get('url','')
    desc = re.sub(r'\s+',' ', meta.get('description') or '').strip()
    titles = []
    for v in find_all(d, 'lockupMetadataViewModel')[:14]:
        t = txt(v.get('title'))
        if t: titles.append(t)
    if not titles:
        for v in find_all(d, 'videoRenderer')[:14]:
            t = txt(v.get('title'))
            if t: titles.append(t)
    return h, {'avatar': avatar, 'description': desc, 'titles': titles[:10], 'cid': meta.get('externalId','')}
def main():
    inp, outp = sys.argv[1], sys.argv[2]
    limit = int(sys.argv[3]) if len(sys.argv) > 3 else 120
    handles = json.load(open(inp, encoding='utf-8'))[:limit]
    out = {}
    if os.path.exists(outp): out = json.load(open(outp, encoding='utf-8'))
    todo = [h for h in handles if h not in out]
    with ThreadPoolExecutor(max_workers=5) as ex:
        for h, rec in ex.map(one, todo):
            if rec: out[h] = rec
    json.dump(out, open(outp,'w',encoding='utf-8'), ensure_ascii=False, indent=1)
    print('done', len(out), 'of', len(handles))
if __name__ == '__main__':
    main()
