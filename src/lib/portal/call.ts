/**
 * Video and audio calls between patient and doctor. MOCK: only the screen states are real (start, connect, mute,
 * camera, end, history). No sound or picture is sent; a real call service plugs in behind the same states later.
 */

export type CallMode = 'video' | 'audio';
export type CallStatus = 'idle' | 'connecting' | 'in-call' | 'ended';

export interface CallState {
	status: CallStatus;
	mode: CallMode | null;
	mic: boolean;
	camera: boolean;
	startedAt?: number;
}

export interface CallRecord {
	id: string;
	mode: CallMode;
	startedAt: number;
	durationSec: number;
	with: string;
}

export interface ChatMessage {
	id: string;
	from: 'patient' | 'doctor';
	text: string;
	at: number;
	/** The patient's phone number. A message without one is the connected patient's (see threads.ts). */
	patient?: string;
	/** A document the doctor sent in the chat: the message shows it as a card with a way to open it. */
	documentId?: string;
	documentName?: string;
	/** A call that took place: the chat shows it as a card, so both sides can see it (and call again). */
	call?: { mode: CallMode; durationSec: number };
}

const MAX_HISTORY = 10;
const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;

export const initialCall = (): CallState => ({ status: 'idle', mode: null, mic: true, camera: false });

/** The signed-in person started this ring. Their own name must not open the incoming screen. */
export function callerIsSelf(callerName: string, names: readonly string[]): boolean {
	const caller = callerName.trim().toLowerCase();
	if (!caller) return false;
	return names.some((name) => name.trim().toLowerCase() === caller);
}

/** A new call can start when none is going on (a call that just ended does not count). */
export function startCall(state: CallState, mode: CallMode): CallState {
	if (state.status === 'connecting' || state.status === 'in-call') return state;
	return { status: 'connecting', mode, mic: true, camera: mode === 'video' };
}

export const markConnected = (state: CallState, now: number): CallState => (state.status === 'connecting' ? { ...state, status: 'in-call', startedAt: now } : state);

export const cameraAllowed = (state: CallState): boolean => state.mode === 'video';

export const toggleMic = (state: CallState): CallState => (state.status === 'in-call' ? { ...state, mic: !state.mic } : state);

export const toggleCamera = (state: CallState): CallState => (state.status === 'in-call' && cameraAllowed(state) ? { ...state, camera: !state.camera } : state);

/** Ends the call. A call that was really going on leaves a history record; one that never connected does not. */
export function endCall(state: CallState, now: number, withName: string): { state: CallState; record: CallRecord | null } {
	if (state.status !== 'connecting' && state.status !== 'in-call') return { state, record: null };
	const ended: CallState = { ...initialCall(), status: 'ended' };
	if (state.status !== 'in-call' || !state.mode || state.startedAt === undefined) return { state: ended, record: null };
	const durationSec = Math.round((now - state.startedAt) / MS_PER_SECOND);
	return { state: ended, record: { id: `call-${state.startedAt}`, mode: state.mode, startedAt: state.startedAt, durationSec, with: withName } };
}

export const appendCall = (list: readonly CallRecord[], record: CallRecord): CallRecord[] => [record, ...list].slice(0, MAX_HISTORY);

export function formatDuration(totalSeconds: number): string {
	const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
	const seconds = totalSeconds % SECONDS_PER_MINUTE;
	return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/** Adds a message to the end. Empty messages are ignored (the same list comes back). */
export function sendMessage(list: readonly ChatMessage[], text: string, from: ChatMessage['from'], now: number): readonly ChatMessage[] {
	const trimmed = text.trim();
	if (!trimmed) return list;
	return [...list, { id: `msg-${now}-${list.length}`, from, text: trimmed, at: now }];
}

/** The chat without one message (the same list comes back when there is no such message). */
export const removeMessage = (list: readonly ChatMessage[], id: string): ChatMessage[] => list.filter((message) => message.id !== id);

/** The call history without one call. */
export const removeCall = (list: readonly CallRecord[], id: string): CallRecord[] => list.filter((record) => record.id !== id);
