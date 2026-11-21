import { describe, expect, test } from 'vitest';
import { visitTypeOf } from '../store/collections';
import { isSampleDocument, sampleFileUrl } from '../portal/sample-file';
import { inGroup, initialsOf, searchPatients, type CarePatient } from './care';

const patient = (id: string, name: string, visitType: 'offline' | 'online', extra: Partial<CarePatient> = {}): CarePatient => ({
	id,
	name,
	age: 30,
	gender: 'Female',
	phone: '+1 415 555 0100',
	condition: 'Asthma',
	lastVisit: '2026-11-01',
	visitType,
	...extra,
});

const PATIENTS = [patient('1', 'Stacy Mitchell', 'offline'), patient('2', 'Susan Myers', 'online', { condition: 'Thyroid screening' }), patient('3', 'Robert Hayes', 'offline', { phone: '+1 628 555 0119' })];

describe('patient groups', () => {
	test('offline and online split the list, and all holds everyone', () => {
		expect(inGroup(PATIENTS, 'offline').map((p) => p.id)).toEqual(['1', '3']);
		expect(inGroup(PATIENTS, 'online').map((p) => p.id)).toEqual(['2']);
		expect(inGroup(PATIENTS, 'all')).toHaveLength(3);
		expect(inGroup(PATIENTS, 'online').length + inGroup(PATIENTS, 'offline').length).toBe(PATIENTS.length);
	});

	test('a record saved before the type existed counts as offline', () => {
		expect(visitTypeOf({})).toBe('offline');
		expect(visitTypeOf({ visitType: 'online' })).toBe('online');
		expect(visitTypeOf({ visitType: 'something else' })).toBe('offline');
	});

	test('search looks in the name, the phone and the condition, whatever the case, and every word must match', () => {
		expect(searchPatients(PATIENTS, 'STACY').map((p) => p.id)).toEqual(['1']);
		expect(searchPatients(PATIENTS, '628').map((p) => p.id)).toEqual(['3']);
		expect(searchPatients(PATIENTS, 'thyroid').map((p) => p.id)).toEqual(['2']);
		expect(searchPatients(PATIENTS, 'susan thyroid').map((p) => p.id)).toEqual(['2']);
		expect(searchPatients(PATIENTS, 'susan stacy')).toEqual([]);
		expect(searchPatients(PATIENTS, '   ')).toHaveLength(3);
	});

	test('initials are the first letters of the first two words', () => {
		expect(initialsOf('stacy mitchell')).toBe('SM');
		expect(initialsOf('Madonna')).toBe('M');
		expect(initialsOf('Ana Maria de Souza')).toBe('AM');
		expect(initialsOf('')).toBe('');
	});
});

describe('example documents', () => {
	const doc = { id: 'doc-sample-rx', name: 'Prescription, October visit', type: 'prescription' as const, patient: '+8801712345678', uploadedAt: Date.UTC(2026, 9, 20) };

	test('only the example ids are recognised', () => {
		expect(isSampleDocument({ id: 'doc-sample-lab' })).toBe(true);
		expect(isSampleDocument({ id: 'doc-abc123-xyz' })).toBe(false);
	});

	test('an example gets a small real PDF, made once', () => {
		const url = sampleFileUrl(doc);
		expect(url.startsWith('data:application/pdf;base64,')).toBe(true);
		const text = atob(url.split(',')[1]!);
		expect(text.startsWith('%PDF-1.4')).toBe(true);
		expect(text).toContain('Prescription, October visit');
		expect(text).toContain('Example document for the demonstration');
		expect(sampleFileUrl(doc)).toBe(url);
	});
});
