#include <Wire.h>

// ESP32-C3 SuperMini: four FSRs plus MPU6050. USB power only for testing.
const uint8_t fsrPins[] = {0, 1, 3, 4};
const char* fsrNames[] = {"Heel", "Midfoot", "Medial", "Lateral"};
const uint8_t mpuAddress = 0x68;  // MPU AD0 connected to GND
bool mpuReady = false;

bool writeMpu(uint8_t reg, uint8_t value) {
  Wire.beginTransmission(mpuAddress);
  Wire.write(reg);
  Wire.write(value);
  return Wire.endTransmission() == 0;
}

bool readMpu(int16_t* values) {
  Wire.beginTransmission(mpuAddress);
  Wire.write(0x3B); // ACCEL_XOUT_H; 14 bytes include temperature
  if (Wire.endTransmission(false) != 0) return false;
  if (Wire.requestFrom(mpuAddress, static_cast<uint8_t>(14)) != 14) return false;
  for (int i = 0; i < 7; ++i) {
    uint16_t high = Wire.read();
    uint16_t low = Wire.read();
    values[i] = static_cast<int16_t>((high << 8) | low);
  }
  return true;
}

void setup() {
  Serial.begin(115200);
  delay(1500);
  analogReadResolution(12);
  for (uint8_t pin : fsrPins) analogSetPinAttenuation(pin, ADC_11db);

  Wire.begin(6, 5); // SDA GPIO6, SCL GPIO5
  Wire.setTimeOut(50);
  mpuReady = writeMpu(0x6B, 0x00); // wake MPU6050
  if (mpuReady) {
    delay(100);
    mpuReady = writeMpu(0x1B, 0x00) && writeMpu(0x1C, 0x00); // +/-250 deg/s, +/-2g
  }
  Serial.println("GaitSense: four FSRs and MPU6050");
  Serial.println(mpuReady ? "MPU6050 connected" : "MPU6050 not found at 0x68; check wiring, then reset");
}

void loop() {
  Serial.print("FSR mV: ");
  for (int i = 0; i < 4; ++i) {
    uint32_t total = 0;
    for (int j = 0; j < 8; ++j) total += analogReadMilliVolts(fsrPins[i]);
    Serial.print(fsrNames[i]); Serial.print("="); Serial.print(total / 8);
    if (i < 3) Serial.print(" | ");
  }
  Serial.println();

  int16_t v[7];
  if (mpuReady && readMpu(v)) {
    Serial.printf("Accel (g): X=%.2f Y=%.2f Z=%.2f | Gyro (deg/s): X=%.1f Y=%.1f Z=%.1f\n",
      v[0] / 16384.0f, v[1] / 16384.0f, v[2] / 16384.0f,
      v[4] / 131.0f, v[5] / 131.0f, v[6] / 131.0f);
  } else {
    Serial.println("MPU6050 read failed: check VCC, GND, SDA, SCL and AD0; then reset");
  }
  Serial.println("---");
  delay(500);
}
