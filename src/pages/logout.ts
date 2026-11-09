import type { APIRoute } from 'astro';
import { SESSION_COOKIE } from '../lib/auth/session';

export const prerender = false;

/** POST only, so a stray link or image cannot sign the doctor out. */
export const POST: APIRoute = ({ cookies, redirect }) => {
	cookies.delete(SESSION_COOKIE, { path: '/' });
	return redirect('/login', 303);
};
