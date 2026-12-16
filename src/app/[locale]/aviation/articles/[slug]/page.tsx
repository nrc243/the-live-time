import { redirect } from 'next/navigation';

export default async function LegacyAviationArticleRedirect({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  redirect(`/${locale}/articles/${encodeURIComponent(slug)}`);
}
