(function(){
  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function fmtDate(d){
    if(!d) return '';
    try{ const dt = new Date(d.length<=10 ? d+'T00:00:00' : d); return dt.toLocaleDateString('ar-EG', {day:'numeric', month:'long', year:'numeric'}); }
    catch(e){ return d; }
  }
  function renderNews(){
    const items = Store.news();
    const cards = items.map(n=>`
      <article class="news-card">
        <div class="news-card__meta"><span class="chip chip--line">${esc(n.tag||'تحديث')}</span><span class="news-card__date">${esc(fmtDate(n.date))}</span></div>
        <h3 class="news-card__title">${esc(n.title)}</h3>
        <p class="news-card__body">${esc(n.body)}</p>
        ${n.link?`<button class="linkish" data-open="${esc(n.link)}" style="background:none;border:0;padding:0;margin-top:8px">${esc(n.linkLabel||'افتح الرابط')}</button>`:''}
      </article>`).join('');
    const last = Store.syncedAt();
    return `
      <h1 class="title">أخبار وتحديثات</h1>
      <h2 class="subtitle">آخر التغييرات في رِواق. المحتوى ده بيتحدّث من الريبو من غير ما تحتاج تنزّل نسخة جديدة.</h2>
      <div class="news-list stagger">${cards || `<div class="empty">${Icons.empty}<p>مفيش تحديثات لسه</p></div>`}</div>
      <div class="footnote">${last? 'آخر مزامنة: '+esc(fmtDate(last.slice(0,10))) : 'لسه ما اتعملتش مزامنة'}</div>
    `;
  }
  App.registerSection({
    id:'news', title:'أخبار', tabTitle:'أخبار', icon:'sparkle', hue:'#3F6B5E', order:20, tab:true, tabPath:'/news',
    homeCard:{title:'أخبار وتحديثات', meta:'بيتحدث من الريبو', path:'/news'},
    routes:[{path:'/news', render: renderNews}]
  });
})();
