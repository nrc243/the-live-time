import fs from 'node:fs';

const filePath = 'src/components/AttractionComparisonExplorer.tsx';
let raw = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
const lines = raw.split('\n');

const detailsStart = lines.findIndex((l) => l.includes('<details'));
const detailsEnd = lines.findIndex((l, idx) => idx > detailsStart && l.includes('</details>'));

if (detailsStart !== -1 && detailsEnd !== -1) {
  const slice = lines.slice(detailsStart, detailsEnd + 1);
  let divDepth = 0;
  for (let i = 0; i < slice.length; i++) {
    const line = slice[i];
    const opens = (line.match(/<div(\s|>)/g) || []).length;
    const closes = (line.match(/<\/div>/g) || []).length;
    divDepth += opens - closes;
  }
  console.log('divDepth across <details>..</details>:', divDepth);

  // If divDepth > 0, insert missing closing </div> right before </details>
  if (divDepth > 0) {
    const missing = Array.from({ length: divDepth }, () => '            </div>');
    lines.splice(detailsEnd, 0, ...missing);
    fs.writeFileSync(filePath, lines.join('\n'), 'utf8');
    console.log(`Added ${divDepth} missing </div> tag(s) before </details>.`);
  } else if (divDepth < 0) {
    // Remove excess </div> lines right before </details>
    let toRemove = Math.abs(divDepth);
    for (let i = detailsEnd - 1; i > detailsStart && toRemove > 0; i--) {
      if (lines[i].trim() === '</div>') {
        lines.splice(i, 1);
        toRemove--;
      }
    }
    fs.writeFileSync(filePath, lines.join('\n'), 'utf8');
    console.log(`Removed ${Math.abs(divDepth)} extra </div> tag(s) before </details>.`);
  }
}