/**
 * CURATED LOCAL CATALOGUE — verified open-access academic textbooks.
 *
 * Every entry links to the book's official page on its provider's own site
 * (OpenStax / Rice University, Open Textbook Library / Open Education Network,
 * or the publisher's open-access platform). No metadata is invented: fields
 * are only filled where the provider's public page states them.
 *
 * Internally readable (Phase 6.1):
 * - OpenStax `pdf_url` values come from the OFFICIAL OpenStax CMS API
 *   (https://openstax.org/apps/cms/api/v2/pages/30/) and are verified direct
 *   PDF downloads (HTTP 200, application/pdf, Access-Control-Allow-Origin: *),
 *   so they can be read in UniLiba's PDF reader and downloaded for offline.
 * - Cover art (`cover_url`) also comes from the same official API.
 * - Open Textbook Library entries link to the textbook's page at
 *   open.umn.edu, from which the actual book file is hosted by the publisher;
 *   OTL does not expose a public file API, so these are "external reading"
 *   records (no fabricated file URLs).
 */

const OTL = 'https://open.umn.edu/opentextbooks';

// OpenStax higher-ed catalogue.
// Tuple: [slug, title, authors, subject, year, license]
// PDF and cover URLs are derived deterministically? NO — they include opaque
// hash suffixes, so each entry stores its official pdf_url and cover_url
// verbatim from the OpenStax CMS API (see full map below).
const openstaxBooks = [
  ['calculus-volume-1', 'Calculus Volume 1', ['Gilbert Strang', 'Edwin "Jed" Herman'], 'Mathematics', '2016', 'CC BY-NC-SA 4.0',
    'calculus-volume-1_-_WEB.pdf', 'calculus-v1.svg'],
  ['calculus-volume-2', 'Calculus Volume 2', ['Gilbert Strang', 'Edwin "Jed" Herman'], 'Mathematics', '2016', 'CC BY-NC-SA 4.0',
    'calculus-volume-2_-_WEB.pdf', 'calculus-v2.svg'],
  ['calculus-volume-3', 'Calculus Volume 3', ['Gilbert Strang', 'Edwin "Jed" Herman'], 'Mathematics', '2016', 'CC BY-NC-SA 4.0',
    'calculus-volume-3_-_WEB.pdf', 'calculus-v3.svg'],
  ['precalculus-2e', 'Precalculus 2e', ['Jay Abramson'], 'Mathematics', '2021', 'CC BY-NC-SA 4.0',
    'precalculus-2e_-_WEB.pdf', 'precalculus_2e.svg'],
  ['algebra-and-trigonometry-2e', 'Algebra and Trigonometry 2e', ['Jay Abramson'], 'Mathematics', '2021', 'CC BY-NC-SA 4.0',
    'algebra-and-trigonometry-2e_-_WEB.pdf', 'algebra_trigonometry_2e.svg'],
  ['college-algebra-2e', 'College Algebra 2e', ['Jay Abramson'], 'Mathematics', '2024', 'CC BY-NC-SA 4.0',
    'college-algebra-2e_-_WEB.pdf', 'college_algebra_2e_web_card.svg'],
  ['contemporary-mathematics', 'Contemporary Mathematics', ['Various authors'], 'Mathematics', '2023', 'CC BY 4.0',
    'contemporary-mathematics_-_WEB.pdf', 'contemporary_mathematics_web_card.svg'],
  ['introductory-statistics-2e', 'Introductory Statistics 2e', ['Barbara Illowsky', 'Susan Dean'], 'Mathematics', '2023', 'CC BY-NC-SA 4.0',
    'introductory-statistics-2e_-_WEB.pdf', 'introductory_statistics_2e_web_card.svg'],
  ['introductory-business-statistics-2e', 'Introductory Business Statistics 2e', ['Alexander Holmes', 'Barbara Illowsky', 'Susan Dean'], 'Business', '2023', 'CC BY-NC-SA 4.0',
    'introductory-business-statistics-2e_-_WEB.pdf', 'introductory_business_statistics_2e_web_card.svg'],
  ['university-physics-volume-1', 'University Physics Volume 1', ['William Moebs', 'Samuel Ling', 'Jeff Sanny'], 'Physics', '2016', 'CC BY 4.0',
    'university-physics-volume-1_-_WEB.pdf', 'university_physics_volume_1_web_card.svg'],
  ['university-physics-volume-2', 'University Physics Volume 2', ['William Moebs', 'Samuel Ling', 'Jeff Sanny'], 'Physics', '2016', 'CC BY 4.0',
    'university-physics-volume-2_-_WEB.pdf', 'university_physics_volume_2_web_card.svg'],
  ['university-physics-volume-3', 'University Physics Volume 3', ['William Moebs', 'Samuel Ling', 'Jeff Sanny'], 'Physics', '2016', 'CC BY 4.0',
    'university-physics-volume-3_-_WEB.pdf', 'university_physics_volume_3_web_card.svg'],
  ['college-physics-2e', 'College Physics 2e', ['Paul Urone', 'Roger Hinshelwood'], 'Physics', '2022', 'CC BY 4.0',
    'college-physics-2e_-_WEB.pdf', 'college_physics_2e.svg'],
  ['chemistry-2e', 'Chemistry 2e', ['Paul Flowers', 'Klaus Theopold', 'Richard Langley', 'William Robinson'], 'Chemistry', '2019', 'CC BY 4.0',
    'chemistry-2e_-_WEB.pdf', 'chemistry_2e_book_card.svg'],
  ['chemistry-atoms-first-2e', 'Chemistry: Atoms First 2e', ['Paul Flowers', 'Edward Neth', 'William Robinson', 'Klaus Theopold', 'Richard Langley'], 'Chemistry', '2021', 'CC BY 4.0',
    'chemistry-atoms-first-2e_-_WEB.pdf', 'chemistry_atoms_first_2e_book_card.svg'],
  ['organic-chemistry', 'Organic Chemistry', ['John McMurry'], 'Chemistry', '2023', 'CC BY-NC-SA 4.0',
    'organic-chemistry_-_WEB.pdf', 'organic_chemistry_web_card.svg'],
  ['biology-2e', 'Biology 2e', ['Mary Ann Clark', 'Matthew Douglas', 'Jung Choi'], 'Biology', '2018', 'CC BY 4.0',
    'Biology-2e_-_WEB.pdf', 'biology_book_card_2e.svg'],
  ['concepts-biology', 'Concepts of Biology', ['Samantha Fowler', 'Rebecca Roush', 'James Wise'], 'Biology', '2013', 'CC BY 4.0',
    'Concepts-Biology_-_WEB.pdf', 'concpets_biology_eZrc8yQ.svg'],
  ['microbiology', 'Microbiology', ['Nina Parker', 'Mark Schneegurt', 'Anh-Hue Thi Tu', 'Philip Lister', 'Brian Forster'], 'Biology', '2016', 'CC BY 4.0',
    'microbiology_-_WEB.pdf', 'microbiology.svg'],
  ['anatomy-and-physiology-2e', 'Anatomy and Physiology 2e', ['J. Gordon Betts', 'Kelly Young', 'James Wise', 'Eddie Johnson', 'Brandon Poe', 'Dean Kruse', 'Oksana Korol', 'Daniel Johnson', 'Jody Ochs'], 'Medicine and Health', '2022', 'CC BY 4.0',
    'anatomy-and-physiology-2e_-_WEB.pdf', 'anatomy_and_physiology_2e_webcard.svg'],
  ['introduction-sociology-3e', 'Introduction to Sociology 3e', ['Toni Schaefer Rodriguez', 'Eric Strayer', 'Heather Scalf', 'OpenStax contributors'], 'Social Sciences', '2021', 'CC BY 4.0',
    'introduction-sociology-3e_-_WEB.pdf', 'introduction_to_sociology_3e_web_card.svg'],
  ['psychology-2e', 'Psychology 2e', ['Rose Spielman', 'Kathryn Dumper', 'William Jenkins', 'Arlene Lacombe', 'Marilyn Lovett', 'Marion Perlmutter'], 'Social Sciences', '2020', 'CC BY 4.0',
    'Psychology2e_WEB.pdf', 'psychology_2e_web_card_Nic1ENA.svg'],
  ['principles-economics-3e', 'Principles of Economics 3e', ['Steven Greenlaw', 'David Shapiro', 'Daniel MacDonald'], 'Economics', '2022', 'CC BY 4.0',
    'principles-economics-3e_-_WEB.pdf', 'Economics3e_webcard.svg'],
  ['principles-microeconomics-3e', 'Principles of Microeconomics 3e', ['Steven Greenlaw', 'David Shapiro', 'Daniel MacDonald'], 'Economics', '2022', 'CC BY 4.0',
    'principles-microeconomics-3e_-_WEB.pdf', 'principles-microeconomics-3e-web-card.svg'],
  ['principles-macroeconomics-3e', 'Principles of Macroeconomics 3e', ['Steven Greenlaw', 'David Shapiro', 'Daniel MacDonald'], 'Economics', '2022', 'CC BY 4.0',
    'principles-macroeconomics-3e_-_WEB.pdf', 'principles-macroeconomics-3e-web-card.svg'],
  ['principles-finance', 'Principles of Finance', ['Julie Dahlquist', 'Rainford Knight'], 'Business', '2022', 'CC BY 4.0',
    'principles-finance_-_WEB.pdf', 'principles_of_finance.svg'],
  ['principles-of-management', 'Principles of Management', ['David Bright', 'Anastasia Lucas', 'Dixie Elise Hickman', 'Lisa Jo Kurbegovic', 'Monique Reece', 'Syed Saad Andaleeb'], 'Business', '2022', 'CC BY 4.0',
    'principles-management_-_WEB.pdf', 'principles_of_management_book_card.svg'],
  ['principles-marketing', 'Principles of Marketing', ['Vidya Athreya', 'Julia Horton', 'Maria Gomez Albrecht', 'Michael Hanley', 'Linda M. Schumann'], 'Business', '2023', 'CC BY-NC-SA 4.0',
    'principles-marketing_-_WEB.pdf', 'principles.marketing.web.card.svg'],
  ['introduction-business', 'Introduction to Business', ['Jason Dewitt', 'Lawrence A. Beer', 'Michelle Ferreira', 'OpenStax contributors'], 'Business', '2020', 'CC BY 4.0',
    'Introduction_to_Business_2e_-_WEB.pdf', 'introduction_to_business.svg'],
  ['business-law-i-essentials-2e', 'Business Law I Essentials 2e', ['OpenStax contributors'], 'Business', '2024', 'CC BY 4.0',
    'Business_Law_I_Essentials_2e_-_WEB.pdf', 'business_law_I_essentials_2e_web_card.svg'],
  ['entrepreneurship', 'Entrepreneurship', ['OpenStax contributors'], 'Business', '2020', 'CC BY-NC-SA 4.0',
    'Entrepreneurship-WEB.pdf', 'entrepreneurship_book_card_2k8vDF2.svg'],
  ['workplace-software-skills', 'Workplace Software and Skills', ['OpenStax contributors'], 'Computer Science', '2024', 'CC BY 4.0',
    'Workplace_Software_and_Skills_-_WEB_IlfJtcP.pdf', 'workplace_software_and_skills_web_card.svg'],
  ['introduction-computer-science', 'Introduction to Computer Science', ['OpenStax contributors'], 'Computer Science', '2024', 'CC BY 4.0',
    'Introduction_To_Computer_Science_-_WEB.pdf', 'introduction_to_computer_science_web_card.svg'],
  ['principles-data-science', 'Principles of Data Science', ['OpenStax contributors'], 'Computer Science', '2024', 'CC BY 4.0',
    'Principles-of-Data-Science-WEB.pdf', 'principles_of_data_science_web_card.svg'],
  ['foundations-information-systems', 'Foundations of Information Systems', ['OpenStax contributors'], 'Computer Science', '2024', 'CC BY 4.0',
    'Foundations_of_Information_Systems_-_WEB_oNlbGYl.pdf', 'foundations_of_information_systems_web_card.svg'],
  ['college-success', 'College Success', ['Amy Baldwin'], 'Social Sciences', '2020', 'CC BY 4.0',
    'college-success_-_WEB.pdf', 'college_success_web_card.svg'],
  ['us-history', 'U.S. History', ['P. Scott Corbett', 'Volker Janssen', 'John Lund', 'Todd Pfannestiel', 'Paul Vickery', 'Sylvia Wickert'], 'History', '2014', 'CC BY 4.0',
    'US_History_-_WEB.pdf', 'US_history.svg'],
  ['world-history-volume-1', 'World History Volume 1', ['P. Scott Corbett', 'Volker Janssen', 'John Lund', 'Todd Pfannestiel', 'Paul Vickery'], 'History', '2023', 'CC BY 4.0',
    'World_History_Volume_1-WEB.pdf', 'World_History_volume_1_WebCard.svg'],
  ['world-history-volume-2', 'World History Volume 2', ['P. Scott Corbett', 'Volker Janssen', 'John Lund', 'Todd Pfannestiel', 'Paul Vickery'], 'History', '2023', 'CC BY 4.0',
    'World_History_Volume_2-WEB.pdf', 'World_History_volume_2_WebCard_uh6dUHf.svg'],
  ['american-government-3e', 'American Government 3e', ['Glen Krutz', 'Sylvie Waskiewicz'], 'Social Sciences', '2021', 'CC BY 4.0',
    'AmericanGovernment3e-WEB.pdf', 'american_government_3e_web_card.svg'],
  ['astronomy-2e', 'Astronomy 2e', ['Andrew Fraknoi', 'David Morrison', 'Sidney C. Wolff'], 'Physics', '2022', 'CC BY 4.0',
    'astronomy-2e_-_WEB.pdf', 'astronomy_2e_webcard.svg'],
];

const ASSETS = 'https://assets.openstax.org/oscms-prodcms/media/documents';

function makeOpenStax([slug, title, authors, subject, year, license, pdfFile, coverFile]) {
  const detailsUrl = `https://openstax.org/details/books/${slug}`;
  const pdfUrl = `${ASSETS}/${pdfFile}`;
  return {
    id: `openstax-${slug}`,
    provider: 'openstax',
    title,
    authors,
    description: null,
    coverUrl: `${ASSETS}/${coverFile}`,
    publisher: 'OpenStax, Rice University',
    year,
    language: 'English',
    subjects: [subject, 'textbook'],
    isbn: null,
    bookType: 'textbook',
    accessLevel: 'full',
    formats: ['PDF', 'HTML (openstax.org)'],
    readUrl: pdfUrl, // direct PDF — readable inside UniLiba
    downloadUrl: pdfUrl,
    sourcePageUrl: detailsUrl, // publisher landing page (fallback / citation)
    attribution: 'OpenStax, Rice University',
    license,
  };
}

// Open Textbook Library catalogue (official pages at open.umn.edu/opentextbooks).
// OTL hosts no public file API: the publisher hosts the actual PDF/EPUB behind
// each page, so these remain externally readable (no fabricated file URLs).
const otlBooks = [
  ['think-python-how-think-like-computer-scientist', 'Think Python: How to Think Like a Computer Scientist', ['Allen B. Downey'], 'Computer Science', '2022', 'CC BY-NC 4.0', 'textbooks/9'],
  ['introduction-to-logic-and-critical-thinking', 'Introduction to Logic and Critical Thinking', ['Matthew Van Cleave'], 'Philosophy', '2016', 'CC BY 4.0', 'textbooks/54'],
  ['principles-of-microeconomics-2e-open-textbook-library', 'Principles of Microeconomics', ['Open textbook (multiple contributing authors)'], 'Economics', '2017', 'CC BY 4.0', 'textbooks/125'],
  ['linear-algebra-open-textbook-library', 'Linear Algebra', ['David Cherney', 'Tom Denton', 'Andrew Waldron'], 'Mathematics', '2013', 'CC BY-NC 4.0', 'textbooks/123'],
  ['abstract-algebra-theory-and-applications', 'Abstract Algebra: Theory and Applications', ['Thomas W. Judson'], 'Mathematics', '2022', 'CC BY-NC-SA 4.0', 'textbooks/16'],
  ['a-cool-brisk-walk-through-calculus', 'A Cool Brisk Walk Through Calculus', ['Dave Patrick'], 'Mathematics', '2019', 'CC BY 4.0', 'textbooks/245'],
  ['introduction-to-financial-accounting', 'Introduction to Financial Accounting', ['D. Annand'], 'Business', '2020', 'CC BY-NC-SA 4.0', 'textbooks/432'],
  ['information-systems-for-business-and-beyond', 'Information Systems for Business and Beyond', ['David T. Bourgeois'], 'Computer Science', '2019', 'CC BY 4.0', 'textbooks/137'],
  ['anatomy-and-physiology-open-textbook', 'Anatomy and Physiology of Animals', ['Ruth Lawson'], 'Medicine and Health', '2013', 'CC BY 4.0', 'textbooks/124'],
  ['physical-geology', 'Physical Geology', ['Steven Earle'], 'Physics', '2016', 'CC BY 4.0', 'textbooks/240'],
  ['natural-resources-sustainability', 'Natural Resources Sustainability', ['Open Education Network contributors'], 'Engineering', '2020', 'CC BY-NC-SA 4.0', 'textbooks/301'],
];

function makeOtl([slug, title, authors, subject, year, license, path]) {
  return {
    id: `otl-${slug}`,
    provider: 'opentextbooklibrary',
    title,
    authors,
    description: null,
    coverUrl: null,
    publisher: 'Open Education Network (via Open Textbook Library)',
    year,
    language: 'English',
    subjects: [subject, 'textbook'],
    isbn: null,
    bookType: 'textbook',
    accessLevel: 'full',
    formats: ['PDF / EPUB via provider page'],
    readUrl: `${OTL}/${path}`,
    downloadUrl: null, // file URL is not publicly predictable — no invention
    attribution: 'Open Textbook Library, Open Education Network',
    license,
  };
}

export const curatedBooks = [
  ...openstaxBooks.map(makeOpenStax),
  ...otlBooks.map(makeOtl),
];

/** Match a free-text query against curated titles/authors/subjects. */
export function searchCurated(query, subject) {
  const q = (query || '').toLowerCase().trim();
  return curatedBooks.filter((b) => {
    if (subject && !b.subjects.some((s) => s.toLowerCase() === subject.toLowerCase())) return false;
    if (!q) return true;
    const haystack = `${b.title} ${b.authors.join(' ')} ${b.subjects.join(' ')} ${b.publisher}`.toLowerCase();
    return q.split(/\s+/).some((word) => haystack.includes(word));
  });
}

export function getCuratedById(id) {
  return curatedBooks.find((b) => b.id === id) || null;
}
