// GoodFriendDogOled.ino - 测试狗牌的小屏幕:在屏幕上显示“HELLO, LUKY!”!!!!!!!!!!! OLED.
//
// 部件: 种子 XISAO ESAC32C3 + a 0.96" 128 x 64 128 x 64### OLED 使用I2C 进行交谈。
// 欢呼声:豆豆豆 OLED GND GND, VCC 3V3, SCL D5, SDA D4.(在COM11上确认了其地址0x3C)
// 如何测试:上传,打开11500Baud的序列监视器。
//   "OLED 检测到 0x3C; 发送测试文本" 每秒 = 它有效( 文本在屏幕上 )。
//   "OLED 每秒检查四根电线。
// 没有使用屏幕库: 我们用内置电线( I2C) 库发送 SSD1306 自己的命令。
//
// 井二氯分两行:两线由若干部分共享的两线电线(自失能系统=数据,SCL=时钟)
// 地址(一个像 0x3C 这样的数字) 董事会通过发号施令 与一部分对话

#include <Wire.h> // Arduino内置 I2C 库

// 多数兼容模块在这两个 I2C 地址之一回答。
// 0 = “ 尚未找到” ; 循环 () 填充真实地址。
uint8_t screenAddress = 0; // 我们找到的屏幕地址( 0 = 尚未) Name

// 向屏幕发送短顺序的命令或像素。
// 类型: 0x00 = 以下为 COMMNDS, 0x40 = PIXELS (SSD1306 规则)。
// 字节/ 数: 字节列表和有多少字节。
void sendToScreen(uint8_t type, const uint8_t* bytes, size_t count) { // 帮助助手: 给屏幕发送一 I2C 消息
  Wire.beginTransmission(screenAddress); // 开始对屏幕聊天
  Wire.write(type);                      // 说“命令”或“像素”
  Wire.write(bytes, count);              // 发送字节
  Wire.endTransmission();                // (屏幕现在在他们上起作用)
}

void setup() { // 电源运行一次
  Serial.begin(115200); // USB 向计算机发送的 115200 baud 电文
  // 10时00分(100)D4上D4上D5上SCL,10时D5上SCL,10时00赫兹上 kHz标准安全速度) 、 标准安全速度)
  Wire.begin(D4, D5, 100000); // SDA = D4, SL = D5, 标准100 kHz 速度
}

void loop() { // 一次又一次运行
  // 重试检测,以便序列监视器报告一个未插出屏幕。
  // 尝试两个常用地址: 回答的部分( )endTransmission(==0)表示“它已回复”)是屏幕。
  for (uint8_t address : {0x3C, 0x3D}) { // 尝试地址 0x3C 先, 然后 0x3D
    Wire.beginTransmission(address); // 锁定这个地址
    if (Wire.endTransmission() == 0) { // 0=在这一演讲中回答的部分
      screenAddress = address; // 记住屏幕地址
      break; // 找到它,别试了,别
    }
  }

  // 无人回答: 说这样的话, 等一下, 重开始循环 () (返回)
  if (screenAddress == 0) { // 仍然 0 = 尚未被答屏幕
    Serial.println("OLED not detected"); // 告诉电脑屏幕丢失了
    delay(1000); // 等待一秒后再试一次
    return; // 离开环() 现在, 它会再次运行
  }

  // 初始化一个 128 x 64 SSD1306 兼容的 SID1306 程序 OLED 并打开它。
  // 这些字节是SSD1306数据表的启动配方:屏幕关闭( 0xAE) 、时钟、64行大小( 0xA8 0x3F) 、 计则:
  // 电泵在 0x8D 0x14 上,屏幕本身产生更高的电压),内存模式,
  // 翻转图片右转( 0xA1 0xC8), 针、 对比度( 0x81 0x7F), 时间、 正常颜色、 屏幕( 0xAF) 上。
  const uint8_t init[] = { // 字元列表: SSD1306 启动命令
    0xAE, 0xD5, 0x80, 0xA8, 0x3F, 0xD3, 0x00, 0x40,
    0x8D, 0x14, 0x20, 0x00, 0xA1, 0xC8, 0xDA, 0x12,
    0x81, 0x7F, 0xD9, 0xF1, 0xDB, 0x40, 0xA4, 0xA6, 0xAF
  };
  sendToScreen(0x00, init, sizeof(init)); // 将启动配方作为命令发送到

  // 清除所有 128 x 64 像素, 然后将测试文本定位在中心附近。
  // 0x21 = 设置列( 0至 127), 0x22 = 设置页( 0至 7; 1页 = 8 像素行), 所以整个屏幕。
  const uint8_t fullScreen[] = {0x21, 0, 127, 0x22, 0, 7}; // 字节列表 : “ 绘制整个屏幕” 区域
  const uint8_t blank[16] = {}; // 0 = 16 列暗像素,16 字节,0 = 16 列
  sendToScreen(0x00, fullScreen, sizeof(fullScreen)); // 选择整个屏幕作为绘图区域
  // 64个区块×16个字节=1024个字节=每关闭128 x 64 屏幕的像素 = 1024
  for (int block = 0; block < 64; block++) sendToScreen(0x40, blank, sizeof(blank));

  // 文本的写区域:第25至102栏,第3页(屏幕中间)
  const uint8_t textPosition[] = {0x21, 25, 102, 0x22, 3, 3}; // 字节列表: 中行小区域
  sendToScreen(0x00, textPosition, sizeof(textPosition)); // 选择文本的该区域
  // 每行都持有五条像素列 在一个字母里,Lucky!!!!!!!!!
  // 一個位元特 = 8 像素的一列( 每個位元是一像素, 1 = lit)。 第 6 位元 (0) 是字母后的空白。
  // {0x50,0x3}是逗号,{{{这是空间,{0,0,0x5}是"!"
  const uint8_t letters[][6] = { // 字首列表: 每封信件的像素图片
    {0x7F,0x08,0x08,0x08,0x7F}, {0x7F,0x49,0x49,0x49,0x41},
    {0x7F,0x40,0x40,0x40,0x40}, {0x7F,0x40,0x40,0x40,0x40},
    {0x3E,0x41,0x41,0x41,0x3E}, {0,0x50,0x30}, {},
    {0x7F,0x40,0x40,0x40,0x40}, {0x3F,0x40,0x40,0x40,0x3F},
    {0x3E,0x41,0x41,0x41,0x22}, {0x7F,0x08,0x14,0x22,0x41},
    {0x07,0x08,0x70,0x08,0x07}, {0,0,0x5F}
  };
  // 将字母一发字母一发另一个;屏幕自动移动到下一列
  for (const auto& letter : letters) sendToScreen(0x40, letter, sizeof(letter));

  // 保持结果可见和易于检查 USB.
  // 并且(真)永不结束,所以屏幕只设置一次;消息每秒重复一次。
  while (true) { // 永远环环永远循环,所以上面的设置就发生了一次
    // 将地址打印为2x位数 205 205 e.g. 3C
    Serial.printf("OLED detected at 0x%02X; test text sent\n", screenAddress);
    delay(1000); // 等待一秒钟之间的消息
  }
}
