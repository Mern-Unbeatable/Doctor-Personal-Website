# Doctor-Personal-Website

**Doctor-Personal-Website** is a production-ready foundation for a medical professional's personal brand site. It ships a clean layout shell with navigation, a static content section, and footer so you can launch fast and replace the placeholder UI with your own design.

Built with **Astro**, **Svelte**, **Tailwind CSS**, and **TypeScript**. Optimized for static delivery and deployable to **Vercel**.

---

## Overview

| | |
| --- | --- |
| **Product** | Doctor-Personal-Website |
| **Type** | Personal / professional medical website starter |
| **Architecture** | Static-first Astro + optional Svelte islands |
| **Styling** | Tailwind CSS v4 |
| **Quality** | Vitest · Playwright · GitHub Actions CI |
| **Deploy** | Vercel adapter |

---

## Features

- Full multi-page site: home, about, services, blog, case studies, expertise, FAQ, contact, booking, legal pages
- Shared `Layout` with SEO basics (canonical URL, Open Graph, Twitter cards)
- Tailwind design tokens centralized in `src/styles/global.css`
- Security and cache headers declared in `vercel.json` (applied by Vercel at the edge)
- Appointment form with validation that opens a prefilled email (works without a backend)
- Sitemap generation and `robots.txt`
- Accessible skip link and semantic landmarks
- CI pipeline: unit tests, production build, and E2E in parallel

---

## Tech stack

| Technology | Purpose |
| --- | --- |
| [Astro](https://docs.astro.build) | Pages, layouts, static rendering |
| [Svelte 5](https://svelte.dev) | Interactive islands when required |
| [Tailwind CSS v4](https://tailwindcss.com) | Utility-first styling |
| [TypeScript](https://www.typescriptlang.org) | Typed application code |
| [@astrojs/vercel](https://docs.astro.build/en/guides/deploy/vercel/) | Production deployment |
| [@astrojs/sitemap](https://docs.astro.build/en/guides/integrations-guide/sitemap/) | SEO sitemap |
| [Vitest](https://vitest.dev) | Unit and component tests |
| [Playwright](https://playwright.dev) | End-to-end browser tests |

---

## Getting started

### Requirements

- Node.js **22.12+**
- npm (or a compatible package manager)

### Install

```bash
npm install
```

### Development

```bash
npm run dev
```

App runs at [http://localhost:4321](http://localhost:4321).

Background mode (see `AGENTS.md`):

```bash
astro dev --background
```

### Production

```bash
npm run build
npm run preview
```

---

## Project structure

```text
Doctor-Personal-Website/
├── public/                 # Static assets (images, robots.txt, favicon)
├── scripts/                # Image optimisation helpers
├── src/
│   ├── components/
│   │   ├── layout/         # Navbar, Footer, GetInTouch, BackToTop
│   │   ├── sections/       # Page sections (static Astro components)
│   │   └── ui/             # Small shared pieces (buttons, icons, AppointmentForm island)
│   ├── layouts/            # Shared page layout (SEO, skip link)
│   ├── lib/
│   │   ├── <feature>/content.ts   # Copy + data, one module per feature, each with tests
│   │   ├── contact/appointment.ts # Form validation + mailto builder
│   │   └── ui/             # Shared class strings and the carousel script
│   ├── pages/              # Routes; dynamic pages receive items via getStaticPaths props
│   └── styles/             # Tailwind v4 theme tokens (colors, breakpoints, hero layers)
├── e2e/                    # Playwright specs
├── vercel.json             # Response headers and caching
├── .github/workflows/      # CI (type check, unit, build, e2e)
└── astro.config.mjs
```

Svelte is used only where interaction needs it (`AppointmentForm`). Everything else is static Astro.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start local development server |
| `npm run build` | Create production build |
| `npm run preview` | Preview the production build locally |
| `npm run check` | Type-check Astro, Svelte and TypeScript |
| `npm run verify` | Type check, unit tests, and production build |
| `npm run test` | Run Vitest once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run test:e2e` | Run Playwright E2E suite |
| `npm run test:e2e:ui` | Open Playwright UI mode |

---

## Customization

1. Update page copy in `src/lib/**/content.ts` modules.
2. Adjust colors and fonts in `src/styles/global.css` (`@theme`).
3. Set `PUBLIC_SITE_URL` (or `site` in `astro.config.mjs`) to your production domain.
4. Replace placeholder contact phone, social profile URLs, and clinic address with real details.
5. The appointment form opens an email to `CONTACT_SUPPORT.email` in `src/lib/contact/content.ts`. For server-side delivery, swap the `window.location.href` line in `AppointmentForm.svelte` for a request to a form provider.

---

## Quality & CI

GitHub Actions runs on push and pull requests:

1. **Type check**: `astro check`  
2. **Vitest**: content, form logic, and rendered-section checks (alt text, landmarks, no broken internal links)  
3. **Build**: production Astro build  
4. **Playwright**: full-page E2E  

All four must pass before the quality gate succeeds.

---

## Repository metadata

**GitHub About description** (192 / 350 characters):

```text
Doctor-Personal-Website: personal site for a medical professional. Astro + Svelte + Tailwind + TypeScript starter with navbar, static section, and footer. Vitest, Playwright, and Vercel-ready.
```

**Suggested topics:** `doctor-personal-website` · `astro` · `svelte` · `tailwindcss` · `typescript` · `medical` · `personal-website` · `vercel`

---

## Documentation

- [Astro documentation](https://docs.astro.build)
- [Svelte documentation](https://svelte.dev/docs/svelte/getting-started)
- [Tailwind CSS documentation](https://tailwindcss.com/docs)
- [Astro on Vercel](https://docs.astro.build/en/guides/deploy/vercel/)

---

## License

Proprietary / project license. Update this section when you publish terms for marketplace distribution.
#