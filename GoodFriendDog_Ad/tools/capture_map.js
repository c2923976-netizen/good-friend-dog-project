// tools/capture_map.js — iPhone- 放大现场地图的截图,每个快速过滤器都打开, 用于广告。
// 打开网页应用程序 Chrome (3x3x3x3x3x3x3x844=1170x2532,与其他应用相仿大小),
// 继续 My Dog ,即现场地图,将过滤器逐个翻转,并在每一步后保存一张照片。
//   节点 tools/capture_map.js [AP URL] (运行自 GoodFriendDog_Ad; 默认= GitHub 应用页数
// 写作 assets/app/map_0_lucky.png ... map_5_alert_card.png
const puppeteer = require("puppeteer-core");
const path = require("path");

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const URL = process.argv[2] || "https://c2923976-netizen.github.io/good-friend-dog/";
const OUT = path.join(__dirname, "..", "assets", "app");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new" });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await page.goto(URL, { waitUntil: "networkidle2", timeout: 60000 });
  await wait(6000); // 播放启动动画后，App 自动进入主界面

  // React Native Web 将 accessibilityLabel 转成 aria-label，因此可以通过该标签定位按钮。
  const tap = async (label) => {
    await page.waitForSelector(`[aria-label="${label}"]`, { timeout: 15000 });
    await page.click(`[aria-label="${label}"]`);
  };
  const shot = async (name, ms = 2500) => {
    await wait(ms); // 等待地图瓦片加载并完成缩放
    await page.screenshot({ path: path.join(OUT, name) });
    console.log("saved", name);
  };

  await tap("Open the live map");
  await shot("map_0_lucky.png", 4000);
  await tap("Show Friends");     await shot("map_1_friends.png");
  await tap("Show Dog parks");   await shot("map_2_parks.png");
  await tap("Show Vets");        await shot("map_3_vets.png");
  await tap("Show Lost alerts"); await shot("map_4_alerts.png");

  // 点击 Biscuit 的红色走失标记，打开提醒卡片
  const pins = await page.$$(".leaflet-marker-icon");
  for (const pin of pins) {
    const red = await pin.evaluate((el) => el.innerHTML.includes("#FF3B30") && el.innerHTML.includes("34px"));
    if (red) { await pin.click(); break; }
  }
  await shot("map_5_alert_card.png", 1500);
  await browser.close();
})();
