# UniLiba — Progress

## Phase 1: Foundation & Homepage
- [x] Project scaffolding (React 19 + Vite, Zustand, React Router, Lucide React)
- [x] AGENTS.md (requirements & design rules)
- [x] PROGRESS.md
- [x] Removed default Vite demo UI
- [x] Folder structure (components, pages, layouts, services, stores, hooks, styles, utils)
- [x] Design tokens, global styles, light/dark/system theme with localStorage persistence
- [x] Routing for all 10 routes
- [x] Responsive desktop nav + mobile bottom nav
- [x] Reusable components (Button, BookCard, SearchBar, SectionHeading, Skeleton, EmptyState)
- [x] Sample data (src/services/sampleData.js)
- [x] Homepage (branding, hero, search, categories, featured textbooks, popular literature, continue reading, footer)
- [x] Placeholder pages for remaining routes
- [x] Lint & production build pass

## Phase 2: Catalogue, Reader Shell & Library
- [x] Explore: grid/list views, search (title/author/subject), filters (category, type, availability, format, language), sorting, Load More, desktop sidebar + mobile drawer
- [x] Categories: academic vs general reading groups; category links open Explore with filter
- [x] Book Details: metadata (publisher, language, formats, availability), Start Reading / Save / Download / Cite, TOC, related books
- [x] Reader shell: TOC drawer, reading theme toggle, progress bar, format toolbar placeholder (no rendering engine)
- [x] My Library: Continue Reading / Saved / History tabs, progress indicators, removal actions, Downloads shortcut; Zustand persist
- [x] Downloads: storage summary, sample entries, empty state (no download engine)
- [x] Settings: theme (preserved), reading font/size/spacing, low-data mode, local storage clear
- [x] About: mission, privacy approach, open-access acknowledgements
- [x] Mobile bottom nav reduced to Home, Explore, My Library, Settings
- [x] Lint & production build pass

## Phase 3.1: Real book provider integration
- [x] Provider validation: Gutendex (works, CORS-enabled, very slow at times), Open Library (works, CORS-enabled), Open Textbook Library (no public API — excluded)
- [x] Provider adapters in src/services/providers/ (gutendex, openLibrary) normalizing to a unified book model (id, provider, title, authors, description, coverUrl, publisher, year, language, subjects, isbn, bookType, accessLevel, formats, readUrl, downloadUrl, attribution, license)
- [x] Unified catalogue service: parallel provider search, normalization, conservative dedupe (title + author surname), pagination, cancellation, timeouts, in-memory cache, partial results with per-provider errors
- [x] Homepage: live featured open-access + literature sections, real categories linking to Explore filters
- [x] Explore/Search: live search with subject filter, client-side availability/type filters, sorting, Load More, skeleton loading, partial-failure notice with retry
- [x] Book Details: refresh-safe via getBook(providerId), metadata (publisher/language/ISBN/licence/source), access badge, actions only when genuinely supported (full/preview read links, download link only when a real file exists)
- [x] Categories: live open-access result counts per discipline
- [x] Library: saved books resolved from catalogue cache (stale entries shown with removal), demo history/downloads removed; bookmarks & preferences preserved
- [x] Reader: shell only, links to authorized external full text; honest Phase 4 notice
- [x] AccessBadge component distinguishing Full book / Preview / Metadata only
- [x] Lint & production build pass
- [ ] Phase 4 — reading engine (EPUB/PDF rendering)

## Phase 3.2: Academic coverage & provider reliability
- [x] Validation: DOAB REST API and OAPEN REST API block non-whitelisted IPs ("Your address is not allowed to access this API") — not integrable from a browser; OpenStax has no public API (Wagtail CMS endpoints are internal, /apps/cms/api paths 404); Project Gutenberg offers an official OPDS search feed but its entries link to subsection navigation without acquisition links, so it adds nothing over Gutendex
- [x] Curated local catalogue (src/services/providers/curatedCatalogue.js): 49 verified open-access academic textbooks with official OpenStax (openstax.org/details/books/<slug>, verified 200 after redirect) and Open Textbook Library (open.umn.edu/opentextbooks/textbooks/<id>, all 200; one dead 404 entry removed) links
- [x] Subjects covered: Computer Science, Mathematics (7), Physics, Chemistry (3), Biology (3), Engineering, Economics (4), Business (4), Social Sciences (4), Medicine & Health (2), History (3)
- [x] Integrated into unified catalogue service as instant, network-free priority source; full-text academic books prioritized in result ordering
- [x] "Full books only" checkbox filter on Explore; academic categories link with full=1
- [x] Access classification review: Gutendex books labelled public domain (correct worldwide for these works); OTL lending models not misrepresented; formats only listed when the provider documents them; no invented metadata
- [x] Gutendex reliability: 25s timeout, no automatic retries, slow/stalled Gutendex never blocks curated + Open Library results from displaying
- [x] Lint & production build pass

## Phase 4: Universal reading engine
- [x] Approved deps installed & compatibility verified: pdfjs-dist 6.5.438, epubjs 0.3.93, dompurify 3.5.2 (React 19.3 / Vite 8.4, no conflicts)
- [x] Format detection from verified metadata + URL patterns (services/readers/formatDetection.js); details pages are never assumed to be documents
- [x] PDF reader: Vite-configured worker (?url import), single-page canvas rendering (memory-controlled, disableAutoFetch), prev/next, page selector, zoom, fit-to-width, outline TOC with destination resolution, loading/error/cancellation states
- [x] EPUB reader: epub.js rendition with allowScriptedContent:false, TOC, font size + line spacing + light/sepia/dark themes, location save/restore, instance cleanup on unmount
- [x] HTML/plain-text reader: DOMPurify sanitization (scripts/iframes/handlers stripped), text/plain paragraph extraction, scroll-position save/restore, low-data image suppression
- [x] External fallback: "Open Official Reader" action with honest explanation; no progress fabricated for external sessions
- [x] Library store: real progress percent, typed positions (page/location/percent), completion status, history on internal reads only — all persisted (localStorage)
- [x] Reader UI: fullscreen layout, responsive toolbar, per-format controls, TOC/settings drawer, three reading themes; heavy engines code-split (PDF 447 kB, EPUB 341 kB, HTML 35 kB chunks, loaded on demand)
- [x] Book Details: format-aware "Read here (PDF/EPUB/HTML)" vs "Read at source" actions
- [x] Cleanup: PDF document destroy + render task cancel, epub.js rendition/book destroy, host DOM clear, AbortControllers on all fetches
- [x] Lint & build pass
- [x] Verified against real books: Gutendex EPUB (200, application/epub+zip), PDF (200, application/pdf), HTML (200, text/html), plain text (200, text/plain) — all direct gutenberg.org URLs; OpenStax HTML readable; Archive.org scan accessible
- [ ] Remaining limitation: Gutendex metadata API intermittently unreachable (25s timeout, graceful degradation — books still listed via Open Library + curated); some Archive.org scans block cross-origin embedding (falls back to external reader); browser CORS limits HTML rendering to permissive hosts

## Phase 5: Offline downloads & browser reader verification
- [x] Download service (src/services/offline/downloadService.js): IndexedDB database `uniliba-offline` (stores: files, meta), Blob storage streamed from fetch responses (files never fully loaded into memory)
- [x] Content-type validation before saving; empty/truncated blobs rejected; incomplete/failed downloads never marked complete
- [x] Progress (determinate when Content-Length known, indeterminate otherwise), cancellation via AbortController, manual retry, duplicate prevention, quota pre-check via navigator.storage.estimate(), persistent-storage request (best effort)
- [x] Downloads page: real download list with per-item size/date/provider, total UniLiba usage vs origin quota, delete, retry links, empty state; only touches uniliba-* keys/databases
- [x] Book Details: "Download for offline" wired to the service with inline progress/cancel/error/retry; download links only for genuinely downloadable formats
- [x] Reader: resolves downloaded blobs to object URLs (revoked on unmount), reads fully offline; progress/bookmarks/completion work for downloaded books
- [x] Service worker (public/uniliba-sw.js, registered production-only, scope /): app shell cached on install, lazy reader chunks runtime-cached (stale-while-revalidate), old uniliba-* caches cleaned on activate, cross-origin provider traffic untouched, offline SPA fallback to cached shell
- [x] Offline search limitation communicated honestly (no API caching in the SW)
- [x] Lint & production build pass
- [ ] Manual browser verification checklist (below) — to be executed by the user

## Next phases
- [ ] Real book detail page content
- [ ] Search & filtering logic
- [ ] Reading engine (future phase)
- [ ] Replace sample data with real sources

## Bugfix: catalogue endless-loading (2026-12-24)
- [x] `catalogueService.searchCatalogue` no longer awaits `Promise.all` — returns curated books synchronously; each provider reports via `onProviderDone` and results merge progressively; per-provider results cached
- [x] `runProvider` distinguishes user cancellation (caller signal aborted) from provider-internal timeouts (treated as partial failure, not endless loading)
- [x] `useCatalogue` sets curated books immediately, merges provider results as they arrive, guards stale/cancelled requests, and always terminates loading when pending providers reach zero
- [x] `HomePage` featured section populated directly from local curated catalogue (`getFeaturedTextbooks(8)`) — instant, works offline
- [x] `BookCatalogue` shows skeletons only when loading with no results; view defaults to grid
- [x] Lint & production build pass

## Bugfix: Book Details regression from progressive catalogue API (2026-12-24)
- [x] `BookDetailPage` no longer chains `.then/.catch` on the now-synchronous `searchCatalogue`; related books use the `onProviderDone` progressive contract
- [x] Curated related books render immediately; external related results merge progressively (deduped, capped at 4)
- [x] Related-book loading is fully isolated from the main `getBook` lookup — provider failures never affect the loaded book
- [x] New `error` state distinguishes temporary network failures (with Try Again) from genuine `missing` records
- [x] Related requests cancelled via `AbortController` on navigation/book switch; stale responses ignored
- [x] Audited all `searchCatalogue` consumers (`useCatalogue`, `BookDetailPage`) — no other Promise-based usage remains; fixed `pending` TDZ bug in `loadMore`
- [x] Lint & production build pass

## Phase 6.1: Internal book reading integration (2026-12-24)
- [x] Audit: books showed "Read at source" because OpenStax/OTL entries carried publisher landing pages, not file URLs
- [x] OpenStax: official CMS API (openstax.org/apps/cms/api/v2/pages/30/) provides verified direct PDF URLs (assets.openstax.org, HTTP 200, application/pdf, Access-Control-Allow-Origin: *); all 41 PDF + cover URLs verified (scripts/verify-curated-urls.ps1)
- [x] Curated catalogue now 52 textbooks, 41 internally readable (direct PDF), all with real OpenStax cover art; OTL entries stay external (no public file API — no fabricated URLs)
- [x] formatDetection: added isInternallyReadable/canDownloadOffline + CORS_OK_HOSTS whitelist (gutenberg.org, assets.openstax.org)
- [x] catalogueService.prioritize ranks internally readable books first; featured textbooks prefer readable ones
- [x] BookDetailPage: "Read in UniLiba (FORMAT)" primary action; "Read at source"/"Source page" as fallback only; download button gated on CORS-verified hosts
- [x] AccessBadge/BookCard show "Readable in UniLiba" badge for internally readable books
- [x] Explore: "Readable in UniLiba" toolbar checkbox + availability filter option (?readable=1, availability=internal)
- [x] Reader/offline: existing readers + IndexedDB download system reused unchanged; downloaded files open offline
- [x] Automated checks: scripts/verify-readable.mjs — 10/10 PASS; lint & production build pass
- [ ] Known limitations: OTL has no public file API (external reading only); Open Library borrow/preview items not downloadable (CORS/licence); Gutendex metadata API intermittently slow (25s timeout, graceful degradation); large OpenStax PDFs (~50 MB) take time to download for offline

## Phase 6.2: Reader engine fixes (2026-12-24)
### Root causes found
- PDF white screen: inline `onProgress` prop (new identity each parent render) inside the page-render effect dependency list → render loop → PDF.js "Cannot use the same canvas during multiple render() operations" → permanently blank canvas. Zoom math also double-applied scale factors.
- EPUB blank screen: ReaderPage lazy-import used `{ default: m.EpubReader }` but EpubReader IS the default export → component was `undefined` → nothing rendered. `rendition.display()` was never awaited either.
- Reader hang: provider detail endpoints (`getBook`) still mapped internal timeouts to `AbortError`, which the UI treated as benign cancellation → endless "Loading…".
### Fixes
- PdfReader: serialized render chain (exclusive canvas use), `onProgress` via ref + fire-once-per-page, corrected zoom/fit-width/DPR sizing, canvas resize before render, document load % progress bar, page-render error with retry, doc load error with retry, cancellation-safe destroy.
- pdfEngine: non-blocking outline delivery via `onOutline` (first page renders without waiting for TOC metadata), download progress via `task.onProgress`.
- EpubReader: host mounted before `renderTo`, `display()` awaited with error handling, TOC independent of render, StrictMode-safe teardown, retry button.
- ReaderPage: fixed lazy import to default export, added ReaderErrorBoundary (crash → message + Try again, never blank), `handleProgress` memoized (stable identity), stale offline blob URLs dropped on book switch, transient failures → retryable error state (not "not found").
- Providers: internal timeouts now throw `TimeoutError` (not AbortError) in gutendex/openLibrary fetchJson + getBook path.
### Verification
- Lint + production build pass.
- Browser (Chromium, headless): OpenStax Calculus Volume 1 — canvas contains real rendered page content (pixel-sampled: non-blank), 769 pages detected, next-page navigation works and re-renders page 2 content; screenshot visually confirms cover page.
- EPUB/HTML browser test blocked during the run: Gutendex was intermittently serving responses WITHOUT CORS headers (server-side issue on gutendex.com; curl succeeds, browsers block). The new retryable error state handled it gracefully (no hang). Needs a retest when Gutendex stabilizes — both books verified reachable (EPUB 200 application/epub+zip, HTML 200, TXT 200).
- Gutendex CORS flakiness is a provider-side risk: catalogued as outstanding issue.

## Bugfix: PDF reading position restoration (2026-12-24)
- Root cause: PdfReader called `onProgress(page, numPages)` (e.g. `(5, 769)`), but ReaderPage's `handleProgress(percent, extra)` interpreted the 2nd argument as the position and saved `{ type: 'page', page: 769 }` — the TOTAL page count. Reopening resumed at the last page.
- Fix: new contract `onProgress(percent, positionInfo)` — percent = currentPage/totalPages×100 computed in PdfReader; positionInfo is `{ page }` (current page only). ReaderPage persists the current page; total is optional metadata.
- Completion marked only at percent >= 100 (final page).
- Invalid legacy positions clamped to the real page count once the document loads.
- Each book keeps its own independent position (`positions[bookId]`), unchanged.
- Regression test (headless browser): open 769-page Calculus Vol. 1 → navigate to page 5 → verify localStorage `{page: 5, percent: 1}` → reload → resumes at page 5. PASS.
- Lint & production build pass.

## Phase 7: Final production cleanup (2026-12-24)
### Development references removed
- Footer: replaced "university project demonstration. All content is sample data." with a user-facing line crediting open-access sources.
- 404 page: removed "planned for a later phase" / "Coming soon" wording; now a plain "Nothing here" empty state.
- Book Details citation box: "Demo citation format" → "Suggested citation" (verification hint retained).
- About page: replaced planned-phases/sample-data content with professional content (mission, capabilities, open-access sourcing with attribution, local-only privacy, version 1.0.0). No unsupported feature claims.
- Internal `Phase X` code comments preserved (not user-facing).

### Minor corrections
- PDF premature completion fixed: progress used `Math.round(page/total×100)`, so page 768/769 (99.87%) displayed and persisted as 100% and marked the book complete. Now floored, with 100% only when the final page is genuinely rendered.
- Favicon: `public/favicon.svg` existed but was never linked — added `<link rel="icon">` plus `theme-color` and a fuller meta description in `index.html`.
- No `console.log/debug/info` found in source; error handling (reader error states, retries, provider failure notices) untouched.
- Navigation audit: header (5), mobile bottom nav (4), footer (7), CTA links — all targets are defined routes; `*` catch-all handles unknown paths.

### Deployment preparation (Netlify)
- `netlify.toml` added: build `npm run build`, publish `dist`, SPA redirect (`/*` → `/index.html` 200), service worker excluded from the redirect with `no-cache` headers (index.html also no-cache so updates are picked up).
- `public/_redirects` added as a fallback for CLI/manual drag-and-drop deploys.
- Service worker: static-cache version bump mechanism (uniliba-static-v2) + activate-time cleanup + `skipWaiting`/`clients.claim`; registration reloads the tab once via `controllerchange` (sessionStorage-guarded) so users are never stuck on a stale version. Production-only registration confirmed (`import.meta.env.PROD`).
- Build verified: `pdf.worker.min-*.mjs` emitted into `dist/assets/` (PDF.js worker included); favicon, icons, `uniliba-sw.js` and `_redirects` present in `dist/`.
- No secrets or credentials in the repository (no API keys required — all sources are public, keyless APIs).

### Verification status
- Lint: PASS. Production build: PASS.
- PDF reading (manual, prior phases): verified. Reading position restoration regression script: PASS (resumes page 5 of 769).
- EPUB and HTML browser rendering: NOT verified — blocked by intermittent Gutendex CORS failures (provider-side). Not claimed as verified.
- Not committed, pushed or deployed — deployment handled by the user.
