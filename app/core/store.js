/* Data layer.
   - bundled snapshot (window.GHREEFA, generated from data/*.json at build time) = works offline from first launch
   - remote snapshot from the repo (app.json: dataBase) = updates without a new APK
   - localStorage cache = last good remote copy
*/
window.Store = (function(){
  const LS = { theme:'ghureifa.theme', recents:'ghureifa.recents', cache:'ghureifa.cache.v1', synced:'ghureifa.syncedAt',
               rooms:'ghureifa.customRooms', adds:'ghureifa.roomAdds', dels:'ghureifa.roomRemoves', favs:'ghureifa.roomFavs',
               examLocal:'ghureifa.examLocal' };
  const BUNDLED = window.GHREEFA || {app:{name:'رِواق'}, rooms:[], channels:[], news:[]};
  let data = null;
  let syncing = false;
  const listeners = [];

  function applyCache(){
    try{
      const c = JSON.parse(localStorage.getItem(LS.cache) || 'null');
      if(c && c.channels && c.channels.length) return c;
    }catch(e){}
    return null;
  }
  function base(){
    return (BUNDLED.app && BUNDLED.app.dataBase) || '';
  }
  async function load(){
    const cached = applyCache();
    data = cached ? Object.assign({}, BUNDLED, cached) : BUNDLED;
    return data;
  }
  function get(){ return data || BUNDLED; }
  /* ---------- user-made rooms + per-room edits (local only) ---------- */
  function jget(k, d){ try{ const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; }catch(e){ return d; } }
  function jset(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
  function customRooms(){ const l = jget(LS.rooms, []); return Array.isArray(l) ? l : []; }
  function rooms(){
    const base = (get().rooms||[]).slice();
    const mine = customRooms().map(r=>Object.assign({custom:true}, r));
    return base.concat(mine).sort((a,b)=>(a.order||99)-(b.order||99));
  }
  function room(id){ return (get().rooms||[]).find(r=>r.id===id) || customRooms().find(r=>r.id===id); }
  function isCustom(id){ return customRooms().some(r=>r.id===id); }
  function createRoom(o){
    const l = customRooms();
    const id = 'c' + Date.now().toString(36) + Math.floor(Math.random()*90+10);
    l.push({ id:id, name:(o.name||'غرفة جديدة').slice(0,40), icon:o.icon||'rooms', hue:o.hue||'#0C5C73',
             description:o.description||'', order:900 + l.length });
    jset(LS.rooms, l); emit(); return id;
  }
  function updateRoom(id, patch){
    const l = customRooms(); const i = l.findIndex(r=>r.id===id);
    if(i < 0) return false;
    l[i] = Object.assign({}, l[i], patch); jset(LS.rooms, l); emit(); return true;
  }
  function deleteRoom(id){
    jset(LS.rooms, customRooms().filter(r=>r.id!==id));
    ['adds','dels','favs'].forEach(function(k){ const m = jget(LS[k], {}); delete m[id]; jset(LS[k], m); });
    emit();
  }
  function roomAdds(id){ const m = jget(LS.adds, {}); return Array.isArray(m[id]) ? m[id] : []; }
  function roomDels(id){ const m = jget(LS.dels, {}); return Array.isArray(m[id]) ? m[id] : []; }
  function addToRoom(roomId, chanId){
    const a = jget(LS.adds, {}); const arr = Array.isArray(a[roomId]) ? a[roomId] : [];
    if(arr.indexOf(chanId) < 0) arr.unshift(chanId);
    a[roomId] = arr; jset(LS.adds, a);
    const d = jget(LS.dels, {}); if(Array.isArray(d[roomId])) d[roomId] = d[roomId].filter(x=>x!==chanId);
    jset(LS.dels, d); emit(true);
  }
  function removeFromRoom(roomId, chanId){
    const d = jget(LS.dels, {}); const arr = Array.isArray(d[roomId]) ? d[roomId] : [];
    if(arr.indexOf(chanId) < 0) arr.push(chanId);
    d[roomId] = arr; jset(LS.dels, d);
    const a = jget(LS.adds, {}); if(Array.isArray(a[roomId])) a[roomId] = a[roomId].filter(x=>x!==chanId);
    jset(LS.adds, a); emit(true);
  }
  function hiddenInRoom(roomId){ return roomDels(roomId).map(id=>allChannels().find(c=>c.id===id)).filter(Boolean); }
  function restoreRoom(roomId){ const d = jget(LS.dels, {}); d[roomId] = []; jset(LS.dels, d); emit(); }
  function favs(roomId){ const m = jget(LS.favs, {}); return Array.isArray(m[roomId]) ? m[roomId] : []; }
  function isFav(roomId, chanId){ return favs(roomId).indexOf(chanId) >= 0; }
  function toggleFav(roomId, chanId){
    const m = jget(LS.favs, {}); const arr = Array.isArray(m[roomId]) ? m[roomId] : [];
    const i = arr.indexOf(chanId);
    if(i >= 0) arr.splice(i,1); else arr.unshift(chanId);
    m[roomId] = arr; jset(LS.favs, m); emit(true);
    return i < 0;
  }
  function allChannels(){ return get().channels||[]; }
  function subsFilter(){
    try{ return (window.GA && GA.subsMap) ? GA.subsMap() : null; }catch(e){ return null; }
  }
  function channels(){ const all = allChannels(); const m = subsFilter(); return m ? all.filter(c=>m[c.id]) : all; }
  function channel(id){ return allChannels().find(c=>c.id===id); }
  function byRoom(roomId){
    const dels = roomDels(roomId), adds = roomAdds(roomId);
    const list = [], seen = {};
    if(!isCustom(roomId)){
      channels().forEach(function(c){
        if((c.rooms||[]).indexOf(roomId) >= 0 && dels.indexOf(c.id) < 0){ list.push(c); seen[c.id] = 1; }
      });
    }
    const all = channels();
    adds.forEach(function(id){
      if(dels.indexOf(id) >= 0 || seen[id]) return;
      const c = all.find(function(x){ return x.id === id; });
      if(c){ list.push(c); seen[id] = 1; }
    });
    return list;
  }
  /* ---------- الامتحانات: decks of slide images + explanations ---------- */
  function localExams(){
    const l = jget(LS.examLocal, []);
    return Array.isArray(l) ? l : [];
  }
  function exams(){
    const remote = (get().exams && get().exams.decks) || [];
    return remote.concat(localExams());
  }
  function exam(id){ return exams().find(d=>d.id===id); }
  function examImg(slide, local){
    const src = (slide && slide.img) || '';
    if(!src) return '';
    if(/^(https?:|data:|file:|content:)/i.test(src)) return src;
    const rel = src.replace(/^\/+/,'');
    if(local) return 'data/' + rel;                    // shipped inside the APK
    const b = base();
    return b ? (b.replace(/\/$/,'') + '/' + rel) : rel; // straight from the repo
  }
  function saveLocalExams(list){ jset(LS.examLocal, list || []); emit(); }

  function news(){ return (get().news||[]).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))); }
  function syncedAt(){ return localStorage.getItem(LS.synced) || ''; }

  function onChange(fn){ listeners.push(fn); }
  function emit(quiet){ if(quiet) return; listeners.forEach(fn=>{ try{ fn(); }catch(e){} }); }

  async function fetchJson(name){
    const url = base().replace(/\/$/,'') + '/' + name;
    const res = await fetch(url + '?t=' + Date.now(), {cache:'no-store'});
    if(!res.ok) throw new Error(name + ' ' + res.status);
    return res.json();
  }

  /* Pull the latest data files. Returns {updated:bool, offline:bool, error?} */
  async function sync(opts){
    opts = opts || {};
    if(syncing) return {updated:false, busy:true};
    if(!base()) return {updated:false, error:'no dataBase'};
    syncing = true;
    try{
      const [rooms, channels, news, exams] = await Promise.all([
        fetchJson('rooms.json'), fetchJson('channels.json'), fetchJson('news.json').catch(()=>null),
        fetchJson('exams.json').catch(()=>null)
      ]);
      const next = {rooms, channels, news: news || [], exams: exams || {decks:[]}};
      const prev = get();
      const changed = JSON.stringify(prev.channels||[]) !== JSON.stringify(channels) ||
                      JSON.stringify(prev.rooms||[]) !== JSON.stringify(rooms) ||
                      JSON.stringify(prev.news||[]) !== JSON.stringify(next.news) ||
                      JSON.stringify(prev.exams||{}) !== JSON.stringify(next.exams);
      if(changed || opts.force){
        data = Object.assign({}, prev, next);
        localStorage.setItem(LS.cache, JSON.stringify(next));
        emit();
      }
      localStorage.setItem(LS.synced, new Date().toISOString());
      return {updated: changed};
    }catch(e){
      return {updated:false, offline:true, error:String(e && e.message || e)};
    }finally{
      syncing = false;
    }
  }


  const REL_API = 'https://api.github.com/repos/Khald009/ghureifa/releases/latest';
  const LS_UPD = 'ghureifa.upd';

  function verCode(v){
    const p = String(v||'0').split('.').map(function(n){ return parseInt(n,10)||0; });
    return (p[0]||0)*10000 + (p[1]||0)*100 + (p[2]||0);
  }
  function localCode(){
    try{
      if(window.AndroidBridge && AndroidBridge.versionCode){
        const c = AndroidBridge.versionCode();
        if(c) return c;
      }
    }catch(e){}
    return verCode((get().app||{}).version);
  }
  async function checkUpdate(force){
    if(!force){
      try{
        const c = JSON.parse(localStorage.getItem(LS_UPD)||'null');
        if(c && c.info && Date.now() - c.at < 3600000) return c.info;
      }catch(e){}
    }
    let raw = null;
    try{
      if(window.AndroidBridge && AndroidBridge.checkUpdate){
        raw = JSON.parse(AndroidBridge.checkUpdate());
      }
    }catch(e){ raw = {ok:false, error:'bridge: ' + (e && e.message || e)}; }
    if(!raw){
      try{
        const res = await fetch(REL_API, {headers:{'Accept':'application/vnd.github+json'}, cache:'no-store'});
        if(!res.ok) return {ok:false, error:'HTTP ' + res.status, http: res.status, version:'', available:false};
        raw = await res.json();
        raw = {ok:true, tag: raw.tag_name || '', source:'web',
               url: ((raw.assets||[]).filter(function(a){ return /\.apk$/i.test(a.name||''); })[0]||{}).browser_download_url || '',
               size: ((raw.assets||[]).filter(function(a){ return /\.apk$/i.test(a.name||''); })[0]||{}).size || 0};
      }catch(e){
        return {ok:false, error:'مفيش نت (' + ((e && e.message) || 'fetch') + ')', http:0, version:'', available:false};
      }
    }
    if(!raw.ok) return {ok:false, error: raw.error || ('HTTP ' + (raw.http||0)), http: raw.http||0, version:'', available:false};
    const tag = raw.tag || '';
    const m = tag.match(/v?(\d+\.\d+\.\d+)/);
    const ver = m ? m[1] : '';
    const info = {
      ok:true, version: ver, code: verCode(ver), url: raw.url || '', size: raw.size || 0,
      tag: tag, source: raw.source || '', checkedAt: Date.now(),
      available: verCode(ver) > localCode()
    };
    try{ localStorage.setItem(LS_UPD, JSON.stringify({at:Date.now(), info:info})); }catch(e){}
    return info;
  }
  function startUpdate(url){
    try{
      if(window.AndroidBridge && AndroidBridge.update){
        if(AndroidBridge.canInstall && !AndroidBridge.canInstall()){
          AndroidBridge.openInstallSettings();
          if(window.__updStage) window.__updStage('note','اسمح للتطبيق إنه يثبّت تطبيقات، وبعدها دوس تحديث تاني.');
          return 'android';
        }
        AndroidBridge.update(url, '');
        return 'android';
      }
    }catch(e){}
    try{ window.open(url, '_blank'); }catch(e){}
    return 'browser';
  }

  function cmpVer(a, b){
    const pa = String(a||'0').split('.').map(Number), pb = String(b||'0').split('.').map(Number);
    for(let i=0;i<3;i++){ if((pa[i]||0) > (pb[i]||0)) return 1; if((pa[i]||0) < (pb[i]||0)) return -1; }
    return 0;
  }

  function theme(){ return localStorage.getItem(LS.theme) || 'auto'; }
  function setTheme(t){ localStorage.setItem(LS.theme, t); applyTheme(); }
  function applyTheme(){
    const t = theme();
    const dark = t==='dark' || (t==='auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    const meta = document.querySelector('meta[name="theme-color"]');
    if(meta) meta.setAttribute('content', dark ? '#111214' : '#F4F1EA');
  }
  function recents(){ try{ return JSON.parse(localStorage.getItem(LS.recents)||'[]'); }catch(e){ return []; } }
  function pushRecent(id){
    const r = recents().filter(x=>x!==id); r.unshift(id);
    localStorage.setItem(LS.recents, JSON.stringify(r.slice(0,6)));
  }
  return {load, get, exams, exam, examImg, saveLocalExams, localExams,
          rooms, room, isCustom, createRoom, updateRoom, deleteRoom,
          addToRoom, removeFromRoom, hiddenInRoom, restoreRoom, roomAdds, roomDels,
          favs, isFav, toggleFav, channels, allChannels, channel, byRoom, news, sync, syncedAt, onChange, checkUpdate, startUpdate, verCode, localCode, cmpVer,
          theme, setTheme, applyTheme, recents, pushRecent, base};
})();
