import type { APIRoute } from 'astro';
import { parseCompounders } from '../../../lib/staff/store';
import { readCompounders, writeCompounders } from '../../../lib/staff/server-store';
import { isDashboardRequest, json, jsonError, readJson } from '../../../lib/store/http';

export const prerender = false;

/** The doctor's list of compounders. Only the doctor may use it: the middleware refuses a compounder's session. */
export const GET: APIRoute = async () => json({ status: 200, body: { compounders: await readCompounders() } });

/** Saves the whole list (the dashboard sends it after each change). */
export const PUT: APIRoute = async ({ request }) => {
	if (!isDashboardRequest(request)) return jsonError(400, 'Bad request.');
	const body = (await readJson(request)) as { compounders?: unknown } | undefined;
	const list = parseCompounders(body?.compounders);
	if (!list) return jsonError(400, 'Invalid data.');
	await writeCompounders(list);
	return json({ status: 200, body: { compounders: list } });
};
