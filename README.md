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
| `src/data/site.ts` | Legal name, CIN, address, contact emails, social links, default social image and its description |
| `src/data/arsenal.ts` | Research tools. **Mirrors [hwdojo.com/arsenal](https://hwdojo.com/arsenal)**: update it when that page changes. |
| `src/data/events.ts` | Start time of Black Hat Asia 2027, for the "Upcoming" tags on Contact, Farsight and Adlin's page. The home page keeps its own copy in `src/components/Talks.astro`; a test checks they match. |
| `src/data/team.ts` | Team members, alphabetical by first name |
| `src/data/research.ts` | Research page details: SHURIKEN and the practice targets (**mirror hwdojo.com/arsenal**), and the open-source projects (from their GitHub READMEs) |
| `src/data/starter-pack.ts` | Sections and chapters listed on the Hardware Hacking Starter Pack page, taken from [its repo](https://github.com/seedon198/Hardware-Hacking-Starter-Pack) |

## Tests

`pnpm test` builds the site, then checks it. The main rules, in `tests/guards.test.mjs`, apply to every built page:

- **Wording:** the text must not contain "pentest", "penetration test", "VAPT", "consultation", "engagement", "our services" or "clients".
- **Scripts:** home, Research, About, Contact, Farsight and Adlin's page must each load exactly one script, from a local file and never inline. Every other page must have none.
- **Other sites:** every `src` and `<link>` address must be a local path starting with `/`, except the canonical link.
- **Links:** internal links must point to a built page or file, and page links must end in `/`. Links with `target="_blank"` need `rel="noopener"`.
- **Email addresses:** no raw addresses or `mailto:` links. Write `name [at] domain`, using `spell()` from `src/data/site.ts`.
- **Company number:** the old CIN must not appear. Separate tests require the current one, `U62011KA2025OPC196911`, on home, About and Contact.

Commit messages must not have a `Co-authored-by` line. The same file also blocks one tool name in pages, tracked files, file paths and commit messages.

The other tests check set wording, links and images on particular pages, and how the hero animations and talks slideshow behave. If you change that content on purpose, update its test too.

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`, which tests, builds, and publishes `dist/` to GitHub Pages. `public/CNAME` keeps the custom domain `hexguard.net`.

## Brand assets

Logos, favicons and the social image were copied from `hexguard-brand` and `hwdojo-brand`. They're trademarks, published for reference only: see the brand repos' licences.
