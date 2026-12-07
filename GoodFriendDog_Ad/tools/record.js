// =====================================================================================
// tools/record.js — turns the film web page into real files (MP4 video, still images, WAV music).
// =====================================================================================
// WHAT IT IS FOR
//   The film only exists as a web page that draws itself (ad_apple.html, which uses bgm.js for
//   its music). To get a normal video file, this script opens that page in Google Chrome by
//   remote control, lets the page record itself, and saves the result to disk.
//
// HOW IT FITS
//   record.js (runs in Node, on your computer)  →  opens Chrome  →  loads ad_apple.html
//   The page does the actual drawing and recording (window.recordAd, window.bgmWav, render).
//   This script just starts things, waits, and copies the finished file out of the browser.
//
// HOW TO RUN (in PowerShell, from the GoodFriendDog_Ad folder; needs Node.js, Chrome, and
// "npm install puppeteer-core" done once):
// Record ad16x9.html to an MP4 with Chrome's own encoder (no ffmpeg needed).
//   node tools/record.js <output.mp4>            → the video
//   node tools/record.js --stills <folder> t1 t2  → PNG frames at those seconds (for checking)
//                                                   (note: the files are actually saved as .jpg)
//   node tools/record.js --bgm <output.wav>       → just the music, as a WAV file
// Which page: $env:AD_PAGE = "ad_apple.html" (default ad16x9.html)
//   For this film, first run:  $env:AD_PAGE = "ad_apple.html"
//
// KEY IDEAS
//   - Node.js: runs JavaScript on your computer (not in a web page), so it can read and write files.
//   - puppeteer-core: a library that lets Node control Chrome: open pages, run code inside
//     them and get results back. "-core" means it uses the Chrome already installed (CHROME below).
//   - Headless: Chrome runs with no visible window.
//   - async / await / Promise: most steps (launching Chrome, loading a page) take time.
//     A Promise is a result that will arrive later; "await" pauses this script until it arrives,
//     so the steps run in order without freezing anything.
//   - page.evaluate(fn): runs fn INSIDE the web page and sends its return value back to Node.
//
// require(...) loads a library: puppeteer-core (control Chrome), fs (files), path (file paths).
const puppeteer = require("puppeteer-core");
const fs = require("fs");
const path = require("path");
// Where Chrome is installed on this Windows computer. Change this if Chrome lives elsewhere.
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
// The page to open, as a file:/// web address. __dirname is this script's folder (tools), so ".."
// is the GoodFriendDog_Ad folder. Backslashes are turned into forward slashes for the URL.
const PAGE = "file:///" + path.join(__dirname, "..", process.env.AD_PAGE || "ad16x9.html").replace(/\\/g, "/");

// The main program. It is an "async" function so it can use "await"; the "()" at the end runs it
// straight away. The .catch at the very bottom prints any error and exits with a failure code.
(async () => {
  // Start Chrome (hidden) with a few special settings, explained below.
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: "new",
    // file pages may read each other (so the canvas can be recorded); keep timers running at full speed
    // and let the page's music start without a click
    args: ["--allow-file-access-from-files", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--enable-gpu-rasterization", "--autoplay-policy=no-user-gesture-required"],
  });
  // Open a new tab. If the page hits an error, print it here so we can see it in the terminal.
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("page error:", e.message));
  // Full HD window (1920×1080), the same size as the film's canvas.
  await page.setViewport({ width: 1920, height: 1080 });
  await page.goto(PAGE, { waitUntil: "load" });
  // Wait (up to 60 s) until the page says it has loaded all images, clips and music
  // (window.adReady) or that something went wrong (window.adError). Both are set at the end of ad_apple.html.
  await page.waitForFunction("window.adReady === true || !!window.adError", { timeout: 60000 });
  const state = await page.evaluate(() => ({ error: window.adError, fontOK: window.fontOK }));
  if (state.error) throw new Error(state.error);
  if (state.fontOK === false) console.log("note: Helvetica Neue not found, using the fallback font");

  // process.argv is the list of words typed after "node tools/record.js": argv[2] is the first one.
  if (process.argv[2] === "--stills") {
    // ---- STILLS MODE: save single frames at the given times, to check the look quickly ----
    const dir = process.argv[3];
    fs.mkdirSync(dir, { recursive: true });
    for (const t of process.argv.slice(4)) {
      // Inside the page: get any video clip to the right moment, draw the frame at t seconds
      // with render(), and return the canvas as a JPEG picture encoded as text (a "data URL").
      const data = await page.evaluate(async (s) => {
        if (window.prepareAt) await window.prepareAt(Number(s)); // seek any video clip first
        render(Number(s));
        return document.getElementById("c").toDataURL("image/jpeg", 0.85);
      }, t);
      // The data URL looks like "data:image/jpeg;base64,XXXX". Keep the part after the comma,
      // turn the base64 text back into bytes, and write them to f_<time>.jpg.
      fs.writeFileSync(path.join(dir, "f_" + t + ".jpg"), Buffer.from(data.split(",")[1], "base64"));
    }
    console.log("stills done");
  } else {
    // ---- VIDEO MODE (default) or MUSIC MODE (--bgm) ----
    // Either way the page builds a file in its memory (window.adBlob) and tells us its size.
    const bgm = process.argv[2] === "--bgm";
    const out = bgm ? process.argv[3] : process.argv[2];
    let size;
    if (bgm) {
      size = await page.evaluate(() => window.bgmWav());
    } else {
      // recordAd() plays the whole film in real time while recording it, so this line takes
      // about 75 seconds. It returns a summary (length, frames drawn, file size, music or not).
      const info = await page.evaluate(() => window.recordAd());
      console.log("recorded", info.seconds.toFixed(1) + " s,", info.frames, "frames drawn,", (info.size / 1e6).toFixed(1), "MB,", info.audio ? "with music" : "no music");
      size = info.size;
    }
    // Copy the file out of the browser into Node. A big video can't be sent in one go, so we ask
    // for it in 4 MB pieces (window.readBlob returns each piece as base64 text), turn each back
    // into bytes, join them, and write the finished file to disk.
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
