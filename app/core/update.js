/* Update — checks the latest GitHub release and updates the app from inside it. */
(function(){
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let current = null;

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
          <span>عندك v${esc(opts.current||'')}${info.size? ' · الحجم '+size(info.size):''} — دوس تحديث والتطبيق هينزّل النسخة الجديدة ويفتح المثبّت.</span>
        </div>
        <button class="btn btn--primary upd-card__btn" data-upd="${esc(info.url)}">تحديث</button>
        <div class="upd-bar"><i data-upd-bar></i></div>
        <div class="upd-card__note" data-upd-note></div>
      </div>`;
  }

  function mount(root){
    const btn = root.querySelector('[data-upd]');
    if(!btn) return;
    btn.addEventListener('click', function(){
      const url = btn.getAttribute('data-upd');
      btn.disabled = true;
      btn.textContent = 'بيحمّل…';
      const mode = Store.startUpdate(url);
      if(mode !== 'android'){
        btn.textContent = 'اتفتح لينك التحميل';
        note('لو مفيش تحميل بدأ، افتح اللينك في المتصفح.');
      }
    });
  }

  function note(text, tone){
    document.querySelectorAll('[data-upd-note]').forEach(function(n){
      n.textContent = text || '';
      n.className = 'upd-card__note' + (tone? ' is-'+tone : '');
    });
  }
  function bar(pct){
    document.querySelectorAll('[data-upd-bar]').forEach(function(b){ b.style.width = (pct||0) + '%'; });
  }

  /* called from the Android side */
  window.__updStage = function(stage, arg){
    const btn = document.querySelector('[data-upd]');
    if(stage === 'start'){ bar(2); note('بنزّل النسخة الجديدة…'); }
    else if(stage === 'progress'){ bar(arg); note('بنزّل النسخة الجديدة… ' + arg + '%'); }
    else if(stage === 'confirm'){ bar(100); note('وافق على التثبيت من الشاشة اللي فتحت.'); if(btn) btn.textContent = 'استنى الموافقة'; }
    else if(stage === 'installed'){ note('اتثبّت. افتح التطبيق تاني.', 'ok'); }
    else if(stage === 'failed' || stage === 'error'){
      note('التحديث مكملش' + (arg? ': ' + arg : '') + '. جرّب تاني.', 'bad');
      if(btn){ btn.disabled = false; btn.textContent = 'تحديث'; }
    }
  };

  window.Upd = {card: card, mount: mount, size: size};
})();
