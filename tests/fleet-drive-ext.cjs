// Unit regression for enhanced car system: PBR exterior coat, rolling/steering wheels,
// speed-sensitive road handling, suspension pitch/roll, and 1st-person cockpit sightlines.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const ROOT = path.resolve(__dirname, "..");
global.window = global;
const stubCtx = new Proxy({}, { get: () => () => {} });
global.document = {
  baseURI: "http://127.0.0.1/",
  currentScript: null,
  createElement: () => ({ width: 0, height: 0, getContext: () => stubCtx }),
  head: { append() {} }
};
global.THREE = require(path.join(ROOT, "three.min.js"));
global.FleetShuttle = {
  share() {},
  gates: [[2, 3], [-1, 0]],
  sill: 0.4,
  lintel: 2.3,
  ready: Promise.resolve(false),
  textured: false
};

for (const file of [
  "fleet-specs.js",
  "fleet-roadster.js",
  "fleet-details.js",
  "fleet-police-model.js",
  "fleet-generic.js",
  "fleet-models.js",
  "fleet-drive-ext.js"
]) {
  new Function(fs.readFileSync(path.join(ROOT, file), "utf8"))();
}

// 1. PBR exterior coat classification across all non-shuttle models
for (const [id, spec] of Object.entries(FleetSpecs)) {
  if (id === "shuttle") continue;
  const m = FleetModels.create(id);
  const cnt = [0, 0, 0, 0, 0];
  m.traverse(o => {
    const a = o.isMesh && o.geometry?.attributes?.aCoat;
    if (!a) return;
    for (let i = 0; i < a.count; i++) cnt[a.getX(i)]++;
  });
  if (spec.kind !== "moto") assert.ok(cnt[1] > 1000, `${id} missing metallic paint vertices (${cnt[1]})`);
  assert.ok(cnt[2] > 100, `${id} missing glass vertices (${cnt[2]})`);
  assert.ok(cnt[3] >= 18 && cnt[3] <= 240, `${id} unexpected front LED vertex count (${cnt[3]})`);
  assert.ok(cnt[4] >= 18 && cnt[4] <= 240, `${id} unexpected rear LED vertex count (${cnt[4]})`);
  const parked = FleetModels.parked(id);
  assert.ok(parked.geometry.attributes.aCoat, `${id} parked geometry missing aCoat`);
  assert.ok(!parked.material.defines?.FLEET_LED, `${id} parked surface must not enable active LEDs`);
}

// 2. Rolling & steering wheels across all 15 vehicles
for (const id of Object.keys(FleetSpecs)) {
  const m = FleetModels.create(id);
  const body = m.getObjectByName("body");
  const baseGeo = body.geometry;
  const rig = FleetDriveExt.wheelRig(m);
  assert.ok(rig && rig.count >= 4, `${id} wheelRig missing (${rig?.count})`);
  assert.notEqual(body.geometry, baseGeo, `${id} wheelRig must isolate driven body geometry`);
  const before = body.geometry.attributes.position.array.slice();
  rig.update(1.4, -0.35);
  const after = body.geometry.attributes.position.array;
  let moved = 0;
  for (let i = 0; i < before.length; i++) if (Math.abs(after[i] - before[i]) > 1e-4) moved++;
  assert.ok(moved > 50, `${id} wheels did not rotate (${moved})`);
  rig.release();
  assert.equal(body.geometry, baseGeo, `${id} wheelRig.release must restore shared base geometry`);
}

// 3. 1st-person driver cockpit sightline & unobscured digital cluster across all enclosed vehicles
const cockpit = FleetDriveExt.createCockpit();
const cam = new THREE.PerspectiveCamera(65, 16 / 9, 0.1, 2000);
const ray = new THREE.Raycaster();
const v = new THREE.Vector3();
cockpit.set(true);
let enclosedCount = 0;
for (const [id, spec] of Object.entries(FleetSpecs)) {
  if (spec.kind === "moto") continue;
  const m = FleetModels.create(id);
  m.position.set(18, 6, -42);
  m.rotation.set(0.06, 0.8, -0.02, "YXZ");
  const D = { on: true, id, spec: { ...spec, len: spec.length, wid: spec.width }, mesh: m, v: 20, steerRad: 0, steer: 0 };
  cockpit.update(cam, D, 1 / 60, 1.2);
  m.updateMatrixWorld(true);
  cam.updateMatrixWorld(true);
  const cab = m.getObjectByName("driver-cabin");
  assert.ok(cab && cab.visible, `${id} cabin missing`);
  assert.equal(m.getObjectByName("body").visible, false, `${id} exterior must hide in cabin`);
  const fwdLocal = cam.getWorldDirection(v).applyQuaternion(m.quaternion.clone().invert());
  assert.ok(fwdLocal.z > 0.995, `${id} camera must face +Z forward`);
  for (const x of [-0.28, 0, 0.28]) {
    ray.setFromCamera({ x, y: 0 }, cam);
    assert.equal(ray.intersectObject(cab, true).length, 0, `${id} forward view occluded at x=${x}`);
  }
  const panel = cab.getObjectByName("instrument-panel");
  const { width: w, height: h } = panel.geometry.parameters;
  for (const sr of [0, -0.45, 0.45, 0.9]) {
    D.steerRad = sr;
    cockpit.update(cam, D, 1 / 60, 1.2);
    m.updateMatrixWorld(true);
    cam.updateMatrixWorld(true);
    for (const u of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      for (const t of [0.12, 0.25, 0.5, 0.75, 0.88]) {
        const ndc = panel.localToWorld(v.set((u - 0.5) * w, (0.5 - t) * h, 0)).project(cam);
        assert.ok(Math.abs(ndc.x) < 1 && Math.abs(ndc.y) < 1, `${id} cluster out of view`);
        ray.setFromCamera(ndc, cam);
        assert.equal(ray.intersectObject(cab, true)[0]?.object.name, panel.name, `${id} cluster occluded at steer=${sr}`);
      }
    }
  }
  enclosedCount++;
}
cockpit.set(false);

// 4. Speed-sensitive steering & body pitch/roll signs
const D = { v: 24, steer: 0, steerRad: 0, dynRoll: 0, dynPitch: 0 };
const sp = { ...FleetSpecs.avante, len: 4.71, wid: 1.825, wb: 2.87, steer: 0.46 };
let yrSlow = 0, yrFast = 0;
for (let i = 0; i < 40; i++) yrSlow = FleetDriveExt.steerRoad(D, sp, -1, 1 / 60, false);
assert.ok(yrSlow < 0, "left turn yawRate must be negative");
const Dfast = { v: 45, steer: 0, steerRad: 0, dynRoll: 0, dynPitch: 0 };
for (let i = 0; i < 40; i++) yrFast = FleetDriveExt.steerRoad(Dfast, sp, -1, 1 / 60, false);
assert.ok(Math.abs(Dfast.steerRad) < Math.abs(D.steerRad), "high speed must cap steering angle for stability");
const dynBrk = FleetDriveExt.bodyDynamics(D, sp, 0, 1, 0, 0.12);
assert.ok(dynBrk.pitch > 0 && dynBrk.roll > 0, "braking pitches nose down (+X) and left car turn leans right (+Z)");
const dynAcc = FleetDriveExt.bodyDynamics({ v: 12, steerRad: 0, dynRoll: 0, dynPitch: 0 }, sp, 1, 0, 0, 0.12);
assert.ok(dynAcc.pitch < 0, "accelerating squats rear / raises nose (-X)");

console.log(`PASS fleet-drive-ext: 14 PBR coats, 15 wheel rigs, ${enclosedCount} cockpit sightlines, road handling & dynamics`);
