#include <Wire.h>
#include <WiFi.h>
#include <WebServer.h>

// Copy arduino_secrets.example.h to arduino_secrets.h for a real Wi-Fi test.
#if __has_include("arduino_secrets.h")
#include "arduino_secrets.h"
#else
const char* wifiName = "";
const char* wifiPassword = "";
const char* tagKey = "";
#endif

const char* statusPath = "/tag/GFD-3F9C/status";
const char* requestHeaders[] = {"X-Tag-Key"};
WebServer tagServer(80);
bool networkEnabled = false;

enum Mode { IDENTITY, FRIEND, LOST, CHECKIN };

// Most compatible modules answer at one of these two I2C addresses.
uint8_t screenAddress = 0;

// Send a short sequence of commands or pixels to the screen.
void sendToScreen(uint8_t type, const uint8_t* bytes, size_t count) {
  Wire.beginTransmission(screenAddress);
  Wire.write(type);
  Wire.write(bytes, count);
  Wire.endTransmission();
}

bool screenReady = false;

// Three centred lines of pixel data for the required lost message.
const uint8_t lostMessage[][66] = {
  {0,65,127,65,0,0,0,0,0,0,0,0,126,9,9,9,126,0,127,2,12,2,127,0,0,0,0,0,0,0,127,64,64,64,64,0,62,65,65,65,62,0,70,73,73,73,49,0,1,1,127,1,1,0,0,80,48,0,0,0},
  {127,9,9,9,6,0,127,64,64,64,64,0,127,73,73,73,65,0,126,9,9,9,126,0,70,73,73,73,49,0,127,73,73,73,65,0,0,0,0,0,0,0,1,1,127,1,1,0,126,9,9,9,126,0,127,8,20,34,65,0,127,73,73,73,65,0},
  {127,2,12,2,127,0,127,73,73,73,65,0,0,0,0,0,0,0,127,8,8,8,127,0,62,65,65,65,62,0,127,2,12,2,127,0,127,73,73,73,65,0}
};
const uint8_t lineWidths[] = {60,66,42};

void startScreen() {
  Wire.begin(D4, D5, 100000);
  for (uint8_t address : {0x3C, 0x3D}) {
    Wire.beginTransmission(address);
    if (Wire.endTransmission() == 0) {
      screenAddress = address;
      screenReady = true;
      break;
    }
  }
  if (!screenReady) {
    Serial.println("OLED not detected");
    return;
  }

  // Configure the OLED. The last command keeps it dark until Lost.
  const uint8_t init[] = {
    0xAE,0xD5,0x80,0xA8,0x3F,0xD3,0x00,0x40,
    0x8D,0x14,0x20,0x00,0xA1,0xC8,0xDA,0x12,
    0x81,0x7F,0xD9,0xF1,0xDB,0x40,0xA4,0xA6
  };
  sendToScreen(0x00, init, sizeof(init));

  const uint8_t fullScreen[] = {0x21,0,127,0x22,0,7};
  const uint8_t blank[16] = {};
  sendToScreen(0x00, fullScreen, sizeof(fullScreen));
  for (int block = 0; block < 64; block++) sendToScreen(0x40, blank, sizeof(blank));

  for (uint8_t line = 0; line < 3; line++) {
    // Each letter has five columns. Double each one and leave a one-pixel gap.
    const uint8_t width = lineWidths[line] / 6 * 11;
    const uint8_t left = (128 - width) / 2;
    uint8_t pixels[2][121] = {};
    uint8_t output = 0;
    for (uint8_t column = 0; column < lineWidths[line]; column++) {
      if (column % 6 == 5) {
        output++;
        continue;
      }

      // Double each pixel vertically across two eight-pixel OLED pages.
      uint16_t tallColumn = 0;
      for (uint8_t bit = 0; bit < 7; bit++) {
        if (lostMessage[line][column] & (1 << bit)) tallColumn |= 3 << (2 * bit);
      }
      pixels[0][output] = pixels[0][output + 1] = uint8_t(tallColumn);
      pixels[1][output] = pixels[1][output + 1] = uint8_t(tallColumn >> 8);
      output += 2;
    }

    for (uint8_t half = 0; half < 2; half++) {
      const uint8_t page = 1 + line * 2 + half;
      const uint8_t position[] = {0x21,left,uint8_t(left + width - 1),0x22,page,page};
      sendToScreen(0x00, position, sizeof(position));
      for (uint8_t offset = 0; offset < width; offset += 16) {
        const uint8_t remaining = width - offset;
        sendToScreen(0x40, pixels[half] + offset, remaining < 16 ? remaining : 16);
      }
    }
  }
  Serial.println("OLED ready");
}

// Each colour pin connects through its own 220 ohm resistor.
const int redPin = D10;
const int greenPin = D1;
const int bluePin = D2;

// Design colours: red, green and blue brightness from 0 to 255.
const uint8_t friendColour[] = {94, 148, 80};
const uint8_t identityColour[] = {102, 114, 192};
const uint8_t lostColour[] = {210, 96, 79};
const uint8_t checkinColour[] = {224, 129, 47};


Mode mode = IDENTITY;
unsigned long started;
bool demo = false;

void setMode(Mode next) {
  if (screenReady && (mode == LOST) != (next == LOST)) {
    const uint8_t command = next == LOST ? 0xAF : 0xAE;
    sendToScreen(0x00, &command, 1);
  }
  mode = next;
  started = millis();
}

// A brightness of zero switches all three channels off.
void showColour(const uint8_t colour[], unsigned int brightness) {
  analogWrite(redPin, colour[0] * brightness / 255);
  analogWrite(greenPin, colour[1] * brightness / 255);
  analogWrite(bluePin, colour[2] * brightness / 255);
}

void startNetwork() {
  if (!wifiName[0] || !tagKey[0]) {
    Serial.println("Wi-Fi setup is missing; USB test commands still work");
    return;
  }

  // Only this dog's endpoint accepts commands, and only with the matching demo key.
  tagServer.collectHeaders(requestHeaders, 1);
  tagServer.on(statusPath, HTTP_POST, []() {
    if (!tagServer.hasHeader("X-Tag-Key") || tagServer.header("X-Tag-Key") != tagKey) {
      tagServer.send(401, "text/plain", "Invalid tag key");
      return;
    }
    const String status = tagServer.arg("plain");
    if (status != "lost" && status != "normal") {
      tagServer.send(400, "text/plain", "Expected lost or normal");
      return;
    }

    demo = false;
    setMode(status == "lost" ? LOST : IDENTITY);
    tagServer.send(200, "text/plain", status);
  });

  // Create a private Wi-Fi network the phone can join directly.
  WiFi.mode(WIFI_AP);
  const IPAddress address(192, 168, 4, 1);
  if (!WiFi.softAPConfig(address, address, IPAddress(255, 255, 255, 0)) ||
      !WiFi.softAP(wifiName, wifiPassword)) {
    Serial.println("Could not start tag hotspot");
    return;
  }

  tagServer.begin();
  networkEnabled = true;
  Serial.print("Tag hotspot IP: ");
  Serial.println(WiFi.softAPIP());
}

void setup() {
  pinMode(redPin, OUTPUT);
  pinMode(greenPin, OUTPUT);
  pinMode(bluePin, OUTPUT);
  Serial.begin(115200);
  startScreen();
  startNetwork();
  setMode(IDENTITY);
}

void loop() {
  if (networkEnabled) tagServer.handleClient();
  // Commands: i = identity, f = friend, l = lost, x = found,
  // c = check-in, d = automatic demo.
  while (Serial.available()) {
    char command = Serial.read();
    if (command == 'x') {
      demo = false;
      setMode(IDENTITY);
    } else if (command == 'l') {
      demo = false;
      setMode(LOST);
    } else if (mode != LOST) {
      switch (command) {
        case 'i': demo = false; setMode(IDENTITY); break;
        case 'f': demo = false; setMode(FRIEND); break;
        case 'c': demo = false; setMode(CHECKIN); break;
        case 'd': demo = true; setMode(IDENTITY); break;
      }
    }
  }

  unsigned long elapsed = millis() - started;
  switch (mode) {
    case IDENTITY: {
      // Fade up and down once every three seconds.
      unsigned int phase = elapsed % 3000;
      unsigned int ramp = phase < 1500 ? phase : 3000 - phase;
      showColour(identityColour, 12 + ramp * 243 / 1500);
      if (demo && elapsed >= 4500) setMode(FRIEND);
      break;
    }
    case FRIEND:
      // Green stays solid for three seconds.
      showColour(friendColour, 255);
      if (elapsed >= 3000) setMode(demo ? CHECKIN : IDENTITY);
      break;
    case LOST:
      // 250 ms on + 250 ms off = two flashes per second.
      showColour(lostColour, elapsed % 500 < 250 ? 255 : 0);
      break;
    case CHECKIN:
      // Two short orange blinks, then return to blue.
      showColour(checkinColour, elapsed < 180 || (elapsed >= 360 && elapsed < 540) ? 255 : 0);
      if (elapsed >= 900) setMode(IDENTITY);
      break;
  }
  delay(10);
}
