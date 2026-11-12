import { describe, expect, test } from 'vitest';
import { phoneLoginAllowed } from './doctor-login';

const PHONE = '+8801712345678';

describe('doctor sign-in with a phone number only (for trying the site on your own computer)', () => {
	test('it is never allowed on a live site, whatever number is given', () => {
		expect(phoneLoginAllowed({ dev: false }, PHONE)).toBe(false);
		expect(phoneLoginAllowed({ dev: false, doctorPhone: PHONE }, PHONE)).toBe(false);
	});

	test('on your own computer any proper number is accepted when no doctor number is set', () => {
		expect(phoneLoginAllowed({ dev: true }, PHONE)).toBe(true);
		expect(phoneLoginAllowed({ dev: true, doctorPhone: '' }, PHONE)).toBe(true);
		expect(phoneLoginAllowed({ dev: true, doctorPhone: '   ' }, PHONE)).toBe(true);
	});

	test('when a doctor number is set, only that number is accepted, however it is written', () => {
		expect(phoneLoginAllowed({ dev: true, doctorPhone: PHONE }, PHONE)).toBe(true);
		expect(phoneLoginAllowed({ dev: true, doctorPhone: '+880 1712-345678' }, PHONE)).toBe(true);
		expect(phoneLoginAllowed({ dev: true, doctorPhone: PHONE }, '+8801812345678')).toBe(false);
	});

	test('something that is not a phone number is refused', () => {
		for (const bad of ['', 'abc', '12', '+88', 'javascript:alert(1)']) expect(phoneLoginAllowed({ dev: true }, bad)).toBe(false);
	});
});
