import fs from 'node:fs';

const filePath = 'src/components/AttractionComparisonExplorer.tsx';
let content = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');

const asideStart = content.indexOf('<aside className=');
const asideEnd = content.indexOf('</aside>');
if (asideStart === -1 || asideEnd === -1) {
  throw new Error('Could not find <aside>...</aside> in AttractionComparisonExplorer.tsx');
}

let asideBlock = content.slice(asideStart, asideEnd + '</aside>'.length);

// 1. Align "Destinations" and "Stackable Bank / Card" section captions in both light & dark mode
asideBlock = asideBlock.replace(
  /<h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">/,
  '<h3 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">'
);
asideBlock = asideBlock.replace(
  /<h3 className="mb-2\.5 text-sm font-bold text-slate-900">/,
  '<h3 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">'
);

// 2. Style the Sort box container & select for light + dark mode
asideBlock = asideBlock.replace(
  'className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5"',
  'className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5 dark:border-slate-800 dark:bg-slate-900/70"'
);
asideBlock = asideBlock.replace(
  'className="shrink-0 text-slate-500"',
  'className="shrink-0 font-semibold text-slate-600 dark:text-slate-300"'
);
asideBlock = asideBlock.replace(
  'className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800"',
  'className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-orange-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"'
);

// 3. Style the Search input for light + dark mode
asideBlock = asideBlock.replace(
  'className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-orange-400 focus:bg-white focus:outline-none"',
  'className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-orange-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:bg-slate-900"'
);

// 4. Style unselected Destination and Bank pills + dividers for light + dark mode
asideBlock = asideBlock.replaceAll(
  "? 'bg-slate-900 text-white'\n                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'",
  "? 'bg-slate-900 text-white dark:bg-orange-500 dark:text-white'\n                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:bg-slate-700'"
);
asideBlock = asideBlock.replaceAll(
  "? 'bg-blue-600 text-white'\n                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'",
  "? 'bg-blue-600 text-white'\n                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:bg-slate-700'"
);
asideBlock = asideBlock.replaceAll(
  '<hr className="border-slate-100" />',
  '<hr className="border-slate-200/80 dark:border-slate-800" />'
);

const nextContent =
  content.slice(0, asideStart) +
  asideBlock +
  content.slice(asideEnd + '</aside>'.length);

fs.writeFileSync(filePath, nextContent.replace(/\n/g, '\r\n'), 'utf8');
console.log('Aligned sidebar captions and updated light/dark theme contrast.');