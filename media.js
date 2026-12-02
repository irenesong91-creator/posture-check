// 사진 · 영상을 올리기 전에 휴대폰에서 줄인다 (수업 모드에서 쓴다. 수업 기록 화면에도 같은 코드가 있다)
(function(){
async function shrinkImage(file){
  if (window.App && App.unheic) file = await App.unheic(file);
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const s = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas");
      c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      c.toBlob(b => b ? res(b) : rej(new Error("사진을 처리하지 못했어요.")), "image/jpeg", 0.85);
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error("사진을 열 수 없어요.")); };
    im.src = url;
  });
}
// 영상을 720p · 약 2.5Mbps로 다시 녹화해 줄인다. 영상 길이만큼 시간이 걸리고 소리는 빠진다.
const SHRINK_OVER = 8 * 1024 * 1024, SHRINK_MAX_SEC = 180;
function shrinkVideo(file, onPct){
  return new Promise((resolve, reject) => {
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return reject(new Error("unsupported"));
    const mime = ["video/mp4;codecs=avc1.42E01E", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(t => MediaRecorder.isTypeSupported(t));
    if (!mime) return reject(new Error("unsupported"));
    const v = document.createElement("video"), url = URL.createObjectURL(file);
    v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = url;
    let rec = null, raf = 0, timer = 0, finished = false, failed = false;
    const stop = err => {
      if (finished) return; finished = true; cancelAnimationFrame(raf); clearTimeout(timer);
      try{ v.pause(); }catch(_){}
      if (err){ failed = true; try{ if (rec && rec.state !== "inactive") rec.stop(); }catch(_){} URL.revokeObjectURL(url); reject(err); }
      else { try{ rec.stop(); }catch(e){ URL.revokeObjectURL(url); reject(e); } }
    };
    v.onerror = () => stop(new Error("decode"));
    v.onloadedmetadata = () => {
      const dur = v.duration, vw = v.videoWidth, vh = v.videoHeight;
      if (!vw || !vh || !isFinite(dur) || dur > SHRINK_MAX_SEC) return stop(new Error("too long"));
      const k = Math.min(1, 720 / Math.min(vw, vh)), W = Math.round(vw * k / 2) * 2, H = Math.round(vh * k / 2) * 2;
      const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
      const chunks = [];
      try{ rec = new MediaRecorder(c.captureStream(30), {mimeType:mime, videoBitsPerSecond:2500000}); }catch(e){ return stop(e); }
      rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onerror = () => stop(new Error("record"));
      rec.onstop = () => { if (failed) return; URL.revokeObjectURL(url); if (chunks.length) resolve(new Blob(chunks, {type: mime.split(";")[0]})); else reject(new Error("empty")); };
      const draw = () => {
        if (finished) return;
        g.drawImage(v, 0, 0, W, H); if (onPct) onPct(Math.min(99, Math.round(v.currentTime / dur * 100)));
        raf = requestAnimationFrame(draw);
      };
      v.onended = () => { g.drawImage(v, 0, 0, W, H); stop(); };
      timer = setTimeout(() => stop(new Error("timeout")), (dur * 3 + 20) * 1000);     // 화면이 꺼져 멈춘 경우
      v.play().then(() => { rec.start(1000); draw(); }, e => stop(e));
    };
  });
}

window.HHMedia = {shrinkImage:shrinkImage, shrinkVideo:shrinkVideo, SHRINK_OVER:SHRINK_OVER, MEDIA_MAX:6, VIDEO_MAX:50 * 1024 * 1024};
})();
