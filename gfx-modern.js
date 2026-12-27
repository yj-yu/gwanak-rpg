/* gfx-modern.js — 전 캠퍼스 RPG 공용 경량 최신 그래픽 향상 모듈 (window.GfxModern)
   gwanak-rpg(window.__g)와 전국 국립대/KAIST/UOS(window.KRPG) 어느 레포에나 <script src="gfx-modern.js"></script>
   한 줄로 그대로 붙여 쓸 수 있다. 드로우콜 +0, 셰이더 끊김 없음.
   1) 네이티브 AgX 필름 톤매핑 (render.js 가 없는 레포에서만. 관악 RPG 는 render.js 의 gwTone 하나만 쓴다)
   2) 비등방성 필터링(Anisotropy) 자동 최적화 — 도로/바닥/외벽 비스듬한 시야 흐림 제거 (프레임당 소량 분산 처리)
   3) 표준 PBR 재질(MeshStandardMaterial) 스페큘러 안티에일리어싱(fwidth 기반 미세 거칠기 보정, 기존 커스텀 셰이더 비침범)
   4) 공용 레포용 그림자 텍셀 스냅 안정화 (render.js가 없는 레포에서 이동 시 그림자 떨림 제거)
   5) 무중단 동적 해상도 스케일링(DRS) — render.js가 없는 레포에서 프레임 저하 시 셰이더 재컴파일 없이 부드럽게 방어
   ?gfxmod=0 끄기, ?drs=0 DRS만 끄기. API: window.GfxModern = {version, ready, stats(), setEnabled(b)} */
(function () {
  "use strict";
  if (window.GfxModern) return;
  const QS = new URLSearchParams(location.search);
  const OFF = QS.get("gfxmod") === "0" || QS.get("gfx") === "0" || QS.get("gfx") === "off";
  const MOBILE = !!window.__isMobile || Math.min(innerWidth, innerHeight) < 760 || /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "");

  const ST = {
    version: "1.0.0",
    engine: "unknown",
    agx: false,
    anisoMax: 1,
    anisoUpgraded: 0,
    specAAPatched: 0,
    shadowSnap: false,
    drsActive: false,
    drsScale: 1,
    errors: 0,
  };

  const API = (window.GfxModern = {
    version: ST.version,
    off: OFF,
    ready: false,
    enabled: !OFF,
    stats: () => Object.assign({}, ST, { ready: API.ready, enabled: API.enabled }),
    setEnabled(on) {
      API.enabled = !!on;
      if (!API.enabled && DRS.basePR && DRS.renderer) {
        DRS.scale = 1;
        DRS.renderer.setPixelRatio(DRS.basePR);
        ST.drsScale = 1;
      }
    },
  });
  if (OFF) return;

  const DRS = {
    on: QS.get("drs") !== "0" && !navigator.webdriver,
    renderer: null,
    basePR: 1,
    scale: 1,
    ema: 16.7,
    bad: 0,
    good: 0,
    last: 0,
    prevT: 0,
  };

  const seenTex = new WeakSet();
  const seenMat = new WeakSet();

  function upgradeTexture(tex, targetAniso) {
    if (!tex || seenTex.has(tex)) return false;
    seenTex.add(tex);
    if (!tex.isTexture || tex.isDataTexture || tex.isDepthTexture || tex.isRenderTargetTexture || tex.isCubeTexture) return false;
    if (tex.generateMipmaps === false) return false;
    const cur = tex.anisotropy || 1;
    if (cur >= targetAniso) return false;
    tex.anisotropy = targetAniso;
    // 필터 값 하나 때문에 그림을 통째로 다시 올리지 않는다(needsUpdate 로 하면 4초마다 수십 MB 를 올려 화면이 멈췄다).
    // 이미 올라간 그림은 그림칩의 값만 바꾸고, 아직이면 처음 올릴 때 들어간다
    const p = API._renderer && API._renderer.properties.get(tex), gl = API._renderer && API._renderer.getContext();
    if (p && p.__webglTexture && gl && !gl.isContextLost()) {
      const ext = gl.getExtension("EXT_texture_filter_anisotropic"), target = tex.isDataArrayTexture || tex.isCompressedArrayTexture ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D;
      if (ext && tex.magFilter !== 1003 && (tex.minFilter === 1005 || tex.minFilter === 1008 || p.__currentAnisotropy)) {
        API._renderer.state.bindTexture(target, p.__webglTexture);
        gl.texParameterf(target, ext.TEXTURE_MAX_ANISOTROPY_EXT, targetAniso);
        p.__currentAnisotropy = targetAniso;
      }
    }
    ST.anisoUpgraded++;
    return true;
  }

  // 기존 onBeforeCompile 훅이 없는 순수 MeshStandardMaterial에만 경량 스페큘러 AA(Toksvig/Kaplanyan 근사)를 덧붙인다.
  function patchSpecAA(mat, T) {
    if (!mat || seenMat.has(mat)) return false;
    seenMat.add(mat);
    if (!mat.isMeshStandardMaterial || mat.userData?.gfxSpecAA || mat.userData?.nlHook) return false;
    const baseCompile = T.Material.prototype.onBeforeCompile;
    if (mat.onBeforeCompile && mat.onBeforeCompile !== baseCompile) return false;
    mat.userData = mat.userData || {};
    mat.userData.gfxSpecAA = 1;
    const prevKey = mat.customProgramCacheKey;
    const baseKey = T.Material.prototype.customProgramCacheKey;
    mat.onBeforeCompile = function (sh) {
      // Apply the variance after Three.js has computed the final shading normal.
      if (sh.fragmentShader.indexOf("#include <normal_fragment_maps>") < 0) return;
      sh.fragmentShader = sh.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          vec3 gmDx = dFdx( normal );
          vec3 gmDy = dFdy( normal );
          float gmVar = clamp( max( dot( gmDx, gmDx ), dot( gmDy, gmDy ) ), 0.0, 0.25 );
          roughnessFactor = clamp( sqrt( roughnessFactor * roughnessFactor + gmVar * 0.35 ), 0.04, 1.0 );
        }`
      );
    };
    mat.customProgramCacheKey = function () {
      return (prevKey && prevKey !== baseKey ? prevKey.call(this) : "") + "|gmSpecAA1";
    };
    mat.needsUpdate = true;
    ST.specAAPatched++;
    return true;
  }

  function scanScene(scene, T, targetAniso, budget, renderer) {
    if (!scene || !API.enabled) return false;
    API._renderer = renderer;
    let ops = 0, recompile = 0, more = false;
    const props = renderer && renderer.properties;
    const stack = [scene];
    while (stack.length && ops < budget) {
      const obj = stack.pop();
      if (!obj) continue;
      if (obj.children && obj.children.length) {
        for (let i = obj.children.length - 1; i >= 0; i--) stack.push(obj.children[i]);
      }
      const ms = obj.material;
      if (!ms) continue;
      const multi = Array.isArray(ms), count = multi ? ms.length : 1;
      for (let i = 0; i < count && ops < budget; i++) {
        const m = multi ? ms[i] : ms;
        if (!m) continue;
        if (m.map && upgradeTexture(m.map, targetAniso)) ops++;
        if (m.normalMap && upgradeTexture(m.normalMap, targetAniso)) ops++;
        if (m.roughnessMap && upgradeTexture(m.roughnessMap, targetAniso)) ops++;
        // Check maps even on a shared, already patched material. Such a
        // shader has no pending recompile and must not keep the scanner busy.
        if (m.isMeshStandardMaterial && !seenMat.has(m) && !m.userData?.gfxSpecAA && !m.userData?.nlHook) {
          const p = props && props.get(m);
          const compiled = !!(p && (p.currentProgram || (p.programs && p.programs.size)));
          if (compiled && (recompile >= 1 || window.DrawGate?.still?.() === false)) { more = true; continue; }
          if (patchSpecAA(m, T)) { ops++; if (compiled) recompile++; }
        }
      }
    }
    return more || ops >= budget;
  }

  function installShadowSnap(sun, renderer, T) {
    if (!sun || !sun.shadow || !sun.shadow.camera || !renderer) return;
    const V_UP = new T.Vector3(0, 1, 0);
    const V_FW = new T.Vector3();
    const V_RT = new T.Vector3();
    const V_U2 = new T.Vector3();
    const V_CTR = new T.Vector3();
    const origRender = renderer.render.bind(renderer);
    renderer.render = function (scene, cam) {
      if (API.enabled && sun.castShadow && sun.shadow.camera.isOrthographicCamera) {
        const sc = sun.shadow.camera;
        const size = Math.max(1, sun.shadow.mapSize.x || 1024);
        const span = Math.abs(sc.right - sc.left);
        if (span > 1) {
          V_FW.subVectors(sun.position, sun.target.position);
          const dist = V_FW.length();
          if (dist > 1) {
            V_FW.multiplyScalar(1 / dist);
            V_RT.crossVectors(V_UP, V_FW);
            if (V_RT.lengthSq() < 1e-6) V_RT.set(1, 0, 0);
            V_RT.normalize();
            V_U2.crossVectors(V_FW, V_RT);
            const texel = span / size;
            V_CTR.copy(sun.target.position);
            const a = Math.round(V_CTR.dot(V_RT) / texel) * texel;
            const b = Math.round(V_CTR.dot(V_U2) / texel) * texel;
            const c = V_CTR.dot(V_FW);
            V_CTR.copy(V_RT).multiplyScalar(a).addScaledVector(V_U2, b).addScaledVector(V_FW, c);
            sun.target.position.copy(V_CTR);
            sun.position.copy(V_CTR).addScaledVector(V_FW, dist);
            sun.target.updateMatrixWorld();
          }
          if (sun.shadow.normalBias === 0) sun.shadow.normalBias = 0.025;
        }
      }
      return origRender(scene, cam);
    };
    ST.shadowSnap = true;
  }

  function startDRS(renderer) {
    if (!DRS.on || !renderer) return;
    DRS.renderer = renderer;
    DRS.basePR = renderer.getPixelRatio() || 1;
    ST.drsActive = true;
    function tick(now) {
      requestAnimationFrame(tick);
      if (!API.enabled || document.hidden) {
        DRS.prevT = 0;
        return;
      }
      if (!DRS.prevT) {
        DRS.prevT = now;
        return;
      }
      const rdt = Math.min(0.25, (now - DRS.prevT) / 1000);
      DRS.prevT = now;
      const ms = rdt * 1000;
      if (ms > 120) return;
      DRS.ema = DRS.ema * 0.92 + ms * 0.08;
      if (DRS.ema > 23) {
        DRS.bad += rdt;
        DRS.good = 0;
      } else if (DRS.ema < 15.5) {
        DRS.good += rdt;
        DRS.bad = 0;
      } else {
        DRS.bad = Math.max(0, DRS.bad - rdt * 0.5);
        DRS.good = Math.max(0, DRS.good - rdt * 0.5);
      }
      if (now - DRS.last < 1400) return;
      let next = DRS.scale;
      if (DRS.bad >= 1.8 && DRS.scale > 0.72) next = Math.max(0.72, Math.round((DRS.scale - 0.08) * 100) / 100);
      else if (DRS.good >= 3.5 && DRS.scale < 1) next = Math.min(1, Math.round((DRS.scale + 0.06) * 100) / 100);
      if (next !== DRS.scale) {
        DRS.scale = next;
        ST.drsScale = next;
        DRS.bad = DRS.good = 0;
        DRS.last = now;
        renderer.setPixelRatio(Math.max(0.6, DRS.basePR * next));
      }
    }
    requestAnimationFrame(tick);
  }

  function findHost() {
    const g = window.__g;
    if (g && g.renderer && g.scene && g.camera) return { host: g, engine: window.KRPG === g ? "krpg" : "gwanak" };
    const k = window.KRPG;
    if (k && k.renderer && k.scene && k.camera) return { host: k, engine: "krpg" };
    return null;
  }

  function install(found) {
    const T = window.THREE;
    if (!T) return;
    const { host, engine } = found;
    const R = host.renderer;
    const scene = host.scene;
    ST.engine = engine;

    // 1) 네이티브 AgX 필름 톤매핑 (Three.js r150+)
    //    관악 RPG 는 render.js 가 톤 곡선(gwTone)과 노출을 혼자 맡는다. 여기서 바꾸면 두 곡선이 겹친다.
    if (window.GFX && !window.GFX.off) {
      ST.agx = false;
    } else if (T.AgXToneMapping !== undefined) {
      R.toneMapping = T.AgXToneMapping;
      ST.agx = true;
    } else if (T.ACESFilmicToneMapping !== undefined && R.toneMapping === T.NoToneMapping) {
      R.toneMapping = T.ACESFilmicToneMapping;
    }

    // 2) 비등방성 필터링 상한 계산
    const maxA = R.capabilities && R.capabilities.getMaxAnisotropy ? R.capabilities.getMaxAnisotropy() : 1;
    const targetAniso = Math.max(1, Math.min(MOBILE ? 4 : 8, maxA));
    ST.anisoMax = targetAniso;

    // 3) render.js(window.GFX)가 없는 공용/국립대 레포에서는 그림자 텍셀 스냅 + DRS 자동 활성화
    const hasNativeGFX = !!(window.GFX && !window.GFX.off);
    if (!hasNativeGFX) {
      let sun = host.sun || null;
      if (!sun) scene.traverse((o) => { if (!sun && o.isDirectionalLight) sun = o; });
      if (sun) installShadowSnap(sun, R, T);
      startDRS(R);
    }

    // 4) 텍스처 비등방성 필터링 & 스페큘러 AA를 끊김 없이 주기적으로 분산 적용
    let lastN = -1, lastScan = 0, more = true;
    const runScan = () => {
      // GL recovers before Three while MemDiet is reading its backups.
      if (document.hidden || !API.enabled || window.__gwCtxLost || R.getContext().isContextLost()) return;
      const now = performance.now(), n = scene.children.length;
      if (!more && n === lastN && now - lastScan < 16000) return;
      lastN = n; lastScan = now;
      try {
        more = scanScene(scene, T, targetAniso, 24, R);
      } catch (e) {
        if (ST.errors++ < 3) console.warn("[gfx-modern]", e);
      }
    };
    setTimeout(runScan, 1200);
    setInterval(runScan, 4000);
    API.ready = true;
  }

  (function wait(n) {
    const found = findHost();
    if (found && window.THREE) {
      try {
        install(found);
      } catch (e) {
        ST.errors++;
        console.warn("[gfx-modern] install", e);
        API.ready = true;
      }
    } else if (n < 600) {
      setTimeout(() => wait(n + 1), 150);
    }
  })(0);
})();
