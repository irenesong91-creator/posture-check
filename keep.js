// 적다 만 글을 기기에 임시로 남긴다. 새로고침하거나 나갔다 와도 다시 채워 주고, 저장에 성공하면 지운다.
// 직접 친 칸만 남긴다 (서버에서 불러온 값은 건드리지 않는다). 12시간이 지난 건 버린다.
(function(){
  "use strict";
  var ctx = {}, TTL = 12 * 3600 * 1000, timer = 0;
  function read(key){ try { var d = JSON.parse(localStorage.getItem("hh-keep|" + key) || "null"); if (!d || Date.now() - d.at > TTL){ localStorage.removeItem("hh-keep|" + key); return null; } return d.v || null; } catch(e){ return null; } }
  function snap(name){
    var c = ctx[name]; if (!c) return; var v = {}, any = false;
    c.ids.forEach(function(id){ if (!c.dirty[id]) return; var e = document.getElementById(id); if (e && String(e.value).trim()){ v[id] = e.value; any = true; } });
    try { if (any) localStorage.setItem("hh-keep|" + c.key, JSON.stringify({v:v, at:Date.now()})); else localStorage.removeItem("hh-keep|" + c.key); } catch(e){}
  }
  function snapAll(){ Object.keys(ctx).forEach(snap); }
  // name: 묶음 이름, key: 누구의 · 어느 날의 글인지, ids: 남길 입력 칸. 돌려주는 값: 다시 채운 칸이 있으면 true
  function start(name, key, ids){
    // 앞의 묶음은 여기서 다시 적지 않는다: 칸이 이미 새 내용(다른 날 · 다른 회원)으로 바뀐 뒤일 수 있다. 친 글은 0.4초 뒤에 이미 적혀 있다.
    var c = ctx[name] = {key:key, ids:ids.slice(), dirty:{}}, saved = read(key), back = false;
    if (saved) ids.forEach(function(id){ var e = document.getElementById(id); if (!e || saved[id] == null || e.value === saved[id]) { if (e && saved && saved[id] != null) c.dirty[id] = true; return; }
      e.value = saved[id]; c.dirty[id] = true; back = true; try { e.dispatchEvent(new Event("input", {bubbles:true})); } catch(x){} });
    return back;
  }
  function clear(name){ var c = ctx[name]; if (!c) return; c.dirty = {}; try { localStorage.removeItem("hh-keep|" + c.key); } catch(e){} }
  document.addEventListener("input", function(e){
    if (!e.isTrusted || !e.target || !e.target.id) return; var id = e.target.id, hit = false;
    Object.keys(ctx).forEach(function(n){ if (ctx[n].ids.indexOf(id) >= 0){ ctx[n].dirty[id] = true; hit = true; } });
    if (hit){ clearTimeout(timer); timer = setTimeout(snapAll, 400); }
  }, true);
  window.addEventListener("pagehide", snapAll);
  document.addEventListener("visibilitychange", function(){ if (document.hidden) snapAll(); });
  window.HHKeep = {start:start, clear:clear, flush:snapAll};
})();
