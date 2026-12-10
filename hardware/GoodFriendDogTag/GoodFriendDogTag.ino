/*
 * ===================== Good Friend Dog - 智能狗狗牌=========================
 *
 * 这婊子 做什么
 *   这是狗狗牌上的程序,我用狗狗牌
 *   - An RGB LED (一个红、绿和蓝色部分的光亮) 显示
 *     狗的当前状态 颜色和眨眼模式。
 *   - 一点点 OLED 屏幕屏幕显示“丢失”消息,但仅在
 *     狗被标记为丢失。 屏幕其余时间为黑暗。
 *   - 狗牌使它自己小 Wi-Fi 网络 (“ 热点 ” )。
 *     电话应用程序连接它,发送“丢失”或“正常”给狗牌。
 *   - 也可以通过打单字母来测试一切 来测试
 *     和 Arduino 串序监视监视器( 无) Wi-Fi 需要)) 冰 冰 冰 冰 冰冻
 *
 * 四届(国家)的的的的四届(国家 TAG
 *   身份=正常:蓝色光慢慢向上向下淡化。
 *   朋友 附近有只好狗 绿色的3秒钟 来
 *   LOST = 狗丢失:红色闪光每秒两次+屏幕信息。
 *   CHECKIN=快速"你好": 两只短橙色眨眼。
 *
 * 董事会和partpart 和part part 包括
 *   - 使用Dn 牌(D1,D2,...)的ESP32董事会,
 *     例如,见种子工作室XAO ESP32板。
 *   - RGB LED: 红腿 - > D10,绿腿 - > D1,蓝色腿 - > D2。
 *     每条腿都经过220奥姆抵抗器 血压
 *   - OLED 屏幕 (128 x 64 像素, I2C 类型,) 、 e.gSSD1306):: 豆 豆腐
 *     SDA - > D4, SL - > D5. 代码在地址 0x3C 或 0x3D 上找到。
 *   (I2C = 董事会与屏幕等小部分交谈的双线方式
 *
 * 如何解决
 *   1. 在 Arduino 内。
 *   2. 如果尚未安装ESP32版块支持( 董事会管理器)。
 *   3. 在工具理事会下选择您的ESP32板,并选择右端端口。
 *   4. 点击上传箭头。
 *
 * 服务监测器 萨
 *   打开工具> 串行监视器, 并设定速度为 115200 baud。
 *   您应该看到这样的消息, 例如 ""OLED 或"或" 已经准备好或"OLED 尚未检测到 ” 、 和 、
 *   以及热点 IP 地址或注释 Wi-Fi 缺少设置。
 *   键入字母并按 Enter 键以更改模式:
 *     i = 身份,f = 朋友,l = 遗失,x = 发现(恢复正常), =
 *     c = 报到,d = 自动演示(通过模式进行循环)。
 *
 * 秘书处秘书处(秘书处)Wi-Fi 名称、密码和标记键)
 *   这些不是这个档案里住的,而是这个,这些是"",这些是""""arduino_secrets.h",
 *   无法被上传到 GitHub.
 *   复制件 "arduino_secrets.example.h”,将副本改名为
 *   "arduino_secrets.h并填充自己的价值
 *   没有那个文件 草图仍然在运行,但是,我...,我..................... Wi-Fi 关闭。
 * ===========================================================================
 */

// 图书馆(我们借用的现成代码):, 我哋借咗個
#include <Wire.h>       // I2C通讯,过去经常和 OLED 屏幕
#include <WiFi.h>       // 让ESP32 创建 Wi-Fi 网络
#include <WebServer.h>  // 让狗牌解答来自电话的网络请求

// 复制 arduino_secrets.example.h 至 arduino_secrets.h 真实 Wi-Fi 测试。
// “ 包含” 检查是否此文件夹中存在机密文件。
// 如果存在的话,我们用它。如果不是,我们用空数值代替, 我们用空数值代替,
// 草图仍然编篡(),我画了些东西,我画了些东西Wi-Fi 也只是留下来)。
#if __has_include("arduino_secrets.h") // 只有在机密文件存在的情况下
#include "arduino_secrets.h" // 读为 Wi-Fi 名称、密码和标记键
#else // 使用空占位符
const char* wifiName = ""; // 无 无无 Wi-Fi 名称名称
const char* wifiPassword = ""; // 无 无 Wi-Fi 密码
const char* tagKey = ""; // 无狗牌键, 所以 Wi-Fi 暂不
#endif

// 手机发送状态更新的网络地址( 路由)。
// "GFD -3F9C"是这个狗的标记 狗狗的标记
const char* statusPath = "/tag/GFD-3F9C/status"; // 此标记的 URL 电话站的 URL的 URL
// 我们希望网络服务器记住的请求信头列表。
// "X -Tag -Key"携带秘密钥匙 证明手机是允许的 先生
const char* requestHeaders[] = {"X-Tag-Key"}; // 标题列表:仅狗牌键
// 网络服务器在端口80(网页的正常端口)上监听。
WebServer tagServer(80); // 80端口上的我们的网络服务器对象
// 只有在 Wi-Fi 热点已成功启动。
bool networkEnabled = false; // 开始错误: 尚未建立网络

// "Enuum"给出了固定的选项列表的名字。
// 这些是狗牌可以使用的四种模式(见上文页眉)。
enum Mode { IDENTITY, FRIEND, LOST, CHECKIN }; // 四个可能的狗牌模式

// 多数兼容模块在这两个 I2C 地址之一回答。
// 意思是"还没有找到" 意思是"还没有找到" startScreen(a) 填充真实地址。
uint8_t screenAddress = 0; // 屏幕的 I2C 地址( 0 = 找不到)

// 向屏幕发送短顺序的命令或像素。
// 输入:类型 = 0x00 表示“这些是命令”, 意思是“这些是命令”,
//                 0x40 表示“这些是画的像素”。
//         字节 = 要发送的数据, 计数 = 有多少字节。
// 输出:无(仅通过 I2C 发送数据)。
void sendToScreen(uint8_t type, const uint8_t* bytes, size_t count) { // 帮助助手: 给屏幕发送一 I2C 消息
  Wire.beginTransmission(screenAddress); // 开始对屏幕聊天
  Wire.write(type); // 说“命令”或“像素”
  Wire.write(bytes, count); // 发送字节
  Wire.endTransmission(); // 完成; 屏幕现在对屏幕起作用
}

// 一旦屏幕被发现并安装好,就属实。
bool screenReady = false; // 开始于虚假开始于 startScreen() 认定它

// 所需的丢失电文的三条像素数据中枢线。
// 每个数字都是字母一列,7 像素高。
// 数字中的每一位位数( 0 或 1) 开关一个像素, 开关或开关。
// 每封信5栏宽加1个空栏,作为空白(共计6个)。
const uint8_t lostMessage[][66] = { // 字节列表: 3 条文字行的像素列
  {0,65,127,65,0,0,0,0,0,0,0,0,126,9,9,9,126,0,127,2,12,2,127,0,0,0,0,0,0,0,127,64,64,64,64,0,62,65,65,65,62,0,70,73,73,73,49,0,1,1,127,1,1,0,0,80,48,0,0,0}, // 第1行: "我已失去"
  {127,9,9,9,6,0,127,64,64,64,64,0,127,73,73,73,65,0,126,9,9,9,126,0,70,73,73,73,49,0,127,73,73,73,65,0,0,0,0,0,0,0,1,1,127,1,1,0,126,9,9,9,126,0,127,8,20,34,65,0,127,73,73,73,65,0}, // 第2行: "采取前 "
  {127,2,12,2,127,0,127,73,73,73,65,0,0,0,0,0,0,0,127,8,8,8,127,0,62,65,65,65,62,0,127,2,12,2,127,0,127,73,73,73,65,0} // 第三行: "我回家"
};
// 这三个行中每个行究竟有多少列的数据真正使用。
const uint8_t lineWidths[] = {60,66,42}; // 第1、2和3行中用列列

// 查找 OLED 屏幕,设置它, 并绘制丢失的信息进入它。
// 屏幕关闭( dark), 直到狗被标记丢失,
// 信息已准备好,只需打开屏幕。
// 输入:无。 输出:无(集) screenAddress 和 screenReady).
void startScreen() { // 帮助助手: 准备屏幕一次
  // 启动 I2C 插针 D4(DDD,数据)和 D5(SCL,时钟)
  // 10时00赫兹(100),我,我... kHz标准 I2C 速度)。
  Wire.begin(D4, D5, 100000); // SDA = D4, SCL = D5, 100 kHz
  // 尝试两个通用屏幕地址。 如果一个答案( 结果 0 = OK),
  // 记住它,停止搜索。
  for (uint8_t address : {0x3C, 0x3D}) { // 尝试先 0x3C, 然后 0x3D
    Wire.beginTransmission(address); // 锁定这个地址
    if (Wire.endTransmission() == 0) { // 0=设备被应答
      screenAddress = address; // 记住屏幕地址
      screenReady = true; // 标记屏幕为可用
      break; // 找到它:停止搜索
    }
  }
  // 找不到屏幕: 告诉串行监视器并跳过屏幕设置。
  // 缩 LED 狗牌的一部分仍然没有屏幕, 仍然有效。
  if (!screenReady) { // 没有回应屏幕
    Serial.println("OLED not detected"); // 报表缺少的屏幕
    return; // 休假假期休假假期 startScreen() 早
  }

  // 配置配置 OLED最后的命令会让它黑暗到迷失。
  // 这些十六进制数字是屏幕上的标准设置命令
  // 数据表(大小、对比、方向、电泵等)。
  const uint8_t init[] = { // 字节列表: SSD1306 启动命令( 播放停止)
    0xAE,0xD5,0x80,0xA8,0x3F,0xD3,0x00,0x40,
    0x8D,0x14,0x20,0x00,0xA1,0xC8,0xDA,0x12,
    0x81,0x7F,0xD9,0xF1,0xDB,0x40,0xA4,0xA6
  };
  sendToScreen(0x00, init, sizeof(init)); // 将启动配方作为命令发送到

  // 先清除整个屏幕。
  // fullScreen = “草面积为0-127栏和第0-7页”(全部)。
  // “页面”是屏幕上8 像素高的条纹; 64 / 8 = 8 页。
  const uint8_t fullScreen[] = {0x21,0,127,0x22,0,7}; // 字节列表: “全屏” 绘图区域
  const uint8_t blank[16] = {}; // 0=16 深柱形,16字节为 0 = 16 黑
  sendToScreen(0x00, fullScreen, sizeof(fullScreen)); // 选择整个屏幕作为绘图区域
  // 128 x 8 = 总计1024字节,以64个区块发送,共16个空字节。
  for (int block = 0; block < 64; block++) sendToScreen(0x40, blank, sizeof(blank)); // 64个区块, 16个空字节, 64个区块,

  // 绘制信件的三行, 一次绘制一行。
  for (uint8_t line = 0; line < 3; line++) { // 消息的线条 0, 1, 2
    // 每封信有五栏,每栏翻一番,留下一等分数。,每栏翻一等。
    // 所以每封信在屏幕上 就会变成11个像素宽(5x2+1)5x2+1
    const uint8_t width = lineWidths[line] / 6 * 11; // 屏幕上此行宽度, 以像素表示
    // 开始位置, 将线置于128 像素宽度的中间。
    const uint8_t left = (128 - width) / 2; // 左左边边距,以线线居中
    // 两行像素字节:大字母的上半部分和下半部分。
    uint8_t pixels[2][121] = {}; // 开始时填满零( 全部黑暗)
    // 我们写在“像素”行里的地方。
    uint8_t output = 0; // 开始于第一列
    for (uint8_t column = 0; column < lineWidths[line]; column++) { // 穿过每个小列
      // 第六列是字母之间的间隔:留一个空像素。
      if (column % 6 == 5) { // 这是空白列吗?
        output++; // 留空列
        continue; // 跳转到下一列
      }

      // 垂直双倍的像素, 垂直横过两个 8 像素 OLED 页面。
      // 对于每像素( 比特= 1), 开关在两个像素上
      // 相互之间,7 像素字母变成14 像素高。
      uint16_t tallColumn = 0; // 柱子伸展至16点
      for (uint8_t bit = 0; bit < 7; bit++) { // 每一个7点的看
        if (lostMessage[line][column] & (1 << bit)) tallColumn |= 3 << (2 * bit); // 然后在高柱上点亮两点
      }
      // 列写写两次(将宽度翻一倍)。 下方 8 位数
      // 上页,上页8位数 (")tallColumn 底部。
      pixels[0][output] = pixels[0][output + 1] = uint8_t(tallColumn); // 上8点, 复制到 2 列
      pixels[1][output] = pixels[1][output + 1] = uint8_t(tallColumn >> 8); // 底部 8 点, 复制到 2 列
      output += 2; // 移动两个大列
    }

    // 将这条线的上半部,然后下半部, 发送到屏幕上。
    for (uint8_t half = 0; half < 2; half++) { // 0 = 上部, 中1 = 底部
      // 要绘制的页数( 8 像素条)。 第 0 页以差数形式为空。
      const uint8_t page = 1 + line * 2 + half; // 第1至2页,第1至4页...
      // 告诉屏幕绘图区域:左列. right, this one page.,请在屏幕上显示绘图区域:左列。
      const uint8_t position[] = {0x21,left,uint8_t(left + width - 1),0x22,page,page}; // 字字节列表: 半个字节的绘图区域
      sendToScreen(0x00, position, sizeof(position)); // 选择此区域
      // 发送像素, 以块数最多 16 字节( 小 I2C 消息)。
      for (uint8_t offset = 0; offset < width; offset += 16) { // 一步一步通过像素 16 一次
        const uint8_t remaining = width - offset; // 仍然剩下待发字节
        sendToScreen(0x40, pixels[half] + offset, remaining < 16 ? remaining : 16); // 一次发送最多16个字节
      }
    }
  }
  Serial.println("OLED ready"); // 汇报屏幕已准备好
}

// 每个颜色针通过它自己的220 ohm抵抗器连接。
// (抵抗者限制当前 LED 和板没有损坏
const int redPin = D10; // 红腿 LED 插针 D10
const int greenPin = D1; // D1针上的绿腿
const int bluePin = D2; // D2针上蓝色腿D2

// 设计颜色:红色、绿色和蓝色亮度从0到255。
// 每一清单内排列顺序:{red, green, blue}。
const uint8_t friendColour[] = {94, 148, 80};     // 软绿色
const uint8_t identityColour[] = {102, 114, 192}; // 平静蓝
const uint8_t lostColour[] = {210, 96, 79};       // 红色警告
const uint8_t checkinColour[] = {224, 129, 47};   // 橙橙色


// 国家静物(它们记得环运行之间的东西) :
// 标记现在在模式中。 它以正常的识别模式开始。
Mode mode = IDENTITY; // 以正常身份模式开始
// 当前模式开始时的时间( 从毫秒开始 )。
// 毫秒 = 毫秒。
unsigned long started; // 以 setMode()
// 当自动演示( 类型为“ d” ) 正在运行时, True 时。
bool demo = false; // 开始时即关闭演示

// 切换到新模式的标记。
// 输入: 下一个 = 切换到模式。 输出: 无。
// 输入 LOST 时, 也打开屏幕
// 当离开迷航时,将离去,并重新开始模式的定时器。
void setMode(Mode next) { // 帮助工具: 切换标记到新模式
  // 只有屏幕存在,我们才能触摸它。
  if (screenReady && (mode == LOST) != (next == LOST)) { // 只有我们进进出出 迷路
    // 0xAF = 屏幕打开, 0xAE = 屏幕关闭。
    const uint8_t command = next == LOST ? 0xAF : 0xAE; // 选择“ 屏幕打开” 或“ 屏幕关闭”
    sendToScreen(0x00, &command, 1); // 发送一个命令
  }
  mode = next; // 记住新模式新模式
  started = millis(); // 重新启动模式的时钟
}

// 点火 RGB LED 以一种颜色显示所选的亮度。
// 输入: 颜色 = {red, green, blue} 上面列出的 {red, green
//         亮度 = 0( 关闭) 到 255( 完整)。
// 产出:无。 analogWrite 每一个亮光都设置 如何设置 LED 腿发光
// 三个频道关闭后 零开关的亮度 10 5 10
void showColour(const uint8_t colour[], unsigned int brightness) { // 辅助辅助工具: 点亮 LED 颜色颜色中的
  analogWrite(redPin, colour[0] * brightness / 255); // 红色部分, 由亮度缩放
  analogWrite(greenPin, colour[1] * brightness / 255); // 绿色部分, 以亮度为缩放
  analogWrite(bluePin, colour[2] * brightness / 255); // 蓝色部分, 由亮度缩放蓝色部分蓝色部分, 由
}

// 启动狗牌 Wi-Fi 热点和小网络服务器 热点和小网络服务器
// 输入: 无( 使用来自机密文件的值 )。
// 产出:无 networkEnabled 如果一切都成功了,就是真的了。
void startNetwork() { // 帮助: 启动热点和网络服务器
  // 如果 Wi-Fi 或狗牌键为空( 没有机密文件)
  // 跳过 Wi-Fi“[0]”检查第一个字母:空文本没有。
  if (!wifiName[0] || !tagKey[0]) { // 丢失名称还是密钥??!!
    Serial.println("Wi-Fi setup is missing; USB test commands still work"); // 解释为什么 Wi-Fi 关闭
    return; // 休假假期休假 startNetwork() 早早
  }

  // 只有狗的终点才能接受命令, 并且只有匹配的演示键才能接受命令。
  // 请服务器保留“ X -Tag -Key” 头, 我们稍后可以检查。
  tagServer.collectHeaders(requestHeaders, 1); // 记住 1 页眉: 标记键
  // 当电话发出POST要求 statusPath,
  // 在“[( ) {...} ” (一个小的未命名函数)中运行代码。
  tagServer.on(statusPath, HTTP_POST, []() { // 登记身份路线(仅POST)
    // KEYCHECK: 没有密钥, 或错误密钥 - > 回复 401 (不允许)。
    if (!tagServer.hasHeader("X-Tag-Key") || tagServer.header("X-Tag-Key") != tagKey) { // 缺少密钥或不等于我们的密钥?!
      tagServer.send(401, "text/plain", "Invalid tag key"); // 拒绝: 401=未授权
      return; // 停止处理此请求
    }
    // “plain”=请求机构发送的电话的原始文本。
    const String status = tagServer.arg("plain"); // 读取请求正文
    // 仅允许“ 丢失” 或“ 正常 ”。 其它任何 - > 400 (错误请求)。
    if (status != "lost" && status != "normal") { // 难道两个字中没有一个是允许的吗??,我...,
      tagServer.send(400, "text/plain", "Expected lost or normal"); // 拒绝: 400 = 请求不妥
      return; // 停止处理此请求
    }

    // 有效请求:停止任何演示、开关模式和回复 200(OK)
    // 手机知道这有用,我用手机
    demo = false; // 真正的命令结束演示
    setMode(status == "lost" ? LOST : IDENTITY); // “丢失” - > 失落,“正常” - > 身份识别
    tagServer.send(200, "text/plain", status); // 回答 200 = OK, 响应状态
  });

  // 创建私密 Wi-Fi 电话可直接连结网络。
  // WIFI_AP = “接入点”模式:标记是 Wi-Fi 网络。
  WiFi.mode(WIFI_AP); // 标记成为 Wi-Fi 网络
  // 狗牌在它自己的网络上固定地址: 盖子 盖
  const IPAddress address(192, 168, 4, 1); // 标记标记的固定 IP 地址
  // 设定地址 (255.255.255.0 通常使用家用网络遮罩), 地址
  // 然后用机密文件的名称和密码启动热点。
  if (!WiFi.softAPConfig(address, address, IPAddress(255, 255, 255, 0)) || // 设置 IP、 网关和遮罩; 失败吗?
      !WiFi.softAP(wifiName, wifiPassword)) { // 启动热点; 失败吗?
    Serial.println("Could not start tag hotspot"); // 报告问题
    return; // 离开网络时不离开网络
  }

  // 一切正常: 开始听电话请求。
  tagServer.begin(); // 开始回答网络请求
  networkEnabled = true; // 记住网络正在运行
  Serial.print("Tag hotspot IP: "); // IP 地址的 IP 标签
  Serial.println(WiFi.softAPIP()); // 打印热点 IP (192.168.4.1)
}

// 设置 () 运行 OONCE 时, 董事会开关或重置。
void setup() { // 电源运行一次
  // 这三个 LED 输入输出为 pin。
  pinMode(redPin, OUTPUT); // 红针是一个输出红色红色针
  pinMode(greenPin, OUTPUT); // 绿色针是一个输出绿色针
  pinMode(bluePin, OUTPUT); // 蓝色针是一个输出蓝色针是一个输出
  // 以 115200 博德( 速度) 启动串行监视器连接。
  Serial.begin(115200); // USB 115200 Baud 时发来的信息
  startScreen(); // 并准备 OLED 屏幕
  startNetwork(); // 开始 Wi-Fi 热点( 如果存在机密)
  // 开始于正常的蓝色身份识别模式,我...,我
  setMode(IDENTITY); // 开始时的蓝色身份识别
}

// 循环() 运行一次又一次, 设置完成后, 永远运行。
void loop() { // 一次又一次运行
  // 查查电话是否发送了网络请求, 并回答它。
  if (networkEnabled) tagServer.handleClient(); // 只有在热点正在运行时
  // 命令: i=身份, f=朋友, l=遗失, x=发现,
  // c = 报到,d = 自动演示。
  // 读下每封信 等待在连续监控系统里, 一次一个, 来, 来, 来
  while (Serial.available()) { // 正在等待打印信函时重复字
    char command = Serial.read(); // 选择下一个已键入字母
    if (command == 'x') { // x= 找到
      // 找到:回到正常状态。
      demo = false; // 停止演示
      setMode(IDENTITY); // 返回身份后身份
    } else if (command == 'l') { // l=损失
      // 输了
      demo = false; // 停止演示
      setMode(LOST); // 显示丢失模式
    } else if (mode != LOST) { // 仅在未丢失时其它字母
      // 其它命令在丢失时被忽略, 所以一只迷路的狗
      // 只能通过标记( x' 或“ 正常 ” ) 来离开 LOST。
      switch (command) { // 选择与字母匹配的模式
        case 'i': demo = false; setMode(IDENTITY); break; // i=身份识别
        case 'f': demo = false; setMode(FRIEND); break; // f=朋友
        case 'c': demo = false; setMode(CHECKIN); break; // c=报到
        case 'd': demo = true; setMode(IDENTITY); break; // d=自动降压
      }
    }
  }

  // 我们目前模式中有多少毫秒。
  // 使用 m毫克而不是长延延延() 使狗牌响应( M)
  // 以新命令为方向,而光线正在动画。
  unsigned long elapsed = millis() - started; // 自此模式开始时间
  switch (mode) { // 在当前模式下运行光光模式
    case IDENTITY: { // 蓝色淡淡淡
      // 每三秒钟就一次上下下下 来
      // 阶段数 0..2999 一次又一次(%) = 剩余部分。
      unsigned int phase = elapsed % 3000; // 3- 秒周期内的位置位置
      // 上半年坡道0 - > 1500, 第二年1500 - > 0。
      unsigned int ramp = phase < 1500 ? phase : 3000 - phase; // 向上倒数计数,然后向下返回
      // 亮度从12(不完全关闭)到255(完整)。
      showColour(identityColour, 12 + ramp * 243 / 1500); // 12至255 亮度
      // 在演示模式下,在4.5秒后, 转到朋友。
      if (demo && elapsed >= 4500) setMode(FRIEND); // 4.5秒后开始演示
      break; // 处理完本案后本案
    }
    case FRIEND: // 绿色固固
      // 绿色保持固态三秒钟。
      showColour(friendColour, 255); // 绿色的
      // 然后去CHECKIN(民主)或回到正常身份。
      if (elapsed >= 3000) setMode(demo ? CHECKIN : IDENTITY); // 3s 后3s 后,继续
      break; // 处理完本案后本案
    case LOST: // 红色闪亮
      // 250米以上+250米以下 = 每秒两发闪光 = = = 2
      // 留在LOST直到找到狗标记,我叫它,我叫它
      showColour(lostColour, elapsed % 500 < 250 ? 255 : 0); // 250米以上,250米以下
      break; // 处理完本案后本案
    case CHECKIN: // 双眨两眼橙橙色
      // 两眼短橙色眨眼,然后回到蓝色。
      // 0 -180米,180 -360米,360 -540米,然后休息,我...,
      showColour(checkinColour, elapsed < 180 || (elapsed >= 360 && elapsed < 540) ? 255 : 0); // 依据时间而定/ 出 开 开 开 开 开
      // 过了九十九点后 报到手续就完成了
      if (elapsed >= 900) setMode(IDENTITY); // 900 毫秒后返回蓝色蓝色
      break; // 处理完本案后本案
  }
  // 短短的10分钟暂停, 循环每秒运行100次左右。
  delay(10); // 等待 10 时 10
}
