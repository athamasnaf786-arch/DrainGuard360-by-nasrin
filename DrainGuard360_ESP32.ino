#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>

// ---------- EDIT THESE ----------
const char* WIFI_SSID = "YOUR_WIFI_NAME";
const char* WIFI_PASS = "YOUR_WIFI_PASSWORD";
const String SCRIPT_URL = "PASTE_APPS_SCRIPT_URL_HERE";   // ends with /exec
const String DEVICE_KEY = "PASTE_DEVICE_KEY_HERE";        // shown in the Apps Script log after setupAdmin()
const String MACHINE_ID = "DG-001";                        // same as the Machine ID in the dashboard
const unsigned long TRIP_MS = 20000;       // motor run time for one trip. TEST with the rope disconnected first!
const unsigned long HEARTBEAT_MS = 5000;   // heartbeat every 5 seconds

// Ultrasonic sensor (HC-SR04 or waterproof JSN-SR04T) fixed at side A, aimed along the drain at a flat plate on the rake.
// Watch the Serial Monitor: note the distance with the rake at A and at B, then type both numbers here.
const float DIST_A_CM = 30;    // reading when the rake is at side A
const float DIST_B_CM = 300;   // reading when the rake is at side B

// ---------- PINS ----------
const int IN1 = 26, IN2 = 27;   // L298N IN1, IN2 (leave the ENA jumper on)
const int ESTOP_PIN = 14;       // emergency push button between the pin and GND
const int TRIG_PIN = 5, ECHO_PIN = 18;   // sensor. ECHO is 5 V on an HC-SR04: use a 1k + 2k voltage divider down to 3.3 V

volatile int pending = 0;       // 1 = A to B, -1 = B to A, 2 = stop (set by the Wi-Fi task)
int running = 0;
unsigned long runEnd = 0;
String lastAck = "";
volatile int stage = -1;        // -1 no reading, 0 Started, 1 In the middle, 2 Almost there, 3 Ended
volatile int lastDir = 1;       // direction of the latest trip: 1 = A to B, -1 = B to A

void motor(int d) { digitalWrite(IN1, d == 1 ? HIGH : LOW); digitalWrite(IN2, d == -1 ? HIGH : LOW); }

String get(const String& q) {
  WiFiClientSecure client; client.setInsecure();
  HTTPClient http; http.begin(client, SCRIPT_URL + q);
  http.setFollowRedirects(HTTPC_STRICT_FOLLOW_REDIRECTS);
  String body = (http.GET() == 200) ? http.getString() : "";
  http.end(); return body;
}
String field(const String& b, const String& k) {   // reads "key":"text"
  int i = b.indexOf("\"" + k + "\":\""); if (i < 0) return "";
  i += k.length() + 4;
  int j = b.indexOf('"', i); return j < 0 ? "" : b.substring(i, j);
}
void netTask(void*) {   // runs separately so slow internet never delays the motor
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  for (;;) {
    if (WiFi.status() != WL_CONNECTED) { delay(2000); continue; }
    String b = get("?action=heartbeat&key=" + DEVICE_KEY + "&machine=" + MACHINE_ID + "&ack=" + lastAck + "&stage=" + String(stage));
    String id = field(b, "id"), cmd = field(b, "cmd");
    if (id != "" && id != lastAck) {
      lastAck = id;   // acknowledged in the next heartbeat
      pending = cmd == "START_AB" ? 1 : cmd == "START_BA" ? -1 : cmd == "STOP" ? 2 : 0;
    }
    delay(HEARTBEAT_MS);
  }
}

float readCm() {   // median of 5 echoes; -1 if the sensor sees nothing
  float v[5]; int n = 0;
  for (int i = 0; i < 5; i++) {
    digitalWrite(TRIG_PIN, LOW); delayMicroseconds(3);
    digitalWrite(TRIG_PIN, HIGH); delayMicroseconds(10); digitalWrite(TRIG_PIN, LOW);
    unsigned long us = pulseIn(ECHO_PIN, HIGH, 30000);
    if (us > 0) v[n++] = us * 0.0343 / 2;
    delay(30);
  }
  if (n < 3) return -1;
  for (int i = 0; i < n; i++) for (int j = i + 1; j < n; j++) if (v[j] < v[i]) { float t = v[i]; v[i] = v[j]; v[j] = t; }
  return v[n / 2];
}
void sensorTask(void*) {   // separate task, so measuring never delays the motor or the emergency button
  for (;;) {
    float d = readCm();
    Serial.println("Distance cm: " + String(d));
    if (d < 0) stage = -1;
    else {
      float f = lastDir == 1 ? (d - DIST_A_CM) / (DIST_B_CM - DIST_A_CM) : (DIST_B_CM - d) / (DIST_B_CM - DIST_A_CM);
      stage = f < 0.25 ? 0 : f < 0.70 ? 1 : f < 0.95 ? 2 : 3;
    }
    delay(400);
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT); motor(0);
  pinMode(ESTOP_PIN, INPUT_PULLUP);
  pinMode(TRIG_PIN, OUTPUT); pinMode(ECHO_PIN, INPUT);
  xTaskCreatePinnedToCore(sensorTask, "sensor", 4096, NULL, 1, NULL, 0);
  xTaskCreatePinnedToCore(netTask, "net", 10000, NULL, 1, NULL, 0);
}

void loop() {
  if (digitalRead(ESTOP_PIN) == LOW) { motor(0); running = 0; pending = 0; delay(20); return; }   // the red button always wins
  int p = pending; pending = 0;
  if (p == 2) { motor(0); running = 0; }
  else if ((p == 1 || p == -1) && running == 0) { running = p; lastDir = p; runEnd = millis() + TRIP_MS; motor(p); }
  if (running != 0 && (long)(millis() - runEnd) >= 0) { motor(0); running = 0; }   // trip finished. No automatic return.
  delay(10);
}
