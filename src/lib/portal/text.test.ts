import { describe, expect, test } from 'vitest';
import { PORTAL_BN } from '../i18n/bn/portal';
import { PERMISSION_ACTIONS, PERMISSION_MODULES } from '../staff/permissions';
import { PORTAL_EN, portalText } from './text';

const BANGLA = /[ঀ-৲৴-৿]/;
const markers = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
/** Keys whose Bangla is a code or only {markers}, not words. */
const NOT_WORDS = new Set(['portal.dateLocale', 'patient.appointment.when']);

describe('dashboard words in English and Bangla', () => {
	test('Bangla has exactly the same keys as English', () => {
		expect(Object.keys(PORTAL_BN).sort()).toEqual(Object.keys(PORTAL_EN).sort());
	});

	test('every Bangla text is written in Bangla and none is empty', () => {
		for (const [key, text] of Object.entries(PORTAL_BN)) {
			expect(text.trim(), key).not.toBe('');
			if (!NOT_WORDS.has(key)) expect(BANGLA.test(text), key).toBe(true);
		}
	});

	test('both languages fill in the same {markers}', () => {
		for (const key of Object.keys(PORTAL_EN) as (keyof typeof PORTAL_EN)[]) expect(markers(PORTAL_BN[key]), key).toEqual(markers(PORTAL_EN[key]));
	});

	test('no long dash in any text', () => {
		for (const text of [...Object.values(PORTAL_EN), ...Object.values(PORTAL_BN)]) expect(/[–—]/.test(text), text).toBe(false);
	});

	test('a full sentence ends with the Bangla danda, a question mark or a colon', () => {
		for (const [key, text] of Object.entries(PORTAL_BN)) {
			if (text.length < 40 || NOT_WORDS.has(key)) continue;
			// a text that ends with a {marker} is a list that is filled in (for example the demo numbers)
			expect(/[।?!:]$|\.\.\.$|"$|\}$/.test(text), `${key}: ${text.slice(-12)}`).toBe(true);
		}
	});

	test('every module and every action has a label', () => {
		for (const module of PERMISSION_MODULES) expect(PORTAL_EN[`module.${module.id}`], module.id).toBeTruthy();
		for (const action of PERMISSION_ACTIONS) expect(PORTAL_EN[`action.${action}`], action).toBeTruthy();
	});

	test('portalText gives the language asked for', () => {
		expect(portalText('en')).toBe(PORTAL_EN);
		expect(portalText('bn')).toBe(PORTAL_BN);
	});
});
