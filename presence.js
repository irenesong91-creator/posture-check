// 게임 접속 현황: 게임 화면에 들어와 있는 사람 수를 방별로 센다 (이름은 보내지 않고, 어느 방인지만).
(function(){
  "use strict";
  var ch = null, cbs = [], last = {total:0, by:{}};
  function count(){
    var s = (ch && ch.presenceState()) || {}, by = {}, total = 0;
    Object.keys(s).forEach(function(k){ var m = s[k] && s[k][s[k].length - 1]; if (!m) return; total++; var g = String(m.game || "hub"); by[g] = (by[g] || 0) + 1; });
    last = {total:total, by:by}; cbs.forEach(function(f){ try { f(last); } catch(e){} });
  }
  // game: "hub" | "stair" | "catch" | "block" | "omok" | "memory"
  function join(game, uid){
    var App = window.App; if (ch || !App || !App.rtChannel || !uid) return;
    ch = App.rtChannel("hh-games", uid);
    ch.on("presence", {event:"sync"}, count);
    ch.subscribe(function(status){ if (status === "SUBSCRIBED"){ try { ch.track({game:game}); } catch(e){} } });
    window.addEventListener("pagehide", function(){ if (ch){ App.rtRemove(ch); ch = null; } });
  }
  window.HHPresence = {join:join, watch:function(f){ cbs.push(f); f(last); }};
})();
