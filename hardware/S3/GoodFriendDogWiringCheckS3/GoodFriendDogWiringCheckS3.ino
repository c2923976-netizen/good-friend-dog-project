// GoodFriendDogWiringCheckS3.ino -"哪个针头是连接的东西?" 啥
//
// 如何运作:::::如何如何:如何如何 OLED 具有电力的模块将自自失能和SCL线维持在3.3V(小于),
// 每一个安全针都设置成 INPUT, 弱力拉到0V。
//   - 未接任何器件时，引脚读取为低电平 LOW（0）。
//   - 连接到有电的 OLED单子读高(1)。
// 然后草草草草草图在每对高针上 都尝试I2C扫描 I2C扫描, 所以它也发现屏幕,如果
// SDA/SCL被插入8/9以下的其他针上。 每隔3秒钟印出结果(115,200巴德)。
#include <Wire.h> // Arduino内置 I2C 库

// 安全针来测试(不是安全针来测试) USB、系列、启动或记忆针)。
const int pins[] = {1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 21, 38, 39, 40, 41, 42, 47};
const int count = sizeof(pins) / sizeof(pins[0]); // 列表中有多少个插针

void setup() { // 电源运行一次
  Serial.begin(115200); // USB 115200 Baud 时发来的信息
  delay(1500); // 等待串行监视器连接
}

void loop() { // 一次又一次运行
  Wire.end(); // 读完前,先放出针子,再读完
  int high[count]; // 列表中用于读取高
  int highCount = 0; // 至今我们找到多少高处的针
  Serial.println("=== Wiring check ==="); // 每次新检查的标题
  Serial.print("Pins pulled up to 3.3V: "); // 高针线的起始
  for (int i = 0; i < count; i++) { // 穿过列表中的每一根针
    pinMode(pins[i], INPUT_PULLDOWN); // 输入, 轻轻拉到 0 V
    delay(2); // 静静地暂停,让电压稳定下来
    if (digitalRead(pins[i]) == HIGH) { // 高高 = 有动力的东西连接
      Serial.printf("%d ", pins[i]); // 打印此 pin 编号
      high[highCount++] = pins[i]; // 保存针头,并计数它
    }
  }
  Serial.println(highCount == 0 ? "none" : ""); // 打印“无”或仅结束行

  // 尝试每对高针作为 SDA/ SCL, 并查找屏幕( 0x3C / 0x3D) 或任何 I2C 设备。
  bool foundAny = false; // 如果任何设备回答, 任何设备都变为真实
  for (int a = 0; a < highCount; a++) { // 双对第一针(SDA)
    for (int b = 0; b < highCount; b++) { // 双对的二针( SCL)
      if (a == b) continue; // 无法同时使用 SDA 和 SSCL
      Wire.end(); // 停止上一个 I2C 尝试
      Wire.begin(high[a], high[b], 100000); // 启动 I2C 插针对上
      for (uint8_t address = 1; address < 127; address++) { // 每一个可能的电话地址 /
        Wire.beginTransmission(address); // 锁定这个地址
        if (Wire.endTransmission() == 0) { // 0=设备被应答
          Serial.printf("I2C device at 0x%02X with SDA=%d SCL=%d\n", address, high[a], high[b]); // 汇报设备及针头
          foundAny = true; // 记得我们发现
        }
      }
    }
  }
  if (!foundAny) Serial.println("No I2C device (screen) found"); // 任何对一对都无答应
  delay(3000); // 下次检查前 3 秒
}
