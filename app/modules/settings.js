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
      <div id="upd-set" style="margin-top:14px"></div>
      <div class="footnote">كل البيانات محفوظة داخل التطبيق ويعمل بدون إنترنت.</div>
    `;
  }


  function lastSync(){
    const t = Store.syncedAt();
    if(!t) return 'لسه ما اتعملتش';
    try{ return new Date(t).toLocaleString('ar-EG', {day:'numeric', month:'long', hour:'2-digit', minute:'2-digit'}); }
    catch(e){ return t.slice(0,16).replace('T',' '); }
  }
  function mountSettings(root){
    const up = root.querySelector('#upd-set');
    if(up){
      Store.checkUpdate().then(function(info){
        if(!info) return;
        const app = Store.get().app || {};
        if(info.available){
          up.innerHTML = Upd.card(info, {current: app.version});
          Upd.mount(up);
        } else {
          up.innerHTML = '<div class="sync-box__row"><span>آخر نسخة</span><b>v' + esc(info.version || app.version) + ' — عندك الأحدث</b></div>';
        }
      }).catch(function(){});
    }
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
