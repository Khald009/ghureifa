/* Home section — the entry point that lists every registered module. */
(function(){
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function renderHome(){
    const app = Store.get().app || {};
    const rooms = Store.rooms();
    const chans = Store.channels();
    const rec = Store.recents().map(id=>Store.channel(id)).filter(Boolean);
    const modules = App.sections.filter(s=>s.homeCard);

    const roomCards = rooms.map(r=>{
      const n = Store.byRoom(r.id).length;
      return `
        <button class="room-card" data-go="/rooms/${r.id}" style="--hue:${r.hue||'#B8452F'}">
          <span class="room-card__wash"></span>
          <span class="room-card__icon">${Icons[r.icon]||Icons.rooms}</span>
          <span class="room-card__arrow">${Icons.chev}</span>
          <span class="room-card__name">${esc(r.name)}</span>
          <span class="room-card__meta"><span class="num">${n}</span> قناة</span>
        </button>`;
    }).join('');

    const cards = modules.map(m=>`
      <button class="room-card" data-go="${m.homeCard.path}" style="--hue:${m.hue||'#B8452F'}">
        <span class="room-card__wash"></span>
        <span class="room-card__icon">${Icons[m.icon]||Icons.rooms}</span>
        <span class="room-card__arrow">${Icons.chev}</span>
        <span class="room-card__name">${esc(m.homeCard.title)}</span>
        <span class="room-card__meta">${esc(m.homeCard.meta||'')}</span>
      </button>`).join('');

    const recents = rec.length ? `
      <div class="section-head"><h3>آخر ما فتحت</h3></div>
      <div class="recents stagger">
        ${rec.map(c=>`
          <button class="recent" data-go="/channel/${c.id}">
            <span class="avatar avatar--sm">${c.avatar?`<img src="${esc(c.avatar)}" alt="" loading="lazy">`:''}</span>
            <span class="recent__meta">
              <span class="recent__name">${esc(c.name)}</span>
              <span class="recent__sub">${esc(c.tagline||c.subs||'')}</span>
            </span>
          </button>`).join('')}
      </div>` : '';

    return `
      <div id="upd"></div>
      <div class="hero">
        <div class="hero__pattern">${patternSvg()}</div>
        <h2>أهلًا ${esc(app.owner||'')}</h2>
        <p>${esc(app.hero||'')}</p>
        <button class="btn btn--primary" data-go="/org">${Icons.rooms}<span>افتح الغرف</span></button>
        <div class="hero__stats">
          <div class="hero__stat"><b class="num">${chans.length}</b><span>قناة</span></div>
          <div class="hero__stat"><b class="num">${rooms.length}</b><span>غرفة</span></div>
          <div class="hero__stat"><b class="num">${modules.length}</b><span>قسم</span></div>
        </div>
      </div>
      <div class="org-wrap">
        <button class="org-card" data-go="/org">
          <span class="org-card__wash"></span>
          <span class="org-card__icon">${Icons.ytLogo}</span>
          <span class="org-card__body">
            <span class="org-card__kicker">ابدأ من هنا</span>
            <span class="org-card__title">غرفة التنظيم</span>
            <span class="org-card__meta"><span class="num">${rooms.length}</span> غرفة · <span class="num">${chans.length}</span> قناة</span>
          </span>
          <span class="org-card__arrow">${Icons.chev}</span>
        </button>
      </div>
      ${modules.length?`<div class="section-head"><h3>أقسام</h3></div><div class="room-grid stagger">${cards}</div>`:''}
      ${recents}
      <div class="footnote">غريفة · الإصدار ${esc(app.version||'')}</div>
    `;
  }


  function mountHome(root){
    const box = root.querySelector('#upd');
    if(!box) return;
    const app = Store.get().app || {};
    Store.checkUpdate().then(function(r){
      if(!r || !r.version) return;
      if(Store.cmpVer(r.version, app.version) <= 0) return;
      box.innerHTML = '<div class="upd-card"><div class="upd-card__text"><b>فيه نسخة جديدة من التطبيق: ' + esc(r.version) +
        '</b><span>عندك ' + esc(app.version) + '. نزّل النسخة الجديدة عشان تشوف آخر المحتوى والميزات.</span></div>' +
        '<button class="btn btn--primary" ' + (r.url ? 'data-open="' + esc(r.url) + '"' : 'disabled') +
        ' style="height:42px;padding:0 16px;font-size:13px">نزّل التحديث</button></div>';
    }).catch(function(){});
  }

  function patternSvg(){
    return `<svg viewBox="0 0 400 240" preserveAspectRatio="none">
      <defs><pattern id="grid" width="34" height="34" patternUnits="userSpaceOnUse">
        <path d="M34 0H0v34" fill="none" stroke="currentColor" stroke-width=".7" opacity=".55"/>
      </pattern></defs>
      <rect width="400" height="240" fill="url(#grid)"/>
      <circle cx="330" cy="40" r="70" fill="currentColor" opacity=".07"/>
      <circle cx="60" cy="210" r="54" fill="currentColor" opacity=".06"/>
    </svg>`;
  }

  App.registerSection({
    id:'home', title:'الرئيسية', tabTitle:'الرئيسية', icon:'home', order:0, tab:true, tabPath:'/',
    routes:[{path:'/', render: renderHome, mount: mountHome}]
  });
})();
