// GoodFriendDogRgb.ino - 狗牌的彩色光灯:一 RGB LED 显示四个标记模式。
//
// MODES(与应用软件相同):身份=蓝色,缓慢淡化(正常状态) 朋友=绿色,固体3秒
//   失物标注 红色 闪闪两次 找到 入住 橙色 两眼短
// 部分: 种子XAO ESP32C3+ 一种普通阴极 RGB LED + 3 220 ohm抵抗者。
// WINW(拟议):D10红色;D1绿色;D2蓝色;每个通过自己的220 ohm抵抗器;;;;;;;;;;;;; LED长长, 长长
//   公共阴极引脚接 GND。
// 如何测试: 上传, 打开 115200 条行, 并输入字母 + Enter : :!!!
//   i = 身份, f = 朋友, l = 丢失, x = 找到, c = 检查, d = 所有模式的自动演示。
//   失去时, 只有 x (找到) 才能结束它, 就像在应用程序中一样。
// 注:以下的颜色值是第一个猜测;实际的颜色和针纹绘图仍然需要检查。

// 每个颜色针通过它自己的220 ohm抵抗器连接。
// (抵抗者限制电流,所以 LED 和板上的针子没有损坏
const int redPin = D10; // 红腿 LED 定针 D10
const int greenPin = D1; // D1针上的绿腿
const int bluePin = D2; // D2针上蓝色腿D2

// 设计颜色:红色、绿色和蓝色亮度从0到255。
// 每个列表都是 {red, green, blue}。 这是第一个狗牌设计颜色; 应用程序现在使用更暗的颜色
// 更新版本,如果更新更新 LED 符合应用程序 和 {0} 匹配。
const uint8_t friendColour[] = {94, 148, 80}; // 绿色 {R, G, B} 朋友绿色 {
const uint8_t identityColour[] = {102, 114, 192}; // 身份 蓝色 {R, G, B}
const uint8_t lostColour[] = {210, 96, 79}; // 丢失红色{R, G, B}红色{
const uint8_t checkinColour[] = {224, 129, 47}; // 检查橙色 {R, G, B}橙色

// = 列出的简短选择清单。 `mode` 记住标记现在显示哪个狗牌( 起始身份)。
enum Mode { IDENTITY, FRIEND, LOST, CHECKIN }; // 四个可能的狗牌模式
Mode mode = IDENTITY; // 以正常身份模式开始
unsigned long started; // 当前模式开始时的时间( mliles () ; 用于淡化和闪烁)
bool demo = false;     // = 自动演示通过模式本身

// 切换到另一个模式并重新启动时钟
void setMode(Mode next) { // 帮助帮助: 更改为新模式
  mode = next; // 记住新模式新模式
  started = millis(); // 毫毫() =毫秒, 因为 棋盘打开了
}

// 三个频道关闭后 零开关的亮度 10 5 10
// 颜色 = {红、绿、蓝}列表之一;亮度 = 0(off) 到 255(full)。
// analogWrite 发送快速开/开信号(PWM); 更多“ 开” 时间看起来更亮。
void showColour(const uint8_t colour[], unsigned int brightness) { // 辅助辅助工具: 点亮 LED 颜色颜色中的
  analogWrite(redPin, colour[0] * brightness / 255); // 红色部分, 由亮度缩放
  analogWrite(greenPin, colour[1] * brightness / 255); // 绿色部分, 以亮度为缩放
  analogWrite(bluePin, colour[2] * brightness / 255); // 蓝色部分, 由亮度缩放蓝色部分蓝色部分, 由
}

// 电源运行一次: 三个针子成为输出, 木头 USB 开始消息,标记以身份开始
void setup() { // 电源运行一次
  pinMode(redPin, OUTPUT); // 红色针发送电源
  pinMode(greenPin, OUTPUT); // 绿色针发出电源
  pinMode(bluePin, OUTPUT); // 蓝色针向外发送电源
  Serial.begin(115200); // USB 115200 Baud 时发来的信息
  setMode(IDENTITY); // 身份( 蓝色淡化) 中开始
}

// 一次又一次运行(由于延迟,每秒大约100次运行(在结尾处的延误(1次)))(在结尾处的延误(10次))(
void loop() { // 一次又一次运行
  // 命令: i=身份, f=朋友, l=遗失, x=发现,
  // c = 报到,d = 自动演示。
  // Serial.available(b) = 有多少打字的信件等待;逐个读读。
  while (Serial.available()) { // 正在等待打印信函时重复字
    char command = Serial.read(); // 选择下一个已键入字母
    if (command == 'x') { // =找到狗狗
      // 找到: 总是允许, 返回到正常身份模式
      demo = false; // 停止演示
      setMode(IDENTITY); // 返回身份后身份
    } else if (command == 'l') { // "我" 狗迷路了
      // 丢失: 总是允许
      demo = false; // 停止演示
      setMode(LOST); // 显示丢失闪光
    } else if (mode != LOST) { // 仅在未丢失时其它字母
      // 其它模式只有在狗没有丢失时才有效(狗牌在找到之前保持红色)
      switch (command) { // 选择与字母匹配的模式
        case 'i': demo = false; setMode(IDENTITY); break; // i=身份识别
        case 'f': demo = false; setMode(FRIEND); break; // f=朋友
        case 'c': demo = false; setMode(CHECKIN); break; // c=报到
        case 'd': demo = true; setMode(IDENTITY); break; // d= 开始自动演示
      }
    }
  }

  // 当前模式运行了多久( 毫秒)
  unsigned long elapsed = millis() - started; // 自此模式开始时间
  switch (mode) { // 在当前模式下运行光光模式
    case IDENTITY: { // 蓝色淡淡淡
      // 每三秒钟就一次上下下下 来
      // 2999号阶段开始0 2999号,重新开始(% = 剩余部分);斜坡上升0 1500号,然后返回到 0。
      unsigned int phase = elapsed % 3000; // 3- 秒周期内的位置位置
      unsigned int ramp = phase < 1500 ? phase : 3000 - phase; // 数数上1.5秒,然后向下退
      // 12 的亮度( 亮度, 极低 ) 最多 255
      showColour(identityColour, 12 + ramp * 243 / 1500);
      // 展示:在蓝色4.5秒之后, 展示朋友, 来, 来, 来,
      if (demo && elapsed >= 4500) setMode(FRIEND); // 4.5秒后开始演示
      break; // 处理完本案后本案
    }
    case FRIEND: // 绿色固固
      // 绿色保持固态三秒钟。
      showColour(friendColour, 255); // 绿色的
      // 然后报到( demo) 或返回身份
      if (elapsed >= 3000) setMode(demo ? CHECKIN : IDENTITY); // 3s 后3s 后,继续
      break; // 处理完本案后本案
    case LOST: // 红色闪亮
      // 250米以上+250米以下 = 每秒两发闪光 = = = 2
      // 没有时间限制: 它会闪烁到“ x” (找到) 命令。
      showColour(lostColour, elapsed % 500 < 250 ? 255 : 0); // 250米, 250米 关闭,250米
      break; // 处理完本案后本案
    case CHECKIN: // 双眨两眼橙橙色
      // 两眼短橙色眨眼,然后回到蓝色。
      // 零 - 180 毫秒, 关闭, 继续 360 - 540 毫秒, 关闭; 900 毫秒后返回身份
      showColour(checkinColour, elapsed < 180 || (elapsed >= 360 && elapsed < 540) ? 255 : 0); // 依据时间而定/ 出 开 开 开 开 开
      if (elapsed >= 900) setMode(IDENTITY); // 900米后, 回到蓝色
      break; // 处理完本案后本案
  }
  delay(10); // a 10 毫秒暂停, 循环不会平滑
}

