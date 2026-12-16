// 게임(저장소 루트)을 app/www 로 복사하고 GitHub Pages 배포와 똑같이 ?v= 버전 스탬프를 찍는다.
// node scripts/build-www.mjs   (app/ 폴더에서, 설치 없이 Node 22만 있으면 된다)
// 빼는 것은 .github/workflows/pages.yml 과 맞춘다(서버, 개발 문서, 테스트, 도구, 이 app 폴더).
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROOT = path.resolve(APP, "..");
const OUT = path.join(APP, "www");
const SKIP = new Set(["server", ".github", "project", "tests", "tools", "docs", "suggestions", "app", ".git", "node_modules",
  "HANDOFF.md", "BUGS.md", "CLAUDE.md", "SAVE_FORMAT.md", ".gitignore", ".claude"]);

let V;
try { V = execSync("git rev-parse --short=8 HEAD", { cwd: ROOT }).toString().trim(); } catch { V = Date.now().toString(36); }

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const name of fs.readdirSync(ROOT)) {
  if (SKIP.has(name)) continue;
  fs.cpSync(path.join(ROOT, name), path.join(OUT, name), { recursive: true, filter: s => !/\/\.(git|DS_Store)/.test(s) });
}

// pages.yml 의 파이썬 스탬프와 같은 규칙
const loc = String.raw`(?!https?:|//|data:)([^"?#]+\.(?:js|css))`;
for (const f of ["index.html", "field.html", "interior.html"]) {
  const p = path.join(OUT, f);
  if (!fs.existsSync(p)) continue;
  let s = fs.readFileSync(p, "utf8");
  s = s.replace(new RegExp(String.raw`(<script\b[^>]*\bsrc=")` + loc + '"', "g"), (_, a, b) => `${a}${b}?v=${V}"`);
  s = s.replace(new RegExp(String.raw`(<link\b[^>]*\bhref=")` + loc.replace("js|css", "js|css|json") + '"', "g"), (_, a, b) => `${a}${b}?v=${V}"`);
  s = s.replace(/\b(fetch|jf)\("((?:photos\/)?[a-z-]+\.json)"\)/g, (_, a, b) => `${a}("${b}?v=${V}")`);
  fs.writeFileSync(p, s);
}
const sw = path.join(OUT, "sw.js");
if (fs.existsSync(sw)) fs.writeFileSync(sw, fs.readFileSync(sw, "utf8").replace(/^const BUILD = "dev";/m, `const BUILD = "${V}";`));

let n = 0, bytes = 0;
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else { n++; bytes += fs.statSync(p).size; } } })(OUT);
console.log(`www: ${n} files, ${(bytes / 1048576).toFixed(1)} MB, version ${V}`);
