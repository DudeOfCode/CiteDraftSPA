# CiteCraft Offline — React SPA

A single-page application built with **React 18 + Vite** that reproduces every feature of the CiteCraft Offline Android app, running entirely in the browser. No backend, no login, no CDN, no network calls. Package name for optional native wrapping: `com.citecraft.offline`.

## Run it

**Production build (already inside `dist/`)**

The app is an ES-module bundle, so browsers require it to be served over HTTP rather than opened as a `file://` document. From the project root:

```bash
python3 -m http.server 4173 --directory dist
# then open http://localhost:4173
```

Any static host works (Netlify, GitHub Pages, nginx, S3). Because `base` is `./`, the bundle also runs from a sub-folder.

**Development**

```bash
npm ci
npm run dev      # http://127.0.0.1:5173
npm run build    # rebuild dist/
npm test         # 14 citation-engine tests
```

Requirements: Node.js 20+ and npm.

## Feature parity with CiteCraft Offline

| Capability | Where |
| --- | --- |
| Heuristic detection of APA, Harvard, MLA, Chicago, IEEE, Vancouver with confidence score | `src/engine.js` → `detectCitationStyle` |
| Manual source-style override | Source style selector |
| Live debounced parsing plus explicit Identify and convert | `App.jsx` effects, Ctrl/Cmd + Enter |
| Single reference and mixed-batch bibliographies, all six sample presets | `PRESETS`, `splitInputIntoEntries` |
| Seven output formats, including both Chicago variants | `FORMAT_LABELS`, `formatCitation` |
| Single-style and all-styles views, italics, hanging indents, rule notes | `OutputPanel`, `CitationRow` |
| Extracted metadata chips, source-type badge, parsed-reference count | `InputPanel` |
| Field inspector: reference switch, source type, authors, year, title, container, place, edition, volume, issue, pages, DOI/URL | `Inspector.jsx` |
| Immediate refresh of every format on edit; reparse to discard edits | `App.updateActive`, `App.reparse` |
| Copy one or copy all as plain text, Markdown or HTML markup | `services/clipboard.js` |
| TXT and BibTeX export | `services/download.js` |
| Light/dark theme, responsive layout | `styles.css` |
| Inputs, edits, view settings and theme restored on reload | `services/storage.js` |
| Offline after first load, installable as a PWA | `public/sw.js`, `manifest.webmanifest` |

Browser-native replacements for the Android plugins: Capacitor Preferences → `localStorage`, Capacitor Clipboard → Clipboard API with `execCommand` fallback, Capacitor Filesystem/Share → `Blob` download.

## Hosting on GitHub Pages

The app is a purely static bundle, so GitHub Pages can serve it directly. The repository already contains `.github/workflows/deploy-pages.yml`, `public/.nojekyll`, and a relative Vite `base`, so it works at `https://<user>.github.io/<repo>/` without changing any paths.

1. Create a repository and put **this folder's contents at the repository root** (`package.json`, `src/`, `public/`, `index.html`, `.github/`). The workflow runs `npm ci` at the root, so a nested folder would need `working-directory` adjustments.
2. Push to `main` (or run the workflow manually from the Actions tab).
3. In the repository, open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
4. Wait for the green deployment, then open the printed URL, e.g. `https://yourname.github.io/citecraft/`.

The workflow installs dependencies, runs the 14 engine tests, builds, and publishes `dist/` via the official Pages actions. GitHub supplies HTTPS, which the service worker needs, so the installed app keeps working offline after the first visit.

Notes and limits: Pages on free plans requires a **public** repository (private-repo Pages needs GitHub Pro or higher). Pages only serves static files, so there is no server side, no custom response headers (for example a strict CSP must be added with a `<meta>` tag or another host), and updates may be delayed by the cache. When you ship a new version, bump the `CACHE` constant in `public/sw.js` (currently `citecraft-v1`) so returning visitors receive the new bundle.

## Design notes

- **Single page, no router.** All state lives in one React tree; no navigation, no history API.
- **Pure engine.** `engine.js` (string/style helpers, author parsing, detection) and `citation.js`/`formatters.js` (records, seven formatters, BibTeX) have no DOM or React dependency, which is why they are unit-tested directly with `node --test`.
- **Rendering safety.** Citations render as structured text and `<em>` nodes, so React escapes all parsed text. The HTML copy mode returns escaped markup as a string (same behaviour as the supplied app) and never injects it into the page.
- **No inline script or event handlers in shipped markup.** `index.html` loads a module bundle; no CDN fonts or analytics.
- **Offline-first.** The service worker precaches the shell and runtime-caches hashed assets; the UI still works with the network disabled.

## Accuracy caveat

The parser and formatters are the heuristics from the original tool. They can misread years embedded in titles, abbreviated initials and book/report metadata. Nothing is fetched or invented: no DOI lookup, no author completion. Review the inspector and your institution's requirements before submission.

## Verification performed

- 14/14 engine tests pass (detection for all six styles, 7-format rendering, batch splitting, metadata extraction, live editing, numeric prefixes, HTML escaping, author round-trip, BibTeX type mapping).
- Browser run at 390 px and 1366 px: mixed batch → 3 references, all-styles → 21 rows, inspector edit updates output, reparse restores it, clipboard copy, `.bib` download, theme + session restore, and a full offline reload served by the service worker.
- No console errors, page exceptions or third-party requests during the run.
- Not tested in Safari/Firefox or on a physical phone; clipboard availability varies by browser and secure context.
