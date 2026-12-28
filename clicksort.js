const chips = Array.from(document.querySelectorAll('*')).filter(function(el){
  return el.children.length === 0 && (el.textContent||'').trim() === 'الأكثر صلة';
});
if(!chips.length) return {found: false};
chips[0].click();
await new Promise(function(r){ setTimeout(r, 1500); });
const items = Array.from(document.querySelectorAll('*')).filter(function(el){
  return el.children.length === 0 && (el.textContent||'').trim() === 'نشاط جديد';
});
if(items.length){ items[0].click(); }
await new Promise(function(r){ setTimeout(r, 4000); });
return {found: true, items: items.length, hdr: !!(window.__hook && window.__hook.headers), urls: (window.__hook ? window.__hook.urls.slice(0,2) : []), cards: document.querySelectorAll('ytd-channel-renderer').length};
