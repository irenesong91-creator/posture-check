// 홈 화면에 앱처럼 설치하도록 안내하는 띠. 이미 설치해서 연 경우와 닫은 뒤에는 나오지 않는다.
(function(){
  var KEY = "hh-install-hide";
  var standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  if (standalone) return;
  try{ if (localStorage.getItem(KEY)) return; }catch(e){}
  var member = /diet\.html$/.test(location.pathname), NAME = member ? "HH 회원" : "HH 트레이너", ICON = member ? "icons/m-icon-192.png" : "icons/icon-192.png";
  if (member && /[?&]m=/.test(location.search)) return;      // 트레이너가 회원 화면을 보는 중이면 회원 버전 설치를 권하지 않는다
  var ua = navigator.userAgent || "", ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  var inapp = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\//i.test(ua), deferred = null, bar = null;
  function build(text, btnText, onBtn){
    if (bar) bar.remove();
    bar = document.createElement("div");
    bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "앱 설치 안내");
    bar.style.cssText = "position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:60;background:#1d2127;border:1px solid #2f3540;border-radius:14px;padding:12px 12px 12px 14px;display:flex;align-items:center;gap:10px;box-shadow:0 8px 28px rgba(0,0,0,.5);color:#eef1f4;font-size:13.5px;line-height:1.45";
    var img = document.createElement("img"); img.src = ICON; img.alt = ""; img.style.cssText = "width:38px;height:38px;border-radius:9px;flex:none";
    var t = document.createElement("div"); t.style.cssText = "flex:1;min-width:0"; t.textContent = text;
    bar.appendChild(img); bar.appendChild(t);
    if (btnText){ var b = document.createElement("button"); b.type = "button"; b.textContent = btnText;
      b.style.cssText = "flex:none;background:#c8f251;color:#10130a;border:0;border-radius:10px;padding:9px 12px;font-weight:700;font-size:13.5px"; b.addEventListener("click", onBtn); bar.appendChild(b); }
    var x = document.createElement("button"); x.type = "button"; x.textContent = "✕"; x.setAttribute("aria-label", "설치 안내 닫기");
    x.style.cssText = "flex:none;background:transparent;color:#8b94a1;border:0;padding:8px 6px;font-size:15px";
    x.addEventListener("click", function(){ bar.remove(); try{ localStorage.setItem(KEY, "1"); }catch(e){} });
    bar.appendChild(x); document.body.appendChild(bar);
  }
  function ready(fn){ if (document.body) fn(); else document.addEventListener("DOMContentLoaded", fn); }
  if (inapp){
    ready(function(){ build(ios ? NAME + " 버전을 설치하려면 Safari에서 이 주소를 열어주세요. (오른쪽 아래 메뉴 → 다른 브라우저로 열기)" : NAME + " 버전을 설치하려면 Chrome에서 이 주소를 열어주세요. (오른쪽 위 ⋮ → 다른 브라우저로 열기)"); });
    return;
  }
  if (ios){ ready(function(){ build(NAME + " 버전 설치: 아래 공유 버튼(□↑) → ‘홈 화면에 추가’를 눌러주세요."); }); return; }
  window.addEventListener("beforeinstallprompt", function(e){
    e.preventDefault(); deferred = e;
    ready(function(){ build(NAME + " 버전을 홈 화면에 설치하면 앱처럼 바로 열 수 있어요.", "설치", function(){
      if (!deferred) return; deferred.prompt();
      deferred.userChoice.then(function(){ deferred = null; if (bar) bar.remove(); }, function(){});
    }); });
  });
  window.addEventListener("appinstalled", function(){ if (bar) bar.remove(); });
})();
