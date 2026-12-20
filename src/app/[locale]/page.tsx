import snapshot from '@/data/landing-snapshot.json';
import { HomeEditorialLanding } from '@/components/HomeEditorialLanding';
import type { HomeEditorialLandingProps } from '@/components/HomeEditorialLanding';

export const dynamic = 'force-static';
export const revalidate = false;

export function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'hi' }];
}

export default async function LocaleHomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const data = snapshot as unknown as Partial<
    Omit<HomeEditorialLandingProps, 'locale'>
  >;

  return (
    <HomeEditorialLanding
      locale={locale}
      creditCards={(data.creditCards ?? []) as HomeEditorialLandingProps['creditCards']}
      articles={(data.articles ?? []) as HomeEditorialLandingProps['articles']}
      aircrafts={(data.aircrafts ?? []) as HomeEditorialLandingProps['aircrafts']}
      lounges={(data.lounges ?? []) as HomeEditorialLandingProps['lounges']}
      attractions={(data.attractions ?? []) as HomeEditorialLandingProps['attractions']}
      activeOfferCount={data.activeOfferCount ?? 0}
    />
  );
}