import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';

export const revalidate = 86400;

const LAST_MODIFIED = new Date('2026-12-19T00:00:00.000Z');

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://thelivetime.com';
  const routes = [
    '',
    '/credit-cards',
    '/banking',
    '/aviation',
    '/articles',
    '/aviation/aircrafts',
    '/aviation/lounges',
    '/aviation/airlines',
    '/aviation/credit-cards',
    '/picks',
    '/about',
    '/privacy-policy',
    '/terms',
    '/affiliate-disclosure',
    '/contact',
  ];

  const entries: MetadataRoute.Sitemap = [];
  for (const locale of routing.locales) {
    for (const route of routes) {
      entries.push({
        url: `${baseUrl}/${locale}${route}`,
        lastModified: LAST_MODIFIED,
        changeFrequency: route === '' ? 'hourly' : 'monthly',
        priority: route === '' ? 1.0 : 0.6,
      });
    }
  }

  return entries;
}