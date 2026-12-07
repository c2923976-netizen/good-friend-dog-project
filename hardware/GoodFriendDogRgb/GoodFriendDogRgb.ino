// Each colour pin connects through its own 220 ohm resistor.
const int redPin = D10;
const int greenPin = D1;
const int bluePin = D2;

// Design colours: red, green and blue brightness from 0 to 255.
const uint8_t friendColour[] = {94, 148, 80};
const uint8_t identityColour[] = {102, 114, 192};
const uint8_t lostColour[] = {210, 96, 79};
const uint8_t checkinColour[] = {224, 129, 47};

enum Mode { IDENTITY, FRIEND, LOST, CHECKIN };
Mode mode = IDENTITY;
unsigned long started;
bool demo = false;

void setMode(Mode next) {
  mode = next;
  started = millis();
}

// A brightness of zero switches all three channels off.
void showColour(const uint8_t colour[], unsigned int brightness) {
  analogWrite(redPin, colour[0] * brightness / 255);
  analogWrite(greenPin, colour[1] * brightness / 255);
  analogWrite(bluePin, colour[2] * brightness / 255);
}

void setup() {
  pinMode(redPin, OUTPUT);
  pinMode(greenPin, OUTPUT);
  pinMode(bluePin, OUTPUT);
  Serial.begin(115200);
  setMode(IDENTITY);
}

void loop() {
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

