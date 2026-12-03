// node tools/review-street-views.cjs <game URL> <output directory> [comma-separated camera keys] [--recheck]
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");
const reviewDirectory = path.join(__dirname, "../project/reviews/campus-realism/field-review");

async function main() {
  const args = process.argv.slice(2);
  const recheck = args.includes("--recheck");
  const [gameUrl, outputDirectory, selection] = args.filter(arg => arg !== "--recheck");
  const cameras = require(path.join(reviewDirectory, recheck ? "recheck/cameras.json" : "survey/street-cameras.json"));
  if (!gameUrl || !outputDirectory) throw Error("Expected a game URL and output directory");
  const wanted = selection && new Set(selection.split(",").map(number => number.trim()));
  const views = cameras.filter(view => !wanted || wanted.has(view.d));
  if (wanted && views.length !== wanted.size) throw Error("Unknown camera key in " + selection);
  const url = new URL(gameUrl);
  for (const [key, value] of Object.entries({ server: "off", tut: "0", mode: "single", role: "student", sw: "0" })) {
    url.searchParams.set(key, value);
  }
  if (!url.searchParams.has("gfx")) url.searchParams.set("gfx", "mid");
  fs.mkdirSync(outputDirectory, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || undefined,
    args: process.env.CHROME_ANGLE ? ["--use-angle=" + process.env.CHROME_ANGLE] : []
  });
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 500 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(url.href, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.ZoneArts?.ready && window.ZoneEng?.ready &&
      window.ZoneSouth?.ready && window.ZoneHumSoc?.ready && window.ZoneNatsci?.ready &&
      window.IBKCenter?.ready && window.SKHall?.ready && window.Forest?.ready && window.B200?.ready &&
      window.B138?.ready && window.B300?.ready &&
      (!document.querySelector('script[data-idle*="sculpture-studios.js"]') || window.SculptureStudios), null, { timeout: 160000 });
    for (let i = 0; i < 5; i++) {
      const newGame = page.locator('#gm-title [data-a="new"]');
      if (await newGame.isVisible()) await newGame.click();
      const student = page.getByRole("button", { name: /합격통지서를 내민다/ });
      if (await student.isVisible()) await student.click();
      await page.waitForTimeout(180);
    }
    await page.waitForFunction(() => window.__rpg?.started);
    await page.evaluate(() => {
      const g = window.__g;
      g.closeCard();
      g.setSpeed(0);
      g.t = 28 * 1440 + 780;
      window.President?.setWeather?.("clear");
      for (const key of ["lbNpc", "lbMe", "lbMarker", "lbLandmark", "lbDong", "lbTour"]) window.UIOpt?.set(key, false);
      window.UIOpt?.set("lbBuilding", "off");
      window.QuestNav?.set("marker", false);
      window.QuestNav?.set("trail", false);
      Object.defineProperty(window.FieldLink, "view", { get: () => window.streetReviewCamera });
      g.renderer.setPixelRatio(1);
    });
    for (const view of views) {
      const data = await page.evaluate(async ({ site, height, yaw, pitch, hfov, at, lookHeight }) => {
        const g = window.__g, [x, z] = site, y = Roads.surfaceH(x, z) + height;
        const rad = Math.PI / 180, azimuth = yaw * rad, tilt = pitch * rad;
        const aspect = 1.6, fov = 2 * Math.atan(Math.tan(hfov * rad / 2) / aspect) / rad;
        const eye = [x, y, z], lookAt = [x + 25 * Math.cos(tilt) * Math.sin(azimuth),
          y + 25 * Math.sin(tilt), z - 25 * Math.cos(tilt) * Math.cos(azimuth)];
        if (lookHeight != null) lookAt.splice(0, 3, at[0], Roads.surfaceH(...at) + lookHeight, at[1]);
        Object.assign(g.P, { x, z, route: [], mt: null });
        window.streetReviewCamera = { eye, lookAt, fov, aspect };
        await new Promise(resolve => setTimeout(resolve, 420));
        const camera = g.camera;
        Object.assign(camera, { fov, aspect });
        camera.position.fromArray(eye);
        camera.up.set(0, 1, 0);
        camera.lookAt(...lookAt);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld(true);
        g.renderer.render(g.scene, camera);
        if (g.renderer.getContext().isContextLost()) throw Error("WebGL context lost");
        const image = document.createElement("canvas");
        image.width = 640;
        image.height = 400;
        image.getContext("2d").drawImage(g.renderer.domElement, 0, 0, image.width, image.height);
        return image.toDataURL("image/jpeg", 0.89).split(",")[1];
      }, view);
      fs.writeFileSync(path.join(outputDirectory, view.d + ".jpg"), Buffer.from(data, "base64"));
    }
    if (errors.length) throw Error([...new Set(errors)].join("\n"));
    console.log("Captured " + views.length + " street views");
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
