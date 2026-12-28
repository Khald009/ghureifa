const counts = [];
for(let i=0;i<6;i++){
  window.scrollTo(0, document.documentElement.scrollHeight);
  await new Promise(function(r){ setTimeout(r, 6000); });
  counts.push({i: i, cards: document.querySelectorAll('ytd-channel-renderer').length, h: document.documentElement.scrollHeight, y: window.scrollY});
}
return {counts: counts};
