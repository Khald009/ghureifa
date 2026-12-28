/* الامتحانات — decks of slide photos.
   Two ways to read the same deck:
     /exams/:id       مراجعة — الصورة وتحتها الشرح
     /exams/:id/memo  حفظ   — الصورة لوحدها، والنص مخفي */
(function(){
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const state = { i:0 };

  function deckStats(d){
    const slides = d.slides || [];
    const withText = slides.filter(s=>s.kind !== 'memo' && (s.text||'').trim()).length;
    return {n:slides.length, withText:withText};
  }

  /* ---------------- list ---------------- */
  function renderList(){
    const decks = Store.exams();
    const total = decks.reduce(function(a,d){ return a + ((d.slides||[]).length); }, 0);
    if(!decks.length){
      return `
        <h1 class="title">الامتحانات</h1>
        <h2 class="subtitle">صور المحاضرات والتلخيص — صفحة للمراجعة وصفحة للحفظ</h2>
        <div class="empty">${Icons.book}<p>لسه مفيش صور. ابعت صور المحاضرات وهتظهر هنا.</p></div>`;
    }
    const cards = decks.map(function(d){
      const st = deckStats(d);
      const cover = (d.slides||[]).find(function(x){ return !!(x.img||'').trim(); }) || null;
      return `
        <div class="deck">
          <button class="deck__cover" data-go="/exams/${esc(d.id)}" aria-label="${esc(d.title||'')}"${cover ? ` style="background-image:url('${esc(Store.examImg(cover, true))}')"` : ''}>
            ${cover ? '' : Icons.book}
          </button>
          <div class="deck__body">
            <button class="deck__main" data-go="/exams/${esc(d.id)}">
              <span class="deck__title">${esc(d.title||'')}</span>
              <span class="deck__sub">${esc(d.subject||'')}${d.subject?' · ':''}<span class="num">${st.n}</span> صورة${st.withText?` · <span class="num">${st.withText}</span> بشرح`:''}</span>
            </button>
            <div class="deck__acts">
              <button class="deck__act deck__act--rev" data-go="/exams/${esc(d.id)}">${Icons.book2}<span>مراجعة</span></button>
              <button class="deck__act deck__act--memo" data-go="/exams/${esc(d.id)}/memo">${Icons.check}<span>حفظ</span></button>
            </div>
          </div>
        </div>`;
    }).join('');
    return `
      <h1 class="title">الامتحانات</h1>
      <h2 class="subtitle">صور المحاضرات والتلخيص — صفحة للمراجعة بصورة وشرح، وصفحة للحفظ بالصورة لوحدها</h2>
      <div class="exam-total"><span class="chip chip--line">${Icons.layers}<span class="num">${decks.length}</span> ملزمة</span><span class="chip chip--line">${Icons.book2}<span class="num">${total}</span> صورة</span></div>
      <div class="deck-list stagger">${cards}</div>
      <p class="sync-box__note" style="margin-top:16px">دوس على أي ملزمة تفتحها في وضع المراجعة. جوه الصفحة تقدر تبدّل بين «مراجعة» و«حفظ» في أي وقت.</p>
    `;
  }

  /* ---------------- one deck ---------------- */
  /* one line per paragraph, each with its own direction so English lines stay LTR */
  function lines(text){
    return String(text).split('\n').map(function(line){
      const t = line.trim();
      if(!t) return '<span class="tx-gap"></span>';
      return '<span class="tx-line" dir="auto">' + esc(line) + '</span>';
    }).join('');
  }

  function slideAt(d, i){
    const slides = d.slides || [];
    if(!slides.length) return null;
    const n = ((i % slides.length) + slides.length) % slides.length;
    return slides[n];
  }

  function renderDeck(ctx, mode){
    const d = Store.exam(ctx.params.id);
    if(!d) return `<div class="empty">${Icons.empty}<p>الملزمة غير موجودة</p></div>`;
    const slides = d.slides || [];
    if(!slides.length) return `<div class="empty">${Icons.book}<p>الملزمة دي لسه فاضية</p></div>`;
    const st = deckStats(d);
    const back = mode === 'memo' ? '/exams/' + d.id : '/exams';
    return `
      <div class="exam-head">
        <button class="icon-btn" data-go="${back}" aria-label="رجوع">${Icons.back}</button>
        <div class="exam-head__id">
          <div class="exam-head__title">${esc(d.title||'')}</div>
          <div class="exam-head__sub">${esc(d.subject||'')}${d.subject?' · ':''}<span class="num">${st.n}</span> صورة</div>
        </div>
        <button class="exam-mode" data-go="/exams/${esc(d.id)}${mode==='memo'?'':'/memo'}">${mode==='memo'?Icons.book2:Icons.check}<span>${mode==='memo'?'مراجعة':'حفظ'}</span></button>
      </div>
      <div class="exam-prog"><i id="exam-bar" style="width:0%"></i></div>
      <div class="exam-group" id="exam-group" hidden></div>
      <div class="exam-stage" id="exam-stage">
        <img id="exam-img" class="exam-img" src="" alt="">
        <span class="exam-counter">صورة <b id="exam-i" class="num">1</b> من <span id="exam-n" class="num">${st.n}</span></span>
      </div>
      ${mode==='memo' ? `<div class="exam-reveal" id="exam-reveal-wrap"><button class="btn btn--ghost btn--block" id="exam-reveal">${Icons.info}<span>إظهار الشرح</span></button></div>` : ''}
      <div class="exam-text" id="exam-text"><span class="exam-text__label" id="exam-text-label">الشرح</span><p id="exam-text-p"></p></div>
      <div class="exam-nav">
        <button class="btn btn--ghost" id="exam-prev">${Icons.back}<span>السابق</span></button>
        <button class="btn btn--primary" id="exam-next"><span>التالي</span>${Icons.chev}</button>
      </div>
      <p class="sync-box__note" id="exam-note" style="text-align:center;margin-top:10px">${mode==='memo'?'دوس على الصورة تكبّرها.':'اسحب يمين أو شمال للتنقل.'}</p>
    `;
  }

  function mountDeck(root, ctx, mode){
    const d = Store.exam(ctx.params.id);
    if(!d || !(d.slides||[]).length) return;
    const slides = d.slides;
    const img = root.querySelector('#exam-img');
    const bar = root.querySelector('#exam-bar');
    const ci = root.querySelector('#exam-i');
    const tx = root.querySelector('#exam-text');
    const txp = root.querySelector('#exam-text-p');
    if(!img) return;

    // start from ?i= in the hash if it is there, else keep the position
    const q = (location.hash.split('?')[1] || '');
    const m = q.match(/(?:^|&)i=(\d+)/);
    if(m) state.i = parseInt(m[1], 10) || 0;

    const stage = root.querySelector('#exam-stage');
    const grp = root.querySelector('#exam-group');
    const note = root.querySelector('#exam-note');
    const label = root.querySelector('#exam-text-label');
    const revWrap = root.querySelector('#exam-reveal-wrap');
    const revBtn = root.querySelector('#exam-reveal');

    function paint(){
      const s = slideAt(d, state.i);
      state.i = slides.indexOf(s);
      const hasImg = !!(s.img || '').trim();

      if(stage) stage.style.display = hasImg ? '' : 'none';
      if(hasImg){
        img.onerror = function(){ img.onerror = null; img.src = Store.examImg(s); };
        img.src = Store.examImg(s, true);
        img.alt = d.title || '';
      } else {
        img.removeAttribute('src');
      }
      if(note) note.textContent = hasImg ? (mode==='memo' ? 'دوس على الصورة تكبّرها.' : 'اسحب يمين أو شمال للتنقل.') : 'اقلب الكروت من الأزرار تحت.';
      if(grp){
        const g = (s.group || '').trim();
        if(g){ grp.textContent = g; grp.hidden = false; } else { grp.hidden = true; grp.textContent = ''; }
      }
      if(ci) ci.textContent = String(state.i + 1);
      if(bar) bar.style.width = Math.round(((state.i + 1) / slides.length) * 100) + '%';

      if(txp){
        const text = (s.text || '').trim();
        if(text){ txp.innerHTML = lines(text); tx.classList.remove('is-empty'); }
        else { txp.textContent = mode === 'memo' ? 'مفيش شرح للصورة دي — للحفظ.' : 'الصورة دي ملهاش شرح مكتوب.'; tx.classList.add('is-empty'); }
        // بطاقة نص من غير صورة: النص هو المحتوى، فيظهر في الحفظ والمراجعة
        tx.classList.toggle('exam-text--only', !hasImg);
        if(label) label.textContent = hasImg ? 'الشرح' : 'النص';
        // في الحفظ: الصور تخفي النص لحد ما يدوس إظهار الشرح
        tx.classList.toggle('is-hidden', mode === 'memo' && hasImg);
        if(revWrap) revWrap.style.display = hasImg ? '' : 'none';
        if(revBtn) revBtn.querySelector('span').textContent = 'إظهار الشرح';
      }
    }
    paint();

    function go(step){ state.i = state.i + step; paint(); }
    const next = root.querySelector('#exam-next');
    const prev = root.querySelector('#exam-prev');
    if(next) next.addEventListener('click', function(){ go(1); });
    if(prev) prev.addEventListener('click', function(){ go(-1); });

    const rev = root.querySelector('#exam-reveal');
    if(rev) rev.addEventListener('click', function(){
      const hidden = tx.classList.toggle('is-hidden');
      rev.querySelector('span').textContent = hidden ? 'إظهار الشرح' : 'إخفاء الشرح';
    });

    // swipe
    let x0 = null, y0 = null;
    const swipeStage = root.querySelector('#exam-stage');
    if(swipeStage){
      swipeStage.addEventListener('touchstart', function(e){
        if(e.touches.length !== 1) return;
        x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
      }, {passive:true});
      swipeStage.addEventListener('touchend', function(e){
        if(x0 === null) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - x0, dy = t.clientY - y0;
        x0 = null;
        if(Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1);
      }, {passive:true});
      // tap to enlarge
      img.addEventListener('click', function(){
        const cur = slideAt(d, state.i);
        openViewer(img.currentSrc || Store.examImg(cur), d.title || '');
      });
    }
  }

  /* ---------------- full-screen viewer ---------------- */
  function openViewer(src, title){
    const v = document.createElement('div');
    v.className = 'viewer';
    v.innerHTML = `<img src="${esc(src)}" alt=""><span class="viewer__cap">${esc(title)}</span>`;
    document.body.appendChild(v);
    requestAnimationFrame(function(){ v.classList.add('on'); });
    v.addEventListener('click', function(){
      v.classList.remove('on');
      setTimeout(function(){ v.remove(); }, 200);
    });
  }

  App.registerSection({
    id:'exams', title:'الامتحانات', tabTitle:'الامتحانات', icon:'book', hue:'#6B4A8C', order:20, tab:false,
    homeCard:{ title:'الامتحانات', path:'/exams', meta:'مراجعة وحفظ' },
    routes:[
      {path:'/exams', render: renderList},
      {path:'/exams/:id', render: function(ctx){ return renderDeck(ctx, 'review'); }, mount: function(root, ctx){ mountDeck(root, ctx, 'review'); }},
      {path:'/exams/:id/memo', render: function(ctx){ return renderDeck(ctx, 'memo'); }, mount: function(root, ctx){ mountDeck(root, ctx, 'memo'); }}
    ]
  });
})();
