import fs from 'node:fs';
import path from 'node:path';

function loadEnvLocal(workspaceDir) {
  const envPath = path.join(workspaceDir, '.env.local');
  const map = {};
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith('#')) continue;
      const eq = t.indexOf('=');
      if (eq > 0) {
        map[t.slice(0, eq).trim()] = t.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
      }
    }
  }
  return map;
}

const WORKSPACE = process.cwd();
const env = loadEnvLocal(WORKSPACE);
const FIREBASE_API_KEY =
  env.VITE_FIREBASE_API_KEY || 'AIzaSyAYCkJJxvHBZ8A4DEvMGQW24bekPXwyyz8';
const actorsFile = path.join(WORKSPACE, '.egygram-studio', 'qa-results', 'actors.json');

if (!fs.existsSync(actorsFile)) {
  console.log('No actors.json to clean up');
  process.exit(0);
}

const { actors } = JSON.parse(fs.readFileSync(actorsFile, 'utf8'));
for (const [key, actor] of Object.entries(actors)) {
  if (!actor.firebaseIdToken) continue;
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${encodeURIComponent(FIREBASE_API_KEY)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: actor.firebaseIdToken }),
    }
  );
  console.log(`FIREBASE_ACTOR_DELETED ${key} status=${res.status}`);
}

fs.unlinkSync(actorsFile);
console.log('ACTORS_TOKENS_WIPED=true');
