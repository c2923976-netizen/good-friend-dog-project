// GoodFriendDogGpsS3.ino
// 使用 M100EG-C2 模块对YED-M-Test-C 董事会进行安全、独立的测试。
//
// 试验的
//   1. 与谈判谈判 GPS 乌阿尔特1号机起航115200号帆船,我...,我...
//   2. 检查模块回答“AT”。,我检查了该模块的答案是
//   3. 转 GPS 接听器上写着"AT+CGNSPWR=1",我懂
//   4. 每两秒钟要求用“AT+CGNSINF”定位一次。
//   5. 打印短线,例如: 、
//        GPS 固定点: 45.470800, 9.178500(7颗卫星): 45.470
//      或:
//        GPS:还没有修复( 靠近窗口)
//   6. 使您在 Arduino 序列监视器,每打
//      字符发送到 GPS 表格中,每个答案都打印。
//
// 迎接这场考验
//   GPS RXD - > ESP32-S3 GPIO 17 (ESP32发送)
//   GPS 板 TXD - > ESP32-S3 GPIO 18 (ESP32 收到)
//   GPS 模块的 GND 接 ESP32-S3 的 GND
//   GPS 电板电源 - > 其5-12 V 供应, 从未有ESP32 3V3 针
//
// 重要: 拔出 USB 在移动任何电线之前。在连接 RXD/TXD之前,
// 证明 GPS UART板的UART针针是3.3V逻辑,不是1.8V或5V。
//
// 自动设计
//   董事会:ESP32S3 Dev模块
//   港口:董事会的COM 港口(交换标有COM12)
//   序列监视器: 115200 baud, "Both NL- CI"

#include <HardwareSerial.h> // 让我们使用ESP32的 额外序列港口

// - - - - - -连接 - - - -
// GPIO 18号收到 GPS 董事会的TXD。
// 17号GPIO 向 GPS 董事会的RXD。
const int GPS_RX_PIN = 18; // ESP32 针,听 GPS
const int GPS_TX_PIN = 17; // ESP32 和 GPS
const unsigned long GPS_BAUD = 115200; // 速度 GPS 链接(m与模块匹配)

// UARA1与ESP32的分开 USB 序列监测器(UAR0)。
HardwareSerial gps(1); // “gps”=序列端口1 = 序列端

// - - - - - - - - - - 时间 - - - - - -
unsigned long lastPositionRequest = 0; // 最后一个位置位置问题的时间
unsigned long lastSkipNotice = 0; // 最后一个“ 无法回答” 警告的时间
unsigned long lastTypedCommand = 0; // 用户上次输入某个东西的时间
bool gpsLinkReady = false; // 一旦模块回答为真, 即为真

// - - - - - - - - - - - - 线读取器 - - -
// 模块发送文本。 我们一次收集一行, 以便打印它
// 并读取位置字段。固定数组避免分配内存。
const size_t LINE_SIZE = 320; // 最多319个字母+最后标记
char gpsLine[LINE_SIZE]; // 正在收集的直线
size_t gpsLineLength = 0; // 里面有多少字母,到目前为止里有多少字母

// 将用逗号分隔的线条分割成字段
// 足够 CGNSINF。 缺失的字段变为空字符串。
int splitFields(char* text, char* fields[], int maxFields) { // 帮助帮助: 在每个逗号上切线
  int count = 0; // 迄今找到的字段数
  char* start = text; // 当前字段开始于

  // 删除第一个字段前的空格。
  while (*start == ' ') start++;

  fields[count++] = start; // 开始于起始时开始的第一个字段
  for (char* p = start; *p != '\0' && count < maxFields; p++) { // 贯穿文字的每一字母
    if (*p == ',') { // 找到逗号了吗?
      *p = '\0'; // 上一个字段的结尾
      fields[count++] = p + 1; // 逗号后开始下一个字段
    }
  }
  return count; // 返回我们找到的字段数
}

// 处理来自 GPS 模块。
void handleGpsLine(char* line) { // 帮助: 处理一个 GPS 直线
  if (line[0] == '\0') return; // 空行:无可做

  // 显示模块的真实答案。 这同时也是传递模式 :
  // 没有任何东西隐藏在 监视连续监视器的人面前,我从不隐瞒任何秘密,我从不隐瞒任何秘密
  Serial.println(line); // 打印用户的行

  // "OK"是模块对一个好的AT命令的标准回答,我...,我...,我...
  if (strcmp(line, "OK") == 0) gpsLinkReady = true; // 回答 OK: 链接工作

  // CGNSINF 字段在此使用 :
  //   [0] 全球导航卫星系统运行状态
  //   [1] 固定状态(1=现有职位)
  //   [3] 纬度
  //   [4] 经度
  //   [15] 卫星的使用
  if (strncmp(line, "+CGNSINF:", 9) != 0) return; // 停止

  char* fields[24] = {}; // 最多24个外地指针 20
  const int count = splitFields(line + 9, fields, 24); // 在“+CGNSINF:”之后分隔文字
  if (count < 16) { // 读取位置的字段太少字段
    Serial.println("GPS: CGNSINF answer had too few fields"); // 警告用户
    return; // 放弃于此线上
  }

  const bool hasFix = atoi(fields[1]) == 1; // 字段 1 = 1 表示已知位置
  const double latitude = atof(fields[3]); // 纬度的文本 - > 数字
  const double longitude = atof(fields[4]); // 经度的文本 - > 数字
  const int satellites = atoi(fields[15]); // 使用了多少颗卫星

  // 有些模块在填充纬度/纬度前简单说“固定”。
  if (!hasFix || latitude == 0.0 || longitude == 0.0) { // 没有修复, 或位置仍然为 0 0 0 0
    Serial.println("GPS: no fix yet (go near a window)"); // 告诉用户等待或移动或移动
    return; // 仅打印
  }

  Serial.print("GPS fix: "); // 结果行起始
  Serial.print(latitude, 6); // 6小数点为6的纬度
  Serial.print(", "); // 单立方
  Serial.print(longitude, 6); // 经经,小于6小数
  Serial.print(" ("); // 单立方
  Serial.print(satellites); // 卫星数目数
  Serial.println(" satellites)"); // 成果项目结尾
}

// 接受任何事物, GPS 已经发送了董事会, 且没有等待延迟。
// 每一完成的线线线都改为 handleGpsLine().
void readGpsLines() { // 帮助帮助: 将信件收集到行中
  while (gps.available() > 0) { // 重复,而信件等待
    const char c = (char)gps.read(); // 采取下一封信
    if (c == '\r') continue; // 忽略运返回

    if (c == '\n') { // 新建行=行完成
      gpsLine[gpsLineLength] = '\0'; // 文本的结束
      handleGpsLine(gpsLine); // 处理完成行
      gpsLineLength = 0; // 开始新空行
      continue; // 继续下一封信
    }

    if (gpsLineLength < LINE_SIZE - 1) { // 排队里还有房间吗???
      gpsLine[gpsLineLength++] = c; // 添加字母并计数
    } else { // 线条已满
      // 如果一条线线出乎意料地长, 则保护缓冲。
      gpsLine[gpsLineLength] = '\0'; // 文本的结束
      handleGpsLine(gpsLine); // 处理我们拥有的东西
      gpsLineLength = 0; // 开始新空行
    }
  }
}

// 向模块发送一个命令并在序列监视器中显示它。
void sendGpsCommand(const char* command) { // 帮助帮助: 发送一个 AT 命令
  gps.print(command); // 发送命令文本
  gps.print("\r\n"); // ATT 命令必须用 CR + LF 结束
  Serial.print("> "); // 计算机上显示“ >”提示
  Serial.println(command); // 以及我们所派遣的命令,
}

// 等待最多10秒后模块用“OK”回答“AT”。
// 稍稍延迟(a) 电话让这个新手友好
// 10秒内没有延误 10秒后 10秒后
bool checkAtLink() { // 帮助帮助: 如果模块回答 "确定", 则为真
  const unsigned long start = millis(); // 开始等待的时间
  unsigned long lastTry = 0; // 最后一个“ AT” 时间( 0 = 尚未)
  gpsLinkReady = false; // 还没看到OK

  while (millis() - start < 10000) { // 继续试10秒
    if (lastTry == 0 || millis() - lastTry >= 1000) { // 第一次试,或上次试后1秒
      sendGpsCommand("AT"); // 问"你在那里吗?"
      lastTry = millis(); // 记得当我们问
    }
    readGpsLines(); // 读过任何答案读过任何答案
    if (gpsLinkReady) return true; // a OK 抵达:成功
    delay(10); // 重新检查前暂停 yim 微小
  }

  return false; // 10秒没有确定通过
}

// 将用户输入的任何字符直接发送到 GPS 模块。
// 这是测试制造商 AT 命令的传记模式。
void passThroughTypedText() { // 帮助 : 将输入的文本转发到 GPS
  while (Serial.available() > 0) { // 正在等待打印信函时重复字
    const char c = (char)Serial.read(); // 选择下一个已键入字母
    gps.write((uint8_t)c); // 传下去 GPS 模块模块
    lastTypedCommand = millis(); // 记住当用户键入
  }
}

void setup() { // 电源运行一次
  Serial.begin(115200); // USB 115200 Baud 时发来的信息
  delay(500); // 等待串行监视器连接
  Serial.println(); // 将旧输出分离的空行
  Serial.println("=== Good Friend Dog GPS test ==="); // 此测试的本测试标题行
  Serial.println("GPS UART: 115200, ESP32 TX=GPIO17, ESP32 RX=GPIO18"); // 提醒提醒委员会注意 GPS 电线 电线

  gps.begin(GPS_BAUD, SERIAL_8N1, GPS_RX_PIN, GPS_TX_PIN); // 开始 GPS 端口: 速度, 8N1 格式, 品针
  delay(300); // 给给 GPS 启动端口, 开始时间

  Serial.println("Checking the GPS board with AT..."); // 宣布链接检查
  gpsLinkReady = checkAtLink(); // 尝试 at 最多 10 s,然后保存结果

  Serial.println("Turning the GPS receiver on..."); // 宣布接收器开关
  sendGpsCommand("AT+CGNSPWR=1"); // 切换 GPS 收听器接听器

  Serial.println("Type an AT command here at any time."); // 解释通过传输模式
  Serial.println("Expected position format: GPS fix: latitude, longitude (satellites)"); // 解释结果项目
  lastPositionRequest = millis(); // 现在开始二秒位置计时器
}

void loop() { // 一次又一次运行
  // 首先,转发用户输入的任何信息。
  passThroughTypedText(); // 向前键入文字到 GPS

  // 然后收集所有被送回的线条 GPS 模块。
  readGpsLines(); // 读取和处理 GPS 答答答答答答

  // 每两秒钟要求一个新位置。 如果用户只输入命令
  // 等待2秒钟,这样两个答案就不会混在一起。
  const bool userJustTyped = millis() - lastTypedCommand < 2000; // 如果用户在最后 2 s 中键入用户为真,则该用户为真
  if (!userJustTyped && millis() - lastPositionRequest >= 2000) { // 用户自上一个问题后静静和2秒
    sendGpsCommand("AT+CGNSINF"); // 要求当前位置
    lastPositionRequest = millis(); // 重新启动二秒计时器
  }

  // 如果没有收到可读数据,每隔30秒就发出一次安静的提醒。
  // 它不会停止自动提出职位要求。
  if (!gpsLinkReady && millis() - lastSkipNotice >= 30000) { // 尚未确定,上次警告后30秒
    Serial.println("GPS: no AT/OK seen yet. Check TX/RX, GND and the T/R jumper."); // 用户的线条提示
    lastSkipNotice = millis(); // 重新启动 30 秒计时器
  }
}
