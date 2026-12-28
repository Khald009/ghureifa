/* org room - the front door. Home -> org -> rooms -> channels -> channel page. */
(function(){
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function renderOrg(){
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
      <div class="org-hero">
        <span class="org-hero__icon">${Icons.ytLogo}</span>
        <h1>غرفة التنظيم</h1>
        <p>من هنا بتختار الغرفة اللي عايزها. كل غرفة فيها مجموعة قنوات مرتبة، ومنها بتوصل لصفحة القناة على يوتيوب.</p>
        <div class="org-hero__stats">
          <div><b class="num">${rooms.length}</b><span>غرفة</span></div>
          <div><b class="num">${total}</b><span>قناة</span></div>
        </div>
      </div>
      <button class="btn btn--ghost btn--block" data-go="/search" style="justify-content:flex-start;margin-bottom:18px">
        ${Icons.search}<span>ابحث في <span class="num">${total}</span> قناة</span>
      </button>
      <div class="section-head"><h3>الغرف</h3><span class="count">${rooms.length}</span></div>
      <div class="room-grid stagger">${cards}</div>
    `;
  }

  App.registerSection({
    id:'org', title:'غرفة التنظيم', order:5,
    routes:[{path:'/org', render: renderOrg}]
  });
})();
