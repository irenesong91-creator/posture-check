// 대결: 같은 게임 화면에 들어와 있는 사람끼리 대국을 신청하고 받는다 (선생님 · 회원 누구나).
// 서버에 아무것도 남기지 않는다. 닉네임과 수(手)만 실시간 채널로 오간다.
(function(){
  "use strict";
  var CSS = "" +
    ".duel{width:100%;max-width:320px;text-align:left;background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:11px 12px;font-size:13.5px;color:#e6efe8}" +
    ".duel .hd{display:flex;align-items:center;gap:8px;font-weight:800;font-size:12.5px;color:#c8f251;margin-bottom:6px} .duel .hd span{flex:1} .duel .hd button{min-height:30px;padding:2px 10px;font-size:12px;border-radius:99px;color:#cfe3d5;border:1px solid rgba(255,255,255,.25);background:transparent}" +
    ".duel .row{display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid rgba(255,255,255,.1)} .duel .row:first-of-type{border-top:0}" +
    ".duel .row b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14.5px} .duel .row i{font-style:normal;font-size:11.5px;color:#9db3a4}" +
    ".duel .row button{min-height:36px;padding:4px 14px;font-size:13px;border-radius:99px;background:#c8f251;border:0;color:#10130a;font-weight:800;flex:none}" +
    ".duel .none{color:#b9cabf;font-size:13px;line-height:1.5;padding:2px 0}" +
    ".duel .nk{display:flex;gap:6px;margin-top:4px} .duel .nk input{flex:1;min-width:0;min-height:40px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.35);color:#fff;font:inherit;font-size:15px;padding:6px 10px} .duel .nk button{min-height:40px;padding:4px 14px;border-radius:10px;background:#c8f251;border:0;color:#10130a;font-weight:800}" +
    ".duelm{position:fixed;inset:0;z-index:80;background:rgba(6,8,10,.78);display:flex;align-items:center;justify-content:center;padding:20px}" +
    ".duelm .bx{width:100%;max-width:320px;background:#fffdf7;color:#1c1c1c;border-radius:20px;padding:20px 18px 16px;text-align:center;box-shadow:0 18px 44px rgba(0,0,0,.55)}" +
    ".duelm h3{margin:0;font-size:19px;line-height:1.4;word-break:keep-all} .duelm p{margin:6px 0 0;font-size:13.5px;color:#666}" +
    ".duelm .bt{display:flex;gap:8px;margin-top:16px} .duelm .bt button{flex:1;min-height:50px;border-radius:12px;font:inherit;font-weight:800;font-size:15.5px;border:1px solid #d8d2c4;background:transparent;color:#444} .duelm .bt .y{background:#10130a;border-color:#10130a;color:#c8f251}";
  var styled = false, NICK = "hh-nick";
  function el(tag, cls, text){ var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function css(){ if (!styled){ var s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); styled = true; } }
  function rid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function getNick(){ try { return (localStorage.getItem(NICK) || "").trim(); } catch(e){ return ""; } }
  function setNick(n){ try { localStorage.setItem(NICK, n); } catch(e){} }

  function modal(title, sub, buttons){
    css(); var m = el("div", "duelm"), bx = el("div", "bx"), bt = el("div", "bt"); m.setAttribute("role", "dialog");
    bx.appendChild(el("h3", null, title)); if (sub) bx.appendChild(el("p", null, sub));
    buttons.forEach(function(b){ var x = el("button", b.yes ? "y" : null, b.text); x.type = "button"; x.addEventListener("click", function(){ close(); if (b.fn) b.fn(); }); bt.appendChild(x); });
    bx.appendChild(bt); m.appendChild(bx); document.body.appendChild(m);
    function close(){ m.remove(); } return {close:close, el:m};
  }

  // 한 판: 두 사람만 들어오는 채널
  function Match(App, id, me, opp, first, seed){
    var self = this, handlers = [], oppSeen = false, ready = false, left = false, closed = false;
    this.id = id; this.opp = opp; this.first = first; this.seed = seed; this.onReady = null; this.onLeft = null;
    var ch = App.rtChannel("hh-duel-" + id, me.id);
    function fireLeft(){ if (left || closed) return; left = true; if (self.onLeft) self.onLeft(); }
    ch.on("broadcast", {event:"m"}, function(msg){
      var p = msg && msg.payload; if (!p || p.from === me.id || closed) return;
      if (p.t === "hello"){ if (!ready){ ready = true; ch.send({type:"broadcast", event:"m", payload:{t:"hello", from:me.id}}); if (self.onReady) self.onReady(); } return; }
      if (p.t === "bye"){ fireLeft(); return; }
      handlers.forEach(function(h){ h(p.t, p.d || {}); });
    });
    ch.on("presence", {event:"sync"}, function(){
      var s = ch.presenceState() || {}, here = !!s[opp.id]; if (here) oppSeen = true; else if (oppSeen) fireLeft();
    });
    ch.subscribe(function(status){ if (status === "SUBSCRIBED"){ try { ch.track({id:me.id}); } catch(e){} ch.send({type:"broadcast", event:"m", payload:{t:"hello", from:me.id}}); } });
    this.send = function(t, d){ if (!closed) ch.send({type:"broadcast", event:"m", payload:{t:t, d:d || {}, from:me.id}}); };
    this.on = function(fn){ handlers.push(fn); };
    this.leave = function(){ if (closed) return; try { ch.send({type:"broadcast", event:"m", payload:{t:"bye", from:me.id}}); } catch(e){} closed = true; setTimeout(function(){ App.rtRemove(ch); }, 150); };
    window.addEventListener("pagehide", function(){ self.leave(); });
  }

  // 대기실: 같은 게임 화면에 있는 사람 목록 + 신청 주고받기
  function open(opt){
    css(); var App = window.App, game = opt.game, box = opt.box, me = {id:opt.id, nick:getNick() || opt.nick || ""}, ch = null, people = [], busy = false, ask = null, waitM = null, inM = null, closed = false;
    box.classList.add("duel");
    function draw(){
      box.textContent = "";
      if (!me.nick){
        box.appendChild(el("div", "hd", "다른 사람과 대결하기")); box.appendChild(el("div", "none", "닉네임을 정하면 지금 접속한 사람에게 대결을 신청할 수 있어요."));
        var nk = el("div", "nk"), inp = el("input"), ok = el("button", null, "확인"); inp.type = "text"; inp.maxLength = 10; inp.placeholder = "닉네임 (10자까지)"; ok.type = "button"; nk.appendChild(inp); nk.appendChild(ok); box.appendChild(nk);
        var go = function(){ var v = inp.value.trim(); if (!v) return; me.nick = v; setNick(v); join(); draw(); }; ok.addEventListener("click", go); inp.addEventListener("keydown", function(e){ if (e.key === "Enter") go(); });
        return;
      }
      var hd = el("div", "hd"), others = people.filter(function(p){ return p.id !== me.id; }), ed = el("button", null, me.nick + " ✎"); ed.type = "button";
      hd.appendChild(el("span", null, "지금 접속 중 · " + others.length + "명")); hd.appendChild(ed); box.appendChild(hd);
      ed.addEventListener("click", function(){ leaveLobby(); me.nick = ""; draw(); });
      if (!others.length){ box.appendChild(el("div", "none", opt.emptyText || "지금은 다른 사람이 없어요.")); return; }
      others.forEach(function(p){
        var r = el("div", "row"); r.appendChild(el("b", null, p.nick)); if (p.busy) r.appendChild(el("i", null, "대결 중"));
        else { var b = el("button", null, "대결 신청"); b.type = "button"; b.addEventListener("click", function(){ request(p); }); r.appendChild(b); }
        box.appendChild(r);
      });
    }
    function sync(){
      var s = (ch && ch.presenceState()) || {}; people = Object.keys(s).map(function(k){ var m = s[k] && s[k][s[k].length - 1]; return m ? {id:k, nick:String(m.nick || "?").slice(0, 10), busy:!!m.busy} : null; }).filter(Boolean);
      people.sort(function(a, b){ return a.nick < b.nick ? -1 : 1; }); draw();
    }
    function track(){ if (ch) try { ch.track({nick:me.nick, busy:busy}); } catch(e){} }
    function say(p){ if (ch) ch.send({type:"broadcast", event:"l", payload:p}); }
    function begin(id, opp, first, seed){
      busy = true; track(); ask = null; if (waitM){ waitM.close(); waitM = null; } if (inM){ inM.close(); inM = null; }
      opt.onMatch(new Match(App, id, me, opp, first, seed));
    }
    function request(p){
      if (busy || ask) return; ask = {id:rid(), to:p.id};
      say({t:"ask", to:p.id, mid:ask.id, from:{id:me.id, nick:me.nick}});
      var a = ask; waitM = modal(p.nick + " 님에게 신청했어요", "수락을 기다리는 중…", [{text:"취소", fn:function(){ say({t:"cancel", to:p.id, mid:a.id}); ask = null; waitM = null; }}]);
      setTimeout(function(){ if (ask === a){ say({t:"cancel", to:p.id, mid:a.id}); ask = null; if (waitM){ waitM.close(); waitM = null; } modal("응답이 없어요", p.nick + " 님이 지금은 받지 못했어요.", [{text:"확인", yes:true}]); } }, 20000);
    }
    function onLobby(msg){
      var p = msg && msg.payload; if (!p || p.to !== me.id || closed) return;
      if (p.t === "ask"){
        if (busy || ask || inM){ say({t:"no", to:p.from.id, mid:p.mid, why:"busy"}); return; }
        var from = {id:p.from.id, nick:String(p.from.nick || "?").slice(0, 10)};
        inM = modal(from.nick + " 님이 대결을 신청했어요", opt.askText || "한 판 할까요?", [
          {text:"거절", fn:function(){ inM = null; say({t:"no", to:from.id, mid:p.mid}); }},
          {text:"수락", yes:true, fn:function(){ inM = null; var first = Math.random() < .5, seed = Math.floor(Math.random() * 2147483647); say({t:"yes", to:from.id, mid:p.mid, first:!first, seed:seed, from:{id:me.id, nick:me.nick}}); begin(p.mid, from, first, seed); }}]);
        inM.mid = p.mid; if (navigator.vibrate) try { navigator.vibrate([60, 60, 60]); } catch(e){}
        return;
      }
      if (p.t === "cancel"){ if (inM && inM.mid === p.mid){ inM.close(); inM = null; } return; }
      if (!ask || p.mid !== ask.id) return;
      if (p.t === "yes"){ var opp = {id:p.from.id, nick:String(p.from.nick || "?").slice(0, 10)}; begin(p.mid, opp, !!p.first, p.seed); return; }
      if (p.t === "no"){ ask = null; if (waitM){ waitM.close(); waitM = null; } modal(p.why === "busy" ? "지금은 다른 대결 중이에요" : "다음에 하자고 해요", null, [{text:"확인", yes:true}]); }
    }
    function join(){
      if (ch || closed || !me.nick || !App || !App.rtChannel) return;
      ch = App.rtChannel("hh-lobby-" + game, me.id);
      ch.on("presence", {event:"sync"}, sync); ch.on("broadcast", {event:"l"}, onLobby);
      ch.subscribe(function(status){ if (status === "SUBSCRIBED") track(); });
    }
    function leaveLobby(){ if (ch){ App.rtRemove(ch); ch = null; } people = []; }
    join(); draw();
    return {
      free:function(){ busy = false; track(); draw(); },      // 대결이 끝나 다시 신청을 받을 수 있다
      close:function(){ closed = true; leaveLobby(); },
      nick:function(){ return me.nick; }, count:function(){ return people.filter(function(p){ return p.id !== me.id; }).length; }
    };
  }
  window.HHDuel = {open:open, modal:modal};
})();
