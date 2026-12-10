/*
  ===========================================================================
  GoodFriendDog - 云云固件,智能狗狗牌
  ===========================================================================

  这婊子 做什么
  - 显示标记当前“模式”的标记 RGB LED 和嗡嗡声: 和 蜂鸣器: 和 蜂鸣器:
      自我识别(蓝色):慢的向上向下消退, 正常的休息状态。
      绿色:绿色绿色3秒加一个简短双声。
      LOST( 红) : 快速红色闪亮, 每三秒钟哔哔哔, 并且
                          小 OLED 屏幕打开“ 丢失” 消息。
      CHECKIN(橙色):两眼快速橙色眨眼,然后回到身份识别。
  - 连接到 Wi-Fi 并每两秒询问我们的网络服务器
    狗牌应该包含在 Node-RED ) 仪表板)
  - 记得闪闪记忆中的LOST状态, 所以它会保持重置后LOST状态
    或者一个平板电池 直到有人给狗留下痕迹,我找找狗
  - 也可以在串行监视器中键入单字母命令来测试它。

  董事会和partpart 和part part 包括
  - 名为D0、D1、D2的ESP32板(见XAO风格)。
  - RGB LEDD1上 绿色 D1 蓝色 D2 上 蓝色 D2 上 红色
             (每个彩腿都经过了220 ohm抵抗者),我...,我...
  - D3上活动嗡嗡机模块(针是LOW时发出蜂鸣声)。
  - 128x64 OLED 屏幕(SSD1306型)在 I2C:SDA = D4, SL = D5上
    I2C 地址 0x3C 或 0x3D (素描自动找到)。
  - 可选 GPS 模块:TX线转到D7,调换FF
    默认( 显示 GFD_GPS_BAUD 直至硬件检查完成。

  如何解决
  1. 在以下各栏中安装ESP32板包 Arduino IDE (董事经理) 、
  2. 在工具 " 栏下挑取您的板块,在工具 " 港下挑取右端端。
  3. 确保 arduino_secrets.h 此文件夹中存在( 见下文)。
  4. 点击上传(右键键)。

  服务监测器 萨
  - 打开工具> 串行监视器, 并设定速度为 115200 baud。
  - 你会看到这样的信息,比如"",你看到了这样的信息,你看到了这样的信息,OLED 准备"""""""Weare"SreadyOLED 尚未检测到 ” 甜甜 甜 甜
    “服务器模式:丢失”或“公共服务器配置缺失”。
  - 键入信函并按 Enter 键发送命令:
      i = 身份, f = 朋友, l = 遗失, x = 发现(恢复身份),
      c=报到,d=自动演示,b=测试嗡嗡声,
      1/ 2 / 3 = 光光仅红/ 绿/ 蓝色 LED 输入2秒
      g = 显示或隐藏原 = 显示或隐藏原 GPS 数据(仅当 GPS 启用))/(c)/Help

  秘书处,
  - 和 Wi-Fi 名称, Wi-Fi 密码、服务器地址、设备密码和密码
    HTTPS 证书已存在 "arduino_secrets.h"。 该文件被,
    最终不会上 GitHub复制 ", 复制 ", 复制件 "arduino_secrets.example.h",
    重命名为 ", 敬", 敬 "arduino_secrets.h并填充你自己的价值观。
  ===========================================================================
*/

// 与ESP32板包配套的图书馆(已编好代码):
#include <Wire.h>             // I2C巴士,过去经常和 OLED 屏幕屏幕屏幕
#include <WiFi.h>             // 连接到 Wi-Fi 网络
#include <HTTPClient.h>       // 请求网络( 如浏览器一样)
#include <WiFiClientSecure.h> // HTTPS = 加密网络请求
#include <Preferences.h>      // 闪存中保留小值( 断电后用过)( 关闭

// 董事会使用 Wi-Fi 和本地文件的 HTTPS 设置。
// 包含检查文件是否存在文件。如果文件不存在,我们使用空(_H)
// 素描仍然可以编译(但不会上线)。
#if __has_include("arduino_secrets.h") // 只有在机密文件存在的情况下
#include "arduino_secrets.h" // 读取该设置的私密设置
#else // 使用空占位符
const char* wifiName = ""; // 无 无无 Wi-Fi 名称名称
const char* wifiPassword = ""; // 无 无 Wi-Fi 密码
const char* publicServer = ""; // 没有服务器地址
const char* devicePassword = ""; // 没有设备密码
const char* rootCertificate = ""; // 没有 HTTPP 证书
#endif

// 保留 GPS 断开 until 模块 UART 电压和保温校验。
// 设置套套 GFD_GPS_BAUD 仅在硬件测试后在本地信头中显示。
// (UART = 简单的序列连接。 Baud = 速度,每秒比特。
//  0 " 表示GPS 关关关关关关关关关关关 GPS 编纂以下代码
#ifndef GFD_GPS_BAUD // 如果秘密文件没有设置它........................
#define GFD_GPS_BAUD 0 // ...GPS 停止( 速度 0)( 速度
#endif

#if GFD_GPS_BAUD > 0 // GPS 仅当下代码 GPS 开
// =真实 = 复制原始 GPS 文本到串行监视器( 与“ g” 相混合)。
bool showGpsSerial = false; // 生生 GPS 开始隐藏输出

// 读取任何 GPS 模块自上次发送以来已发送。
// 输入: 无。 输出: 无 (它可以将数据打印到序列监视器)。
void readGpsSerial() { // 帮助帮助: 排干 GPS 连续串端端
  // 限制每个环圈所处理的字节 RGB 和嗡嗡声时间保持反应。
  // 序号1是第二个连号港口,连接到 GPS 模块。
  for (int count = 0; count < 64 && Serial1.available(); ++count) {
    const int byteRead = Serial1.read(); // 从 和 GPS
    if (showGpsSerial && byteRead >= 0) Serial.write(static_cast<uint8_t>(byteRead)); // 需要时, 将它转发到计算机
  }
}
#endif
// 服务器上此狗牌的网址( 路径)。
const char* tagPath = "/gfd/tag/GFD-3F9C"; // 服务器上 Luckuckucky 狗牌路径的 URL 路径
// “ queue” 是一个单行邮箱。 背景网络任务会让
// 从服务器上最新模式的这里, 循环 () 将它接收。
QueueHandle_t cloudModes = nullptr; // 空 直到空 startNetwork() 创建

// 标记可以输入的四种模式。
enum Mode { IDENTITY, FRIEND, LOST, CHECKIN }; // 四个可能的狗牌模式

// 多数兼容模块在这两个 I2C 地址之一回答。
// 0 指“尚未找到”;;; 含“尚未找到”; 指“尚未找到”; 指“尚未找到”; startScreen(a) 填充真实地址。
uint8_t screenAddress = 0; // 屏幕的 I2C 地址( 0 = 找不到)

// 向屏幕发送短顺序的命令或像素。
// 输入:类型 = 0x00 表示“这些是命令”, 0x40 表示“这些是像素”。
//         字节 = 要发送的数据, 计数 = 有多少字节。
// 产出:无。
void sendToScreen(uint8_t type, const uint8_t* bytes, size_t count) { // 帮助助手: 给屏幕发送一 I2C 消息
  Wire.beginTransmission(screenAddress); // 开始对屏幕聊天
  Wire.write(type); // 说“命令”或“像素”
  Wire.write(bytes, count); // 发送字节
  Wire.endTransmission(); // 完成; 屏幕现在对屏幕起作用
}

// 曾经真实 OLED 已经找到并设置。
bool screenReady = false; // 开始于虚假开始于 startScreen() 认定它

// 所需的丢失电文的三条像素数据中枢线。
// 每个数字是字母的一列: 其 7 个最小位数是 7 像素
// 从上到下(1 = 像素)。 每封信都是 5 列+ 1 空格。
const uint8_t lostMessage[][66] = { // 字节列表: 3 条文字行的像素列
  {0,65,127,65,0,0,0,0,0,0,0,0,126,9,9,9,126,0,127,2,12,2,127,0,0,0,0,0,0,0,127,64,64,64,64,0,62,65,65,65,62,0,70,73,73,73,49,0,1,1,127,1,1,0,0,80,48,0,0,0}, // 第1行: "我已失去"
  {127,9,9,9,6,0,127,64,64,64,64,0,127,73,73,73,65,0,126,9,9,9,126,0,70,73,73,73,49,0,127,73,73,73,65,0,0,0,0,0,0,0,1,1,127,1,1,0,126,9,9,9,126,0,127,8,20,34,65,0,127,73,73,73,65,0}, // 第2行: "采取前 "
  {127,2,12,2,127,0,127,73,73,73,65,0,0,0,0,0,0,0,127,8,8,8,127,0,62,65,65,65,62,0,127,2,12,2,127,0,127,73,73,73,65,0} // 第三行: "我回家"
};
// 以上三行中每一行有多少列数据真正使用。
const uint8_t lineWidths[] = {60,66,42}; // 第1、2和3行中用列列

// 查找 OLED,设置它,并把它丢失的信息 写进它的记忆。
// 屏幕关闭( dark), 直到狗牌进入 LOST 模式。
// 输入:无。 输出:无(集) screenAddress 和 screenReady).
void startScreen() { // 帮助助手: 准备屏幕一次
  // 启动 I2C：SDA 接 D4，SCL 接 D5，速率为每秒 100,000 位。
  Wire.begin(D4, D5, 100000); // SDA = D4, SCL = D5
  // 试两个共同地址 endTransmission如果设备响应,返回 0。
  for (uint8_t address : {0x3C, 0x3D}) { // 尝试先 0x3C, 然后 0x3D
    Wire.beginTransmission(address); // 锁定这个地址
    if (Wire.endTransmission() == 0) { // 答称设备答
      screenAddress = address; // 记住屏幕地址
      screenReady = true; // 标记屏幕为可用
      break; // 找到它:停止搜索
    }
  }
  if (!screenReady) { // 没有回应屏幕
    Serial.println("OLED not detected"); // 报表缺少的屏幕
    return; // 休假假期休假假期 startScreen() 早
  }

  // 配置配置 OLED最后的命令会让它黑暗到迷失。
  // 这些十六进制数是标准 SSD1306 设置命令(大小、对比度、 和 ) 、 和
  // 屏幕数据表上的显示器。
  const uint8_t init[] = { // 字节列表: SSD1306 启动命令( 播放停止)
    0xAE,0xD5,0x80,0xA8,0x3F,0xD3,0x00,0x40,
    0x8D,0x14,0x20,0x00,0xA1,0xC8,0xDA,0x12,
    0x81,0x7F,0xD9,0xF1,0xDB,0x40,0xA4,0xA6
  };
  sendToScreen(0x00, init, sizeof(init)); // 将启动配方作为命令发送到

  // 清除整个屏幕:选择 0-127 列和 0-7 页
  // (“页”是8像素高的乐队,8页=64像素),
  // 然后发送64个区块,共16个空字节 = 1024 字节 = 每一个像素关闭。
  const uint8_t fullScreen[] = {0x21,0,127,0x22,0,7}; // 字节列表: “全屏” 绘图区域
  const uint8_t blank[16] = {}; // 0=16 深柱形,16字节为 0 = 16 黑
  sendToScreen(0x00, fullScreen, sizeof(fullScreen)); // 选择整个屏幕作为绘图区域
  for (int block = 0; block < 64; block++) sendToScreen(0x40, blank, sizeof(blank)); // 64 x 16 字节 = 每一个像素关闭

  // 以双倍大小、 中心显示的三条文字线, 分别绘制。
  for (uint8_t line = 0; line < 3; line++) { // 消息的线条 0, 1, 2
    // 每封信有五栏,每栏翻一番,留下一等分数。,每栏翻一等。
    // 每6个数据列中 就有11个像素出现在屏幕上 10个
    const uint8_t width = lineWidths[line] / 6 * 11; // 屏幕上此行宽度, 以像素表示
    // 开始位置, 以128像素屏幕为中心, 并居中。
    const uint8_t left = (128 - width) / 2; // 左左边边距,以线线居中
    // 像素[0] = 线上半部,像素[1] = 底部半部。
    uint8_t pixels[2][121] = {}; // 启动的全部零( dark)
    uint8_t output = 0; // 大图中的下一条自由列
    for (uint8_t column = 0; column < lineWidths[line]; column++) { // 穿过每个小列
      // 每6个列是字母之间的间隔: 保持1像素宽度。
      if (column % 6 == 5) { // 这是空白列吗?
        output++; // 留空列
        continue; // 跳转到下一列
      }

      // 垂直双倍的像素, 垂直横过两个 8 像素 OLED 页面。
      // 每1位变为2位 1位 (二进制11=3), 共14个高像素。
      uint16_t tallColumn = 0; // 柱子伸展至16点
      for (uint8_t bit = 0; bit < 7; bit++) { // 每一个7点的看
        if (lostMessage[line][column] & (1 << bit)) tallColumn |= 3 << (2 * bit); // 点点? 然后点2点
      }
      // 写列两次( 双宽度)。 低 8 位数会写到顶部
      // 页面,高8位( > 8)到底页。
      pixels[0][output] = pixels[0][output + 1] = uint8_t(tallColumn); // 上8点, 复制到 2 列
      pixels[1][output] = pixels[1][output + 1] = uint8_t(tallColumn >> 8); // 底部 8 点, 复制到 2 列
      output += 2; // 移动两个大列
    }

    // 将上半部,然后是下半部 送到屏幕上正确的地方,我看,
    for (uint8_t half = 0; half < 2; half++) { // 0 = 上部, 中1 = 底部
      // 使用第1-2、3-4和5-6页(第0页和第7页空空作为边距)。
      const uint8_t page = 1 + line * 2 + half; // 用于此半的屏幕页面
      // 0x21 = 设定的列区域, 0x22 = 设定的页面区域。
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
const int redPin = D10; // 红腿 LED 插针 D10
const int greenPin = D1; // D1针上的绿腿
const int bluePin = D2; // D2针上蓝色腿D2
const int buzzerPin = D3; // 插针D3上I/O线

// 设计颜色:红色、绿色和蓝色亮度从0到255。
const uint8_t friendColour[] = {94, 148, 80}; // 绿色 {R, G, B} 朋友绿色 {
const uint8_t identityColour[] = {102, 114, 192}; // 身份 蓝色 {R, G, B}
const uint8_t lostColour[] = {210, 96, 79}; // 丢失红色{R, G, B}红色{
const uint8_t checkinColour[] = {224, 129, 47}; // 检查橙色 {R, G, B}橙色


// ─ 状态变量(狗牌运行时标记为“ 模拟 ” ) ─ ─ 状态变量(狗牌运行时标记为“
Mode mode = IDENTITY;              // 显示模式
unsigned long started;             // 当前模式开始时 miss 毫克() 时间
bool demo = false;                 // = 由模式本身通过周期('d')
Preferences tagMemory;             // 访问闪存存储 借着
bool memoryReady = false;          // 如果闪闪记忆正确打开, 则为真
int testOutput = -1;               // LED 正在用 1/2/3, -1 = 无测试
unsigned long testStarted = 0;     // 时间 : LED 开始测试
bool testingBuzzer = false;        // 正在运行“ b” 嗡嗡播放测试时为真实
unsigned long buzzerTestStarted = 0; // 启动嗡嗡播放器测试时 miss miss () 的时间

// 切换到新模式。
// 输入: 下一个 = 切换到模式。 输出: 无。
// 也转动 OLED 启用/关闭并保存 LOST 状态以保存闪存。
void setMode(Mode next) { // 帮助工具: 切换标记到新模式
  // 只有当我们进入或离开LOST:0xAF=屏幕打开,0xAE=屏幕关闭时,我们才会这样做。
  if (screenReady && (mode == LOST) != (next == LOST)) { // 只有我们进进出出 迷路
    const uint8_t command = next == LOST ? 0xAF : 0xAE; // 选择“ 屏幕打开” 或“ 屏幕关闭”
    sendToScreen(0x00, &command, 1); // 发送一个命令
  }
  // 只有在换电时才能保存丢失的门卡,所以断电无法清除。
  // ("锁"是一直持续到它被故意重置为止的),我...,我...,我...
  //  仅写入更改也避免闪存耗尽
  if (memoryReady && (mode == LOST) != (next == LOST)) { // 内存确定, 并且LOST正在改变?
    tagMemory.putBool("lost", next == LOST); // 但真实的(亏损)或虚妄的(没有亏损)除外
  }
  mode = next; // 记住新模式新模式
  // miss() = 毫秒。 自棋盘开始以来, 我们保存它, 这样我们就可以
  // 然后再研究一下我们在这个模式下待了多久。
  started = millis(); // 重新启动模式的时钟
}

// 点着 RGB LED 颜色。
// 输入值: 颜色 = {red, 绿色, 蓝色} 值 0-255
//         亮度 = 0 (off) 到 255 (全色)。 输出: 无。
// 三个频道关闭后 零开关的亮度 10 5 10
// analogWrite使用 PWM: 它快速地闪烁/ 关闭 点亮 LED.
void showColour(const uint8_t colour[], unsigned int brightness) { // 辅助辅助工具: 点亮 LED 颜色颜色中的
  analogWrite(redPin, colour[0] * brightness / 255); // 红色部分, 由亮度缩放
  analogWrite(greenPin, colour[1] * brightness / 255); // 绿色部分, 以亮度为缩放
  analogWrite(bluePin, colour[2] * brightness / 255); // 蓝色部分, 由亮度缩放蓝色部分蓝色部分, 由
}

// 读取新的服务器命令。 离线或无效的回复让显示单独存在。
// 此选项作为单独的背景“ 任务” 运行( 如第二个小型程序),
// 网络请求的缓慢 永远不要冻结 LED 和回路铃声()。
// 未用输入:未用输入(需要 xTaskCreate产出:永远不返回。,我很好,
// 服务器回复为服务器 JSON 例如, {{{“mode':} {{{{{{“mode':}} {{
void readCloudMode(void*) { // 背景任务: 调查服务器
  String previous;                // 我们接受的最后一个模式文本
  uint64_t previousRevision = 0;  // 我们接受的最近一个“更新”号码
  while (true) { // 永远重复重复永远重复
    // 仅在 Wi-Fi 和 时间设置
    // 互联网(17000-00秒=2023年晚) HTPS需要真实日期。: 茶 茶 茶 茶
    if (WiFi.status() == WL_CONNECTED && time(nullptr) > 1700000000) { // 网络和时钟设置???
      WiFiClientSecure client; // 安全( HTTPS) 连接
      // 只信任一个证书符合我们的 root 证书的服务器。
      client.setCACert(rootCertificate); // 检查服务器的身份
      HTTPClient request; // 一项网上请求
      // 如果服务器不回答, 2.5秒后放弃。
      request.setConnectTimeout(2500); // 最大 2.5 s 连接
      request.setTimeout(2500); // 最大2.5秒等待答案 最多2.5秒
      // 完整地址 = 服务器地址 + 此狗牌路径。
      if (request.begin(client, String(publicServer) + tagPath)) { // 准备请求;真实=准备
        // 以此标记( 以此标记) 登录到服务器( )HTTP 基本认证) 提 交 交 人
        request.setAuthorization("tag", devicePassword); // 用户“tag”+设备密码
        // Get= 要求服务器提供数据。 HTTP_CODE_OK (200) = 成功。
        if (request.GET() == HTTP_CODE_OK) { // 发送 GET 并检查 200
          const String json = request.getString(); // 整个答复全文全文
          // 简单 JSON 阅读时没有图书馆: 找到“ 模式 ”, 然后
          // 之后的结肠,然后是下两段引号之间的文字。
          // indexOf返回 -1,如果找不到某个东西。
          const int key = json.indexOf("\"mode\""); // 答复中“模式”出现于
          const int colon = key < 0 ? -1 : json.indexOf(':', key + 6); // 以“ 模式” 后结号
          const int firstQuote = colon < 0 ? -1 : json.indexOf('"', colon + 1); // 数值开开开引用
          const int lastQuote = firstQuote < 0 ? -1 : json.indexOf('"', firstQuote + 1); // 数值的结束引号报价
          if (lastQuote > firstQuote) { // 找到两个报价?
            const String value = json.substring(firstQuote + 1, lastQuote); // 模式文本, e.g"丢失"
            // 在服务器收到明确命令之前更新为零。
            // 在“更新”之后读取数字:(strtour 将文本转换为数字)。
            const int revisionKey = json.indexOf("\"updated\""); // 显示“ 更新” 的位置
            const int colonAt = revisionKey < 0 ? -1 : json.indexOf(':', revisionKey + 9); // 更新后结号
            const uint64_t revision = colonAt < 0 ? 0 : strtoull(json.c_str() + colonAt + 1, nullptr, 10); // 更新编号(如果缺少 0 )
            // 仅对新命令( 新编号或新模式文本) 作出反应。
            if (revision > 0 && (revision != previousRevision || value != previous)) { // 真正的命令是新的吗???!!!
              // Node-RED 找到身份了
              Mode next; // 我们将切换到模式
              if (value == "lost") next = LOST; // “丢失” - > 最低损失
              else if (value == "identity") next = IDENTITY; // “身份” - > 身份
              else if (value == "friend") next = FRIEND; // "朋友" - 朋友
              else if (value == "checkin") next = CHECKIN; // "检查" - > CHECKIN
              // 未知模式文本: 忽略它, 等待 2 s 并重试。
              else { request.end(); vTaskDelay(pdMS_TO_TICKS(2000)); continue; } // 关闭关闭, 等待 2 s, 重新开始循环,
              // 在信箱中设置新模式( 替换旧模式)。
              xQueueOverwrite(cloudModes, &next); // 双向()
              previous = value; // 记住此模式文本
              previousRevision = revision; // 记住此更新编号
              Serial.println("Server mode: " + value); // 记录新模式新模式
            }
          }
        }
        request.end(); // 关闭连接 关闭连接
      }
    }
    // 等2秒钟再问服务器,再问,
    vTaskDelay(pdMS_TO_TICKS(2000)); // 暂停2000 毫秒的任务
  }
}

// 连接连接到 Wi-Fi,设置时钟并启动背景服务器任务。
// 输入:无。输出:无。如果缺少秘密,则不做任何事情。
void startNetwork() { // 帮助: 开始: 开始 Wi-Fi 服务器任务
  // [0] 是第一个字符;如果为空,则该设置没有被填入。
  if (!wifiName[0] || !publicServer[0] || !devicePassword[0] || !rootCertificate[0]) { // 任何秘密设置丢失吗??????
    Serial.println("Public server configuration is missing"); // 解释为什么我们不接线
    return; // 休假假期休假 startNetwork() 早早
  }

  // 制作服务器模式的单行邮箱。
  cloudModes = xQueueCreate(1, sizeof(Mode)); // 带有 1 模式空间的 mailbox
  if (!cloudModes) return; // 无法创建它:放弃

  // STA=“站”:加入一个现有 Wi-Fi 网络( 不创建网络)。
  WiFi.mode(WIFI_STA); // 将正正对正对等正对对正对 Wi-Fi 网络
  WiFi.setAutoReconnect(true); // 如果 Wi-Fi 滴滴滴滴
  WiFi.begin(wifiName, wifiPassword); // 开始连接( 背景运行)
  // TLS 对照主机名和当前日期验证服务器证书。
  // configTime 网间时间服务器(NTP),:0=UTC。
  configTime(0, 0, "time.cloudflare.com", "pool.ntp.org"); // 要求两个互联网时间服务器的时间
  // 开始 readCloudMode 优先级 1, 共8192字节的内存。
  xTaskCreate(readCloudMode, "cloud-mode", 8192, nullptr, 1, nullptr); // 运行中 readCloudMode 环绕()()()
}

// 打开或关闭嗡嗡声,使每个模式的蜂鸣模式。
// 输入: 已经过 = 毫秒。 自当前模式开始。
void updateBuzzer(unsigned long elapsed) { // 帮助帮助程序: 模式的嗡嗡模式
  // 活动嗡嗡声有一个固定的音轨。 使每个模式的节奏变慢。
  bool beep = false; // 以“ 无声音” 开头
  // 测试声波持续150米 20秒 20秒
  if (testingBuzzer && millis() - buzzerTestStarted >= 150) testingBuzzer = false; // 150 毫秒后完成测试声
  switch (mode) { // 选择当前模式的节奏
    case FRIEND: // 朋友:快乐双声双哔
      // 短声(0-70米)、暂停、更长的音(130-280米)。
      beep = elapsed < 70 || (elapsed >= 130 && elapsed < 280); // 清晨0-70米和130-280米
      break; // 处理完本案后本案
    case LOST: { // 丢失: 提醒
      // 3000 每隔3秒重复一次模式: 两次快速哔声。
      unsigned long phase = elapsed % 3000; // 3-第二个周期中的位置
      beep = phase < 110 || (phase >= 220 && phase < 330); // 和220-330 毫秒
      break; // 处理完本案后本案
    }
    // 入帐开始时,100米响一声,我叫了一百米,我
    case CHECKIN: beep = elapsed < 100; break; // 仅在前100分钟才有蜂鸣声
    // 身份是沉默的。
    case IDENTITY: break; // 无声音音
  }
  // 当I/O 针低时模块会发出声音。
  digitalWrite(buzzerPin, beep || testingBuzzer ? LOW : HIGH); // 轻轻轻轻轻
}

// 设置 () 运行一次, 当董事会授权或重置时。
void setup() { // 电源运行一次
  // 立好门铃,保持高音,花就马上响起来。
  pinMode(buzzerPin, OUTPUT); // 铃铃响针发出信号
  digitalWrite(buzzerPin, HIGH); // 高高音=低音嗡嗡声
  pinMode(redPin, OUTPUT); // 红针是一个输出红色红色针
  pinMode(greenPin, OUTPUT); // 绿色针是一个输出绿色针
  pinMode(bluePin, OUTPUT); // 蓝色针是一个输出蓝色针是一个输出
  // 启动序列监视器连接 115200 Baud。
  Serial.begin(115200); // USB 115200 Baud 时发来的信息
#if GFD_GPS_BAUD > 0 // 仅在 GPS 开关
  // 仅从接收开始。 模块 TX 必须使用兼容的接口。
  // D7 接收; -1 表示没有传输针。
  Serial1.begin(GFD_GPS_BAUD, SERIAL_8N1, D7, -1); // GPS 速度, 8N1 格式, RX = D7, 无 TX
#endif
  startScreen(); // 并准备 OLED
  // 开放我们的存储区,称为“好友” (假=读写)。
  memoryReady = tagMemory.begin("goodfrienddog", false); // 如果存储打开, 则为真实
  // 如果狗牌在关闭前是LOST, 请重试 LOST。
  setMode(memoryReady && tagMemory.getBool("lost", false) ? LOST : IDENTITY); // 恢复记忆中的丧失, 其他身份
  startNetwork(); // 开始 Wi-Fi 服务器任务
}

// 循环() 一次又一次地运行( 大约每10 分钟在这里运行一次)。
// 永远不会等太久,所以 LED 和蜂鸣动画保持平稳。
void loop() { // 一次又一次运行
#if GFD_GPS_BAUD > 0 // 仅在 GPS 开关
  readGpsSerial(); // 任何 GPS 数据数据数据
#endif
  // 从服务器检查信箱中新模式( 0 = 不等待)。
  Mode next; // 信箱模式的空格
  if (cloudModes && xQueueReceive(cloudModes, &next, 0) == pdPASS) { // 信箱存在, 并且有新模式?
    // 虽然LOST, 但只接受“ 丢失” 或“ 身份”(=发现), 因此
    // 丢失的狗标记不能被错误地转换为朋友或入场。
    if (mode != LOST || next == LOST || next == IDENTITY) { // 允许更改吗?
      demo = false; // 服务器命令结束演示
      testOutput = -1; // 服务器命令结束任何 LED 测试
      setMode(next); // 显示服务器模式
    }
  }
  // 命令: i=身份, f=朋友, l=遗失, x=发现,
  // c = 报到,d = 自动演示。
  // (另(b)=蜂鸣器测试,g= GPS 输出输出, 1/2/3=, 1/2/3= LED 测试 pin
  while (Serial.available()) { // 正在等待打印信函时重复字
    char command = Serial.read(); // 选择下一个已键入字母
    if (command == 'g') { // g = GPS 打开/关闭输出/关闭输出/
#if GFD_GPS_BAUD > 0 // 仅在 GPS 开关
      showGpsSerial = !showGpsSerial; // 翻翻真实/假
      Serial.println(showGpsSerial ? "GPS serial on" : "GPS serial off"); // 说:新 GPS 输出状态
#else // 何时 GPS 关闭
      Serial.println("GPS serial disabled pending hardware verification"); // 解释 GPS 禁用
#endif
    } else if (command == 'b') { // b = 嗡嗡声测试
      testingBuzzer = true; // 开始测试哔声
      buzzerTestStarted = millis(); // 记起当它开始的时候,
    } else if (command == 'x') { // x= 找到
      demo = false; // 停止演示
      setMode(IDENTITY); // 返回身份后身份
    } else if (command == 'l') { // l=损失
      demo = false; // 停止演示
      setMode(LOST); // 显示丢失模式
    } else if (mode != LOST) { // 仅在未丢失时其它字母
      // 以下命令被忽略, 而狗牌是 LOST。
      // 1 = D10, 2 = D1, 3 = D2。 测试每个物理输出两秒钟。
      if (command >= '1' && command <= '3') { // 是一、二还是三??
        const int outputs[] = {D10, D1, D2}; // 三个, 三个 3 3 3 LED 按键顺序排列的一列针
        // 命令 - “ 1” 将字符“ 1” 、“ 2” 、“ 3” 转换为 0, 1, 2。
        testOutput = outputs[command - '1']; // 选择此密钥的针针
        testStarted = millis(); // 开始二秒测试计时器
      }
      switch (command) { // 选择与字母匹配的模式
        case 'i': demo = false; setMode(IDENTITY); break; // i=身份识别
        case 'f': demo = false; setMode(FRIEND); break; // f=朋友
        case 'c': demo = false; setMode(CHECKIN); break; // c=报到
        case 'd': demo = true; setMode(IDENTITY); break; // d=自动降压
      }
    }
  }

  // 我们处于当前模式中的时间( ms) 长到什么时间。 使用 mugs () 代替
  // 拖延让我们在不停止整个计划的情况下计时,我...,我...,我......,我
  const unsigned long elapsed = millis() - started; // 自此模式开始时间
  updateBuzzer(elapsed); // 播放这个时刻的嗡嗡播放节奏

  // LED 弹簧口口口口口声声声声声声响: 光线口口
  // 跳过下面的普通颜色代码, 并使用“ 返回”。
  if (testOutput >= 0 && mode != LOST && millis() - testStarted < 2000) { // LED 测试运行( 而不是丢失)?
    analogWrite(redPin, redPin == testOutput ? 160 : 0); // 仅在测试针线时红色红色红红红
    analogWrite(greenPin, greenPin == testOutput ? 160 : 0); // 绿色的,只有经试验的针,
    analogWrite(bluePin, bluePin == testOutput ? 160 : 0); // 蓝蓝色的,只有经测试的针蓝色的,蓝色的,
    delay(10); // 短暂停短暂停
    return; // 这次跳过模式颜色
  }
  testOutput = -1; // 测试过:清除

  // 绘制 LED 当前模式的样式。
  switch (mode) { // 在当前模式下运行光光模式
    case IDENTITY: { // 蓝色淡淡淡
      // 每三秒钟就一次上下下下 来
      // 斜坡为 0 - > 1500 - > 0; 亮度为 12 (dimm) - > 255 - > 12。
      unsigned int phase = elapsed % 3000; // 3- 秒周期内的位置位置
      unsigned int ramp = phase < 1500 ? phase : 3000 - phase; // 向上倒数计数,然后向下返回
      showColour(identityColour, 12 + ramp * 243 / 1500); // 12至255 亮度
      // 在演示模式下,在4.5秒后继续到Friend, 收到
      if (demo && elapsed >= 4500) setMode(FRIEND); // 4.5秒后开始演示
      break; // 处理完本案后本案
    }
    case FRIEND: // 绿色固固
      // 绿色保持固态三秒钟。
      showColour(friendColour, 255); // 绿色的
      // 然后去CHECKIN(民主)或返回身份确认。
      if (elapsed >= 3000) setMode(demo ? CHECKIN : IDENTITY); // 3s 后3s 后,继续
      break; // 处理完本案后本案
    case LOST: // 红色闪亮
      // 250米以上+250米以下 = 每秒两发闪光 = = = 2
      // LOST没有时间限制:它一直持续到“找到”或“身份”。
      showColour(lostColour, elapsed % 500 < 250 ? 255 : 0); // 250米以上,250米以下
      break; // 处理完本案后本案
    case CHECKIN: // 双眨两眼橙橙色
      // 两眼短橙色眨眼,然后回到蓝色。
      // 零 -180米 关闭 360 -540米 关闭 返回身份识别系统900米 收到
      showColour(checkinColour, elapsed < 180 || (elapsed >= 360 && elapsed < 540) ? 255 : 0); // 依据时间而定/ 出 开 开 开 开 开
      if (elapsed >= 900) setMode(IDENTITY); // 900 毫秒后返回蓝色蓝色
      break; // 处理完本案后本案
  }
  // 短短的10分钟暂停, 循环每秒运行100次左右。
  delay(10); // 等待 10 时 10
}
