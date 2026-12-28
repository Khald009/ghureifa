import csv, json, collections
ROOT='/workspace/yt'
path='/downloads/subscriptions-export-3b1efcd9.csv'
rows=[]
with open(path, encoding='utf-8-sig', newline='') as f:
    rd=csv.DictReader(f)
    print('headers:', rd.fieldnames)
    for r in rd:
        cid=(r.get('معرّف القناة') or r.get('Channel Id') or '').strip()
        name=(r.get('عنوان القناة') or r.get('Channel Title') or '').strip()
        url=(r.get('عنوان Url للقناة') or r.get('Channel Url') or '').strip()
        if cid:
            rows.append({'id':cid,'name':name,'url':url})
seen={}
for r in rows:
    seen.setdefault(r['id'], r)
print('rows', len(rows), 'unique ids', len(seen))

cur=json.load(open(ROOT+'/app/data/channels.json', encoding='utf-8'))
by_id={c['id']:c for c in cur}
print('app channels', len(cur), 'unique', len(by_id))

takeout_ids=set(seen)
app_ids=set(by_id)
to_add=sorted(takeout_ids-app_ids)
to_remove=sorted(app_ids-takeout_ids)
print('to_add', len(to_add))
print('to_remove', len(to_remove))

# which rooms are affected by removal
rem=[by_id[i] for i in to_remove]
cnt=collections.Counter((c.get('rooms') or ['?'])[0] for c in rem)
print('removal by room', dict(cnt))
# how many of the removed have summaries / are original batch
print('removed with summary', sum(1 for c in rem if c.get('summary')))
print('sample removed:', [(c['id'], c.get('name')) for c in rem[:12]])
print('sample add:', [(seen[i]['name']) for i in to_add[:12]])
json.dump({'add':[seen[i] for i in to_add], 'remove':[{'id':c['id'],'name':c.get('name'),'room':(c.get('rooms') or [''])[0]} for c in rem]},
          open('/tmp/diff.json','w',encoding='utf-8'), ensure_ascii=False, indent=1)
