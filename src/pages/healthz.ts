import type { APIRoute } from 'astro';

export const prerender = false;

/** Used by the host to know the server is up. */
export const GET: APIRoute = () => new Response('ok', { headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' } });
