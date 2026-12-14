// Phố Huyện entry point for Solare (Pterodactyl Node.js egg).
// Startup runs: npm install --omit=dev (if package.json), then node index.js.
// SERVER_PORT is set by the panel to the main allocation port.
// No secret is baked into this file, so the bundle is safe to put on a
// public GitHub repo: on first boot the server generates its own JWT
// secret and persists it in .vh-jwt-secret next to this file (that file
// only exists on the game server, never in the repo/zip). Logins then
// survive restarts. VH_JWT_SECRET env var, if set, takes precedence.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
// Optional .env next to this file (created manually on the server via
// the panel file manager, never in the public repo): SUPABASE_URL,
// SUPABASE_SERVICE_KEY for the durable save mirror.
try {
  for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
} catch { /* no .env — file-only saves */ }
process.env.VH_CLIENT_DIST = process.env.VH_CLIENT_DIST || path.join(__dirname, 'client');
if (!process.env.VH_JWT_SECRET) {
  const secretFile = path.join(__dirname, '.vh-jwt-secret');
  try {
    process.env.VH_JWT_SECRET = fs.readFileSync(secretFile, 'utf8').trim();
  } catch {
    process.env.VH_JWT_SECRET = crypto.randomBytes(32).toString('hex');
    try { fs.writeFileSync(secretFile, process.env.VH_JWT_SECRET, { mode: 0o600 }); }
    catch (err) { console.warn('[index] could not persist JWT secret:', err.message); }
  }
}
// Binary client assets (mp3/png/wav/mid) ship in the repo as .b64 text
// files; decode them back to their real names on boot if missing.
(function decodeAssets(dir) {
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) decodeAssets(p);
    else if (e.name.endsWith('.b64')) {
      const target = p.slice(0, -4);
      if (!fs.existsSync(target)) {
        try { fs.writeFileSync(target, Buffer.from(fs.readFileSync(p, 'utf8'), 'base64')); }
        catch (err) { console.warn('[index] could not decode', e.name, err.message); }
      }
    }
  }
})(path.join(__dirname, 'client'));
require('./server/index.js');
