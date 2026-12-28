#!/usr/bin/env python3
"""Fetch public YouTube channel data (name, handle, avatar, banner, description,
subs, videos, country) and download the images locally.

Usage: fetch_channels.py input.json output.json
input.json: [{"q": "@handle" | "channel/UC..." | full URL, "rooms": ["id"], "summary": "..."}]
"""
import json, os, re, sys, subprocess, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, 'app/assets/img')
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36'

def curl(url, out=None):
    cmd = ['curl','-sSL','-m','40','-H','Accept-Language: en-US,en;q=0.9','-H','User-Agent: '+UA, url]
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

def text_of(node):
    if not node: return ''
    if isinstance(node, str): return node
    if 'simpleText' in node: return node['simpleText']
    if 'content' in node: return node['content']
    if 'runs' in node: return ''.join(r.get('text','') for r in node['runs'])
    return ''

def parse(html):
    m = re.search(r'var ytInitialData = (\{.*?\});</script>', html, re.S)
    if not m: return None
    d = json.loads(m.group(1))
    cm = find_all(d, 'channelMetadataRenderer')
    meta = cm[0] if cm else {}
    out = {
        'title': meta.get('title',''),
        'description': (meta.get('description') or '').strip(),
        'channelId': meta.get('externalId',''),
        'url': meta.get('vanityChannelUrl') or meta.get('channelUrl') or '',
        'avatar': ((meta.get('avatar') or {}).get('thumbnails') or [{}])[-1].get('url',''),
    }
    # banner
    banner = ''
    for key in ('imageBannerViewModel','imageBannerRenderer'):
        for node in find_all(d, key):
            srcs = (node.get('image') or {}).get('sources') or []
            if srcs:
                srcs = sorted(srcs, key=lambda s: (s.get('width') or 0))
                banner = srcs[-1].get('url','')
                break
        if banner: break
    if not banner:
        for node in find_all(d, 'banner'):
            srcs = ((node or {}).get('image') or {}).get('sources') or []
            if srcs:
                banner = sorted(srcs, key=lambda s:(s.get('width') or 0))[-1].get('url','')
                break
    out['banner'] = banner
    # metadata rows: part0 = "@handle", part1 = "533M" with accessibilityLabel "533 million subscribers, 1K videos"
    subs = videos = handle = ''
    for ph in find_all(d, 'pageHeaderViewModel'):
        md = ph.get('metadata') or {}
        cmv = md.get('contentMetadataViewModel') or {}
        rows = cmv.get('metadataRows') or []
        for row in rows:
            for part in row.get('metadataParts') or []:
                t = ((part.get('text') or {}).get('content') or '').strip()
                if t.startswith('@'): handle = t
                lab = part.get('accessibilityLabel') or ''
                if lab:
                    m1 = re.search(r'([\d.,]+\s*(?:[KMB]|thousand|million|billion)?)\s*subscribers?', lab, re.I)
                    if m1: subs = m1.group(1).strip()
                    m2 = re.search(r'([\d.,]+\s*(?:[KMB]|thousand|million|billion)?)\s*videos?', lab, re.I)
                    if m2: videos = m2.group(1).strip()
        break
    out['handle'] = handle
    out['subs'] = subs
    out['videos'] = videos
    # country from about (not on the main page) -> leave blank
    return out

def download(url, name):
    path = os.path.join(IMG, name)
    if not url: return ''
    curl(url, path)
    if os.path.exists(path) and os.path.getsize(path) > 800: return 'assets/img/'+name
    if os.path.exists(path): os.remove(path)
    return ''

def main():
    inp, outp = sys.argv[1], sys.argv[2]
    items = json.load(open(inp, encoding='utf-8'))
    os.makedirs(IMG, exist_ok=True)
    result = []
    for it in items:
        q = it['q'].strip()
        if q.startswith('http'): q = q.split('youtube.com/')[-1]
        q = q.lstrip('/')
        url = 'https://www.youtube.com/' + q
        html = curl(url).decode('utf-8','ignore')
        p = parse(html)
        if not p or not p['title']:
            print('FAILED:', it['q']); continue
        cid = p['channelId'] or hashlib.md5(p['title'].encode()).hexdigest()[:12]
        slug = re.sub(r'[^A-Za-z0-9_-]','',cid)[:26] or hashlib.md5(p['title'].encode()).hexdigest()[:10]
        rec = {
            'id': slug,
            'name': p['title'],
            'handle': p['handle'] or (p.get('url','').rstrip('/').split('/')[-1] if p.get('url') else ''),
            'url': p['url'] or url,
            'avatar': download(p['avatar'], slug+'-avatar.jpg'),
            'banner': download(p['banner'], slug+'-banner.jpg'),
            'subs': p['subs'],
            'videos': p['videos'],
            'description': p['description'],
            'summary': it.get('summary',''),
            'tagline': it.get('tagline',''),
            'tags': it.get('tags',[]),
            'rooms': it.get('rooms',[]),
        }
        result.append(rec)
        print('ok', rec['name'], '|', rec['handle'], '| subs', rec['subs'], '| banner', bool(rec['banner']), '| desc', len(rec['description']))
    json.dump(result, open(outp,'w',encoding='utf-8'), ensure_ascii=False, indent=1)
    print('wrote', outp, len(result))

if __name__ == '__main__':
    main()
