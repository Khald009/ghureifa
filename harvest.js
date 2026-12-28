function deepAll(root, sel, acc){
  acc = acc || [];
  try { acc.push.apply(acc, Array.from(root.querySelectorAll(sel))); } catch(e){}
  for(const el of root.querySelectorAll('*')){ if(el.shadowRoot) deepAll(el.shadowRoot, sel, acc); }
  return acc;
}
window.__gh = window.__gh || {map:{}, scrolls:0};
function grab(){
  const anchors = deepAll(document, 'a[href^="/@"], a[href^="/channel/"]');
  let added = 0;
  for(const a of anchors){
    const href = a.getAttribute('href')||'';
    const m = href.match(/^\/(@[^\/\?]+|channel\/[A-Za-z0-9_-]+)/);
    if(!m) continue;
    const key = m[1];
    const name = (a.textContent||'').trim();
    if(!key || !name || name.length>80) continue;
    if(!window.__gh.map[key]){
      window.__gh.map[key] = {key, name};
      added++;
    }
  }
  return added;
}
grab();
let stalls = 0, last = Object.keys(window.__gh.map).length;
const startH = document.documentElement.scrollHeight;
for(let i=0;i<120 && stalls<8;i++){
  window.scrollTo(0, document.documentElement.scrollHeight);
  await new Promise(r=>setTimeout(r,450));
  const added = grab();
  window.__gh.scrolls++;
  const c = Object.keys(window.__gh.map).length;
  if(c===last && added===0) stalls++; else stalls=0;
  last = c;
}
return {count: last, stalls, scrolls: window.__gh.scrolls, startH, endH: document.documentElement.scrollHeight, sample: Object.values(window.__gh.map).slice(0,5)};
