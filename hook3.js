window.scrollBy(0, 4000);
await new Promise(function(r){ setTimeout(r, 1800); });
return {hook: !!window.__hook, hdr: !!(window.__hook && window.__hook.headers), n: window.__hook ? window.__hook.urls.length : -1, y: window.scrollY, c: document.querySelectorAll('ytd-channel-renderer').length};
