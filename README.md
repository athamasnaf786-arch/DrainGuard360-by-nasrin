# DrainGuard360 Dashboard

Mobile dashboard (Admin + Worker) and machine control for the DrainGuard360 drain-cleaning rake.

## 1. Publish
Unzip. Upload index.html, style.css, app.js, config.js to your GitHub repo (the apps-script and esp32 folders are optional). Settings > Pages > main > / (root).
Already uploaded and edited config.js? Keep yours and just add the `CMD_TOKEN` line.

## 2. Passwords and tokens
In `config.js` set `ADMIN_PASS` and `CMD_TOKEN`. In `apps-script/Code.gs` set `TOKEN` and `CMD_TOKEN` (CMD_TOKEN must match config.js).

## 3. Google Sheet
Extensions > Apps Script > paste `apps-script/Code.gs`. Set `REPORT_SHEET` to your Form responses tab name.
Deploy > New deployment > Web app > Execute as: Me, Access: Anyone (or Manage deployments > New version if you already deployed). Paste the URL into `API_URL` in config.js.

## 4. ESP32 wiring
| Part | Connect to |
|---|---|
| L298N +12V and GND | 12V DC supply. Join the L298N GND with ESP32 GND |
| L298N OUT1, OUT2 | DC gear motor (swap the wires if it turns the wrong way) |
| L298N IN1, IN2 | ESP32 GPIO 26, GPIO 27 (leave the ENA jumper on) |
| Limit switch A | GPIO 32 and GND (pressed when the rake is at side A) |
| Limit switch B | GPIO 33 and GND (pressed when the rake is at side B) |
| Emergency button | GPIO 14 and GND |

Open `esp32/DrainGuard360_ESP32.ino` in Arduino IDE. Enter Wi-Fi, the Apps Script URL and TOKEN, then upload.

## 5. Safe first test
1. Rope disconnected and rake lifted out. Press each limit switch by hand and watch the dashboard and Serial Monitor.
2. Press Start Cleaning. Check the motor direction, then press the switches by hand to see it stop and reverse.
3. Only then connect the rope. Keep your hand near the emergency button.

## How a run works
Start Cleaning: the rake goes A to B and pushes waste into the basket, then returns to A and shows Done. Stop or Emergency Stop halts the motor. Then press Return to A.
The dashboard Stop takes a few seconds to arrive. The red button and the limit switches act instantly. Keep the ESP32 and L298N in a closed box away from the drain mouth.

Prototype only: config.js is public, so CMD_TOKEN is only a basic barrier, not real security.

## Machines and workers
Admin > Machines: add machine IDs (e.g. DG360-01, DG360-02). Admin > Workers: each worker gets an ID, name, password and one machine. Many workers can share one machine. A worker sees and controls only that machine.
Each ESP32 needs `MACHINE_ID` in its sketch to be exactly the ID added on the Machines page. Passwords are stored as plain text in the sheet, so use project passwords only.

## Machines and workers
Admin: Machines tab > Add machine (ID + name). Workers tab > Add worker: name, ID, password, then choose the machine. Many workers can use one machine. A worker sees and controls only the machine chosen for them.
Each ESP32 needs its own `MACHINE_ID` in the .ino file, the same as the machine ID in the dashboard.
Passwords are stored as plain text in your Google Sheet and anyone with the /exec link can read them, so never reuse a personal password.
