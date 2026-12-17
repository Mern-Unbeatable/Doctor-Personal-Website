import type { APIRoute } from 'astro';
import { createRecord, saveClinicSettings } from '../../../../lib/store/admin-api';
import { isDashboardRequest, json, jsonError, readJson } from '../../../../lib/store/http';

export const prerender = false;

/** POST /api/admin/<collection>  creates a record. PUT /api/admin/clinic saves the social links. */
export const POST: APIRoute = async ({ request, params, locals }) => {
	if (!isDashboardRequest(request)) return jsonError(400, 'Bad request.');
	const body = await readJson(request);
	if (body === undefined) return jsonError(400, 'Invalid data.');
	return json(await createRecord(params.collection ?? '', body, locals.user));
};

export const PUT: APIRoute = async ({ request, params }) => {
	if (!isDashboardRequest(request)) return jsonError(400, 'Bad request.');
	if (params.collection !== 'clinic') return jsonError(404, 'Unknown collection.');
	const body = await readJson(request);
	if (body === undefined) return jsonError(400, 'Invalid data.');
	return json(await saveClinicSettings(body, request.headers.get('cookie')));
};
