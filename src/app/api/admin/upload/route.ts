import { NextResponse } from 'next/server';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { hasAdminSessionOrCron } from '@/lib/security';

const MAX_BYTES = 8 * 1024 * 1024;

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

function sanitizeFolder(raw: unknown): string {
  const clean = String(raw || 'articles')
    .toLowerCase()
    .replace(/\.\./g, '')
    .replace(/[^a-z0-9/_-]/g, '')
    .replace(/^\/+|\/+$/g, '');
  return clean || 'articles';
}

function sanitizeBaseName(raw: string): string {
  const base = raw.replace(/\.[^.]+$/, '');
  const slug = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60);
  return slug || 'image';
}

export async function POST(req: Request) {
  if (!(await hasAdminSessionOrCron(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const fileEntry = formData.get('file');
    if (
      !fileEntry ||
      typeof fileEntry === 'string' ||
      typeof (fileEntry as File).arrayBuffer !== 'function'
    ) {
      return NextResponse.json({ error: 'Missing image file' }, { status: 400 });
    }

    const file = fileEntry as File;
    const ext = MIME_TO_EXT[file.type.toLowerCase()];
    if (!ext) {
      return NextResponse.json(
        { error: 'Unsupported image type. Use JPEG, PNG, WebP, GIF, or AVIF.' },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: 'Image must be between 1 byte and 8 MB.' },
        { status: 400 }
      );
    }

    const folder = sanitizeFolder(formData.get('folder'));
    const safeName = sanitizeBaseName(file.name || 'article');
    const objectKey = `${folder}/${Date.now()}-${safeName}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const accountId = process.env.R2_ACCOUNT_ID?.trim();
    const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
    const bucket = process.env.R2_BUCKET?.trim();
    const publicBase = (
      process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
      'https://pub-2cc7e62dac4e483f99ea3ee1009b49a7.r2.dev'
    )
      .trim()
      .replace(/\/+$/g, '');

    if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
      return NextResponse.json(
        { error: 'R2 storage credentials are not configured.' },
        { status: 500 }
      );
    }

    const s3 = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });

    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: objectKey,
        Body: buffer,
        ContentType: file.type,
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );

    const url = `${publicBase}/${objectKey}`;
    return NextResponse.json({ ok: true, provider: 'r2', key: objectKey, url });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Upload failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}