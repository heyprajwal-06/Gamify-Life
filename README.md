# Life Audit — run it locally

## 1. Install Node.js
You need Node.js 18+ installed. Check with:
    node -v
If you don't have it, grab it from https://nodejs.org (LTS version).

## 2. Install dependencies
Open a terminal in this folder and run:
    npm install

## 3. Run it
    npm run dev
Then open the URL it prints (usually http://localhost:5173) in your browser.

## 4. Build for production (optional)
    npm run build
This spits out a static site in /dist you can host anywhere (Netlify, Vercel,
GitHub Pages, or just double-click index.html after a local build preview).

## How data storage works here
The original version (from Claude) used Claude's own `window.storage` API.
That doesn't exist outside Claude, so this local copy swaps it for a small
shim (`src/lib/localStorageShim.js`) that saves everything to your browser's
localStorage instead — same shape, zero behavior change on your end.

Heads up: that means your data lives in *that specific browser, on that
specific machine*. Clearing browser data / site data for localhost will wipe
it. If you want it synced across devices later, that'd mean adding a real
backend — ask me if you want that built out.

## Files that matter
- `src/LifeAuditApp.jsx` — the whole app (this is the file Claude generated)
- `src/lib/localStorageShim.js` — the storage shim described above
- `src/main.jsx` — entry point, wires the shim + app together
