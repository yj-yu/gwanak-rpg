// KO-OP 아바타 이식본 점검(브라우저 없이): 모듈 문법, 데이터, 부품 파일, 공통 겉모습 규칙.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const root = new URL('../', import.meta.url);
const files = ['koop/campus.js', ...fs.readdirSync(new URL('koop/avatar/', root)).filter(f => f.endsWith('.js')).map(f => 'koop/avatar/' + f),
  ...fs.readdirSync(new URL('koop/npc/', root)).filter(f => f.endsWith('.js')).map(f => 'koop/npc/' + f), 'koop/ui/read-target.js'];
for (const f of files) execFileSync(process.execPath, ['--check', new URL(f, root).pathname]);
for (const f of ['koop/data/avatar-meta.json', 'koop/data/avatar-ui.json', 'koop/data/npc/templates.json']) JSON.parse(fs.readFileSync(new URL(f, root)));
const man = JSON.parse(fs.readFileSync(new URL('avatar-assets/manifest.json', root)));
const glbs = (JSON.stringify(man).match(/[\w./-]+\.glb/g) || []).filter(p => !p.startsWith('public/'));
assert.ok(glbs.length > 10, 'manifest lists parts');
const missing = [...new Set(glbs)].filter(p => !fs.existsSync(new URL('avatar-assets/' + p.replace(/^avatar-assets\//, ''), root)));
assert.deepEqual(missing, [], 'missing avatar parts');
const look = await import(new URL('koop/avatar/look.js', root));
const a = look.citizenLook({ sex: 'f', age: 21, seed: 7 }), b = look.citizenLook({ sex: 'f', age: 21, seed: 7 });
assert.deepEqual(a, b, 'citizenLook is deterministic');
console.log('koop-check ok', files.length, 'modules', glbs.length, 'parts');
