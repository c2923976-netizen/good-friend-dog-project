#include <Wire.h>

// Most compatible modules answer at one of these two I2C addresses.
uint8_t screenAddress = 0;

// Send a short sequence of commands or pixels to the screen.
void sendToScreen(uint8_t type, const uint8_t* bytes, size_t count) {
  Wire.beginTransmission(screenAddress);
  Wire.write(type);
  Wire.write(bytes, count);
  Wire.endTransmission();
}

void setup() {
  Serial.begin(115200);
  Wire.begin(D4, D5, 100000);
}

void loop() {
  // Retry detection so the serial monitor can report an unplugged screen.
  for (uint8_t address : {0x3C, 0x3D}) {
    Wire.beginTransmission(address);
    if (Wire.endTransmission() == 0) {
      screenAddress = address;
      break;
    }
  }

  if (screenAddress == 0) {
    Serial.println("OLED not detected");
    delay(1000);
    return;
  }

  // Initialize a 128 x 64 SSD1306-compatible OLED and turn it on.
  const uint8_t init[] = {
    0xAE, 0xD5, 0x80, 0xA8, 0x3F, 0xD3, 0x00, 0x40,
    0x8D, 0x14, 0x20, 0x00, 0xA1, 0xC8, 0xDA, 0x12,
    0x81, 0x7F, 0xD9, 0xF1, 0xDB, 0x40, 0xA4, 0xA6, 0xAF
  };
  sendToScreen(0x00, init, sizeof(init));

  // Clear all 128 x 64 pixels, then position the test text near the centre.
  const uint8_t fullScreen[] = {0x21, 0, 127, 0x22, 0, 7};
  const uint8_t blank[16] = {};
  sendToScreen(0x00, fullScreen, sizeof(fullScreen));
  for (int block = 0; block < 64; block++) sendToScreen(0x40, blank, sizeof(blank));

  const uint8_t textPosition[] = {0x21, 25, 102, 0x22, 3, 3};
  sendToScreen(0x00, textPosition, sizeof(textPosition));
  // Each row holds the five pixel columns for one letter in HELLO, LUCKY!
  const uint8_t letters[][6] = {
    {0x7F,0x08,0x08,0x08,0x7F}, {0x7F,0x49,0x49,0x49,0x41},
    {0x7F,0x40,0x40,0x40,0x40}, {0x7F,0x40,0x40,0x40,0x40},
    {0x3E,0x41,0x41,0x41,0x3E}, {0,0x50,0x30}, {},
    {0x7F,0x40,0x40,0x40,0x40}, {0x3F,0x40,0x40,0x40,0x3F},
    {0x3E,0x41,0x41,0x41,0x22}, {0x7F,0x08,0x14,0x22,0x41},
    {0x07,0x08,0x70,0x08,0x07}, {0,0,0x5F}
  };
  for (const auto& letter : letters) sendToScreen(0x40, letter, sizeof(letter));

  // Keep the result visible and easy to check over USB.
  while (true) {
    Serial.printf("OLED detected at 0x%02X; test text sent\n", screenAddress);
    delay(1000);
  }
}
