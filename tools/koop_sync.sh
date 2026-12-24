#!/bin/sh
# KO-OP(koreaworld-rpg) 아바타와 시민 모듈을 koop/ 로 다시 가져온다. 사용: sh tools/koop_sync.sh <koreaworld-rpg 폴더>
# 관악에서 고치는 곳은 두 군데뿐: avatar.js의 avatar-meta.json 경로, daily-life.js의 hourSeconds(게임 시계). people/switch.js는 실사풍 인물을 끈다.
# 주의: 관악이 직접 고친 버그 수정(avatar.js, avatar-style.css, npc-geo.js의 BUG-035~052)도 있다. BUG-034 그림자 자세 고침은 위쪽 localSkin이 대신하므로 다시 넣지 말 것(onBeforeRender를 덮으면 몸이 사라짐). 덮어쓴 뒤 git merge-file(지난 가져오기 = 공통 조상)로 다시 합칠 것.
set -e
K=${1:?koreaworld-rpg 폴더}; P=$K/public; D=$(cd "$(dirname "$0")/.." && pwd)
cp "$P"/avatar/*.js "$P"/avatar/*.css "$P"/avatar/*.webp "$D/koop/avatar/"
# 실사풍 인물만 쓰는 것은 빼 둔다(모션 캡처 재생, aw-real 타일)
rm -f "$D/koop/avatar/motion-clips.js" "$D"/koop/avatar/people-*.webp
cp "$K/src/avatar/avatar.css" "$D/koop/avatar/avatar.css"
for f in citizen-avatar core citizen-ties gait walk-style daily-life pace walking npc-geo region-ages; do cp "$P/npc/$f.js" "$D/koop/npc/"; done
mkdir -p "$D/koop/lib" "$D/koop/people" "$D/koop/ui"
cp "$P/ui/read-target.js" "$D/koop/ui/"; cp "$P/lib/plain-view.js" "$P/lib/kr-occupation.js" "$D/koop/lib/"
cp "$P/people/switch.js" "$D/koop/people/"
sed -i 's/^export const ON = true;/export const ON = false; \/\/ 관악: 실사풍 인물(public\/people)은 옮기지 않았다/' "$D/koop/people/switch.js"
cp "$P/data/avatar-meta.json" "$D/koop/data/avatar-meta.json"; cp "$P/data/npc/templates.json" "$D/koop/data/npc/templates.json"
node -e "const f=require('fs'),w=JSON.parse(f.readFileSync('$P/data/world-static.json')),sp=f.existsSync('$P/data/streamer-shaders.json')?'$P/data/streamer-shaders.json':'$K/data/shaders/streamer-shaders/index.json',s=JSON.parse(f.readFileSync(sp));f.writeFileSync('$D/koop/data/avatar-ui.json',JSON.stringify({avatarUi:w.avatarUi,ui:{av:s.ui.av,stS:s.ui.stS}}))"
for f in manifest.json anims-m.glb anims-f.glb suiting.webp lite.bin LICENSE-Quaternius.txt LICENSE-THREE.txt; do cp "$P/avatar-assets/$f" "$D/avatar-assets/"; done
rm -rf "$D/avatar-assets/parts"; cp -r "$P/avatar-assets/parts" "$D/avatar-assets/parts"
cp "$P"/models/citizens/*.glb "$P/models/citizens/manifest.json" "$P/models/citizens/walk-bones.bin" "$D/avatar-assets/citizens/"; rm -f "$D"/avatar-assets/citizens/kr-child-*.glb
sed -i "s#fetch('data/avatar-meta.json')#fetch(new URL('../data/avatar-meta.json', import.meta.url))#" "$D/koop/avatar/avatar.js"
sed -i 's#onlineHour() == null ? local : 3600#onlineHour() == null ? (globalThis.__game?.hourSeconds ?? local) : 3600#' "$D/koop/npc/daily-life.js"
grep -q "import.meta.url))" "$D/koop/avatar/avatar.js" && grep -q "__game?.hourSeconds" "$D/koop/npc/daily-life.js" && echo "koop sync ok ($(git -C "$K" rev-parse --short HEAD))"
# 캠퍼스 코디 고리: campus.js가 globalThis.__koopLooks로 서울 코디 칩을 캠퍼스 코디로 바꾼다
grep -q "__koopLooks" "$D/koop/avatar/avatar-style.js" || sed -i 's#^export function seoulLooks(body) {#export function seoulLooks(body) {\n  if (globalThis.__koopLooks) return globalThis.__koopLooks(body);#' "$D/koop/avatar/avatar-style.js"
