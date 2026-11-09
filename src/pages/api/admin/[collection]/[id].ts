import type { APIRoute } from 'astro';
import { deleteRecord, updateRecord } from '../../../../lib/store/admin-api';
import { isDashboardRequest, json, jsonError, readJson } from '../../../../lib/store/http';

export const prerender = false;

export const PUT: APIRoute = async ({ request, params }) => {
	if (!isDashboardRequest(request)) return jsonError(400, 'Bad request.');
	const body = await readJson(request);
	if (body === undefined) return jsonError(400, 'Invalid data.');
	return json(await updateRecord(params.collection ?? '', params.id ?? '', body));
};

export const DELETE: APIRoute = async ({ request, params }) => {
	if (!isDashboardRequest(request)) return jsonError(400, 'Bad request.');
	return json(await deleteRecord(params.collection ?? '', params.id ?? ''));
};
