if(!window.__hook){
  window.__hook = {headers:null, urls:[]};
  const origFetch = window.fetch;
  window.fetch = function(input, init){
    try{
      const url = (typeof input === 'string') ? input : (input && input.url) || '';
      if(url.indexOf('/youtubei/') >= 0){
        const h = {};
        const src = (init && init.headers) || {};
        if(src.forEach){ src.forEach(function(v,k){ h[k]=v; }); }
        else { for(const k in src) h[k]=src[k]; }
        if(!window.__hook.headers) window.__hook.headers = h;
        window.__hook.urls.push(url);
      }
    }catch(e){}
    return origFetch.apply(this, arguments);
  };
}
return {ok: true};
