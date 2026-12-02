/* 혼자 하기 / 함께하기 고르기 (window.GwanakMode) — 다른 스크립트보다 먼저 붙는다.
   - 혼자 하기(single): 서버에 붙지 않는다. 배속, 일시정지, 잠자기로 시간을 마음대로 쓴다. 진행은 이 기기에만 저장.
   - 함께하기(multi): 서버에 붙는다. 시간은 모두 같이 흐른다(고정 ×1, 배속 조절 및 건너뛰기 없음). 진행은 서버에 저장.
   두 모드의 진행은 섞이지 않는다: 모드를 바꾸면 지금 진행을 그 모드 칸에 넣어 두고 다른 모드의 진행을 꺼낸 뒤 새로 고친다.
   주소로 정하기: ?mode=single | ?mode=multi. ?server=off 는 혼자 하기, 자동화 테스트(webdriver)는 묻지 않는다. */
(function () {
"use strict";
const KEY = "gwmode.v1", QS = new URLSearchParams(location.search);
// 모드마다 따로 두는 진행(다른 모듈들의 저장). 접속 정보, 설정, 언어 같은 것은 두 모드가 같이 쓴다.
// field-v: 현장(GPS) 모드 기록은 실제로 걸은 것이라 모드와 상관없이 하나다.
const SHARED = /claude|net|audio|key|uilayout|lang|i18n|gfx|quality|settings|field-v\d/i;
const mine = k => /^gwanak/.test(k) && !SHARED.test(k);
let M = {}; try { M = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}
M.stash = M.stash || {};
// 같이 쓰는 것으로 바뀐 저장이 예전에 모드 칸에 들어가 있으면 꺼내 놓는다(현장 모드 기록)
try { let ch = false; for (const box of Object.values(M.stash)) for (const k of Object.keys(box || {})) if (SHARED.test(k)) { if (localStorage.getItem(k) == null) localStorage.setItem(k, box[k]); delete box[k]; ch = true; } if (ch) localStorage.setItem(KEY, JSON.stringify(M)); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(M)); return true; } catch (e) { return false; } };
const keys = () => { const a = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (mine(k)) a.push(k); } } catch (e) {} return a; };
// 지금 이 기기에 풀려 있는 진행이 어느 모드 것인지(data). 처음이면: 진행이 있으면 서버 캐릭터가 있는지로 짐작한다
if (!M.data && keys().length) { let tok = false; try { tok = !!(JSON.parse(localStorage.getItem("gwanak.net.v1") || "{}") || {}).tok; } catch (e) {} M.data = tok ? "multi" : "single"; }

let mode = null, resolve; const ready = new Promise(r => { resolve = r; });
const forced = /^(single|multi)$/.test(QS.get("mode") || "") ? QS.get("mode") : QS.get("server") === "off" ? "single" : QS.get("server") ? "multi" : null;
let sess = null; try { sess = sessionStorage.getItem(KEY); } catch (e) {}

function swapTo(m) {   // 지금 진행을 넣어 두고 m의 진행을 꺼낸다
  const from = M.data || (m === "multi" ? "single" : "multi"), box = {};
  for (const k of keys()) { box[k] = localStorage.getItem(k); }
  const back = M.stash[m] || {};
  M.stash[from] = box; delete M.stash[m]; M.data = m; M.mode = m;
  if (!save()) { M.stash[m] = back; delete M.stash[from]; M.data = from; return false; }   // 저장 공간이 모자라면 바꾸지 않는다
  for (const k of Object.keys(box)) localStorage.removeItem(k);
  for (const [k, v] of Object.entries(back)) try { localStorage.setItem(k, v); } catch (e) {}
  return true;
}
/* 모드를 정한다.
   early = 이 스크립트가 막 돌 때(다른 모듈이 저장을 읽기 전): 진행 칸이 다르면 그 자리에서 바꾼다(새로 고침 필요 없음).
   늦게(고르는 화면에서) 정했는데 칸을 바꿔야 하면: "다음에 열 때 바꿔라"만 적어 두고 새로 고친다.
   → 진행을 바꾸는 일은 언제나 페이지가 막 열렸을 때만 한다. 돌아가는 중에 바꾸면 다른 모듈들이 페이지를 떠나며
     하는 저장(beforeunload)이 옛 모드의 진행을 새 모드 칸에 써 버린다. */
function decide(m, early) {
  if (M.data && M.data !== m) {
    const need = keys().length + Object.keys(M.stash[m] || {}).length > 0;
    if (need && !early) { M.want = m; save(); try { sessionStorage.setItem(KEY, m); } catch (e) {} location.reload(); return; }
    if (need) { if (!swapTo(m)) { console.warn("mode: 저장 공간이 모자라 모드를 바꾸지 못함"); m = M.data; } }
  }
  mode = m; M.mode = m; M.data = m; save();
  try { sessionStorage.setItem(KEY, m); } catch (e) {}
  document.documentElement.classList.toggle("mode-multi", m === "multi"); document.documentElement.classList.toggle("mode-single", m === "single");
  if (m === "multi" && !document.getElementById("gw-mode-css")) { const st = document.createElement("style"); st.id = "gw-mode-css"; st.textContent = ".mode-multi #sp0,.mode-multi [data-s=sp0]{display:none!important}"; (document.head || document.documentElement).appendChild(st); }
  const el = document.getElementById("gw-mode"); if (el) el.remove(); pickerOpen = false;
  resolve(m);
}
/* 모드 바꾸기(로비에서 부른다): 적어 두고 새로 고친다. 실제로 바꾸는 것은 다음에 열릴 때. */
function switchTo(m) { if ((m !== "single" && m !== "multi") || m === mode) return; M.want = m; if (!save()) return alert("저장 공간이 모자라 모드를 바꾸지 못했어요."); try { sessionStorage.setItem(KEY, m); } catch (e) {} location.reload(); }

// 고르는 화면이 떠 있는 동안에는 키가 뒤의 게임으로 새지 않게 한다(E로 뒤의 카드가 닫히는 일 등)
let pickerOpen = false;
for (const t of ["keydown", "keyup", "keypress"]) addEventListener(t, e => { if (pickerOpen) e.stopPropagation(); }, true);
function picker() {
  if (document.getElementById("gw-mode")) return;
  const last = M.mode, d = document.createElement("div"); d.id = "gw-mode"; pickerOpen = true;
  d.innerHTML = `<style>
#gw-mode{position:fixed;inset:0;z-index:300;display:grid;place-items:center;background:rgba(10,16,22,.78);font:15px/1.5 'IBM Plex Sans KR',system-ui,sans-serif;color:#f3ecd9}
#gw-mode .pane{width:min(560px,calc(100vw - 28px));max-height:calc(100vh - 28px);overflow:auto;background:#1b2733;border-radius:18px;padding:20px;box-shadow:0 14px 44px #000a}
#gw-mode h2{margin:0 0 4px;font-size:21px}#gw-mode p{margin:4px 0 12px;color:#d5cdb8}
#gw-mode .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media (max-width:520px){#gw-mode .two{grid-template-columns:1fr}}
#gw-mode button{all:unset;box-sizing:border-box;cursor:pointer;display:block;border-radius:14px;border:2px solid #ffffff22;background:#26394b;padding:14px;color:#f3ecd9}
#gw-mode button:hover,#gw-mode button:focus-visible{border-color:#f0b33a}#gw-mode button.last{border-color:#f0b33a}
#gw-mode b{display:block;font-size:17px;margin-bottom:4px}#gw-mode small{display:block;color:#d5cdb8;font-size:13px;line-height:1.45}
#gw-mode em{font-style:normal;color:#f0b33a;font-size:12px}
</style><div class="pane" role="dialog" aria-label="혼자 하기 또는 함께하기 고르기"><h2>어떻게 할까요?</h2><p>두 모드의 진행은 따로 저장돼요. 다음에 들어올 때 다시 고를 수 있어요.</p>
<div class="two"><button type="button" data-m="multi" class="${last === "multi" ? "last" : ""}"><b>🌐 함께하기</b><small>다른 학생들과 같은 캠퍼스, 같은 시각. 게임 하루가 실제 4시간으로 모두 같이 흘러요(×1 고정, 배속 조절 불가). 진행은 서버에 저장되고 어느 기기에서든 학번으로 불러와요.</small>${last === "multi" ? "<em>지난번에 고른 모드</em>" : ""}</button>
<button type="button" data-m="single" class="${last === "single" ? "last" : ""}"><b>🚶 혼자 하기</b><small>내 속도로. 배속, 일시정지, 잠자기로 시간을 마음대로 쓰고, 진행은 이 기기에만 저장돼요. 서버에 연결하지 않아요.</small>${last === "single" ? "<em>지난번에 고른 모드</em>" : ""}</button></div></div>`;
  d.addEventListener("click", e => { const b = e.target.closest("button[data-m]"); if (b) decide(b.dataset.m); });
  (document.body || document.documentElement).appendChild(d);
  const f = d.querySelector("button.last") || d.querySelector("button"); try { f.focus(); } catch (e) {}
}
/* 같은 브라우저의 다른 탭에서 모드가 바뀌면, 이 탭이 들고 있는 것은 옛 모드의 진행이다.
   그대로 두면 이 탭의 저장이 새 모드 칸을 덮어쓴다 → 이 탭의 진행 저장을 막고 새로 고치게 한다. */
let stale = false;
try {
  const set = Storage.prototype.setItem, del = Storage.prototype.removeItem;
  Storage.prototype.setItem = function (k, v) { if (stale && this === localStorage && mine(String(k))) return; return set.call(this, k, v); };
  Storage.prototype.removeItem = function (k) { if (stale && this === localStorage && mine(String(k))) return; return del.call(this, k); };
} catch (e) {}
addEventListener("storage", e => {
  if (e.key !== KEY || !mode || stale) return;
  let o = null; try { o = JSON.parse(e.newValue || "{}"); } catch (x) {}
  const other = o && (o.want || o.data); if (!other || other === mode) return;
  stale = true;
  const d = document.createElement("div"); d.id = "gw-mode-stale";
  d.style.cssText = "position:fixed;inset:0;z-index:310;display:grid;place-items:center;background:rgba(10,16,22,.82);color:#f3ecd9;font:15px/1.5 system-ui,sans-serif;text-align:center;padding:20px";
  d.innerHTML = `<div style="max-width:420px;background:#1b2733;border-radius:16px;padding:20px"><b style="font-size:18px">다른 탭에서 모드를 바꿨어요</b><p style="color:#d5cdb8">두 모드의 진행이 섞이지 않게 이 탭은 잠시 멈췄어요. 새로 고치면 이어서 할 수 있어요.</p><button type="button" style="all:unset;cursor:pointer;background:#f0b33a;color:#1b2733;font-weight:700;border-radius:10px;padding:8px 16px">새로 고침</button></div>`;
  d.querySelector("button").onclick = () => { try { sessionStorage.removeItem(KEY); } catch (x) {} location.reload(); };
  (document.body || document.documentElement).appendChild(d); pickerOpen = true;
});
window.GwanakMode = { ready, get mode() { return mode; }, isMulti: () => mode === "multi", isSingle: () => mode === "single", switchTo, pick: picker, last: () => M.mode || null };
const want = M.want === "single" || M.want === "multi" ? M.want : null; if (M.want) { delete M.want; save(); }
if (want) decide(want, true);                                   // 지난번에 바꾸기로 한 모드
else if (forced) decide(forced, true);                          // 주소로 정함
else if (sess === "single" || sess === "multi") decide(sess, true);   // 같은 탭에서 새로 고침: 다시 묻지 않는다
else if (navigator.webdriver) decide("single", true);           // 자동화 테스트는 묻지 않고 혼자 하기
else if (document.body) picker(); else addEventListener("DOMContentLoaded", picker);
})();
