/**
 * Build schema.org JSON-LD for every page in the catalogue.
 *
 * Emits, per handle:
 *   out/schema/<handle>.json   the raw JSON-LD graph, for programmatic use
 *   out/schema/<handle>.html   ready-to-paste <script type="application/ld+json"> blocks
 * and one combined out/schema/index.json.
 *
 * Inputs:
 *   config/catalog.json   page catalogue (see catalog.sample.json)
 *   out/faqs.json         Q&A pairs, produced by `npm run extract:faqs`
 *
 * FAQ rich results must match the FAQ text visible on the page, which is why the
 * Q&A is extracted from the rendered HTML rather than written by hand here. The
 * page stays the source of truth; this only reformats what is already on it.
 */
import fs from 'fs';
import path from 'path';
import { CONFIG, OUT } from './_paths.mjs';

const catalogPath = path.join(CONFIG, 'catalog.json');
if (!fs.existsSync(catalogPath)) {
  console.error('No config/catalog.json. Copy config/catalog.sample.json to config/catalog.json and edit it.');
  process.exit(1);
}

const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
const {
  siteUrl = '',
  assetBase = '',
  organization = {},
  currency = 'INR',
  pages = {},
} = catalog;

const faqsPath = path.join(OUT, 'faqs.json');
const faqs = fs.existsSync(faqsPath) ? JSON.parse(fs.readFileSync(faqsPath, 'utf8')) : {};
if (!Object.keys(faqs).length) {
  console.warn('No out/faqs.json — run `npm run extract:faqs` first. Emitting course schema only.');
}

const schemaDir = path.join(OUT, 'schema');
fs.mkdirSync(schemaDir, { recursive: true });

const url = (handle) => (siteUrl ? `${siteUrl.replace(/\/$/, '')}/${handle}` : `/${handle}`);
const script = (obj) =>
  `<script type="application/ld+json">\n${JSON.stringify(obj, null, 1)}\n</script>`;

// ---------------------------------------------------------------- Course
function courseNode(handle, c) {
  const node = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: c.name,
    description: c.description,
    url: url(handle),
  };
  if (c.image) node.image = assetBase + c.image;
  if (organization.name) {
    node.provider = {
      '@type': organization.type || 'Organization',
      name: organization.name,
      ...(organization.url ? { url: organization.url } : {}),
    };
  }
  if (c.duration) {
    // ISO 8601 duration. Schema.org ignores a human string like "4 weeks".
    node.timeRequired = c.duration;
    node.hasCourseInstance = {
      '@type': 'CourseInstance',
      courseMode: c.mode || 'online',
      courseWorkload: c.duration,
    };
  }
  if (c.price != null) {
    node.offers = {
      '@type': 'Offer',
      price: String(c.price),
      priceCurrency: c.currency || currency,
      availability: 'https://schema.org/InStock',
      url: url(handle),
    };
  }
  if (c.rating) {
    node.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: String(c.rating.value),
      reviewCount: String(c.rating.count),
    };
  }
  return node;
}

// ---------------------------------------------------------------- FAQPage
function faqNode(qa) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: qa.map((x) => ({
      '@type': 'Question',
      name: x.q,
      acceptedAnswer: { '@type': 'Answer', text: x.a },
    })),
  };
}

// ---------------------------------------------------------------- Breadcrumb
function breadcrumbNode(handle, c) {
  if (!siteUrl) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: c.name, item: url(handle) },
    ],
  };
}

// ---------------------------------------------------------------- emit
const index = {};
let faqPages = 0;
let qaTotal = 0;

for (const [handle, c] of Object.entries(pages)) {
  const nodes = [courseNode(handle, c)];

  const crumb = breadcrumbNode(handle, c);
  if (crumb) nodes.push(crumb);

  const qa = faqs[handle] || [];
  if (qa.length) {
    nodes.push(faqNode(qa));
    faqPages++;
    qaTotal += qa.length;
  }

  index[handle] = nodes;
  fs.writeFileSync(path.join(schemaDir, `${handle}.json`), JSON.stringify(nodes, null, 1));
  fs.writeFileSync(
    path.join(schemaDir, `${handle}.html`),
    `<!-- Structured data for ${handle}. Paste inside <head>. Generated — do not edit by hand. -->\n` +
      nodes.map(script).join('\n') + '\n'
  );
}

fs.writeFileSync(path.join(schemaDir, 'index.json'), JSON.stringify(index, null, 1));

const withImage = Object.values(pages).filter((c) => c.image).length;
const noImage = Object.entries(pages).filter(([, c]) => !c.image).map(([h]) => h);
console.log(`pages written       : ${Object.keys(pages).length} -> out/schema/`);
console.log(`with FAQPage        : ${faqPages} (${qaTotal} Q&A pairs)`);
console.log(`with og:image asset : ${withImage}`);
console.log(`missing image       : ${noImage.join(', ') || 'none'}`);
