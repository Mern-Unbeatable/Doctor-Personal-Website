import type { APIRoute } from 'astro';
import type { Locale } from '../../../../lib/i18n/locale';
import { createRecord, saveAboutPage, saveClinicSettings } from '../../../../lib/store/admin-api';
import { isDashboardRequest, json, jsonError, readJson } from '../../../../lib/store/http';

export const prerender = false;

/** POST /api/admin/<collection>  creates a record. PUT /api/admin/clinic and /api/admin/about save those two pages. */
export const POST: APIRoute = async ({ request, params, locals }) => {
	if (!isDashboardRequest(request)) return jsonError(400, 'Bad request.');
	const body = await readJson(request);
	if (body === undefined) return jsonError(400, 'Invalid data.');
	return json(await createRecord(params.collection ?? '', body, locals.user));
};

export const PUT: APIRoute = async ({ request, params }) => {
	if (!isDashboardRequest(request)) return jsonError(400, 'Bad request.');
	if (params.collection !== 'clinic' && params.collection !== 'about') return jsonError(404, 'Unknown collection.');
	const body = await readJson(request);
	if (body === undefined) return jsonError(400, 'Invalid data.');
	const language = (new URL(request.url).searchParams.get('lang') ?? 'en') as Locale;
	return json(await (params.collection === 'about' ? saveAboutPage(body, language) : saveClinicSettings(body, language)));
};
