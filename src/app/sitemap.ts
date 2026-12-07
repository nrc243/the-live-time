import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://thelivetime.com';
  const now = new Date();
  const routes = [
    '',
    '/credit-cards',
    '/banking',
    '/aviation',
    '/aviation/articles',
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
        lastModified: now,
        changeFrequency: route === '' ? 'hourly' : 'monthly',
        priority: route === '' ? 1.0 : 0.6,
      });
    }
  }

  return entries;
}