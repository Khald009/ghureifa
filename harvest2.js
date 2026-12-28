function deepAll(root, sel, acc){
  acc = acc || [];
  try { acc.push.apply(acc, Array.from(root.querySelectorAll(sel))); } catch(e){}
  for(const el of root.querySelectorAll('*')){ if(el.shadowRoot) deepAll(el.shadowRoot, sel, acc); }
  return acc;
}
window.__gh = window.__gh || {map:{}};
function grab(){
  let added = 0;
  for(const card of deepAll(document, 'ytd-channel-renderer')){
    const a = card.querySelector('a[href^="/@"], a[href^="/channel/"]');
    if(!a) continue;
    const href = a.getAttribute('href')||'';
    const m = href.match(/^\/(@[^\/\?]+|channel\/[A-Za-z0-9_-]+)/);
    if(!m) continue;
    const key = m[1];
    if(window.__gh.map[key]) continue;
    const raw = (card.innerText||'').split('\n').map(s=>s.trim()).filter(Boolean);
    const nameEl = card.querySelector('ytd-channel-name');
    const name = ((nameEl && nameEl.innerText) || raw[0] || '').trim();
    const handle = raw.find(t=>t.startsWith('@')) || '';
    const subsLine = raw.find(t=>/مشترك|subscriber/.test(t)) || '';
    const desc = raw.filter(t=>t!==name && t!==handle && t!==subsLine).join(' ').slice(0,400);
    const img = card.querySelector('img');
    window.__gh.map[key] = {key, name, handle, subs: subsLine, desc, avatar: img? img.src : ''};
    added++;
  }
  return added;
}
grab();
let stalls=0, last=Object.keys(window.__gh.map).length;
for(let i=0;i<160 && stalls<10;i++){
  window.scrollBy(0, 1200);
  await new Promise(r=>setTimeout(r,320));
  grab();
  const c = Object.keys(window.__gh.map).length;
  if(c===last) stalls++; else stalls=0;
  last=c;
}
return {count:last, stalls, scrollY:window.scrollY, docH:document.documentElement.scrollHeight, sample:Object.values(window.__gh.map).slice(0,3)};
