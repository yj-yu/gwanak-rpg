// 실행 중인 게임에서 건물의 동·서·남·북과 지붕을 촬영한다. 모델별 WebP 이미지와 카메라 좌표 JSON을 저장한다.
// NODE_PATH=<playwright modules> CHROME=<executable> node tools/review-building-views.cjs <game URL> <output directory> [comma-separated model IDs]
const fs = require("node:fs"),
  path = require("node:path"),
  { chromium } = require("playwright");
const [url, out, selection] = process.argv.slice(2);
if (!url || !out) throw Error("Expected a game URL and output directory");
const ids = selection ? new Set(selection.split(",")) : null;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: process.env.CHROME_ANGLE ? ["--use-angle=" + process.env.CHROME_ANGLE] : []
  });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 640 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (/THREE.WebGLProgram: Shader Error|GL_INVALID/.test(m.text())) errors.push(m.text().slice(0, 400));
    });
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(
      () =>
        window.__g &&
        window.ZoneArts?.ready &&
        window.ZoneHumSoc?.ready &&
        window.ZoneSouth?.ready &&
        window.ZoneEng?.ready &&
        window.Roads?.ready &&
        window.Forest?.ready &&
        window.B200?.ready &&
        window.Jaunam?.ready &&
        window.Pavilion?.ready &&
        window.BuildQueue.stats().pending === 0,
      null,
      { timeout: 120000 }
    );
    for (let j = 0; j < 5; j++) {
      const title = page.locator('#gm-title [data-a="new"]');
      if (await title.isVisible()) await title.click();
      const student = page.getByRole("button", { name: /합격통지서를 내민다/ });
      if (await student.isVisible()) await student.click();
      await page.waitForTimeout(160);
    }
    await page.waitForFunction(() => window.__rpg?.started);
    const buildings = await page.evaluate(() => {
      const g = __g;
      g.closeCard();
      g.setSpeed(0);
      g.t = 780;
      window.QuestNav?.set("marker", false);
      window.QuestNav?.set("trail", false);
      Object.defineProperty(window.FieldLink, "view", { get: () => window.reviewPose || null });
      g.renderer.setPixelRatio(1);
      const numberedNames = {
        공과대학: "30",
        공대간이식당: "30-2",
        자하연식당: "109",
        "수의대부속 동물병원": "80-1"
      };
      const structureNames = {
        "206.7,337.1": "과학교육관–약학관 연결통로",
        "-32,-272.4": "대운동장 본부석 중앙 차양",
        "20.8,-370.2": "대운동장 옆 덩굴 쉼터",
        "-331.3,-525.1": "관악로 공중화장실",
        "301.6,590.2": "학생군사교육단 연결통로"
      };
      const records = g.B.map((b) => ({
        key: "b" + b.i,
        i: b.i,
        dong: b.dong || numberedNames[b.name] || "",
        aliases: b.al || [],
        name: b.name || structureNames[b.c.join(",")] || "",
        at: (g.NODES[b.door] || b.c).slice(0, 2),
        bb: b.bb,
        p: b.p,
        top: b.top,
        bottom: b.ground
      }));
      for (const b of g.B)
        for (const wing of b.wings || []) {
          const xs = wing.p.map((p) => p[0]),
            zs = wing.p.map((p) => p[1]);
          const bb = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
          records.push({
            key: "wing-" + wing.dong,
            parent: b.i,
            dong: wing.dong,
            name: wing.name,
            aliases: [],
            p: wing.p,
            bb,
            top: wing.top,
            bottom: Math.min(...wing.p.map((p) => g.hAt(...p))),
            at: wing.at || g.NODES[b.door] || b.c
          });
        }
      // The six numbered links share a search entry with a classroom building.
      // Frame the passage itself, even when that entry is across the courtyard.
      for (const [dong, ends] of Object.entries({
        250: ["1", "2"], 251: ["6", "7"], 252: ["10", "11"],
        253: ["22", "23"], 254: ["25", "27"], 255: ["51", "52"]
      })) {
        const link = g.scene.getObjectByName("campus-passage-" + dong);
        let bb, bottom, top;
        if (link) {
          const { min, max } = new THREE.Box3().setFromObject(link);
          bb = [min.x, min.z, max.x, max.z];
          bottom = min.y;
          top = max.y;
        } else {
          // 250 and 251 are baked into the humanities mesh at its surveyed bridge mouths.
          const bounds = {250: [142, 187, 146.5, 191.3], 251: [314.9, 158.4, 321.4, 165.8]}[dong];
          if (!bounds) throw Error("Missing passage " + dong);
          bb = bounds;
          const owner = g.BYDONG.get(ends[0]);
          top = owner.top - (dong === "250" ? 2 : 0) * 3.7;
          bottom = top - (dong === "250" ? 4 : 8);
        }
        const [x0, z0, x1, z1] = bb;
        records.push({ key: "link-" + dong, dong, aliases: [], name: ends.join("동–") + "동 연결통로",
          at: [(x0+x1)/2, (z0+z1)/2], bb, bottom, top,
          p: [[x0,z0],[x1,z0],[x1,z1],[x0,z1]]
        });
      }
      const temple = window.Jaunam.pseudo;
      if (temple) records.push({
        key: "jaunam", dong: "", aliases: [], name: temple.name,
        at: window.Jaunam.spawn(), p: temple.p, bb: temple.bb, top: temple.top, bottom: temple.ground
      });
      for (const [key, label] of [
        ["gwanak-weather-radar", "관악산 기상레이더"],
        ["yeonjudae-eungjinjeon", "연주대 응진전"]
      ]) {
        const obj = g.scene.getObjectByName(key);
        if (!obj) continue;
        const structure =
          key === "gwanak-weather-radar" ? "radome-and-observation-deck" : "tile-roof-hall-and-terrace";
        const box = new THREE.Box3().setFromObject(obj.getObjectByName(structure)),
          { min, max } = box;
        records.push({
          key,
          dong: "",
          aliases: [],
          name: label,
          at: [obj.position.x, obj.position.z],
          bb: [min.x, min.z, max.x, max.z],
          p: [
            [min.x, min.z],
            [max.x, min.z],
            [max.x, max.z],
            [min.x, max.z]
          ],
          top: max.y,
          bottom: Math.max(min.y, g.hAt(obj.position.x, obj.position.z)),
          hillside: true
        });
      }
      // Only canopy volumes near a sampled sight line can obscure the facade.
      const vegetation = new Map();
      const bin = (x, z) => Math.floor(x / 16) + "," + Math.floor(z / 16);
      function tree(x, y, z, r, h) {
        for (let gx = Math.floor((x - r) / 16); gx <= Math.floor((x + r) / 16); gx++) {
          for (let gz = Math.floor((z - r) / 16); gz <= Math.floor((z + r) / 16); gz++) {
            const key = gx + "," + gz;
            if (!vegetation.has(key)) vegetation.set(key, []);
            vegetation.get(key).push({ x, y, z, r, h });
          }
        }
      }
      const matrix = new THREE.Matrix4();
      for (const mesh of [g.campusTrees?.pine, g.campusTrees?.broad]) {
        if (!mesh) continue;
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, matrix);
          const a = matrix.elements,
            scale = Math.hypot(a[0], a[2]);
          if (scale > 0.05) tree(a[12], a[13] + 1.8, a[14], 2.3 * scale, 6.8 * a[5]);
        }
      }
      for (const [x, z] of window.Roads.treeSpots?.() || []) tree(x, g.hAt(x, z) + 2, z, 2.6, 6.2);
      window.reviewItems = records;
      window.posesFor = (item) => {
        const [x0, z0, x1, z1] = item.bb,
          x = (x0 + x1) / 2,
          z = (z0 + z1) / 2;
        const floor = (px, pz) => window.Roads.surfaceH(px, pz);
        const low = item.hillside ? item.bottom : Math.min(item.bottom, ...item.p.map((p) => floor(...p))),
          high = Math.max(low + 3, item.top);
        const center = new THREE.Vector3(x, (low + high) / 2, z);
        const points = item.p.flatMap(([px, pz]) => [
          new THREE.Vector3(px, low, pz),
          new THREE.Vector3(px, high + 1.6, pz)
        ]);
        const near = g.B.filter((b) => b.i !== item.i && Math.abs(b.c[0] - x) < 240 && Math.abs(b.c[1] - z) < 240);
        const blocked = (px, y, pz) => {
          if (floor(px, pz) > y + 0.25) return true;
          const trees = vegetation.get(bin(px, pz));
          if (trees?.some((t) => y > t.y && y < t.y + t.h && (px - t.x) ** 2 + (pz - t.z) ** 2 < t.r * t.r))
            return true;
          const b = near.find(
            (b) =>
              b.top > y + 0.6 &&
              px > b.bb[0] &&
              px < b.bb[2] &&
              pz > b.bb[1] &&
              pz < b.bb[3] &&
              g.buildingAt(px, pz)?.i === b.i
          );
          return !!b;
        };
        function pose(dx, dz, angle, topDown) {
          const rad = (angle * Math.PI) / 180,
            dir = new THREE.Vector3(dx * Math.cos(rad), Math.sin(rad), dz * Math.cos(rad));
          const cam = g.camera.clone();
          cam.aspect = 1.5;
          // A wider, closer view fits between a separate wing and the taller blocks around it.
          const closeWing = item.parent !== undefined && !topDown;
          cam.fov = closeWing ? 79 : 47;
          cam.up.set(0, topDown ? 0 : 1, topDown ? -1 : 0);
          cam.position.copy(center).add(dir);
          cam.lookAt(center);
          cam.updateMatrixWorld(true);
          const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0),
            up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
          const tan = Math.tan((cam.fov * Math.PI) / 360);
          let dist = 9;
          for (const q of points) {
            const off = q.clone().sub(center),
              forward = off.dot(dir);
            dist = Math.max(
              dist,
              forward + Math.max(Math.abs(off.dot(right)) / (1.5 * tan), Math.abs(off.dot(up)) / tan) * 1.27
            );
          }
          dist += closeWing ? 1.2 : 4;
          const eye = center.clone().addScaledVector(dir, dist);
          eye.y = Math.max(eye.y, floor(eye.x, eye.z) + 2.2);
          let obscured = 0;
          if (!topDown) {
            // Test sight lines to the nearest part of each strip of the actual footprint.
            const perpendicular = dx ? 2 : 0,
              axis = dx ? 0 : 2;
            for (const fraction of [0.23, 0.5, 0.77]) {
              const cross = (dx ? z0 : x0) + fraction * (dx ? z1 - z0 : x1 - x0);
              const depths = [];
              for (let j = 0; j < item.p.length; j++) {
                const a = item.p[j],
                  b = item.p[(j + 1) % item.p.length],
                  ac = dx ? a[1] : a[0],
                  bc = dx ? b[1] : b[0];
                if (ac > cross === bc > cross) continue;
                const t = (cross - ac) / (bc - ac);
                depths.push(dx ? a[0] + t * (b[0] - a[0]) : a[1] + t * (b[1] - a[1]));
              }
              if (!depths.length) continue;
              const front = dx + dz > 0 ? Math.max(...depths) : Math.min(...depths);
              for (const level of [0.22, 0.64]) {
                const target = [0, low + level * (high - low), 0];
                target[perpendicular] = cross;
                target[axis] = front;
                const stop = new THREE.Vector3(...target),
                  samples = Math.ceil(eye.distanceTo(stop) / 3.5);
                for (let j = 0; j < samples - 1; j++) {
                  const t = j / samples;
                  if (
                    blocked(
                      eye.x + (stop.x - eye.x) * t,
                      eye.y + (stop.y - eye.y) * t,
                      eye.z + (stop.z - eye.z) * t
                    )
                  ) {
                    obscured++;
                    break;
                  }
                }
              }
            }
          }
          return {
            v: [...eye.toArray(), ...center.toArray(), cam.fov].map((n) => Math.round(n * 100) / 100),
            obscured
          };
        }
        return [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [0, 0]
        ].map(([dx, dz], j) => {
          if (j === 4) return pose(0, 1, 89.96, true);
          if (item.key === "link-250" || item.key === "link-251") {
            // On either end a classroom wall fills a conventional street view.
            // Move close to the span and sight along it at window height.
            const social = item.key === "link-251";
            const y = item.top - (social ? 2.6 : 2.2);
            const distance = social ? 5.7 : 3.6;
            return {v: [x+dx*distance, y+.5, z+dz*distance, x,y,z,78], obscured: null};
          }
          // Both passages touch neighbouring walls. Use sight lines along the gap to show the windows and stairs.
          if (item.key === "b280") {
            const passage = [
              [220, high + .3, 343, 206, high - 3.3, 343, 74],
              [195, high - .9, 333, 207, high - 2.8, 333, 81],
              [210, high - .9, 349, 210, high - 3.3, 337, 81],
              [201.5, high - .4, 314.5, 201.5, high - 3.3, 337, 72]
            ];
            return { v: passage[j].map((n) => Math.round(n * 100) / 100), obscured: 0 };
          }
          if (item.key === "b328" && j === 3)
            return { v: [303, high - .8, 580, 303, high - 2.5, 591, 76].map((n) => Math.round(n * 100) / 100), obscured: 0 };
          let best = pose(dx, dz, 16, false);
          for (const angle of [25, 36, 48, 58, 67]) {
            if (best.obscured === 0) break;
            const higher = pose(dx, dz, angle, false);
            if (higher.obscured <= best.obscured) best = higher;
          }
          return best;
        });
      };
      return records.map(({ p, ...b }) => b);
    });
    const modelList = path.join(out, "models.json");
    fs.writeFileSync(modelList, JSON.stringify(buildings));
    const queue = buildings
      .filter((b) => !ids || ids.has(b.key))
      .sort((a, b) => {
        const rank = (t) =>
          ["301", "302", "62-1", "75", "500"].includes(t.dong)
            ? -1e7 + Number.parseInt(t.dong)
            : Math.floor(t.bb[0] / 220) * 6000 + t.bb[1];
        return rank(a) - rank(b);
      });
    if (ids && queue.length !== ids.size) throw Error("Unknown building key: " + [...ids].filter(k => !queue.some(b => b.key === k)).join(", "));
    let done = 0;
    for (const b of queue) {
      const dest = path.join(out, b.key + ".webp"),
        meta = path.join(out, b.key + ".json");
      if (!ids && fs.existsSync(dest) && fs.existsSync(meta)) continue;
      const result = await page.evaluate(async (key) => {
        const g = __g,
          item = reviewItems.find((b) => b.key === key),
          poses = posesFor(item);
        const sheet = document.createElement("canvas");
        sheet.width = 720 * 5;
        sheet.height = 480;
        const ctx = sheet.getContext("2d");
        const thumbnail = document.createElement("canvas");
        thumbnail.width = 24;
        thumbnail.height = 16;
        const check = thumbnail.getContext("2d", { willReadFrequently: true });
        const frame = () => new Promise(requestAnimationFrame);
        for (let i = 0; i < 5; i++) {
          const v = poses[i].v;
          g.P.x = item.at[0];
          g.P.z = item.at[1];
          g.P.mt = null;
          g.P.route = [];
          window.reviewPose = { eye: v.slice(0, 3), lookAt: v.slice(3, 6), fov: v[6], aspect: 1.5 };
          if (!i) await new Promise((r) => setTimeout(r, 420));
          await frame();
          await frame();
          const camera = g.camera,
            old = camera.fov;
          camera.fov = v[6];
          camera.updateProjectionMatrix();
          camera.position.fromArray(v);
          camera.lookAt(v[3], v[4], v[5]);
          camera.updateMatrixWorld(true);
          g.renderer.render(g.scene, camera);
          if (g.renderer.getContext().isContextLost()) throw Error("WebGL context lost at " + key);
          ctx.drawImage(g.renderer.domElement, 720 * i, 0, 720, 480);
          check.drawImage(sheet, 720 * i, 0, 720, 480, 0, 0, 24, 16);
          const pixels = check.getImageData(0, 0, 24, 16).data;
          let brightest = 0, darkest = 255;
          for (let j = 0; j < pixels.length; j += 4) {
            const light = (pixels[j] + pixels[j + 1] + pixels[j + 2]) / 3;
            brightest = Math.max(brightest, light);
            darkest = Math.min(darkest, light);
          }
          if (brightest - darkest < 12) throw Error("Empty capture for " + key + " direction " + i);
          camera.fov = old;
          camera.updateProjectionMatrix();
        }
        return { poses, data: sheet.toDataURL("image/webp", 0.84).split(",")[1] };
      }, b.key);
      fs.writeFileSync(dest, Buffer.from(result.data, "base64"));
      fs.writeFileSync(meta, JSON.stringify(result.poses));
      if (++done % 20 === 0) console.log(done, queue.length, b.key, new Date().toISOString());
    }
    if (errors.length) throw Error([...new Set(errors)].join("\n"));
    console.log("Captured", done, "of", queue.length);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
