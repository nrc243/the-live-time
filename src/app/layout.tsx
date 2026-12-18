import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { GoogleAnalytics } from '@next/third-parties/google';
import { AdSlot } from '@/components/AdSlot';
const horizontalSlotId = process.env.NEXT_PUBLIC_ADSENSE_SLOT_HZ_ID ?? '';
const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL || 'https://thelivetime.com';
const ASSET_VER = 'v3';

export const metadata: Metadata = {
  title: {
    default: 'Cards, Aviation & Banking | The Live Time',
    template: '%s | The Live Time',
  },
  description:
    'Explore attractions, cards, aviation and banking offers on The Live Time.',
  metadataBase: new URL(SITE_URL),
  icons: {
    icon: [
      { url: `/favicon.ico?${ASSET_VER}`, type: 'image/x-icon' },
      { url: `/icon-512.png?${ASSET_VER}`, sizes: '512x512', type: 'image/png' },
    ],
    shortcut: [`/favicon.ico?${ASSET_VER}`],
    apple: [
      { url: `/apple-icon.png?${ASSET_VER}`, sizes: '180x180', type: 'image/png' },
    ],
  },
  openGraph: {
    type: 'website',
    siteName: 'The Live Time',
    title: 'The Live Time — Deals, Coupons & Global Attractions',
    description:
      'Compare attraction tickets, direct vs. affiliate partner deals, and stackable credit/debit card offers on The Live Time.',
    url: SITE_URL,
    images: [
      {
        url: `/og-preview.png?${ASSET_VER}`,
        width: 1200,
        height: 630,
        alt: 'The Live Time',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@the_live_time',
    title: 'The Live Time — Deals, Coupons & Global Attractions',
    description:
      'Compare attraction tickets, direct vs. affiliate partner deals, and stackable credit/debit card offers on The Live Time.',
    images: [`/og-preview.png?${ASSET_VER}`],
  },
  other: {
    'feedico-site-verification':
      'e881941749e917aff53974269b35b12114d536114ad05bd1',
  },
};
const adsenseClientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {adsenseClientId ? (
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClientId}`}
            crossOrigin="anonymous"
          />
        ) : null}
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        {children}
        <GoogleAnalytics
          gaId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-QBQ2PYT743'}
        />
        <AdSlot
          slotId={horizontalSlotId}
          format="horizontal"
          layoutKey="-ef+6k-30-ac+ty"
          fullWidth
        />
      </body>
    </html>
  );
}