#include <Wire.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <Preferences.h>

// The board uses the Wi-Fi and HTTPS settings from this ignored local file.
#if __has_include("arduino_secrets.h")
#include "arduino_secrets.h"
#else
const char* wifiName = "";
const char* wifiPassword = "";
const char* publicServer = "";
const char* devicePassword = "";
const char* rootCertificate = "";
#endif
const char* tagPath = "/gfd/tag/GFD-3F9C";
QueueHandle_t cloudModes = nullptr;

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
const int buzzerPin = D3;

// Design colours: red, green and blue brightness from 0 to 255.
const uint8_t friendColour[] = {94, 148, 80};
const uint8_t identityColour[] = {102, 114, 192};
const uint8_t lostColour[] = {210, 96, 79};
const uint8_t checkinColour[] = {224, 129, 47};


Mode mode = IDENTITY;
unsigned long started;
bool demo = false;
Preferences tagMemory;
bool memoryReady = false;
int testOutput = -1;
unsigned long testStarted = 0;
bool testingBuzzer = false;
unsigned long buzzerTestStarted = 0;

void setMode(Mode next) {
  if (screenReady && (mode == LOST) != (next == LOST)) {
    const uint8_t command = next == LOST ? 0xAF : 0xAE;
    sendToScreen(0x00, &command, 1);
  }
  // Save the Lost latch only when it changes, so a power cut cannot clear it.
  if (memoryReady && (mode == LOST) != (next == LOST)) {
    tagMemory.putBool("lost", next == LOST);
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

// Read new server commands. Offline or invalid replies leave the display alone.
void readCloudMode(void*) {
  String previous;
  uint64_t previousRevision = 0;
  while (true) {
    if (WiFi.status() == WL_CONNECTED && time(nullptr) > 1700000000) {
      WiFiClientSecure client;
      client.setCACert(rootCertificate);
      HTTPClient request;
      request.setConnectTimeout(2500);
      request.setTimeout(2500);
      if (request.begin(client, String(publicServer) + tagPath)) {
        request.setAuthorization("tag", devicePassword);
        if (request.GET() == HTTP_CODE_OK) {
          const String json = request.getString();
          const int key = json.indexOf("\"mode\"");
          const int colon = key < 0 ? -1 : json.indexOf(':', key + 6);
          const int firstQuote = colon < 0 ? -1 : json.indexOf('"', colon + 1);
          const int lastQuote = firstQuote < 0 ? -1 : json.indexOf('"', firstQuote + 1);
          if (lastQuote > firstQuote) {
            const String value = json.substring(firstQuote + 1, lastQuote);
            // Updated is zero until the server has received an explicit command.
            const int revisionKey = json.indexOf("\"updated\"");
            const int colonAt = revisionKey < 0 ? -1 : json.indexOf(':', revisionKey + 9);
            const uint64_t revision = colonAt < 0 ? 0 : strtoull(json.c_str() + colonAt + 1, nullptr, 10);
            if (revision > 0 && (revision != previousRevision || value != previous)) {
              // Node-RED calls Found "identity".
              Mode next;
              if (value == "lost") next = LOST;
              else if (value == "identity") next = IDENTITY;
              else if (value == "friend") next = FRIEND;
              else if (value == "checkin") next = CHECKIN;
              else { request.end(); vTaskDelay(pdMS_TO_TICKS(2000)); continue; }
              xQueueOverwrite(cloudModes, &next);
              previous = value;
              previousRevision = revision;
              Serial.println("Server mode: " + value);
            }
          }
        }
        request.end();
      }
    }
    vTaskDelay(pdMS_TO_TICKS(2000));
  }
}

void startNetwork() {
  if (!wifiName[0] || !publicServer[0] || !devicePassword[0] || !rootCertificate[0]) {
    Serial.println("Public server configuration is missing");
    return;
  }

  cloudModes = xQueueCreate(1, sizeof(Mode));
  if (!cloudModes) return;

  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(wifiName, wifiPassword);
  // TLS verifies the server certificate against both the hostname and the current date.
  configTime(0, 0, "time.cloudflare.com", "pool.ntp.org");
  xTaskCreate(readCloudMode, "cloud-mode", 8192, nullptr, 1, nullptr);
}

void updateBuzzer(unsigned long elapsed) {
  // An active buzzer has a fixed pitch. Vary the rhythm for each mode.
  bool beep = false;
  if (testingBuzzer && millis() - buzzerTestStarted >= 150) testingBuzzer = false;
  switch (mode) {
    case FRIEND:
      beep = elapsed < 70 || (elapsed >= 130 && elapsed < 280);
      break;
    case LOST: {
      unsigned long phase = elapsed % 3000;
      beep = phase < 110 || (phase >= 220 && phase < 330);
      break;
    }
    case CHECKIN: beep = elapsed < 100; break;
    case IDENTITY: break;
  }
  // The module sounds when its I/O pin is low.
  digitalWrite(buzzerPin, beep || testingBuzzer ? LOW : HIGH);
}

void setup() {
  pinMode(buzzerPin, OUTPUT);
  digitalWrite(buzzerPin, HIGH);
  pinMode(redPin, OUTPUT);
  pinMode(greenPin, OUTPUT);
  pinMode(bluePin, OUTPUT);
  Serial.begin(115200);
  startScreen();
  memoryReady = tagMemory.begin("goodfrienddog", false);
  setMode(memoryReady && tagMemory.getBool("lost", false) ? LOST : IDENTITY);
  startNetwork();
}

void loop() {
  Mode next;
  if (cloudModes && xQueueReceive(cloudModes, &next, 0) == pdPASS) {
    if (mode != LOST || next == LOST || next == IDENTITY) {
      demo = false;
      testOutput = -1;
      setMode(next);
    }
  }
  // Commands: i = identity, f = friend, l = lost, x = found,
  // c = check-in, d = automatic demo.
  while (Serial.available()) {
    char command = Serial.read();
    if (command == 'b') {
      testingBuzzer = true;
      buzzerTestStarted = millis();
    } else if (command == 'x') {
      demo = false;
      setMode(IDENTITY);
    } else if (command == 'l') {
      demo = false;
      setMode(LOST);
    } else if (mode != LOST) {
      // 1 = D10, 2 = D1, 3 = D2. Test each physical output for two seconds.
      if (command >= '1' && command <= '3') {
        const int outputs[] = {D10, D1, D2};
        testOutput = outputs[command - '1'];
        testStarted = millis();
      }
      switch (command) {
        case 'i': demo = false; setMode(IDENTITY); break;
        case 'f': demo = false; setMode(FRIEND); break;
        case 'c': demo = false; setMode(CHECKIN); break;
        case 'd': demo = true; setMode(IDENTITY); break;
      }
    }
  }

  const unsigned long elapsed = millis() - started;
  updateBuzzer(elapsed);

  if (testOutput >= 0 && mode != LOST && millis() - testStarted < 2000) {
    analogWrite(redPin, redPin == testOutput ? 160 : 0);
    analogWrite(greenPin, greenPin == testOutput ? 160 : 0);
    analogWrite(bluePin, bluePin == testOutput ? 160 : 0);
    delay(10);
    return;
  }
  testOutput = -1;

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
