import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
//import { getLocale } from 'next-intl/server';
import './globals.css';
import { GoogleAnalytics } from '@next/third-parties/google';
import Script from 'next/script';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: {
    default: 'The Live Time — Deals, Coupons & Global Attractions',
    template: '%s | The Live Time',
  },
  description:
    'Compare attraction tickets, direct vs. affiliate partner deals, and stackable credit/debit card offers on The Live Time.',
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  ),
  other: {
    'feedico-site-verification':
      'e881941749e917aff53974269b35b12114d536114ad05bd1',
  },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {children}
        <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-QBQ2PYT743'} />
      </body>
    </html>
  );
}
