# DrainGuard360 setup
1. Apps Script: replace Code.gs with apps-script/Code.gs. In setupAdmin type your password, run it once, then remove the password. Copy the DEVICE KEY from the log.
2. Deploy > Manage deployments > pencil > New version. Execute as Me, access Anyone.
3. Put the /exec link in config.js.
4. GitHub: upload index.html, style.css, app.js, config.js, manifest.json, sw.js, icon-192.png, icon-512.png. Turn on Pages.
5. APK: paste the site link in pwabuilder.com > Package for Android.
6. ESP32: set Wi-Fi, link, DEVICE KEY, MACHINE_ID and TRIP_MS in the .ino.

Safety: the motor stops by TIMER only (the ultrasonic sensor just shows progress). Fit mechanical end stops and the red button (GPIO 14). Test with the rope disconnected.
Notifications work only while the app is open.
