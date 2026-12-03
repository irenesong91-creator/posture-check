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
    ".chg .say small{display:block;color:#f5b84a;font-weight:800;font-size:11.5px;margin-bottom:2px}";
  var styled = false, VN = {front:"정면", left:"좌측", right:"우측"};
  function el(tag, cls, text){ var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function md(d){ var p = String(d || "").slice(0, 10).split("-"); return p.length === 3 ? (+p[1]) + "/" + (+p[2]) : ""; }
  function deg(v){ return (Math.round(Math.abs(v) * 10) / 10).toFixed(1) + "°"; }
  function shot(x, label, urls){
    var a = el("a"); a.target = "_blank"; a.rel = "noopener"; var u = urls[x.p];
    if (u){ a.href = u; var im = document.createElement("img"); im.src = u; im.alt = label + " 사진"; im.loading = "lazy"; a.appendChild(im); } else a.appendChild(el("div", "ph", "사진을 불러오지 못했어요"));
    a.appendChild(el("span", "tg", label)); return a;
  }
  function row(box, name, a, b, fmt, lessIsBetter){
    var r = el("div", "rw"); r.appendChild(el("span", null, name));
    if (a != null){ r.appendChild(el("i", null, fmt(a))); r.appendChild(document.createTextNode("→")); }
    r.appendChild(el("b", null, fmt(b)));
    if (a != null && lessIsBetter && Math.abs(a) - Math.abs(b) >= .3) r.appendChild(el("em", null, "좋아짐"));
    box.appendChild(r);
  }
  // card.data = {posture:{view, a, b}, track:{a, b}, note}  (a는 없을 수 있다 = 한 장만)
  function draw(box, d){
    if (!styled){ var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); styled = true; }
    box.textContent = ""; box.classList.add("chg"); d = d || {};
    var P = d.posture && d.posture.b ? d.posture : null, T = d.track && d.track.b ? d.track : null;
    var pp = [], tp = []; if (P){ if (P.a) pp.push(P.a.p); pp.push(P.b.p); } if (T){ if (T.a) tp.push(T.a.p); tp.push(T.b.p); }
    var A = window.App;
    return Promise.all([pp.length ? A.signPhotos(pp.filter(Boolean)).then(null, function(){ return {}; }) : {}, tp.length ? A.signMedia(tp.filter(Boolean)).then(null, function(){ return {}; }) : {}]).then(function(u){
      box.textContent = "";
      if (P){
        box.appendChild(el("h4", null, "자세 · " + (VN[P.view] || "")));
        var duo = el("div", "duo" + (P.a ? "" : " one")); if (P.a) duo.appendChild(shot(P.a, md(P.a.d), u[0])); duo.appendChild(shot(P.b, md(P.b.d), u[0])); box.appendChild(duo);
        var rs = el("div", "rws"), ma = (P.a && P.a.m) || {}, mb = P.b.m || {};
        [["shoulder", "어깨 기울기"], ["pelvis", "골반 기울기"], ["head", "거북목"]].forEach(function(k){ if (typeof mb[k[0]] === "number") row(rs, k[1], typeof ma[k[0]] === "number" ? ma[k[0]] : null, mb[k[0]], deg, true); });
        if (rs.children.length) box.appendChild(rs);
      }
      if (T){
        box.appendChild(el("h4", null, "운동 궤적" + (T.b.n ? " · " + T.b.n : "")));
        var duo2 = el("div", "duo" + (T.a ? "" : " one")); if (T.a) duo2.appendChild(shot(T.a, md(T.a.d) + (T.a.n && T.a.n !== T.b.n ? " " + T.a.n : ""), u[1])); duo2.appendChild(shot(T.b, md(T.b.d), u[1])); box.appendChild(duo2);
        if (typeof T.b.sway === "number"){ var rs2 = el("div", "rws"); row(rs2, "좌우로 벗어난 폭", T.a && typeof T.a.sway === "number" ? T.a.sway : null, T.b.sway, function(v){ return v.toFixed(1) + "cm"; }, true); box.appendChild(rs2); }
      }
      if ((d.note || "").trim()){ var s = el("div", "say"); s.appendChild(el("small", null, "선생님 한마디")); s.appendChild(document.createTextNode(d.note.trim())); box.appendChild(s); }
    });
  }
  window.HHChange = {draw:draw, md:md, VN:VN};
})();
