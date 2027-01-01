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

  function mountRooms(root){
    const nb = root.querySelector('#new-room');
    if(nb) nb.addEventListener('click', function(){ roomSheet(null); });
  }

  function renderRooms(){
    const rooms = Store.rooms();
    const total = Store.channels().length;
    const cards = rooms.map(r=>{
      const n = Store.byRoom(r.id).length;
      return `
        <button class="room-card" data-go="${App.roomPath(r)}" style="--hue:${r.hue||'#B8452F'}">
          <span class="room-card__wash"></span>
          <span class="room-card__icon">${Icons[r.icon]||Icons.rooms}</span>
          <span class="room-card__arrow">${Icons.chev}</span>
          <span class="room-card__name">${esc(r.name)}</span>
          <span class="room-card__meta">${App.roomMeta(r)}</span>
        </button>`;
    }).join('');
    return `
      <h1 class="title">الغرف</h1>
      <h2 class="subtitle">${esc((Store.get().app||{}).roomsIntro||'')}</h2>
      <button class="btn btn--ghost btn--block" data-go="/search" style="justify-content:flex-start;margin-bottom:10px">
        ${Icons.search}<span>ابحث في <span class="num">${total}</span> قناة</span>
      </button>
      <button class="btn btn--ghost btn--block" data-go="/triage" style="justify-content:flex-start;margin-bottom:18px">
        ${Icons.check}<span>افرز القنوات — مهمة / تفضل / إلغاء</span>
      </button>
      <div class="room-grid stagger">${cards}
        <button class="room-card room-card--new" id="new-room">
          <span class="room-card__icon" style="background:transparent;border:1.5px dashed var(--line-strong);color:var(--muted)">${Icons.plus}</span>
          <span class="room-card__name">غرفة جديدة</span>
          <span class="room-card__meta">اعملها بنفسك وسمّيها واختار أيقونتها</span>
        </button>
      </div>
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

  const ICON_CHOICES = ['rooms','play','atom','chart','palette','clapper','mosque','book','pulse','lang','sprout','gamepad','heart','globe','leaf','sparkle','coins','tag','layers','users','book2','ytRoom'];
  const HUES = ['#0C5C73','#B8452F','#2F6B4F','#6B4A8C','#A8761F','#8C3A5E','#2C5F8A','#5A5A66'];

  /* ---------- bottom sheet ---------- */
  function sheet(opts){
    const wrap = document.createElement('div');
    wrap.className = 'sheet-wrap';
    wrap.innerHTML = `
      <div class="sheet-bd" data-sheet-x></div>
      <div class="sheet" role="dialog" aria-modal="true">
        <span class="sheet__grip"></span>
        <div class="sheet__head">
          <h3>${esc(opts.title||'')}</h3>
          <button class="icon-btn" data-sheet-x aria-label="قفل">${Icons.close}</button>
        </div>
        <div class="sheet__body"></div>
      </div>`;
    document.body.appendChild(wrap);
    requestAnimationFrame(function(){ wrap.classList.add('on'); });
    function close(){ wrap.classList.remove('on'); setTimeout(function(){ wrap.remove(); }, 230); }
    wrap.querySelectorAll('[data-sheet-x]').forEach(function(b){ b.addEventListener('click', close); });
    if(opts.body) opts.body(wrap.querySelector('.sheet__body'), close);
    return {el:wrap, close:close};
  }

  /* ---------- room create / edit ---------- */
  function roomSheet(roomId){
    const isNew = !roomId;
    const r = isNew ? {name:'', icon:'rooms', hue:'#0C5C73'} : (Store.room(roomId) || {});
    sheet({
      title: isNew ? 'غرفة جديدة' : 'تعديل الغرفة',
      body: function(box, close){
        box.innerHTML = `
          <label class="field"><span>اسم الغرفة</span>
            <input id="rs-name" type="text" maxlength="40" placeholder="مثال: الرياضة" value="${esc(r.name||'')}">
          </label>
          <p class="sheet__label">الأيقونة</p>
          <div class="icon-pick" id="rs-icons">
            ${ICON_CHOICES.map(k=>`<button class="icon-pick__b${k===(r.icon||'rooms')?' is-on':''}" data-icon="${k}" style="--hue:${esc(r.hue||'#0C5C73')}">${Icons[k]||Icons.rooms}</button>`).join('')}
          </div>
          <p class="sheet__label">اللون</p>
          <div class="hue-pick" id="rs-hues">
            ${HUES.map(h=>`<button class="hue-pick__b${h===(r.hue||'#0C5C73')?' is-on':''}" data-hue="${h}" style="background:${h}"></button>`).join('')}
          </div>
          <div class="sheet__foot">
            <button class="btn btn--primary btn--block" id="rs-save">${isNew?'اعمل الغرفة':'احفظ'}</button>
          </div>`;
        let icon = r.icon || 'rooms', hue = r.hue || '#0C5C73';
        box.querySelector('#rs-icons').addEventListener('click', function(e){
          const b = e.target.closest('[data-icon]'); if(!b) return;
          icon = b.getAttribute('data-icon');
          box.querySelectorAll('#rs-icons .icon-pick__b').forEach(function(x){ x.classList.toggle('is-on', x===b); });
        });
        box.querySelector('#rs-hues').addEventListener('click', function(e){
          const b = e.target.closest('[data-hue]'); if(!b) return;
          hue = b.getAttribute('data-hue');
          box.querySelectorAll('#rs-hues .hue-pick__b').forEach(function(x){ x.classList.toggle('is-on', x===b); });
          box.querySelectorAll('#rs-icons .icon-pick__b').forEach(function(x){ x.style.setProperty('--hue', hue); });
        });
        box.querySelector('#rs-save').addEventListener('click', function(){
          const name = (box.querySelector('#rs-name').value || '').trim();
          if(!name){ App.toast('اكتب اسم للغرفة'); return; }
          if(isNew){ const id = Store.createRoom({name:name, icon:icon, hue:hue}); close(); App.navigate('/rooms/'+id); }
          else { Store.updateRoom(roomId, {name:name, icon:icon, hue:hue}); close(); }
        });
        setTimeout(function(){ const i = box.querySelector('#rs-name'); if(i && isNew) i.focus(); }, 250);
      }
    });
  }

  /* ---------- add channels sheet ---------- */
  function addSheet(roomId, onDone){
    sheet({
      title:'أضف قنوات للغرفة',
      body: function(box, close){
        box.innerHTML = `
          <div class="sheet__search">
            ${Icons.search}
            <input id="as-q" type="search" inputmode="search" placeholder="ابحث باسم القناة…" autocomplete="off">
          </div>
          <div class="sheet__list" id="as-list"></div>
          <div class="sheet__foot"><button class="btn btn--primary btn--block" id="as-done">تم</button></div>`;
        const q = box.querySelector('#as-q'), listEl = box.querySelector('#as-list');
        const all = Store.channels();
        function paint(){
          const term = (q.value||'').trim().toLowerCase();
          const inRoom = {};
          Store.byRoom(roomId).forEach(function(c){ inRoom[c.id] = 1; });
          const list = (term ? all.filter(function(c){
            return ((c.name||'')+' '+(c.tagline||'')+' '+(c.description||'')).toLowerCase().indexOf(term) >= 0;
          }) : all).slice(0, 80);
          listEl.innerHTML = list.length ? list.map(function(c){
            const on = !!inRoom[c.id];
            return `<button class="pick${on?' is-on':''}" data-pick="${esc(c.id)}">
              ${avatar(c,'sm')}
              <span class="pick__meta"><span class="pick__name">${esc(c.name)}</span><span class="pick__sub">${esc(c.tagline||'')}</span></span>
              <span class="pick__box">${on?Icons.check:Icons.plus}</span>
            </button>`;
          }).join('') : `<div class="empty">${Icons.empty}<p>مفيش نتائج</p></div>`;
        }
        paint();
        q.addEventListener('input', paint);
        listEl.addEventListener('click', function(e){
          const b = e.target.closest('[data-pick]'); if(!b) return;
          const id = b.getAttribute('data-pick');
          const inRoom = Store.byRoom(roomId).some(function(c){ return c.id === id; });
          if(inRoom) Store.removeFromRoom(roomId, id); else Store.addToRoom(roomId, id);
          const nowOn = !inRoom;
          b.classList.toggle('is-on', nowOn);
          b.querySelector('.pick__box').innerHTML = nowOn ? Icons.check : Icons.plus;
        });
        box.querySelector('#as-done').addEventListener('click', function(){ close(); if(onDone) onDone(); });
      }
    });
  }

  /* ---------- room page ---------- */
  function rowCard(c, roomId){
    const fav = Store.isFav(roomId, c.id);
    return `
      <div class="chan-row" data-chan="${esc(c.id)}">
        <button class="chan-row__main" data-go="/channel/${esc(c.id)}">
          ${avatar(c,'md')}
          <span class="chan-card__meta">
            <span class="chan-card__name">${esc(c.name)}</span>
            <span class="chan-card__sub">${esc(c.tagline||(c.subs? c.subs+' مشترك':''))}</span>
          </span>
        </button>
        <span class="chan-row__tools">
          <button class="icon-btn${fav?' is-fav':''}" data-fav="${esc(c.id)}" data-room="${esc(roomId)}" aria-label="مفضلة">${Icons.star}</button>
          <button class="icon-btn" data-del="${esc(c.id)}" data-room="${esc(roomId)}" aria-label="شيل من الغرفة">${Icons.close}</button>
        </span>
      </div>`;
  }

  function renderRoom(ctx){
    const r = Store.room(ctx.params.id);
    if(!r) return `<div class="empty">${Icons.empty}<p>الغرفة غير موجودة</p></div>`;
    if(r.kind === 'exams') return `<div class="empty">${Icons.book}<p>الامتحانات لها صفحة لوحدها</p><button class="btn btn--primary" data-go="/exams" style="margin-top:14px">افتح الامتحانات</button></div>`;
    const list = Store.byRoom(r.id);
    const favSet = Store.favs(r.id);
    const favN = list.filter(function(c){ return favSet.indexOf(c.id) >= 0; }).length;
    const hiddenN = Store.hiddenInRoom(r.id).length;
    return `
      <div class="room-hero" style="--hue:${r.hue||'#B8452F'}">
        <span class="room-hero__wash"></span>
        <span class="room-hero__icon">${Icons[r.icon]||Icons.rooms}</span>
        ${Store.isCustom(r.id) ? `<button class="room-hero__edit icon-btn" id="room-edit" aria-label="تعديل الغرفة">${Icons.pencil}</button>` : ''}
        <h1>${esc(r.name)}</h1>
        <p>${esc(r.description||'')}</p>
        <span class="room-hero__count">${Icons.users}<span><span class="num" id="room-count">${list.length}</span> قناة</span></span>
      </div>
      <div class="seg" id="room-seg">
        <button class="seg__b is-on" data-mode="all">الكل <b class="num">${list.length}</b></button>
        <button class="seg__b" data-mode="fav">${Icons.star}المفضلة <b class="num">${favN}</b></button>
      </div>
      <div class="chan-grid" id="room-grid"></div>
      <div id="room-more-wrap"></div>
      <div class="room-tools">
        <button class="btn btn--primary btn--block" id="room-add">${Icons.plus}<span>أضف قنوات للغرفة</span></button>
        ${Store.isCustom(r.id) ? `<button class="btn btn--ghost btn--block" id="room-del">${Icons.trash}<span>امسح الغرفة</span></button>` : ''}
        <div id="room-restore-wrap">${hiddenN ? `<button class="btn btn--ghost btn--block" id="room-restore">استرجع اللي شلته (<span class="num">${hiddenN}</span>)</button>` : ''}</div>
      </div>
    `;
  }

  function mountRoom(root, ctx){
    const roomId = ctx.params.id;
    const grid = root.querySelector('#room-grid');
    const seg = root.querySelector('#room-seg');
    const moreWrap = root.querySelector('#room-more-wrap');
    if(!grid || !seg) return;
    let mode = 'all', shown = 0;

    function listFor(m){
      const all = Store.byRoom(roomId);
      if(m === 'fav'){ const f = Store.favs(roomId); return all.filter(function(c){ return f.indexOf(c.id) >= 0; }); }
      return all;
    }
    function paintCounts(){
      const all = Store.byRoom(roomId);
      const f = Store.favs(roomId);
      const favN = all.filter(function(c){ return f.indexOf(c.id) >= 0; }).length;
      const bAll = seg.querySelector('[data-mode="all"] b');
      const bFav = seg.querySelector('[data-mode="fav"] b');
      if(bAll) bAll.textContent = String(all.length);
      if(bFav) bFav.textContent = String(favN);
      const rc = root.querySelector('#room-count');
      if(rc) rc.textContent = String(all.length);
    }
    function paintMore(total){
      const left = total - shown;
      moreWrap.innerHTML = left > 0 ? `<button class="btn btn--ghost btn--block" id="more">شوف باقي القنوات (<span class="num">${left}</span>)</button>` : '';
      const b = moreWrap.querySelector('#more');
      if(b) b.addEventListener('click', function(){
        const list = listFor(mode);
        const chunk = list.slice(shown, shown + 60);
        grid.insertAdjacentHTML('beforeend', chunk.map(function(c){ return rowCard(c, roomId); }).join(''));
        shown += chunk.length;
        paintMore(list.length);
      });
    }
    function paint(){
      const list = listFor(mode);
      shown = Math.min(60, list.length);
      grid.innerHTML = list.length ? list.slice(0, shown).map(function(c){ return rowCard(c, roomId); }).join('')
        : `<div class="empty">${Icons.empty}<p>${mode === 'fav' ? 'مفيش قنوات في المفضلة لسه — دوس النجمة جنب أي قناة' : 'لسه مفيش قنوات في الغرفة دي — دوس «أضف قنوات»'}</p></div>`;
      paintMore(list.length);
      paintCounts();
    }
    paint();

    seg.addEventListener('click', function(e){
      const b = e.target.closest('[data-mode]'); if(!b) return;
      mode = b.getAttribute('data-mode');
      seg.querySelectorAll('.seg__b').forEach(function(x){ x.classList.toggle('is-on', x === b); });
      paint();
      window.scrollTo({top: Math.max(0, (root.querySelector('#room-seg').getBoundingClientRect().top + window.scrollY) - 70)});
    });

    const addBtn = root.querySelector('#room-add');
    if(addBtn) addBtn.addEventListener('click', function(){ addSheet(roomId, function(){ paint(); }); });

    const editBtn = root.querySelector('#room-edit');
    if(editBtn) editBtn.addEventListener('click', function(){ roomSheet(roomId); });

    const delBtn = root.querySelector('#room-del');
    if(delBtn) delBtn.addEventListener('click', function(){
      const r = Store.room(roomId) || {};
      if(!confirm('تمسح غرفة «' + (r.name||'') + '»؟ القنوات نفسها مش هتتأثر.')) return;
      Store.deleteRoom(roomId);
      App.navigate('/rooms', {replace:true});
    });

    const restoreWrap = root.querySelector('#room-restore-wrap');
    function bindRestore(){
      const b = restoreWrap.querySelector('#room-restore');
      if(!b) return;
      b.addEventListener('click', function(){
        Store.restoreRoom(roomId);
        restoreWrap.innerHTML = '';
        paint();
        App.toast('رجّعت القنوات اللي شلتها');
      });
    }
    bindRestore();
    grid.__afterChange = function(){
      const n = Store.hiddenInRoom(roomId).length;
      if(n && !restoreWrap.querySelector('#room-restore')){
        restoreWrap.innerHTML = `<button class="btn btn--ghost btn--block" id="room-restore">استرجع اللي شلته (<span class="num">${n}</span>)</button>`;
        bindRestore();
      }
      paintCounts();
    };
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
      ${primaryRoom ? `<div class="chan-actions" style="margin-bottom:8px">
        <button class="btn btn--ghost" data-fav="${esc(c.id)}" data-room="${esc(primaryRoom.id)}">${Icons.star}<span>${Store.isFav(primaryRoom.id, c.id) ? 'شيل من المفضلة' : 'أضف للمفضلة'}</span></button>
        <button class="btn btn--ghost" data-del="${esc(c.id)}" data-room="${esc(primaryRoom.id)}">${Icons.close}<span>شيل من غرفة «${esc(primaryRoom.name)}»</span></button>
      </div>` : ''}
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
    const favB = e.target.closest('[data-fav]');
    if(favB){
      e.preventDefault();
      const id = favB.getAttribute('data-fav');
      const rid = favB.getAttribute('data-room');
      const now = Store.toggleFav(rid, id);
      favB.classList.toggle('is-fav', now);
      const row = favB.closest('.chan-row');
      if(row){ const host = document.getElementById('room-grid'); if(host && host.__afterChange) host.__afterChange(); }
      const segEl = document.getElementById('room-seg');
      if(segEl){
        const all = Store.byRoom(rid), f = Store.favs(rid);
        const n = all.filter(function(c){ return f.indexOf(c.id) >= 0; }).length;
        const b = segEl.querySelector('[data-mode="fav"] b'); if(b) b.textContent = String(n);
        const rc = document.getElementById('room-count'); if(rc) rc.textContent = String(all.length);
      }
      if(!row){ App.render(); }
      App.toast(now ? 'اتضافت للمفضلة' : 'اتشالت من المفضلة');
      return;
    }
    const delB = e.target.closest('[data-del]');
    if(delB){
      e.preventDefault();
      const id = delB.getAttribute('data-del');
      const rid = delB.getAttribute('data-room');
      const ch = Store.channel(id) || {};
      if(!confirm('تشيل «' + (ch.name||'') + '» من الغرفة دي؟')) return;
      Store.removeFromRoom(rid, id);
      const row = delB.closest('.chan-row');
      if(row){
        row.remove();
        const segEl = document.getElementById('room-seg');
        if(segEl){
          const all = Store.byRoom(rid), f = Store.favs(rid);
          const bAll = segEl.querySelector('[data-mode="all"] b'); if(bAll) bAll.textContent = String(all.length);
          const bFav = segEl.querySelector('[data-mode="fav"] b'); if(bFav) bFav.textContent = String(all.filter(function(c){ return f.indexOf(c.id) >= 0; }).length);
        }
        const rc = document.getElementById('room-count'); if(rc) rc.textContent = String(Store.byRoom(rid).length);
        const host = document.getElementById('room-grid');
        if(host && host.__afterChange) host.__afterChange();
        if(!Store.byRoom(rid).length) App.render();
      } else { App.render(); }
      App.toast('اتشالت من الغرفة');
      return;
    }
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
      {path:'/rooms', render: renderRooms, mount: mountRooms},
      {path:'/rooms/:id', render: renderRoom, mount: mountRoom},
      {path:'/channel/:id', render: renderChannel},
      {path:'/search', render: renderSearch, mount: mountSearch}
    ]
  });
})();
