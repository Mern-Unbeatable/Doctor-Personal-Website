import type { APIRoute } from 'astro';
import type { Locale } from '../../../../lib/i18n/locale';
import { deleteRecord, updateRecord } from '../../../../lib/store/admin-api';
import { isDashboardRequest, json, jsonError, readJson } from '../../../../lib/store/http';

export const prerender = false;

export const PUT: APIRoute = async ({ request, params }) => {
	if (!isDashboardRequest(request)) return jsonError(400, 'Bad request.');
	const body = await readJson(request);
	if (body === undefined) return jsonError(400, 'Invalid data.');
	// ?lang=bn saves the Bangla version of the record (anything unknown is refused by the API).
	const language = (new URL(request.url).searchParams.get('lang') ?? 'en') as Locale;
	return json(await updateRecord(params.collection ?? '', params.id ?? '', body, language));
};

export const DELETE: APIRoute = async ({ request, params }) => {
	if (!isDashboardRequest(request)) return jsonError(400, 'Bad request.');
	return json(await deleteRecord(params.collection ?? '', params.id ?? ''));
};
