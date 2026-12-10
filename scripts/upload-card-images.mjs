import fs from 'node:fs';
import path from 'node:path';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
const ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID;
const SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY;
const BUCKET = process.env.R2_BUCKET || 'tlt-media-public';
const SOURCE_DIR = process.env.CARD_IMAGES_DIR || 'D:/card-images';

if (!ACCOUNT_ID || !ACCESS_KEY_ID || !SECRET_ACCESS_KEY) {
  console.error('Missing R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, or R2_SECRET_ACCESS_KEY');
  process.exit(1);
}

if (!fs.existsSync(SOURCE_DIR)) {
  console.error(`Source folder not found: ${SOURCE_DIR}`);
  process.exit(1);
}

const s3 = new S3Client({
  region: 'auto',
  endpoint: `https://${ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: ACCESS_KEY_ID,
    secretAccessKey: SECRET_ACCESS_KEY,
  },
});

const mimeByExt = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.avif': 'image/avif',
};

const files = fs.readdirSync(SOURCE_DIR);
let uploadedCount = 0;

for (const file of files) {
  const fullPath = path.join(SOURCE_DIR, file);
  if (!fs.statSync(fullPath).isFile()) continue;

  const ext = path.extname(file).toLowerCase();
  const contentType = mimeByExt[ext];
  if (!contentType) continue;

  const slug = path
    .basename(file, ext)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const key = `cards/${slug}${ext}`;
  const body = fs.readFileSync(fullPath);

  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: 'public, max-age=31536000, immutable',
    })
  );
  console.log(`Uploaded: ${key}`);
  uploadedCount += 1;
}

console.log(`Done. Uploaded ${uploadedCount} image(s) to bucket "${BUCKET}".`);