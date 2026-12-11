#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>

// ---------- EDIT THESE ----------
const char* WIFI_SSID = "YOUR_WIFI_NAME";
const char* WIFI_PASS = "YOUR_WIFI_PASSWORD";
const String SCRIPT_URL = "PASTE_APPS_SCRIPT_URL_HERE";  // ends with /exec
const String TOKEN = "change-me";                        // same as TOKEN in Code.gs
const String MACHINE_ID = "DG360-01";
const unsigned long MAX_TRIP_MS = 60000;  // safety: motor stops if one trip takes longer than this
const unsigned long EST_TRIP_MS = 20000;  // normal one-way time, only used for the progress bar

// ---------- PINS ----------
const int IN1 = 26, IN2 = 27;            // L298N IN1, IN2 (leave the ENA jumper on)
const int LIMIT_A = 32, LIMIT_B = 33;    // limit switch between the pin and GND (pressed = LOW)
const int ESTOP_PIN = 14;                // emergency push button between the pin and GND

enum State { S_IDLE, S_FWD, S_BACK, S_DONE, S_STOP, S_ESTOP, S_ERR };
const char* NAMES[] = {"Idle", "Cleaning", "Returning", "Done", "Stopped", "Emergency stop", "Error"};
volatile State state = S_IDLE;
volatile int pendingCmd = 0;             // 1 start, 2 stop, 3 estop, 4 home
const char* volatile remark = "Ready";
volatile unsigned long phaseStart = 0;
bool homing = false;

bool atA() { return digitalRead(LIMIT_A) == LOW; }
bool atB() { return digitalRead(LIMIT_B) == LOW; }
void motor(int dir) {                    // 1 = A to B, -1 = B to A, 0 = stop (swap motor wires if reversed)
  digitalWrite(IN1, dir == 1 ? HIGH : LOW);
  digitalWrite(IN2, dir == -1 ? HIGH : LOW);
}
void setState(State s, const char* r) { state = s; remark = r; phaseStart = millis(); }
int progress() {
  unsigned long t = millis() - phaseStart, p = min(49UL, 50UL * t / EST_TRIP_MS);
  if (state == S_FWD) return p;
  if (state == S_BACK) return homing ? 0 : 50 + p;
  return state == S_DONE ? 100 : 0;
}

// ---------- Wi-Fi part: runs separately so slow internet never delays the motor safety checks ----------
String enc(String s) { s.replace(" ", "%20"); return s; }
String get(const String& q) {
  WiFiClientSecure client; client.setInsecure();
  HTTPClient http; http.begin(client, SCRIPT_URL + q);
  http.setFollowRedirects(HTTPC_STRICT_FOLLOW_REDIRECTS);
  String body = (http.GET() == 200) ? http.getString() : "";
  http.end(); return body;
}
String field(const String& b, const String& k) {   // reads "key":"text" or "key":123
  int i = b.indexOf("\"" + k + "\":"); if (i < 0) return "";
  i += k.length() + 3; if (b[i] == '"') i++;
  int j = i; while (j < (int)b.length() && b[j] != '"' && b[j] != ',' && b[j] != '}') j++;
  return b.substring(i, j);
}
void netTask(void*) {
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  String lastId = ""; bool first = true; int lastState = -1; unsigned long lastReport = 0;
  for (;;) {
    if (WiFi.status() != WL_CONNECTED) { delay(2000); continue; }
    String b = get("?action=poll&token=" + TOKEN + "&machine=" + MACHINE_ID);
    String id = field(b, "id");
    if (b.length() && id != "" && id != lastId) {
      lastId = id;
      String cmd = field(b, "cmd");
      // the first poll after power-on only remembers the old command; commands older than 30 s are ignored
      if (!first && field(b, "age").toInt() < 30000)
        pendingCmd = cmd == "start" ? 1 : cmd == "stop" ? 2 : cmd == "estop" ? 3 : cmd == "home" ? 4 : 0;
    }
    if (b.length()) first = false;
    State s = state;
    unsigned long every = (s == S_FWD || s == S_BACK) ? 4000 : 120000;
    if ((int)s != lastState || millis() - lastReport > every) {
      lastState = (int)s; lastReport = millis();
      get("?action=report&token=" + TOKEN + "&machineId=" + MACHINE_ID + "&status=" + enc(NAMES[s]) +
          "&progress=" + progress() + "&remarks=" + enc(remark));
    }
    delay(3000);
  }
}

// ---------- Motor control ----------
void setup() {
  Serial.begin(115200);
  pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT); motor(0);
  pinMode(LIMIT_A, INPUT_PULLUP); pinMode(LIMIT_B, INPUT_PULLUP); pinMode(ESTOP_PIN, INPUT_PULLUP);
  if (!atA()) setState(S_ERR, "Rake is not at side A. Press Return to A");
  xTaskCreatePinnedToCore(netTask, "net", 10000, NULL, 1, NULL, 0);
}

void loop() {
  if (digitalRead(ESTOP_PIN) == LOW) {   // the physical emergency button always wins
    motor(0); pendingCmd = 0;
    if (state != S_ESTOP) setState(S_ESTOP, "Emergency button pressed");
    delay(20); return;
  }
  int c = pendingCmd; pendingCmd = 0;
  if (c == 3) { motor(0); setState(S_ESTOP, "Emergency stop from dashboard. Press Return to A"); }
  else if (c == 2) { motor(0); setState(S_STOP, "Stopped. Press Return to A"); }
  else if (c == 1) {
    if ((state == S_IDLE || state == S_DONE) && atA()) { homing = false; setState(S_FWD, "Pushing waste to side B"); motor(1); }
    else if (state != S_FWD && state != S_BACK) remark = "Start refused: rake not at side A";
  } else if (c == 4 && state != S_FWD && state != S_BACK) {
    homing = true;
    if (atA()) setState(S_IDLE, "Ready");
    else { setState(S_BACK, "Returning to side A"); motor(-1); }
  }

  if (state == S_FWD) {
    if (atB()) { motor(0); delay(1000); setState(S_BACK, "Returning to side A"); motor(-1); }
    else if (millis() - phaseStart > MAX_TRIP_MS) { motor(0); setState(S_ERR, "Timeout going to side B. Check rope and switch B"); }
  } else if (state == S_BACK) {
    if (atA()) { motor(0); if (homing) setState(S_IDLE, "Ready"); else setState(S_DONE, "Cleaning finished"); }
    else if (millis() - phaseStart > MAX_TRIP_MS) { motor(0); setState(S_ERR, "Timeout returning to side A. Check rope and switch A"); }
  }
  delay(10);
}
