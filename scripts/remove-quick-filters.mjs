import fs from 'node:fs';

const filePath = 'src/components/AttractionComparisonExplorer.tsx';
let content = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');

// Remove the Quick Filters checkbox block and its immediately following <hr ... />
const blockRegex = /<div className="space-y-2\.5 text-xs text-slate-700">[\s\S]*?<\/div>\s*<hr className="my-4 border-slate-100" \/>/;
if (!blockRegex.test(content)) {
  throw new Error('Could not locate Quick Filters checkbox block in AttractionComparisonExplorer.tsx');
}

content = content.replace(blockRegex, '');
content = content.replace(/<h2[^>]*>\s*\{t\('quickFilters'\)\}\s*<\/h2>\s*/g, '');

fs.writeFileSync(filePath, content.replace(/\n/g, '\r\n'), 'utf8');
console.log('Removed Quick Filters checkboxes from AttractionComparisonExplorer.tsx.');