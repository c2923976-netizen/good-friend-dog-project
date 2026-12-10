// =====================================================================================
// tools/record.js - 将电影网页变成真实文件(MP4视频、静态图像、WAV音乐)。
// =====================================================================================
// 它是为了什么
//   影片仅作为图画本身的网页存在( )ad_apple.html,其中的用途 bgm.js 用于为2004年
//   获取普通视频文件, 此脚本打开谷歌的页面 Chrome 年
//   远程控制,让页面记录自己,并将结果保存到磁盘中。
//
// 如何利用
//   record.js (在节点运行,在您的计算机上) 打开 Chrome  负载 负荷 ad_apple.html
//   实际绘图和记录()window.recordAd, window.bgmWav),请参考。
//   这个脚本只是启动一些东西,等待, 复制浏览器里的完成文件。
//
// 如何运行 (在电闪电中,从 GoodFriendDog_Ad 需要文件夹; 文件夹; 需要; 需要文件夹;需要;需要文件夹;需要文件夹;需要;需要文件夹 Node.js, Chrome,和
// 安装木偶核心装置 完成一次 : 来
// 记录 ad16x9.html MP4 的 MP4 和 Chrome自己的编码器( 不需要 ffmpeg )。
//   结节点 tools/record.js <output.mp4视频
//   节点,结结节,结结结结结 tools/record.js - still < polder > t1 t2 秒数的 PNG 框架( 检查)
//                                                   (注:文件实际上被保存为.jpg)
//   节点 tools/record.js -- bgm < 区域 < -- gm <output.wav音乐,就像WAV文件,我,我,我,我,
// 中选页:$env: 来AD_PAGE = "ad_apple.html" (违约) ad16x9.html)
//   这部电影的第一期:$env:,我...,我...,我...,我...,我AD_PAGE = "ad_apple.html"
//
// 入门要点
//   - Node.js:运行 JavaScript 使用计算机(不是网页),以便阅读和写文件。
//   -木偶核心:一个让节点控制图书馆 Chrome:打开页面,在内部运行代码
//     核心"的意思是它使用 Chrome 已经安装( CHROME 下)。
//   - 无头: Chrome 运行时没有可见窗口。
//   - 停止/等待/承诺:大多数步骤(发射) Chrome,装入一页)需要时间。
//     承诺是稍后会到的结局 “等待”会暂停剧本直到它到达, 等它到达,
//     步骤的运行 没有任何冻结。
//   - page.evaluate(年):运行 INSIDE 网页,并将其返回值发送回节点。
//
// 需要(...) 装入库: 木偶核心( 控制) Chrome),第 条(文件),路径(文件路径),第 条。
const puppeteer = require("puppeteer-core");
const fs = require("fs");
const path = require("path");
// 处 处 Chrome 将您更改此操作WindW 计算机 Chrome 生活在别处。
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
// 要打开的页面, 以文件 // Web 地址
// 是 GoodFriendDog_Ad 后线将转换为URL 前线。。,请参看 URL 的后线。
const PAGE = "file:///" + path.join(__dirname, "..", process.env.AD_PAGE || "ad16x9.html").replace(/\\/g, "/");

// 主程序。 它是一个“ async” 函数, 以便使用“ 等待” ; 结尾的“ () ” 运行它“ 等待”
// 。 抓取点在最底部, 打印出错误和退出, 并使用失败代码。
(async () => {
  // 开始 Chrome (隐藏) 有几个特殊设置,说明如下。
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: "new",
    // 文件页可以相互阅读(以便可以记录画布);保持全速运行的计时器
    // 让页面的音乐不单击而开始
    args: ["--allow-file-access-from-files", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--enable-gpu-rasterization", "--autoplay-policy=no-user-gesture-required"],
  });
  // 打开一个新标签。 如果页面遇到错误, 请在此打印, 这样我们就可以在终端中看到它。
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("page error:", e.message));
  // 与电影画布大小相同的全HD窗口(190x1000)
  await page.setViewport({ width: 1920, height: 1080 });
  await page.goto(PAGE, { waitUntil: "load" });
  // 等待(最多60秒)直到页面上显示它已经装入了所有图像、剪辑和音乐
  // (window.adReady或某事出了问题() 冰 冰淇淋window.adError两者均在 ad_apple.html.
  await page.waitForFunction("window.adReady === true || !!window.adError", { timeout: 60000 });
  const state = await page.evaluate(() => ({ error: window.adError, fontOK: window.fontOK }));
  if (state.error) throw new Error(state.error);
  if (state.fontOK === false) console.log("note: Helvetica Neue not found, using the fallback font");

  // process.argv 键入“节点”之后的单词列表 tools/record.js":argv[2]是第一个。
  if (process.argv[2] === "--stills") {
    // - SVLLS MODE:在给定的时间保存单个框架, 以便快速检查外观 ~
    const dir = process.argv[3];
    fs.mkdirSync(dir, { recursive: true });
    for (const t of process.argv.slice(4)) {
      // 页面内部: 获取任何视频剪贴到合适的时间, 以 t 秒为刻度绘制框架
      // 将画布作为 JPEG 图片( 数据 URL ) 返回文本( 数据 URL )。
      const data = await page.evaluate(async (s) => {
        if (window.prepareAt) await window.prepareAt(Number(s)); // 先寻找视频剪辑
        render(Number(s));
        return document.getElementById("c").toDataURL("image/jpeg", 0.85);
      }, t);
      // 数据 URL 看起来像“ 数据: 图像/ jpeg; base64, XXXX ”。 部分保留在逗号之后,
      // 将基数64 文本返回到字节, 并将其写成 f_ <time>.jpg。
      fs.writeFileSync(path.join(dir, "f_" + t + ".jpg"), Buffer.from(data.split(",")[1], "base64"));
    }
    console.log("stills done");
  } else {
    // - VIDEO 示范模式(违约)或示范模式(--bgm) -
    // 要么是页面在存储中创建文件( 以该页面的方式)window.adBlob告诉我们它的大小,我说
    const bgm = process.argv[2] === "--bgm";
    const out = bgm ? process.argv[3] : process.argv[2];
    let size;
    if (bgm) {
      size = await page.evaluate(() => window.bgmWav());
    } else {
      // recordAd() 实时播放整个电影,同时录制,所以这行需要
      // 大约75秒。 它返回摘要( 长度、 框架、 文件大小、 音乐或不)。
      const info = await page.evaluate(() => window.recordAd());
      console.log("recorded", info.seconds.toFixed(1) + " s,", info.frames, "frames drawn,", (info.size / 1e6).toFixed(1), "MB,", info.audio ? "with music" : "no music");
      size = info.size;
    }
    // 将文件从浏览器复制到节点。 大视频不能一一发送, 所以我们询问
    // 4MB(含汞量), 4MB(含汞量), 4MB(含汞量), 4MB(含汞量),window.readBlob 返回每个块作为基数64 文本返回,返回每个返回,然后向后翻
    // 将字节以内,加入它们,并将完成的文件写入磁盘。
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
