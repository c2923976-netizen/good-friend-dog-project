// Record ad16x9.html to an MP4 with Chrome's own encoder (no ffmpeg needed).
//   node tools/record.js <output.mp4>            → the video
//   node tools/record.js --stills <folder> t1 t2  → PNG frames at those seconds (for checking)
// Which page: $env:AD_PAGE = "ad_apple.html" (default ad16x9.html)
const puppeteer = require("puppeteer-core");
const fs = require("fs");
const path = require("path");
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PAGE = "file:///" + path.join(__dirname, "..", process.env.AD_PAGE || "ad16x9.html").replace(/\\/g, "/");

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: "new",
    // file pages may read each other (so the canvas can be recorded); keep timers running at full speed
    // and let the page's music start without a click
    args: ["--allow-file-access-from-files", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--enable-gpu-rasterization", "--autoplay-policy=no-user-gesture-required"],
  });
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("page error:", e.message));
  await page.setViewport({ width: 1920, height: 1080 });
  await page.goto(PAGE, { waitUntil: "load" });
  await page.waitForFunction("window.adReady === true || !!window.adError", { timeout: 60000 });
  const state = await page.evaluate(() => ({ error: window.adError, fontOK: window.fontOK }));
  if (state.error) throw new Error(state.error);
  if (state.fontOK === false) console.log("note: Helvetica Neue not found, using the fallback font");

  if (process.argv[2] === "--stills") {
    const dir = process.argv[3];
    fs.mkdirSync(dir, { recursive: true });
    for (const t of process.argv.slice(4)) {
      const data = await page.evaluate(async (s) => {
        if (window.prepareAt) await window.prepareAt(Number(s)); // seek any video clip first
        render(Number(s));
        return document.getElementById("c").toDataURL("image/jpeg", 0.85);
      }, t);
      fs.writeFileSync(path.join(dir, "f_" + t + ".jpg"), Buffer.from(data.split(",")[1], "base64"));
    }
    console.log("stills done");
  } else {
    const bgm = process.argv[2] === "--bgm";
    const out = bgm ? process.argv[3] : process.argv[2];
    let size;
    if (bgm) {
      size = await page.evaluate(() => window.bgmWav());
    } else {
      const info = await page.evaluate(() => window.recordAd());
      console.log("recorded", info.seconds.toFixed(1) + " s,", info.frames, "frames drawn,", (info.size / 1e6).toFixed(1), "MB,", info.audio ? "with music" : "no music");
      size = info.size;
    }
    const parts = [];
    const STEP = 4 * 1024 * 1024;
    for (let from = 0; from < size; from += STEP) {
      parts.push(Buffer.from(await page.evaluate((f, l) => window.readBlob(f, l), from, STEP), "base64"));
    }
    fs.writeFileSync(out, Buffer.concat(parts));
    console.log("saved", out);
  }
  await browser.close();
})().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
