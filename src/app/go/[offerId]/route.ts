import { NextResponse } from 'next/server';
import { eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { offers } from '@/db/schema';
import { validateOutboundUrl } from '@/lib/security';

export async function GET(
  request: Request,
  context: { params: Promise<{ offerId: string }> }
) {
  const { offerId } = await context.params;

  // Ignore Next.js link prefetch requests so counts reflect real user clicks
  const isPrefetch =
    request.headers.get('next-router-prefetch') === '1' ||
    request.headers.get('purpose') === 'prefetch';

  if (isPrefetch) {
    return new NextResponse(null, { status: 204 });
  }

  const [updatedOffer] = await db
    .update(offers)
    .set({
      clickCount: sql`COALESCE(${offers.clickCount}, 0) + 1`,
      updatedAt: new Date(),
    })
    .where(eq(offers.id, offerId))
    .returning({
      destinationUrl: offers.destinationUrl,
    });

  if (!updatedOffer?.destinationUrl) {
    return NextResponse.redirect(new URL('/', request.url), 302);
  }

  const safeUrl = await validateOutboundUrl(updatedOffer.destinationUrl);
  if (!safeUrl) {
    return NextResponse.redirect(new URL('/', request.url), 302);
  }

  return NextResponse.redirect(safeUrl.toString(), 302);
}