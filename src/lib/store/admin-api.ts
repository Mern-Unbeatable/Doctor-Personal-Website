import { validateAppointment, type AppointmentRequest } from '../contact/appointment';
import { CLINIC_FIELDS, socialsFromForm, getAdminConfig, type AdminConfig, type AdminContext } from '../dashboard/admin-config';
import { cleanValue as cleanSchemaValue, mergeHeld, mergeShared, splitShared, type Field } from '../dashboard/schema';
import { sanitizeRich } from '../rich-text/sanitize';
import { isLocale, type Locale } from '../i18n/locale';
import { readChambers } from '../chambers/backend';
import { ONLINE_PLACE_ID, dayBooking, isOpenOn, serialOf, slotProblem, slotProblemText, type BookablePlace } from '../booking/serial';
import { CURRENCY_SIGN, hospitalNameOf, ruleOf, type HospitalInfo } from '../finance/charge';
import { ONLINE_SOURCE_ID, ONLINE_SOURCE_NAME } from '../finance/finance';
import { readCompounders } from '../staff/server-store';
import { getOnlineSchedule } from '../settings/backend';
import { socialsToApi } from '../settings/convert';
import { doctorToken } from '../patients/server';
import { fetchServiceItems, getServiceNames } from '../services-page/backend';
import { backendEnabled, callBackend } from '../auth/backend-server';
import { PATHS, withQuery } from '../api/paths';
import { slotsFor } from '../booking/availability';
import { clockToApiTime } from '../appointments/convert';
import type { Appointment, SocialLinks } from './collections';
import { editingEnabled, readFresh, withCollection, writeCollection } from './server';

/** The logic behind the dashboard's save and delete buttons. Pure functions of (collection, data). */

/** Every form is cleaned with the rich text sanitizer, so editor HTML is never saved as sent. */
const cleanValue = (fields: readonly Field[], body: unknown) => cleanSchemaValue(fields, body, '', sanitizeRich);

export interface ApiResult {
	status: number;
	body: Record<string, unknown>;
}

const ok = (body: Record<string, unknown> = { ok: true }, status = 200): ApiResult => ({ status, body });
const fail = (status: number, error: string, extra: Record<string, unknown> = {}): ApiResult => ({ status, body: { error, ...extra } });

const READ_ONLY = 'Editing is turned off on this server (read-only hosting, or CONTENT_EDITING=off).';

/** The places a time can be booked in: every chamber and the online clinic, with their opening hours. */
export async function bookablePlaces(): Promise<BookablePlace[]> {
	const chambers = await readChambers();
	const online = await getOnlineSchedule();
	return [...chambers.map((chamber) => ({ id: chamber.id, name: chamber.name, schedule: chamber.schedule })), { id: ONLINE_PLACE_ID, name: ONLINE_SOURCE_NAME, schedule: online }];
}

/** The times already given on a day in a place: every appointment with a time there, also a cancelled one (its time is not given again). */
const timesTaken = (items: readonly Appointment[], placeId: string, date: string): string[] =>
	items.filter((item) => item.chamberId === placeId && item.date === date && item.time).map((item) => item.time);

/**
 * What the booking page needs to show a day: which times are taken and whether the day is full. It names nobody:
 * only the times, so it is safe to give to any visitor.
 */
export async function slotAvailability(placeId: string, date: string): Promise<ApiResult> {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail(400, 'Choose a valid date.');
	if (backendEnabled() && placeId) {
		const query = placeId === ONLINE_PLACE_ID ? { date } : { date, chamberId: placeId };
		const answer = await callBackend(withQuery(PATHS.backend.appointmentSlots, query));
		if (answer.status === 200 && Array.isArray(answer.data.slots)) {
			const slots = (answer.data.slots as { time?: unknown; timeText?: unknown; available?: unknown }[])
				.filter((slot) => typeof slot.time === 'string')
				.map((slot) => ({
					time: slot.time as string,
					timeText: typeof slot.timeText === 'string' ? slot.timeText : clockToApiTime(slot.time as string),
					available: slot.available !== false,
				}));
			const taken = slots.filter((slot) => !slot.available).map((slot) => slot.time);
			const open = answer.data.open !== false;
			const full = !open || (slots.length > 0 && taken.length === slots.length);
			return ok({ open, total: slots.length, taken, full, slots });
		}
	}
	const place = (await bookablePlaces()).find((item) => item.id === placeId);
	if (!place) return fail(404, 'Unknown chamber.');
	const items = await readFresh<Appointment[]>('appointments');
	const state = dayBooking(place.schedule, timesTaken(items, place.id, date));
	const open = isOpenOn(place.schedule, date);
	const slots = open ? slotsFor(place.schedule).map((time) => ({ time, timeText: clockToApiTime(time), available: !state.taken.includes(time) })) : [];
	return ok({ open, total: state.total, taken: state.taken, full: state.full, slots });
}

/** Who is saving: the doctor, or a compounder (found by the phone number they signed in with). */
export interface Actor {
	role: 'admin' | 'compounder';
	name: string;
	phone?: string;
}

/** The person saving, as the records name them, with the hospital a compounder was given. Undefined: a compounder that is no longer on the list. */
async function whoIs(actor?: Actor): Promise<{ id: string; name: string; chamberId?: string } | undefined> {
	if (!actor || actor.role === 'admin') return { id: 'admin', name: actor?.name || 'Doctor' };
	const me = (await readCompounders()).find((item) => item.phone === actor.phone && item.active);
	return me ? { id: me.id, name: me.name, ...(me.chamberId ? { chamberId: me.chamberId } : {}) } : undefined;
}

/** Other collections a record is connected to (the income entries are kept per chamber; a collection needs the hospitals and who records it). */
async function relatedFor(name: string, actor?: Actor) {
	if (name === 'income') return { sources: (await contextFor()).sources };
	if (name === 'appointments') return { places: await bookablePlaces() };
	if (name === 'payments') {
		const context = await contextFor(actor);
		const me = await whoIs(actor);
		return { hospitals: context.hospitals, ...(me ? { recordedBy: { id: me.id, name: me.name } } : {}) };
	}
	return undefined;
}

/** The cleaned form values with the problems of its single fields and of the config's own checks. */
function checkedForm(config: AdminConfig, ctx: AdminContext, body: unknown) {
	const { value, errors } = cleanValue(config.fields(ctx), body);
	return { value, errors: { ...errors, ...(Object.keys(errors).length === 0 ? config.validate?.(value, ctx) : {}) } };
}

/**
 * What the forms need besides the record: the services, the places income is kept for, and the hospitals a payment can be
 * recorded for. The doctor has every hospital; a compounder only the one the doctor assigned. The hospital charge needs `token`.
 */
export async function contextFor(actor?: Actor, token = ''): Promise<AdminContext> {
	const chambers = await readChambers('en', token);
	const everyHospital: HospitalInfo[] = chambers.map((chamber) => ({ id: chamber.id, name: hospitalNameOf(chamber), currency: CURRENCY_SIGN, rule: ruleOf(chamber) }));
	const me = await whoIs(actor);
	return {
		services: await getServiceNames(),
		// Income is kept for every chamber and for the online clinic.
		sources: [...chambers.map((chamber) => ({ id: chamber.id, name: chamber.name })), { id: ONLINE_SOURCE_ID, name: ONLINE_SOURCE_NAME }],
		hospitals: me?.id === 'admin' ? everyHospital : everyHospital.filter((hospital) => hospital.id === me?.chamberId),
		places: await bookablePlaces(),
	};
}

const NO_HOSPITAL = 'The doctor has not given you a chamber yet. Ask the doctor to choose your chamber on the Compounders page.';

type Item = { id: string };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function listRecords(name: string): Promise<({ id: string } & Record<string, any>)[]> {
	if (!getAdminConfig(name)) throw new Error(`Unknown collection: ${name}`);
	return readFresh<Record<string, unknown>[]>(name) as Promise<({ id: string } & Record<string, any>)[]>; // eslint-disable-line @typescript-eslint/no-explicit-any
}

function withConfig(name: string): AdminConfig | ApiResult {
	return getAdminConfig(name) ?? fail(404, 'Unknown collection.');
}

const isResult = (value: AdminConfig | ApiResult): value is ApiResult => 'status' in value;

export async function createRecord(name: string, body: unknown, actor?: Actor): Promise<ApiResult> {
	if (!editingEnabled()) return fail(403, READ_ONLY);
	const config = withConfig(name);
	if (isResult(config)) return config;
	const ctx = await contextFor(actor);
	// A compounder records collections for their own hospital only: without one nothing can be saved, and any other
	// hospital in the request is refused because it is not among the choices.
	if (name === 'payments' && (ctx.hospitals ?? []).length === 0) return fail(403, NO_HOSPITAL);
	const { value, errors } = checkedForm(config, ctx, body);
	if (Object.keys(errors).length > 0) return fail(422, 'Please fix the highlighted fields.', { errors });

	return withCollection(name, async () => {
		const items = await readFresh<Item[]>(name);
		const related = await relatedFor(name, actor);
		const clash = config.check?.(value, undefined, items, related) ?? {};
		if (Object.keys(clash).length > 0) return fail(422, 'Please fix the highlighted fields.', { errors: clash });
		const created = config.fromForm(value, undefined, items, related);
		let next = config.newestFirst ? [created, ...items] : [...items, created];
		if (config.afterSave) next = config.afterSave(next, created);
		await writeCollection(name, next);
		return ok({ id: created.id, item: created }, 201);
	});
}

/** Moves a record one place up or down, among the records of its own kind (see `reorder` in the config). */
export async function moveRecord(name: string, id: string, direction: string): Promise<ApiResult> {
	if (!editingEnabled()) return fail(403, READ_ONLY);
	const config = withConfig(name);
	if (isResult(config)) return config;
	if (!config.reorder) return fail(400, 'This list has no order to change.');
	if (direction !== 'up' && direction !== 'down') return fail(400, 'Use up or down.');
	const { groupOf } = config.reorder;
	const step = direction === 'up' ? -1 : 1;

	return withCollection(name, async () => {
		const items = await readFresh<Item[]>(name);
		const index = items.findIndex((item) => item.id === id);
		if (index < 0) return fail(404, 'That record no longer exists.');
		let target = index + step;
		while (items[target] && groupOf(items[target] as never) !== groupOf(items[index] as never)) target += step;
		// already first or last of its kind: nothing to do
		if (!items[target]) return ok();
		const next = [...items];
		[next[index], next[target]] = [next[target]!, next[index]!];
		await writeCollection(name, next);
		return ok({ ids: next.map((item) => item.id) });
	});
}

/** `language` "bn" saves the Bangla version of the record; the default saves the English record itself. */
export async function updateRecord(name: string, id: string, body: unknown, language: Locale = 'en', actor?: Actor): Promise<ApiResult> {
	if (!isLocale(language)) return fail(400, 'Unknown language.');
	if (!editingEnabled()) return fail(403, READ_ONLY);
	const config = withConfig(name);
	if (isResult(config)) return config;
	if (language === 'bn') return saveBangla(name, id, config, body);
	const { value, errors } = checkedForm(config, await contextFor(actor), body);
	if (Object.keys(errors).length > 0) return fail(422, 'Please fix the highlighted fields.', { errors });

	return withCollection(name, async () => {
		const items = await readFresh<Item[]>(name);
		const existing = items.find((item) => item.id === id);
		if (!existing) return fail(404, 'That record no longer exists.');
		const related = await relatedFor(name, actor);
		const clash = config.check?.(value, existing, items, related) ?? {};
		if (Object.keys(clash).length > 0) return fail(422, 'Please fix the highlighted fields.', { errors: clash });
		const updated = config.fromForm(value, existing, items, related);
		// The Bangla version is not part of the English form, so it must survive an English edit.
		if ('bn' in existing) (updated as Item & { bn?: unknown }).bn = (existing as Item & { bn?: unknown }).bn;
		let next = items.map((item) => (item.id === id ? updated : item));
		if (config.afterSave) next = config.afterSave(next, updated);
		await writeCollection(name, next);
		return ok({ id: updated.id, item: updated });
	});
}

/**
 * Saves the Bangla text of one record. The fields that are the same in both languages (a picture, a price, a rating)
 * are shown in the Bangla tab too: they are saved on the record itself, checked like an English save.
 */
async function saveBangla(name: string, id: string, config: AdminConfig, body: unknown): Promise<ApiResult> {
	if (!config.bn) return fail(400, 'This content has no Bangla version.');
	const bnForm = config.bn;
	const { value, errors } = cleanValue(bnForm.fields, body);
	if (Object.keys(errors).length > 0) return fail(422, 'Please fix the highlighted fields.', { errors });

	return withCollection(name, async () => {
		const items = await readFresh<Item[]>(name);
		const existing = items.find((item) => item.id === id);
		if (!existing) return fail(404, 'That record no longer exists.');
		const before = (existing as Item & { bn?: unknown }).bn;
		const { own, shared } = splitShared(bnForm.fields, value, before, body);
		// Bangla the form no longer shows (the fee's "/ভিজিট") is kept as it was.
		const kept = { ...(typeof before === 'object' && before !== null && !Array.isArray(before) ? (before as Record<string, unknown>) : {}), ...own };
		const bn = bnForm.normalize ? bnForm.normalize(kept) : kept;
		let record: Item = existing;
		if (shared) {
			const ctx = await contextFor();
			const englishForm = mergeShared(bnForm.fields, mergeHeld(config.fields(ctx), config.toForm(existing)), shared);
			const checked = checkedForm(config, ctx, englishForm);
			if (Object.keys(checked.errors).length > 0) return fail(422, 'Please fix the highlighted fields.', { errors: checked.errors });
			record = config.fromForm(checked.value, existing, items, await relatedFor(name));
		}
		const updated = { ...record, id: existing.id, bn };
		let next = items.map((item) => (item.id === id ? updated : item));
		if (shared && config.afterSave) next = config.afterSave(next, updated);
		await writeCollection(name, next);
		return ok({ id, item: updated });
	});
}

export async function deleteRecord(name: string, id: string): Promise<ApiResult> {
	if (!editingEnabled()) return fail(403, READ_ONLY);
	const config = withConfig(name);
	if (isResult(config)) return config;
	return withCollection(name, async () => {
		const items = await readFresh<Item[]>(name);
		if (!items.some((item) => item.id === id)) return fail(404, 'That record no longer exists.');
		await writeCollection(
			name,
			items.filter((item) => item.id !== id),
		);
		return ok();
	});
}

/** Saves the social links. With a backend they go to PUT /api/settings as `socialLinks`. Otherwise they stay in the website's own file. */
export async function saveClinicSettings(body: unknown, cookie: string | null = null): Promise<ApiResult> {
	if (!editingEnabled()) return fail(403, READ_ONLY);
	const { value, errors } = cleanValue(CLINIC_FIELDS, body);
	if (Object.keys(errors).length > 0) return fail(422, 'Please fix the highlighted fields.', { errors });
	const links: SocialLinks = socialsFromForm(value);
	if (backendEnabled()) {
		const token = doctorToken(cookie);
		if (!token) return fail(401, 'Your sign-in has ended. Please sign in again.');
		const answer = await callBackend(PATHS.backend.settings, { method: 'PUT', token, body: { socialLinks: socialsToApi(links) } });
		if (answer.status !== 200 && answer.status !== 201) {
			const message = typeof answer.data.message === 'string' ? answer.data.message : 'Could not save the social links.';
			return fail(answer.status || 502, message);
		}
		return ok({ item: links });
	}
	return withCollection('clinic', async () => {
		await writeCollection('clinic', links);
		return ok({ item: links });
	});
}

/** A booking request from the public form. Saved as a pending appointment for the doctor to confirm. */
export async function createWebsiteAppointment(request: AppointmentRequest & { website?: string }): Promise<ApiResult> {
	const chamberId = typeof request.chamber === 'string' ? request.chamber : '';
	const time = typeof request.time === 'string' ? request.time : '';
	// Honeypot: real visitors never see this field. Pretend success so bots learn nothing.
	if (request.website && request.website.trim() !== '') return ok();

	const errors = validateAppointment({ ...request, phone: typeof request.phone === 'string' ? request.phone : '' });
	const { services } = await contextFor();
	if (!errors.service && !services.includes(request.service)) errors.service = 'Please choose a service from the list.';
	if (request.date && !/^\d{4}-\d{2}-\d{2}$/.test(request.date)) errors.date = 'Please choose a valid date.';
	if (request.name.length > 120 || request.message.length > 2000) errors.message = 'That message is too long.';
	// A visitor who picked a time (the booking steps) is given that time and its serial number, or told why not.
	const place = time ? (await bookablePlaces()).find((item) => item.id === chamberId) : undefined;
	if (time && !place) errors.chamber = 'Please choose a chamber.';
	if (time && !request.date) errors.date = 'Please choose a date.';
	if (Object.keys(errors).length > 0) return fail(422, 'Please check your details.', { errors });

	// Offline sends the chamber. Online video sends the same booking with the chamber left out.
	const offline = chamberId !== '' && chamberId !== ONLINE_PLACE_ID;
	if (backendEnabled() && (offline || chamberId === ONLINE_PLACE_ID)) {
		const service = (await fetchServiceItems()).find((item) => item.name.en === request.service || item.name.bn === request.service);
		if (service) {
			const answer = await callBackend(PATHS.backend.appointments, {
				method: 'POST',
				body: {
					patientName: request.name.trim(),
					phone: typeof request.phone === 'string' ? request.phone.trim() : '',
					email: request.email.trim(),
					serviceId: service.id,
					...(offline ? { chamberId } : {}),
					appointmentDate: request.date,
					...(time ? { appointmentTime: clockToApiTime(time) } : {}),
					notes: request.message.trim(),
				},
			});
			if (answer.status === 200 || answer.status === 201) {
				const serial = typeof answer.data.serial === 'number' ? answer.data.serial : 0;
				const named = answer.data.chamberName as { en?: string } | undefined;
				return ok({ id: String(answer.data.id ?? ''), ...(serial ? { serial, time, date: request.date, place: named?.en ?? place?.name ?? '' } : {}) }, 201);
			}
			if (answer.status === 400 || answer.status === 409 || answer.status === 422) {
				const message = typeof answer.data.message === 'string' ? answer.data.message : time ? 'That time is no longer free.' : 'The appointment was not saved.';
				return fail(answer.status === 422 ? 422 : answer.status === 400 ? 400 : 409, message, { code: time ? 'taken' : 'rejected', ...(time ? { errors: { time: message } } : { errors: { message } }) });
			}
		}
	}

	if (!editingEnabled()) return fail(503, 'The server cannot store requests; use email instead.');

	return withCollection('appointments', async () => {
		const items = await readFresh<Appointment[]>('appointments');
		// Checked and saved inside the same lock, so two visitors can never be given the same time.
		const problem = place ? slotProblem(place.schedule, request.date, time, timesTaken(items, place.id, request.date)) : undefined;
		if (place && problem) {
			const text = slotProblemText(problem, place, time);
			return fail(409, text, { code: problem, errors: { time: text } });
		}
		const serial = place ? serialOf(place.schedule, time) : 0;
		const appointment: Appointment = {
			id: `apt-${Math.random().toString(36).slice(2, 10)}`,
			patient: request.name.trim(),
			service: request.service,
			date: request.date || '',
			time: place ? time : '',
			status: 'pending',
			phone: typeof request.phone === 'string' ? request.phone.trim() : '',
			email: request.email.trim(),
			note: request.message.trim(),
			source: 'website',
			createdAt: new Date().toISOString(),
			...(place ? { chamberId: place.id, serial } : {}),
		};
		await writeCollection('appointments', [appointment, ...items]);
		return ok({ id: appointment.id, ...(place ? { serial, time, date: request.date, place: place.name } : {}) }, 201);
	});
}
