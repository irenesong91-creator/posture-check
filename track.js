// 궤적 측정: 옆에서 찍은 영상에서 원판(누른 지점)을 따라가며 지나간 길을 선으로 그린다.
// 영상은 기기 안에서만 읽고 어디에도 올리지 않는다. 결과 사진만 호출한 쪽에 넘긴다.
(function(){
  "use strict";
  var CSS = "" +
    ".trk{position:fixed;inset:0;z-index:60;background:#0b0d10;color:#eef1f4;display:flex;flex-direction:column;font-family:inherit}" +
    ".trk .hd{display:flex;align-items:center;gap:10px;padding:12px 14px;flex:none}" +
    ".trk .hd b{flex:1;font-size:17px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".trk .hd button{flex:none;width:44px;min-height:44px;padding:0;font-size:18px;color:#8b94a1}" +
    ".trk .bd{flex:1;min-height:0;overflow:auto;padding:0 14px 20px}" +
    ".trk .cvw{position:relative;border:1px solid #262b33;border-radius:14px;overflow:hidden;background:#000;touch-action:none;display:flex;justify-content:center}" +
    ".trk canvas{display:block;max-width:100%;max-height:58vh;width:auto;height:auto}" +
    ".trk .hint{font-size:13.5px;line-height:1.55;color:#c8f251;font-weight:700;margin:10px 2px 6px}" +
    ".trk .sub{font-size:12.5px;line-height:1.55;color:#8b94a1;margin:6px 2px}" +
    ".trk label{display:flex;align-items:center;gap:10px;font-size:12.5px;color:#8b94a1;font-weight:700;margin-top:10px}" +
    ".trk label span{flex:none;width:64px} .trk input[type=range]{flex:1;min-height:36px;padding:0;accent-color:#c8f251;background:transparent;border:0}" +
    ".trk .row{display:flex;gap:8px;margin-top:12px} .trk .row button{flex:1}" +
    ".trk .bar{height:8px;border-radius:99px;background:#20252c;overflow:hidden;margin:14px 0 6px} .trk .bar i{display:block;height:100%;width:0;background:#c8f251}" +
    ".trk .stat{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}" +
    ".trk .stat div{background:#171a1f;border:1px solid #262b33;border-radius:12px;padding:10px 12px}" +
    ".trk .stat small{display:block;color:#8b94a1;font-size:11.5px;font-weight:700;margin-bottom:2px} .trk .stat b{font-size:19px;font-variant-numeric:tabular-nums}" +
    ".trk .hidden{display:none!important}";
  var styled = false;
  function el(tag, cls, text){ var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(text, primary){ var b = el("button", primary ? "primary" : null, text); b.type = "button"; return b; }

  var FPS = 15, MAX_SEC = 30, WORK = 360, PLATE_CM = 45;

  function seek(v, t){
    return new Promise(function(res){
      var done = false, fin = function(){ if (done) return; done = true; v.removeEventListener("seeked", fin); res(); };
      v.addEventListener("seeked", fin); setTimeout(fin, 2500);
      try { v.currentTime = t; } catch(e){ fin(); }
    });
  }
  function gray(ctx, w, h){
    var d = ctx.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
    for (var i = 0, j = 0; i < g.length; i++, j += 4) g[i] = d[j] * .299 + d[j + 1] * .587 + d[j + 2] * .114;
    return g;
  }
  // (cx, cy) 가운데의 S×S 조각을 평균 0으로 맞춰 꺼낸다
  function patch(g, w, h, cx, cy, S){
    var x0 = Math.round(cx - S / 2), y0 = Math.round(cy - S / 2); if (x0 < 0 || y0 < 0 || x0 + S > w || y0 + S > h) return null;
    var p = new Float32Array(S * S), sum = 0, k = 0;
    for (var y = 0; y < S; y++) for (var x = 0, o = (y0 + y) * w + x0; x < S; x++){ var v = g[o + x]; p[k++] = v; sum += v; }
    var m = sum / p.length, n = 0; for (k = 0; k < p.length; k++){ p[k] -= m; n += p[k] * p[k]; }
    return {p:p, n:Math.sqrt(n) || 1};
  }
  function ncc(g, w, h, cx, cy, S, T){
    var x0 = Math.round(cx - S / 2), y0 = Math.round(cy - S / 2); if (x0 < 0 || y0 < 0 || x0 + S > w || y0 + S > h) return -1;
    var sum = 0, sq = 0, dot = 0, k = 0, tp = T.p;
    for (var y = 0; y < S; y++) for (var x = 0, o = (y0 + y) * w + x0; x < S; x++){ var v = g[o + x]; sum += v; sq += v * v; dot += v * tp[k++]; }
    var n = sq - sum * sum / (S * S); return n <= 1e-6 ? -1 : dot / (Math.sqrt(n) * T.n);
  }
  function find(g, w, h, px, py, S, T, R){
    var best = -2, bx = px, by = py, x, y, s;
    for (y = -R; y <= R; y += 2) for (x = -R; x <= R; x += 2){ s = ncc(g, w, h, px + x, py + y, S, T); if (s > best){ best = s; bx = px + x; by = py + y; } }
    var cx = bx, cy = by;
    for (y = -1; y <= 1; y++) for (x = -1; x <= 1; x++){ s = ncc(g, w, h, cx + x, cy + y, S, T); if (s > best){ best = s; bx = cx + x; by = cy + y; } }
    return {x:bx, y:by, s:best};
  }

  function open(file, opt){
    opt = opt || {};
    if (!styled){ var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); styled = true; }
    var root = el("div", "trk"), hd = el("div", "hd"), bd = el("div", "bd"), x = btn("✕"); x.setAttribute("aria-label", "닫기");
    hd.appendChild(el("b", null, "궤적 측정" + (opt.name ? " · " + opt.name : ""))); hd.appendChild(x); root.appendChild(hd); root.appendChild(bd);
    var cvw = el("div", "cvw"), cv = el("canvas"), g = cv.getContext("2d"); cvw.appendChild(cv); bd.appendChild(cvw);
    var hint = el("div", "hint", "영상을 여는 중…"), sub = el("div", "sub"); bd.appendChild(hint); bd.appendChild(sub);
    var pick = el("div"), run = el("div", "hidden"), res = el("div", "hidden"); bd.appendChild(pick); bd.appendChild(run); bd.appendChild(res);
    // 1) 고르기
    var lt = el("label"), st0 = el("input"); lt.appendChild(el("span", null, "시작 위치")); st0.type = "range"; st0.min = 0; st0.max = 1000; st0.value = 0; lt.appendChild(st0);
    var lr = el("label"), sz = el("input"); lr.appendChild(el("span", null, "원 크기")); sz.type = "range"; sz.min = 3; sz.max = 30; sz.value = 10; lr.appendChild(sz);
    var go = btn("측정 시작", true); go.disabled = true; var r1 = el("div", "row"); r1.appendChild(go);
    pick.appendChild(lt); pick.appendChild(lr); pick.appendChild(r1);
    // 2) 추적 중
    var bar = el("div", "bar"), bi = el("i"); bar.appendChild(bi); var stop = btn("취소"), r2 = el("div", "row"); r2.appendChild(stop); run.appendChild(bar); run.appendChild(r2);
    // 3) 결과
    var stat = el("div", "stat"), sA = el("b"), sB = el("b"), dA = el("div"), dB = el("div");
    dA.appendChild(el("small", null, "좌우로 벗어난 폭")); dA.appendChild(sA); dB.appendChild(el("small", null, "위아래 이동")); dB.appendChild(sB); stat.appendChild(dA); stat.appendChild(dB);
    var save = btn(opt.saveLabel || "사진으로 저장", true), again = btn("다시 측정"), r3 = el("div", "row"); r3.appendChild(again); r3.appendChild(save);
    res.appendChild(stat); res.appendChild(r3);
    document.body.appendChild(root);

    var v = document.createElement("video"); v.muted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.preload = "auto";
    var url = URL.createObjectURL(file), closed = false, cancel = false, W = 0, H = 0, dur = 0, t0 = 0, pt = null, busy = false;
    function close(){ if (closed) return; closed = true; cancel = true; try { v.pause(); v.removeAttribute("src"); v.load(); } catch(e){} URL.revokeObjectURL(url); root.remove(); if (opt.onClose) opt.onClose(); }
    x.addEventListener("click", close);
    function rad(){ return Math.min(W, H) * (+sz.value) / 100; }               // 원 반지름 (영상 픽셀)
    function frame(){ g.drawImage(v, 0, 0, W, H); }
    function ring(){
      frame(); if (!pt) return;
      g.lineWidth = Math.max(3, W / 180); g.strokeStyle = "#c8f251"; g.beginPath(); g.arc(pt.x, pt.y, rad(), 0, 7); g.stroke();
      g.fillStyle = "#c8f251"; g.beginPath(); g.arc(pt.x, pt.y, Math.max(4, W / 140), 0, 7); g.fill();
    }
    function show(step){ pick.classList.toggle("hidden", step !== 1); run.classList.toggle("hidden", step !== 2); res.classList.toggle("hidden", step !== 3); }
    function step1(){
      show(1); hint.textContent = pt ? "원이 원판에 딱 맞게 크기를 맞춘 뒤 「측정 시작」을 눌러주세요." : "원판(바벨 끝) 가운데를 손가락으로 눌러주세요.";
      sub.textContent = "휴대폰을 세워 두고 정확히 옆에서 찍은 영상이어야 선이 바르게 나와요. 영상은 저장되지 않아요."; go.disabled = !pt; ring();
    }
    v.addEventListener("error", function(){ hint.textContent = "이 영상은 열 수 없어요. 다른 영상으로 해 주세요."; hint.style.color = "#f2675a"; });
    v.addEventListener("loadeddata", function(){
      W = v.videoWidth; H = v.videoHeight; if (!W || !H){ hint.textContent = "이 영상은 읽을 수 없어요."; return; }
      var k = Math.min(1, 1280 / Math.max(W, H)); W = Math.round(W * k); H = Math.round(H * k); cv.width = W; cv.height = H;
      dur = isFinite(v.duration) && v.duration > 0 ? v.duration : 0;
      seek(v, 0.01).then(function(){ if (!closed) step1(); });
    }, {once:true});
    v.src = url; v.load();

    st0.addEventListener("input", function(){ if (busy || !dur) return; t0 = dur * (+st0.value) / 1000 * .95; busy = true; seek(v, t0).then(function(){ busy = false; if (!closed) ring(); }); });
    sz.addEventListener("input", function(){ ring(); });
    function toPt(e){ var r = cv.getBoundingClientRect(); return {x:(e.clientX - r.left) / r.width * W, y:(e.clientY - r.top) / r.height * H}; }
    var down = false;
    cv.addEventListener("pointerdown", function(e){ if (pick.classList.contains("hidden") || !W) return; down = true; pt = toPt(e); step1(); try { cv.setPointerCapture(e.pointerId); } catch(z){} });
    cv.addEventListener("pointermove", function(e){ if (down && !pick.classList.contains("hidden")){ pt = toPt(e); ring(); } });
    ["pointerup", "pointercancel"].forEach(function(n){ cv.addEventListener(n, function(){ down = false; }); });

    var path = [], lost = 0;
    go.addEventListener("click", function(){
      if (!pt) return; cancel = false; show(2); hint.textContent = "바벨을 따라가는 중… 0%"; sub.textContent = "화면을 켜 둔 채로 잠깐 기다려 주세요.";
      var k = Math.min(1, WORK / Math.max(W, H)), w = Math.max(8, Math.round(W * k)), h = Math.max(8, Math.round(H * k));
      var wc = document.createElement("canvas"); wc.width = w; wc.height = h; var wg = wc.getContext("2d", {willReadFrequently:true});
      var r = rad() * k, S = Math.max(12, Math.min(56, Math.round(r * 1.8))), R = Math.max(12, Math.round(r * 1.5));
      var end = dur ? Math.min(dur - .03, t0 + MAX_SEC) : t0 + MAX_SEC, n = Math.max(1, Math.floor((end - t0) * FPS)), i = 0, T = null, T2 = null, px = pt.x * k, py = pt.y * k, vx = 0, vy = 0;
      path = []; lost = 0;
      var tick = function(){
        if (cancel || closed) return;
        if (i > n) return finish(k);
        seek(v, t0 + i / FPS).then(function(){
          if (cancel || closed) return;
          wg.drawImage(v, 0, 0, w, h); var gr = gray(wg, w, h);
          if (!T){ T = patch(gr, w, h, px, py, S); if (!T){ step1(); hint.textContent = "원판이 화면 가장자리에 너무 가까워요. 원을 조금 작게 하거나 다른 지점을 눌러주세요."; return; } path.push({x:px, y:py}); }
          else {
            // 직전 속도만큼 앞선 자리에서 찾는다. 처음 모습(T)과 최근 모습(T2) 중 더 잘 맞는 쪽을 쓴다 (원판이 돌거나 밝기가 바뀌어도 따라가게)
            var gx = Math.round(px + vx), gy = Math.round(py + vy), f = find(gr, w, h, gx, gy, S, T, R), f2 = T2 ? find(gr, w, h, gx, gy, S, T2, R) : null;
            if (f2 && f2.s > f.s + .05) f = f2;
            if (f.s >= .35){ vx = (f.x - px) * .7; vy = (f.y - py) * .7; px = f.x; py = f.y; if (f.s >= .55){ var np = patch(gr, w, h, px, py, S); if (np) T2 = np; } }
            else { lost++; vx = vy = 0; }
            path.push({x:px, y:py});
          }
          i++; var pct = Math.round(i / (n + 1) * 100); bi.style.width = pct + "%"; hint.textContent = "바벨을 따라가는 중… " + pct + "%";
          // 진행 모습을 보여 준다
          frame(); drawPath(k, false);
          setTimeout(tick, 0);
        });
      };
      tick();
    });
    stop.addEventListener("click", function(){ cancel = true; seek(v, t0).then(function(){ if (!closed) step1(); }); });
    again.addEventListener("click", function(){ pt = null; seek(v, t0).then(function(){ if (!closed) step1(); }); });

    function smooth(p){ return p.map(function(q, i){ var a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; return {x:(a.x + q.x + b.x) / 3, y:(a.y + q.y + b.y) / 3}; }); }
    function drawPath(k, final){
      if (path.length < 2) return; var p = smooth(path), lw = Math.max(4, W / 130);
      if (final){ g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(0, 0, W, H);
        g.setLineDash([lw * 2.5, lw * 2.5]); g.lineWidth = lw * .6; g.strokeStyle = "rgba(255,255,255,.75)"; g.beginPath(); g.moveTo(p[0].x / k, 0); g.lineTo(p[0].x / k, H); g.stroke(); g.setLineDash([]); }
      g.lineJoin = g.lineCap = "round";
      g.lineWidth = lw * 2.2; g.strokeStyle = "rgba(0,0,0,.55)"; g.beginPath(); p.forEach(function(q, i){ if (i) g.lineTo(q.x / k, q.y / k); else g.moveTo(q.x / k, q.y / k); }); g.stroke();
      g.lineWidth = lw; g.strokeStyle = "#c8f251"; g.beginPath(); p.forEach(function(q, i){ if (i) g.lineTo(q.x / k, q.y / k); else g.moveTo(q.x / k, q.y / k); }); g.stroke();
      var a = p[0], b = p[p.length - 1];
      g.fillStyle = "#fff"; g.beginPath(); g.arc(a.x / k, a.y / k, lw * 1.5, 0, 7); g.fill();
      g.fillStyle = "#f5b84a"; g.beginPath(); g.arc(b.x / k, b.y / k, lw * 1.5, 0, 7); g.fill();
    }
    function finish(k){
      if (path.length < 3){ step1(); hint.textContent = "영상이 너무 짧아요. 시작 위치를 앞으로 옮겨 주세요."; return; }
      seek(v, t0).then(function(){
        if (closed) return;
        var p = smooth(path), xs = p.map(function(q){ return q.x; }), ys = p.map(function(q){ return q.y; });
        var cm = PLATE_CM / (2 * rad() * k), sway = (Math.max.apply(null, xs) - Math.min.apply(null, xs)) * cm, lift = (Math.max.apply(null, ys) - Math.min.apply(null, ys)) * cm;
        frame(); drawPath(k, true);
        // 사진 아래에 요약을 적어 둔다
        var fs = Math.max(18, Math.round(W / 26)), pad = fs * .7, d = new Date(), line1 = (opt.name ? opt.name + " · " : "") + "궤적 측정 " + (d.getMonth() + 1) + "/" + d.getDate(), line2 = "좌우 " + sway.toFixed(1) + "cm · 위아래 " + Math.round(lift) + "cm";
        g.fillStyle = "rgba(0,0,0,.62)"; g.fillRect(0, H - fs * 2.9 - pad, W, fs * 2.9 + pad);
        g.textBaseline = "top"; g.textAlign = "left"; g.fillStyle = "#fff"; g.font = "700 " + Math.round(fs * .78) + "px sans-serif"; g.fillText(line1, pad, H - fs * 2.9);
        g.fillStyle = "#c8f251"; g.font = "800 " + fs + "px sans-serif"; g.fillText(line2, pad, H - fs * 1.75);
        sA.textContent = sway.toFixed(1) + " cm"; sB.textContent = Math.round(lift) + " cm";
        var weak = lost > path.length * .25;
        hint.textContent = weak ? "중간에 원판을 놓친 구간이 있어요. 원 크기를 다시 맞춰 측정해 보세요." : "흰 점에서 시작해 주황 점에서 끝났어요. 점선이 수직 기준이에요."; hint.style.color = weak ? "#f5b84a" : "";
        sub.textContent = "길이는 원판 지름 45cm를 기준으로 어림한 값이에요. 선 모양을 보는 용도로 써 주세요."; show(3);
        root.__result = {sway:sway, lift:lift, points:path.length, lost:lost};
      });
    }
    save.addEventListener("click", function(){
      save.disabled = true;
      cv.toBlob(function(b){
        if (!b){ save.disabled = false; hint.textContent = "사진을 만들지 못했어요. 다시 눌러주세요."; return; }
        var f; try { f = new File([b], "track-" + Date.now() + ".jpg", {type:"image/jpeg"}); } catch(e){ f = b; f.name = "track.jpg"; }
        var done = opt.onSave ? opt.onSave(f, root.__result) : null; close(); return done;
      }, "image/jpeg", .88);
    });
    return {close:close, el:root};
  }
  window.HHTrack = {open:open};
})();
