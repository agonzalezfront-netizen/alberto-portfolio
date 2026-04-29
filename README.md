# Alberto González — Personal Portfolio

Bilingual (EN/ES) personal portfolio site. Built with Astro + MDX. Deployable as static.

## Local development

```bash
npm install
npm run dev
```

Open `http://localhost:4321/en/` (or `/es/`).

## Build

```bash
npm run build
```

Output: `dist/` (static site, deploy anywhere).

## Tests

```bash
npm test          # unit (Vitest)
npm run test:e2e  # e2e (Playwright)
```

## Adding a new project (Building now section)

1. Create `src/content/projects/<slug>.mdx` with required frontmatter (see `src/content.config.ts` schema).
2. Add cover image to `public/projects/<slug>/cover.png` (1600×900) or use SVG placeholder.
3. Build will pick it up automatically; ordering follows the `weight` field (lower = first).

## Adding a new case study (Selected work section)

1. Create `src/content/work/<slug>.mdx`.
2. Add images to `public/work/<slug>/{cover.svg, 01.svg, 02.svg, ...}`.
3. Reference each image in the MDX `blocks` array with caption + narrative.

## i18n

Strings live in `src/i18n/{en,es}.json`. Helper: `getString(locale, key)`.

## Hosting

Currently local-only. When deploying, decide host (GitHub Pages with custom domain, cPanel, Vercel) and update `astro.config.mjs` `site` accordingly.
