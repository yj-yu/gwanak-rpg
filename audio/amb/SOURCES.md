# 녹음 환경음 출처 (audio/amb)

ambience.js 가 쓰는 바깥 소리. 모두 OpenGameArt.org 에서 받았고, 각 페이지의 License(s) 칸에 **CC0** 하나만 적힌 것만 골랐다(CC-BY, OGA-BY, GPL 같이 표기 의무가 있는 것은 쓰지 않음).
표기 의무는 없지만 설정 창(소리 > 음악 출처)에 제목과 만든 사람을 같이 보여 준다(ui.js `AMB_CRED`).

받은 날: 2026-12-01. 손질(tools 없이 numpy 스크립트): 구간 자르기, 끝 2초 안팎을 처음과 같은 세기 교차 페이드로 이어 붙여 끊김 없는 반복(loop) 만들기,
RMS -30 dBFS 로 맞추기(최대 피크 -1 dB), `.ogg`(Opus 40 kbps 스테레오)와 `.mp3`(64 kbps, 옛 Safari용) 두 가지로 인코딩, 메타데이터 지움.

| 파일 | 제목 | 만든 사람 (페이지 표기) | 페이지 | 원본 파일 | 구간 |
|---|---|---|---|---|---|
| birds | AMB Morning Sounds (Perfect Loop) | Kresiek The Furry | https://opengameart.org/content/amb-morning-sounds-perfect-loop | amb_morning_0.ogg | 4~36초 → 30초 반복 |
| rain | AMB Rain Loop 1 | Kresiek The Furry | https://opengameart.org/content/amb-rain-loop-1 | amb_rain_loop_1.ogg | 10~42초 → 30초 반복 |
| crickets | Crickets Ambient Noise - loopable | Wolfgang_ | https://opengameart.org/content/crickets-ambient-noise-loopable | crickets-oneloop.mp3 | 0.3~22.6초 → 20.5초 반복 |
| cicada | cicada sounds | syncopika | https://opengameart.org/content/cicada-sounds | 082526-cicadasounds2_0.ogg | 2~32.5초 → 28초 반복 |
| stream | Park ambiences (river) | Thimras | https://opengameart.org/content/park-ambiences | park_ambience_river.wav | 60~92초 → 30초 반복 |
| wind | Park ambiences (wind) | Thimras | https://opengameart.org/content/park-ambiences | park_ambience_wind.wav | 2~34초 → 30초 반복 (2026-12-02 추가, 새 소리가 거의 없는 앞부분, 돌풍 한 번 포함) |

한 번씩 나는 소리(반복 겹이 아님, 2026-12-03 추가):

| 파일 | 제목 | 만든 사람 (페이지 표기) | 페이지 | 원본 파일 | 손질 |
|---|---|---|---|---|---|
| crow | Crow caw | zeroisnotnull | https://opengameart.org/content/crow-caw | crow_caw.wav | 0.55초 한 번 울음, 200Hz 아래 자름, 끝 페이드, +11 dB와 리미터(피크 -5 dB), 모노 |
| crows | Crows singing | IgnasD | https://opengameart.org/content/crows-singing | Crows.ogg | 9.3초 무리 소리, 180Hz 아래 자름, 처음 1.2초, 끝 2.1초 페이드, 라우드니스 -24 LUFS, 모노 |

| woodpecker | 100 CC0 metal and wood sfx | rubberduck | https://opengameart.org/content/100-cc0-metal-and-wood-sfx | wood_hammer_02.ogg, wood_hit_03.ogg, wood_hit_08.ogg | (2026-12-06 추가) 세 파일에서 첫 타격 50ms씩 잘라 700~6000Hz 대역, 11ms 감쇠. 초당 17.5, 19.5, 14.5, 18번 연타(끝으로 갈수록 12% 빨라짐), 짧은 숲 잔향을 섞어 1.6초 드러밍 4개를 이어 붙임(6.4초, ogg 27KB). 딱따구리 울음이 아니라 나무 두드림을 엮어 만든 소리 |

| magpie | magpie.WAV / A screeching Magpie in the top of a birch.wav | inchadney / straget | https://freesound.org/people/inchadney/sounds/130151/ , https://freesound.org/people/straget/sounds/402971/ | 두 곡 모두 Freesound 라이선스 칸 Creative Commons 0. 공개 미리듣기(hq mp3)에서 자름 | (2026-12-07 추가) inchadney 곡에서 수다 6개(0~0.95, 4.1~4.95, 7.15~8.85, 11.25~12.45, 15.35~16.4, 17.25~18.75초), straget 곡에서 경계음 3개(0.85, 8.25, 37.15초부터 0.8초). 900Hz 아래, 11kHz 위 자름, 칸마다 피크 -4 dB, 1.8초 칸 9개로 이어 붙임(16.2초, ogg 45KB, 모노) |

건물 안 겹(2026-12-08 추가, 먹먹해지지 않는 안쪽 버스 `bus.ambIn`):

| 파일 | 제목 | 만든 사람 (페이지 표기) | 페이지 | 원본 파일 | 손질 |
|---|---|---|---|---|---|
| cafeteria | College_Cafeteria | maatre | https://freesound.org/people/maatre/sounds/735432/ | Freesound 라이선스 칸 Creative Commons 0. 공개 미리듣기(hq mp3, 130초)에서 자름 | 62~88초(튀는 소리가 가장 적은 구간), 110Hz 아래, 6.5kHz 위 자름, 끝 2초를 처음에 겹쳐 이음매 없는 24초 반복, RMS 약 -32 dB, 모노(ogg Opus 40k 107KB, mp3 48k 145KB) |

까마귀 둘 합쳐 ogg 46KB. ambience.js 의 `CALL`이 처음 울 차례가 올 때 받는다.

여섯 겹 합계 약 2.2MB(ogg 0.78MB). 첫 화면에서는 받지 않고, 그 소리가 필요해질 때 한 겹씩 받는다.
겹을 더하거나 바꿀 때는 이 표, ambience.js 의 `L`, ui.js 의 `AMB_CRED` 를 함께 고친다.
