const tags = {};
function walk(root){
  for(const el of root.querySelectorAll('*')){
    const t = el.tagName.toLowerCase();
    if(t.includes('-')) tags[t] = (tags[t]||0)+1;
    if(el.shadowRoot) walk(el.shadowRoot);
  }
}
walk(document);
const top = Object.entries(tags).sort((a,b)=>b[1]-a[1]).slice(0,18);
const main = document.querySelector('ytd-browse') || document.body;
let txt = '';
try{ txt = (main.innerText||'').slice(0,600); }catch(e){}
return {tags: top, txt, anchors: document.querySelectorAll('a[href^="/@"],a[href^="/channel/"]').length};
