// 알림을 받아 띄우고, 누르면 해당 화면을 연다. 화면과 기능 파일은 저장하지 않아 항상 최신 것을 받고, 잘 바뀌지 않는 큰 부품만 기기에 저장해 다음부터 바로 뜨게 한다.
var STATIC = "hh-static-v1";                          // 큰 부품(3D 엔진 · 인체 모델 · 사진 변환기)만 기기에 저장한다. 바꾸면 이름의 숫자를 올린다.
self.addEventListener("install", function(){ self.skipWaiting(); });
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){ return Promise.all(keys.filter(function(k){ return k.indexOf("hh-static-") === 0 && k !== STATIC; }).map(function(k){ return caches.delete(k); })); })
    .then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch", function(e){
  var req = e.request; if (req.method !== "GET") return;
  var u = new URL(req.url); if (u.origin !== self.location.origin) return;
  var path = u.pathname.slice(new URL(self.registration.scope).pathname.length);
  if (!/^(vendor\/(three\.|jsm\/|heic-to\.js)|models\/)/.test(path)) return;           // 화면(html)과 app.js 등은 항상 새로 받는다
  e.respondWith(caches.open(STATIC).then(function(c){
    return c.match(u.pathname).then(function(hit){
      return hit || fetch(req).then(function(res){ if (res && res.ok && res.type === "basic") c.put(u.pathname, res.clone()); return res; });
    });
  }));
});
self.addEventListener("push", function(e){
  var d = {};
  try{ d = e.data ? e.data.json() : {}; }catch(_){}
  e.waitUntil(self.registration.showNotification(d.title || "HH", {
    body: d.body || "새 소식이 있어요.", icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: d.tag || undefined, data: {url: d.url || "./"}
  }));
});
self.addEventListener("notificationclick", function(e){
  e.notification.close();
  var url = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  if (url.indexOf(self.registration.scope) !== 0) url = self.registration.scope;      // 이 앱 밖 주소는 열지 않는다
  e.waitUntil(self.clients.matchAll({type:"window", includeUncontrolled:true}).then(function(list){
    for (var i = 0; i < list.length; i++){ if ("navigate" in list[i] && "focus" in list[i]) return list[i].navigate(url).then(function(c){ return c && c.focus(); }); }
    return self.clients.openWindow(url);
  }));
});
