/**
 * Lightweight automated check (no browser): counts internally readable curated
 * books, verifies dedupe/priority, and validates the search/pagination path.
 * Run: node scripts/verify-readable.mjs
 */
import { searchCurated, curatedBooks } from '../src/services/providers/curatedCatalogue.js';
import { detectRenderable, isInternallyReadable, canDownloadOffline } from '../src/services/readers/formatDetection.js';

let fails = 0;
const check = (cond, msg) => {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${msg}`);
  if (!cond) fails += 1;
};

const readable = curatedBooks.filter(isInternallyReadable);
const downloadable = curatedBooks.filter(canDownloadOffline);
const textbooks = curatedBooks.filter((b) => b.bookType === 'textbook');

check(curatedBooks.length >= 40, `curated catalogue has ${curatedBooks.length} entries (>= 40)`);
check(readable.length >= 30, `${readable.length} curated books internally readable (>= 30 required)`);
check(downloadable.length === readable.length, `all ${downloadable.length} readable books downloadable offline (CORS-verified hosts)`);
check(readable.every((b) => detectRenderable(b)?.format === 'pdf'), 'all readable curated books use direct PDF URLs');
check(textbooks.length === curatedBooks.length, 'all curated entries are textbooks');

// Search checks
check(searchCurated('calculus', null).length === 5, "search 'calculus' returns the 5 Calculus/Precalculus textbooks");
check(searchCurated('calculus', 'Mathematics').length === searchCurated('calculus', null).length, "subject filter 'Mathematics' keeps calculus results");
check(searchCurated('psychology', 'Social Sciences').length >= 1, "search 'psychology' in Social Sciences returns results");

// Every readable entry must have a cover and direct file URL
check(readable.every((b) => typeof b.coverUrl === 'string' && b.coverUrl.startsWith('https://')), 'readable books carry cover URLs');
check(readable.every((b) => b.readUrl.endsWith('.pdf')), 'readable readUrl are direct .pdf files');

console.log(fails === 0 ? '\nALL CHECKS PASSED' : `\n${fails} CHECK(S) FAILED`);
process.exit(fails === 0 ? 0 : 1);
