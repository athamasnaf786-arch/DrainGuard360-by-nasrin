# Rin's DrainGuard360

1. Apps Script: paste apps-script/Code.gs. In `setupAdmin` type your admin password, choose setupAdmin in the function list, press Run, copy the DEVICE KEY from the log, then delete your password from the code. Deploy > Manage deployments > pencil > New version (Who has access: Anyone).
2. GitHub: upload index.html, style.css, app.js, config.js. Put the Web app link in config.js (API_URL).
3. Log in with the admin email and the password you typed in setupAdmin. Add a machine (e.g. DG-001), then workers (password at least 8 characters).
4. ESP32: fill in Wi-Fi, link, DEVICE_KEY and MACHINE_ID in the .ino file. IN1=GPIO26, IN2=GPIO27 (L298N), emergency button GPIO14 to GND. Set TRIP_MS by testing with the rope disconnected. There are no sensors, so fit mechanical stops.
