# Setup and testing

## Website demonstration
1. Extract this ZIP.
2. Upload the contents of `DrainGuard360-Final` to the root of your existing GitHub repository.
3. Enable GitHub Pages from the repository's Settings → Pages.
4. Open the published page.

## Demo accounts
- Admin: `admin@drainguard360.demo` / `DemoAdmin!360`
- Worker: `DG-W001` / `WorkerDemo!360`
- Second worker: `DG-W002` / `WorkerDemo!360`

These demo credentials are visible in the public front-end source and are NOT secure accounts. The app stores demo data in the current browser's localStorage only. It does not sync users or machine assignments between phones.

## Demo features
- Admin can add, edit and remove worker records.
- Admin can add, rename and remove machine records.
- Admin can assign a machine to a worker.
- Admin has monitoring and management pages, with no machine operation buttons.
- Worker sees only their assigned machine and its simulated controls.
- Start alternates the displayed direction A→B, then B→A, one press per movement.
- No scheduling feature exists.
- New machines begin as NOT CONNECTED. The UI must not assume they are Online.

## Google Apps Script telemetry starter
1. Open your existing spreadsheet → Extensions → Apps Script.
2. Add the supplied `apps-script/Code.gs` as a separate project version after backing up existing code.
3. In Project Settings → Script Properties, create `DG_DEVICE_TOKEN` with a long random value. Do not share it or place it in GitHub.
4. Deploy as Web App (Execute as you; access setting appropriate to your organisation), then test `?action=health`.
5. This starter accepts device telemetry and reports status. It does not provide admin/worker authentication, cross-device dashboard sync, command delivery, command acknowledgement, or physical machine control. Those are not implemented in this demonstration.

## Honest limitations
- GitHub Pages upload alone does not deploy Apps Script.
- Demo accounts and data are local to one browser and are not suitable for real users.
- Apps Script telemetry starter is separate from the local demo dashboard; they are not yet connected.
- The ESP32 source supplied here is intentionally not motor-actuating. Physical operation requires qualified review and supervised testing of independent safety hardware.
- Online is only meaningful after a real, authenticated heartbeat reaches the backend. A website opening successfully is not a machine heartbeat.
