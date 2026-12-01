import { execSync } from 'node:child_process';
const out = execSync('npx wrangler d1 execute deeper-mail-inbox --remote --json --command "SELECT id, site_name, kind, name, telegram_sent, telegram_error, created_at FROM messages ORDER BY id DESC LIMIT 5;"', { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
const i = out.indexOf('[');
const j = out.lastIndexOf(']');
const arr = JSON.parse(out.slice(i, j + 1));
const results = arr[0]?.results || [];
console.log('rows:', results.length, 'error:', arr[0]?.error || '');
for (const r of results) console.log(JSON.stringify(r));
