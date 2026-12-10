import fs from 'node:fs';

const filePath = 'src/components/CreditCardVisual.tsx';
let content = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');

const targetBlock = `export function CreditCardVisual({
  card,
  large = false,
}: {
  card: CreditCardItem;
  large?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  if (card.imageUrl && !imgFailed) {
    return (
      <div
        className={\`group/card relative aspect-[1.586/1] w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-900/5 shadow-sm \${
          large ? 'max-w-md' : ''
        }\`}
      >
        <img
          src={card.imageUrl}
          alt={card.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition duration-300 group-hover/card:scale-[1.02]"
        />
      </div>
    );
  }`;

const replacementBlock = `const R2_PUBLIC_BASE = (
  process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
  'https://pub-2cc7e62dac4e483f99ea3ee1009b49a7.r2.dev'
).replace(/\\/+$/, '');

export function CreditCardVisual({
  card,
  large = false,
}: {
  card: CreditCardItem;
  large?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedImageUrl =
    card.imageUrl?.trim() ||
    (R2_PUBLIC_BASE ? \`\${R2_PUBLIC_BASE}/cards/\${card.slug}.png\` : null);

  if (resolvedImageUrl && !imgFailed) {
    return (
      <div
        className={\`group/card relative aspect-[1.586/1] w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-900/5 shadow-sm dark:border-slate-700/80 \${
          large ? 'max-w-md' : ''
        }\`}
      >
        <img
          src={resolvedImageUrl}
          alt={card.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition duration-300 group-hover/card:scale-[1.02]"
        />
      </div>
    );
  }`;

if (!content.includes(targetBlock)) {
  throw new Error('Could not find expected CreditCardVisual block to patch.');
}

content = content.replace(targetBlock, replacementBlock);
fs.writeFileSync(filePath, content.replace(/\n/g, '\r\n'), 'utf8');
console.log('Patched CreditCardVisual.tsx with R2 slug resolution + fallback.');