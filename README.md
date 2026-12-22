# DocCloser

Single-page marketing site for DocCloser (Astro SSR + Svelte 5 + Tailwind v4).

- `/` landing page: key benefits, dashboard previews, 7-day free demo form, WhatsApp button.
- `/login` admin page (not linked, `noindex`; `/#login` redirects there): demo request list with pagination, CSV download and delete.
- `/api/*` server routes proxy the DocCloser backend (`BACKEND_API_URL`); the admin token lives in an HttpOnly cookie.

## Environment

See `.env.example`: `BACKEND_API_URL`, `PUBLIC_SITE_URL` (needed for canonical, Open Graph and sitemap links), `ALLOWED_HOSTS`.

## Commands

```
astro dev --background   # dev server
astro check              # type check
astro build              # production build
node ./dist/server/entry.mjs
```
