// GoodFriendDogI2cScanS3.ino - 找到 OLED:它回答哪个针和地址???????????????。
//
// 光化电解码装置在董事会"呼叫"他们的地址(1.126)时回答 这个草图调用每个地址,这叫法是"", 这叫
// 首先是SDA = GPIO 8/SCL = GPIO 9(我们的计划),然后是两根电线互换(9 / 8),
// 并打印每个解答装置 OLED 通常为 0x3C 或 0x3D。
#include <Wire.h> // Arduino内置 I2C 库

// 试一针对: 开始 I2C 键, 调用每个地址, 打印谁接听。 输出: 有多少人接听。
int scan(int sda, int scl) { // 辅助手:扫描一台自失能/SCL针针对
  Wire.end();                 // 停止上一个尝试( 如果有)
  Wire.begin(sda, scl, 100000); // 以100计启动 I2C 在这些针上 kHz
  delay(50); // 短暂暂停,所以公交车就解决了
  int found = 0; // 答对答设备答的
  for (uint8_t address = 1; address < 127; address++) { // 每个可能的电话地址,1至126
    Wire.beginTransmission(address); // 锁定这个地址
    if (Wire.endTransmission() == 0) { // 0=设备被应答
      Serial.printf("  device at 0x%02X (SDA=%d, SCL=%d)\n", address, sda, scl); // 以十六进制打印地址和所使用的针
      found++; // 数一个设备一个设备
    }
  }
  return found; // 还给答答的装置数
}

void setup() { // 电源运行一次
  Serial.begin(115200); // USB 115200 Baud 时发来的信息
  pinMode(7, OUTPUT); // GPIO 7 = 铃木针,设定为输出
  digitalWrite(7, HIGH); // 安静的嗡嗡嗡
  delay(1500); // 等待串行监视器连接
}

void loop() { // 一次又一次运行
  Serial.println("=== I2C scan ==="); // 每次新扫描的页眉
  int a = scan(8, 9); // 试试计划中的电线:SDA 8、SCL 9
  int b = scan(9, 8); // 试换电线:SDA 9、SCL 8
  if (a + b == 0) Serial.println("  nothing answered: check the 4 OLED wires (VCC 3V3, GND, SDA, SCL)"); // 尝试 = 电线问题
  delay(2000); // 下次扫描前 等待 2 秒
}
