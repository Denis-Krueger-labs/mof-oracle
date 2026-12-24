# MOF ORACLE 418 · Night Sky

> export LAMP=friend

A tiny pixel-art moth collecting game. The whole page is the mothkeeper's cottage: up to five moths visit the window at a time, arriving and leaving on their own (see [docs/COTTAGE.md](docs/COTTAGE.md)). Collect 40 real moth species and discover 80 sourced facts (one moth biology fact and one computing/security fact per species). The rarity tiers and original illustrations are purely a game mechanic, not conservation status or field-identification material.

## Develop locally

Requires Node.js 20.19+ or 22.12+ and npm.

```bash
npm ci
npm run dev
```

Open the development URL printed by Vite.

```bash
npm test          # game/data, canvas render and React interaction tests
npm run typecheck # strict TypeScript
npm run build    # typecheck + production bundle
npm run preview  # local production preview
```

## GitHub Pages

1. Create a GitHub repository and copy this project's contents into its root.
2. Commit and push to `main`.
3. In repository **Settings → Pages**, choose **GitHub Actions** as the source.
4. The included Pages workflow tests and builds the app, uploads `dist/`, and publishes it. Check the Actions tab for the deployment URL.

Vite uses a relative base path, so the build works under a GitHub project URL such as `https://<user>.github.io/<repo>/`, at a root domain, or behind a static web server. No keys, API, backend or database are needed. To use another host, publish only `dist/` after building.

Collection progress lives in localStorage. Browser data is isolated by origin; a new hosting domain starts a separate collection. The old save format is compatible on the same origin. Once loaded, the game has no network-dependent gameplay; reloading the hosted page without internet depends on the browser cache. Source links require internet.

The scene is responsive: portrait screens retain the original 360 × 480 sky, while wide screens use a genuine 900 × 480 panorama, with layout-aware touch/mouse hitboxes and responsive fact/journal dialogs.

## Custom 404 / tiny secret

The production build adds a self-contained `dist/404.html` automatically. GitHub Pages serves it for missing paths, including nested ones. The page has a working return link: the workflow passes the configured Pages base path into the 404 build. For a manually hosted project subdirectory, use the `MOF_PAGES_BASE_PATH` environment variable when building (root/custom domains use `/`).

Open `/404.html` while running Vite locally to preview the design. Run `npm run test:404` after building to exercise the generated standalone error page. There may be something hiding in a star. 👀 The interactive case-file viewer takes inspiration from the Portfolio focus terminal: try `ls`, `cat readme.txt`, and the other virtual notes. The little terminal is a finite fictional game, not a shell or real security scanner; it never runs commands, connects to a target, or accesses the network.

## Project structure

- `src/data/species.json` — 40 species, source references, palette/profile metadata and 80 fact entries.
- `src/data/species.ts` — typed catalogue and lookup.
- `src/game/sky.ts` — deterministic weighted drawing, hit-testing, unique collection and local save utilities.
- `src/game/layout.ts` — portrait/landscape scene geometry and screen-to-world coordinates.
- `src/game/renderer.ts` — canvas sky, species silhouettes and wing patterns, cached animation frames, constellation.
- `src/components/` — React canvas integration, fact tabs, and journal.
- `src/not-found/` — custom 404, local scripted Easter egg and its styles.
- `scripts/build-404.mjs` — bundles the 404 into a single path-independent HTML file.
- `src/App.tsx` — game state, dialog flows and shell.
- `src/styles.css` — original dark violet/pixel-night aesthetic.
- `tests/` — game and catalogue tests plus React integration tests.
- `.github/workflows/pages.yml` — build and deployment workflow.

## Rarity

| Tier | Base weight |
|---|---:|
| Common | 54% |
| Uncommon | 30% |
| Rare | 12% |
| Ultra rare | 3.8% |
| Legendary | 0.2% |

Each visit selects five distinct moths. A rarity is chosen by its weight, then an unselected species in that tier is chosen uniformly. If a tier is exhausted during a visit (e.g. the sole legendary Comet moth was chosen), the remaining weights are normalised. Previously collected species may appear on later visits, but discoveries remain unique in the journal. Nothing costs money or tokens.

## Credits and sources

The artwork is original procedural pixel art inspired by real species' markings, not photographs or scientific identification plates. Each species links to its reference and each fact has source attribution. The original glow-in-the-dark sticker art is by Jacky and is **not included** in this project. External links point to museums, researchers, technical standards and other original sources.
