import { defineRouting } from 'next-intl/routing';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', shortLabel: 'EN' },
  { code: 'es', label: 'Español', shortLabel: 'ES' },
  { code: 'vi', label: 'Tiếng Việt', shortLabel: 'VI' },
] as const;

export const routing = defineRouting({
  locales: ['en', 'zh', 'hi', 'es', 'ar', 'ru', 'vi', 'ja', 'ta', 'mr'],
  defaultLocale: 'en',
});

export type AppLocale = (typeof routing.locales)[number];