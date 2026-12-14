import { describe, expect, test } from 'vitest';
import { messageSocketTarget, parseCallPush } from './message-socket';

describe('message socket address', () => {
	test('the dev proxy stays on this page and the engine path keeps the prefix', () => {
		expect(messageSocketTarget('/__backend', 'http://localhost:4321')).toEqual({ url: 'http://localhost:4321', path: '/__backend/socket.io' });
	});

	test('a call push uses the incoming-call shape, and a hang-up clears it', () => {
		expect(parseCallPush('incoming-call', { incoming: { conversationId: 'c1', room: 'room', kind: 'video', callerName: 'talhaaa' } })).toMatchObject({ conversationId: 'c1', kind: 'video', callerName: 'talhaaa' });
		expect(parseCallPush('call:ring', { conversationId: 'c1', kind: 'audio', callerName: 'kamrul' })?.kind).toBe('audio');
		expect(parseCallPush('call:ended', { conversationId: 'c1' })).toBeNull();
		expect(parseCallPush('message:new', { body: 'hi' })).toBeUndefined();
		expect(parseCallPush('call:ring', { conversationId: 'c1', kind: 'video', callerName: '' })).toBeNull();
	});

	test('a full backend address is used as it is', () => {
		expect(messageSocketTarget('https://doctor-api.maktechgroup.tech/', 'https://doctor.maktechgroup.tech')).toEqual({
			url: 'https://doctor-api.maktechgroup.tech',
			path: '/socket.io',
		});
	});
});
