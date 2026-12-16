#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <Preferences.h>

// ---------- EDIT THESE ----------
const char* WIFI_SSID = "YOUR_WIFI_NAME";
const char* WIFI_PASS = "YOUR_WIFI_PASSWORD";
const String SCRIPT_URL = "PASTE_APPS_SCRIPT_URL_HERE";   // ends with /exec
const String DEVICE_KEY = "PASTE_DEVICE_KEY_HERE";
const String MACHINE_ID = "DG-001";                        // same as in the dashboard
const unsigned long TRIP_MS = 20000;   // time from one end to the other. 20000 = 20 seconds

// ---------- PINS ----------
const int IN1 = 26, IN2 = 27;   // L298N IN1, IN2
const int ESTOP_PIN = 14;       // red button between the pin and GND

enum { IDLE, RUNNING, STOPPED, DONE, LOST };
volatile int state = IDLE;
char trip[40] = "";             // ID of the current trip
int dir = 1;                    // 1 = A to B, -1 = B to A
unsigned long left = 0, startedAt = 0;
volatile bool hasCmd = false;
String newCmd, newId, lastAck = "";
Preferences mem;                // remembers the trip if power is switched off

void motor(int d) { digitalWrite(IN1, d == 1 ? HIGH : LOW); digitalWrite(IN2, d == -1 ? HIGH : LOW); }
void save() { mem.putInt("state", state); mem.putInt("dir", dir); mem.putULong("left", left); mem.putString("trip", trip); }
void run() { state = RUNNING; startedAt = millis(); save(); motor(dir); }
void stopNow() {
  motor(0);
  if (state != RUNNING) return;
  unsigned long used = millis() - startedAt;
  left = used < left ? left - used : 0;
  state = STOPPED; save();
}
void begin(const String& id, int d) { id.toCharArray(trip, sizeof(trip)); dir = d; left = TRIP_MS; run(); }

void netTask(void*) {   // separate task, so slow internet never delays the motor
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  for (;;) {
    if (WiFi.status() != WL_CONNECTED) { delay(2000); continue; }
    const char* names[] = { "idle", "run", "stopped", "done", "lost" };
    WiFiClientSecure client; client.setInsecure();
    HTTPClient http;
    http.begin(client, SCRIPT_URL + "?action=heartbeat&key=" + DEVICE_KEY + "&machine=" + MACHINE_ID + "&ack=" + lastAck + "&state=" + names[state] + "&trip=" + trip);
    http.setFollowRedirects(HTTPC_STRICT_FOLLOW_REDIRECTS);
    String b = (http.GET() == 200) ? http.getString() : "";
    http.end();
    auto field = [&](const String& k) {
      int i = b.indexOf("\"" + k + "\":\""); if (i < 0) return String("");
      i += k.length() + 4;
      return b.substring(i, b.indexOf('"', i));
    };
    String id = field("id");
    if (id != "" && id != lastAck && !hasCmd) { newId = id; newCmd = field("cmd"); hasCmd = true; lastAck = id; }
    delay(2000);
  }
}

void setup() {
  pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT); motor(0);
  pinMode(ESTOP_PIN, INPUT_PULLUP);
  mem.begin("drain");
  state = mem.getInt("state", IDLE); dir = mem.getInt("dir", 1); left = mem.getULong("left", 0);
  mem.getString("trip", trip, sizeof(trip));
  if (state == RUNNING) state = LOST;   // power was cut while moving
  xTaskCreatePinnedToCore(netTask, "net", 10000, NULL, 1, NULL, 0);
}

void loop() {
  bool red = digitalRead(ESTOP_PIN) == LOW;
  if (red) stopNow();                    // the red button always wins
  if (hasCmd) {
    if (newCmd == "STOP") stopNow();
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
  if (state == RUNNING && millis() - startedAt >= left) { motor(0); left = 0; state = DONE; save(); }
  delay(10);
}
