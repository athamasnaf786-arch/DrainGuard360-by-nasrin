
# DrainGuard360

A colourful, responsive web dashboard prototype for a smart drainage cleaning machine project.

## Files

- `index.html` — Dashboard structure and login screen
- `style.css` — Responsive visual design
- `config.js` — Admin login configuration
- `app.js` — Login, dashboard, and worker management logic

## Setup

1. Open `config.js`.
2. Enter a demo admin password.
3. Save all four files.
4. Upload all four files to the root of the GitHub repository.
5. Open GitHub Pages to view the website.

## Demo worker login

Worker ID: `worker01`

Password: `worker123`

You can add and remove workers after logging in as administrator.

## Important prototype limitations

- Admin credentials in `config.js` are visible in a public repository.
- Worker accounts are stored in the browser's local storage.
- Worker accounts do not automatically sync between devices.
- Machine status and cleaning progress are demonstration values.
- Live ESP32 communication has not yet been connected.
- This prototype is not a secure production authentication system.

## Main repository

https://github.com/athamasnaf786-arch/DrainGuard360-by-nasrin
