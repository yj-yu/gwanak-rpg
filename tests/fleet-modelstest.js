// Run with node tests/run.js tests/fleet-modelstest.js
const assert = require("node:assert/strict");
const {chromium} = require("playwright");

(async () => {
  const browser = await chromium.launch({
    args: ["--use-angle=" + (process.env.CHROME_ANGLE || "swiftshader"), "--enable-unsafe-swiftshader"]
  });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    let releaseAtlas;
    const atlasGate = new Promise(resolve => { releaseAtlas = resolve; });
    await page.route("**/models/shuttle.json*", async route => { await atlasGate; await route.fallback(); });
    await page.goto(new URL("assets-preview.html?v=fleet", process.argv[2]).href, {waitUntil:"domcontentloaded"});
    const bus = await page.evaluateHandle(() => {
      const model = FleetModels.create("shuttle", undefined, true);
      FleetModels.door(model, 10, .58);
      if (model.getObjectByName("closed-doors")) throw Error("Baked an incomplete shuttle livery");
      return model;
    });
    releaseAtlas();
    await bus.evaluate(async model => {
      if (!(await FleetShuttle.ready)) throw Error("The shuttle livery failed to load");
      const batch = model.getObjectByName("closed-doors"), gate = model.getObjectByName("bus-door-1-1");
      if (!batch || batch.visible || !gate.visible || Math.abs(gate.rotation.y + .58*1.33) > 1e-6)
        throw Error("Shuttle livery upgrade lost the open rear door");
      FleetModels.door(model, 10, 0);
      if (!batch.visible || gate.visible || !batch.material.map) throw Error("Shuttle livery upgrade failed to batch closing doors");
    });

    const results = await page.evaluate(async () => {
      const fleet = window.FleetModels;
      const seats = {
        avante:5, tucson:5, grandeur:5, ray:4, sorento:6, modely:5, cybertruck:5,
        roadster:2, ioniq5police:5, bongo:3, sonata:5, cybercab:2, shuttle:21, sl63:2, pcx:2,
        g_sedan:5, g_large:5, g_suv:5, g_hatch:5, g_kei:4, g_van:6, g_truck:3
      };
      function check(ok, message) { if (!ok) throw Error(message); }
      function checkClosedDoors(id, reference) {
        const car = fleet.create(id, undefined, true);
        const batch = car.getObjectByName("closed-doors");
        if (id === "pcx" || id === "ioniq5police") {
          check(!batch, id + " unexpected door batch");
          return;
        }
        const source = reference.children.filter(p => /^(bus-)?door-/.test(p.name));
        const moving = source.map(p => car.getObjectByName(p.name));
        function checkMode(closed) {
          check(batch?.visible === closed && moving.every(p => p.visible === !closed), id + " door rendering mode");
        }
        checkMode(true);
        reference.updateMatrixWorld(true);
        // Follow triangle indices so the textured shuttle and non-indexed sedans use the same check.
        const result = batch.geometry;
        let offset = 0;
        for (const door of source) {
          check(door.material === batch.material && door.castShadow === batch.castShadow &&
                door.receiveShadow === batch.receiveShadow, id + " door finish or shadow flags");
          const geo = door.geometry.clone().applyMatrix4(door.matrixWorld);
          const count = geo.index?.count ?? geo.attributes.position.count;
          for (const [key, attr] of Object.entries(geo.attributes)) {
            const actual = result.attributes[key];
            check(actual?.itemSize === attr.itemSize, id + " missing door attribute " + key);
            const getters = ["getX", "getY", "getZ", "getW"].slice(0, attr.itemSize);
            for (let j = 0; j < count; j++) {
              const i = geo.index ? geo.index.getX(j) : j;
              const k = result.index ? result.index.getX(offset+j) : offset+j;
              for (const get of getters) check(Math.abs(attr[get](i)-actual[get](k)) < 1e-6,
                id + " closed door " + key + " at " + (offset+j));
            }
          }
          offset += count;
        }
        check(offset === (result.index?.count ?? result.attributes.position.count), id + " closed triangle count");

        const rear = id === "shuttle" ? 10 : 1;
        for (const [slot,fraction,closed] of [[0,.37,false],[rear,.72,false],[0,0,false],[rear,0,true]]) {
          fleet.door(car,slot,fraction);
          fleet.door(reference,slot,fraction);
          checkMode(closed);
          car.updateMatrixWorld(true);
          reference.updateMatrixWorld(true);
          check(moving.every((p,i) => p.geometry === source[i].geometry &&
            p.matrixWorld.equals(source[i].matrixWorld)), id + " articulated door pose");
        }
      }
      const models = Object.keys(seats);
      check(Object.keys(fleet.specs).sort().join() === [...models].sort().join(), "Unexpected fleet catalogue");
      const bodies = new Set();
      let occupied = 0;
      for (const id of models) {
        const model = fleet.create(id), other = fleet.create(id), spec = fleet.specs[id];
        const body = model.getObjectByName("body");
        check(body?.isMesh && body.geometry.attributes.position.count > 3, id + " has no car body");
        check(!bodies.has(body.geometry), id + " reuses another vehicle's body");
        bodies.add(body.geometry);
        check(body.geometry === other.getObjectByName("body").geometry, id + " body geometry is not shared between instances");
        check(spec.seats === seats[id], id + " seat capacity");
        const doors = model.children.filter(p => /^(bus-)?door-/.test(p.name));
        const doorsOnOther = doors.map(p => other.getObjectByName(p.name));
        model.updateMatrixWorld();
        other.updateMatrixWorld();
        const closed = doors.map(p => p.matrix.clone());
        checkClosedDoors(id,other);
        const positions = new Set();
        for (let slot = 0; slot < spec.seats; slot++) {
          const seat = fleet.seat(model, slot), entry = fleet.entry(model, slot);
          check(seat && entry && [...seat.toArray(), ...entry.toArray()].every(Number.isFinite), id + " seat/entry " + slot);
          check(Math.abs(seat.x) <= spec.width/2 && Math.abs(seat.z) <= spec.length/2, id + " seat outside vehicle " + slot);
          positions.add(seat.toArray().join());
          fleet.occupant(model, slot, true);
          const person = model.getObjectByName("occupant-" + slot);
          check(person?.visible && person.position.equals(seat), id + " occupant " + slot);
          check(!other.getObjectByName(person.name), id + " occupant leaks into another instance");
          fleet.door(model, slot, 1);
          model.updateMatrixWorld();
          if (id !== "pcx") {
            check(doors.some((p, i) => !p.matrix.equals(closed[i])), id + " seat has no opening door " + slot);
            check(doorsOnOther.every((p, i) => p.matrix.equals(closed[i])), id + " shared door pose");
          }
          if(id==="roadster"||id==="cybercab"){
            const panel=model.getObjectByName("door-"+slot),sibling=model.getObjectByName("door-"+(1-slot));
            const rest=other.getObjectByName(panel.name);
            check(panel.position.equals(rest.position)&&sibling.quaternion.equals(rest.quaternion),id+" wing hinge or opposite door moved");
            // Follow a point near the rear seam in body space as each door swings out and up.
            const tip=new THREE.Vector3(0,0,-1.6),before=rest.localToWorld(tip.clone()),after=panel.localToWorld(tip.clone());
            check(after.y>before.y+1.1&&Math.sign(seat.x)*(after.x-before.x)>.37,id+" wing failed to lift clear of the seat");
            check(Math.sign(entry.x)===Math.sign(seat.x)&&Math.abs(entry.x)>spec.width/2,id+" entrance on wrong side");
          }
          fleet.door(model, slot, 0);
          model.updateMatrixWorld();
          check(doors.every((p, i) => p.matrix.equals(closed[i])), id + " door cannot close " + slot);
          fleet.occupant(model, slot, false);
          check(!person.visible, id + " occupant did not leave");
          occupied++;
        }
        check(positions.size === spec.seats && !fleet.seat(model, spec.seats), id + " seat overlap or excess capacity");
        if (id === "roadster") {
          const lift = model.getObjectByName("thrusters"), rear = model.getObjectByName("boost-nozzles");
          const wing = model.getObjectByName("rocket-wing"), stowedHeight = wing.position.y;
          const exhaustVisible = bell => bell.getObjectByName("jet").visible;
          check(lift.children.length === 6 && rear.children.length === 4, "Rocket nozzle layout");
          check(!lift.visible && !rear.children.some(exhaustVisible), "Rocket parked with active jets");
          fleet.thrust(model, 0, true, .1);
          check(!lift.visible && rear.children.every(exhaustVisible), "Ground boost deploys the wrong nozzles");
          for (let frame = 0; frame < 12; frame++) fleet.thrust(model, 1, false, .1);
          check(lift.visible && lift.children.every(exhaustVisible) && !rear.children.some(exhaustVisible), "Vertical lift nozzles");
          check(wing.position.y > stowedHeight + .20 && !other.getObjectByName("thrusters").visible, "Rocket wing or clone isolation");
          fleet.thrust(model, .33, true, .1);
          check(lift.visible && rear.children.every(exhaustVisible), "Rocket descent with boost");
          for (let frame = 0; frame < 12; frame++) fleet.thrust(model, 0, false, .1);
          check(!lift.visible && Math.abs(wing.position.y - stowedHeight) < .001, "Rocket landing did not stow the hardware");
        }
        const roof = model.getObjectByName("soft-top");
        check(Boolean(roof) === (id === "sl63"), id + " soft-top availability");
        if (roof) {
          const stowed = other.getObjectByName("soft-top"), rest = roof.matrix.clone();
          fleet.roof(model, .5);
          roof.updateMatrix();
          check(roof.visible && !roof.matrix.equals(rest), "SL 63 has no folding motion");
          fleet.roof(model, 1);
          check(!roof.visible && stowed.visible, "SL 63 soft top does not stow independently");
          fleet.roof(model, 0);
          roof.updateMatrix();
          check(roof.visible && roof.matrix.equals(rest), "SL 63 soft top fails to close");
        }

        // Far parking indices address the concatenated visible vertices of the resting rig.
        const baked = fleet.parkedGeometry(id);
        let offset = 0;
        other.traverseVisible(part => {
          if (!part.isMesh || !part.geometry.attributes.color || part.userData.interior) return;
          const world = part.geometry.clone().applyMatrix4(part.matrixWorld);
          const expanded = world.index ? world.toNonIndexed() : world;
          for (const key of ["position", "color", "normal"]) {
            const source = expanded.getAttribute(key), result = baked.getAttribute(key);
            for (let i = 0; i < source.count; ++i) {
              if (Math.fround(source.getX(i)) !== result.getX(offset + i) ||
                  Math.fround(source.getY(i)) !== result.getY(offset + i) ||
                  Math.fround(source.getZ(i)) !== result.getZ(offset + i))
                throw Error(id + " parked " + key + " differs at " + (offset + i));
            }
          }
          offset += expanded.getAttribute("position").count;
        });
        check(offset === baked.getAttribute("position").count, id + " incomplete parking mesh");
      }

      const parked = FleetGeneric.ids;
      for (const id of parked) {
        const full = fleet.parkedGeometry(id), far = fleet.parkedFar(id);
        check(fleet.parked(id).geometry === full, id + " parking bypasses shared geometry");
        check(far.attributes.position.count < full.attributes.position.count / 4, id + " distance mesh too heavy");
        for (const geo of [full, far]) {
          geo.computeBoundingBox();
          const size = geo.boundingBox.getSize(new THREE.Vector3()), spec = fleet.specs[id];
          check(Math.abs(size.z - spec.length) < .12 && Math.abs(size.y - spec.height) < .06, id + " does not match its real size");
          check(geo.attributes.position.array.every(Number.isFinite) && geo.attributes.normal.array.every(Number.isFinite), id + " NaN vertex");
        }
      }
      check(fleet.parkedFar("avante") === null, "Only generic cars have a coded distance mesh");
      return {models: models.length, seats: occupied, distanceModels: parked.length};
    });
    assert.deepEqual(errors, []);
    console.log("Fleet bodies, seat positions, opening doors, folding roof and parking meshes passed", results);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
