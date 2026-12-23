#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <Preferences.h>

// ---------- EDIT THESE ----------
const char* WIFI_SSID = "YOUR_WIFI_NAME";
const char* WIFI_PASS = "YOUR_WIFI_PASSWORD";
const String API_KEY = "AIzaSyDRghI2XMyID_xlwRnU1jAGpvIG6Bjhe5c";
const String DB_URL = "https://drainguard360-2f720-default-rtdb.asia-southeast1.firebasedatabase.app";
const String DEVICE_EMAIL = "esp32@drainguard360.com";
const String DEVICE_PASS = "passwored";
const String MACHINE_ID = "DG360-01";                      // must be exactly the same as in the dashboard
const unsigned long TRIP_MS = 20000;   // SAFETY ONLY: stop if the rake has not arrived in this time

// ---------- ULTRASONIC SENSOR (fixed at side A, facing the rake) ----------
const float A_CM = 3;     // MEASURE: sensor reading when the rake is at side A (more than 2 cm)
const float B_CM = 13;    // MEASURE: sensor reading when the rake is at side B
const int END_AT = 90;    // percent travelled = arrived (on 10 cm, that is 1 cm before the end)
const int TRIG = 5, ECHO = 18;   // ECHO needs a voltage divider (1k + 2k)

// ---------- PINS ----------
const int IN1 = 26, IN2 = 27;   // L298N IN1, IN2
const int ESTOP_PIN = 14;       // red button between the pin and GND

enum { IDLE, RUNNING, STOPPED, DONE, LOST };
volatile int state = IDLE;
char trip[40] = "";             // ID of the current trip
int dir = 1;                    // 1 = A to B, -1 = B to A
unsigned long left = 0, startedAt = 0;
volatile bool hasCmd = false;
volatile int progress = -1;      // 0-100 along the current trip, -1 = no sensor reading
unsigned long readAt = 0, lastGood = 0;
int hits = 0;                    // arrived readings in a row
String newCmd, newId, lastAck = "";
Preferences mem;                // remembers the trip if power is switched off

void motor(int d) { digitalWrite(IN1, d == 1 ? HIGH : LOW); digitalWrite(IN2, d == -1 ? HIGH : LOW); }
void save() { mem.putInt("state", state); mem.putInt("dir", dir); mem.putULong("left", left); mem.putString("trip", trip); }
void run() { state = RUNNING; startedAt = lastGood = millis(); progress = -1; hits = 0; save(); motor(dir); }
void stopNow() {
  motor(0);
  if (state != RUNNING) return;
  unsigned long used = millis() - startedAt;
  left = used < left ? left - used : 0;
  state = STOPPED; save();
}
void begin(const String& id, int d) { id.toCharArray(trip, sizeof(trip)); dir = d; left = TRIP_MS; run(); }

void readSensor() {
  digitalWrite(TRIG, LOW); delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10); digitalWrite(TRIG, LOW);
  unsigned long us = pulseIn(ECHO, HIGH, 25000);   // wait max 25 ms (about 4 m)
  if (us == 0) { progress = -1; return; }
  float cm = us * 0.0343 / 2;
  int p = constrain((int)((cm - A_CM) * 100 / (B_CM - A_CM)), 0, 100);
  progress = dir == 1 ? p : 100 - p;
  Serial.println(cm);            // open Serial Monitor (115200) to measure A_CM and B_CM
}

// value of "key" in a small JSON text (string or number)
String field(const String& b, const String& k) {
  int i = b.indexOf("\"" + k + "\""); if (i < 0) return "";
  i = b.indexOf(':', i) + 1;
  while (b[i] == ' ' || b[i] == '"') i++;
  int j = i; while (j < (int)b.length() && b[j] != '"' && b[j] != ',' && b[j] != '}' && b[j] != '\n') j++;
  return b.substring(i, j);
}
String request(const char* method, const String& url, const String& body) {
  WiFiClientSecure client; client.setInsecure();
  HTTPClient http;
  http.begin(client, url);
  http.addHeader("Content-Type", "application/json");
  String r = (http.sendRequest(method, body) == 200) ? http.getString() : "";
  http.end();
  return r;
}
void netTask(void*) {   // separate task, so slow internet never delays the motor
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  String token; unsigned long tokenAt = 0;
  for (;;) {
    delay(1000);
    if (WiFi.status() != WL_CONNECTED) continue;
    if (token == "" || millis() - tokenAt > 3000000UL) {   // log in again every 50 minutes
      token = field(request("POST", "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + API_KEY,
        "{\"email\":\"" + DEVICE_EMAIL + "\",\"password\":\"" + DEVICE_PASS + "\",\"returnSecureToken\":true}"), "idToken");
      tokenAt = millis();
      if (token == "") { delay(5000); continue; }
    }
    const char* names[] = { "idle", "run", "stopped", "done", "lost" };
    String r = request("PATCH", DB_URL + "/device/" + MACHINE_ID + ".json?auth=" + token,
      String("{\"state\":\"") + names[state] + "\",\"trip\":\"" + trip + "\",\"ack\":\"" + lastAck + "\",\"progress\":" + String(progress) + ",\"at\":{\".sv\":\"timestamp\"}}");
    if (r == "") { token = ""; continue; }
    double serverNow = field(r, "at").toDouble();
    String c = request("GET", DB_URL + "/commands/" + MACHINE_ID + ".json?auth=" + token, "");
    String id = field(c, "id");
    if (id != "" && id != lastAck && !hasCmd && serverNow - field(c, "at").toDouble() < 60000) {
      newCmd = field(c, "cmd");
      newId = field(c, "trip");
      hasCmd = true; lastAck = id; mem.putString("ack", id);
    }
  }
}

void setup() {
  pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT); motor(0);
  pinMode(ESTOP_PIN, INPUT_PULLUP);
  pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT);
  Serial.begin(115200);
  mem.begin("drain");
  state = mem.getInt("state", IDLE); dir = mem.getInt("dir", 1); left = mem.getULong("left", 0);
  mem.getString("trip", trip, sizeof(trip));
  lastAck = mem.getString("ack", "");
  if (state == RUNNING) state = LOST;   // power was cut while moving
  xTaskCreatePinnedToCore(netTask, "net", 10000, NULL, 1, NULL, 0);
}

void loop() {
  bool red = digitalRead(ESTOP_PIN) == LOW;
  if (red) stopNow();                    // the red button always wins
  if (hasCmd) {
    if (newCmd == "STOP") stopNow();
    else if (red && state != RUNNING && newCmd.startsWith("START_")) {   // Start tapped while the red button is held: do not run, show Emergency Stopped
      newId.toCharArray(trip, sizeof(trip));
      dir = newCmd.endsWith("AB") ? 1 : -1;
      left = TRIP_MS; state = STOPPED; save();
    }
    else if (!red && state != RUNNING) {
      if (newCmd.startsWith("START_")) begin(newId, newCmd.endsWith("AB") ? 1 : -1);
      else if (newCmd.startsWith("RESUME_")) {       // RESUME_AB_tripid
        String id = newCmd.substring(10);
        if (id != trip) begin(id, newCmd.substring(7, 9) == "AB" ? 1 : -1);   // stopped before it began
        else if (state == STOPPED) run();            // continue from where it stopped
      }
    }
    hasCmd = false;
  }
  if (millis() - readAt >= 100) {
    readAt = millis(); readSensor();
    if (progress >= 0) lastGood = millis();
    hits = progress >= END_AT ? hits + 1 : 0;
    if (state == RUNNING && hits >= 3) { motor(0); left = 0; state = DONE; save(); }   // arrived
  }
  if (state == RUNNING && millis() - lastGood > 1000) stopNow();   // sensor not reading: stop
  if (state == RUNNING && millis() - startedAt >= left) { stopNow(); left = TRIP_MS; save(); }   // took too long: stop
  delay(10);
}
