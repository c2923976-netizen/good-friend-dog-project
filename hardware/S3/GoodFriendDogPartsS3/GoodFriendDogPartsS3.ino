// GoodFriendDogPartsS3.ino - EES32-S3上的第3步:测试BUZZER和 OLED 屏幕屏幕
//
// WWINW (未插插 USB ) (第1条)。, RGB LED 留在原地别动
//   蜂鸣器（MH-FMD，3 个引脚）：VCC 接 3V3，GND 接 GND，I/O 接 GPIO 7。
//   OLED 0.96"(4皮针):VCC 3V3 GND GND Q ND SAD Q GPIO 8 SCL Q GP
// 使用3V3(3.3伏),绝不使用5V。 一台3V3针上两部分罚款(董事会有两3V3针)。
//
// 它是什么:
//   - 开始: 三个小蜂鸣, 和"HELLO, LUKY!" 在屏幕中间,!!
//   - 序列监视器(115200)表示是否发现屏幕(和地址),
//   - 类型b + Enter 增加一个哔, s + Enter 以再次查找屏幕。
//
// 入门要点：
// - 嗡嗡机模块是“主动低”的:当I/O 针是LOW (0 V) 时,它会发出声音,高时它会安静。
// - 和 OLED 白白话“I2C”:由许多装置共享的两根电线(SDA=数据,SCL=时钟),每个装置都有一个
//   这些屏幕中的大多数屏幕使用地址 0x3C (约 0x3D) ArduinoI2C图书馆

#include <Wire.h> // Arduino内置 I2C 库

const int buzzerPin = 7; // GPIO 7上的I/O电线
const int sdaPin = 8; // OLED GPIO 8上的数据线(SDA)
const int sclPin = 9; // OLED GPIO 9上的(SCL)时钟线

uint8_t screenAddress = 0; // 0 = 尚未找到屏幕

// 一蜂鸣声: 锁定 `ms` 毫秒,然后高(静静),我懂,我
void beep(int ms) { // 辅助助手: 做一个哔声
  digitalWrite(buzzerPin, LOW); // LOW = 嗡嗡声
  delay(ms); // ms 毫秒声音
  digitalWrite(buzzerPin, HIGH); // 高高 耳鸣又安静了
}

// 发送字节到屏幕。
void sendToScreen(uint8_t type, const uint8_t* bytes, size_t count) { // 帮助助手: 给屏幕发送一 I2C 消息
  Wire.beginTransmission(screenAddress); // 开始对屏幕聊天
  Wire.write(type); // 说“命令”或“像素”
  Wire.write(bytes, count); // 发送字节
  Wire.endTransmission(); // 完成; 屏幕现在对屏幕起作用
}

// 查找 0x3C 和 0x3D 的屏幕。 endTransmission(==0) 表示“一个被回答的设备”。
bool findScreen() { // 帮助对象:如果屏幕答案为真
  screenAddress = 0; // 忘记任何旧地址
  for (uint8_t address : {0x3C, 0x3D}) { // 尝试先 0x3C, 然后 0x3D
    Wire.beginTransmission(address); // 锁定这个地址
    if (Wire.endTransmission() == 0) {
      screenAddress = address; // 记住屏幕地址
      return true; // 发现它:停止并报告成功
    }
  }
  return false; // 没有回应屏幕
}

// 开关屏幕,清除屏幕,写上HELLO,LUKY! (每封信=8点中的5列)。
void helloOnScreen() { // 帮助帮助: 绘制问候文字
  // 128 x 64 SSD1306 屏幕的标准启动设置; 结尾处为 0xAF = 显示 ON 的显示器。
  const uint8_t init[] = { // 字元列表: SSD1306 启动命令
    0xAE, 0xD5, 0x80, 0xA8, 0x3F, 0xD3, 0x00, 0x40,
    0x8D, 0x14, 0x20, 0x00, 0xA1, 0xC8, 0xDA, 0x12,
    0x81, 0x7F, 0xD9, 0xF1, 0xDB, 0x40, 0xA4, 0xA6, 0xAF
  };
  sendToScreen(0x00, init, sizeof(init)); // 将启动配方作为命令发送到
  // 清除所有像素: 128 x 64 点 = 1024 字节, 一次发送 16 个字节。
  const uint8_t fullScreen[] = {0x21, 0, 127, 0x22, 0, 7}; // 字节列表: “全屏” 绘图区域
  const uint8_t blank[16] = {}; // 0=16 深柱形,16字节为 0 = 16 黑
  sendToScreen(0x00, fullScreen, sizeof(fullScreen)); // 选择整个屏幕作为绘图区域
  for (int block = 0; block < 64; block++) sendToScreen(0x40, blank, sizeof(blank)); // 64 x 16 字节 = 每一个像素关闭
  // 将文字放在第3行(8),第25.102栏,然后发信。
  const uint8_t textPosition[] = {0x21, 25, 102, 0x22, 3, 3}; // 字节列表: 中行小区域
  sendToScreen(0x00, textPosition, sizeof(textPosition)); // 选择文本的该区域
  const uint8_t letters[][6] = { // 字首列表: 每封信件的像素图片
    {0x7F,0x08,0x08,0x08,0x7F}, {0x7F,0x49,0x49,0x49,0x41},   // H E
    {0x7F,0x40,0x40,0x40,0x40}, {0x7F,0x40,0x40,0x40,0x40},   // L L
    {0x3E,0x41,0x41,0x41,0x3E}, {0,0x50,0x30}, {},            // O,(空间)
    {0x7F,0x40,0x40,0x40,0x40}, {0x3F,0x40,0x40,0x40,0x3F},   // L U
    {0x3E,0x41,0x41,0x41,0x22}, {0x7F,0x08,0x14,0x22,0x41},   // C K
    {0x07,0x08,0x70,0x08,0x07}, {0,0,0x5F}                    // Y !
  };
  for (const auto& letter : letters) sendToScreen(0x40, letter, sizeof(letter)); // 依次发送每封信件的像素
}

// 寻找屏幕并在序列监测器上报告 来
void checkScreen() { // 帮助帮助: 查找屏幕并报告结果
  if (findScreen()) { // 屏幕回答了吗?
    Serial.printf("OLED found at 0x%02X: HELLO, LUCKY! should be on the screen\n", screenAddress); // 告诉计算机在哪里找到它
    helloOnScreen(); // 在上面画上打打问好文字
  } else { // 未找到屏幕屏幕
    Serial.println("OLED NOT found: check VCC→3V3, GND→GND, SDA→8, SCL→9"); // 告诉小组哪支电线要检查
  }
}

void setup() { // 电源运行一次
  Serial.begin(115200); // USB 115200 Baud 时发来的信息
  // Buzzer pin High先(=安静),所以在板子开始的时候不会发出声音。
  pinMode(buzzerPin, OUTPUT); // 铃铃响针发出信号
  digitalWrite(buzzerPin, HIGH); // 高高音=低音嗡嗡声
  // 保留 RGB LED 测试期间关闭( 其针头可能会浮)。
  for (int pin : {4, 5, 6}) { pinMode(pin, OUTPUT); digitalWrite(pin, LOW); } // 将 LED 引脚 4、5、6 设为输出，初始设为 0 V（熄灭）
#ifdef RGB_BUILTIN // 只有当董事会有内嵌颜色时 LED
  rgbLedWrite(RGB_BUILTIN, 0, 0, 0); // 内置内置 LED 关闭( 所有颜色 0)
#endif
  // 在这两个引脚上以 100 kHz 的标准速率启动 I2C。
  Wire.begin(sdaPin, sclPin, 100000); // SDA = GPIO 8, SCL = GPIO 9
  delay(1500); // 等待串行监视器连接

  Serial.println(); // 将旧输出分离的空行
  Serial.println("=== Buzzer + OLED check ==="); // 此测试的本测试标题行
  Serial.println("Buzzer: 3 short beeps now"); // 宣布哔声
  for (int i = 0; i < 3; i++) { beep(80); delay(150); } // 3个哔声80米,差距150米 3个哔声
  checkScreen(); // 查找屏幕并用它来画画
  Serial.println("Type b (beep) or s (screen again) and press Enter."); // 解释已键入命令
}

void loop() { // 一次又一次运行
  while (Serial.available()) { // 正在等待打印信函时重复字
    char command = Serial.read(); // 选择下一个已键入字母
    if (command == 'b') { Serial.println("Beep"); beep(150); } // b = 1 150毫秒哔声
    if (command == 's') checkScreen(); // = = 重新查找屏幕
  }
  delay(10); // 短暂等待，避免循环持续满速运行
}
