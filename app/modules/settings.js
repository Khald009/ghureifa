/* Settings — appearance + about. Independent module, no data dependency. */
(function(){
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function renderSettings(){
    const app = Store.get().app || {};
    const t = Store.theme();
    const opt = (val, label) => `<button class="chip ${t===val?'':'chip--line'}" data-theme-set="${val}" style="${t===val?'background:var(--ink);color:var(--paper);border-color:var(--ink)':''}">${esc(label)}</button>`;
    return `
      <h1 class="title">الإعدادات</h1>
      <h2 class="subtitle">شكل التطبيق وبياناته</h2>
      <div class="section-head"><h3>المظهر</h3></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        ${opt('auto','حسب النظام')}${opt('light','فاتح')}${opt('dark','غامق')}
      </div>
      <div class="divider"></div>
      <div class="section-head"><h3>المحتوى</h3></div>
      <div class="sync-box">
        <div class="sync-box__row"><span>آخر تحديث للمحتوى</span><b id="sync-when">${lastSync()}</b></div>
        <div class="sync-box__row"><span>القنوات</span><b class="num">${Store.channels().length}</b></div>
        <div class="sync-box__row"><span>الغرف</span><b class="num">${Store.rooms().length}</b></div>
        <button class="btn btn--primary btn--block" id="sync-btn" style="margin-top:12px">حدّث المحتوى دلوقتي</button>
        <p class="sync-box__note" id="sync-note">المحتوى بيتحدّث من الريبو. لو مفيش نت التطبيق بيشتغل بالنسخة المحفوظة.</p>
      </div>
      <div class="divider"></div>
      <div class="section-head"><h3>عن التطبيق</h3></div>
      <p class="chan-desc">${esc(app.about||'')}</p>
      <div class="chan-stats">
        <span class="chip chip--line">الإصدار <span class="num">${esc(app.version||'')}</span></span>
        <span class="chip chip--line"><span class="num">${Store.channels().length}</span> قناة</span>
        <span class="chip chip--line"><span class="num">${Store.rooms().length}</span> غرفة</span>
      </div>
      <div class="divider"></div>
      <div class="section-head"><h3>حساب جوجل</h3></div>
      <div class="sync-box">
        <div class="sync-box__row"><span>الحالة</span><b id="ga-state">بيتفحص…</b></div>
        <div class="sync-box__row"><span>قنوات مشتركة</span><b id="ga-count" class="num">—</b></div>
        <div class="sync-box__row"><span>آخر مزامنة</span><b id="ga-when">—</b></div>
        <button class="btn btn--primary btn--block" id="ga-connect" style="margin-top:12px">اربط حسابك</button>
        <button class="btn btn--ghost btn--block" id="ga-sync" style="margin-top:8px">مزامنة الاشتراكات</button>
        <button class="btn btn--ghost btn--block" id="ga-out" style="margin-top:8px">تسجيل خروج</button>
        <p class="sync-box__note" id="ga-note">لما تربط حسابك، القايمة بتعكس اشتراكاتك الحقيقية، وتقدر تلغي اشتراك من هنا.</p>
        <button class="btn btn--ghost btn--block" id="ga-redir" style="margin-top:8px;font-size:12px;opacity:.8">صيغة الرجوع: الباكدج</button>
      </div>
      <div class="divider"></div>
      <div class="section-head"><h3>التحديث</h3></div>
      <div class="sync-box">
        <div class="sync-box__row"><span>النسخة الحالية</span><b>v<span class="num">${esc(app.version||'')}</span></b></div>
        <div class="sync-box__row"><span>آخر نسخة على السيرفر</span><b id="upd-latest">بيتفحص…</b></div>
        <button class="btn btn--primary btn--block" id="upd-btn" style="margin-top:12px">تحديث</button>
        <div class="upd-bar" style="margin-top:10px"><i data-upd-bar></i></div>
        <p class="sync-box__note" data-upd-note>دوس «تحديث» عشان يفحص ويقولك فيه نسخة جديدة ولا انت على آخر نسخة.</p>
      </div>
      <div id="upd-set" style="margin-top:14px"></div>
      <details style="margin-top:12px"><summary class="linkish" style="cursor:pointer;list-style:none;font-size:12px;color:var(--muted)">تشخيص العرض</summary>
        <p class="sync-box__note" id="diag-line" style="direction:ltr;text-align:left;font-family:var(--font-lat)"></p>
      </details>
      <div class="footnote">كل البيانات محفوظة داخل التطبيق ويعمل بدون إنترنت.</div>
    `;
  }


  function lastSync(){
    const t = Store.syncedAt();
    if(!t) return 'لسه ما اتعملتش';
    try{ return new Date(t).toLocaleString('ar-EG', {day:'numeric', month:'long', hour:'2-digit', minute:'2-digit'}); }
    catch(e){ return t.slice(0,16).replace('T',' '); }
  }
  function gaPaint(root){
    const st = root.querySelector('#ga-state');
    if(!st) return;
    const s = GA.status();
    const n = GA.subsMap() ? Object.keys(GA.subsMap()).length : 0;
    const at = GA.subsAt();
    st.textContent = !s.native ? 'مش متاح في النسخة دي' : (s.connected ? 'مربوط' : 'مش مربوط');
    root.querySelector('#ga-count').textContent = n ? String(n) : '—';
    root.querySelector('#ga-when').textContent = at ? new Date(at).toLocaleString('ar-EG', {day:'numeric', month:'long', hour:'2-digit', minute:'2-digit'}) : '—';
    const c = root.querySelector('#ga-connect');
    c.textContent = s.connected ? 'الحساب مربوط' : 'اربط حسابك';
    c.disabled = !!s.connected || !s.native;
    root.querySelector('#ga-sync').style.display = s.connected ? '' : 'none';
    root.querySelector('#ga-out').style.display = s.connected ? '' : 'none';
  }
  function mountSettings(root){
    const dl = root.querySelector('#diag-line');
    if(dl && window.__scrollInfo){
      const d = window.__scrollInfo();
      const errs = (window.__errs || []).slice(-3).join(' | ');
      dl.textContent = 'h=' + d.innerH + ' doc=' + d.docH + ' y=' + d.scrollY + ' ovY=' + d.htmlOverflowY + '/' + d.bodyOverflowY + ' · ' + d.ua + (errs ? ' · errors: ' + errs : ' · errors: none');
    }
    const ub = root.querySelector('#upd-btn');
    if(ub) ub.addEventListener('click', function(){ Upd.check(); });
    const latest = root.querySelector('#upd-latest');
    if(latest){
      Store.checkUpdate().then(function(info){
        const app = Store.get().app || {};
        latest.textContent = info && info.version ? ('v' + info.version) : ('v' + (app.version||''));
      }).catch(function(){ latest.textContent = 'مش متاح دلوقتي'; });
    }
    const gr = root.querySelector('#ga-redir');
    if(gr){
      const has = window.AndroidBridge && AndroidBridge.googleRedirectKind;
      if(!has){ gr.style.display = 'none'; }
      else {
        function paintRedir(){
          let k = 'pkg';
          try { k = JSON.parse(AndroidBridge.googleRedirectKind()).kind || 'pkg'; } catch(e){}
          gr.textContent = 'صيغة الرجوع: ' + (k === 'cid' ? 'client id' : 'الباكدج');
        }
        paintRedir();
        gr.addEventListener('click', function(){
          let k = 'pkg';
          try { k = JSON.parse(AndroidBridge.googleRedirectKind()).kind || 'pkg'; } catch(e){}
          const next = k === 'pkg' ? 'cid' : 'pkg';
          try { AndroidBridge.googleSetRedirectKind(next); } catch(e){}
          paintRedir();
          App.toast('اتغيرت لـ ' + (next === 'cid' ? 'client id' : 'الباكدج'));
        });
      }
    }
    const gc = root.querySelector('#ga-connect');
    if(gc) gc.addEventListener('click', function(){ if(!GA.signIn()) App.toast('الربط مش متاح'); });
    const gs = root.querySelector('#ga-sync');
    if(gs) gs.addEventListener('click', function(){
      gs.disabled = true; gs.textContent = 'بيزامن…';
      GA.sync().then(function(r){
        gs.disabled = false; gs.textContent = 'مزامنة الاشتراكات';
        if(r && r.ok){ App.toast('اتزامنت الاشتراكات'); gaPaint(root); App.render(); }
        else App.toast((r && r.error) || 'المزامنة فشلت');
      });
    });
    const go = root.querySelector('#ga-out');
    if(go) go.addEventListener('click', function(){
      GA.signOut(); App.toast('اتعمل تسجيل خروج'); gaPaint(root); App.render();
    });
    if(window.GA) gaPaint(root);

    const btn = root.querySelector('#sync-btn');
    const note = root.querySelector('#sync-note');
    const when = root.querySelector('#sync-when');
    if(!btn) return;
    btn.addEventListener('click', async function(){
      btn.disabled = true;
      note.textContent = 'بيتصل بالريبو…';
      const r = await Store.sync({force:true});
      btn.disabled = false;
      if(r.offline){ note.textContent = 'فشل التحديث: مفيش اتصال بالإنترنت — التطبيق شغال بالنسخة المحفوظة.'; }
      else if(r.updated){ note.textContent = 'تم التحديث: الداتا الجديدة اتحمّلت.'; if(when) when.textContent = lastSync(); App.render(); }
      else { note.textContent = 'المحتوى محدّث بالفعل.'; if(when) when.textContent = lastSync(); }
    });
  }

  App.registerSection({
    id:'settings', title:'الإعدادات', tabTitle:'الإعدادات', icon:'settings', order:90, tab:true, tabPath:'/settings',
    routes:[{path:'/settings', render: renderSettings, mount: mountSettings}]
  });
})();
