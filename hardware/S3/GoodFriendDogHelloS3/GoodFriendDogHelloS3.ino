// GoodFriendDogHelloS3.ino -新ESP32 -S3板上的第1步: "董事会还活着吗?"
//
// 董事会只和电脑谈 USB:
//   -每秒它印上"你好,幸运!,ESP32 -S3还活着"""""你好,幸运!" Arduino IDE的序列监视器, 油, 油, 油, 油, 油, 油, 油, 油, 油, 油,
//   - 也印出一些芯片(模型、核心、记忆)的事实, 所以我们知道我们有什么板子,
//   - 如果董事会内含的颜色很小嵌入的颜色 LED,它缓慢改变颜色(橙色、绿色、蓝色)。
// 如果看到文字、 棋盘、 电缆、 驱动程序以及上传设置, 全部工作。
//
// 如何使用:: Arduino 工具 董事会 = ESP32 = “ESP32S3 Dev 模块 ” 选择董事会的COM港口 : : : : :
// 并按上传( 箭头)。 打开工具 串行监视器, 并将其设为 115200 baud。

// 设置 () 运行 OONCE, 即当棋盘开始( 或者在您按 RST / RESET 按钮后)。
void setup() { // 运行开始后
  // 开始 USB 序列链接,每秒115200位元(序列监视器必须使用相同数字)。
  Serial.begin(115200);
  // 给计算机一个打开连接的时间, 这样第一行就不会丢失。
  delay(1500);

  // 芯片的事实 花生酱 花 ESP.getChipModel(等)是ESP32董事会包件的现成功能。
  Serial.println(); // 打印空行以分隔旧输出
  Serial.println("=== Good Friend Dog: new board check ==="); // 标题行标题行,让我们看到新运行开始的位置
  Serial.printf("Chip: %s, revision %d, %d cores\n", ESP.getChipModel(), ESP.getChipRevision(), ESP.getChipCores()); // 芯片名称、版本和处理器核心数NameNameName
  Serial.printf("Flash memory: %u MB\n", ESP.getFlashChipSize() / (1024 * 1024)); // 闪光=我们的程序存储;字节 - > MB
  // PSRAM = 某些 S3 棋盘( S3 棋盘)的额外内存( PSRAM ) = 额外的内存( S3 棋盘) (PSL)e.gN16R8模型:16 MB闪光,8 MB PSRAM)。
  Serial.printf("PSRAM: %u MB\n", ESP.getPsramSize() / (1024 * 1024)); // 额外内存大小, 在 MB (0 = 零) 中
}

// 循环() 运行一次又一次, 永远, 设置后。
void loop() { // 重复开始, 不论何时
  Serial.println("Hello, Lucky! The ESP32-S3 is alive"); // 一次循环

// “fef”=“仅当该名称存在时”。 RGB_BUILTIN 当所选的棋盘内含颜色时, 当所选棋盘存在时即为存在 LED.
// rgbLedWrite颜色( 平、 红、 绿、 蓝) 设置( 0 = 关闭... 255 = 满)。 低数 = 不甚亮。
#ifdef RGB_BUILTIN // 只有在董事会有颜色时才编译 LED
  // 毫秒=毫秒。
  switch ((millis() / 1000) % 3) { // 从当前第二个颜色( 0, 1 或 2) 中选择颜色
    case 0: rgbLedWrite(RGB_BUILTIN, 40, 15, 0); break;  // 橙色( 入访)
    case 1: rgbLedWrite(RGB_BUILTIN, 10, 30, 8); break;  // 绿色 (友好)绿色绿色
    case 2: rgbLedWrite(RGB_BUILTIN, 10, 12, 40); break; // 蓝色(身份)蓝色(身份)蓝色
  }
#endif

  // 等一等再打招呼
  delay(1000);
}
