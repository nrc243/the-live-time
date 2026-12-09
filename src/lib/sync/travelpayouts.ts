import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { offers } from '@/db/schema';
import { validateOutboundUrl } from '@/lib/security';

export interface TravelpayoutsConvertItem {
  url: string;
  subId?: string;
}

export interface TravelpayoutsConvertedResult {
  sourceUrl: string;
  partnerUrl: string | null;
  ok: boolean;
  message?: string;
}

const TRAVELPAYOUTS_LINKS_ENDPOINT =
  'https://api.travelpayouts.com/links/v1/create';

export function isTravelpayoutsLinkApiConfigured(): boolean {
  return Boolean(
    process.env.TRAVELPAYOUTS_API_TOKEN?.trim() &&
      process.env.TRAVELPAYOUTS_MARKER?.trim() &&
      process.env.TRAVELPAYOUTS_TRS?.trim()
  );
}

export async function convertTravelpayoutsLinks(
  items: TravelpayoutsConvertItem[],
  options: { shorten?: boolean } = {}
): Promise<TravelpayoutsConvertedResult[]> {
  const token = process.env.TRAVELPAYOUTS_API_TOKEN?.trim();
  const markerRaw = process.env.TRAVELPAYOUTS_MARKER?.trim();
  const trsRaw = process.env.TRAVELPAYOUTS_TRS?.trim();

  if (!token || !markerRaw || !trsRaw || items.length === 0) {
    return items.map((i) => ({
      sourceUrl: i.url,
      partnerUrl: null,
      ok: false,
      message: 'Travelpayouts API credentials not configured',
    }));
  }

  const marker = /^\d+$/.test(markerRaw) ? Number(markerRaw) : markerRaw;
  const trs = /^\d+$/.test(trsRaw) ? Number(trsRaw) : trsRaw;
  const shorten = options.shorten ?? false;

  const outputs: TravelpayoutsConvertedResult[] = [];

  // Travelpayouts Partner Links API accepts up to 10 links per request
  for (let i = 0; i < items.length; i += 10) {
    const chunk = items.slice(i, i + 10);
    const validEntries: Array<{
      index: number;
      url: string;
      sub_id?: string;
    }> = [];

    for (let j = 0; j < chunk.length; j++) {
      const entry = chunk[j];
      const safe = await validateOutboundUrl(entry.url.trim());
      if (!safe) {
        outputs.push({
          sourceUrl: entry.url,
          partnerUrl: null,
          ok: false,
          message: 'Blocked or invalid outbound URL',
        });
        continue;
      }
      validEntries.push({
        index: outputs.length,
        url: safe.toString(),
        ...(entry.subId ? { sub_id: entry.subId.slice(0, 64) } : {}),
      });
      outputs.push({
        sourceUrl: entry.url,
        partnerUrl: null,
        ok: false,
        message: 'Pending API response',
      });
    }

    if (validEntries.length === 0) continue;

    try {
      const res = await fetch(TRAVELPAYOUTS_LINKS_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-Access-Token': token,
        },
        body: JSON.stringify({
          trs,
          marker,
          shorten,
          links: validEntries.map((v) => ({
            url: v.url,
            ...(v.sub_id ? { sub_id: v.sub_id } : {}),
          })),
        }),
        cache: 'no-store',
      });

      if (!res.ok) {
        const errText = await res.text();
        for (const v of validEntries) {
          outputs[v.index] = {
            sourceUrl: v.url,
            partnerUrl: null,
            ok: false,
            message: `HTTP ${res.status}: ${errText.slice(0, 120)}`,
          };
        }
        continue;
      }

      const payload = (await res.json()) as {
        code?: string;
        result?: {
          links?: Array<{
            url?: string;
            code?: string;
            message?: string;
            partner_url?: string;
          }>;
        };
      };

      const apiLinks = Array.isArray(payload?.result?.links)
        ? payload.result.links
        : [];

      for (let k = 0; k < validEntries.length; k++) {
        const target = validEntries[k];
        const apiItem = apiLinks[k];
        const partnerUrl = apiItem?.partner_url?.trim() || null;
        const safePartner = partnerUrl
          ? await validateOutboundUrl(partnerUrl)
          : null;

        if (apiItem?.code === 'success' && safePartner) {
          outputs[target.index] = {
            sourceUrl: target.url,
            partnerUrl: safePartner.toString(),
            ok: true,
          };
        } else {
          outputs[target.index] = {
            sourceUrl: target.url,
            partnerUrl: null,
            ok: false,
            message: apiItem?.message || apiItem?.code || 'Conversion failed',
          };
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      for (const v of validEntries) {
        outputs[v.index] = {
          sourceUrl: v.url,
          partnerUrl: null,
          ok: false,
          message: msg,
        };
      }
    }
  }

  return outputs;
}

export async function pullSyncTravelpayoutsLinks(options: {
  limit?: number;
} = {}): Promise<{ converted: number; skipped: number }> {
  if (!isTravelpayoutsLinkApiConfigured()) {
    return { converted: 0, skipped: 0 };
  }

  const maxRows = Math.min(Math.max(options.limit ?? 20, 1), 50);
  const candidateOffers = await db
    .select({
      id: offers.id,
      slug: offers.slug,
      destinationUrl: offers.destinationUrl,
    })
    .from(offers)
    .where(eq(offers.isActive, true))
    .limit(maxRows);

  const toConvert = candidateOffers.filter((row) => {
    const u = row.destinationUrl?.trim() || '';
    if (!u.startsWith('https://')) return false;
    try {
      const parsed = new URL(u);
      const host = parsed.hostname.toLowerCase();
      if (
        host.endsWith('tp.st') ||
        host.endsWith('travelpayouts.com') ||
        host.includes('linksredirect.com')
      ) {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  });

  if (toConvert.length === 0) {
    return { converted: 0, skipped: candidateOffers.length };
  }

  const results = await convertTravelpayoutsLinks(
    toConvert.map((r) => ({
      url: r.destinationUrl,
      subId: `tlt_${r.slug.slice(0, 48)}`,
    }))
  );

  let converted = 0;
  let skipped = 0;
  const now = new Date();

  for (let i = 0; i < toConvert.length; i++) {
    const row = toConvert[i];
    const res = results[i];
    if (res?.ok && res.partnerUrl) {
      await db
        .update(offers)
        .set({
          destinationUrl: res.partnerUrl,
          lastVerifiedAt: now,
          updatedAt: now,
        })
        .where(eq(offers.id, row.id));
      converted += 1;
    } else {
      skipped += 1;
    }
  }

  return { converted, skipped };
}