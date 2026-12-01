const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "vehicles.js"), "utf8");
const start = source.indexOf("function flightFloor(");
const end = source.indexOf("\nfunction blocksVehicle", start);
assert.ok(start >= 0 && end > start, "Roadster flightFloor helper must exist");
const helper = source.slice(start, end);

const roofs = [{x: .98, z: 1.96, top: 30}];
let samples = 0;
const context = {
  D: {spec: {wid: 2, len: 4}},
  G: {buildingAt(x, z) {
    samples++;
    return roofs.find(r => Math.abs(r.x - x) < .01 && Math.abs(r.z - z) < .01) || null;
  }},
  surfY: () => 10,
  localPoint: (x, z, yaw, side, forward) => [x + side, z + forward],
  Math
};
vm.createContext(context);
vm.runInContext(helper + "\nthis.result = flightFloor(0, 0, 0);", context);
assert.ok(Math.abs(context.result - 20.12) < 1e-9);
assert.equal(samples, 9, "all nine chassis footprint samples must be checked");

roofs.length = 0;
samples = 0;
vm.runInContext("this.result = flightFloor(0, 0, 0);", context);
assert.equal(context.result, 0, "open ground must not impose an artificial flight floor");
assert.equal(samples, 9);
console.log("Roadster flight-floor tests passed");
