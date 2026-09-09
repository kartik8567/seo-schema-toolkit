# SEO Schema Toolkit

Six small Node scripts that audit metadata and structured data across a set of
landing pages, then generate the schema.org JSON-LD those pages are missing.
Zero dependencies, Node 18+.

Works on any saved HTML — static sites, a rendered SPA, or pages pulled from a
CMS. The tools read local files and write to `out/`; nothing talks to a live host.

`Node.js` · `schema.org` · `JSON-LD` · `zero dependencies`

---

## Why this exists

Google's FAQ rich results have a rule that makes hand-written JSON-LD a liability:
**the markup must match the FAQ text visible on the page.** Edit an answer in the
page, forget to edit the schema, and the markup is now wrong — silently, until a
Search Console warning weeks later.

So the FAQ schema here is never written by hand. It is *extracted from the
rendered page* and regenerated. The page stays the source of truth, and
regenerating is cheap enough to do on every content change.

## The pipeline

```
   your rendered pages
        │  save each one to live/<slug>.html
        ▼
  ┌──────────────┐
  │  npm run     │  audit      → out/audit.json + a comparison table
  │              │  headings   → rendered <title> vs every <h1>
  │              │  scan:faqs  → find question-like blocks in any markup
  └──────────────┘
        │  extract:faqs  → out/faqs.json   (Q&A lifted from the page)
        ▼
  config/catalog.json  +  out/faqs.json
        │  gen:schema
        ▼
  out/schema/<slug>.json   the JSON-LD graph
  out/schema/<slug>.html   ready-to-paste <script type="application/ld+json">
  out/schema/index.json    everything, keyed by slug
```

Each page gets a `Course` node, a `BreadcrumbList`, and a `FAQPage` when the
extractor found Q&A on it.

## Try it

Two sample pages ship with the repo, so the whole chain runs with no site:

```bash
cp examples/live/*.html live/
cp config/handles.sample.txt  config/handles.txt
cp config/catalog.sample.json config/catalog.json

npm run audit          # the audit table + aggregates
npm run extract:faqs   # pull Q&A out of the pages -> out/faqs.json
npm run gen:schema     # -> out/schema/
```

## The scripts

| Script | What it does |
|---|---|
| `npm run audit` | Per page: title/description lengths, canonical, `og:image`, H1 count, H2/H3 counts, word count, internal links, images missing `alt`, and every `@type` found in `ld+json`. Writes `out/audit.json` and prints a table plus aggregates — how many pages carry `Course`, how many titles exceed 60 chars, how many are thin. |
| `npm run headings` | Rendered `<title>` against every `<h1>`. Catches templates that inject a second H1. Takes an optional page limit. |
| `npm run scan:faqs` | Finds question-like content whatever the markup — `<summary>`, or anything with a `faq`/`question`/`accordion` class. Run it before `extract:faqs` to see what a template actually emits. |
| `npm run extract:faqs` | Lifts Q&A pairs out of `<details class="faq">` inside the FAQ section into `out/faqs.json`, entity-decoded and tag-stripped. |
| `npm run extract:schema -- <slug>` | Dumps the `ld+json` already on one page, walking nested objects, so you can see what exists before adding to it. |
| `npm run gen:schema` | Builds `Course` + `BreadcrumbList` + `FAQPage` JSON-LD from `config/catalog.json` and `out/faqs.json`. |

## Configuration

`config/handles.txt` — one page slug per line, `#` for comments. Every script
reads this; the audit expects matching HTML at `live/<slug>.html`.

`config/catalog.json` — copy `catalog.sample.json` and edit:

| Key | Meaning |
|---|---|
| `siteUrl` | Base URL, used to build canonical `url` and breadcrumbs |
| `assetBase` | Prefix for `image`, so per-page paths stay short |
| `organization` | `provider` block — `type`, `name`, `url` |
| `currency` | Default `priceCurrency`, overridable per page |
| `pages.<slug>` | `name`, `description`, `price`, `duration`, `mode`, `image`, optional `rating` |

Both real config files and `live/*.html` are gitignored — only the `*.sample.*`
templates are tracked, so a live catalogue never lands in git.

## Notes

- **Nothing writes to a live site.** Every script reads local HTML and writes to
  `out/`. Installing the generated block is a deliberate, manual step.
- **`P4W`, not "4 weeks".** `timeRequired` and `courseWorkload` want an ISO 8601
  duration; a human-readable string is silently ignored.
- **The audit is regex-based, not a DOM parse.** A deliberate trade for zero
  dependencies against saved HTML — and it is why `scan:faqs` exists, to confirm
  what a template emits before trusting an extraction.
- **Prices are emitted as strings.** `Offer.price` as a bare number trips
  validation in some consumers; a string is accepted everywhere.

## Licence

MIT — see [LICENSE](LICENSE).
