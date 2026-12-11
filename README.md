# ai

> Interactive dependency graph of machine learning and neural network concepts.
> TypeScript · vanilla-extract · Vite · GitHub Pages

## What it is

A page titled "Machine learning and neural networks, from first principles: dependency graph". It shows about 140 concepts as a graph, where each edge points from a concept to the ideas it depends on, either layered by dependency or laid out as a timeline. Entries link out to arXiv, DOI and Wikipedia sources.

Published at <https://mearman.github.io/ai/>.

## Getting started

Prerequisites: Node.js 22.12 or later and pnpm. Install with `pnpm install`, then `pnpm dev` serves the page with hot reload.

| Command | What it does |
| --- | --- |
| `pnpm typecheck` | Type-checks the project with `tsc` (strict). |
| `pnpm test` | Runs the Vitest suite. |
| `pnpm build` | Type-checks, then builds the site into `dist/`. |
| `pnpm commitlint` | Checks commit messages against the Conventional Commits types in `release.config.ts`. |
| `pnpm release` | Runs semantic-release, which tags the next version and creates a GitHub Release from the commits since the last tag. |
| `pnpm check:pwa [url]` | Checks Chromium's installability verdict and manifest parse, the service worker and its precache, the maskable icon's safe zone and the page at phone and desktop window sizes, then reloads offline and checks every card renders. Serves the build, or checks a deployed site given its URL. Needs the Playwright Chromium. |
| `pnpm check:live-pins [url]` | Opens a shared pin address on the published site (or `url`) in light and dark and checks the pins are drawn in the pin colour and listed. Not part of CI. |
| `pnpm check:live-card-pin [url]` | Zooms in on a card of the published site (or `url`) in light and dark, presses the pin button on its title bar and checks the card is pinned, listed and in the address and that the view did not move. Not part of CI. |
| `pnpm check:live-update [url] [--window minutes]` | Holds the published site (or `url`) open, waits for a new deploy, then does what a returning user does (the page becomes visible and regains focus) and checks the held page switches to the new build by itself, keeping the pins in the address. Needs a deploy to happen while it runs, so it is not part of CI. |
| `pnpm check:dark-reader` | Loads the real Dark Reader extension (a pinned release, checked by digest) into Chromium and checks that it darkens a control page and leaves this page alone. Takes a URL or `--local`, needs network access and is not part of CI. |
| `pnpm profile:zoom [query] [--url <site>] [--gpu] [--detail]` | Runs a zoom gesture of 120 wheel events on the built page (or a published one) under the browser's tracing and prints the layouts, their time, the other rendering work and the frames over 20 ms. `--gpu` uses the full browser with the machine's graphics instead of the headless shell's software drawing, which is the one to read for what a user sees. Not part of CI. |
| `pnpm icons` | Renders the PNG icons in `public/` from `assets/icon.svg`. |
| `pnpm golden:capture` | Records the rendered graph of a page into a JSON fixture (see below). |
| `pnpm fixtures:regenerate` | Rewrites `test/golden.json` and `test/layout-original.json` from the original renderer given the stored layout. Run it after the stored layout changes. |

`pnpm precompute-layout` searches for a layout and prints the data module (`node scripts/precompute-layout.ts > src/data/precomputed-layout.ts`, then `pnpm fixtures:regenerate`). `pnpm test:search` runs the layout-search tests, including the one that searches again with the options stored in the layout and requires exactly the stored layout; a full search is minutes of work, so it is a separate CI job and not part of `pnpm test`.

## Architecture

- `src/data/` holds the concepts, categories, prose, references, emergence years and the stored layout as typed modules.
- `src/graph/` builds the graph (order, depth, ancestors and descendants) from the data.
- `src/layout/` turns the graph and the stored layout into card positions and routed edge paths, with no DOM access. `src/layout/search/` is the search that produces the stored layout. The layout records the options it was searched with, so the same code and options give the same layout again.
- `src/visuals/` draws each concept's picture as SVG markup, and holds the colour tokens for the pictures.
- `src/app/` is the DOM: pan and zoom, cards, the maximised card, edge labels, the timeline, search and the area filter.
- The map is two layers inside one plane (`#plane`, which takes the pointer and the wheel and carries the zoom-level classes). The edges, the timeline and the edge hit areas are one svg that follows the camera by its own transform, because their strokes that must not scale with the zoom depend on that. The cards are in `#world`, an element with no size that follows the camera by one CSS transform the browser composites, and each card is its own svg root placed in the world by a CSS transform, with its pin button as a second svg root beside it. The browser lays out and paints a card apart from every other, so a zoom step does work for the cards that change and not for the whole drawing. `pnpm profile:zoom` counts that work.
- `src/styles/` is the vanilla-extract styling. Class names are generated, so TypeScript imports them; do not write class names as strings.

The stored layout is checked against the graph by a signature, and a mismatch throws instead of falling back to a search at load time.

## Conventions and checks

- `test/golden.json` records node positions, routed edge paths and the computed style of every card element in both colour schemes, taken from the original single-file page (commit 2961972) with the stored layout of this repository put in place of the one it shipped with, so the original renderer is the reference for the port (`scripts/original-page.ts` writes that page). The tests and `scripts/compare-golden.ts` compare the build against it. The original draws a card as a group placed by a transform attribute and this build draws it as an svg root placed by a CSS transform, so `scripts/lib/capture.ts` reads a card's root as the group it stands for (same tag and transform, without the size and box properties an svg root adds), and `test/capture-sensitivity.e2e.test.ts` shows the capture still tells a moved or restyled card from an untouched one. A difference is a bug in the code, never a reason to edit the fixture.
- The page is an installable PWA. `vite-plugin-pwa` precaches every built file (page, script, stylesheet, manifest and icons) and serves the page for navigations inside `/ai/`, so it opens offline once it has loaded. A page that stays open updates itself: it asks the service worker for a new deployment every hour and when it becomes visible, regains focus or comes back online (never more than once a minute), the new worker takes over at once, and the page then reloads onto the new version at a quiet moment, which is never during a gesture, an animation or an unsubmitted search edit, and at once when the page is hidden. The pins and selection are in the address and the camera and arrangement are kept for the reload, so the page comes back as it was. The version a page runs is in its `build-id` meta tag (the commit it was built from), which also makes every deployment change the precache. Edit `assets/icon.svg` and run `pnpm icons` to change the icons. To see which commit the published site was built from, read the build id: `curl -s https://mearman.github.io/ai/ | grep -o 'name="build-id" content="[0-9a-f]*"'`, and compare it with `git rev-parse origin/main`.
- Pins keep a card or an edge highlighted whatever is selected or dimmed. Pin the selected card or edge with the Pin button, pin any card or edge with Shift-click, toggle the focused card with `p`, or press the pin button at the right end of a card's title bar once the view is zoomed in past the cards level (the maximised card has one beside its heading); the Areas panel lists the pins and clears them. The pins are in the address, so a link shares them: `#pin=linalg,stats&edge=prob~stats` pins two cards and one edge (an edge is `from~to`), and `sel=<id>` adds the selected card. A bare `#<id>` still selects a card, and ids that do not exist are ignored. A pin or unpin is announced through a polite status region, a pinned card's accessible name ends with "pinned", and the Pin button keeps the name "Pin" with its pressed state saying which way it toggles. `test/a11y.e2e.test.ts` runs axe on the page in both colour schemes, snapshots the accessibility tree and drives the pins from a touch screen.
- The toolbar has an Auto, Light and Dark control. Auto follows the system setting and reacts when it changes; a choice is kept in `localStorage` and applied by `src/main.ts` before the page is built. The choice is the `data-theme` attribute on the root element, and the colour tokens in `src/styles` and `src/visuals` select on it, so Auto adds no script work to the styling. A small script in the document head, generated from the same storage key, attribute and palette by `scripts/lib/theme-bootstrap.ts`, applies a stored choice before the first frame is painted, so a choice that differs from the system setting does not flash the system theme.
- The page makes no network requests of its own and has no analytics or third-party scripts.
- `index.html` declares `darkreader-lock` and `color-scheme` meta tags so the Dark Reader extension leaves the page's own light and dark themes alone.
- `dist/` is never committed. CI builds the site and deploys it to GitHub Pages on a push to `main`.
- Commits use Conventional Commits. `release.config.ts` is the single list of accepted types and the release level each one triggers, and `commitlint.config.ts` reads it. A release makes only a tag and a GitHub Release: no commit is pushed back to `main`, and there is no changelog file. The `release` job in CI runs `pnpm release` on a push to `main` once the build has passed, with only the workflow's own token.
