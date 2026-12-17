import { describe, expect, test } from 'vitest';
import { compounderApiErrors, compounderCreateBody } from './create-body';

describe('new compounder body', () => {
	test('sends the name, the local phone and the email, and nothing else', () => {
		const body = compounderCreateBody({ name: '  Karim  ', phone: '+8801744444444', email: ' karim@example.com ', countryCode: '+880' });
		expect(body).toEqual({ fullName: 'Karim', phone: '01744444444', email: 'karim@example.com', chamberId: null });
		expect(Object.keys(body).sort()).toEqual(['chamberId', 'email', 'fullName', 'phone']);
	});

	test('a blank email stays blank, and a number that is already local is left as typed', () => {
		expect(compounderCreateBody({ name: 'Tania', phone: '01811223344', email: '', countryCode: '+880', chamberId: ' chamber-1 ' })).toEqual({
			fullName: 'Tania',
			phone: '01811223344',
			email: '',
			chamberId: 'chamber-1',
		});
	});

	test('another country keeps the full number in the one phone field', () => {
		expect(compounderCreateBody({ name: 'Ann', phone: '+14155552671', email: '', countryCode: '+1' }).phone).toBe('+14155552671');
	});

	test('a refused phone or email lands on that line', () => {
		expect(compounderApiErrors({ errors: { phone: ['This phone number is already used.'] } }, '')).toEqual({
			phone: 'This phone number is already used.',
		});
		expect(compounderApiErrors({}, 'email is not valid.')).toEqual({ email: 'email is not valid.' });
	});
});