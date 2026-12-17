import { describe, expect, test } from 'vitest';
import { messageRecord, toChatMessage } from './api';

const line = {
	id: 'a00da02a-f7f1-448a-8ca6-a24ab2b78b50',
	body: 'hi',
	call: null,
	mine: true,
	senderName: 'talhaaa',
	createdAt: '2026-12-17T09:28:44.247Z',
	createdAtText: 'Dec 17, 2026, 3.28 PM',
};

describe('message responses', () => {
	test('a list whose first item is the object is the same as the object', () => {
		expect(messageRecord([{ conversationId: 'c1', messages: [] }])?.conversationId).toBe('c1');
		expect(messageRecord({ items: [{ conversationId: 'c1' }] })?.items).toHaveLength(1);
		expect(messageRecord([])).toBeNull();
	});

	test('mine follows the token, and call null is a written line', () => {
		expect(toChatMessage(line, 'patient')).toMatchObject({ from: 'patient', text: 'hi' });
		expect(toChatMessage(line, 'patient').call).toBeUndefined();
		expect(toChatMessage({ ...line, mine: false }, 'doctor')).toMatchObject({ from: 'patient', text: 'hi' });
		expect(toChatMessage({ ...line, mine: true, call: { mode: 'audio', durationSec: 4 } }, 'doctor').call).toEqual({ mode: 'audio', durationSec: 4 });
	});
});
