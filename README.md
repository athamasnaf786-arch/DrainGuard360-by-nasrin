# DrainGuard360 — software demonstration package

This package is a corrected **software demonstration**, not a production-ready connected machine system.

## Included
- Dark, mobile-friendly Admin and Worker dashboard.
- Admin worker and machine record management and worker-machine assignment.
- Admin monitoring/management only; no Admin machine-operation controls.
- Worker view limited to their assigned machine.
- Manual alternating direction demonstration: first Start displays A→B; next Start displays B→A.
- Stop and Emergency Stop demonstration states.
- No scheduling functionality.
- New machines begin as NOT CONNECTED; stale heartbeat status becomes OFFLINE after 10 seconds in the UI data model.
- Apps Script telemetry starter and hardware integration notes.

## Quick start
Extract the ZIP and upload the files and folders inside this directory to the root of the GitHub Pages repository. See `docs/setup-and-testing.md`.

## Demo login
Admin: `admin@drainguard360.demo` / `DemoAdmin!360`

Worker: `DG-W001` / `WorkerDemo!360`

## Important limitations
The website uses browser-local demo storage. It does not provide secure production authentication, multi-phone synchronisation, real ESP32 command delivery or motor actuation. The Admin/Worker demo passwords are deliberately for demonstration only. Do not use real credentials or publish sensitive information. The Apps Script file is a telemetry starter only and is not connected to the dashboard. The previous supplied motor sketch is not included because its automatic return behaviour conflicted with the approved operation and real actuator control requires supervised safety review.
