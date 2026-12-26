// ESP32 DevKit, Arduino core. Atlas Scientific EZO modules in I2C mode.
// Use electrically isolated carriers for the probes in the same water sample.
#include <Arduino.h>
#include <Wire.h>

constexpr uint8_t PH = 99, EC = 100, RTD = 102;

bool exchangeEzo(uint8_t address, const char *command, float *result) {
  Wire.beginTransmission(address);
  Wire.write(reinterpret_cast<const uint8_t *>(command), strlen(command));
  if (Wire.endTransmission() != 0) return false;
  delay(1000);
  if (Wire.requestFrom(address, static_cast<size_t>(32)) == 0 || Wire.read() != 1) return false;
  char buffer[32] = {};
  size_t n = 0;
  while (Wire.available() && n < sizeof(buffer) - 1) {
    int c = Wire.read();
    if (c <= 0) break;
    buffer[n++] = char(c);
  }
  if (!result) return true;
  char *end = nullptr;
  *result = strtof(buffer, &end);
  return end != buffer && *end == 0 && isfinite(*result);
}

bool sample() {
  float temp, ph, ec;
  if (!exchangeEzo(RTD, "R", &temp) || temp < 0 || temp > 60) return false;
  char compensate[20];
  snprintf(compensate, sizeof(compensate), "T,%.2f", temp);
  if (!exchangeEzo(PH, compensate, nullptr) || !exchangeEzo(EC, compensate, nullptr)) return false;
  if (!exchangeEzo(PH, "R", &ph) || !exchangeEzo(EC, "R", &ec)) return false;
  Serial.printf("{\"ph\":%.3f,\"temp\":%.2f,\"ec\":%.2f}\n", ph, temp, ec);
  return true;
}

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);
  Wire.setClock(100000);
}

void loop() {
  if (!Serial.available()) { delay(10); return; }
  String cmd = Serial.readStringUntil('\n');
  cmd.trim();
  if (cmd != "READ") return;
  Serial.print("BEGIN\n");
  for (int i = 0; i < 3; ++i) {
    if (!sample()) { Serial.print("ERROR\n"); return; }
  }
}
