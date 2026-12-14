import { describe, expect, test } from 'vitest';
import type { FeePlan } from '../fees/content';
import { toClinicView, toOnlineSchedule, onlineFeeText, socialsFromApi, socialsToApi } from './convert';
import { changesFor, emptySettingsForm, formFromSettings, fullBody, settingsProblemText, validateSettings } from './form';
import { SETTINGS_RECORD } from './sample';

describe('the settings as a page shows them', () => {
	test('the English page has the English texts, in order', () => {
		const view = toClinicView(SETTINGS_RECORD, 'en');
		expect(view.email).toBe('clinic@example.com');
		expect(view.location).toEqual(['120 Market Street', 'San Francisco, CA']);
		expect(view.hours).toEqual([{ days: 'Mon - Fri', hours: '10:00 AM - 05:00 PM' }]);
		expect(view.schedule[0]).toEqual({ week: 'Sat - Sun', place: 'City Care Chamber', timing: '10:00 AM - 02:00 PM' });
	});

	test('the Bangla page uses the Bangla text and falls back to English where there is none', () => {
		const view = toClinicView(SETTINGS_RECORD, 'bn');
		expect(view.location).toEqual(['১২০ মার্কেট স্ট্রিট', 'San Francisco, CA']);
		expect(view.hours[0]).toEqual({ days: 'সোম - শুক্র', hours: '10:00 AM - 05:00 PM' });
		expect(view.schedule[0]!.place).toBe('সিটি কেয়ার চেম্বার');
	});

	test('without saved settings every part is empty and nothing can be booked online', () => {
		expect(toClinicView(null, 'en')).toEqual({ email: '', phone: '', location: [], hours: [], schedule: [] });
		expect(toOnlineSchedule(null).days).toEqual([]);
	});

	test('social links split by placement, and a save sends them back as socialLinks', () => {
		const links = socialsFromApi(
			[
				{ id: '1', placement: 'FOOTER', network: 'FACEBOOK', label: { bn: '', en: 'Facebook' }, url: 'https://facebook.com/clinic', sortOrder: 0 },
				{ id: '2', placement: 'CONTACT', network: 'INSTAGRAM', label: { bn: '', en: 'Instagram' }, url: 'https://instagram.com/clinic', sortOrder: 1 },
			],
			'en',
		);
		expect(links.footerSocials).toEqual([{ id: 'facebook', label: 'Facebook', href: 'https://facebook.com/clinic' }]);
		expect(links.contactSocials).toEqual([{ id: 'instagram', label: 'Instagram', href: 'https://instagram.com/clinic' }]);
		expect(socialsToApi(links)).toEqual([
			{ placement: 'CONTACT', network: 'INSTAGRAM', label: { en: 'Instagram', bn: '' }, url: 'https://instagram.com/clinic' },
			{ placement: 'FOOTER', network: 'FACEBOOK', label: { en: 'Facebook', bn: '' }, url: 'https://facebook.com/clinic' },
		]);
	});

	test('the online hours are the days as numbers and the times', () => {
		expect(toOnlineSchedule(SETTINGS_RECORD)).toMatchObject({ days: [1, 3, 5], from: '10:00', to: '17:00' });
	});

	test('the online fee shows the price of every online plan, once each', () => {
		const plan = (category: 'online' | 'offline', price: string): FeePlan => ({ id: price + category, category, name: 'x', price, period: '', featured: false, includesLabel: '', features: [], cta: { label: '', href: '' } });
		expect(onlineFeeText([plan('online', '৳600'), plan('offline', '৳800'), plan('online', '৳800'), plan('online', '৳600')])).toBe('৳600 / ৳800');
		expect(onlineFeeText([plan('offline', '৳800')])).toBe('');
	});
});

describe('the settings form', () => {
	test('the saved settings fill the form', () => {
		const form = formFromSettings(SETTINGS_RECORD);
		expect(form.addressEn).toBe('120 Market Street\nSan Francisco, CA');
		expect(form.addressBn).toBe('১২০ মার্কেট স্ট্রিট\n');
		expect(form.online.days).toMatchObject({ monday: true, tuesday: false, friday: true });
		expect(form.timings[0]!.placeBn).toBe('সিটি কেয়ার চেম্বার');
	});

	test('each part sends only its own fields, and the Bangla line stays beside its English line', () => {
		const form = formFromSettings(SETTINGS_RECORD);
		expect(Object.keys(changesFor('contact', form))).toEqual(['clinicEmail', 'clinicPhone', 'addresses']);
		expect(changesFor('contact', form).addresses).toEqual([
			{ line: { en: '120 Market Street', bn: '১২০ মার্কেট স্ট্রিট' } },
			{ line: { en: 'San Francisco, CA', bn: '' } },
		]);
		expect(changesFor('hours', form)).toEqual({ openingHours: [{ daysLabel: { en: 'Mon - Fri', bn: 'সোম - শুক্র' }, hoursLabel: { en: '10:00 AM - 05:00 PM', bn: '' } }] });
		expect(changesFor('online', form)).toEqual({ onlineOpenDays: ['MONDAY', 'WEDNESDAY', 'FRIDAY'], onlineOpensAt: '10:00 AM', onlineClosesAt: '05:00 PM' });
	});

	test('the first save sends every part', () => {
		expect(Object.keys(fullBody(formFromSettings(SETTINGS_RECORD))).sort()).toEqual(['addresses', 'appointmentTimings', 'clinicEmail', 'clinicPhone', 'onlineClosesAt', 'onlineOpenDays', 'onlineOpensAt', 'openingHours']);
	});

	test('a good form has no problems', () => {
		const form = formFromSettings(SETTINGS_RECORD);
		for (const part of ['contact', 'hours', 'timing', 'online'] as const) expect(validateSettings(part, form), part).toEqual({});
	});

	test('the contact part needs an email, a phone and an address', () => {
		const errors = validateSettings('contact', { ...emptySettingsForm(), email: 'nope' });
		expect(Object.keys(errors).sort()).toEqual(['addressEn', 'email', 'phone']);
	});

	test('more Bangla address lines than English lines are refused', () => {
		const form = { ...formFromSettings(SETTINGS_RECORD), addressBn: 'এক\nদুই\nতিন' };
		expect(validateSettings('contact', form)).toHaveProperty('addressBn');
	});

	test('a row needs its English texts', () => {
		const form = formFromSettings(SETTINGS_RECORD);
		form.hours[0]!.hoursEn = ' ';
		form.timings[0]!.placeEn = '';
		expect(validateSettings('hours', form)).toHaveProperty(['hours.0']);
		expect(validateSettings('timing', form)).toHaveProperty(['timing.0']);
	});

	test('the online hours need a day and a closing time after the opening time', () => {
		const form = formFromSettings(SETTINGS_RECORD);
		form.online.days = { ...form.online.days, monday: false, wednesday: false, friday: false };
		expect(validateSettings('online', form)).toHaveProperty(['online.days']);
		const backwards = formFromSettings(SETTINGS_RECORD);
		backwards.online.from = '18:00';
		expect(validateSettings('online', backwards)).toHaveProperty(['online.to']);
	});

	test('a refusal is explained in words', () => {
		expect(settingsProblemText(403, '')).toContain('permission');
		expect(settingsProblemText(0, '')).toContain('cannot be reached');
		expect(settingsProblemText(422, 'clinicEmail is not valid.')).toBe('clinicEmail is not valid.');
	});
});
