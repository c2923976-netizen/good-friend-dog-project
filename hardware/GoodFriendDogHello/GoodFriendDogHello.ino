// Start the USB serial connection so the computer can read the message.
void setup() {
  Serial.begin(115200);
}

// Repeat the message so it is visible even if the monitor opens late.
void loop() {
  Serial.println("Hello, Lucky!");
  delay(1000);
}
