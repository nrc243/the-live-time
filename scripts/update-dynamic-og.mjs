import fs from 'node:fs';

function writeUtf8(filePath, content) {
  fs.writeFileSync(filePath, content.replace(/\r\n/g, '\n'), 'utf8');
}

// 1. Update src/app/[locale]/credit-cards/[slug]/page.tsx
{
  const p = 'src/app/[locale]/credit-cards/[slug]/page.tsx';
  let raw = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  raw = raw.replace(
    /export async function generateMetadata\([\s\S]*?\n\}\n/,
    `export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const [card, shortInfo] = await Promise.all([
    getPublicCreditCardBySlug(slug),
    getShortInfoBySlug('card', slug, locale),
  ]);
  if (!card) return { title: 'Credit Card Not Found | The Live Time' };

  const title = \`\${card.name} Review (2026) — Fee-Offset Spend, Reward Calculator & Perks | The Live Time\`;
  const description = \`\${card.name} (\${card.issuerBank}): Best used for \${card.bestUsedFor}. Annual fee: ₹\${card.annualFee} + GST. Calculate exact spend needed to earn rewards.\`;
  const url = shortInfo
    ? \`https://\${shortInfo.shortUrl}\`
    : \`https://thelivetime.com/\${locale}/credit-cards/\${encodeURIComponent(slug)}\`;
  const previewImages = card.cardImageUrl
    ? [card.cardImageUrl]
    : [{ url: '/og-preview.png?v3', width: 1200, height: 630, alt: card.name }];

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url,
      siteName: 'The Live Time',
      type: 'website',
      images: previewImages,
    },
    twitter: {
      card: 'summary_large_image',
      site: '@the_live_time',
      title,
      description,
      images: card.cardImageUrl ? [card.cardImageUrl] : ['/og-preview.png?v3'],
    },
  };
}
`
  );
  writeUtf8(p, raw);
}

// 2. Update src/app/[locale]/attractions/[slug]/page.tsx
{
  const p = 'src/app/[locale]/attractions/[slug]/page.tsx';
  let raw = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  raw = raw.replace(
    /export async function generateMetadata\([\s\S]*?\n\}\n/,
    `export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const [attraction, shortInfo] = await Promise.all([
    getAttractionBySlug(slug),
    getShortInfoBySlug('attraction', slug, locale),
  ]);
  if (!attraction) {
    return { title: 'Attraction Not Found | The Live Time' };
  }
  const title = \`\${attraction.name} (\${attraction.city}, \${attraction.country}) — Ticket Deals & Promo Codes | The Live Time\`;
  const description =
    attraction.description?.slice(0, 180) ||
    \`Compare live ticket prices, promo codes, and bank offers for \${attraction.name} in \${attraction.city}.\`;
  const url = shortInfo
    ? \`https://\${shortInfo.shortUrl}\`
    : \`https://thelivetime.com/\${locale}/attractions/\${encodeURIComponent(slug)}\`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url,
      siteName: 'The Live Time',
      type: 'website',
      images: [
        {
          url: '/og-preview.png?v3',
          width: 1200,
          height: 630,
          alt: attraction.name,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      site: '@the_live_time',
      title,
      description,
      images: ['/og-preview.png?v3'],
    },
  };
}
`
  );
  writeUtf8(p, raw);
}

// 3. Update src/app/[locale]/aviation/articles/[slug]/page.tsx fallback preview image
{
  const p = 'src/app/[locale]/aviation/articles/[slug]/page.tsx';
  let raw = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  raw = raw.replace(
    /\.\.\.\(article\.coverImageUrl \? \{ images: \[article\.coverImageUrl\] \} : \{\}\)/g,
    `images: article.coverImageUrl ? [article.coverImageUrl] : ['/og-preview.png?v3']`
  );
  raw = raw.replace(
    /card: article\.coverImageUrl \? 'summary_large_image' : 'summary'/,
    `card: 'summary_large_image'`
  );
  writeUtf8(p, raw);
}

// 4. Add OpenGraph + Twitter blocks to main hub pages so category links show page-specific titles
const hubMetaUpdates = [
  {
    file: 'src/app/[locale]/credit-cards/page.tsx',
    title: 'Best Credit Cards in India (2026) — Break-Even Spend, Travel, Cashback, Fuel & Golf | The Live Time',
    description: 'Compare 100+ Indian credit cards by spend requirement and calculate the exact minimum spend to offset annual fees without milestones.',
    path: '/credit-cards',
  },
  {
    file: 'src/app/[locale]/banking/page.tsx',
    title: 'Compare Indian Banks & Savings Accounts — Interest Rates & Zero Balance | The Live Time',
    description: 'Compare Public Sector, Private, Neo Banks, Small Finance, Payments, and Co-operative banks in India.',
    path: '/banking',
  },
  {
    file: 'src/app/[locale]/aviation/page.tsx',
    title: 'Aviation Hub — Articles, Aircrafts, Airport Lounges & Airlines | The Live Time',
    description: 'Explore aviation articles, commercial aircraft specifications, airport lounge guides, and country-wise airlines.',
    path: '/aviation',
  },
  {
    file: 'src/app/[locale]/picks/page.tsx',
    title: 'Affiliate Picks — Curated Travel Gear, eSIMs & Finance Tools | The Live Time',
    description: 'Browse category-wise travel gear, cabin luggage, international eSIMs, and everyday essentials curated by The Live Time.',
    path: '/picks',
  },
];

for (const hub of hubMetaUpdates) {
  if (!fs.existsSync(hub.file)) continue;
  let raw = fs.readFileSync(hub.file, 'utf8').replace(/\r\n/g, '\n');
  raw = raw.replace(
    /export const metadata: Metadata = \{[\s\S]*?\n\};\n/,
    `export const metadata: Metadata = {
  title: '${hub.title}',
  description: '${hub.description}',
  openGraph: {
    title: '${hub.title}',
    description: '${hub.description}',
    url: 'https://thelivetime.com/en${hub.path}',
    siteName: 'The Live Time',
    type: 'website',
    images: [{ url: '/og-preview.png?v3', width: 1200, height: 630, alt: 'The Live Time' }],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@the_live_time',
    title: '${hub.title}',
    description: '${hub.description}',
    images: ['/og-preview.png?v3'],
  },
};
`
  );
  writeUtf8(hub.file, raw);
}

console.log('Updated dynamic OpenGraph & Twitter metadata across detail and hub pages.');