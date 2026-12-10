// GoodFriendDogRgbS3.ino -2步ESE32-S3: RGB LED
//
// WWINW (未插插 USB 共同的阴道瓜瓜拉松 RGB LED =4条腿;长腿为阴极(-)。
//   LED 长腿(阴极) GND
//   LED 红色 220 抗体 GPIO 4 (底排第一行,RST旁边的 "4" )
//   LED 220 抗体 5 绿色腿 220 抗体
//   LED 220 抵抗器 6GPIO
// 为什么每个颜色的抵抗者:没有太多的当前流动和 LED 或针子可能损坏。
// 为何GPIO 4, 5, 5, 6: 它们是平面针, 启动时没有特殊工作( 不同于0, 3, 4, 45, 46),
// 董事会的内存(35-37)及其 USB 或其内置光线(19,20)或内置光线(48)。
//
// 它是什么:
//   1. 开始时,它光着每个插头1.5秒,并印有“GPIO 4号(应用RED)”,等等。
//      看着 LED:如果颜色不同,腿被换了。告诉我你看到了什么。
//   2. 然后在串行监视器(115200 baud)和按 Enter 键入信件,然后显示标记模式。 :???
//      i=身份(蓝、呼吸) f=朋友(绿色,3s)c=报到(橙色,2眨眼)
//      l=丢失(红色, 2 闪光一秒, 停留到 xxx) x = 找到( 恢复身份) = = 找到( 恢复身份)
//      d=演示(身份 朋友 复复复复报) 1 / 2 / 3 = 测试 GPIO 4 / 5 / 6 单是 5 / 6

// 三个颜色针redPin而不是"4",我...,我...,我...,我...,我...,我...,我...
const int redPin = 4; // GPIO 4 上的红色腿(通过其抗体)气
const int greenPin = 5; // GPIO 5 上的绿腿
const int bluePin = 6; // GPIO 6上蓝色腿

// 应用程序的设计颜色( A)TAG_COLOURS红色、绿色、蓝色的亮度从0到255,我从2500米,我从1500米到2500米,我从1500米,我从1500米
// 便宜 LED 无法准确匹配; 我们稍后会仔细调和这些数字。
const uint8_t friendColour[] = {94, 148, 80};     // 绿色5E9450
const uint8_t identityColour[] = {102, 114, 192}; // 劳伦斯 #6672C0
const uint8_t lostColour[] = {210, 96, 79};       // 红珊瑚红色6,6604F
const uint8_t checkinColour[] = {224, 129, 47};   // 阿拉伯元 # E0812F

// 标记的四个模式。
enum Mode { IDENTITY, FRIEND, LOST, CHECKIN }; // 四个可能的狗牌模式
Mode mode = IDENTITY; // 以正常身份模式开始
unsigned long started; // 当前模式开始时( 开始后以毫秒计)
bool demo = false;      // = 单凭自身方式通过模式的周期
int testPin = -1;       // 单用针头测试(-1=零)
unsigned long testStarted = 0; // 当单品试验开始的时候,

// 更改模式并记住它何时开始( 闪烁模式从那里计数)。
void setMode(Mode next) { // 帮助帮助: 更改为新模式
  mode = next; // 记住新模式新模式
  started = millis(); // 重新启动模式的时钟
  // 打印它,所以串行监视显示狗牌正在做什么。
  const char* names[] = {"Identity", "Friend", "Lost", "Check-in"}; // 与 enum 相同顺序的 模式名称
  Serial.printf("Mode: %s\n", names[next]); // 打印新模式的名称
}

// 在亮度( 0 = 关闭, 255 = 满) 显示颜色。 analogWrite 发送快速开/开信号( PWM) :
// 越是"在"时间,颜色越亮。
void showColour(const uint8_t colour[], unsigned int brightness) { // 辅助辅助工具: 点亮 LED 颜色颜色中的
  analogWrite(redPin, colour[0] * brightness / 255); // 红色部分, 由亮度缩放
  analogWrite(greenPin, colour[1] * brightness / 255); // 绿色部分, 以亮度为缩放
  analogWrite(bluePin, colour[2] * brightness / 255); // 蓝色部分, 由亮度缩放蓝色部分蓝色部分, 由
}

// 光一针(其他的关闭),检查哪个腿是哪个颜色。
void onlyPin(int pin, int level) { // 辅助辅助工具: 测试 LED
  analogWrite(redPin, pin == redPin ? level : 0); // 红色仅当它是所选的针针时红色
  analogWrite(greenPin, pin == greenPin ? level : 0); // 绿色的,只以所选的点点为绿,
  analogWrite(bluePin, pin == bluePin ? level : 0); // 仅当它被选为点点时, 蓝色才在蓝色上
}

void setup() { // 电源运行一次
  Serial.begin(115200); // USB 115200 Baud 时发来的信息
  pinMode(redPin, OUTPUT); // 红色针发送电源
  pinMode(greenPin, OUTPUT); // 绿色针发出电源
  pinMode(bluePin, OUTPUT); // 蓝色针向外发送电源
  // 把板上自己的小色光灯关了 所以不会混淆测试,我试一下,我试一下
#ifdef RGB_BUILTIN // 只有当董事会有内嵌颜色时 LED
  rgbLedWrite(RGB_BUILTIN, 0, 0, 0); // 内置内置 LED 关闭( 所有颜色 0)
#endif
  delay(1500); // 等待串行监视器连接

  // 1. 检查频道:每个单人单人1.5秒,外观如何。
  Serial.println(); // 将旧输出分离的空行
  Serial.println("=== RGB LED check ==="); // 此测试的本测试标题行
  const int pins[] = {redPin, greenPin, bluePin}; // 检查三根针子,
  const char* expected[] = {"RED", "GREEN", "BLUE"}; // 每个针针应该显示的颜色
  for (int i = 0; i < 3; i++) { // 检查三针一个
    Serial.printf("GPIO %d on (should be %s)\n", pins[i], expected[i]); // 说有哪个针头和什么线针,
    onlyPin(pins[i], 160); // 只对这个点点, 中等亮度
    delay(1500); // 保持在1.5秒上,这样我们就可以看看
  }
  onlyPin(-1, 0); // 全部关闭
  Serial.println("Check done. Type i, f, c, l, x, d or 1/2/3 and press Enter."); // 解释已键入命令
  setMode(IDENTITY); // 开始正常蓝色模式
}

void loop() { // 一次又一次运行
  // 打印过的字母( 如果有的话)。 Serial.read(a) 使用一个字符。
  while (Serial.available()) { // 正在等待打印信函时重复字
    char command = Serial.read(); // 选择下一个已键入字母
    if (command == 'x') { demo = false; setMode(IDENTITY); }     // 找到: 总是允许
    else if (command == 'l') { demo = false; setMode(LOST); }    // 丢失: 总是允许
    else if (mode != LOST) {                                     // 丢失时, 忽略其余( 如应用程序)
      switch (command) { // 选择字母的动作
        case 'i': demo = false; setMode(IDENTITY); break; // i=身份识别
        case 'f': demo = false; setMode(FRIEND); break; // f=朋友
        case 'c': demo = false; setMode(CHECKIN); break; // c=报到
        case 'd': demo = true; setMode(IDENTITY); break; // d=自动降压
        case '1': testPin = redPin; testStarted = millis(); Serial.println("Testing GPIO 4 (red?)"); break; // 1=单试红针
        case '2': testPin = greenPin; testStarted = millis(); Serial.println("Testing GPIO 5 (green?)"); break; // 2=单测试绿色针绿色针
        case '3': testPin = bluePin; testStarted = millis(); Serial.println("Testing GPIO 6 (blue?)"); break; // 3=单试蓝色针
      }
    }
  }

  // 针线测试持续2秒,然后模式颜色返回。
  if (testPin >= 0 && millis() - testStarted < 2000) { // 正在进行针头测试,且不到2秒
    onlyPin(testPin, 160); // 使那个针线保持光线,的点点燃,
    delay(10); // 短暂停短暂停
    return; // 这次跳过模式颜色
  }
  testPin = -1; // 测试完成:返回到模式

  // 当前模式持续了多久;每个模式都使用它。
  unsigned long elapsed = millis() - started; // 自此模式开始时间
  switch (mode) { // 在当前模式下运行光光模式
    case IDENTITY: { // 蓝呼吸 蓝呼吸
      // 呼吸蓝色:1.5秒向下向下向下向下
      unsigned int phase = elapsed % 3000; // 3- 秒周期内的位置位置
      unsigned int ramp = phase < 1500 ? phase : 3000 - phase; // 数数上1.5秒,然后向下退
      showColour(identityColour, 12 + ramp * 243 / 1500); // 12 (dim) 至 255 (全)
      if (demo && elapsed >= 4500) setMode(FRIEND); // 4.5秒后开始演示
      break; // 处理完本案后本案
    }
    case FRIEND: // 绿色固固
      // 绿色固态3秒,然后返回身份(或演示中报到)。
      showColour(friendColour, 255); // 绿色的
      if (elapsed >= 3000) setMode(demo ? CHECKIN : IDENTITY); // 3s 后3s 后,继续
      break; // 处理完本案后本案
    case LOST: // 红色闪亮
      // 250米以上,+250米以下,=2 闪光,直到发现(x)。
      showColour(lostColour, elapsed % 500 < 250 ? 255 : 0); // 250米, 250米 关闭,250米
      break; // 处理完本案后本案
    case CHECKIN: // 双眨两眼橙橙色
      // 两眼短橙色眨眼 然后回到身份,我...,我...,我...
      showColour(checkinColour, elapsed < 180 || (elapsed >= 360 && elapsed < 540) ? 255 : 0); // 零至180米和360至540米,其他
      if (elapsed >= 900) setMode(IDENTITY); // 900米后, 回到蓝色
      break; // 处理完本案后本案
  }
  delay(10); // 短暂等待，避免循环持续满速运行
}
