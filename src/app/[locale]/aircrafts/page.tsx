import { redirect } from 'next/navigation';

interface AliasPageProps {
  params: Promise<{ locale: string }>;
}

export default async function AliasRedirectPage({ params }: AliasPageProps) {
  const { locale } = await params;
  redirect(`/${locale}/aviation/aircrafts`);
}
