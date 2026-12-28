// PWA 점검 (Node만, 브라우저 없음): node tests/pwatest.js
// 1) manifest.webmanifest 파싱, 필수 칸, 아이콘 파일이 있고 PNG 크기가 적힌 대로인지
// 2) sw.js route(): 요청별 캐시 방식(개발 dev / 배포 BUILD 두 경우), shellList(): 배포된 index.html에서 미리 받을 주소 뽑기
// 3) pages.yml이 sw.js의 BUILD 줄을 바꿀 수 있는지(문자열이 그대로 있는지), index.html head에 manifest, pwa.js가 붙었는지
// 4) app/ Capacitor 설정 JSON 파싱
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const ROOT = path.resolve(__dirname, "..");
const rd = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

/* 1. manifest */
const m = JSON.parse(rd("manifest.webmanifest"));
for (const k of ["name", "short_name", "start_url", "scope", "display", "icons", "theme_color", "background_color"]) ok(m[k], "manifest." + k);
ok(m.short_name.length <= 12, "short_name 12자 이하");
const pngSize = f => { const b = fs.readFileSync(path.join(ROOT, f)); ok(b.slice(1, 4).toString() === "PNG", f + " PNG"); return b.readUInt32BE(16) + "x" + b.readUInt32BE(20); };
for (const ic of m.icons) ok(pngSize(ic.src) === ic.sizes, ic.src + " 크기 " + ic.sizes);
ok(m.icons.some(i => i.sizes === "512x512" && i.purpose === "maskable"), "maskable 512");
ok(m.icons.some(i => i.sizes === "192x192" && i.purpose === "any"), "any 192");
ok(pngSize("app-icons/apple-touch-icon.png") === "180x180", "apple-touch-icon 180");
ok(pngSize("app/assets/icon-only.png") === "1024x1024", "app icon 1024");
ok(pngSize("app/assets/splash.png") === "2732x2732", "splash 2732");

/* 2. sw.js */
function load(build) {
  let src = rd("sw.js");
  if (build) src = src.replace(/^const BUILD = "dev";/m, `const BUILD = "${build}";`);
  const ctx = { URL, console, location: new URL("https://yj-yu.github.io/gwanak-rpg/sw.js") };
  ctx.self = ctx; vm.createContext(ctx); vm.runInContext(src, ctx, { filename: "sw.js" });
  return ctx.__sw;
}
const B = "https://yj-yu.github.io/gwanak-rpg/";
const prod = load("abcd1234"), dev = load(null);
ok(prod.SHELL === "shell-abcd1234" && dev.SHELL === "shell-dev", "캐시 이름에 BUILD");
const cases = [
  ["?interior=62-1&floor=2", {mode:"navigate"}, "room"],
  ["?interior=109&floor=3", {mode:"navigate"}, "room"],
  ["?interior=71", {mode:"navigate"}, "room"],
  ["?interior=67&floor=3", {mode:"navigate"}, "room"],
  ["index.html?interior=151", {mode:"navigate"}, "room"],
  ["interior.html?interior=151", {mode:"navigate"}, "net"],
  ...["920","920&floor=-1","64","42","21","21&floor=3","21&floor=4","13","52","54","72&floor=3","73","200","303&floor=3","919","935"].map(id=>["?interior="+id,{mode:"navigate"},"room"]),
  ...["113","930","936"].map(id=>["?interior="+id,{mode:"navigate"},"net"]),
  ["?interior=49&floor=2", {mode:"navigate"}, "room"],
  ["?interior=71-2&floor=4", {mode:"navigate"}, "room"],
  ["?interior=74&floor=2", {mode:"navigate"}, "room"],
  ["?interior=75-1&floor=5", {mode:"navigate"}, "room"],
  ["?interior=46&floor=2", {mode:"navigate"}, "room"],
  ["?interior=301", {mode:"navigate"}, "room"],
  ["?interior=301&floor=4", {mode:"navigate"}, "room"],
  ["?interior=310", {mode:"navigate"}, "net"],
  ["?interior=62-1&rooms=0", {mode:"navigate"}, "net"],
  ["?interior=62-1&mode=gps", {mode:"navigate"}, "net"],
  ["index.html?source=pwa", { mode: "navigate" }, "net"],
  ["", { mode: "navigate" }, "net"],
  ["field.html", {}, "net"],
  ["net.js?v=abcd1234", {}, "cache"],
  ["menus.css?v=abcd1234", {}, "cache"],
  ["campus.json?v=abcd1234", {}, "cache"],
  ["campus.json", {}, "swr"],
  ["legends/index.json", {}, "swr"],
  ["models/hf/bosses.json", {}, "swr"],
  ["models/manifest.json", {}, "net"],
  ["models/foo.glb", {}, "swr"],
  ["tex/grass.jpg", {}, "swr"],
  ["vendor/x.js", {}, "net"],
  ["sw.js", {}, "pass"],
  ["index.html", { method: "POST" }, "pass"],
  ["https://gwanak-world.example.workers.dev/health", {}, "pass"],
  ["https://gwanak-world.example.workers.dev/suggest", { method: "POST" }, "pass"],
  ["https://fonts.googleapis.com/css2?family=Do+Hyeon", {}, "font"],
  ["https://fonts.gstatic.com/s/x.woff2", {}, "font"],
  ["https://cdn.example.com/a.js", {}, "pass"],
  ["https://yj-yu.github.io/other-repo/a.js", {}, "pass"],
];
for (const [u, r, want] of cases) ok(prod.route(new URL(u, B).href, r) === want, `prod route ${u} -> ${want} (got ${prod.route(new URL(u, B).href, r)})`);
ok(dev.route(B + "net.js", {}) === "net" && dev.route(B + "campus.json", {}) === "net", "dev는 net");
ok(dev.route("https://fonts.gstatic.com/s/x.woff2", {}) === "font", "dev 글꼴");
ok(dev.route("wss://gwanak-world.example.workers.dev/ws", {}) === "pass", "웹소켓 pass");
const html = `<script src="perf.js?v=abcd1234"></script><script src="https://x.com/a.js"></script><link rel="stylesheet" href="menus.css?v=abcd1234">
<link rel="manifest" href="manifest.webmanifest"><script>fetch("campus.json?v=abcd1234");jf("photos/photos.json?v=abcd1234")</script>`;
const list = prod.shellList(html);
ok(list.includes("perf.js?v=abcd1234") && list.includes("menus.css?v=abcd1234") && list.includes("campus.json?v=abcd1234") && list.includes("photos/photos.json?v=abcd1234") && list.includes("manifest.webmanifest"), "shellList " + list);
ok(!list.some(u => /^https?:/.test(u)), "shellList 외부 주소 제외");
// 실제 index.html도 스탬프 흉내를 내고 뽑아 보기(136개 남짓 스크립트)
const real = rd("index.html").replace(/(<script\b[^>]*\bsrc=")(?!https?:|\/\/|data:)([^"?#]+\.js)"/g, '$1$2?v=abcd1234"');
// Both models are reserved by buildings.js even before the module arrives.
const queued = real.match(/data-idle="([^"]+)"/)[1].split(/\s+/);
const until = real.match(/IdleMods\.boot\("([^"]+)"\)/)[1];
for (const dong of ["200","303"]) {
  const file = "b"+dong+".js";
  ok(!real.includes('src="'+file+'?') && queued.filter(x=>x===file).length===1, dong+"동은 대기열에서 한 번만 읽음");
  ok(queued.indexOf(file)<=queued.indexOf(until), dong+"동은 로딩 중 읽는 건물에 포함");
  ok(prod.shellList(real).filter(u=>u===file+"?v=abcd1234").length===1, dong+"동 오프라인 건물 버전 일치");
}
ok(prod.shellList(real).includes("taxi-ui.js?v=abcd1234"), "첫 오프라인 택시 호출에 같은 빌드의 목적지 창 사용");
ok(prod.shellList(real).filter(u => /\.js\?v=/.test(u)).length > 100, "실제 index.html 스크립트 목록");

// Details and the door-placement helper ship as a pair. Read currentScript
// while assets.js runs. In attach() the same DOM field is normally null.
{
  const source=rd("assets.js");
  const a=source.indexOf('try{const ds=document.createElement("script")');
  const end=source.indexOf("  // 루프:",a);
  const top=source.indexOf('"use strict";')+13;
  const init=source.slice(top,source.indexOf("const T=THREE;",top));
  ok(a>0&&end>a,"실제 소품 로더");
  const request=src=>{
    const seen=[];
    const document={currentScript:{src},createElement:()=>({}),body:{appendChild:s=>seen.push(s.src)}};
    new Function("document",init+"\ndocument.currentScript=null;\n"+source.slice(a,end))(document);
    return seen;
  };
  const tags=request("https://site.test/game/assets.js?v=abcd1234");
  ok(tags.length===1&&tags[0]==="details.js?v=abcd1234","가구와 같은 배포의 상세 소품을 요청");
  ok(prod.route(tags[0])==="cache"&&dev.route(tags[0])==="net","배포한 소품만 빌드별로 재사용");
  ok(request("assets.js").join("")==="details.js","로컬은 원래 경로 사용");
  ok(!prod.shellList(real).some(x=>/^details\.js\b/.test(x)),"타이틀 화면에서 소품을 미리 받지 않음");
}

/* 3. 배포 연동, head */
ok(/^const BUILD = "dev";$/m.test(rd("sw.js")), "sw.js BUILD 줄(pages.yml이 바꿈)");
const yml = rd(".github/workflows/pages.yml");
ok(yml.includes('s/^const BUILD = \\"dev\\";/const BUILD = \\"$V\\";/') && yml.includes("sw.js"), "pages.yml BUILD 스탬프");
ok(!/rm -rf[^\n]*\b(app-icons|sw\.js|pwa\.js|privacy\.html|manifest)/.test(yml), "pages.yml이 PWA 파일을 지우지 않음");
ok(/rm -rf[^\n]*\bapp\b/.test(yml), "pages.yml이 app/ 폴더는 배포에서 뺌");
const idx = rd("index.html").slice(0, 4000);
ok(idx.includes('rel="manifest"') && idx.includes('<script src="pwa.js">') && idx.includes("apple-touch-icon") && idx.includes('name="theme-color"'), "index.html head");
ok(fs.existsSync(path.join(ROOT, "privacy.html")), "privacy.html");

/* 4. app/ */
const cap = JSON.parse(rd("app/capacitor.config.json"));
ok(cap.appId && cap.appName === "SNU Online" && cap.webDir === "www", "capacitor.config.json");
ok(!cap.server || !cap.server.url, "기본은 번들 모드(server.url 없음)");
const pkg = JSON.parse(rd("app/package.json"));
ok(pkg.dependencies["@capacitor/core"] && pkg.devDependencies["@capacitor/cli"], "app/package.json");
for (const f of ["app/scripts/build-www.mjs", "app/scripts/patch-native.mjs", "app/scripts/mode.mjs"]) { require("child_process").execFileSync(process.execPath, ["--check", path.join(ROOT, f)]); n++; }

/* 문법 */
for (const f of ["sw.js", "pwa.js"]) { new Function(rd(f)); n++; }
console.log(`pwatest ok (${n} checks)`);
