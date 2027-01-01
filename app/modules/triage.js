/* فرز القنوات — مهمة / غير مهمة بس تفضل / غير مهمة وتتلغي.
   الحالة بتتحفظ محليًا لحظيًا، وفي الآخر ملف JSON يتنزّل أو يترفع على جيتهاب. */
(function(){
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const KEY = 'ghureifa.triage.v1';
  const TKEY = 'ghureifa.ghtoken';
  const DEC = [
    {k:'important', ar:'مهمة',      cls:'t-imp'},
    {k:'keep',      ar:'تفضل',      cls:'t-keep'},
    {k:'off',       ar:'إلغاء',     cls:'t-off'}
  ];
  const AR = {important:'مهمة', keep:'غير مهمة بس تفضل', off:'غير مهمة وتتلغي'};

  function map(){ try{ return JSON.parse(localStorage.getItem(KEY)||'{}')||{}; }catch(e){ return {}; } }
  function save(m){ try{ localStorage.setItem(KEY, JSON.stringify(m)); }catch(e){} }
  function set(id, k){
    const m = map();
    if(m[id] === k) delete m[id]; else m[id] = k;
    save(m);
    return m;
  }
  function counts(){
    const m = map(), c = {important:0, keep:0, off:0};
    Object.keys(m).forEach(function(id){ if(c[m[id]] != null) c[m[id]]++; });
    return c;
  }

  function all(){ return (Store.allChannels() || []).slice(); }
  function roomOf(c){ try{ return Store.room(c.room) || null; }catch(e){ return null; } }

  function buildJson(){
    const m = map(), chans = all();
    const list = chans.map(function(c){
      const d = m[c.id] || 'unclassified';
      return {id:c.id, name:c.name, handle:c.handle||'', url:c.url||'', room:(roomOf(c)||{}).name||'', decision:d};
    });
    const c = counts();
    return {
      app:'رِواق', kind:'channel-triage', version:1,
      generated_at:new Date().toISOString(),
      total:chans.length, classified:c.important+c.keep+c.off,
      counts:{important:c.important, keep:c.keep, unsubscribe:c.off},
      channels:list
    };
  }

  /* ---------- شاشة الفرز ---------- */
  let state = {q:'', f:'unclassified', shown:40};

  function rows(){
    const m = map();
    const q = state.q.trim().toLowerCase();
    return all().filter(function(c){
      const d = m[c.id] || 'unclassified';
      if(state.f !== 'all' && d !== state.f) return false;
      if(!q) return true;
      return (c.name||'').toLowerCase().indexOf(q) >= 0 || (c.handle||'').toLowerCase().indexOf(q) >= 0;
    });
  }

  function rowHtml(c){
    const m = map(), d = m[c.id] || '';
    const btns = DEC.map(function(x){
      const on = d === x.k;
      return `<button class="tri-btn ${x.cls}${on?' is-on':''}" data-dec="${x.k}" data-id="${esc(c.id)}" aria-pressed="${on}">${x.ar}</button>`;
    }).join('');
    return `<div class="tri-row${d?' is-done':''}" data-row="${esc(c.id)}">
      <div class="tri-row__top">
        <span class="tri-row__name">${esc(c.name||'')}</span>
        <span class="tri-row__meta">${esc(c.handle||'')}</span>
      </div>
      <div class="tri-row__acts">${btns}</div>
    </div>`;
  }

  function listHtml(){
    const r = rows();
    if(!r.length) return `<div class="empty">${Icons.check}<p>مفيش قنوات في الفلتر ده.</p></div>`;
    const part = r.slice(0, state.shown).map(rowHtml).join('');
    const more = r.length > state.shown
      ? `<button class="btn btn--ghost btn--block" id="tri-more" style="margin-top:6px">وريني ${Math.min(40, r.length-state.shown)} كمان (${r.length-state.shown} فاضل)</button>`
      : '';
    return `<div class="tri-count">${r.length} قناة في الفلتر</div>${part}${more}`;
  }

  function progressHtml(){
    const c = counts(), t = all().length, done = c.important+c.keep+c.off;
    const pct = t? Math.round(done/t*100) : 0;
    return `<div class="tri-prog">
      <div class="tri-prog__head"><b><span class="num">${done}</span> من <span class="num">${t}</span> قناة اتفرزت</b><span class="num">${pct}%</span></div>
      <div class="tri-prog__bar"><i style="width:${pct}%"></i></div>
      <div class="tri-prog__pills">
        <span class="pill pill--imp">مهمة <b class="num">${c.important}</b></span>
        <span class="pill pill--keep">تفضل <b class="num">${c.keep}</b></span>
        <span class="pill pill--off">إلغاء <b class="num">${c.off}</b></span>
      </div>
    </div>`;
  }

  function render(){
    return `
      <div class="exam-head">
        <button class="icon-btn" data-go="/rooms" aria-label="رجوع">${Icons.back}</button>
        <div class="exam-head__id">
          <div class="exam-head__title">فرز القنوات</div>
          <div class="exam-head__sub">صنّف كل قناة: مهمة، أو تفضل من غير جرس، أو تتلغي</div>
        </div>
      </div>
      <div id="tri-prog">${progressHtml()}</div>
      <div class="tri-tools">
        <input class="tri-search" id="tri-q" type="search" placeholder="ابحث باسم القناة أو الهاندل" value="${esc(state.q)}">
        <div class="tri-filters" id="tri-f">
          ${[['unclassified','لسه'],['important','مهمة'],['keep','تفضل'],['off','إلغاء'],['all','الكل']].map(function(f){
            return `<button class="chip${state.f===f[0]?' chip--on':''}" data-f="${f[0]}">${f[1]}</button>`;
          }).join('')}
        </div>
      </div>
      <div id="tri-list">${listHtml()}</div>
      <div class="tri-export">
        <b>خلّصت؟ ابعت الملف</b>
        <p>الملف فيه كل قناة وتصنيفها. ارفعه على جيتهاب عشان أقراه وأطبّق على حسابك: المهمة الجرس شغال، واللي تفضل الجرس مقفول، واللي في الإلغاء يتلغي الاشتراك.</p>
        <button class="btn btn--primary btn--block" id="tri-gh">${Icons.check}<span>ارفع الملف على جيتهاب</span></button>
        <button class="btn btn--ghost btn--block" id="tri-dl" style="margin-top:8px">${Icons.layers}<span>نزّل الملف عندي</span></button>
        <div class="tri-note" id="tri-note"></div>
      </div>`;
  }

  function repaint(root){
    const p = root.querySelector('#tri-prog'); if(p) p.innerHTML = progressHtml();
    const l = root.querySelector('#tri-list'); if(l) l.innerHTML = listHtml();
  }

  function note(root, txt, tone){
    const n = root.querySelector('#tri-note');
    if(!n) return;
    n.textContent = txt || '';
    n.className = 'tri-note' + (tone? ' is-'+tone : '');
  }

  function b64(str){
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    bytes.forEach(function(b){ bin += String.fromCharCode(b); });
    return btoa(bin);
  }

  async function upload(token){
    const body = buildJson();
    const text = JSON.stringify(body, null, 1);
    const path = 'app/data/triage.json';
    const api = 'https://api.github.com/repos/Khald009/ghureifa/contents/' + path;
    const H = {'Authorization':'Bearer '+token, 'Accept':'application/vnd.github+json'};
    let sha = null;
    try{
      const r = await fetch(api + '?t=' + Date.now(), {headers:H, cache:'no-store'});
      if(r.ok){ const j = await r.json(); sha = j.sha || null; }
    }catch(e){}
    const payload = {message:'فرز القنوات: '+body.classified+' من '+body.total, content:b64(text)};
    if(sha) payload.sha = sha;
    const res = await fetch(api, {method:'PUT', headers:Object.assign({'Content-Type':'application/json'}, H), body:JSON.stringify(payload)});
    if(!res.ok){ const t = await res.text(); throw new Error('HTTP '+res.status+' '+t.slice(0,120)); }
    return body;
  }

  function tokenSheet(root){
    const t = localStorage.getItem(TKEY) || '';
    const wrap = document.createElement('div');
    wrap.className = 'upd-modal';
    wrap.innerHTML = `<div class="upd-modal__card">
      <b>توكن جيتهاب (مرة واحدة بس)</b>
      <span>اعمل توكن من GitHub → Settings → Developer settings → Fine-grained tokens، واختار ريبو ghureifa وبس، وصلاحية Contents: Read and write. التوكن بيتحفظ على تليفونك بس، مش بيدخل الريبو ولا الـAPK.</span>
      <input class="tri-search" id="tri-tok" type="password" placeholder="ghp_..." value="${esc(t)}" style="margin:10px 0">
      <div class="upd-modal__row">
        <button class="btn btn--primary" data-save>احفظ وارفع</button>
        <button class="btn btn--ghost" data-close>إلغاء</button>
      </div>
    </div>`;
    document.body.appendChild(wrap);
    function close(){ wrap.remove(); }
    wrap.querySelector('[data-close]').addEventListener('click', close);
    wrap.addEventListener('click', function(e){ if(e.target === wrap) close(); });
    wrap.querySelector('[data-save]').addEventListener('click', async function(){
      const v = wrap.querySelector('#tri-tok').value.trim();
      if(!v){ return; }
      localStorage.setItem(TKEY, v);
      close();
      await doUpload(root, v);
    });
  }

  async function doUpload(root, token){
    note(root, 'بيرفع…');
    try{
      const body = await upload(token);
      note(root, 'اترفع تمام: '+body.classified+' قناة من '+body.total+' في app/data/triage.json', 'ok');
    }catch(e){
      note(root, 'الرفع مانفعش: '+String(e && e.message || e), 'bad');
    }
  }

  function mount(root){
    state = {q:'', f:'unclassified', shown:40};
    const qs = (location.hash.split('?')[1] || '');
    const fm = qs.match(/(?:^|&)f=([a-z]+)/);
    if(fm && ['unclassified','important','keep','off','all'].indexOf(fm[1]) >= 0){
      state.f = fm[1];
      root.querySelectorAll('[data-f]').forEach(function(b){ b.classList.toggle('chip--on', b.dataset.f===state.f); });
      repaint(root);
    }
    const q = root.querySelector('#tri-q');
    if(q) q.addEventListener('input', function(){ state.q = q.value; state.shown = 40; repaint(root); });
    root.addEventListener('click', function(e){
      const f = e.target.closest('[data-f]');
      if(f){ state.f = f.dataset.f; state.shown = 40; root.querySelectorAll('[data-f]').forEach(b=>b.classList.toggle('chip--on', b.dataset.f===state.f)); repaint(root); return; }
      const b = e.target.closest('[data-dec]');
      if(b){ set(b.dataset.id, b.dataset.dec); repaint(root); return; }
      if(e.target.closest('#tri-more')){ state.shown += 40; repaint(root); return; }
      if(e.target.closest('#tri-dl')){
        const body = buildJson();
        const blob = new Blob([JSON.stringify(body, null, 1)], {type:'application/json'});
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'rewaaq-channel-triage.json';
        document.body.appendChild(a); a.click(); a.remove();
        note(root, 'الملف اتنزّل: '+body.classified+' قناة من '+body.total, 'ok');
        return;
      }
      if(e.target.closest('#tri-gh')){
        const t = localStorage.getItem(TKEY);
        if(t) doUpload(root, t); else tokenSheet(root);
        return;
      }
    });
  }

  App.registerSection({
    id:'triage', title:'فرز القنوات', tabTitle:'فرز القنوات', icon:'check', hue:'#B8452F', order:30, tab:false,
    homeCard:{ title:'فرز القنوات', path:'/triage', meta:'مهمة / تفضل / إلغاء' },
    routes:[ {path:'/triage', render: render, mount: mount} ]
  });
})();
