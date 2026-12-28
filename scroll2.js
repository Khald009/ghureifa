function deepAll(root, sel, acc){
  acc = acc || [];
  try { acc.push.apply(acc, Array.from(root.querySelectorAll(sel))); } catch(e){}
  for(const el of root.querySelectorAll('*')){ if(el.shadowRoot) deepAll(el.shadowRoot, sel, acc); }
  return acc;
}
const out = {scrollY: window.scrollY, docTop: document.documentElement.scrollTop, bodyH: document.body.scrollHeight, docH: document.documentElement.scrollHeight};
out.scrollables = deepAll(document,'*').filter(el=>{
  const s = getComputedStyle(el);
  return /auto|scroll/.test(s.overflowY) && el.scrollHeight > 1500 && el.clientHeight > 200;
}).slice(0,6).map(el=>({tag:el.tagName, id:el.id, cls:(el.className||'').toString().slice(0,40), sh:el.scrollHeight, ch:el.clientHeight}));
out.items = deepAll(document,'ytd-rich-item-renderer').length;
out.title = document.title;
return out;
