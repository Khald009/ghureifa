window.scrollTo(0, document.documentElement.scrollHeight * 0.4);
await new Promise(function(r){ setTimeout(r, 3000); });
window.scrollTo(0, document.documentElement.scrollHeight);
await new Promise(function(r){ setTimeout(r, 3000); });
return {docH: document.documentElement.scrollHeight, scrollY: window.scrollY, cards: document.querySelectorAll('ytd-channel-renderer').length, hasHeaders: !!(window.__hook && window.__hook.headers), urlCount: window.__hook ? window.__hook.urls.length : -1, keys: (window.__hook && window.__hook.headers) ? Object.keys(window.__hook.headers) : [], title: document.title};
