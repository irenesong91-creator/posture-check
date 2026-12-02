// HH 계단 게임 캐릭터 v2: 큰 머리 · 큰 눈의 2등신. 숨쉬기 · 깜빡임 · 머리 흔들림 애니메이션은 CSS(hhCharCss)로 넣는다.
var hhCharCss = [
  ".hh-bob{animation:hhBob 2.4s ease-in-out infinite;transform-origin:100px 220px}",
  ".hh-head{animation:hhTilt 4.8s ease-in-out infinite;transform-origin:100px 140px}",
  ".hh-blink{animation:hhBlink 4.2s infinite;transform-origin:100px 100px}",
  ".hh-sway{animation:hhSway 2.4s ease-in-out infinite;transform-origin:150px 70px}",
  ".hh-arm{animation:hhWave 2.4s ease-in-out infinite;transform-origin:134px 146px}",
  ".hh-tw{animation:hhTw 1.8s ease-in-out infinite;transform-box:fill-box;transform-origin:center}",
  ".hh-tw2{animation-delay:.6s}.hh-tw3{animation-delay:1.1s}",
  ".hh-tail{animation:hhTail .5s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:0% 100%}",
  ".hh-zz{animation:hhZz 2.8s ease-in infinite;transform-box:fill-box}",
  ".hh-drop{animation:hhDrop 2.2s ease-in infinite;transform-box:fill-box}",
  ".hh-slump{animation:hhSlump 3s ease-in-out infinite;transform-origin:100px 220px}",
  "@keyframes hhBob{0%,100%{transform:translateY(0) scaleY(1)}50%{transform:translateY(-3px) scaleY(1.012)}}",
  "@keyframes hhSlump{0%,100%{transform:translateY(0) scaleY(1)}50%{transform:translateY(1.5px) scaleY(.99)}}",
  "@keyframes hhTilt{0%,100%{transform:rotate(-1.5deg)}50%{transform:rotate(1.5deg)}}",
  "@keyframes hhBlink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.08)}}",
  "@keyframes hhSway{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(6deg)}}",
  "@keyframes hhWave{0%,100%{transform:rotate(0)}50%{transform:rotate(-7deg)}}",
  "@keyframes hhTw{0%,100%{transform:scale(.5);opacity:.35}50%{transform:scale(1.15);opacity:1}}",
  "@keyframes hhTail{from{transform:rotate(-14deg)}to{transform:rotate(18deg)}}",
  "@keyframes hhZz{0%{transform:translate(0,0);opacity:0}20%{opacity:.9}100%{transform:translate(10px,-22px);opacity:0}}",
  "@keyframes hhDrop{0%{transform:translateY(0);opacity:0}15%{opacity:1}100%{transform:translateY(18px);opacity:0}}",
  "@media (prefers-reduced-motion:reduce){.hh-bob,.hh-head,.hh-blink,.hh-sway,.hh-arm,.hh-tw,.hh-tail,.hh-zz,.hh-drop,.hh-slump{animation:none}}"
].join("\n");
function hhChar(o){
  var g = o.gender === "m" ? "m" : "f", s = o.steps || 0, grub = !!o.grubby;
  var skin = "#ffe1c8", skinS = "#f7c9a8", hair = g === "m" ? "#4b3b33" : "#8a5a44", hairL = g === "m" ? "#6a564b" : "#a9755c", ink = "#4a342b";
  var B = [], C = [];                    // B: 배경, C: 캐릭터
  // ---------- 배경 ----------
  if (s >= 960){
    B.push('<rect width="200" height="240" fill="#fdf1e3"/>');
    B.push('<rect x="16" y="18" width="168" height="112" rx="14" fill="#9fdcff"/><rect x="16" y="86" width="168" height="44" fill="#62b6f0"/><circle cx="150" cy="46" r="15" fill="#ffe58f"/>');
    B.push('<path d="M16 96 q21 -9 42 0 t42 0 t42 0 t42 0" stroke="#d9f1ff" stroke-width="3" fill="none" stroke-linecap="round"/>');
    B.push('<rect x="16" y="18" width="168" height="112" rx="14" fill="none" stroke="#fff" stroke-width="7"/><line x1="100" y1="18" x2="100" y2="130" stroke="#fff" stroke-width="5"/>');
    B.push('<rect x="0" y="196" width="200" height="44" fill="#e9c9a3"/><rect x="0" y="196" width="200" height="5" fill="#f5dcbc"/>');
    B.push('<rect x="12" y="164" width="22" height="34" rx="7" fill="#fff"/><path d="M23 166 q-18 -18 -10 -38 q8 16 10 38 M23 166 q18 -20 10 -42 q-8 18 -10 42 M23 166 q-3 -28 0 -48 q5 22 0 48" fill="#6fcf8a"/>');
  } else if (s >= 100){
    B.push('<rect width="200" height="240" fill="#e8eefb"/>');
    B.push('<rect x="130" y="30" width="52" height="112" rx="14" fill="#fff"/><rect x="136" y="36" width="40" height="100" rx="10" fill="#cfe6fb"/><path d="M142 58 l12 -12 M146 80 l22 -22" stroke="#fff" stroke-width="4" stroke-linecap="round"/>');
    B.push('<rect x="0" y="196" width="200" height="44" fill="#cfd8ec"/><rect x="0" y="196" width="200" height="5" fill="#dde5f5"/>');
    B.push('<rect x="22" y="212" width="150" height="14" rx="7" fill="#b79cf2"/><rect x="22" y="212" width="150" height="5" rx="2.5" fill="#cdb9f8"/>');
  } else {
    B.push('<rect width="200" height="240" fill="#d9dbe8"/>');
    B.push('<line x1="100" y1="0" x2="100" y2="22" stroke="#aab0c2" stroke-width="2.5"/><circle cx="100" cy="28" r="8" fill="#f3efc4"/>');
    B.push('<rect x="0" y="196" width="200" height="44" fill="#c3c7d6"/><rect x="0" y="196" width="200" height="5" fill="#cfd3e0"/>');
  }
  if (s >= 620 && !grub){   // 강아지
    B.push('<g transform="translate(146 180)"><path class="hh-tail" d="M34 22 q10 -6 8 -18" stroke="#fff1dc" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="20" cy="28" rx="18" ry="12" fill="#fff1dc"/><circle cx="6" cy="14" r="14" fill="#fff1dc"/><path d="M-6 4 q-9 5 -4 18 q7 -5 7 -16z M17 4 q9 4 6 16 q-7 -4 -8 -13z" fill="#e0a877"/><circle cx="1" cy="13" r="2.2" fill="' + ink + '"/><circle cx="11" cy="13" r="2.2" fill="' + ink + '"/><ellipse cx="6" cy="19" rx="2.6" ry="2" fill="' + ink + '"/><ellipse cx="-3" cy="18" rx="3" ry="2" fill="#ffb3b3" opacity=".7"/><ellipse cx="15" cy="18" rx="3" ry="2" fill="#ffb3b3" opacity=".7"/><rect x="8" y="36" width="7" height="8" rx="3.5" fill="#fff1dc"/><rect x="26" y="36" width="7" height="8" rx="3.5" fill="#fff1dc"/></g>');
  }
  if (s >= 300 && s < 960) B.push('<g transform="translate(14 150)"><rect x="2" y="26" width="22" height="22" rx="6" fill="#fff"/><path d="M13 28 q-16 -14 -9 -30 q7 12 9 30 M13 28 q16 -16 9 -34 q-7 14 -9 34 M13 28 q-2 -22 0 -38 q4 18 0 38" fill="#6fcf8a"/></g>');
  if (s >= 500 && !grub) B.push('<g transform="translate(' + (s >= 960 ? 44 : 44) + ' 166)"><path d="M4 2 h20 v8 q0 10 -10 10 q-10 0 -10 -10z" fill="#ffd34d"/><path d="M4 4 q-8 0 -4 8 q2 4 6 2 M24 4 q8 0 4 8 q-2 4 -6 2" stroke="#f0b429" stroke-width="3" fill="none"/><rect x="11" y="20" width="6" height="6" fill="#f0b429"/><rect x="5" y="26" width="18" height="5" rx="2" fill="#c98f1a"/></g>');
  if (s >= 80 && s < 620) B.push('<g transform="translate(160 184)"><rect x="0" y="8" width="16" height="30" rx="6" fill="#7fd3f5"/><rect x="3" y="0" width="10" height="10" rx="4" fill="#fff"/><rect x="0" y="18" width="16" height="6" fill="#56b9e2"/></g>');
  // ---------- 다리 · 발 ----------
  var dress = g === "f" && s >= 920, pants = s >= 920 ? "#3b4563" : s >= 40 ? "#3a3f55" : "#bcd6ff";
  if (dress) C.push('<rect x="87" y="188" width="10" height="20" rx="5" fill="' + skin + '"/><rect x="103" y="188" width="10" height="20" rx="5" fill="' + skin + '"/>');
  else C.push('<rect x="82" y="180" width="16" height="28" rx="8" fill="' + pants + '"/><rect x="102" y="180" width="16" height="28" rx="8" fill="' + pants + '"/>');
  if (s >= 920) C.push(g === "m" ? '<ellipse cx="88" cy="211" rx="12" ry="6" fill="#2b3149"/><ellipse cx="112" cy="211" rx="12" ry="6" fill="#2b3149"/>' : '<ellipse cx="91" cy="211" rx="9" ry="5" fill="#ffc94d"/><ellipse cx="109" cy="211" rx="9" ry="5" fill="#ffc94d"/>');
  else if (s >= 20) C.push('<ellipse cx="88" cy="210" rx="13" ry="7" fill="#fff"/><ellipse cx="112" cy="210" rx="13" ry="7" fill="#fff"/><rect x="77" y="211" width="22" height="3.5" rx="1.75" fill="#c8f251"/><rect x="101" y="211" width="22" height="3.5" rx="1.75" fill="#c8f251"/>');
  else C.push('<ellipse cx="89" cy="210" rx="10" ry="6" fill="' + skin + '"/><ellipse cx="111" cy="210" rx="10" ry="6" fill="' + skin + '"/>');
  // ---------- 팔 ----------
  var sleeve = s >= 920 ? (g === "m" ? "#3b4563" : skin) : s >= 40 ? "#3a3f55" : s >= 10 ? "#fff" : "#bcd6ff";
  C.push('<g><rect x="62" y="142" width="14" height="36" rx="7" fill="' + sleeve + '" transform="rotate(14 69 144)"/><circle cx="62" cy="178" r="7" fill="' + skin + '"/>' + (s >= 130 && s < 920 ? '<rect x="55" y="166" width="13" height="6" rx="3" fill="#c8f251" transform="rotate(14 62 169)"/>' : '') + '</g>');
  C.push('<g class="' + (grub || s < 5 ? "" : "hh-arm") + '"><rect x="124" y="142" width="14" height="36" rx="7" fill="' + sleeve + '" transform="rotate(-14 131 144)"/><circle cx="138" cy="178" r="7" fill="' + skin + '"/></g>');
  // ---------- 몸통 · 옷 ----------
  if (dress){
    C.push('<path d="M80 140 q20 -8 40 0 l20 52 q-40 14 -80 0 z" fill="#ff8fb1"/><path d="M80 140 q20 -8 40 0 l4 12 q-24 8 -48 0 z" fill="#ffa9c4"/><path d="M60 192 q40 14 80 0" stroke="#f0739a" stroke-width="3" fill="none"/><circle cx="100" cy="152" r="3" fill="#fff"/>');
  } else if (s >= 920){
    C.push('<rect x="74" y="136" width="52" height="54" rx="16" fill="#3b4563"/><path d="M92 136 h16 l-8 24 z" fill="#fff"/><path d="M97 140 h6 l2 5 l-5 13 l-5 -13 z" fill="#ff8fb1"/><path d="M92 136 l-10 6 l14 20 z M108 136 l10 6 l-14 20 z" fill="#4c5879"/>');
  } else if (s >= 40){
    C.push('<rect x="74" y="136" width="52" height="54" rx="16" fill="#3a3f55"/><rect x="98" y="140" width="4" height="48" rx="2" fill="#c8f251"/><path d="M86 139 q14 12 28 0" fill="none" stroke="#c8f251" stroke-width="3.5" stroke-linecap="round"/>');
  } else if (s >= 10){
    C.push('<rect x="74" y="136" width="52" height="54" rx="16" fill="#fff"/><path d="M96 158 q4 -5 8 0 q4 5 -4 10 q-8 -5 -4 -10z" fill="#ff8fb1"/>');
  } else {
    C.push('<rect x="74" y="136" width="52" height="54" rx="16" fill="#bcd6ff"/><circle cx="100" cy="152" r="2.6" fill="#fff"/><circle cx="100" cy="166" r="2.6" fill="#fff"/><path d="M84 150 l2 4 4 1 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -1z M114 168 l2 4 4 1 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -1z" fill="#fff6c9"/>');
  }
  if (grub) C.push('<path d="M82 156 l8 5 l-8 5 M112 172 l10 -5 M92 180 l10 3" stroke="rgba(60,40,30,.25)" stroke-width="2.2" fill="none" stroke-linecap="round"/><ellipse cx="116" cy="154" rx="6" ry="4" fill="rgba(150,110,70,.4)"/>');
  if (s >= 1000 && !grub) C.push('<path d="M91 138 l9 26 l9 -26" stroke="#ff6b6b" stroke-width="5" fill="none" stroke-linejoin="round"/><circle cx="100" cy="168" r="10" fill="#ffd34d" stroke="#f0b429" stroke-width="2"/><path d="M100 162 l1.8 4 4.2 .4 -3.2 2.8 1 4.2 -3.8 -2.2 -3.8 2.2 1 -4.2 -3.2 -2.8 4.2 -.4z" fill="#fff8d6"/>');
  // ---------- 머리 ----------
  var H = [], neat = s >= 60 && !grub, glam = s >= 400 && !grub;
  // 뒷머리
  if (g === "f"){
    if (glam) H.push('<path d="M40 96 q-8 44 6 70 q12 8 22 -4 q-10 -30 -4 -66z M160 96 q8 44 -6 70 q-12 8 -22 -4 q10 -30 4 -66z" fill="' + hair + '"/>');
    else if (neat) H.push('<g class="hh-sway"><path d="M148 62 q30 -4 30 30 q-2 22 -16 30 q6 -30 -14 -46z" fill="' + hair + '"/><path d="M166 74 q6 14 0 30" stroke="' + hairL + '" stroke-width="3" fill="none" stroke-linecap="round"/></g>');
    else H.push('<path d="M42 96 q-10 34 0 54 l14 -8z M158 96 q10 34 0 54 l-14 -8z" fill="' + hair + '"/>');
  }
  H.push('<ellipse cx="100" cy="92" rx="60" ry="56" fill="' + hair + '"/>');
  // 얼굴
  H.push('<circle cx="44" cy="102" r="9" fill="' + skin + '"/><circle cx="156" cy="102" r="9" fill="' + skin + '"/>');
  H.push('<ellipse cx="100" cy="98" rx="54" ry="48" fill="' + skin + '"/>');
  if (g === "m" && (s < 60 || grub)) for (var i = 0; i < 9; i++) H.push('<circle cx="' + (76 + i * 6) + '" cy="' + (132 - Math.abs(4 - i) * 1.6) + '" r="1.5" fill="rgba(90,70,60,.45)"/>');
  // 볼
  H.push('<ellipse cx="62" cy="114" rx="10" ry="6.5" fill="#ff9fa8" opacity="' + (grub ? ".25" : s >= 200 ? ".75" : ".5") + '"/><ellipse cx="138" cy="114" rx="10" ry="6.5" fill="#ff9fa8" opacity="' + (grub ? ".25" : s >= 200 ? ".75" : ".5") + '"/>');
  // 눈
  if (s < 5 && !grub) H.push('<path d="M68 102 q10 7 20 0 M112 102 q10 7 20 0" stroke="' + ink + '" stroke-width="3.5" fill="none" stroke-linecap="round"/>');
  else {
    var eye = function(x){
      var e = '<ellipse cx="' + x + '" cy="100" rx="9.5" ry="' + (grub ? 8 : 12) + '" fill="' + ink + '"/><circle cx="' + (x - 3) + '" cy="' + (grub ? 97 : 95) + '" r="3.8" fill="#fff"/><circle cx="' + (x + 3.5) + '" cy="' + (grub ? 103 : 105) + '" r="1.8" fill="#fff" opacity=".9"/>';
      if (s >= 1000 && !grub) e += '<path d="M' + (x - 1) + ' 101 l1.2 2.6 2.6 1.2 -2.6 1.2 -1.2 2.6 -1.2 -2.6 -2.6 -1.2 2.6 -1.2z" fill="#fff" opacity=".9"/>';
      return e;
    };
    H.push('<g class="hh-blink">' + eye(78) + eye(122) + '</g>');
    if (g === "f" && s >= 200 && !grub) H.push('<path d="M67 93 l-6 -4 M70 90 l-3 -6 M133 93 l6 -4 M130 90 l3 -6" stroke="' + ink + '" stroke-width="2.4" stroke-linecap="round"/>');
    if (grub) H.push('<path d="M66 88 l20 -5 M134 88 l-20 -5" stroke="' + ink + '" stroke-width="3" stroke-linecap="round"/>');
  }
  // 입
  if (grub) H.push('<path d="M92 124 q8 -6 16 0" stroke="' + ink + '" stroke-width="3" fill="none" stroke-linecap="round"/>');
  else if (s < 5) H.push('<ellipse cx="100" cy="122" rx="4.5" ry="3.5" fill="#d98880"/>');
  else if (s >= 200) H.push('<path d="M91 118 q9 10 18 0 z" fill="#ff7b8a"/>');
  else H.push('<path d="M92 119 q8 7 16 0" stroke="' + ink + '" stroke-width="3" fill="none" stroke-linecap="round"/>');
  // 앞머리
  if (g === "f"){
    if (glam) H.push('<path d="M42 100 q-6 -66 58 -66 q64 0 58 66 q-8 -30 -30 -40 q-12 16 -44 18 q-26 2 -42 22z" fill="' + hair + '"/><path d="M62 58 q30 -18 66 -6" stroke="' + hairL + '" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M140 62 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#ffd34d"/>');
    else if (neat) H.push('<path d="M42 98 q-4 -64 58 -64 q62 0 58 64 q-10 -30 -40 -34 q-10 14 -30 12 q-28 -2 -46 22z" fill="' + hair + '"/><path d="M64 56 q28 -16 60 -6" stroke="' + hairL + '" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="151" cy="64" r="7" fill="#c8f251"/>');
    else H.push('<path d="M40 102 q-8 -68 60 -68 q68 0 60 68 q-6 -20 -18 -30 q-6 12 -14 -2 q-8 14 -18 -2 q-8 14 -18 -2 q-10 14 -20 0 q-18 8 -32 36z" fill="' + hair + '"/><path d="M66 38 l-10 -16 l18 8z M98 34 l4 -18 l10 16z M130 40 l14 -12 l-2 18z" fill="' + hair + '"/>');
  } else {
    if (glam) H.push('<path d="M42 96 q-4 -62 58 -62 q62 0 58 62 q-6 -22 -18 -30 q-30 6 -56 -14 q-28 8 -42 44z" fill="' + hair + '"/><path d="M78 46 q26 -16 56 2" stroke="' + hairL + '" stroke-width="5" fill="none" stroke-linecap="round"/>');
    else if (neat) H.push('<path d="M42 96 q-4 -62 58 -62 q62 0 58 62 q-8 -26 -34 -30 q-14 10 -38 6 q-28 2 -44 24z" fill="' + hair + '"/><path d="M68 54 q26 -14 58 -4" stroke="' + hairL + '" stroke-width="5" fill="none" stroke-linecap="round"/>');
    else H.push('<path d="M40 100 q-8 -66 60 -66 q68 0 60 66 q-6 -18 -16 -28 q-8 12 -16 -2 q-10 14 -20 -2 q-10 14 -20 -2 q-10 12 -20 2 q-16 8 -28 32z" fill="' + hair + '"/><path d="M62 40 l-12 -14 l20 6z M96 34 l2 -18 l12 16z M128 38 l14 -14 l0 20z M148 54 l16 -8 l-8 18z" fill="' + hair + '"/>');
  }
  if (s >= 740 && !grub) H.push('<g transform="translate(0 -52)"><rect x="62" y="88" width="32" height="18" rx="9" fill="#3b4563"/><rect x="106" y="88" width="32" height="18" rx="9" fill="#3b4563"/><rect x="92" y="94" width="16" height="4" fill="#3b4563"/><path d="M69 93 l9 -2" stroke="#8fa0cc" stroke-width="2.5" stroke-linecap="round"/><path d="M113 93 l9 -2" stroke="#8fa0cc" stroke-width="2.5" stroke-linecap="round"/></g>');
  if (s < 5 && !grub) H.push('<text class="hh-zz" x="150" y="62" font-size="20" font-weight="700" fill="#8f96b0" font-family="sans-serif">z</text><text class="hh-zz" style="animation-delay:1.2s" x="162" y="48" font-size="14" font-weight="700" fill="#8f96b0" font-family="sans-serif">z</text>');
  if (grub) H.push('<path class="hh-drop" d="M158 70 q5 9 0 15 q-5 -6 0 -15z" fill="#8fd0f0"/>');
  C.push('<g class="hh-head">' + H.join("") + '</g>');
  var F = [];
  if (s >= 1000 && !grub) F.push('<path class="hh-tw" d="M26 60 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" fill="#ffd34d"/><path class="hh-tw hh-tw2" d="M176 150 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5z" fill="#ffd34d"/><path class="hh-tw hh-tw3" d="M172 30 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#fff"/>');
  if (grub) F.push('<ellipse cx="34" cy="150" rx="7" ry="4" fill="#9aa0b4" opacity=".6"/><ellipse cx="170" cy="126" rx="6" ry="3.5" fill="#9aa0b4" opacity=".6"/>');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" role="img" aria-label="' + (o.label || "캐릭터") + '">' + B.join("") +
    '<ellipse cx="100" cy="214" rx="34" ry="6" fill="rgba(60,60,90,.18)"/><g class="' + (grub ? "hh-slump" : "hh-bob") + '">' + C.join("") + '</g>' + F.join("") + '</svg>';
}
// 치장이 바뀌는 계단
var hhRewards = [[5,"세수하고 눈 뜨기"],[10,"깨끗한 흰 티셔츠"],[20,"운동화"],[40,"트레이닝복"],[60,"머리 손질"],[80,"물통"],[100,"거울과 요가매트가 있는 방"],[130,"스마트워치"],
  [200,"생기 있는 얼굴"],[300,"방에 화분"],[400,"헤어스타일 변신"],[500,"반환점 트로피"],[620,"반려견"],[740,"선글라스"],[920,"드레스 · 정장"],[960,"바다가 보이는 집"],[1000,"금메달 · 완성"]];
if (typeof module !== "undefined") module.exports = {hhChar:hhChar, hhCharCss:hhCharCss, hhRewards:hhRewards};
