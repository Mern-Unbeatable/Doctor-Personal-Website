import type { APIRoute } from 'astro';
import { BACKEND_COOKIE, backendEnabled, callBackend, clearBackendCookie } from '../lib/auth/backend-server';
import { SESSION_COOKIE } from '../lib/auth/session';

export const prerender = false;

/** POST only, so a stray link or image cannot sign the doctor out. The backend is told too, so its token ends here and there. */
export const POST: APIRoute = async ({ cookies, redirect }) => {
	const token = cookies.get(BACKEND_COOKIE)?.value;
	if (token && backendEnabled()) await callBackend('/api/auth/logout', { method: 'POST', token });
	clearBackendCookie(cookies);
	cookies.delete(SESSION_COOKIE, { path: '/' });
	return redirect('/login', 303);
};
