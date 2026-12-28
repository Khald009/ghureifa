if(!window.__hook){
  window.__hook = {headers:null, urls:[]};
  const origFetch = window.fetch;
  window.fetch = function(input, init){
    try{
      const url = (typeof input === 'string') ? input : (input && input.url) || '';
      if(url.indexOf('/youtubei/v1/browse') >= 0){
        const h = {};
        const src = (init && init.headers) || {};
        if(src.forEach){ src.forEach(function(v,k){ h[k]=v; }); }
        else { for(const k in src) h[k]=src[k]; }
        window.__hook.headers = h;
        window.__hook.urls.push(url);
      }
    }catch(e){}
    return origFetch.apply(this, arguments);
  };
  const origOpen = XMLHttpRequest.prototype.open;
  const origSet = XMLHttpRequest.prototype.setRequestHeader;
  XMLHttpRequest.prototype.open = function(m,u){ this.__u = u; return origOpen.apply(this, arguments); };
  XMLHttpRequest.prototype.setRequestHeader = function(k,v){
    try{ if(this.__u && this.__u.indexOf('/youtubei/v1/browse')>=0){ window.__hook.headers = window.__hook.headers||{}; window.__hook.headers[k]=v; } }catch(e){}
    return origSet.apply(this, arguments);
  };
}
window.scrollTo(0, 1200);
await new Promise(function(r){ setTimeout(r, 2500); });
return {hasHeaders: !!window.__hook.headers, keys: window.__hook.headers ? Object.keys(window.__hook.headers) : [], urlCount: window.__hook.urls.length, firstUrl: window.__hook.urls[0]||''};
