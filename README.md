# HEXGUARD

Source code for [hexguard.net](https://hexguard.net), the website of HexGuard Security (OPC) Private Limited: the company behind [HWDOJO](https://hwdojo.com), working on hardware security education and research.

Brand assets and design tokens live in [hexguard-brand](https://github.com/HexGuard-Security/hexguard-brand).

## Develop

Requires Node 26 and pnpm 12 (or run `npx pnpm@12` in place of `pnpm`).

```bash
pnpm install
pnpm dev      # http://localhost:4321
pnpm test     # builds the site, then checks the built HTML
```

The site is static [Astro](https://astro.build): pages in `src/pages`, shared layout in `src/layouts`, components in `src/components`, and editable data in `src/data`:

| File | What it holds |
|---|---|
| `src/data/site.ts` | Legal name, CIN, address, contact emails, social links |
| `src/data/arsenal.ts` | Research tools. **Mirrors [hwdojo.com/arsenal](https://hwdojo.com/arsenal)**: update it when that page changes. |
| `src/data/team.ts` | Team members, alphabetical by first name |

## Tests

`pnpm test` fails the build if any page:

- offers assessment services (pentest, VAPT, consultation and similar words);
- shows a CIN other than `U62011KA2025OPC196911`;
- contains a script, or loads anything from another site;
- links internally to a page that doesn't exist.

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`, which tests, builds, and publishes `dist/` to GitHub Pages. `public/CNAME` keeps the custom domain `hexguard.net`.

## Brand assets

Logos, favicons and the social image were copied from `hexguard-brand` and `hwdojo-brand`. They're trademarks, published for reference only: see the brand repos' licences.
