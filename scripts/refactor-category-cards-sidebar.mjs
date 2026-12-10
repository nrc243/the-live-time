import fs from 'node:fs';

const expPath = 'src/components/AttractionComparisonExplorer.tsx';
let raw = fs.readFileSync(expPath, 'utf8').replace(/\r\n/g, '\n');

// Add externalCategory & onCategoryChange props
raw = raw.replace(
  '  externalCity,\n  onCityChange,\n}: {\n  items: AttractionCardItem[];\n  featuredBankOffers?: Array<BankOfferItem & { partnerName: string }>;\n  lastSyncedAt: string;\n  activeOfferCount?: number;\n  externalCity?: string;\n  onCityChange?: (city: string) => void;\n})',
  '  externalCity,\n  onCityChange,\n  externalCategory,\n  onCategoryChange,\n}: {\n  items: AttractionCardItem[];\n  featuredBankOffers?: Array<BankOfferItem & { partnerName: string }>;\n  lastSyncedAt: string;\n  activeOfferCount?: number;\n  externalCity?: string;\n  onCityChange?: (city: string) => void;\n  externalCategory?: string;\n  onCategoryChange?: (category: string) => void;\n})'
);

// Sync selectedCategory with externalCategory and add searchQuery state
raw = raw.replace(
  "  const [selectedCategory, setSelectedCategory] = useState<string>('all');",
  "  const [internalCategory, setInternalCategory] = useState<string>('all');\n  const selectedCategory = externalCategory ?? internalCategory;\n  const setSelectedCategory = (cat: string) => {\n    setInternalCategory(cat);\n    onCategoryChange?.(cat);\n  };\n  const [searchQuery, setSearchQuery] = useState<string>('');"
);

// Add searchQuery filter in filteredItems
raw = raw.replace(
  "        if (selectedCity !== 'all' && item.city !== selectedCity) return false;",
  "        if (selectedCity !== 'all' && item.city !== selectedCity) return false;\n        if (searchQuery.trim()) {\n          const q = searchQuery.trim().toLowerCase();\n          const hay = `${item.name} ${item.city} ${item.country} ${item.description || ''}`.toLowerCase();\n          if (!hay.includes(q)) return false;\n        }"
);

// Include searchQuery in filteredItems dependency array
raw = raw.replace(
  '    validItems,\n    selectedCity,\n    selectedCategory,',
  '    validItems,\n    selectedCity,\n    selectedCategory,\n    searchQuery,'
);

// Replace sticky bar + top of left sidebar with unified left sidebar controls (Count, Sort, Search, All Destinations, Quick Filters, Banks)
const stickyStart = raw.indexOf('{/* 3. Sticky Category & Destination Pill Bar */}');
const quickFiltersHeading = raw.indexOf('<div className="mb-3 flex items-center justify-between">');

if (stickyStart !== -1 && quickFiltersHeading !== -1) {
  const beforeSticky = raw.slice(0, stickyStart);
  const afterQuickHeading = raw.slice(quickFiltersHeading);

  const replacementMiddle = `{/* 3. Responsive Layout: Attractions first on mobile; Left Filter Sidebar on desktop */}
      <div className="grid grid-cols-1 gap-4 pt-2 lg:grid-cols-12">
        <aside className="order-2 min-w-0 space-y-4 lg:order-1 lg:col-span-3">
          <details className="group rounded-2xl border border-slate-200 bg-white shadow-xs lg:open" open>
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-bold text-slate-900 select-none [&::-webkit-details-marker]:hidden">
              <span>{t('attractionsCount', { count: filteredItems.length })}</span>
              <span className="text-xs font-medium text-slate-500 lg:hidden">
                <span className="group-open:hidden">+ Filters</span>
                <span className="hidden group-open:inline">− Hide</span>
              </span>
            </summary>

            <div className="space-y-4 border-t border-slate-100 p-4 pt-3">
              {/* Total Count & Sort */}
              <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                  <span>{t('attractionsCount', { count: filteredItems.length })}</span>
                  {selectedCategory !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('all')}
                      className="text-[11px] font-semibold text-orange-600 hover:underline"
                    >
                      {tCat('all')}
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="shrink-0 text-slate-500">{t('sortBy')}</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
                  >
                    <option value="recommended">{t('sortRecommended')}</option>
                    <option value="lowest_price">{t('sortLowestPrice')}</option>
                    <option value="newest">{t('sortNewest')}</option>
                    <option value="top_rated">{t('sortTopRated')}</option>
                  </select>
                </div>
              </div>

              {/* Search Input */}
              <div>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search attraction or city..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-orange-400 focus:bg-white focus:outline-none"
                />
              </div>

              {/* All Destinations Filter */}
              <div>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Destinations
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedCity('all')}
                    className={\`rounded-lg px-2.5 py-1 text-xs font-semibold transition \${
                      selectedCity === 'all'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }\`}
                  >
                    {t('allDestinations', { count: validItems.length })}
                  </button>
                  {cities.map(([city, count]) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => setSelectedCity(city)}
                      className={\`rounded-lg px-2.5 py-1 text-xs font-medium transition \${
                        selectedCity === city
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }\`}
                    >
                      {city} ({count})
                    </button>
                  ))}
                </div>
              </div>

              <hr className="border-slate-100" />

              `;

  raw = beforeSticky + replacementMiddle + afterQuickHeading;
}

// Remove the duplicate top count/sort bar above the right comparison cards since count & sort are now in the left panel
raw = raw.replace(
  /\s*<div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">[\s\S]*?<\/div>\s*\n/,
  '\n'
);

// Update reset button to also clear searchQuery, selectedCity, and selectedCategory
raw = raw.replace(
  'setInstantVoucherOnly(false);',
  "setInstantVoucherOnly(false);\n                    setSearchQuery('');\n                    setSelectedCity('all');\n                    setSelectedCategory('all');"
);

fs.writeFileSync(expPath, raw.replace(/\n/g, '\r\n'), 'utf8');
console.log('Updated AttractionComparisonExplorer.tsx successfully.');

// Also rename "Attractions & Passes" -> "Attractions" across src/ and messages/
function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = `${dir}/${entry.name}`;
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(tsx?|jsx?|mjs|json)$/.test(entry.name)) out.push(full);
  }
  return out;
}

for (const file of [...walk('src'), ...walk('messages')]) {
  const orig = fs.readFileSync(file, 'utf8');
  const next = orig
    .replace(/Attractions &amp; Passes/g, 'Attractions')
    .replace(/Attractions & Passes/g, 'Attractions');
  if (next !== orig) {
    fs.writeFileSync(file, next, 'utf8');
    console.log('Updated nav label in:', file);
  }
}