/* غرف القنوات — rooms of YouTube channels.
   Routes: /rooms, /rooms/:id, /channel/:id, /search */
(function(){
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function avatar(c, size){
    const cls = 'avatar avatar--'+(size||'md');
    if(c.avatar) return `<span class="${cls}"><img src="${esc(c.avatar)}" alt="" loading="lazy"></span>`;
    const initial = (c.name||'?').trim().charAt(0);
    return `<span class="${cls} avatar--fallback">${esc(initial)}</span>`;
  }

  function renderRooms(){
    const rooms = Store.rooms();
    const total = Store.channels().length;
    const cards = rooms.map(r=>{
      const n = Store.byRoom(r.id).length;
      return `
        <button class="room-card" data-go="/rooms/${r.id}" style="--hue:${r.hue||'#B8452F'}">
          <span class="room-card__wash"></span>
          <span class="room-card__icon">${Icons[r.icon]||Icons.rooms}</span>
          <span class="room-card__arrow">${Icons.chev}</span>
          <span class="room-card__name">${esc(r.name)}</span>
          <span class="room-card__meta"><span class="num">${n}</span> ${n===1?'قناة':'قنوات'}</span>
        </button>`;
    }).join('');
    return `
      <h1 class="title">الغرف</h1>
      <h2 class="subtitle">${esc((Store.get().app||{}).roomsIntro||'')}</h2>
      <button class="btn btn--ghost btn--block" data-go="/search" style="justify-content:flex-start;margin-bottom:18px">
        ${Icons.search}<span>ابحث في <span class="num">${total}</span> قناة</span>
      </button>
      <div class="room-grid stagger">${cards}</div>
    `;
  }

  function chanCard(c){
    return `
      <button class="chan-card" data-go="/channel/${c.id}">
        ${avatar(c,'md')}
        <span class="chan-card__meta">
          <span class="chan-card__name">${esc(c.name)}</span>
          <span class="chan-card__sub">${esc(c.tagline||(c.subs? c.subs+' مشترك':''))}</span>
        </span>
        <span class="chan-card__chev">${Icons.chev}</span>
      </button>`;
  }

  function renderRoom(ctx){
    const r = Store.room(ctx.params.id);
    if(!r) return `<div class="empty">${Icons.empty}<p>الغرفة غير موجودة</p></div>`;
    const list = Store.byRoom(r.id);
    const first = list.slice(0, 60).map(chanCard).join('');
    return `
      <div class="room-hero" style="--hue:${r.hue||'#B8452F'}">
        <span class="room-hero__wash"></span>
        <span class="room-hero__icon">${Icons[r.icon]||Icons.rooms}</span>
        <h1>${esc(r.name)}</h1>
        <p>${esc(r.description||'')}</p>
        <span class="room-hero__count">${Icons.users}<span><span class="num">${list.length}</span> قناة</span></span>
      </div>
      <div class="chan-grid stagger" id="room-grid">${first}</div>
      ${list.length > 60 ? `<button class="btn btn--ghost btn--block" id="more" style="margin-top:14px">شوف باقي القنوات (<span class="num">${list.length-60}</span>)</button>` : ''}
      ${list.length === 0 ? `<div class="empty">${Icons.empty}<p>لسه مفيش قنوات في الغرفة دي</p></div>` : ''}
    `;
  }

  function mountRoom(root, ctx){
    const list = Store.byRoom(ctx.params.id);
    const grid = root.querySelector('#room-grid');
    const more = root.querySelector('#more');
    if(!grid || !more) return;
    let shown = 60;
    more.addEventListener('click', function(){
      grid.insertAdjacentHTML('beforeend', list.slice(shown, shown + 60).map(chanCard).join(''));
      shown += 60;
      if(shown >= list.length){ more.remove(); }
      else { more.innerHTML = 'شوف باقي القنوات (<span class="num">' + (list.length - shown) + '</span>)'; }
    });
  }


  function gaActions(c){
    if(!window.GA) return '';
    const st = GA.status();
    if(!st.connected) return '';
    const sid = GA.subId(c.id);
    if(sid){
      return `
        <div class="chan-actions" style="margin-bottom:10px">
          <button class="btn btn--ghost" data-unsub="${esc(c.id)}">${Icons.users}<span>إلغاء الاشتراك</span></button>
          <button class="btn btn--ghost" data-open="${esc(c.url||('https://www.youtube.com/'+(c.handle||'')))}">${Icons.youtube}<span>الجرس</span></button>
        </div>
        <p class="sync-box__note" style="margin:-4px 0 12px">إعداد الجرس (كل الإشعارات / مخصّص / بدون) بيتظبط من يوتيوب نفسه — الزرار بيفتح صفحة القناة هناك.</p>`;
    }
    return `<div class="chan-actions" style="margin-bottom:10px"><button class="btn btn--primary" data-sub="${esc(c.id)}">${Icons.users}<span>اشتراك</span></button></div>`;
  }

  function renderChannel(ctx){
    const c = Store.channel(ctx.params.id);
    if(!c) return `<div class="empty">${Icons.empty}<p>القناة غير موجودة</p></div>`;
    const rooms = (c.rooms||[]).map(id=>Store.room(id)).filter(Boolean);
    const primaryRoom = rooms[0];
    const siblings = primaryRoom ? Store.byRoom(primaryRoom.id).filter(x=>x.id!==c.id).slice(0,12) : [];
    const stats = [];
    if(c.subs) stats.push(`<span class="chip chip--line">${Icons.users}<span class="num">${esc(c.subs)}</span> مشترك</span>`);
    if(c.videos) stats.push(`<span class="chip chip--line">${Icons.youtube}<span class="num">${esc(c.videos)}</span> فيديو</span>`);
    if(c.country) stats.push(`<span class="chip chip--line">${Icons.pin}${esc(c.country)}</span>`);
    const tags = (c.tags||[]).map(t=>`<span class="chip">${esc(t)}</span>`).join('');
    const siblingsHtml = siblings.length ? `
      <div class="section-head"><h3>كمان في «${esc(primaryRoom.name)}»</h3></div>
      <div class="sibling-row stagger">
        ${siblings.map(s=>`<button class="sibling" data-go="/channel/${s.id}">${avatar(s,'md')}<span class="sibling__name">${esc(s.name)}</span></button>`).join('')}
      </div>` : '';
    return `
      <div class="chan-hero">
        <div class="banner">${c.banner?`<img src="${esc(c.banner)}" alt="" loading="eager">`:''}</div>
        <div class="chan-head">
          ${avatar(c,'lg')}
          <div class="chan-head__id">
            <div class="chan-head__name" dir="auto">${esc(c.name)}</div>
            <div class="chan-head__handle" dir="ltr">${esc(c.handle||'')}</div>
          </div>
        </div>
      </div>
      <div class="chan-stats">${stats.join('')}</div>
      ${primaryRoom?`<div style="margin-bottom:14px"><span class="room-pill" style="--hue:${primaryRoom.hue||'#B8452F'}">${Icons[primaryRoom.icon]||Icons.rooms}${esc(primaryRoom.name)}</span></div>`:''}
      <p class="chan-desc">${esc(c.summary||c.description||'القناة دي ملهاش وصف مكتوب على يوتيوب.')}</p>
      ${(c.summary&&c.description)?`<details style="margin:-10px 0 20px"><summary class="linkish" style="cursor:pointer;list-style:none;display:inline-flex;align-items:center;gap:4px">وصف القناة الأصلي <span style="font-size:10px">▾</span></summary><p class="chan-desc" style="margin:10px 0 0;font-size:13px;color:var(--muted)">${esc(c.description)}</p></details>`:''}
      ${tags?`<div class="chan-stats" style="margin-top:-6px">${tags}</div>`:''}
      ${gaActions(c)}
      <div class="chan-actions">
        <button class="btn btn--primary" data-open="${esc(c.url||('https://www.youtube.com/'+(c.handle||'')))}">${Icons.youtube}<span>افتح القناة في يوتيوب</span></button>
        ${primaryRoom?`<button class="btn btn--ghost" data-go="/rooms/${primaryRoom.id}">${Icons.rooms}<span>كل غرفة «${esc(primaryRoom.name)}»</span></button>`:''}
      </div>
      ${(c.titles && c.titles.length) ? `
      <div class="section-head"><h3>آخر فيديوهاتها</h3></div>
      <ul class="title-list stagger">${c.titles.slice(0,5).map(t=>`<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      ${siblingsHtml}
    `;
  }

  function renderSearch(){
    return `
      <h1 class="title">بحث</h1>
      <h2 class="subtitle">ابحث باسم القناة أو بكلمة من وصفها</h2>
      <div style="position:relative;margin-bottom:16px">
        <input id="q" type="search" inputmode="search" placeholder="اسم القناة…" autocomplete="off"
          style="width:100%;height:50px;padding:0 16px 0 44px;border-radius:14px;border:1px solid var(--line-strong);background:var(--surface);font:inherit;color:inherit;outline:none">
        <span style="position:absolute;inset-inline-start:14px;top:50%;transform:translateY(-50%);color:var(--muted)">${Icons.search}</span>
      </div>
      <div id="results"></div>
    `;
  }

  function mountSearch(root){
    const input = root.querySelector('#q');
    const box = root.querySelector('#results');
    const all = Store.channels();
    function paint(q){
      const term = (q||'').trim().toLowerCase();
      const list = !term ? all : all.filter(c=>((c.name||'')+' '+(c.tagline||'')+' '+(c.description||'')+' '+(c.tags||[]).join(' ')).toLowerCase().includes(term));
      box.innerHTML = list.length ? `<div class="chan-grid stagger">${list.map(c=>`
        <button class="chan-card" data-go="/channel/${c.id}">
          ${avatar(c,'md')}
          <span class="chan-card__meta"><span class="chan-card__name">${esc(c.name)}</span><span class="chan-card__sub">${esc(c.tagline||(c.subs? c.subs+' مشترك':''))}</span></span>
          <span class="chan-card__chev">${Icons.chev}</span>
        </button>`).join('')}</div>` : `<div class="empty">${Icons.empty}<p>مفيش نتائج</p></div>`;
    }
    paint('');
    input.addEventListener('input', ()=>paint(input.value));
    setTimeout(()=>input.focus(), 250);
  }

  document.addEventListener('click', function(e){
    const un = e.target.closest('[data-unsub]');
    const sub = e.target.closest('[data-sub]');
    if(un){
      e.preventDefault();
      const id = un.getAttribute('data-unsub');
      const c = Store.channel(id) || {};
      if(!confirm('تلغي الاشتراك في «' + (c.name||'') + '»؟')){
        return;
      }
      un.disabled = true;
      GA.unsubscribe(id).then(function(r){
        if(r && r.ok){ App.toast('اتلغى الاشتراك'); App.render(); }
        else { un.disabled = false; App.toast((r && r.error) || 'مقدرناش نلغي الاشتراك'); }
      });
    }
    if(sub){
      e.preventDefault();
      const id = sub.getAttribute('data-sub');
      sub.disabled = true;
      GA.subscribe(id).then(function(r){
        if(r && r.ok){ App.toast('تم الاشتراك'); App.render(); }
        else { sub.disabled = false; App.toast((r && r.error) || 'مقدرناش نشترك'); }
      });
    }
  });

  App.registerSection({
    id:'channels', title:'الغرف', tabTitle:'الغرف', icon:'rooms', hue:'#0C5C73', order:10, tab:true, tabPath:'/rooms', tabAlias:['org'],
    routes:[
      {path:'/rooms', render: renderRooms},
      {path:'/rooms/:id', render: renderRoom, mount: mountRoom},
      {path:'/channel/:id', render: renderChannel},
      {path:'/search', render: renderSearch, mount: mountSearch}
    ]
  });
})();
