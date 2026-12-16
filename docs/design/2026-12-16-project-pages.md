# Project pages for the open-source work: design

Date: 2026-12-16 · Repo: `HexGuard-Security/hexguard` · Pages: `hexguard.net/research/<project>/`

## Intent

The Research page's "05 — Software and guides" section shows four open-source projects as short cards that link out to GitHub. The owner wants each project to have its own page on hexguard.net with detailed information about the project, taken from its GitHub repo. A visitor (or someone sent a link after a talk) should be able to understand what the project is, what it does, how it works, where it stands, and how to start using it, without leaving hexguard.net.

The four projects, all MIT licensed, all on Adlin Seedon D'Souza's GitHub account (`seedon198`):

| Project | Repo | What it is |
|---|---|---|
| Farsight | `seedon198/Farsight` | Python recon and threat-intelligence framework, v2.0.0, on PyPI as `farsight-recon`, docs at farsight.click |
| Magnetite | `seedon198/magnetite` | Capability-based x86-64 microkernel in Rust, v0.5.0, pre-alpha |
| Hardware Hacking Starter Pack | `seedon198/Hardware-Hacking-Starter-Pack` | A free guide: 9 sections, 57 chapters, about 220,000 words; interactive version on hw101.me |
| DroneSec Resources | `seedon198/DroneSec-Resources` | One long README: a drone and UAV security reading list with a learning path |

## Goals

- One page per project at `/research/farsight/`, `/research/magnetite/`, `/research/hardware-hacking-starter-pack/` and `/research/dronesec-resources/`.
- Each page detailed and shaped to its own project (the owner chose hand-built pages over a shared template or longer cards).
- The Research page cards link to the new pages.
- Everything served from hexguard.net, in the site's existing look.

## Non-goals

- Copying whole documentation sets. Farsight's docs live at farsight.click, the Starter Pack's chapters on GitHub and hw101.me, Magnetite's ADRs and architecture docs in its repo. The pages summarise and link to them.
- Moving the repos into the HexGuard-Security organisation.
- Automatic syncing from GitHub. The pages are written by hand, like `src/data/arsenal.ts`.
- A canvas hero on these pages (see Builder's calls).

## Anti-goals

- Copy that offers or sells assessments, pentests or consulting (the company no longer does that work; `tests/guards.test.mjs` bans the words). Farsight's README says "for authorized security assessments only": rewrite this as a plain responsible-use note, such as "Only scan domains and networks you own or have permission to test."
- Anything loaded from another host: no hotlinked GitHub images, no embedded badges, no GitHub API calls.
- Numbers that go stale fast, such as GitHub stars and fork counts.

## Approaches considered

1. **One shared template fed by data files.** Consistent and cheap to extend, but every project is forced into the same sections.
2. **A hand-built page per project (chosen).** Each page is shaped to what its project has: screenshots and commands for Farsight, diagrams and milestones for Magnetite, a table of contents for the Starter Pack, a learning path for DroneSec Resources. It costs more code, and the pages can drift apart in style; small shared components keep the common parts (intro, facts, links) consistent.
3. **Longer cards on the Research page.** No new pages, but the Research page gets very long and no project can be linked to on its own.

## What each page has

All four share the site layout (`Base.astro`) and an intro in the inner-page style: a numbered label (`Research — Open source`), the project name as the `h1`, the one-line tagline as the lede, and a facts list and links block. Below that, each page has its own sections.

**Common facts and links** (a small shared component, used by all four):
- Facts: kind (tool, kernel, guide, reading list), language or format, licence (MIT), latest release or status, maintainer (Adlin Seedon D'Souza, linked to `/team/adlin-seedon-dsouza/`).
- Links: the GitHub repo, plus the project's own site where it has one (farsight.click/docs, PyPI, hw101.me).
- A "Back to Research" link to `/research/#open-source`.

### Farsight (`/research/farsight/`)

1. **Talks:** Black Hat SecTor 2025 Arsenal (Toronto, 1–2 October 2025, "CLI-Based Recon and Threat Intelligence Framework") and DEF CON 34 AppSec Village (Las Vegas, 6–9 August 2026, "Farsight: Turning OSINT into Actionable Attack Surface Intelligence"), each linked to its session page.
2. **What it finds:** the seven modules from `farsight/modules/`, each with one or two lines: organisation discovery, recon and asset discovery, extended attack surface, threat intelligence, typosquatting detection, news monitoring and reporting.
3. **Works without API keys:** what runs free and keyless (certificate transparency, passive DNS, ASN and netblock discovery, cloud IP tagging), and a short list of the optional keys grouped by what they add. Not the full twelve-key table.
4. **Web UI:** the local-only browser interface, with the four screenshots (scan, attack-surface graph, typosquat grid, report) and the note that it binds to 127.0.0.1 with no authentication.
5. **Get started:** `pip install farsight-recon` and three or four example `farsight scan` commands, in code blocks.
6. **Releases:** v2.0.0 (16 July 2026): first PyPI release, the web UI, offline demo mode and masscan-backed port discovery; CI on Windows; dependency security fixes.
7. **Use it responsibly:** the rewritten note from Anti-goals.

### Magnetite (`/research/magnetite/`)

1. **Status note:** pre-alpha; boots on x86-64 (UEFI and BIOS) in QEMU only; for research and testing.
2. **What it is:** a microkernel, not a full operating system, and its two goals: hardened by construction, and a foundation for security work.
3. **What works today:** the highlights table (memory safety, exploit mitigations, capabilities, threads and IPC, revoke, device confinement with the IOMMU, user-space servers, diagnostics, testable core), condensed.
4. **Not there yet:** real hardware, device interrupts, a network stack, filesystems, security tooling.
5. **Architecture:** the architecture diagram and the design-choices table (language, unsafe policy, kernel model, security model, offensive layer, toolchain, bootloader, build), with a link to the ADRs.
6. **Capabilities:** a short explanation and the capabilities diagram.
7. **Boot and memory:** the boot-sequence and memory-layout diagrams, each with a sentence.
8. **Roadmap:** milestones M0 to M7 with their status (M0–M5 done with release tags, M6 in progress, M7 planned).
9. **Try it:** the macOS and Linux setup commands and `cargo xtask run`, plus the sample serial output from the README as a code block.
10. **Why "Magnetite":** the naming paragraph, rewritten.

### Hardware Hacking Starter Pack (`/research/hardware-hacking-starter-pack/`)

1. **What it is and who it's for:** security people moving into hardware, electronics people curious about security, and students. Beginner to advanced. Free.
2. **What's inside:** the nine sections, each with its chapters listed by title (from `sections/`), and the difficulty level from the README's content table. Each chapter links to its Markdown file on GitHub.
3. **The interactive version:** what hw101.me adds (progress tracking, difficulty filters, bookmarks, search, learning paths), with a link.
4. **By the numbers:** 9 sections, 57 chapters, about 220,000 words.
5. **Contribute:** it's open source under MIT; how to suggest changes on GitHub.

### DroneSec Resources (`/research/dronesec-resources/`)

1. **Why drone security:** the README's case, condensed, and the attack surfaces overview.
2. **Learning path:** the four phases (Foundation, weeks 1–4; Core skills, 5–12; Advanced techniques, 13–24; Specialisation, 25+), with what each covers.
3. **What it covers:** the core topics (architecture and components, communication protocols, attack vectors), the tool categories (frameworks, SDR, firmware analysis) and the other sections (papers and talks, training, books, CTFs and labs, community, advanced topics, notable CVEs).
4. **Legal and ethical note:** condensed from the README.

## Images

Copied from the repos into `public/images/research/`, all local:

- Farsight: `web-ui-scan.png`, `web-ui-graph.png` (already on the site as `farsight-graph-960.webp`), `web-ui-typosquat.png`, `web-ui-report.png`, converted to WebP at 960 px wide.
- Magnetite: `architecture.svg`, `capabilities.svg`, `boot-sequence.svg`, `memory-layout.svg`, used as `<img>`. They already have a dark background. The 3 MB `boot.gif` is left out; the serial-output code block stands in for it.
- Starter Pack: none needed; the 210 KB `header.svg` is optional.
- DroneSec Resources: no images.

Every image gets alt text, a width and a height, as the research tests already require.

## Changes elsewhere

- **Research page:** each open-source card gets a link to its page, for example "Read more →", with the GitHub link kept.
- **Adlin's profile:** the four project links point to the new pages instead of GitHub.
- **Sitemap:** the new pages are picked up automatically by `@astrojs/sitemap`.
- **Tests:** add `tests/projects.test.mjs`: each page builds, has one `h1`, links to its repo, and is linked from the Research page; add the four routes to `ROUTES` in `tests/helpers.mjs` so existing link and guard tests cover them.
- **Header comment** on each page naming its source repo and the date the content was taken, so it's clear what to re-check when a repo changes.

## Constraints

- Astro 7.4 static output; no new dependencies; no client-side script on these pages (the guard test allows scripts only on the four hero pages).
- Brand tokens and type from `src/styles/tokens.css`; Void background.
- No raw email addresses (none are needed on these pages).
- All links to other hosts open in a new tab with `rel="noopener"`.

## Builder's calls

These were decided while writing this design, not by the owner:

- The URLs sit under `/research/`.
- There are no canvas heroes on project pages; each page leads with its own imagery or a code block. The hero scenes belong to the top-level pages.
- Each page credits Adlin as maintainer and links to the profile page at `/team/adlin-seedon-dsouza/`.
- Small shared components for the intro, the facts and links block, and code blocks; everything else is written per page.
- Images are converted to WebP with whatever local tool is available (`cwebp` or `sips`); if neither is available, PNG is acceptable.

## Left to the builder

- Exact wording, kept plain and in the site's voice (short sentences, no marketing language).
- Layout details within each page, following the patterns already on the Research and profile pages.
- Whether to use the Starter Pack header image.
