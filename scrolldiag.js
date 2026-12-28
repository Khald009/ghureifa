const out = [];
const all = document.querySelectorAll('*');
for(const el of all){
  if(el.scrollHeight > el.clientHeight + 200 && el.clientHeight > 200){
    out.push({tag: el.tagName, id: el.id, cls: (el.className||'').toString().slice(0,30), sh: el.scrollHeight, ch: el.clientHeight, st: el.scrollTop});
  }
}
out.sort(function(a,b){ return b.sh - a.sh; });
const top = out.slice(0,3);
if(top.length){
  const el = document.querySelector(top[0].tag + (top[0].id ? '#'+top[0].id : ''));
  if(el){ el.scrollTop = el.scrollHeight; }
}
await new Promise(function(r){ setTimeout(r, 2000); });
return {scrollables: top, cards: document.querySelectorAll('ytd-channel-renderer').length, docH: document.documentElement.scrollHeight};
