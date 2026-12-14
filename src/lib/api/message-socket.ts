import { io, type Socket } from 'socket.io-client';
import type { IncomingCall } from './backend';
import { liveToken } from '../state/auth';

const QUIET = new Set(['connect', 'disconnect', 'connect_error']);
const POKE_MS = 200;

/** Where the Socket.IO client connects. A relative backend address (the dev proxy) stays on this page's origin. */
export function messageSocketTarget(backendUrl: string, pageOrigin: string): { url: string; path: string } {
	const trimmed = backendUrl.trim().replace(/\/+$/, '');
	if (trimmed.startsWith('/')) return { url: pageOrigin, path: `${trimmed}/socket.io` };
	return { url: trimmed, path: '/socket.io' };
}

const CALL_END = new Set(['call:ended', 'call:end', 'call:cancelled', 'call:canceled', 'call:hangup', 'call:declined']);
const CALL_EVENTS = new Set(['call', 'call:ring', 'call:incoming', 'call:started', 'incoming-call', 'incomingCall']);

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

function asCall(value: unknown): IncomingCall | null {
	if (!isRecord(value) || typeof value.conversationId !== 'string' || value.conversationId === '') return null;
	const kind = value.kind === 'video' ? 'video' : value.kind === 'audio' ? 'audio' : null;
	if (!kind || typeof value.callerName !== 'string' || value.callerName.trim() === '') return null;
	return { conversationId: value.conversationId, room: typeof value.room === 'string' ? value.room : '', kind, callerName: value.callerName };
}

/**
 * A socket push that is a call. `null` means the ring ended. `undefined` means this event is not a call.
 * The shape is the same as GET /api/messages/incoming-call: `{ incoming }` or the call itself.
 */
export function parseCallPush(event: string, payload: unknown): IncomingCall | null | undefined {
	if (CALL_END.has(event)) return null;
	const record = Array.isArray(payload) ? payload[0] : payload;
	if (!isRecord(record)) return CALL_EVENTS.has(event) ? null : undefined;
	if ('incoming' in record && (record.incoming === null || record.incoming === undefined)) return null;
	const call = asCall(record.incoming) ?? asCall(record);
	if (call) return call;
	return CALL_EVENTS.has(event) ? null : undefined;
}

export interface MessageSocket {
	/** The chat that is open. The server is told when it changes. */
	join: (conversationId: string | null) => void;
	/** Tells the open chat that this side started or ended a call. The other side receives it if the server relays it. */
	signal: (kind: 'audio' | 'video' | null, conversationId: string) => void;
	close: () => void;
}

/**
 * The live connection for Messages. Sending, loading and clearing stay on the HTTP APIs.
 * Any push from the server runs `onActivity`, and that reads the thread again, so nothing the HTTP response carries is dropped.
 */
export function openMessageSocket(backendUrl: string, onActivity: () => void, onCall?: (call: IncomingCall | null) => void): MessageSocket {
	if (!backendUrl || typeof window === 'undefined') return { join() {}, signal() {}, close() {} };
	const target = messageSocketTarget(backendUrl, window.location.origin);
	const socket: Socket = io(target.url, {
		path: target.path,
		autoConnect: false,
		reconnection: true,
		reconnectionAttempts: 8,
		reconnectionDelay: 1000,
		reconnectionDelayMax: 8000,
		auth: (done) => done({ token: liveToken() ?? '' }),
	});

	let conversationId: string | null = null;
	let joined: string | null = null;
	let pokeTimer = 0;

	const poke = () => {
		window.clearTimeout(pokeTimer);
		pokeTimer = window.setTimeout(onActivity, POKE_MS);
	};

	const syncRoom = () => {
		if (!socket.connected) return;
		if (joined && joined !== conversationId) {
			socket.emit('conversation:leave', joined);
			socket.emit('conversation:leave', { conversationId: joined });
			joined = null;
		}
		if (!conversationId || conversationId === joined) return;
		socket.emit('conversation:join', conversationId);
		socket.emit('conversation:join', { conversationId });
		joined = conversationId;
	};

	socket.on('connect', () => {
		syncRoom();
		poke();
	});
	socket.onAny((event, payload) => {
		if (QUIET.has(event)) return;
		const call = parseCallPush(event, payload);
		if (call !== undefined) onCall?.(call);
		poke();
	});
	socket.connect();

	return {
		join(id) {
			conversationId = id;
			syncRoom();
		},
		signal(kind, id) {
			if (!socket.connected || !id) return;
			if (kind) socket.emit('call:ring', { conversationId: id, kind });
			else socket.emit('call:ended', { conversationId: id });
		},
		close() {
			window.clearTimeout(pokeTimer);
			if (joined) {
				socket.emit('conversation:leave', joined);
				socket.emit('conversation:leave', { conversationId: joined });
			}
			socket.removeAllListeners();
			socket.close();
		},
	};
}
