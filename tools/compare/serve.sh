#!/bin/bash
# tools/compare/serve.sh [주소 옵션] [교대 초] [시작 0|1]   로드뷰와 견줄 촬영 서버를 띄워 둔다(소프트웨어 그리기라 부팅에 5~10분)
# 저장소 밖 두 폴더($CMP/A, $CMP/B)에 지금 브랜치를 꺼내 번갈아 띄운다. 쓰는 포트는 $CMP/port, 기록은 $CMP/log
# touch $CMP/stop 이면 끝, touch $CMP/swap 이면 새 코드로 갈아탄다. 찍는 쪽은 compare.py
CMP=${CMP:-/tmp/cmp};HERE=$(cd "$(dirname "$0")" && pwd);cd "$HERE/../.." || exit 1;BRANCH=${BRANCH:-$(git rev-parse --abbrev-ref HEAD)};mkdir -p $CMP/src;echo $BRANCH > $CMP/branch;echo $PWD > $CMP/repo
rm -f $CMP/stop $CMP/swap $CMP/port
for d in A B; do [ -d $CMP/$d ] || git worktree add -q -f --detach $CMP/$d $BRANCH; done
i=${3:-0};OLD=;Q=${1:-gfx=high&diet=0};T=${2:-3300}
trap '[ -n "$OLD" ] && kill -- -$OLD 2>/dev/null; [ -n "$NEW" ] && kill -- -$NEW 2>/dev/null; rm -f $CMP/port' EXIT
while [ ! -e $CMP/stop ]; do
  D=$([ $((i%2)) = 0 ] && echo A || echo B);PORT=$((48110+i%2));W=$CMP/$D
  (cd $W && git checkout -q --force --detach $BRANCH && git clean -fdq dressing survey-data.js; for f in $CMP/src/*.json; do [ -e "$f" ] && cp $f dressing/src/; done; python3 tools/dressing_build.py >$CMP/build$D.log 2>&1)
  # 남은 메모리가 모자라면 쓰던 것을 먼저 끄고 띄운다(둘을 함께 띄우면 5GB 씩 든다)
  if [ -n "$OLD" ] && [ $(free -m | awk '/^Mem/{print $7}') -lt 8200 ]; then exec 9>$CMP/lock; flock 9; rm -f $CMP/port; kill -- -$OLD 2>/dev/null; OLD=; flock -u 9; echo "$(date +%T) 메모리가 모자라 앞 서버를 먼저 끔" >> $CMP/log; sleep 3; fi
  export SHOT_PARENT=$$;setsid node $HERE/server.cjs $W $PORT "$Q" >$CMP/shotd$D.log 2>&1 & NEW=$!
  echo "$(date +%T) $D $PORT 띄우는 중 $(cd $W && git log --oneline -1 | cut -c1-60)" >> $CMP/log
  R=;for n in $(seq 1 200); do sleep 6; [ -e $CMP/stop ] && break 2; kill -0 $NEW 2>/dev/null || break; curl -s -m 5 localhost:$PORT/status | grep -q '"ready":true' && { R=1; break; }; done
  if [ -n "$R" ]; then exec 9>$CMP/lock; flock 9; echo $PORT > $CMP/port; echo $W > $CMP/wt; flock -u 9; echo "$(date +%T) $D $PORT 준비" >> $CMP/log; [ -n "$OLD" ] && kill -- -$OLD 2>/dev/null; OLD=$NEW; NEW=; i=$((i+1))
  else echo "$(date +%T) $D 실패" >> $CMP/log; kill -- -$NEW 2>/dev/null; NEW=; sleep 20; continue; fi
  for n in $(seq 1 $((T/5))); do sleep 5; [ -e $CMP/stop ] && break 2; [ -e $CMP/swap ] && { rm -f $CMP/swap; break; }; kill -0 $OLD 2>/dev/null || { echo "$(date +%T) 서버가 죽음" >> $CMP/log; rm -f $CMP/port; OLD=; break; }; done
done
