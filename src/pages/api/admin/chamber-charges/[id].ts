import type { APIRoute } from 'astro';
import { removeCharge, saveCharge } from '../../../../lib/chambers/charges';
import { isDashboardRequest, json, jsonError, readJson } from '../../../../lib/store/http';

export const prerender = false;

/**
 * The hospital charge of one chamber. The chamber itself is kept by the backend; its charge is private and stays here.
 * The middleware has already checked the session and, for a compounder, the Chambers permission (see dashboard-access.ts).
 */
export const PUT: APIRoute = async ({ request, params }) => {
	if (!isDashboardRequest(request)) return jsonError(400, 'Bad request.');
	const id = params.id ?? '';
	const body = (await readJson(request)) as { chargeType?: unknown; hospitalCharge?: unknown } | undefined;
	if (!id || !body) return jsonError(400, 'Bad request.');
	const errors = await saveCharge(id, body);
	if (Object.keys(errors).length > 0) return json({ status: 422, body: { errors } });
	return json({ status: 200, body: { ok: true } });
};

export const DELETE: APIRoute = async ({ request, params }) => {
	if (!isDashboardRequest(request)) return jsonError(400, 'Bad request.');
	if (!params.id) return jsonError(400, 'Bad request.');
	await removeCharge(params.id);
	return json({ status: 200, body: { ok: true } });
};
