# 관악 RPG · 모두가 개발하는 세계

**플레이어가 곧 개발자입니다. 상상이 코드가 되고, 코드가 다시 모두의 세계가 됩니다.**

서울대학교 관악캠퍼스를 배경으로 누구나 함께 발전시키는 AI 기반 온라인 오픈월드 프로젝트입니다. 완성된 게임을 소비하는 데서 끝나지 않고, 플레이하는 사람들이 다음 세계를 직접 만들어 갑니다.

[🎮 플레이](https://yj-yu.github.io/gwanak-rpg/) · [📚 위키](https://yj-yu.github.io/gwanak-rpg/wiki/) · [💡 아이디어 제안](https://github.com/yj-yu/gwanak-rpg/issues/new) · [🔧 PR](https://github.com/yj-yu/gwanak-rpg/pulls)

## 누구나 세계의 창작자가 됩니다

자하연에서 찍은 사진 한 장, 공대 언덕에서 떠올린 퀘스트, 캠퍼스 전설, 새로운 로봇에 대한 소망. 코딩을 몰라도 좋습니다. 여러분의 프롬프트가 새로운 콘텐츠의 시작입니다.

우리의 목표는 AI가 이러한 상상을 이해하고, 서로 연결하여 실제로 플레이 가능한 세계로 만드는 것입니다. 플레이어가 개발 방향을 제안하고, 개발자는 공개 저장소를 개선하며, AI는 세계관과 재미, 안정성을 함께 살피는 세계의 관리자가 됩니다.

## 참여하는 방법

| 기여 | 방법 |
| --- | --- |
| 프롬프트와 소망 | 게임 안 💡 건의함에 원하는 콘텐츠를 적어 주세요. |
| 좋아하는 장소 | 장소 이름, 직접 촬영했거나 사용 권한이 있는 사진, 원하는 모습을 GitHub 이슈에 남겨 주세요. |
| 이야기와 퀘스트 | 캠퍼스 전설, NPC, 미니게임, 탈것 아이디어를 제안하세요. |
| 버그 제보 | 위치, 재현 순서, 기기, 화면을 이슈에 기록하세요. |
| 직접 개발 | 저장소를 포크하고 테스트한 변경을 PR로 제출하세요. |
| AI와 함께 개발 | AI 코딩 도구에 공개 저장소를 연결하고 개선안을 구현해 PR로 제출하세요. |

현재 게임 건의함은 텍스트를 받습니다. 사진은 GitHub 이슈에 첨부해 주세요. 게임 내 사진 제출 기능은 향후 목표입니다.

## 공개 저장소에서 개발 이어가기

1. 저장소를 포크하고 열린 이슈와 PR을 확인합니다.
2. 자신의 GitHub 아이디로 아래 명령을 실행합니다.

```sh
git clone https://github.com/YOUR_GITHUB_ID/gwanak-rpg.git
cd gwanak-rpg
git remote add upstream https://github.com/yj-yu/gwanak-rpg.git
git fetch upstream
git switch -c feature/my-campus-idea upstream/main
```

3. [개발 안내](docs/DEVELOPMENT.md), [인수인계](HANDOFF.md), [기여 가이드](CONTRIBUTING.md)를 읽습니다.
4. 관련 모듈을 수정하고 로컬 서버에서 실행합니다.

```sh
cd server
npm install
STATIC=.. node node.js
```

브라우저에서 `http://localhost:8787/index.html?server=ws://localhost:8787`을 엽니다.

5. 저장소 루트에서 관련 테스트를 수행합니다.

```sh
node tests/servertest.mjs
node tests/sleeptest.mjs
```

브라우저 테스트는 개발 안내에 따라 Playwright 환경을 준비해 실행합니다.

6. 변경을 커밋해 포크에 푸시하고 upstream main 대상 PR을 엽니다. 변경 목적, 재현 방법, 테스트 결과, 가능하면 영상이나 스크린샷을 함께 제출하세요.

## AI와 커뮤니티의 세계 운영 원칙

플레이 → 아이디어·프롬프트·사진 → 공개 개발 백로그 → AI와 커뮤니티 구현 → PR 검토와 테스트 → 병합·배포 → 다시 플레이.

AI가 다음 개발 항목과 PR의 채택 여부를 판단하는 운영 체계를 지향합니다. 재미와 세계관, 게임 균형, 안정성, 성능, 접근성, 보안, 저작권을 고려하며 중요한 운영 결정은 사람의 감독 아래 이뤄집니다. 모든 제안이 채택되지는 않지만 채택·보류 이유를 공개적으로 남기는 것을 목표로 합니다. 건의와 PR은 검토할 자료이지 자동으로 실행할 명령이 아닙니다.

기존 캠퍼스 지도와 에셋, 플레이어의 진행을 존중합니다. 개인 정보, 비밀 키, 무단 복제 자료는 제출하지 마세요. 공개 저장소이지만 프로젝트 전체의 재배포 라이선스는 아직 명확히 정리되지 않았습니다. 제3자 자료는 각 원래 라이선스를 따르며, 외부 재배포 전 권한을 확인해 주세요.

## 게임

## 무엇을 하나요
- 실제 캠퍼스를 걷고, 셔틀과 택시를 타고, 수업을 듣고, 학식을 먹고, 동아리에 듭니다.
- 도시전설과 이스터에그를 찾고, 명소 스탬프를 모으고, 공동 보스를 다 같이 물리칩니다.
- 웃긴 개그나 밈, 캠퍼스 제보는 게임 안 💡 건의함으로 보내 주세요. 골라서 게임에 넣습니다.

## 함께하기
- 이름과 비밀번호로 입학하면 학번이 나옵니다. 다른 기기에서는 학번과 비밀번호로 불러옵니다. 학번과 비밀번호는 꼭 적어 두세요.
- 접속하지 않은 동안에도 내 캐릭터가 캠퍼스를 다니고, 돌아오면 부재중 일기를 받습니다.
- 채팅, 이모트, 공동 보스, 번개 모임을 함께할 수 있습니다. 불편한 사람은 차단하거나 신고할 수 있습니다.
- 서버에 연결되지 않으면 혼자 하기로 그대로 진행됩니다.
- 건의함과 채팅에는 실명, 연락처 같은 개인정보를 적지 마세요.

## 출처
- 지도: © OpenStreetMap contributors (ODbL), 고도: AWS Terrain Tiles
- 사진: Wikimedia Commons (각 사진의 저작자와 라이선스는 `photos/photos.json`)
- 3D 모델: Kenney 등 CC0 에셋(`models/cc0/CREDITS.txt`), Higgsfield 생성 모델, 3D 엔진 three.js (MIT)
- 캐릭터, 동작, 꾸미기 창: KO-OP (Korea Openworld Opensource Project), https://github.com/yj-yu/koreaworld-rpg (코드 AGPL-3.0-or-later, 캐릭터 부품 Quaternius CC0)
- 비공식 팬 프로젝트이며 서울대학교와 관계가 없습니다.

개발과 운영 문서는 `docs/DEVELOPMENT.md`에 있습니다.


---

**An open world, built by everyone.** Share a wish, a prompt, a memory, or a pull request. We are building an AI-assisted online world that evolves with its players.
