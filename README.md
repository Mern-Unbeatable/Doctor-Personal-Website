# Doctor-Personal-Website

**Doctor-Personal-Website** is a production-ready foundation for a medical professional's personal brand site. It ships a clean layout shell with navigation, a static content section, and footer so you can launch fast and replace the placeholder UI with your own design.

Built with **Astro**, **Svelte**, **Tailwind CSS**, and **TypeScript**. Server-rendered on Node and deployed with Docker (Coolify).

---

## Overview

| | |
| --- | --- |
| **Product** | Doctor-Personal-Website |
| **Type** | Personal / professional medical website starter |
| **Architecture** | Astro server rendering (Node) + optional Svelte islands |
| **Styling** | Tailwind CSS v4 |
| **Quality** | Vitest · Playwright · GitHub Actions CI |
| **Deploy** | Docker on Coolify (`@astrojs/node`, standalone) |

---

## Features

- Full multi-page site: home, about, services, blog, case studies, expertise, FAQ, contact, booking, legal pages
- Shared `Layout` with SEO basics (canonical URL, Open Graph, Twitter cards)
- Tailwind design tokens centralized in `src/styles/global.css`
- Security headers sent by the app on every response (`src/lib/site/security.ts`)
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
| [@astrojs/node](https://docs.astro.build/en/guides/integrations-guide/node/) | Production server |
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
│   ├── pages/              # Routes (all server-rendered); detail pages look their record up by slug
│   └── styles/             # Tailwind v4 theme tokens (colors, breakpoints, hero layers)
├── e2e/                    # Playwright specs
├── Dockerfile              # Production image (Coolify)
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
5. Booking requests are saved to the doctor dashboard (see below). If the server cannot store them, the form falls back to opening an email to the clinic address.

---

## Languages (English and Bangla)

The whole public website exists in English and in Bangla. English lives at the normal address (`/about`), Bangla under `/bn` (`/bn/about`). Visitors switch with the **EN | বাং** button in the navigation bar, which keeps them on the same page.

- **One page, two languages.** There are no duplicated pages: the middleware (`src/middleware.ts`) serves `/bn/...` with the English route and sets the language, and each page reads it (`getLocale`). Links, `<html lang>`, canonical and `hreflang` tags and the sitemap follow the language automatically.
- **Static text** (home, about, footer, forms, headings) is translated in `src/lib/i18n/bn/`. Each file is a partial copy of the English content module, so only the text that differs is written. Anything missing stays English, so a half-translated page is never broken.
- **Short interface texts** (page titles, screen-reader labels, form errors) are in `src/lib/i18n/ui.ts`; a test checks that Bangla has exactly the same keys as English.
- **Items the doctor manages** (blog, case studies, services, areas of expertise, fees, reviews, clinic hours and address) carry their Bangla in a `bn` field. In the dashboard every such record has an **English | বাংলা** tab; the Bangla tab shows the English text under each field to translate from, and empty fields simply stay English on the Bangla page.
- **Everything is translated.** The full text of the blog posts, case studies, services and areas of expertise is in `src/lib/i18n/bn/long-*.ts` (titles and short text in `records.ts`), and the Privacy Policy and Terms are in `src/lib/i18n/bn/pages.ts`. The legal pages were written by Claude, not by a lawyer, so have them read once before relying on them. A page the doctor adds later shows a small "Bangla version coming soon" notice until its Bangla is filled in the dashboard.
- **Spelling.** The Bangla text follows the Bangla Academy rules (for example হৃদরোগ without a hosh-chihno). `src/lib/i18n/bn/content.test.ts` guards the main ones: no zero-width joiners, a danda at the end of every sentence, the doctor always written ডা. টমাস.
- **Font.** Noto Sans Bengali is loaded only on pages that show Bangla letters.

Adding a page: write it once, take its words from `getUi(Astro)` or `content(Astro, base, bangla)`, and add its Bangla.

---

## Doctor dashboard

A private dashboard for the doctor lives at `/login` (it is not linked anywhere on the public site).

**Signing in** is done by the separate backend: the doctor, the compounders and the patients all use their phone number and a code (the login page has nothing else). Set its address (server-side only) in `.env` or in the host's environment variables:

```
BACKEND_API_URL=https://doctor-api.maktechgroup.tech
```

The browser calls the backend directly (axios, see `src/lib/api/api.ts`, where every address is kept) and keeps the token it gives in a cookie. In development the call goes through the dev server (`/__backend`), so any port works; a real site is called directly, so its address must be in the backend's CORS list. Optional: `AUTH_SECRET` (32+ random characters) signs the dashboard's own session cookie; without it one is made once and kept in `data/auth-secret.key`.

**What it manages**

| Area | Where it shows up |
| --- | --- |
| Blog, case studies, services, home services, expertise, fees, reviews | The public website (home page, list pages and detail pages) |
| FAQ | The public FAQ page and the home page strip. Kept by the backend (`GET/POST/PATCH/DELETE /api/faq`, see `src/lib/api/api.ts`), not in `data/` |
| Clinic settings (email, phone, address, hours, appointment table, social links) | Contact page, booking page and footer |
| Appointments and patients | Dashboard only (private) |

Website bookings from the booking and contact forms arrive in **Appointments** as *Pending*.

**How the data is stored**

- Content is saved as JSON files in `data/` (or `CONTENT_DATA_DIR`). Pages read them when they are rendered, so a save shows on the website straight away, with no rebuild.
- `data/appointments.json` and `data/patients.json` are **git-ignored** and are never bundled into the website.
- Uploaded photos are converted to WebP and saved in `public/assets/uploads/`.
- If a file does not exist yet, the built-in content from `src/lib/**/content.ts` is used. The first save creates it.

**Editing needs a disk that persists.** On Coolify, mount one persistent volume at `/app/data`: it holds saved content, private records and uploaded photos. On a read-only host (such as Vercel) the dashboard is read-only and the booking form falls back to email. For several servers, replace `src/lib/store/server.ts` with a database; nothing else needs to change.

---

## Deploy on Coolify

1. **New resource** > your GitHub repository > branch `main`.
2. **Build pack: Dockerfile** (not Railpack, not Static). **Port: 3000.**
3. **Persistent Storage:** add a volume with destination `/app/data`.
4. **Environment variables** (see `.env.example`):
   - `BACKEND_API_URL` (the backend's address); optional `AUTH_SECRET` (random text, 32+ characters)
   - `PUBLIC_SITE_URL` (your https address; tick **Build Variable** as well)
   - optional `ALLOWED_HOSTS` (your domain), `CONTENT_EDITING=off` to lock editing
5. **Domains:** attach a domain so Coolify issues an https certificate. The doctor logs in at `/login`.
6. **Health check:** path `/healthz`.

The login cookie is marked *Secure* only when the visitor used https, so a first test over a plain `http://` address still works.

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
Doctor-Personal-Website: personal site for a medical professional. Astro + Svelte + Tailwind + TypeScript with a private doctor dashboard. Vitest, Playwright, and Docker-ready.
```

**Suggested topics:** `doctor-personal-website` · `astro` · `svelte` · `tailwindcss` · `typescript` · `medical` · `personal-website` · `docker`

---

## Documentation

- [Astro documentation](https://docs.astro.build)
- [Svelte documentation](https://svelte.dev/docs/svelte/getting-started)
- [Tailwind CSS documentation](https://tailwindcss.com/docs)
- [Astro Node adapter](https://docs.astro.build/en/guides/integrations-guide/node/)

---

## License

Proprietary / project license. Update this section when you publish terms for marketplace distribution.
#