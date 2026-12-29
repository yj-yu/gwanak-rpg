/* SNU Online 서비스 워커 (sw.js): 홈 화면 앱(PWA)으로 설치하고, 인터넷이 끊겨도 혼자 하기를 열 수 있게 한다.
   배포 때 .github/workflows/pages.yml이 아래 BUILD 값을 커밋 해시 8자리로 바꾼다(index.html의 ?v= 와 같은 값).
   BUILD가 바뀌면 브라우저가 새 워커를 받아 설치하고, 옛 버전 캐시(shell-<옛 값>)는 지운다.

   요청별 처리(route 함수, tests/pwatest.js가 Node에서 검사한다)
     pass        캐시에 손대지 않음: GET이 아닌 것, 다른 주소(멀티플레이 서버 API, 웹소켓 등), 범위 밖
     net         네트워크 먼저, 실패하면 캐시: 페이지(index.html, field.html), 모델 파일 목록, ?v= 없는 js/css(섞이면 깨지므로)
     cache       캐시 먼저: ?v= 가 붙은 파일(그 버전에선 안 바뀜). shell-<BUILD> 캐시
     swr         캐시를 바로 주고 뒤에서 새로 받아 둠: campus.json 같은 큰 JSON, 텍스처, 모델, 사진, 아이콘. rt 캐시(버전과 상관없이 유지)
     font        Google Fonts(css, 글꼴 파일)도 swr, fonts 캐시
     audio/bgm/ 배경 음악 파일은 pass(미리 받기 없음, 워커 캐시 없음, 브라우저 HTTP 캐시만)
   미리 받기(precache)는 index.html, field.html에 적힌 첫 화면 파일만. 영어 사전, legends 팩, lectures.json 같은 선택 파일은 쓸 때 받아 rt/shell 캐시에 남는다.
   개발 중(BUILD가 "dev", 로컬 서버)에는 글꼴 말고 모두 net: 고친 파일이 바로 보이게. */
"use strict";
const BUILD = "dev";
const SHELL = "shell-" + BUILD, RT = "rt-v1", FONTS = "fonts-v1";
const RT_MAX = 400;
const DEV = BUILD === "dev";
const SCOPE = new URL("./", self.location.href);
const CORE = ["./", "index.html", "field.html", "manifest.webmanifest", "privacy.html", "app-icons/icon-192.png", "app-icons/icon-512.png", "app-icons/apple-touch-icon.png", "gltf-loader.js"];  // gltf-loader는 여러 모듈이 쓸 때 붙이는데 오프라인에서도 있어야 한다
const STATIC_RE = /\.(?:png|jpe?g|webp|gif|svg|glb|gltf|bin(?:\.gz)?|ktx2|mp3|ogg|wav|m4a|woff2?|json|webmanifest)$/i;

function route(url, req) {
  url = typeof url === "string" ? new URL(url, SCOPE) : url;
  req = req || {};
  if ((req.method || "GET") !== "GET") return "pass";
  if (url.protocol !== "https:" && url.protocol !== "http:") return "pass";
  if (url.origin !== SCOPE.origin) return /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname) ? "font" : "pass";
  if (!url.pathname.startsWith(SCOPE.pathname)) return "pass";
  if (url.pathname.endsWith("/sw.js")) return "pass";
  // 배경 음악(audio/bgm, 곡당 0.5~1MB): 미리 받지도 캐시에 넣지도 않는다. 오디오 요소는 Range 요청(206)을 쓰므로 브라우저에 그대로 맡긴다
  if (url.pathname.startsWith(SCOPE.pathname + "audio/bgm/")) return "pass";
  // Bypass the index preload scanner on a controlled direct visit.
  if (req.mode === "navigate" && (url.pathname === SCOPE.pathname || url.pathname === SCOPE.pathname+"index.html")
      && ["13","21","42","46","49","52","54","60","62","62-1","63","64","67","70","71","71-2","72","73","74","75-1","103","109","151","200","301","303","900","901","902","903","904","905","906","915","916","917","918","919","920","921","922","923","924","925","926","931","932","933","934","935"].includes(url.searchParams.get("interior"))
      && url.searchParams.get("rooms") !== "0" && !["field","gps"].includes(url.searchParams.get("mode"))) return "room";
  if (req.mode === "navigate" || /\.html?$/.test(url.pathname) || url.pathname === SCOPE.pathname) return "net";
  if (DEV) return "net";
  if (url.searchParams.has("v")) return "cache";
  if (/\.(?:js|mjs|css)$/.test(url.pathname)) return "net";
  // 모델 이름이 바뀌면 새 목록을 받고, 오프라인에서는 마지막으로 받은 목록을 쓴다.
  if (url.pathname === SCOPE.pathname + "models/manifest.json") return "net";
  if (STATIC_RE.test(url.pathname)) return "swr";
  return "net";
}

/* 설치 때 미리 받을 목록: 배포된 index.html, field.html 안의 ?v= 붙은 스크립트, 스타일, JSON 주소를 그대로 모은다 */
function shellList(html) {
  const out = new Set();
  const re = [/<script\b[^>]*\bsrc="(?!https?:|\/\/|data:)([^"#]+)"/g, /<link\b[^>]*\bhref="(?!https?:|\/\/|data:)([^"#]+\.(?:css|json|webmanifest)(?:\?[^"#]*)?)"/g, /\b(?:fetch|jf)\("((?:photos\/)?[a-z-]+\.json\?v=[^"]+)"\)/g];
  for (const r of re) { let m; while ((m = r.exec(html))) out.add(m[1]); }
  // idle-mods.js 의 data-idle 목록(쉬는 틈에 읽는 모듈): 오프라인에서도 열리게 같은 ?v= 를 붙여 미리 받는다
  const v = (/<script\b[^>]*\bsrc="[^"]*\?v=([^"&#]+)"/.exec(html) || [])[1];
  const idle = /\bdata-idle="([^"]+)"/.exec(html);
  if (idle) for (const f of idle[1].split(/\s+/)) if (f && !/^(https?:|\/\/|data:)/.test(f)) out.add(v ? f + "?v=" + v : f);
  // The taxi menu opens on demand. Cache its matching build for a first offline ride.
  for (const url of out) if (/^taxi\.js(?:\?|$)/.test(url)) out.add(url.replace("taxi.js","taxi-ui.js"));
  // 영어 사전(i18n-en*.js, 약 2.6MB)은 English를 고른 사람만 받는다. 미리 받기 목록에 끼면 한국어 사용자도 받게 되므로 뺀다(i18n.js가 그때그때 ?v= 붙여 요청 → cache 경로)
  return [...out].filter(u => !/(^|\/)i18n-en[^/]*\.js/.test(u));
}

async function precache() {
  const c = await caches.open(SHELL);
  const put = async (u, page = false) => {
    try {
      const url = new URL(u, SCOPE);
      const r = await fetch(new Request(url, page ? { cache: "no-cache" } : undefined));
      if (!r.ok) return;
      // Only the two pages also need a parser. Consume both streams together.
      if (page && !DEV) {
        const [html] = await Promise.all([r.clone().text(), c.put(url.href, r)]);
        return html;
      }
      await c.put(url.href, r);
    } catch (_) { /* A missing file or a full cache must not stop the next one. */ }
  };
  // Include cache writes in the limit, so a slow device never holds the whole
  // download queue open while installing a new version.
  const fill = async urls => {
    let next = 0;
    const worker = async () => { while (next < urls.length) await put(urls[next++]); };
    await Promise.all(Array.from({length: Math.min(6, urls.length)}, worker));
  };
  const pages = await Promise.all(["index.html", "field.html"].map(u => put(u, true)));
  await fill(CORE.filter(u => !/\.html$/.test(u)));
  if (DEV) return;
  const more = new Set();
  for (const html of pages) if (html) for (const u of shellList(html)) more.add(u);
  await fill([...more]);
}

async function trim(name, max) {
  try { const c = await caches.open(name), keys = await c.keys(); for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]); } catch (_) {}
}

const OFF_MSG = "인터넷에 연결되어 있지 않아요.<br>You are offline."; /*i18n-skip*/ // 워커는 I18N이 없어 두 언어를 함께 쓴다
function offlinePage() {
  return new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SNU Online</title>
<body style="margin:0;display:grid;place-items:center;height:100vh;background:#1b2733;color:#f3ecd9;font:16px system-ui,sans-serif;text-align:center">
<div><p style="font-size:40px;margin:0">⛰️</p><p>${OFF_MSG}</p><button onclick="location.reload()" style="font:inherit;padding:8px 16px;border-radius:8px;border:0;background:#f0b33a">다시 시도 / Retry</button></div>`,
    { status: 503, headers: { "content-type": "text/html; charset=utf-8" } });
}

// Storage can be refused while the network still works.
async function cached(req, options) {
  try { return await caches.match(req, options); } catch (_) { return undefined; }
}
async function net(req, cacheName, ev) {
  let r;
  try { r = await fetch(req); }
  catch (e) {
    const hit = await cached(req) || await cached(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === "navigate") return (await cached(new URL("index.html", SCOPE).href)) || offlinePage();
    throw e;
  }
  if (r.ok && r.type !== "opaque") {
    try {
      const c = await caches.open(cacheName);
      ev.waitUntil(c.put(req, r.clone()).catch(() => {}));
    } catch (_) { /* Return the live response even when the cache cannot open. */ }
  }
  return r;
}
async function cacheFirst(req, ev) {
  const hit = await cached(req);
  if (hit) return hit;
  return net(req, SHELL, ev);
}
let puts = 0;
async function swr(req, cacheName, ev) {
  let c, hit;
  try { c = await caches.open(cacheName); hit = await c.match(req); }
  catch (_) { return fetch(req); }
  const fresh = fetch(req).then(async r => {
    if (r.ok || r.type === "opaque") {
      // A hit already has a response for the page. Only a miss needs two readers.
      const save = c.put(req, hit ? r : r.clone()).then(() => {
        if (cacheName === RT && ++puts % 25 === 0) return trim(RT, RT_MAX);
      }).catch(() => {});
      if (hit) await save;
      else ev.waitUntil(save);
    }
    return r;
  });
  if (hit) { ev.waitUntil(fresh.catch(() => {})); return hit; }
  return fresh;
}

if (typeof self.addEventListener === "function") {
  self.addEventListener("install", ev => { ev.waitUntil(precache().then(() => self.skipWaiting())); });
  self.addEventListener("activate", ev => {
    ev.waitUntil((async () => {
      for (const k of await caches.keys()) if (k.startsWith("shell-") && k !== SHELL) await caches.delete(k);
      await trim(RT, RT_MAX);
      await self.clients.claim();
    })());
  });
  self.addEventListener("fetch", ev => {
    const req = ev.request; let how;
    try { how = route(new URL(req.url), req); } catch (_) { return; }
    if (how === "pass") return;
    if (how === "room") {
      const target = new URL("interior.html", SCOPE);
      target.search = new URL(req.url).search;
      ev.respondWith(Response.redirect(target.href, 302));
    } else if (how === "net") ev.respondWith(net(req, req.mode === "navigate" || /\.html?$/.test(new URL(req.url).pathname) ? SHELL : RT, ev));
    else if (how === "cache") ev.respondWith(cacheFirst(req, ev));
    else if (how === "swr") ev.respondWith(swr(req, RT, ev));
    else if (how === "font") ev.respondWith(swr(req, FONTS, ev));
  });
  self.addEventListener("message", ev => { if (ev.data && ev.data.t === "skip") self.skipWaiting(); });
}
self.__sw = { route, shellList, BUILD, SHELL };
