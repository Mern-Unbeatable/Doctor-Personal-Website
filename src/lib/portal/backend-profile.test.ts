import { describe, expect, test } from 'vitest';
import type { Profile } from '../api/backend';
import { fromBackendProfile, toBackendChanges } from './backend-profile';
import { EMPTY_PROFILE, type PatientProfile } from './profile';

const FROM_BACKEND = { id: 'x', role: 'PATIENT', phone: '+8801733333333', countryCode: '+880', locale: 'BN', profile: { fullName: 'Salam', dateOfBirth: '1995-04-12', gender: 'MALE', bloodGroup: 'O_POSITIVE', email: 'salam@example.com', address: 'Dhaka', photoUrl: null, emergencyContactName: 'Karim', emergencyContactPhone: '01711111111' } } as Profile;

describe('patient profile and the backend', () => {
	test('reads what the backend sends into the form fields', () => {
		expect(fromBackendProfile(FROM_BACKEND)).toEqual({ fullName: 'Salam', email: 'salam@example.com', dateOfBirth: '1995-04-12', gender: 'male', bloodGroup: 'O+', address: 'Dhaka', emergencyName: 'Karim', emergencyPhone: '01711111111' });
	});

	test('missing or unknown values become empty fields', () => {
		const sparse = { ...FROM_BACKEND, profile: { fullName: 'A', gender: 'WHAT', bloodGroup: 'ZZ', photoUrl: null, email: null } } as Profile;
		expect(fromBackendProfile(sparse)).toEqual({ ...EMPTY_PROFILE, fullName: 'A' });
	});

	test('writes the form in the backend words', () => {
		expect(toBackendChanges(fromBackendProfile(FROM_BACKEND))).toEqual({ fullName: 'Salam', email: 'salam@example.com', dateOfBirth: '1995-04-12', gender: 'MALE', bloodGroup: 'O_POSITIVE', address: 'Dhaka', emergencyContactName: 'Karim', emergencyContactPhone: '01711111111' });
	});

	test('every blood group round-trips', () => {
		for (const group of ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const) {
			const profile: PatientProfile = { ...EMPTY_PROFILE, bloodGroup: group };
			const sent = toBackendChanges(profile).bloodGroup;
			expect(sent).toMatch(/^(A|B|AB|O)_(POSITIVE|NEGATIVE)$/);
			expect(fromBackendProfile({ ...FROM_BACKEND, profile: { ...FROM_BACKEND.profile, bloodGroup: sent } } as Profile).bloodGroup).toBe(group);
		}
	});

	test('empty fields are not sent', () => {
		expect(toBackendChanges(EMPTY_PROFILE)).toEqual({});
	});
});
