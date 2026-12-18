const sharp = require("sharp");
const S = process.env.SHOTS_DIR.replace(/\/?$/, "/");
const OUT = require("path").join(__dirname, "../../assets/img/shots/");
require("fs").mkdirSync(OUT, { recursive: true });
const frames = { default: "vertical-tabs", horizontal: "horizontal-tabs", win98: "windows-98", arc: "arc", home: "arc-home" };
// Only the three looks in the "Anything" section get a crop.
const CROPPED = ["horizontal", "win98", "arc"];
const only = process.argv.slice(2);
(async () => {
  const meta = await sharp(S + "vertical-tabs.png").metadata();
  console.log("master", meta.width, meta.height, meta.hasAlpha);
  // corner radius: first opaque pixel on the top row
  const { data, info } = await sharp(S + "vertical-tabs.png").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x = 0; while (data[(x) * 4 + 3] < 128) x++; console.log("top-row first opaque x =", x);
  let y = 0; while (data[(y * info.width) * 4 + 3] < 128) y++; console.log("left-col first opaque y =", y);
  for (const [name, file] of Object.entries(frames)) {
    if (only.length && !only.includes(name)) continue;
    const src = S + file + ".png";
    for (const w of [720, 1080, 1440, 1920]) {
      const img = sharp(src).resize({ width: w });
      await img.clone().avif({ quality: 55, effort: 6 }).toFile(`${OUT}${name}-${w}.avif`);
      await img.clone().webp({ quality: 80, alphaQuality: 90 }).toFile(`${OUT}${name}-${w}.webp`);
    }
    if (CROPPED.includes(name)) {
      for (const w of [480, 720, 1080, 1440]) {
        const img = sharp(src).extract({ left: 0, top: 0, width: 1440, height: 960 }).resize({ width: w });
        await img.clone().avif({ quality: 55, effort: 6 }).toFile(`${OUT}${name}-crop-${w}.avif`);
        await img.clone().webp({ quality: 80, alphaQuality: 90 }).toFile(`${OUT}${name}-crop-${w}.webp`);
      }
    }
  }
})();
