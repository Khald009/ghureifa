/* رِواق — app shell: section registry + hash router + chrome */
window.App = (function(){
  const sections = [];
  const routes = [];
  const stack = [];
  let currentPath = '/';

  function registerSection(sec){
    sections.push(sec);
    (sec.routes||[]).forEach(r=>routes.push({pattern:r.path, render:r.render, mount:r.mount, section:sec.id, chrome:r.chrome}));
    return sec;
  }
  function match(path){
    const p = path.split('?')[0].replace(/\/+$/,'') || '/';
    for(const r of routes){
      const rp = r.pattern.split('/').filter(Boolean);
      const pp = p.split('/').filter(Boolean);
      if(rp.length !== pp.length) continue;
      const params = {};
      let ok = true;
      for(let i=0;i<rp.length;i++){
        if(rp[i].startsWith(':')) params[rp[i].slice(1)] = decodeURIComponent(pp[i]);
        else if(rp[i] !== pp[i]) { ok = false; break; }
      }
      if(ok) return {route:r, params, path:p};
    }
    return null;
  }
  function navigate(path, opts){
    opts = opts || {};
    if(path === currentPath && !opts.force) return;
    if(opts.replace){ location.replace('#'+path); }
    else { location.hash = '#'+path; }
  }
  function back(){
    if(stack.length > 1){ stack.pop(); const prev = stack[stack.length-1]; history.back(); }
    else navigate('/');
  }
  function roomPath(r){
    if(!r) return '/rooms';
    return r.kind === 'exams' ? '/exams' : '/rooms/' + r.id;
  }
  function roomMeta(r){
    if(!r) return '';
    if(r.kind === 'exams'){
      const n = (Store.exams() || []).reduce(function(a,d){ return a + ((d.slides||[]).length); }, 0);
      return n + (n === 1 ? ' صورة' : ' صور');
    }
    const c = Store.byRoom(r.id).length;
    return c + (c === 1 ? ' قناة' : ' قنوات');
  }

  function openExternal(url){
    try{
      if(window.AndroidBridge && AndroidBridge.openUrl){ AndroidBridge.openUrl(url); return; }
    }catch(e){}
    window.open(url, '_blank');
  }

  function path(){ return (location.hash||'#/').slice(1) || '/'; }

  async function render(){
    const p = path();
    const m = match(p);
    const view = document.getElementById('view');
    if(!m){
      view.innerHTML = '<div class="page empty">'+Icons.empty+'<p>الصفحة غير موجودة</p></div>';
      return;
    }
    if(p !== currentPath){ stack.push(p); if(stack.length>30) stack.shift(); }
    currentPath = p;
    const ctx = {params:m.params, path:p, section:m.route.section, chrome:m.route.chrome};
    let html;
    try{ html = m.route.render(ctx) || ''; }catch(e){ html = '<div class="page empty"><p>حصل خطأ في تحميل الصفحة</p></div>'; console.error(e); }
    view.innerHTML = '<div class="page">'+html+'</div>';
    window.scrollTo({top:0, behavior:'instant' in window ? 'instant' : 'auto'});
    renderChrome(ctx);
    if(typeof m.route.mount === 'function') m.route.mount(view, ctx);
    view.querySelectorAll('[data-scroll-top]').forEach(el=>el.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'})));
  }

  function renderChrome(ctx){
    const bar = document.getElementById('appbar');
    const deep = stack.length > 1;
    const sec = sections.find(s=>s.id===ctx.section);
    const brand = document.getElementById('brand');
    if(deep){
      brand.innerHTML = '<button class="back-btn" data-back aria-label="رجوع">'+Icons.back+'<span>'+(sec? (sec.title) : 'رجوع')+'</span></button>';
    } else {
      brand.innerHTML = '<span class="brand-mark">'+Icons.rooms+'</span><span class="wordmark">رِواق<span>'+(Store.get()&&Store.get().app? (Store.get().app.tagline||'') : '')+'</span></span>';
    }
    const tabs = document.getElementById('tabs');
    const items = sections.filter(s=>s.tab);
    const activeSection = ctx.section;
    tabs.innerHTML = items.map(s=>{
      const active = (s.id===activeSection) || ((s.tabAlias||[]).indexOf(activeSection) >= 0);
      const href = s.tabPath || ('/'+s.id);
      return '<button class="tab" data-go="'+href+'" aria-current="'+(active?'true':'false')+'">'+(Icons[s.icon]||'')+'<span>'+s.tabTitle+'</span></button>';
    }).join('');
  }

  function bind(){
    document.addEventListener('click', (e)=>{
      const go = e.target.closest('[data-go]');
      if(go){ e.preventDefault(); navigate(go.getAttribute('data-go')); return; }
      const back = e.target.closest('[data-back]');
      if(back){ e.preventDefault(); back(); return; }
      const ext = e.target.closest('[data-open]');
      if(ext){ e.preventDefault(); openExternal(ext.getAttribute('data-open')); return; }
      const rf = e.target.closest('[data-refresh]');
      if(rf){ e.preventDefault(); refresh(); return; }
      const theme = e.target.closest('[data-theme-set]');
      if(theme){ e.preventDefault(); Store.setTheme(theme.getAttribute('data-theme-set')); render(); return; }
    });
    window.addEventListener('hashchange', render);
    const onScroll = ()=>{ document.getElementById('appbar').classList.toggle('stuck', window.scrollY>6); };
    window.addEventListener('scroll', onScroll, {passive:true});
  }


  function toast(msg){
    let t = document.getElementById('toast');
    if(!t){ t = document.createElement('div'); t.id='toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(function(){ t.classList.remove('show'); }, 2200);
  }
  async function refresh(){
    const bar = document.getElementById('ptr');
    if(bar){ bar.classList.add('busy'); bar.textContent='بيجيب آخر داتا…'; }
    const r = await Store.sync({force:true});
    if(bar){ bar.classList.remove('busy'); bar.textContent='اسحب للتحديث'; }
    if(r.updated){ render(); toast('اتحدّثت الداتا'); }
    else if(r.offline){ toast('مفيش نت — بستخدم النسخة المحفوظة'); }
    else if(!r.busy){ toast('الداتا محدّثة'); }
    return r;
  }
  function initPull(){
    let startY = 0, pulling = false, dist = 0;
    const bar = document.getElementById('ptr');
    window.addEventListener('touchstart', function(e){
      if(window.scrollY <= 0 && e.touches.length === 1){ startY = e.touches[0].clientY; pulling = true; dist = 0; }
    }, {passive:true});
    window.addEventListener('touchmove', function(e){
      if(!pulling) return;
      dist = e.touches[0].clientY - startY;
      if(dist > 0 && window.scrollY <= 0 && bar){
        const d = Math.min(dist, 90);
        bar.style.transform = 'translateY(' + (d - 44) + 'px)';
        bar.style.opacity = String(Math.min(1, d/60));
      }
    }, {passive:true});
    window.addEventListener('touchend', function(){
      if(!pulling) return;
      pulling = false;
      if(bar){ bar.style.transform=''; bar.style.opacity=''; }
      if(dist > 70) refresh();
    });
  }


  function fixScroll(){
    try{
      const h=document.documentElement, b=document.body;
      const cs=getComputedStyle(h);
      if(cs.overflowY==='hidden'||cs.overflowY==='clip'){ h.style.overflowY='auto'; }
      const bs=getComputedStyle(b);
      if(bs.overflowY==='hidden'||bs.overflowY==='clip'){ b.style.overflowY='visible'; }
      h.style.height='auto'; b.style.height='auto';
      if(!h.style.minHeight) h.style.minHeight='100%';
    }catch(e){}
  }
  window.__scrollInfo = function(){
    const h=document.documentElement, b=document.body;
    return {innerH: window.innerHeight, docH: h.scrollHeight, viewH: h.clientHeight,
            scrollY: Math.round(window.scrollY), htmlOverflowY: getComputedStyle(h).overflowY,
            bodyOverflowY: getComputedStyle(b).overflowY, ua: (navigator.userAgent||'').slice(0,120)};
  };

  async function start(){
    Store.applyTheme();
    fixScroll();
    await Store.load();
    bind();
    if(!location.hash) location.replace('#/');
    await render();
    fixScroll();
    initPull();
    Store.onChange(function(){ render(); });
    Store.sync().then(function(r){ if(r.updated) render(); });
  }
  return {registerSection, sections, navigate, back, render, start, openExternal, path, refresh, toast, fixScroll, roomPath, roomMeta};
})();
