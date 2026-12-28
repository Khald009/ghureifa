/* Google account: link, sync subscriptions, subscribe / unsubscribe. */
(function(){
  const LS_SUBS = 'ghureifa.subs';
  const has = () => !!(window.AndroidBridge && AndroidBridge.googleStatus);

  function status(){
    if(!has()) return {connected:false, native:false};
    try{ const s = JSON.parse(AndroidBridge.googleStatus()); s.native = true; return s; }catch(e){ return {connected:false, native:false}; }
  }
  function subsData(){
    try{ const d = JSON.parse(localStorage.getItem(LS_SUBS)||'null'); return d && d.map ? d : null; }catch(e){ return null; }
  }
  function subsMap(){ const d = subsData(); return d ? d.map : null; }
  function subsAt(){ const d = subsData(); return d ? d.at : 0; }
  function subId(channelId){ const m = subsMap(); return m ? (m[channelId] || '') : ''; }

  function save(items){
    const map = {};
    (items||[]).forEach(function(it){ if(it.channelId) map[it.channelId] = it.subId || ''; });
    localStorage.setItem(LS_SUBS, JSON.stringify({at: Date.now(), map: map}));
    return map;
  }

  function sync(){
    if(!has()) return Promise.resolve({ok:false, error:'ربط الحساب مش متاح في النسخة دي'});
    return new Promise(function(resolve){
      let r = null;
      try{ r = JSON.parse(AndroidBridge.googleSubscriptions()); }catch(e){ r = {ok:false, error:'خطأ في القراءة'}; }
      if(r && r.ok){ save(r.items); }
      resolve(r || {ok:false, error:'خطأ'});
    });
  }

  function unsubscribe(channelId){
    if(!has()) return Promise.resolve({ok:false, error:'مش متاح'});
    const sid = subId(channelId);
    if(!sid) return Promise.resolve({ok:false, error:'الاشتراك مش معروف — اعمل مزامنة'});
    let r = null;
    try{ r = JSON.parse(AndroidBridge.googleUnsubscribe(sid)); }catch(e){ r = {ok:false, error:'خطأ'}; }
    if(r && r.ok){
      const m = subsMap() || {};
      delete m[channelId];
      localStorage.setItem(LS_SUBS, JSON.stringify({at: subsAt(), map: m}));
    }
    return Promise.resolve(r);
  }

  function subscribe(channelId){
    if(!has()) return Promise.resolve({ok:false, error:'مش متاح'});
    let r = null;
    try{ r = JSON.parse(AndroidBridge.googleSubscribe(channelId)); }catch(e){ r = {ok:false, error:'خطأ'}; }
    if(r && r.ok){
      const m = subsMap() || {};
      m[channelId] = r.subId || '';
      localStorage.setItem(LS_SUBS, JSON.stringify({at: subsAt(), map: m}));
    }
    return Promise.resolve(r);
  }

  function signIn(){
    if(!has()) return false;
    try{ AndroidBridge.googleSignIn(); return true; }catch(e){ return false; }
  }
  function signOut(){
    try{ if(has()) AndroidBridge.googleSignOut(); }catch(e){}
    localStorage.removeItem(LS_SUBS);
  }

  window.GA = {has, status, sync, unsubscribe, subscribe, signIn, signOut, subId, subsMap, subsAt};
})();
