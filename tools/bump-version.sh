#!/bin/sh
# app.js나 foods.js를 고친 뒤 실행한다. 페이지가 예전 파일을 캐시에서 꺼내 쓰지 않도록 주소 뒤 버전 값을 바꾼다.
cd "$(dirname "$0")/.." || exit 1
V=$(date +%m%d%H%M)
sed -i -E "s#src=\"anatomy-data\.js(\?v=[0-9a-z]+)?\"#src=\"anatomy-data.js?v=$V\"#; s#src=\"anatomy-motion\.js(\?v=[0-9a-z]+)?\"#src=\"anatomy-motion.js?v=$V\"#; s#rig\.js(\?v=[0-9a-z]+)?\"#rig.js?v=$V\"#; s#src=\"app\.js(\?v=[0-9a-z]+)?\"#src=\"app.js?v=$V\"#; s#src=\"foods\.js(\?v=[0-9a-z]+)?\"#src=\"foods.js?v=$V\"#; s#src=\"track\.js(\?v=[0-9a-z]+)?\"#src=\"track.js?v=$V\"#; s#src=\"change\.js(\?v=[0-9a-z]+)?\"#src=\"change.js?v=$V\"#; s#src=\"memory-cards\.js(\?v=[0-9a-z]+)?\"#src=\"memory-cards.js?v=$V\"#; s#src=\"duel\.js(\?v=[0-9a-z]+)?\"#src=\"duel.js?v=$V\"#; s#src=\"presence\.js(\?v=[0-9a-z]+)?\"#src=\"presence.js?v=$V\"#; s#src=\"keep\.js(\?v=[0-9a-z]+)?\"#src=\"keep.js?v=$V\"#" diet.html members.html index.html program.html welcome.html hh.html app.html smalltalk.html live.html game.html catch.html games.html memory.html block.html omok.html gallery.html anatomy.html
echo "version $V"
