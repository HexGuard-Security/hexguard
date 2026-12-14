# hexguard.net: design

Date: 2026-12-14 · Repo: `HexGuard-Security/hexguard` · Domain: `hexguard.net`

## Intent

hexguard.net is the company home of **HexGuard Security (OPC) Private Limited**, the company behind **HWDOJO** (hwdojo.com). It has to reflect what HexGuard is now.

HexGuard no longer sells pentests, VAPT or any assessment work. It now does **education and research**:
- **Education:** HWDOJO, a browser-based hardware hacking training platform.
- **Research:** hardware tools the company designs itself (SHURIKEN Mk.I, a fault-injection glitcher, the Dojo Probe, practice target boards), all published in HWDOJO's Arsenal.

The old site (repo `hexguard-security.github.io`, Eleventy) was a consultancy site, and it went offline when that repo was deleted. It has been restored only as a source of facts. None of its sales content carries over.

**Who visits:** learners checking who runs HWDOJO, partners and press, and anyone looking up the company. **What success looks like:** visitors understand within seconds that HexGuard makes hardware security education and tools, and click through to HWDOJO. The company details (legal name, CIN, address) are correct and easy to find.

## Goals

- A small static site: Home, Research, About, Contact, Privacy, Terms and a 404 page.
- The new HEXGUARD brand applied throughout, taken from `hexguard-brand`.
- hwdojo.com stays the single source of truth for products and tools. hexguard.net summarises them and links to hwdojo.com.
- Served by GitHub Pages at `https://hexguard.net`, deployed automatically on every push to `main`.

## Non-goals

- A blog or articles section. HWDOJO has articles; we link to them.
- Contact forms, newsletter signups or accounts.
- Pricing, Passes or anything else that is sold. That stays on hwdojo.com.
- More than one language.

## Anti-goals (a failure even if it works)

- **Any copy that offers or implies assessment services:** "pentest", "VAPT", "book a consultation", "engagements", "clients", "our services". A test enforces this.
- **The wrong CIN.** The only valid CIN is `U62011KA2025OPC196911`. The old `U72900KA2024PTC186498` must never appear.
- **Any trace of AI tooling in the repo:** no AI-assistant config files or folders, no Co-Authored-By trailers, no mentions of AI tools in files or commit messages.
- **Third-party requests from the page:** no Google Fonts CDN, no Font Awesome CDN, no analytics or trackers. Everything is served from hexguard.net.
- Tool facts that go stale because they were copied in full from hwdojo.com.

## Constraints

- GitHub Pages, custom domain `hexguard.net` (CNAME carried over from the old repo).
- The brand rules in `hexguard-brand/README.md`:
  - **Colours:** Ink `#121212`, Bone `#EDE9E1`, Paper `#F7F5F0`, Signal `#FF5A1F` (one or two touches per layout, never small text on Bone), Stone dark `#4D4840`, Stone light `#A39C90`.
  - **Type:** Archivo ExtraBold 800, width 75, capitals, for display text; IBM Plex Mono 400/500 for labels and body detail.
  - The mark is never redrawn, stretched or recoloured outside the provided versions.
- Use the same toolchain as hwdojo: Astro 7.4.x, pnpm, Node ≥ 26, TypeScript.
- Every commit uses the git identity `seedon198` and a plain message, with no AI attribution.

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **Chosen** | **Astro, static output, deployed by GitHub Actions** | Same toolchain as hwdojo, so components and styles can move between the sites. No build output is committed. Costs one dependency and a workflow file. |
| | Eleventy, reusing the old setup (`docs/` committed) | Closest to what existed and needs no workflow. But generated HTML gets committed, and it adds a second toolchain next to hwdojo's Astro. |
| | Hand-written HTML and CSS | Nothing to build, but the header and footer are duplicated across about 7 files. |

The user chose Astro.

## Decided

### Stack and deploy
- Astro 7.4.x with `output: 'static'` and `site: 'https://hexguard.net'`. No UI framework and no client-side JavaScript, except a small inline-free script for the mobile menu if one is needed (see the header section below).
- Fonts are self-hosted with `@fontsource-variable/archivo` (which includes the width axis) and `@fontsource/ibm-plex-mono` (400 and 500).
- `.github/workflows/deploy.yml`: on push to `main` (and manual dispatch), it sets up pnpm and Node 26, installs, runs `pnpm test` (which builds first), uploads `dist/` with `actions/upload-pages-artifact` and deploys with `actions/deploy-pages`.
- The repo's Pages source is set to **GitHub Actions** with the custom domain `hexguard.net`, through the API (the builder does this). `public/CNAME` contains `hexguard.net`.
- **Domain state, checked 2026-12-14:**
  - The old repo `hexguard-security.github.io` has been restored, but its Pages is **off**, so the new repo can claim the domain.
  - `hexguard.net` resolves through a **Cloudflare** proxy (104.21.x / 172.67.x), which already forwards to GitHub Pages; that's why it shows GitHub's "Site not found" page now.
  - Cloudflare terminates TLS, so don't depend on GitHub's "Enforce HTTPS", which may be unavailable behind the proxy.
  - Launch is done when `https://hexguard.net` serves the new home page.

### Brand assets
- Copy from `hexguard-brand` into this repo. Don't use a git submodule: it keeps the build simple, and the assets change rarely.
  - `tokens/colors.css` becomes `src/styles/tokens.css`, with the Google Fonts `@import` line removed.
  - Everything in `favicon/` goes to `public/`. The contents of `head-snippet.html` go in the base layout.
  - Logos, saved to `src/assets/brand/`:
    - From `~/Documents/dev/hexguard-security/hexguard-brand/logo/svg/`: `hexguard-lockup-horizontal-color-on-dark.svg`, `hexguard-lockup-horizontal-color-on-light.svg` and `hexguard-mark-signal.svg`.
    - From `~/Documents/dev/hwdojo/hwdojo-brand/logo/svg/`: `hwdojo-lockup-horizontal-endorsed-color-on-dark.svg`, for the HWDOJO block on a dark (Ink) section.
  - Both brand repos are public: github.com/HexGuard-Security/hexguard-brand and github.com/HexGuard-Security/hwdojo-brand.
  - Social card: `hexguard-github-social-preview-1280x640.png` is used as the `og:image` and `twitter:image`.
- Theme: dark by default (Ink background, Bone text, Signal accents), matching the brand sheet's primary lockup. Some sections use Paper or Bone backgrounds for rhythm. A light-mode toggle is out of scope.

### Information architecture

```
/            Home
/research    Research (the Arsenal)
/about       About
/contact     Contact
/privacy     Privacy
/terms       Terms
404          Not found
```
- **Header:** the HEXGUARD lockup, plus links to Research, About and Contact, and an outlined "HWDOJO ↗" link to hwdojo.com.
- **Footer:** the legal name, the CIN, the address, links to Privacy and Terms, social icons (inline SVGs, no icon font), and © 2026.
- **Social accounts** (HexGuard's own, from the old site's footer), used in the footer and on Contact:
  - X: https://x.com/hexguardsec
  - LinkedIn: https://www.linkedin.com/company/hexguardsec
  - GitHub: https://github.com/HexGuard-Security
  - Facebook: https://www.facebook.com/hexguardsec
  - Instagram: https://www.instagram.com/hexguardsec
  - YouTube: https://www.youtube.com/@hexguardsec

### Page content

**Home**
1. **Hero.** Label in mono: `HARDWARE · FIRMWARE · PRODUCT SECURITY`. Headline in display type, for example "WE TEACH AND RESEARCH THE SECURITY OF PHYSICAL DEVICES." The builder may refine the wording, but the meaning stays. Primary link: Explore HWDOJO (hwdojo.com). Secondary link: See our research.
2. **HWDOJO block:** the HWDOJO endorsed lockup and the line "The hardware hacker's workbench. Open a real board in your browser, and learn to take it apart."
   - Stats: 20 Paths · 107 Lessons · 20 Labs · nothing to install.
   - Three points: the Bench (an emulated board running real firmware with emulated tools), Paths from your first multimeter reading through firmware analysis, and Certified Hardware Hacker (CHH).
   - Link to hwdojo.com.
3. **Featured research:** a SHURIKEN Mk.I card with its status and progress (in development, 3 of 11 steps), linking to Research.
4. **About strip:** one paragraph and a link to About.

**Research.** Intro: we design open hardware for learning and research, "open about how it works, down to the pin map". Then one card per tool, built from `src/data/arsenal.ts`:

| Tool | Tagline (from hwdojo.com) | Status | Link |
|---|---|---|---|
| SHURIKEN Mk.I | A credit-card-sized multi-tool for radio and hardware exploration | In development, 3/11 | hwdojo.com/arsenal/shuriken-mk1 |
| Fault-injection glitcher | A standalone voltage glitcher you drive from your browser over its own Wi-Fi | On the drawing board | hwdojo.com/arsenal |
| Dojo Probe | One USB probe for UART (1.8/3.3/5 V), SWD, SPI and I²C | On the drawing board | hwdojo.com/arsenal |
| Practice targets | 11 boards that run the Bench's lab firmware (door lock, router, cam, smart plug…) | Coming soon | hwdojo.com/arsenal |

- Each card shows a one-line summary, at most 3 key facts and a status badge. Full specs stay on hwdojo.com.
- The page ends with "All tools on hwdojo.com/arsenal →".
- The data file includes a comment saying hwdojo.com is the source and these entries must be updated when it changes.

**About**
- Mission: make hardware security learnable by anyone with a browser, and build the open tools that go with it.
- History, one line only, as the user approved: "HexGuard began in 2020 doing hardware and software security work for companies, and now puts everything it learned into education and research." No engagement counts, client stories or certification lists.
- **Team:** seven people, all shown as "Team member" with no individual roles. They are listed alphabetically by first name, so the order implies no hierarchy:
  - Adlin Seedon D'Souza
  - Franveen Deepak D'Souza
  - Madhu M Jadhav
  - Minhaj
  - Mohd. Arif
  - Prashant KV
  - Sanju Patil

  Names only: no photos, bios or links, since none were supplied. Each person gets a typographic tile with a monogram in place of a photo. Store the list in `src/data/team.ts` so it's easy to edit.
- Company facts: HexGuard Security (OPC) Private Limited · CIN U62011KA2025OPC196911 · No 11, Mourya Layout, Vartur, Bengaluru 560087, Karnataka, India.

**Contact.** No form; mailto links only.
- Partnerships, events and press: marketing@hwdojo.com
- Security issues: security@hwdojo.com
- Learner support (accounts, Passes, Labs): hwdojo.com/contact
- Then the office address, the CIN and the social links.

**Privacy.** The site sets no cookies, uses no analytics, loads nothing from third parties and has no forms. GitHub Pages, our host, keeps standard server logs, which we don't control. Questions go to privacy@hwdojo.com. HWDOJO's own privacy policy is at hwdojo.com/legal/privacy.

**Terms.** Short: the site is informational; brand assets are all rights reserved (link to the hexguard-brand LICENSE); no warranty; governed by the laws of India.

**404.** The mark, "NOTHING AT THIS ADDRESS" and a link home.

### Quality bar
- Semantic HTML, one `h1` per page, a visible focus style, colour contrast that meets WCAG AA (enforced by the brand rule against small Signal text on Bone), and a layout that works from 320 px wide.
- Each page has a unique `<title>` ("Page | HexGuard Security") and meta description, a canonical URL, Open Graph tags and `sitemap.xml` (from `@astrojs/sitemap`).

### Tests
`pnpm test` builds, then runs `node --test` against `dist/` to check that:
- every route exists, and every internal link points to a real page;
- the CIN `U62011KA2025OPC196911` appears on About, Contact and in the footer, and the old CIN appears nowhere;
- none of these words appear in the built HTML (case-insensitive): `pentest`, `penetration test`, `vapt`, `consultation`, `engagement`, `our services`, or the name of any AI tool;
- no `<script src>` or `<link href>` points to another host;
- `dist/CNAME` contains `hexguard.net`.

### Repo hygiene
- `.gitignore` covers `node_modules`, `dist` and `.astro`.
- Rewrite the `README.md` to cover local development, testing and how deploys work.
- No AI-assistant config files or folders, and no AI attribution anywhere.

### After launch
- Archive the old repo `hexguard-security.github.io` (it becomes read-only and stays as a record). Don't delete it.
- The org profile README's hexguard.net links will work again.

## Left to the builder
- Exact layout, spacing, grid and section composition, within the brand rules. Aim for the brand sheet's look: a technical spec sheet with hairline rules, numbered mono labels (`01 —`), generous space, and big condensed display type.
- Final wording of the copy, within the meaning set out above.
- The mobile menu: CSS-only if it works well, otherwise a small script from an external file (no inline scripts).
- Component structure inside `src/`.

## Calls made by the designer (not decided by the user)
- Astro version, pnpm and Node 26 match hwdojo. Fonts are self-hosted with Fontsource.
- Brand assets are copied into the repo rather than added as a submodule.
- Dark theme by default, with no light-mode toggle.
- The team is listed alphabetically by first name, with monogram tiles and no photos.
- Facebook is included because it was on the old site.
- The old repo is archived after launch, not deleted.
- Privacy and Terms are short new texts, not adapted from the old ones.
