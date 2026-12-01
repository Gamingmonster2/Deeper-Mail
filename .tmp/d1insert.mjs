import { execSync } from 'node:child_process';
const sql = "INSERT INTO messages (site_id, site_name, kind, name, email, message, page, ip) VALUES ('deeper-mail','Deeper Mail','feedback','QA','qa@x.com','direct insert test','/test/','127.0.0.1');";
const out = execSync(`npx wrangler d1 execute deeper-mail-inbox --remote --json --command "${sql}"`, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
console.log(out.slice(0, 2000));
