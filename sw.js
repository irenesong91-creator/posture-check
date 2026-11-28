// 알림을 받아 띄우고, 누르면 해당 화면을 연다. 파일을 캐시에 저장하지 않으므로 화면은 항상 최신 것을 받는다.
self.addEventListener("install", function(){ self.skipWaiting(); });
self.addEventListener("activate", function(e){ e.waitUntil(self.clients.claim()); });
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
