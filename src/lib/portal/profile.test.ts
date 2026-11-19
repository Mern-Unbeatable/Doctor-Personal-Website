import { describe, expect, it } from 'vitest';
import { cleanProfile, EMPTY_PROFILE, filledCount, loadProfile, profileKey, profileProblem, saveProfile } from './profile';

const NOW = new Date('2026-11-19T10:00:00Z');
const memory = () => {
	const data = new Map<string, string>();
	return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value) };
};

describe('profile', () => {
	it('accepts an empty profile and a full, correct one', () => {
		expect(profileProblem(EMPTY_PROFILE, NOW)).toBeNull();
		expect(profileProblem({ ...EMPTY_PROFILE, email: 'a@b.com', dateOfBirth: '1990-02-28', emergencyPhone: '+880 1711-111111' }, NOW)).toBeNull();
	});

	it('names the first thing that is wrong', () => {
		expect(profileProblem({ ...EMPTY_PROFILE, email: 'a@b' }, NOW)).toBe('email');
		expect(profileProblem({ ...EMPTY_PROFILE, dateOfBirth: '2026-11-20' }, NOW)).toBe('birth');
		expect(profileProblem({ ...EMPTY_PROFILE, dateOfBirth: '2025-02-30' }, NOW)).toBe('birth');
		expect(profileProblem({ ...EMPTY_PROFILE, emergencyPhone: '12ab' }, NOW)).toBe('emergencyPhone');
		expect(profileProblem({ ...EMPTY_PROFILE, emergencyPhone: '1234' }, NOW)).toBe('emergencyPhone');
	});

	it('saves and loads per phone number, and a damaged value becomes empty fields', () => {
		const store = memory();
		expect(loadProfile(store, '+1')).toEqual(EMPTY_PROFILE);
		expect(saveProfile(store, '+1', { ...EMPTY_PROFILE, fullName: 'Rahim', gender: 'male' })).toBe(true);
		expect(loadProfile(store, '+1').fullName).toBe('Rahim');
		expect(loadProfile(store, '+2')).toEqual(EMPTY_PROFILE);
		store.setItem(profileKey('+3'), '{broken');
		expect(loadProfile(store, '+3')).toEqual(EMPTY_PROFILE);
	});

	it('drops values that are not allowed and counts the filled details', () => {
		const profile = cleanProfile({ fullName: '  Rahim  ', gender: 'robot', bloodGroup: 'O+', email: 5 });
		expect(profile).toMatchObject({ fullName: 'Rahim', gender: '', bloodGroup: 'O+', email: '' });
		expect(filledCount(profile)).toBe(2);
	});
});
