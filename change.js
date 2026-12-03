// 「내 몸의 변화」 카드: 선생님이 골라 보낸 자세 · 운동 궤적 비교를 그린다 (회원 화면과 선생님 미리보기가 같이 쓴다)
(function(){
  "use strict";
  var CSS = "" +
    ".chg h4{font-size:12.5px;color:var(--muted);margin:14px 0 6px;font-weight:800} .chg h4:first-child{margin-top:0}" +
    ".chg .duo{display:grid;grid-template-columns:1fr 1fr;gap:1px;background:var(--line);border:1px solid var(--line);border-radius:12px;overflow:hidden}" +
    ".chg .duo.one{grid-template-columns:1fr}" +
    ".chg .duo a{position:relative;display:block;background:#0b0d10;aspect-ratio:3/4;overflow:hidden}" +
    ".chg .duo img{width:100%;height:100%;object-fit:cover;display:block}" +
    ".chg .duo .tg{position:absolute;top:6px;left:6px;background:rgba(0,0,0,.66);border-radius:99px;padding:3px 9px;font-size:11.5px;font-weight:700;color:#fff;max-width:calc(100% - 12px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".chg .duo a:last-child .tg{color:var(--accent)} .chg .duo .ph{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:var(--muted);font-size:12px}" +
    ".chg .rw{display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px solid var(--line);font-size:14px;font-variant-numeric:tabular-nums}" +
    ".chg .rws .rw:first-child{border-top:0} .chg .rws{margin-top:4px}" +
    ".chg .rw span{flex:1;min-width:0} .chg .rw i{font-style:normal;color:var(--muted)} .chg .rw b{color:var(--accent)}" +
    ".chg .rw em{font-style:normal;font-size:11px;font-weight:800;color:#10130a;background:#5ad28c;border-radius:99px;padding:2px 8px;flex:none}" +
    ".chg .say{border-left:3px solid #f5b84a;padding:2px 0 2px 11px;font-size:14.5px;line-height:1.6;margin-top:14px;white-space:pre-wrap;overflow-wrap:anywhere}" +
    ".chg .say small{display:block;color:#f5b84a;font-weight:800;font-size:11.5px;margin-bottom:2px}" +
    ".chg .mh{background:linear-gradient(160deg,#1c2412,rgba(18,21,26,0) 70%);border:1px solid #3a4a26;border-radius:14px;padding:14px;margin-bottom:4px}" +
    ".chg .mh small{display:block;color:var(--accent);font-weight:800;font-size:12.5px} .chg .mh b{display:block;font-size:20px;line-height:1.35;margin-top:4px;white-space:pre-wrap;overflow-wrap:anywhere}" +
    ".chg .mg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px} .chg .mg div{background:rgba(0,0,0,.28);border-radius:12px;padding:9px 10px;min-width:0}" +
    ".chg .mg small{color:var(--muted);font-size:10.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .chg .mg b{font-size:17px;margin-top:1px;white-space:nowrap}" +
    ".chg .gb{margin-bottom:9px} .chg .gb .tp{display:flex;align-items:baseline;gap:8px;font-size:13.5px;font-variant-numeric:tabular-nums} .chg .gb .tp span{flex:1} .chg .gb .tp i{font-style:normal;color:var(--muted);font-size:12px} .chg .gb .tp b{font-size:17px;min-width:48px;text-align:right}" +
    ".chg .gb .tr{height:7px;border-radius:99px;background:#20252c;overflow:hidden;margin-top:4px} .chg .gb .tr u{display:block;height:100%;border-radius:99px;background:var(--accent)}" +
    ".chg.mo .mh{padding:11px 13px} .chg.mo .mh b{font-size:18px;margin-top:2px} .chg.mo h4{margin:11px 0 5px} .chg.mo .gb{margin-bottom:6px} .chg.mo .gb .tp{font-size:13px} .chg.mo .gb .tp b{font-size:15px} .chg.mo .gb .tr{height:5px;margin-top:3px}" +
    ".chg.mo .rw{padding:5px 0;font-size:13.5px} .chg.mo .rw em{font-size:10.5px;padding:1px 7px} .chg.mo .rws{margin-top:0} .chg.mo .say{margin-top:11px;font-size:13.5px;line-height:1.5} .chg.mo .ft{margin-top:10px}" +
    ".chg.mo .pairs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px} .chg.mo .pairs.one{grid-template-columns:minmax(0,220px);justify-content:center} .chg.mo .pairs h4{margin:0 0 4px} .chg.mo .pairs .tg{font-size:10px;padding:2px 6px;top:4px;left:4px}" +
    ".chg .ft{display:flex;justify-content:space-between;gap:8px;color:var(--muted);font-size:11px;font-weight:700;margin-top:14px}" +
    ".ltr{position:fixed;inset:0;z-index:70;background:rgba(6,7,9,.9);display:flex;align-items:center;justify-content:center;padding:18px;overflow:hidden}" +
    ".ltr .env{position:relative;width:min(300px,78vw);aspect-ratio:3/2;animation:ltrFly 1.25s cubic-bezier(.2,.8,.25,1) both}" +
    ".ltr .env .bk{position:absolute;inset:0;background:#e9dcc3;border-radius:10px;box-shadow:0 18px 40px rgba(0,0,0,.5)}" +
    ".ltr .env .fr{position:absolute;inset:0;border-radius:10px;background:linear-gradient(to top right,#f3e8d2 49.5%,transparent 50%) left bottom/50.5% 100% no-repeat,linear-gradient(to top left,#efe2c8 49.5%,transparent 50%) right bottom/50.5% 100% no-repeat;z-index:3}" +
    ".ltr .env .fl{position:absolute;left:0;right:0;top:0;height:58%;background:#dccdb0;clip-path:polygon(0 0,100% 0,50% 100%);transform-origin:top;z-index:4;animation:ltrFlap .6s 1.3s ease-in both}" +
    ".ltr .env .seal{position:absolute;left:50%;top:52%;width:38px;height:38px;margin:-19px;border-radius:50%;background:#c8f251;color:#10130a;font-weight:900;font-size:13px;display:flex;align-items:center;justify-content:center;z-index:5;animation:ltrSeal .3s 1.2s ease-in both}" +
    ".ltr .env .pp{position:absolute;left:7%;right:7%;top:8%;bottom:8%;background:#fffdf7;border-radius:6px;z-index:2;animation:ltrPeek .7s 1.8s ease-out both}" +
    ".ltr.open .env{animation:ltrGone .45s ease-in both}" +
    ".ltr .paper{position:absolute;left:50%;top:50%;width:min(340px,88vw);transform:translate(-50%,-50%) scale(.6);opacity:0;background:#fffdf7;color:#2a2620;border-radius:14px;padding:26px 22px 20px;box-shadow:0 20px 50px rgba(0,0,0,.55);pointer-events:none;" +
      "background-image:repeating-linear-gradient(to bottom,transparent 0,transparent 31px,rgba(120,100,70,.14) 31px,rgba(120,100,70,.14) 32px);background-position:0 20px}" +
    ".ltr.open .paper{animation:ltrUnfold .7s .25s cubic-bezier(.2,.9,.3,1.1) both;pointer-events:auto}" +
    ".ltr .paper p{margin:0;font-size:15.5px;line-height:32px;word-break:keep-all;opacity:0}" +
    ".ltr.open .paper p{animation:ltrLine .6s both} .ltr.open .paper p:nth-child(1){animation-delay:.9s} .ltr.open .paper p:nth-child(2){animation-delay:1.5s} .ltr.open .paper p:nth-child(3){animation-delay:2.1s} .ltr.open .paper p:nth-child(4){animation-delay:2.7s}" +
    ".ltr .paper .sg{text-align:right;font-weight:800;font-size:14px;line-height:32px;opacity:0} .ltr.open .paper .sg{animation:ltrLine .6s 3.2s both}" +
    ".ltr .paper button{display:block;width:100%;margin-top:14px;min-height:50px;border-radius:12px;border:0;background:#10130a;color:#c8f251;font:inherit;font-weight:800;font-size:15.5px;opacity:0} .ltr.open .paper button{animation:ltrLine .6s 3.6s both}" +
    ".ltr .skip{position:absolute;right:14px;top:14px;background:transparent;border:0;color:#8b94a1;font:inherit;font-size:13px;font-weight:700;min-height:40px;padding:6px 10px}" +
    ".ltr .sheet{position:absolute;inset:0;background:var(--bg,#0e1013);overflow:auto;padding:16px 14px 28px;animation:ltrLine .35s both}" +
    ".ltr .sheet .in{max-width:560px;margin:0 auto} .ltr .sheet .top{display:flex;align-items:center;gap:8px;margin-bottom:12px} .ltr .sheet .top b{flex:1;font-size:17px;color:var(--text,#eef1f4)}" +
    ".ltr .sheet .bx{background:var(--panel,#171a1f);border:1px solid var(--line,#262b33);border-radius:16px;padding:14px;color:var(--text,#eef1f4)}" +
    "@keyframes ltrFly{0%{transform:translate(70vw,-70vh) rotate(38deg) scale(.5);opacity:0}55%{opacity:1}75%{transform:translate(-8px,10px) rotate(-5deg) scale(1.03)}100%{transform:none}}" +
    "@keyframes ltrFlap{to{transform:rotateX(180deg);background:#cdbd9f;z-index:1}}" +
    "@keyframes ltrSeal{to{transform:scale(0);opacity:0}}" +
    "@keyframes ltrPeek{to{transform:translateY(-46%)}}" +
    "@keyframes ltrGone{to{transform:translateY(60vh) scale(.8);opacity:0}}" +
    "@keyframes ltrUnfold{0%{transform:translate(-50%,-70%) scale(.5) rotateX(60deg);opacity:0}100%{transform:translate(-50%,-50%) scale(1);opacity:1}}" +
    "@keyframes ltrLine{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}" +
    "@media (prefers-reduced-motion:reduce){.ltr *{animation-duration:.01s!important;animation-delay:0s!important}}";
  var styled = false, VN = {front:"정면", left:"좌측", right:"우측"};
  function el(tag, cls, text){ var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function md(d){ var p = String(d || "").slice(0, 10).split("-"); return p.length === 3 ? (+p[1]) + "/" + (+p[2]) : ""; }
  function deg(v){ return (Math.round(Math.abs(v) * 10) / 10).toFixed(1) + "°"; }
  function shot(x, label, urls){
    var a = el("a"); a.target = "_blank"; a.rel = "noopener"; var u = urls[x.p];
    if (u){ a.href = u; var im = document.createElement("img"); im.src = u; im.alt = label + " 사진"; im.loading = "lazy"; a.appendChild(im); } else a.appendChild(el("div", "ph", "사진을 불러오지 못했어요"));
    a.appendChild(el("span", "tg", label)); return a;
  }
  function css(){ if (!styled){ var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); styled = true; } }
  function row(box, name, a, b, fmt, lessIsBetter){
    var r = el("div", "rw"); r.appendChild(el("span", null, name));
    if (a != null){ r.appendChild(el("i", null, fmt(a))); r.appendChild(document.createTextNode("→")); }
    r.appendChild(el("b", null, fmt(b)));
    if (a != null && lessIsBetter === true && Math.abs(a) - Math.abs(b) >= .3) r.appendChild(el("em", null, "좋아짐"));
    if (a != null && lessIsBetter === "up" && b - a >= .1) r.appendChild(el("em", null, "늘었어요"));
    if (a != null && lessIsBetter === "down" && a - b >= .1) r.appendChild(el("em", null, "줄었어요"));
    box.appendChild(r);
  }
  // card.data = {posture:{view, a, b}, track:{a, b}, note}  (a는 없을 수 있다 = 한 장만)
  function draw(box, d){
    css(); box.textContent = ""; box.classList.add("chg"); d = d || {}; box.classList.toggle("mo", d.type === "month");
    var P = d.posture && d.posture.b ? d.posture : null, T = d.track && d.track.b ? d.track : null;
    var pp = [], tp = []; if (P){ if (P.a) pp.push(P.a.p); pp.push(P.b.p); } if (T){ if (T.a) tp.push(T.a.p); tp.push(T.b.p); }
    var A = window.App;
    return Promise.all([pp.length ? A.signPhotos(pp.filter(Boolean)).then(null, function(){ return {}; }) : {}, tp.length ? A.signMedia(tp.filter(Boolean)).then(null, function(){ return {}; }) : {}]).then(function(u){
      box.textContent = "";
      if (d.type === "month"){                       // 이달의 변화: 목표 · 횟수 · 중량 · 인바디
        var mh = el("div", "mh"), mo = String(d.month || "").split("-"), st = d.stats || {};
        mh.appendChild(el("small", null, mo[0] + "년 " + (+mo[1]) + "월" + (d.mname ? " · " + d.mname + " 님" : ""))); if ((d.goal || "").trim()) mh.appendChild(el("b", null, d.goal.trim()));
        box.appendChild(mh);
        // 꾸준함: 수업 출석 · 개인운동 · 식단 칼로리
        box.appendChild(el("h4", null, "꾸준함"));
        var bar = function(name, done, goal, unit){
          var b = el("div", "gb"), tp = el("div", "tp"); tp.appendChild(el("span", null, name));
          if (goal){ var pct = Math.min(100, Math.round(done / goal * 100)); tp.appendChild(el("i", null, done + " / " + goal + unit)); tp.appendChild(el("b", null, pct + "%")); var tr = el("div", "tr"), u = el("u"); u.style.width = pct + "%"; if (pct < 50) u.style.background = "#f2675a"; else if (pct < 80) u.style.background = "#f5b84a"; tr.appendChild(u); b.appendChild(tp); b.appendChild(tr); }
          else { tp.appendChild(el("b", null, (done || 0) + unit)); b.appendChild(tp); }
          box.appendChild(b);
        };
        bar("수업 출석", st.lessons || 0, st.lessonGoal, "회"); bar("개인운동", st.self || 0, st.selfGoal, "회"); if (st.kcalHit != null && st.kcalDays) bar("식단 칼로리 맞춘 날", st.kcalHit, st.kcalDays, "일");
        // 중량: 처음 → 최근
        var lf = Array.isArray(d.lifts) && d.lifts.length ? d.lifts : (st.lift && st.lift.n ? [{n:st.lift.n, gain:st.lift.kg}] : []);
        if (lf.length){ box.appendChild(el("h4", null, "중량")); var rl = el("div", "rws");
          lf.forEach(function(x){ var r = el("div", "rw"), g = x.gain != null ? x.gain : Math.round((x.b - x.a) * 10) / 10; r.appendChild(el("span", null, x.n)); if (x.a != null){ r.appendChild(el("i", null, x.a + "kg")); r.appendChild(document.createTextNode("→")); r.appendChild(el("b", null, x.b + "kg")); }
            var e = el("b", null, g > 0 ? "+" + g : g < 0 ? String(g) : "유지"); e.style.color = g > 0 ? "#5ad28c" : g < 0 ? "#f2675a" : "var(--muted)"; e.style.minWidth = "44px"; e.style.textAlign = "right"; r.appendChild(e); rl.appendChild(r); });
          box.appendChild(rl); }
        var ib = d.inbody;
        if (ib && ib.b){
          box.appendChild(el("h4", null, "인바디" + (ib.a ? " · " + md(ib.a.d) + " → " + md(ib.b.d) : " · " + md(ib.b.d)))); var ri = el("div", "rws"), ia = ib.a || {};
          [["smm", "골격근량", "kg", "up"], ["fat_pct", "체지방률", "%", "down"], ["fat_mass", "체지방량", "kg", "down"]].forEach(function(k){
            if (typeof ib.b[k[0]] === "number") row(ri, k[1], typeof ia[k[0]] === "number" ? ia[k[0]] : null, ib.b[k[0]], function(v){ return (Math.round(v * 10) / 10).toFixed(1) + k[2]; }, k[3]); });
          if (ri.children.length) box.appendChild(ri);
        }
      }
      var host = box;      // 월 카드에서는 자세 · 궤적 사진을 작게 한 줄에 놓는다
      if (d.type === "month" && (P || T)){ host = el("div", "pairs" + (P && T ? "" : " one")); box.appendChild(host); }
      var slot = function(){ if (host === box) return box; var c = el("div"); host.appendChild(c); return c; };
      if (P){
        var box0 = box; box = slot();
        box.appendChild(el("h4", null, "자세 · " + (VN[P.view] || "")));
        var duo = el("div", "duo" + (P.a ? "" : " one")); if (P.a) duo.appendChild(shot(P.a, md(P.a.d), u[0])); duo.appendChild(shot(P.b, md(P.b.d), u[0])); box.appendChild(duo);
        var rs = el("div", "rws"), ma = (P.a && P.a.m) || {}, mb = P.b.m || {};
        [["shoulder", "어깨 기울기"], ["pelvis", "골반 기울기"], ["head", "거북목"]].forEach(function(k){ if (typeof mb[k[0]] === "number") row(rs, k[1], typeof ma[k[0]] === "number" ? ma[k[0]] : null, mb[k[0]], deg, true); });
        if (rs.children.length) box.appendChild(rs);
        box = box0;
      }
      if (T){
        var box1 = box; box = slot();
        box.appendChild(el("h4", null, "운동 궤적" + (T.b.n ? " · " + T.b.n : "")));
        var duo2 = el("div", "duo" + (T.a ? "" : " one")); if (T.a) duo2.appendChild(shot(T.a, md(T.a.d) + (T.a.n && T.a.n !== T.b.n ? " " + T.a.n : ""), u[1])); duo2.appendChild(shot(T.b, md(T.b.d), u[1])); box.appendChild(duo2);
        if (typeof T.b.sway === "number"){ var rs2 = el("div", "rws"); row(rs2, host === box1 ? "좌우로 벗어난 폭" : "좌우 폭", T.a && typeof T.a.sway === "number" ? T.a.sway : null, T.b.sway, function(v){ return v.toFixed(1) + "cm"; }, true); box.appendChild(rs2); }
        box = box1;
      }
      if ((d.note || "").trim()){ var s = el("div", "say"); s.appendChild(el("small", null, "선생님 한마디")); s.appendChild(document.createTextNode(d.note.trim())); box.appendChild(s); }
      if (d.type === "month"){ var ft = el("div", "ft"); ft.appendChild(el("span", null, "HH · Healthy Mind, Happy Workout")); box.appendChild(ft); }
    });
  }
  // 편지: 봉투가 날아와 열리고, 편지지가 펴진 뒤 「내용 보기」를 누르면 카드가 나온다
  var LINES = ["많이 부족하지만 함께해주셔서 항상 감사합니다.", "운동하시면서 쌓인 데이터를 보내드립니다.", "앞으로도 회원님의 건강에 도움을 드릴 수 있도록 최선을 다하겠습니다.", "감사합니다."];
  function letter(d, opt){
    css(); opt = opt || {}; d = d || {};
    var root = el("div", "ltr"), env = el("div", "env"), paper = el("div", "paper"), skip = el("button", "skip", "건너뛰기"); skip.type = "button";
    ["bk", "pp", "fr", "fl"].forEach(function(c){ env.appendChild(el("div", c)); }); env.appendChild(el("div", "seal", "HH"));
    LINES.forEach(function(t){ paper.appendChild(el("p", null, t)); });
    paper.appendChild(el("div", "sg", (d.trainer || "").trim() ? "— " + d.trainer.trim() + " 트레이너 드림" : "— 선생님 드림"));
    var go = el("button", null, "내용 보기"); go.type = "button"; paper.appendChild(go);
    root.appendChild(env); root.appendChild(paper); root.appendChild(skip); root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "선생님이 보낸 편지"); document.body.appendChild(root);
    var t = setTimeout(function(){ root.classList.add("open"); }, 2700), closed = false;
    function close(){ if (closed) return; closed = true; clearTimeout(t); root.remove(); if (opt.onClose) opt.onClose(); }
    function show(){
      clearTimeout(t); if (opt.onRead) opt.onRead(); root.textContent = "";
      var sh = el("div", "sheet"), inn = el("div", "in"), top = el("div", "top"), x = el("button", "ghost sm", "닫기"), bx = el("div", "bx"); x.type = "button";
      top.appendChild(el("b", null, "이달의 변화")); top.appendChild(x); inn.appendChild(top); inn.appendChild(bx); sh.appendChild(inn); root.appendChild(sh); root.style.padding = "0"; x.addEventListener("click", close); draw(bx, d);
    }
    go.addEventListener("click", show); skip.addEventListener("click", show);
    env.addEventListener("click", function(){ clearTimeout(t); root.classList.add("open"); });
    return {close:close, el:root};
  }
  window.HHChange = {draw:draw, md:md, VN:VN, letter:letter};
})();
