import { createHash, timingSafeEqual } from 'node:crypto';
import sanitizeHtml from 'sanitize-html';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { allowedDomains } from '@/db/schema';

const UUID_REGEX =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
    return UUID_REGEX.test(value);
}

/**
 * Rule 5: Strip all HTML tags from third-party feed fields to block XSS.
 */
export function sanitizePlainText(input: string | null | undefined): string {
    if (!input) return '';
    return sanitizeHtml(input, {
        allowedTags: [],
        allowedAttributes: {},
    })
        .replace(/\s+/g, ' ')
        .trim();
}

/**
 * Rule 3: Constant-time Bearer token check for /api/sync-deals.
 */
export function isValidCronSecret(authHeader: string | null): boolean {
    const secret = process.env.CRON_SECRET;
    if (!secret || !authHeader) return false;

    const expected = `Bearer ${secret}`;
    const providedBuf = Buffer.from(authHeader, 'utf8');
    const expectedBuf = Buffer.from(expected, 'utf8');

    if (providedBuf.length !== expectedBuf.length) return false;
    return timingSafeEqual(providedBuf, expectedBuf);
}

/**
 * Rule 1: Parse destination URL, require HTTPS, and verify hostname against
 * active entries in the `allowed_domains` PostgreSQL table.
 */
export async function validateOutboundUrl(rawUrl: string): Promise<URL | null> {
    let parsed: URL;
    try {
        parsed = new URL(rawUrl);
    } catch {
        return null;
    }

    if (parsed.protocol !== 'https:') {
        return null;
    }

    const hostname = parsed.hostname.toLowerCase();
    const activeDomains = await db
        .select({ domain: allowedDomains.domain })
        .from(allowedDomains)
        .where(eq(allowedDomains.isActive, true));

    const isAllowed = activeDomains.some(({ domain }) => {
        const cleanDomain = domain.toLowerCase().trim();
        return hostname === cleanDomain || hostname.endsWith(`.${cleanDomain}`);
    });

    return isAllowed ? parsed : null;
}

/**
 * Rule 4: Server-side Cloudflare Turnstile verification.
 */
export async function verifyTurnstileToken(
    token: string | null | undefined,
    remoteIp?: string | null
): Promise<boolean> {
    const secretKey = process.env.TURNSTILE_SECRET_KEY;
    if (!secretKey || !token) return false;

    try {
        const formData = new URLSearchParams();
        formData.append('secret', secretKey);
        formData.append('response', token);
        if (remoteIp) formData.append('remoteip', remoteIp);

        const res = await fetch(
            'https://challenges.cloudflare.com/turnstile/v0/siteverify',
            {
                method: 'POST',
                body: formData,
            }
        );

        const data = (await res.json()) as { success?: boolean };
        return Boolean(data.success);
    } catch {
        return false;
    }
}

/**
 * Privacy-safe salted hash for outbound click-fraud auditing.
 */
export function hashIpAddress(ip: string | null): string | null {
    if (!ip) return null;
    const salt = process.env.BETTER_AUTH_SECRET || 'tlt-default-salt';
    return createHash('sha256').update(`${salt}:${ip}`).digest('hex');
}