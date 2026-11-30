import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..');
const dir = path.join(root, 'public', 'wp-content', 'uploads');
const exts = new Set(['.jpg', '.jpeg', '.png', '.webp']);

function walk(d) {
  const out = [];
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

async function main() {
  if (!fs.existsSync(dir)) { console.log('no uploads dir'); return; }
  const files = walk(dir).filter(f => exts.has(path.extname(f).toLowerCase()));
  console.log(`compressing ${files.length} images`);
  let saved = 0, before = 0, after = 0;
  for (const f of files) {
    const ext = path.extname(f).toLowerCase();
    const buf = fs.readFileSync(f);
    before += buf.length;
    try {
      let out;
      const img = sharp(buf, { failOn: 'none' }).rotate();
      const meta = await img.metadata();
      const width = meta.width || 0;
      const pipeline = width > 1600 ? img.resize({ width: 1600, withoutEnlargement: true }) : img;
      if (ext === '.png') out = await pipeline.png({ quality: 82, compressionLevel: 9, palette: true }).toBuffer();
      else if (ext === '.webp') out = await pipeline.webp({ quality: 78 }).toBuffer();
      else out = await pipeline.jpeg({ quality: 78, mozjpeg: true }).toBuffer();
      if (out.length < buf.length) {
        fs.writeFileSync(f, out);
        saved++;
        after += out.length;
      } else {
        after += buf.length;
      }
    } catch (e) {
      after += buf.length;
      console.error('ERR', f, e.message);
    }
  }
  console.log(`done. optimized=${saved}/${files.length} before=${(before/1024/1024).toFixed(1)}MB after=${(after/1024/1024).toFixed(1)}MB saved=${((before-after)/1024/1024).toFixed(1)}MB`);
}

main().catch(e => { console.error(e); process.exit(1); });
