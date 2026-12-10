// hardware/usb-bridge/usbTagBridge.js 一台小网络服务器 上笔记本电脑上 传递丢失/发现到一个狗牌
// 插入插由插插插插插 USB.
//
// 为什么: 板上有一个 USB 没有电缆电缆没有 Wi-Fi 应用程序可以调用地址。 此桥给它一个: 应用程序发送
// “丢失”或“正常”至 http://<laptop>:3210/tag/<id>/status桥将检查密钥 然后排第一种
// 字母后输入董事会的序列端口 (“l” = 丢失, “x” = 找到), 和输入, “l” = 丢失, “x” = 找到, 和 键入 Arduino序列监视器 好吃 ,
//
// 如何运行(在终端上,笔记本电脑上):,
//   设置环境变量(,请参见)GFD_BRIDGE_KEY 需要时,要保守秘密,然后
//   节点 usbTagBridge.js
//
// SETTINS(环境变量,有默认值):
//   GFD_BRIDGE_KEY  - 呼叫者必须发送到“ X- Tag- Key” 信头( 无默认: 需要) 的秘密
//   GFD_BRIDGE_HOST - 哪个网络要监听( 默认 127.0.0.1 = 仅此笔记本电脑)
//   GFD_BRIDGE_PORT - 端口(违约 3210)
//   GFD_TAG_ID      - 地址中的标记代号(默认 GFD-3F9C) 、 和
//   GFD_SERIAL_PORT - 董事会 USB 默认 COM11 连续端口

// 节点的内建模块( 无需安装): http = 建立一个网络服务器, Name, http = making a web ser execFile = 运行另一个程序, = 运行另一个程序, = 运行另一个程序, = 运行另一个程序, = 运行另一个程序,
// assimize = 将旧的“回回回”函数转换为我们可以的函数 `await`.
const http = require("node:http"); // Web 服务器工具
const { execFile } = require("node:child_process"); // 让我们运行另一个程序( PowerShell)
const { promisify } = require("node:util"); // 要创建的辅助工具 execFile 等待等待

// runFile方案完成后完成的承诺
const runFile = promisify(execFile); // execFile 我们能够等待
// 从环境读取设置。 `name: other = "x"` = 以 process.env.name,称它为,就叫它,就叫它,就叫 `other`,
// 如果未设置,则使用“x”(默认损坏)。
const { GFD_BRIDGE_KEY: key, GFD_BRIDGE_HOST: host = "127.0.0.1", // 密钥, 并监听地址( 只默认此笔记本电脑)
  GFD_TAG_ID: tagId = "GFD-3F9C", GFD_SERIAL_PORT: serialPort = "COM11" } = process.env; // 狗牌狗牌id 和 董事会的 COM 端口, 默认
// 端口以数字表示(环境变量总是文本)
const port = Number(process.env.GFD_BRIDGE_PORT || 3210); // 端口号, 如果未设置, 3210, 则3210

// 启动前的安全检查: 密钥必须设置, 连号端口必须像 COM1, COM11...
// (/COM[1.9][0-9] *美元/=“COM”+不以0开头的号码。)由于港口名称是
// 稍后放入 PowerShell 命令, 所以只有安全检查的值可以去那里。
if (!key || !/^COM[1-9][0-9]*$/.test(serialPort)) { // 没有密钥, 或奇怪的端口名称?.........
  throw new Error("Set GFD_BRIDGE_KEY and a valid Windows serial port."); // 以明确信息停止程序
}

// 唯一的答案是 解决这座桥 来 来 来 来 来 来 来 来 、 来 e.g/TAT/GFD-3F9C/地位
const path = "/tag/" + encodeURIComponent(tagId) + "/status"; // 允许的 URL 路径
// 串串行端口的队列队列:只有一个命令可以一次使用端口。每个新命令都等待
// 前一( 承诺链 )。 Promise.resolve() = “已完成”开始。
let serialQueue = Promise.resolve(); // 空队列:没有等待等待

// 给董事会寄一封信 USB.
// 命令 (“l” 或“x” )。 输出 : 保证在 Powershell 将其写入港口后完成。
function sendSerial(command) { // 帮助工具: 键入棋盘中的单字母
  // COM 端口在以上验证,指令从两个立体中选定。
  // 小型PowerShell脚本:以115200 Baud(固件使用速度)打开端口,写这封信,
  // 并总是关闭端口(最后 ), 即使书写失败。
  const script = [ // PowerShell 脚本, 每条目一行
    "$ErrorActionPreference = 'Stop'", // 停止第一个错误
    "$port = [System.IO.Ports.SerialPort]::new('" + serialPort + "', 115200)", // 创建串串行端点
    "try { $port.Open(); $port.Write('" + command + "') } finally { $port.Dispose() }", // 打开,写字母,总是关闭,写字母,总是关闭,总是
  ].join("\n"); // 与新线条一起粘结线
  // 等待上一个命令, 然后运行 PowerShell( 隐藏窗口, 5秒后放弃)Name
  const result = serialQueue.then(() => runFile("powershell.exe", // 运行于上一个命令完成后
    ["-NoProfile", "-NonInteractive", "-Command", script], // PowerShell 选项和脚本
    { windowsHide: true, timeout: 5000 })); // 窗口没有, 5 秒后将其杀死
  // 下一个命令等待此命令; 抓取( (() ) = > {}) 命令, 失败的命令不会阻挡所有后继命令( )
  serialQueue = result.catch(() => {}); // 保持队列在失败时甚至保持队列
  return result; // 让呼叫者等待此命令
}

// 回答有状态代码( 200 OK, 404 找不到...) 和小的请求 JSON 体体天体
function reply(response, status, body) { // 辅助工具:发送 JSON 答答答
  response.writeHead(status, { "Content-Type": "application/json" }); // 状态代码+“这是 JSON"
  response.end(JSON.stringify(body)); // 将对象翻转为文本并完成
}

// 网络服务器。 此函数运行于每个到达的请求。
http.createServer(async (request, response) => { // 创建服务器; 运行按要求
  // 1. 只允许“POST/tag/<id>/status”;其他任何物品 404(未找到)
  if (request.method !== "POST" || request.url !== path) { // 错误的方法还是错误的地址??!!!!
    return reply(response, 404, { error: "No matching USB tag" }); // 答404和停止
  }
  // 2. 秘密钥匙必须与其他401号密钥匹配(不允许)
  if (request.headers["x-tag-key"] !== key) { // 键头丢失还是错误?!!
    return reply(response, 401, { error: "Invalid demo key" }); // 回答 401 和停止
  }
  // 3. 地位微小;拒绝256个字节以上的任何申请 +413(太大)
  if (Number(request.headers["content-length"]) > 256) { // 宣布体型太大?????
    return reply(response, 413, { error: "Status request too large" }); // 回答413和停止
  }

  // 4. 阅读尸体(它成碎片, "chunks"),并获得{状态: "丢失", "正常" ),从中取出{状态: "丢失", "正常" }
  let status; // 将持有“ 丢失” 或“ 正常”
  try { // 跳跳到抓取的错误
    let body = ""; // 迄今收集的正文文本
    for await (const chunk of request) { // 逐块读取身体的块
      body += chunk; // 添加此项
      // 如果有人发送超过256个字符而不包含内容长度, 则早期停止
      if (body.length > 256) throw new Error("Status request too large");
    }
    // ({ status } =...) 将“ status” 字段从解析的字段中除去 JSON
    ({ status } = JSON.parse(body)); // 改为“状态”字段 JSON
    if (status !== "lost" && status !== "normal") throw new Error("Invalid status"); // 这两字只允许
  } catch { // 试块中的任何问题
    // 坏 JSON或一个词,而不是丢失/正常 400(要求不妥) 、 或 或
    return reply(response, 400, { error: "Expected lost or normal" }); // 回答 400 和停止
  }

  // 5. 传递给董事会: "l"=丢失模式, "x"=发现(恢复正常)。 200=完成,503=,503=,503=,50= USB 不详。
  try { // USB 跳到抓取错误
    await sendSerial(status === "lost" ? "l" : "x"); // 丢失 l, 找到 x; 等待发送
    reply(response, 200, { status, tagId }); // 回答200,我们所做的
  } catch { // Powowshell 或端口失败
    reply(response, 503, { error: "USB serial unavailable" }); // 回答503: 鸡蛋 USB 不详
  }
}).listen(port, host, () => console.log("USB tag bridge at http://" + host + ":" + port)); // 开始听
