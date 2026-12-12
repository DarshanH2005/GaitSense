// GaitSense: four-FSR bench test for ESP32-C3 SuperMini (no ADS1115).
// Power the ESP through USB only. Open Serial Monitor at 115200 baud.
// Each FSR: 3V3 -- 10k -- FSR -- junction -- GPIO pin;
//           junction -- its own 10k -- shared ESP GND.

const uint8_t fsrPins[4] = {0, 1, 3, 4};
const char* fsrNames[4] = {
  "Heel", "Midfoot", "MedialForefoot", "LateralForefoot"
};

void setup() {
  Serial.begin(115200);
  delay(1500);  // Give the USB serial monitor time to connect.

  analogReadResolution(12);  // Raw ADC result: 0-4095.
  for (uint8_t i = 0; i < 4; ++i) {
    analogSetPinAttenuation(fsrPins[i], ADC_11db);
  }

  Serial.println("GaitSense ESP32-C3 FSR test");
  Serial.println("Press one sensor at a time. Its value should rise.");
  Serial.println("Name(pin): raw / millivolts");
}

void loop() {
  for (uint8_t i = 0; i < 4; ++i) {
    uint32_t rawTotal = 0;
    uint32_t mvTotal = 0;
    for (uint8_t sample = 0; sample < 8; ++sample) {
      rawTotal += analogRead(fsrPins[i]);
      mvTotal += analogReadMilliVolts(fsrPins[i]);
    }

    Serial.print(fsrNames[i]);
    Serial.print("(GPIO");
    Serial.print(fsrPins[i]);
    Serial.print("): ");
    Serial.print(rawTotal / 8);
    Serial.print(" / ");
    Serial.print(mvTotal / 8);
    Serial.print(" mV");
    if (i != 3) Serial.print("  |  ");
  }
  Serial.println();
  delay(250);
}
