/* Update — manual check, confirm, download inside the app, then the system installer. */
(function(){
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let busy = false;
  let lastUrl = '';

  function size(b){
    if(!b) return '';
    const mb = b/1048576;
    return (mb>=10? Math.round(mb) : mb.toFixed(1)) + ' ميجا';
  }

  function card(info, opts){
    opts = opts || {};
    if(!info || !info.available) return '';
    return `
      <div class="upd-card" data-upd-card>
        <div class="upd-card__text">
          <b>نسخة جديدة v${esc(info.version)} متاحة</b>
          <span>عندك v${esc(opts.current||'')}${info.size? ' · الحجم '+size(info.size):''} — دوس تحديث وهنسألك قبل التنزيل.</span>
        </div>
        <button class="btn btn--primary upd-card__btn" data-upd>تحديث</button>
        <button class="btn btn--ghost upd-card__btn" data-upd-browser style="display:none">نزّل من المتصفح</button>
        <div class="upd-bar"><i data-upd-bar></i></div>
        <div class="upd-card__note" data-upd-note></div>
      </div>`;
  }

  /* ---- confirm dialog ---- */
  function confirmDialog(version, current, sz){
    return new Promise(function(resolve){
      const wrap = document.createElement('div');
      wrap.className = 'upd-modal';
      wrap.innerHTML = `
        <div class="upd-modal__card">
          <b>فيه نسخة v${esc(version)} — تحب تنزّلها؟</b>
          <span>عندك v${esc(current||'')}${sz? ' · الحجم '+sz:''}. هيتنزّل جوه التطبيق وبعدها هتفتح شاشة التثبيت.</span>
          <div class="upd-modal__row">
            <button class="btn btn--primary" data-yes>موافق</button>
            <button class="btn btn--ghost" data-no>إلغاء</button>
          </div>
        </div>`;
      document.body.appendChild(wrap);
      function close(v){
        wrap.remove();
        resolve(v);
      }
      wrap.querySelector('[data-yes]').addEventListener('click', function(){ close(true); });
      wrap.querySelector('[data-no]').addEventListener('click', function(){ close(false); });
      wrap.addEventListener('click', function(e){ if(e.target === wrap) close(false); });
    });
  }

  function setBtn(text, disabled){
    document.querySelectorAll('[data-upd],#upd-btn').forEach(function(b){
      b.textContent = text;
      b.disabled = !!disabled;
    });
  }
  function note(text, tone){
    document.querySelectorAll('[data-upd-note]').forEach(function(n){
      n.textContent = text || '';
      n.className = 'upd-card__note' + (tone? ' is-'+tone : '');
    });
  }
  function showBrowser(on){
    document.querySelectorAll('[data-upd-browser]').forEach(function(b){ b.style.display = on ? '' : 'none'; });
  }
  function bar(pct){
    document.querySelectorAll('[data-upd-bar]').forEach(function(b){ b.style.width = (pct||0) + '%'; });
  }

  /* ---- the button: always checks live, then asks ---- */
  async function check(){
    if(busy) return;
    busy = true;
    setBtn('بيفحص…', true);
    const app = Store.get().app || {};
    const local = app.version || '';
    let info = null, failed = false;
    try { info = await Store.checkUpdate(true); }
    catch(e){ failed = true; }
    busy = false;
    setBtn('تحديث', false);

    if(failed || !info || !info.ok || !info.version){
      const why = (info && info.error) ? info.error : (failed ? 'خطأ في الفحص' : 'رد غير متوقع من السيرفر');
      note('الفحص فشل: ' + why, 'bad');
      App.toast('الفحص فشل: ' + why);
      return;
    }
    if(!info.available){
      bar(0);
      note('انت على آخر نسخة v' + local, 'ok');
      App.toast('انت على آخر نسخة v' + local);
      return;
    }
    const ok = await confirmDialog(info.version, local, size(info.size));
    if(!ok){ note('اتلغى — مفيش حاجة اتنزّلت.'); return; }
    setBtn('بيحمّل…', true);
    lastUrl = info.url || '';
    showBrowser(false);
    const mode = Store.startUpdate(info.url);
    if(mode !== 'android'){
      setBtn('اتفتح لينك التحميل', false);
      note('لو التحميل مبدأش، افتح اللينك في المتصفح.');
    }
  }

  function mount(root){ /* binding is delegated below so it works even if mount is skipped */ }

  document.addEventListener('click', function(e){
    const br = e.target.closest('[data-upd-browser]');
    if(br){
      e.preventDefault();
      if(lastUrl){
        try{ if(window.AndroidBridge && AndroidBridge.openUrl) AndroidBridge.openUrl(lastUrl); else window.open(lastUrl,'_blank'); }catch(err){ window.open(lastUrl,'_blank'); }
        note('اتفتح لينك التحميل في المتصفح — نزّل وثبّت من هناك.');
      }
      return;
    }
    const b = e.target.closest('[data-upd],#upd-btn');
    if(!b) return;
    e.preventDefault();
    check();
  }, true);

  /* called from the Android side */
  window.__updStage = function(stage, arg){
    if(stage === 'start'){ bar(2); note('بنزّل النسخة الجديدة…'); }
    else if(stage === 'progress'){ bar(arg); note('بنزّل النسخة الجديدة… ' + arg + '%'); setBtn('بيحمّل ' + arg + '%', true); }
    else if(stage === 'mb'){ note('بنزّل النسخة الجديدة… ' + arg + ' ميجا'); setBtn('بيحمّل…', true); }
    else if(stage === 'installing'){ bar(100); note('بنثبّت النسخة… استنى شاشة التثبيت.'); setBtn('بنثبّت…', true); }
    else if(stage === 'confirm'){ bar(100); note('وافق على التثبيت من الشاشة اللي فتحت.'); setBtn('استنى الموافقة', true); }
    else if(stage === 'installed'){ note('اتثبّت. افتح التطبيق تاني.', 'ok'); setBtn('تم التحديث', true); }
    else if(stage === 'failed' || stage === 'error'){
      note('التحديث مكملش' + (arg? ': ' + arg : '') + '. جرّب تاني، أو نزّله من المتصفح.', 'bad');
      setBtn('تحديث', false);
      if(lastUrl) showBrowser(true);
    }
  };

  window.Upd = {card: card, mount: mount, check: check, size: size, confirm: confirmDialog};
})();
