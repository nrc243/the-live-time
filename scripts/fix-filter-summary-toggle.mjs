import fs from 'node:fs';

const filePath = 'src/components/AttractionComparisonExplorer.tsx';
let content = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');

const summaryRegex = /<summary\b[^>]*>[\s\S]*?<\/summary>/;
const replacementSummary = `<summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-t-2xl px-4 py-3 text-sm font-bold text-slate-900 select-none transition hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800/70 [&::-webkit-details-marker]:hidden">
              <span className="inline-flex items-center gap-2">
                <span>{t('quickFilters')}</span>
                {(selectedBanks.length > 0 ||
                  selectedCity !== 'all' ||
                  selectedCategory !== 'all' ||
                  searchQuery.trim().length > 0 ||
                  onlyWithPromo ||
                  onlyNewToday ||
                  onlyExpiringSoon ||
                  freeCancellationOnly ||
                  instantVoucherOnly) && (
                  <span className="rounded-full bg-orange-500/15 px-2 py-0.5 text-[11px] font-bold text-orange-700 dark:bg-orange-400/20 dark:text-orange-300">
                    Active
                  </span>
                )}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <span className="group-open:hidden">Show</span>
                <span className="hidden group-open:inline">Hide</span>
                <svg
                  className="h-4 w-4 text-slate-500 transition-transform duration-200 group-open:rotate-180 dark:text-slate-300"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                    clipRule="evenodd"
                  />
                </svg>
              </span>
            </summary>`;

if (!summaryRegex.test(content)) {
  throw new Error('Could not find <summary>...</summary> in AttractionComparisonExplorer.tsx');
}

content = content.replace(summaryRegex, replacementSummary);

// Also ensure the <details> container and inner filter panel support dark mode cleanly
content = content.replace(
  '<details className="group rounded-2xl border border-slate-200 bg-white shadow-xs lg:open" open>',
  '<details className="group rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-[#0d1528] lg:open" open>'
);
content = content.replace(
  '<div className="space-y-4 border-t border-slate-100 p-4 pt-3">',
  '<div className="space-y-4 border-t border-slate-100 p-4 pt-3 dark:border-slate-800">'
);

fs.writeFileSync(filePath, content.replace(/\n/g, '\r\n'), 'utf8');
console.log('Updated <summary> toggle with light/dark mode support.');