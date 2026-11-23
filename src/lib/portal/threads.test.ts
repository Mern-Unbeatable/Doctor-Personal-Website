import { describe, expect, test } from 'vitest';
import type { ChatMessage } from './call';
import { notifyMessage } from './notifications';
import { PORTAL_PATIENT_PHONE, samePhone } from './patient';
import { hasUnreadMessage, readThread, threadMessages, threadsOf, withThread } from './threads';

const OTHER = '+1 415 555 0142';
const message = (id: string, at: number, from: 'patient' | 'doctor', patient?: string): ChatMessage => ({ id, from, text: id, at, ...(patient ? { patient } : {}) });
const NAMES: Record<string, string> = { '01680092067': 'Stacy Mitchell' };
const nameOf = (phone: string) => (samePhone(phone, '01680092067') ? NAMES['01680092067'] : undefined);

describe('phone numbers', () => {
	test('the same number written in different ways is the same patient', () => {
		expect(samePhone('+8801680092067', '01680092067')).toBe(true);
		expect(samePhone('+880 1680-092067', '+8801680092067')).toBe(true);
		expect(samePhone('+8801680092067', OTHER)).toBe(false);
		expect(samePhone('', '')).toBe(true);
		expect(samePhone('', '+8801680092067')).toBe(false);
	});
});

describe('threads', () => {
	test('a message with no number belongs to the connected patient', () => {
		const list = [message('a', 1, 'patient'), message('b', 2, 'patient', OTHER)];
		expect(threadMessages(list, PORTAL_PATIENT_PHONE).map((item) => item.id)).toEqual(['a']);
		expect(threadMessages(list, OTHER).map((item) => item.id)).toEqual(['b']);
	});

	test('only patients with a message are listed, the newest chat first, with their names', () => {
		const list = [message('a', 1, 'patient'), message('b', 5, 'patient', OTHER), message('c', 3, 'doctor')];
		const threads = threadsOf(list, [], nameOf);
		expect(threads.map((thread) => thread.name)).toEqual([OTHER, 'Stacy Mitchell']);
		expect(threads[1]!.messages.map((item) => item.id)).toEqual(['a', 'c']);
		expect(threadsOf([], [], nameOf)).toEqual([]);
	});

	test('a patient stays in the list after the chat is read', () => {
		const list = [message('a', 1, 'patient')];
		const unread = notifyMessage([], 'doctor', PORTAL_PATIENT_PHONE, 2);
		expect(threadsOf(list, unread, nameOf)[0]!.unread).toBe(1);
		const read = readThread(unread, PORTAL_PATIENT_PHONE);
		expect(threadsOf(list, read, nameOf)).toHaveLength(1);
		expect(threadsOf(list, read, nameOf)[0]!.unread).toBe(0);
	});

	test('the unread number counts the patient’s messages after the doctor’s last answer', () => {
		const list = [message('a', 1, 'patient'), message('b', 2, 'doctor'), message('c', 3, 'patient'), message('d', 4, 'patient')];
		expect(threadsOf(list, notifyMessage([], 'doctor', PORTAL_PATIENT_PHONE, 5), nameOf)[0]!.unread).toBe(2);
	});

	test('reading one patient’s chat leaves the others unread', () => {
		const both = notifyMessage(notifyMessage([], 'doctor', PORTAL_PATIENT_PHONE, 1), 'doctor', OTHER, 2);
		expect(both.filter((item) => !item.read)).toHaveLength(2);
		const next = readThread(both, OTHER);
		expect(hasUnreadMessage(next, OTHER)).toBe(false);
		expect(hasUnreadMessage(next, PORTAL_PATIENT_PHONE)).toBe(true);
		expect(readThread(next, OTHER)).toBe(next);
	});

	test('changing one thread keeps the others and the time order', () => {
		const list = [message('a', 1, 'patient'), message('b', 2, 'patient', OTHER)];
		const next = withThread(list, PORTAL_PATIENT_PHONE, [message('a', 1, 'patient'), message('c', 3, 'doctor')]);
		expect(next.map((item) => item.id)).toEqual(['a', 'b', 'c']);
		expect(next.every((item) => item.patient)).toBe(true);
		expect(withThread(next, PORTAL_PATIENT_PHONE, []).map((item) => item.id)).toEqual(['b']);
	});
});
