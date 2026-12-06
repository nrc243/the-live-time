import { NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { and, eq } from 'drizzle-orm';
import { db, withDbScope } from '@/db';
import { allowedDomains, brands, categories, offers } from '@/db/schema';
import { isValidCronSecret } from '@/lib/security';

interface IncomingDealPayload {
  externalOfferId?: string;
  external_offer_id?: string;
  sourceNetwork?: string;
  source_network?: string;
  title?: string;
  slug?: string;
  description?: string | null;
  offerType?: string;
  offer_type?: string;
  couponCode?: string | null;
  coupon_code?: string | null;
  highlightBadge?: string | null;
  highlight_badge?: string | null;
  destinationUrl?: string;
  destination_url?: string;
  brandName?: string;
  brand_name?: string;
  brandSlug?: string;
  brand_slug?: string;
  brandDomain?: string;
  brand_domain?: string;
  brandLogoUrl?: string | null;
  categorySlug?: string;
  category_slug?: string;
  expiresAt?: string | null;
  expires_at?: string | null;
  isVerified?: boolean;
  isFeatured?: boolean;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

function extractHostname(rawUrl: string): string | null {
  try {
    return new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return null;
  }
}

function isDomainAllowed(hostname: string, activeDomains: Set<string>): boolean {
  if (activeDomains.has(hostname)) return true;
  for (const allowed of activeDomains) {
    if (hostname.endsWith(`.${allowed}`)) return true;
  }
  return false;
}

function formatError(err: unknown): string {
  if (!(err instanceof Error)) return String(err);
  const pgErr = err as Error & {
    code?: string;
    cause?: { code?: string; message?: string };
  };
  const parts = [err.message];
  if (pgErr.code) parts.push(`code=${pgErr.code}`);
  if (pgErr.cause?.code) parts.push(`causeCode=${pgErr.cause.code}`);
  if (pgErr.cause?.message) parts.push(`cause=${pgErr.cause.message}`);
  return parts.filter(Boolean).join(' | ');
}

export async function GET(request: Request) {
  if (!isValidCronSecret(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.json({
    ok: true,
    endpoint: '/api/sync-deals',
    method: 'POST',
  });
}

export async function POST(request: Request) {
  if (!isValidCronSecret(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return withDbScope(async () => {
    try {
      const body = (await request.json()) as
        | IncomingDealPayload[]
        | { deals?: IncomingDealPayload[]; offers?: IncomingDealPayload[] };

      const items = Array.isArray(body)
        ? body
        : Array.isArray(body?.offers)
          ? body.offers
          : Array.isArray(body?.deals)
            ? body.deals
            : null;

      if (!items) {
        return NextResponse.json(
          { ok: false, error: 'Expected JSON array or { offers: [...] } / { deals: [...] }' },
          { status: 400 }
        );
      }

      const domainRows = await db
        .select({ domain: allowedDomains.domain })
        .from(allowedDomains)
        .where(eq(allowedDomains.isActive, true));

      const activeDomains = new Set(
        domainRows.map((row) => row.domain.toLowerCase().replace(/^www\./, ''))
      );

      let inserted = 0;
      let updated = 0;
      let skipped = 0;
      const errors: Array<{ index: number; title?: string; reason: string }> = [];

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const title = item.title?.trim();
        const destinationUrl = (item.destinationUrl ?? item.destination_url)?.trim();

        if (!title || !destinationUrl) {
          skipped++;
          errors.push({ index: i, title, reason: 'Missing title or destinationUrl' });
          continue;
        }

        const hostname = extractHostname(destinationUrl);
        if (!hostname || !isDomainAllowed(hostname, activeDomains)) {
          skipped++;
          errors.push({
            index: i,
            title,
            reason: `Outbound domain not in allowed_domains: ${hostname ?? destinationUrl}`,
          });
          continue;
        }

        const rawBrandName = (item.brandName ?? item.brand_name)?.trim() || hostname;
        const brandSlug =
          slugify((item.brandSlug ?? item.brand_slug)?.trim() || rawBrandName) ||
          slugify(hostname);
        const brandDomain =
          (item.brandDomain ?? item.brand_domain)?.trim().toLowerCase() || hostname;

        let existingBrand = await db
          .select({ id: brands.id })
          .from(brands)
          .where(eq(brands.slug, brandSlug))
          .limit(1);

        if (!existingBrand[0]) {
          existingBrand = await db
            .insert(brands)
            .values({
              name: rawBrandName,
              slug: brandSlug,
              domain: brandDomain,
              logoUrl: item.brandLogoUrl ?? null,
              isActive: true,
            })
            .onConflictDoUpdate({
              target: brands.slug,
              set: { updatedAt: new Date() },
            })
            .returning({ id: brands.id });
        }

        const brandId = existingBrand[0].id;

        let categoryId: string | null = null;
        const categorySlug = (item.categorySlug ?? item.category_slug)?.trim();
        if (categorySlug) {
          const catRow = await db
            .select({ id: categories.id })
            .from(categories)
            .where(eq(categories.slug, slugify(categorySlug)))
            .limit(1);
          categoryId = catRow[0]?.id ?? null;
        }

        const sourceNetwork =
          (item.sourceNetwork ?? item.source_network)?.trim() || 'manual';
        const externalOfferId =
          (item.externalOfferId ?? item.external_offer_id)?.trim() || null;
        const offerType = (item.offerType ?? item.offer_type)?.trim() || 'deal';
        const couponCode = (item.couponCode ?? item.coupon_code)?.trim() || null;
        const highlightBadge =
          (item.highlightBadge ?? item.highlight_badge)?.trim() || null;
        const rawExpiry = item.expiresAt ?? item.expires_at;
        const parsedExpiry = rawExpiry ? new Date(rawExpiry) : null;
        const expiresAt =
          parsedExpiry && !Number.isNaN(parsedExpiry.getTime()) ? parsedExpiry : null;

        const now = new Date();
        const baseSlug = slugify(
          item.slug?.trim() ||
            `${brandSlug}-${title}${externalOfferId ? `-${externalOfferId}` : ''}`
        );

        if (externalOfferId) {
          const existingOffer = await db
            .select({ id: offers.id })
            .from(offers)
            .where(
              and(
                eq(offers.sourceNetwork, sourceNetwork),
                eq(offers.externalOfferId, externalOfferId)
              )
            )
            .limit(1);

          if (existingOffer[0]) {
            await db
              .update(offers)
              .set({
                title,
                description: item.description ?? null,
                offerType,
                couponCode,
                highlightBadge,
                destinationUrl,
                brandId,
                categoryId,
                expiresAt,
                isVerified: item.isVerified ?? false,
                isFeatured: item.isFeatured ?? false,
                isActive: true,
                lastVerifiedAt: now,
                updatedAt: now,
              })
              .where(eq(offers.id, existingOffer[0].id));
            updated++;
            continue;
          }
        }

        await db
          .insert(offers)
          .values({
            title,
            slug: baseSlug || `offer-${Date.now()}-${i}`,
            description: item.description ?? null,
            offerType,
            couponCode,
            highlightBadge,
            destinationUrl,
            brandId,
            categoryId,
            sourceNetwork,
            externalOfferId,
            expiresAt,
            isVerified: item.isVerified ?? false,
            isFeatured: item.isFeatured ?? false,
            isActive: true,
            firstSeenAt: now,
            lastVerifiedAt: now,
            createdAt: now,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: offers.slug,
            set: {
              title,
              description: item.description ?? null,
              offerType,
              couponCode,
              highlightBadge,
              destinationUrl,
              brandId,
              categoryId,
              sourceNetwork,
              externalOfferId,
              expiresAt,
              isActive: true,
              lastVerifiedAt: now,
              updatedAt: now,
            },
          });

        inserted++;
      }

      if (inserted + updated > 0) {
        try {
          revalidateTag('attractions-deals', { expire: 0 });
        } catch (cacheErr) {
          console.warn('revalidateTag skipped on Workers:', cacheErr);
        }
      }

      return NextResponse.json({
        ok: true,
        inserted,
        updated,
        skipped,
        errors,
      });
    } catch (err) {
      console.error('sync-deals POST error:', err);
      return NextResponse.json(
        { ok: false, error: formatError(err) },
        { status: 500 }
      );
    }
  });
}