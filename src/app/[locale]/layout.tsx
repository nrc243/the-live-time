import { notFound } from 'next/navigation';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { BackToTopButton } from '@/components/BackToTopButton';
import { CurrencyProvider } from '@/lib/currency';
import Script from 'next/script';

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

  return (
    <div lang={locale} dir={dir} className="flex min-h-screen flex-col">
      <NextIntlClientProvider messages={messages}>
        <CurrencyProvider>
          <SiteHeader currentLocale={locale} />
          <div className="flex-1">{children}</div>
          <SiteFooter currentLocale={locale} />
          <BackToTopButton />
          {process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID && (
            <Script
              id="adsense-script"
              async
              strategy="afterInteractive"
              src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID}`}
              crossOrigin="anonymous"
            />
          )}
        </CurrencyProvider>
      </NextIntlClientProvider>
    </div>
  );
}
