import { notFound } from 'next/navigation';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { BackToTopButton } from '@/components/BackToTopButton';
import { CurrencyProvider } from '@/lib/currency';
import { AdSlot } from '@/components/AdSlot';
import { SideRailAds } from '@/components/SideRailAds';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  const leftSlotId = process.env.NEXT_PUBLIC_ADSENSE_SLOT_LEFT_ID ?? '';
  const rightSlotId = process.env.NEXT_PUBLIC_ADSENSE_SLOT_RIGHT_ID ?? '';
  const footerSlotId = process.env.NEXT_PUBLIC_ADSENSE_SLOT_FOOTER ?? '';

  return (
    <div lang={locale} dir={dir} className="flex min-h-screen flex-col">
      <NextIntlClientProvider messages={messages}>
        <CurrencyProvider>
          <SiteHeader currentLocale={locale} />
          <SideRailAds leftSlotId={leftSlotId} rightSlotId={rightSlotId} />
          <div className="flex-1">{children}</div>
          <AdSlot slotId={footerSlotId} format="horizontal" minHeight={90} />
          <SiteFooter currentLocale={locale} />
          <BackToTopButton />
        </CurrencyProvider>
      </NextIntlClientProvider>
    </div>
  );
}