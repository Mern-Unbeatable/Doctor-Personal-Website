import type { Bilingual, ChamberRecord, FeeBody, FeeChanges, FeeRecord, FeeType } from '../api/backend';
import { DEFAULTS } from './convert';

/** The fee form in the dashboard. The Bangla parts are optional: the backend keeps them empty and the Bangla pages then show the English. */
export interface FeeForm {
	nameEn: string;
	nameBn: string;
	type: 'offline' | 'online';
	/** Typed, so it can be checked: digits only (a ৳ or $ sign is dropped). */
	price: string;
	descriptionEn: string;
	descriptionBn: string;
	durationEn: string;
	durationBn: string;
	highlighted: boolean;
	showOnWebsite: boolean;
	/** One item per line; the Bangla line is the translation of the English line at the same place. */
	itemsEn: string;
	itemsBn: string;
	buttonEn: string;
	buttonBn: string;
	/** Offline only: the chamber the plan is for. Its name and fee fill the plan's name and price. */
	chamberId: string;
}

export type FeeFormErrors = Partial<Record<'chamber' | 'nameEn' | 'price' | 'itemsEn' | 'itemsBn', string>>;

/** The chosen chamber's name and fee go into the plan, so they are never typed twice. */
export const withChamber = (form: FeeForm, chamber: Pick<ChamberRecord, 'id' | 'name' | 'offlineFeeText'>): FeeForm => ({
	...form,
	chamberId: chamber.id,
	nameEn: chamber.name.en?.trim() ?? '',
	nameBn: chamber.name.bn?.trim() ?? '',
	price: chamber.offlineFeeText,
});

export const emptyFeeForm = (type: 'offline' | 'online' = 'offline'): FeeForm => ({
	chamberId: '',
	nameEn: '',
	nameBn: '',
	type,
	price: '',
	descriptionEn: '',
	descriptionBn: '',
	durationEn: '',
	durationBn: '',
	highlighted: false,
	showOnWebsite: true,
	itemsEn: '',
	itemsBn: '',
	buttonEn: '',
	buttonBn: '',
});

export const typeOf = (form: Pick<FeeForm, 'type'>): FeeType => (form.type === 'online' ? 'ONLINE' : 'OFFLINE');

export const formFromFee = (record: FeeRecord): FeeForm => ({
	chamberId: record.chamberId ?? '',
	nameEn: record.name.en ?? '',
	nameBn: record.name.bn ?? '',
	type: record.type === 'ONLINE' ? 'online' : 'offline',
	price: record.priceText,
	descriptionEn: record.shortDescription?.en ?? '',
	descriptionBn: record.shortDescription?.bn ?? '',
	durationEn: record.duration?.en ?? '',
	durationBn: record.duration?.bn ?? '',
	highlighted: record.highlighted,
	showOnWebsite: record.showOnWebsite,
	itemsEn: record.includedItems.map((item) => item.en).join('\n'),
	itemsBn: record.includedItems.map((item) => item.bn).join('\n'),
	buttonEn: record.buttonText?.en ?? '',
	buttonBn: record.buttonText?.bn ?? '',
});

const BANGLA_DIGITS = '০১২৩৪৫৬৭৮৯';
export const latinDigits = (text: string): string => text.replace(/[০-৯]/g, (digit) => String(BANGLA_DIGITS.indexOf(digit)));
export const banglaDigits = (text: string): string => text.replace(/\d/g, (digit) => BANGLA_DIGITS[Number(digit)]!);

/** "৳ 800" -> "800": the amount as the backend keeps it, or '' when it is not a number. */
export function priceOf(text: string): string {
	const value = latinDigits(text.trim()).replace(/^[$৳]\s*/, '').replace(/,/g, '');
	return /^\d+(\.\d{1,2})?$/.test(value) ? value : '';
}

const lines = (text: string): string[] => text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);

/** What is wrong with the form, by field. */
export function validateFeeForm(form: FeeForm): FeeFormErrors {
	const errors: FeeFormErrors = {};
	if (form.type === 'offline' && !form.chamberId) errors.chamber = 'Please choose the chamber this plan is for.';
	if (!form.nameEn.trim()) errors.nameEn = 'Please write the plan name in English.';
	if (!form.price.trim()) errors.price = 'Please write the price.';
	else if (!priceOf(form.price)) errors.price = 'The price is a number in taka, for example 800.';
	const items = lines(form.itemsEn);
	if (items.length === 0) errors.itemsEn = 'Please write at least one item that is included.';
	if (lines(form.itemsBn).length > items.length) errors.itemsBn = 'There are more Bangla lines than English lines. Each Bangla line translates the English line at the same place.';
	return errors;
}

const both = (en: string, bn: string): Bilingual | null => (en.trim() || bn.trim() ? { en: en.trim(), bn: bn.trim() } : null);

const sameText = (a: Bilingual | null | undefined, b: Bilingual | null | undefined): boolean => (a?.en ?? '') === (b?.en ?? '') && (a?.bn ?? '') === (b?.bn ?? '');

function itemsOf(form: FeeForm): Bilingual[] {
	const bn = lines(form.itemsBn);
	return lines(form.itemsEn).map((en, index) => ({ en, bn: bn[index] ?? '' }));
}

function buttonOf(form: FeeForm): Bilingual {
	const en = form.buttonEn.trim();
	const bn = form.buttonBn.trim();
	if (!en && !bn) return { ...DEFAULTS.button };
	return { en: en || DEFAULTS.button.en, bn: bn || (en ? '' : DEFAULTS.button.bn) };
}

/** The "per visit" / "per session" words of a new plan (a saved plan keeps its own). */
export const defaultPerLabel = (type: 'offline' | 'online'): Bilingual => ({ ...(type === 'online' ? DEFAULTS.perSession : DEFAULTS.perVisit) });

/** A new plan. */
export function bodyFromForm(form: FeeForm): FeeBody {
	const description = both(form.descriptionEn, form.descriptionBn);
	const duration = both(form.durationEn, form.durationBn);
	return {
		name: { en: form.nameEn.trim(), bn: form.nameBn.trim() },
		type: typeOf(form),
		priceText: priceOf(form.price),
		perLabel: defaultPerLabel(form.type),
		...(description ? { shortDescription: description } : {}),
		...(duration ? { duration } : {}),
		highlighted: form.highlighted,
		showOnWebsite: form.showOnWebsite,
		includedItems: itemsOf(form),
		buttonText: buttonOf(form),
	};
}

/** Only what differs from the saved plan (nothing when nothing changed). A cleared description or duration is sent as null. */
export function changesFromForm(record: FeeRecord, form: FeeForm): FeeChanges {
	const next = bodyFromForm(form);
	const changes: FeeChanges = {};
	if (!sameText(next.name, record.name)) changes.name = next.name;
	if (next.type !== record.type) changes.type = next.type;
	if (next.priceText !== record.priceText) changes.priceText = next.priceText;
	const description = next.shortDescription ?? null;
	if (!sameText(description, record.shortDescription)) changes.shortDescription = description;
	const duration = next.duration ?? null;
	if (!sameText(duration, record.duration)) changes.duration = duration;
	if (next.highlighted !== record.highlighted) changes.highlighted = next.highlighted;
	if (next.showOnWebsite !== record.showOnWebsite) changes.showOnWebsite = next.showOnWebsite;
	const items = next.includedItems ?? [];
	if (items.length !== record.includedItems.length || items.some((item, index) => !sameText(item, record.includedItems[index]))) changes.includedItems = items;
	if (next.buttonText && (record.buttonText || form.buttonEn.trim() || form.buttonBn.trim()) && !sameText(next.buttonText, record.buttonText)) changes.buttonText = next.buttonText;
	return changes;
}

/** The All / Offline / Online choice on the fees list. All is the page with no filter. */
export type FeeListFilter = 'all' | 'OFFLINE' | 'ONLINE';

export function feeListFilter(search: string): FeeListFilter {
	const value = new URLSearchParams(search).get('filter');
	return value === 'OFFLINE' || value === 'ONLINE' ? value : 'all';
}

/** The fees list, still on the tab the doctor was using. */
export function feeListHref(filter: FeeListFilter): string {
	return filter === 'all' ? '/dashboard/fees' : `/dashboard/fees?filter=${filter}`;
}

/** The add or edit page, carrying that same tab back after save. */
export function feeEditorHref(id: string | null, filter: FeeListFilter): string {
	const path = id ? `/dashboard/fees/${encodeURIComponent(id)}` : '/dashboard/fees/new';
	return filter === 'all' ? path : `${path}?filter=${filter}`;
}

/** The words for something that went wrong with a fee plan, in plain language. `status` is the backend's answer (0: it could not be reached). */
export function feeProblemText(status: number, said: string): string {
	if (status === 401) return 'Your sign-in has ended. Please sign in again.';
	if (status === 403) return 'You do not have permission to change the fees.';
	if (status === 404) return 'This fee plan no longer exists. The list will be refreshed.';
	if (status === 0) return 'The server cannot be reached. Please check your connection and try again.';
	return said || 'Something went wrong. Please try again.';
}
