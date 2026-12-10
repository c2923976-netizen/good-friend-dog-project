// GoodFriendDogTagS3.ino 至 Good Friend Dog ESP32-S3 上 的 狗牌: 光+声音+屏幕
//
// 此版本可运行, 无需网络: 模式来自串行监视器( 类型字母)。
// 与应用程序的连接()Wi-Fi → Node-RED 服务器 {% this board) 是 Codex 的下一个任务 :
// 见./.README.md 下方的一切准备就绪 来来来来 setMode与
// 服务器模式和光、 嗡嗡和屏幕跟随。
//
// 四模式(与应用软件相同,), 土, 土, 土, TAG_MODES 内 data/mock.js):
//   =蓝色、呼吸、无声的朋友 =绿色3秒+快乐的鸣声,然后身份
//   失落 = 红色, 2 闪光/ 秒, 警报铃声, "I AM LOST, 请带我回家" (停留到找到为止)
//   检查中检查=橙色,2眨眼+1哔,然后识别身份
// 丢失标记保存在董事会的记忆中, 所以丢失标记即使电池变换后也仍然会丢失。
//
// WINW(见./)(见./)/(见./)(见./)(见./)(见./)(见./README.md):  RGB LED 绿色/红/蓝 绿色 4 / 5 / 6 (各各 220 x x x x x) 长腿
//                             -1-1-1-1 7型      OLED SDA Q GPIO 8 SCL GPIO 9 (均在 3V3 上)
// 试验:序列监视器,11500,型号i/f/l/x/c/d/b,以及按 Enter。

#include <Wire.h>        // I2C, 用于 OLED
#include <Preferences.h> // 电断电( 保持“ 丢失 ” ) 所幸的小型记忆

// 此狗牌的 ID: 与应用程序中的狗狗牌 ID相同 (Lucky = GFD-3F9C)
const char* tagId = "GFD-3F9C"; // 将此狗牌链接到 Luckuck 的文本 ID 文本

// - - - - - - - - - 哪个 - - - LED 您有 -- -- -- -- --
// 0=正常 RGB LED 3 彩腿(R、G、B)在GPIO 4、5、6上4、5、6
// 1="聪明" LED GPIO 4 (WS2812/NeoPixel type) 上有一个数据插针(DIN)。
#define LED_IS_SMART 0 // 如果您使用智能 LED 挂式

// - - - - - - - - 派斯 - - - - - -
const int redPin = 4;   // (智能 LED:它的断线线),是的,
const int greenPin = 5; // 绿脚 LED
const int bluePin = 6; // 蓝色的蓝色 LED
const int buzzerPin = 7; // 当这个针子是LOW时, 嗡嗡声响起
const int sdaPin = 8; // OLED 数据线(自失能)
const int sclPin = 9; // OLED 时钟线(SCL)

// 应用程序的狗牌颜色(红色、绿色、蓝色、0.255),如果稍后,用眼睛来标注。时,请用眼睛标出 LED 外观不同 来 来 来 来 来 来 来 来 来 来 来 来 来 来 来 来 来 来 来 来
const uint8_t friendColour[] = {94, 148, 80};     // #5E9450
const uint8_t identityColour[] = {102, 114, 192}; // #6672C0
const uint8_t lostColour[] = {210, 96, 79};       // #D2604F
const uint8_t checkinColour[] = {224, 129, 47};   // #E0812F

enum Mode { IDENTITY, FRIEND, LOST, CHECKIN }; // 四个可能的狗牌模式
const char* modeNames[] = {"identity", "friend", "lost", "checkin"}; // 与文本一样的模式名称,与 enum 的顺序相同

Mode mode = IDENTITY; // 以正常身份模式开始
unsigned long started = 0;   // 当前模式开始时间( ms)
bool demo = false;            // d= 自动循环模式
bool testingBuzzer = false;   // b = 一个短试声
unsigned long buzzerTestStarted = 0; // 当试验声响起的时候,声
Preferences memory;           // 失去的旗帜就在这里
bool memoryReady = false; // 内存正确打开时为真

// ================= OLED 屏幕( 显示丢失信件) ===================
uint8_t screenAddress = 0; // 屏幕的 I2C 地址( 0 = 找不到)
bool screenReady = false; // 一旦屏幕回答时真实

void sendToScreen(uint8_t type, const uint8_t* bytes, size_t count) { // 帮助助手: 给屏幕发送一 I2C 消息
  Wire.beginTransmission(screenAddress); // 开始对屏幕聊天
  Wire.write(type); // 说“命令”或“像素”
  Wire.write(bytes, count); // 发送字节
  Wire.endTransmission(); // 完成; 屏幕现在对屏幕起作用
}

// 三行“I AM LOST”,/“Pleasethouse”/“ME Home”作为点列(5个字母加1个空格)。
const uint8_t lostMessage[][66] = { // 字节列表: 3 条文字行的像素列
  {0,65,127,65,0,0,0,0,0,0,0,0,126,9,9,9,126,0,127,2,12,2,127,0,0,0,0,0,0,0,127,64,64,64,64,0,62,65,65,65,62,0,70,73,73,73,49,0,1,1,127,1,1,0,0,80,48,0,0,0}, // 第1行: "我已失去"
  {127,9,9,9,6,0,127,64,64,64,64,0,127,73,73,73,65,0,126,9,9,9,126,0,70,73,73,73,49,0,127,73,73,73,65,0,0,0,0,0,0,0,1,1,127,1,1,0,126,9,9,9,126,0,127,8,20,34,65,0,127,73,73,73,65,0}, // 第2行: "采取前 "
  {127,2,12,2,127,0,127,73,73,73,65,0,0,0,0,0,0,0,127,8,8,8,127,0,62,65,65,65,62,0,127,2,12,2,127,0,127,73,73,73,65,0} // 第三行: "我回家"
};
const uint8_t lineWidths[] = {60, 66, 42}; // 3行中每一行的用列

// 查找屏幕,设置它,绘制丢失的信件(双尺寸),并保持显示 OFF 直至丢失。
void startScreen() { // 帮助助手: 准备屏幕一次
  Wire.begin(sdaPin, sclPin, 100000); // SDA = GPIO 8, SCL = GPIO 9, 100 kHz
  for (uint8_t address : {0x3C, 0x3D}) { // 尝试地址 0x3C 先, 然后 0x3D
    Wire.beginTransmission(address); // 锁定这个地址
    if (Wire.endTransmission() == 0) { screenAddress = address; screenReady = true; break; } // 答对:保存地址,标记就绪
  }
  if (!screenReady) { Serial.println("OLED not found (the tag still works without it)"); return; } // 屏幕 No 屏幕: 向它报告并跳过其余

  // 128 x 64 SSD1306 屏幕的启动设置。 它开始暗( 0xAE = 显示关闭)。
  const uint8_t init[] = { // 字元列表: SSD1306 启动命令
    0xAE,0xD5,0x80,0xA8,0x3F,0xD3,0x00,0x40,
    0x8D,0x14,0x20,0x00,0xA1,0xC8,0xDA,0x12,
    0x81,0x7F,0xD9,0xF1,0xDB,0x40,0xA4,0xA6
  };
  sendToScreen(0x00, init, sizeof(init)); // 将启动配方作为命令发送到
  // 清除每一个像素。
  const uint8_t fullScreen[] = {0x21,0,127,0x22,0,7}; // 字节列表: “全屏” 绘图区域
  const uint8_t blank[16] = {}; // 0=16 深柱形,16字节为 0 = 16 黑
  sendToScreen(0x00, fullScreen, sizeof(fullScreen)); // 选择整个屏幕作为绘图区域
  for (int block = 0; block < 64; block++) sendToScreen(0x40, blank, sizeof(blank)); // 64 x 16 字节 = 每一个像素关闭

  // 每条线绘制两倍大( 每个点变为 2 x 2) 并居中。
  for (uint8_t line = 0; line < 3; line++) { // 绘制3条文字行,一行
    const uint8_t width = lineWidths[line] / 6 * 11; // 翻一番后宽度( 每字母11 列)
    const uint8_t left = (128 - width) / 2; // 左左边边距,以线线居中
    uint8_t pixels[2][121] = {}; // 大字母的上下半半边和下半边
    uint8_t output = 0; // 大图中的下一条自由列
    for (uint8_t column = 0; column < lineWidths[line]; column++) { // 穿过每个小列
      if (column % 6 == 5) { output++; continue; } // 字母间间距
      uint16_t tallColumn = 0; // 柱子伸展至16点
      for (uint8_t bit = 0; bit < 7; bit++) { // 每一个7点的看
        if (lostMessage[line][column] & (1 << bit)) tallColumn |= 3 << (2 * bit); // 然后在高柱上点亮两点
      }
      pixels[0][output] = pixels[0][output + 1] = uint8_t(tallColumn); // 将顶部 8 个像素点复制到两列（宽度加倍）
      pixels[1][output] = pixels[1][output + 1] = uint8_t(tallColumn >> 8); // 底部 8 点, 复制到 2 列
      output += 2; // 移动两个大列
    }
    for (uint8_t half = 0; half < 2; half++) { // 上半部发送, 下半端发送
      const uint8_t page = 1 + line * 2 + half; // 用于此半半 的 屏幕 屏幕行( 页)
      const uint8_t position[] = {0x21, left, uint8_t(left + width - 1), 0x22, page, page}; // 字字节列表: 半个字节的绘图区域
      sendToScreen(0x00, position, sizeof(position)); // 选择此区域
      for (uint8_t offset = 0; offset < width; offset += 16) { // 发送16字节的像素
        const uint8_t remaining = width - offset; // 仍然剩下待发字节
        sendToScreen(0x40, pixels[half] + offset, remaining < 16 ? remaining : 16); // 一次发送最多16个字节
      }
    }
  }
  Serial.printf("OLED ready at 0x%02X\n", screenAddress); // 报表屏幕地址
}

// ============ == 模式======
void setMode(Mode next) { // 帮助工具: 切换标记到新模式
  // 屏幕只在Lost: 0xAAF = 显示在 0xAE = 关闭中打开。
  if (screenReady && (mode == LOST) != (next == LOST)) { // 只有我们进进出出
    const uint8_t command = next == LOST ? 0xAF : 0xAE; // 选择“ 屏幕打开” 或“ 屏幕关闭”
    sendToScreen(0x00, &command, 1); // 发送一个命令
  }
  // 只在“ 丢失” 更改时保存( 存储芯片如果一直写的话会磨损)。
  if (memoryReady && (mode == LOST) != (next == LOST)) memory.putBool("lost", next == LOST);
  mode = next; // 记住新模式新模式
  started = millis(); // 重新启动模式的时钟
  Serial.printf("Mode: %s\n", modeNames[next]); // 打印新模式名称
}

// 在亮度( 0 = 关闭. 255 = 满) 显示颜色。
void showColour(const uint8_t colour[], unsigned int brightness) { // 辅助辅助工具: 点亮 LED 颜色颜色中的
  const uint8_t r = colour[0] * brightness / 255; // 红色部分, 由亮度缩放
  const uint8_t g = colour[1] * brightness / 255; // 绿色部分, 以亮度为缩放
  const uint8_t b = colour[2] * brightness / 255; // 蓝色部分, 由亮度缩放蓝色部分蓝色部分, 由
#if LED_IS_SMART // 智能代码代码 LED 挂式
  rgbLedWrite(redPin, r, g, b);       // 智能智能 LED:GPIO 4的一个数据线
#else // 普通三腿的代码 LED
  analogWrite(redPin, r);             // 正常 RGB LED: 每颜色一品脱( PWM)
  analogWrite(greenPin, g); // 绿色亮度绿绿绿绿亮度
  analogWrite(bluePin, b); // 蓝色亮度
#endif
}

// 铃声有一个投球, 所以每个模式都有自己的节奏。
void updateBuzzer(unsigned long elapsed) { // 帮助帮助程序: 模式的嗡嗡模式
  bool beep = false; // 以“ 无声音” 开头
  if (testingBuzzer && millis() - buzzerTestStarted >= 150) testingBuzzer = false; // 150 毫秒后测试声响结束
  switch (mode) { // 选择当前模式的节奏
    case FRIEND: beep = elapsed < 70 || (elapsed >= 130 && elapsed < 280); break; // "双比蜂"鸣叫
    case LOST: {                                                                 // 每3秒2个蜂声
      unsigned long phase = elapsed % 3000; // 3- 秒周期内的位置位置
      beep = phase < 110 || (phase >= 220 && phase < 330); // 和220-330 毫秒
      break; // 处理完本案后本案
    }
    case CHECKIN: beep = elapsed < 100; break;                                   // 一小声
    case IDENTITY: break;                                                        // 静静
  }
  digitalWrite(buzzerPin, beep || testingBuzzer ? LOW : HIGH); // LOW = 声音
}

// ============= 开始========
void setup() { // 电源运行一次
  pinMode(buzzerPin, OUTPUT); // 铃铃响针发出信号
  digitalWrite(buzzerPin, HIGH); // 安静
#if !LED_IS_SMART // 仅限正常三腿 LED
  pinMode(redPin, OUTPUT); // 红色针发送电源
  pinMode(greenPin, OUTPUT); // 绿色针发出电源
  pinMode(bluePin, OUTPUT); // 蓝色针向外发送电源
#endif
#ifdef RGB_BUILTIN // 只有当董事会有内嵌颜色时 LED
  rgbLedWrite(RGB_BUILTIN, 0, 0, 0); // 板上的小灯光 关闭
#endif
  Serial.begin(115200); // USB 115200 Baud 时发来的信息
  delay(500); // 等待串行监视器连接
  Serial.printf("\n=== Good Friend Dog tag %s ===\n", tagId); // 狗牌 ID 标题行标题
  startScreen(); // 查找并准备屏幕
  memoryReady = memory.begin("goodfrienddog", false); // 打开保存的设置区域“好友狗”
  // 电源失效前就已经没电了?还是没电了,我还没电,我还没电,
  setMode(memoryReady && memory.getBool("lost", false) ? LOST : IDENTITY);
  Serial.println("Type i, f, c, l, x, d or b and press Enter."); // 解释已键入命令
}

void loop() { // 一次又一次运行
  // 输入命令( 没有应用程序的测试) 代码: 服务器模式也将到达这里。
  // ”虽然丢失,但只接受丢失或找到(x/身份),就像应用程序一样。
  while (Serial.available()) { // 正在等待打印信函时重复字
    const char command = Serial.read(); // 选择下一个已键入字母
    if (command == 'b') { testingBuzzer = true; buzzerTestStarted = millis(); } // b=测试哔声,开始定时器
    else if (command == 'x') { demo = false; setMode(IDENTITY); } // x= 发现: 回回身份
    else if (command == 'l') { demo = false; setMode(LOST); } // l=失传:总是允许
    else if (mode != LOST) { // 仅在未丢失时其它字母
      switch (command) { // 选择与字母匹配的模式
        case 'i': demo = false; setMode(IDENTITY); break; // i=身份识别
        case 'f': demo = false; setMode(FRIEND); break; // f=朋友
        case 'c': demo = false; setMode(CHECKIN); break; // c=报到
        case 'd': demo = true; setMode(IDENTITY); break; // d=自动降压
      }
    }
  }

  const unsigned long elapsed = millis() - started; // 自此模式开始时间
  updateBuzzer(elapsed); // 播放这个时刻的嗡嗡播放节奏
  switch (mode) { // 在当前模式下运行光光模式
    case IDENTITY: { // 蓝呼吸 蓝呼吸
      // 蓝色呼吸灯：1.5 秒渐亮，1.5 秒渐暗。
      const unsigned int phase = elapsed % 3000; // 3- 秒周期内的位置位置
      const unsigned int ramp = phase < 1500 ? phase : 3000 - phase; // 数数上1.5秒,然后向下退
      showColour(identityColour, 12 + ramp * 243 / 1500); // 12 (dim) 至 255 (全)
      if (demo && elapsed >= 4500) setMode(FRIEND); // 4.5秒后开始演示
      break; // 处理完本案后本案
    }
    case FRIEND: // 绿色固固
      showColour(friendColour, 255); // 3 秒为固绿色绿色
      if (elapsed >= 3000) setMode(demo ? CHECKIN : IDENTITY); // 3s 后3s 后,继续
      break; // 处理完本案后本案
    case LOST: // 红色闪亮
      showColour(lostColour, elapsed % 500 < 250 ? 255 : 0); // 2 闪光一秒秒
      break; // 处理完本案后本案
    case CHECKIN: // 双眨两眼橙橙色
      showColour(checkinColour, elapsed < 180 || (elapsed >= 360 && elapsed < 540) ? 255 : 0); // 零至180米和360至540米,其他
      if (elapsed >= 900) setMode(IDENTITY); // 900米后, 回到蓝色
      break; // 处理完本案后本案
  }
  delay(10); // 短暂等待，避免循环持续满速运行
}
