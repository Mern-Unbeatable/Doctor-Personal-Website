import { describe, expect, test } from 'vitest';
import { ALLOWED_MIME, DOCUMENT_TYPES, canPreview, formatSize, inferType, matchesKind, newDocument, sortNewest, validateFile, type PatientDocument } from './documents';
import { markAllRead, markRead, notifyUpload, sortNotifications, unreadCount } from './notifications';
import { appendCall, cameraAllowed, endCall, formatDuration, initialCall, markConnected, removeCall, removeMessage, sendMessage, startCall, toggleCamera, toggleMic } from './call';
import { PORTAL_STORAGE_KEY, SAMPLE_PORTAL, addUpload, loadPortal, localizeSample, removeDocument, savePortal, updateDocument, type StorageLike } from './store';
import { PORTAL_BN } from '../i18n/bn/portal';
import { PORTAL_EN } from './text';
import { portalDateFormat } from './date-format';
import { resolveStaff } from '../staff/access';
import { SAMPLE_COMPOUNDERS } from '../staff/store';

const NOW = 1_800_000_000_000;
const file = (over: Partial<{ name: string; type: string; size: number }> = {}) => ({ name: 'blood-test.pdf', type: 'application/pdf', size: 120_000, ...over });

function memory(): StorageLike & { data: Map<string, string> } {
	const data = new Map<string, string>();
	return { data, getItem: (key) => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value) };
}

describe('uploading a document', () => {
	test('four kinds of document, and PDF, JPG, PNG and WebP files of any size', () => {
		expect([...DOCUMENT_TYPES]).toEqual(['prescription', 'report', 'document', 'image']);
		expect([...ALLOWED_MIME]).toEqual(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);
	});

	test('a good file passes, whatever its size; the wrong kind and an empty file are named', () => {
		expect(validateFile(file())).toEqual({ ok: true });
		expect(validateFile(file({ type: 'application/zip', name: 'x.zip' }))).toEqual({ ok: false, reason: 'type' });
		expect(validateFile(file({ size: 0 }))).toEqual({ ok: false, reason: 'empty' });
		expect(validateFile(file({ size: 5 * 1024 * 1024 + 1 }))).toEqual({ ok: true });
		expect(validateFile(file({ size: 500 * 1024 * 1024 }))).toEqual({ ok: true });
	});

	test('a picture is guessed to be an image, anything else a document', () => {
		expect(inferType(file({ type: 'image/png', name: 'xray.png' }))).toBe('image');
		expect(inferType(file())).toBe('document');
	});

	test('the document takes its name from the file when none is given, and keeps the facts', () => {
		const doc = newDocument({ name: '', type: 'report', file: file(), patient: '+8801712345678' }, NOW);
		expect(doc).toMatchObject({ name: 'blood-test', type: 'report', fileName: 'blood-test.pdf', mime: 'application/pdf', size: 120_000, uploadedAt: NOW, patient: '+8801712345678' });
		expect(doc.id).toMatch(/^[\w-]+$/);
		expect(newDocument({ name: '  Lab report  ', type: 'report', file: file(), patient: 'p' }, NOW).name).toBe('Lab report');
	});

	test('newest first, and the list is not changed', () => {
		const a = { uploadedAt: 1 } as PatientDocument;
		const b = { uploadedAt: 3 } as PatientDocument;
		const list = [a, b];
		expect(sortNewest(list)).toEqual([b, a]);
		expect(list).toEqual([a, b]);
	});

	test('only a picture or a PDF that was kept can be previewed', () => {
		const base = newDocument({ name: 'x', type: 'image', file: file({ type: 'image/png', name: 'x.png' }), patient: 'p', dataUrl: 'data:image/png;base64,AAAA' }, NOW);
		expect(canPreview(base)).toBe(true);
		expect(canPreview({ ...base, dataUrl: undefined })).toBe(false);
		expect(canPreview({ ...base, mime: 'application/pdf' })).toBe(true);
	});

	test('file sizes read like a person would say them', () => {
		expect(formatSize(512)).toBe('512 B');
		expect(formatSize(2048)).toBe('2 KB');
		expect(formatSize(1_572_864)).toBe('1.5 MB');
	});

	test('in Bangla, file sizes have Bangla digits and units', () => {
		expect(formatSize(512, 'bn-BD')).toBe('৫১২ বাইট');
		expect(formatSize(184_320, 'bn-BD')).toBe('১৮০ কেবি');
		expect(formatSize(1_572_864, 'bn-BD')).toBe('১.৫ এমবি');
	});

	test('in Bangla, the time says before or after noon in Bangla, not AM or PM', () => {
		const bn = portalDateFormat('bn-BD');
		const afternoon = bn.format(new Date(2026, 9, 20, 15, 30));
		expect(afternoon).toContain('৩:৩০ অপরাহ্ণ');
		expect(afternoon).not.toMatch(/[A-Za-z0-9]/);
		expect(bn.format(new Date(2026, 9, 20, 9, 5))).toContain('৯:০৫ পূর্বাহ্ণ');
		expect(portalDateFormat('en-US').format(new Date(2026, 9, 20, 15, 30))).toBe('Oct 20, 2026, 3:30 PM');
	});
});

describe('notifications', () => {
	const doc = newDocument({ name: 'Report', type: 'report', file: file(), patient: '+8801712345678' }, NOW);

	test('an upload tells the doctor and confirms to the patient, both unread, with the document linked', () => {
		const [forDoctor, forPatient] = notifyUpload(doc, NOW);
		expect(forDoctor).toMatchObject({ for: 'doctor', kind: 'document-uploaded', documentId: doc.id, documentName: 'Report', patient: '+8801712345678', read: false, at: NOW });
		expect(forPatient).toMatchObject({ for: 'patient', kind: 'document-uploaded', documentId: doc.id, read: false });
		expect(forDoctor!.id).not.toBe(forPatient!.id);
	});

	test('reading one, reading all and counting unread (per audience)', () => {
		const list = notifyUpload(doc, NOW);
		expect(unreadCount(list, 'doctor')).toBe(1);
		expect(unreadCount(list, 'patient')).toBe(1);
		const one = markRead(list, list[0]!.id);
		expect(unreadCount(one, 'doctor')).toBe(0);
		expect(unreadCount(one, 'patient')).toBe(1);
		expect(list[0]!.read).toBe(false);
		expect(unreadCount(markAllRead(list, 'patient'), 'patient')).toBe(0);
		expect(unreadCount(markAllRead(list, 'patient'), 'doctor')).toBe(1);
	});

	test('newest first', () => {
		const list = [{ at: 1 }, { at: 9 }, { at: 5 }] as never[];
		expect(sortNotifications(list).map((n: { at: number }) => n.at)).toEqual([9, 5, 1]);
	});
});

describe('calls and messages', () => {
	test('a call goes idle, connecting, in call, ended; the microphone starts on and the camera only exists in a video call', () => {
		let call = initialCall();
		expect(call).toMatchObject({ status: 'idle', mode: null });
		call = startCall(call, 'video');
		expect(call).toMatchObject({ status: 'connecting', mode: 'video', mic: true, camera: true });
		call = markConnected(call, NOW);
		expect(call).toMatchObject({ status: 'in-call', startedAt: NOW });
		expect(cameraAllowed(call)).toBe(true);
		const audio = markConnected(startCall(initialCall(), 'audio'), NOW);
		expect(audio.camera).toBe(false);
		expect(cameraAllowed(audio)).toBe(false);
	});

	test('mute and camera switches only work during a call, and the camera only in video', () => {
		expect(toggleMic(initialCall())).toEqual(initialCall());
		const video = markConnected(startCall(initialCall(), 'video'), NOW);
		expect(toggleMic(video).mic).toBe(false);
		expect(toggleCamera(video).camera).toBe(false);
		const audio = markConnected(startCall(initialCall(), 'audio'), NOW);
		expect(toggleCamera(audio).camera).toBe(false);
	});

	test('a call cannot be started while another is going on', () => {
		const video = startCall(initialCall(), 'video');
		expect(startCall(video, 'audio')).toBe(video);
	});

	test('ending a call gives a history entry with the length, and the screen goes back to idle', () => {
		const call = markConnected(startCall(initialCall(), 'audio'), NOW);
		const { state, record } = endCall(call, NOW + 95_000, 'Dr. Thomas');
		expect(state).toMatchObject({ status: 'ended' });
		expect(record).toMatchObject({ mode: 'audio', startedAt: NOW, durationSec: 95, with: 'Dr. Thomas' });
		expect(endCall(initialCall(), NOW, 'x').record).toBeNull();
		expect(startCall(state, 'video').status).toBe('connecting');
	});

	test('history keeps the newest first and at most ten', () => {
		let list: ReturnType<typeof appendCall> = [];
		for (let i = 0; i < 12; i += 1) list = appendCall(list, { id: String(i), mode: 'audio', startedAt: i, durationSec: 1, with: 'x' });
		expect(list).toHaveLength(10);
		expect(list[0]!.id).toBe('11');
	});

	test('durations read as minutes and seconds', () => {
		expect(formatDuration(5)).toBe('0:05');
		expect(formatDuration(95)).toBe('1:35');
		expect(formatDuration(3725)).toBe('62:05');
	});

	test('a message is trimmed, empty ones are ignored, and the order is kept', () => {
		let list = sendMessage([], '  Hello doctor  ', 'patient', NOW);
		expect(list).toHaveLength(1);
		expect(list[0]).toMatchObject({ text: 'Hello doctor', from: 'patient', at: NOW });
		expect(sendMessage(list, '   ', 'patient', NOW)).toBe(list);
		list = sendMessage(list, 'Hi', 'doctor', NOW + 1);
		expect(list.map((m) => m.from)).toEqual(['patient', 'doctor']);
	});
});

describe('the data both dashboards share', () => {
	test('there are examples to start with: documents, notifications, messages and a past call', () => {
		expect(SAMPLE_PORTAL.documents.length).toBeGreaterThanOrEqual(2);
		expect(SAMPLE_PORTAL.documents.some((d) => d.type === 'prescription')).toBe(true);
		expect(SAMPLE_PORTAL.notifications.some((n) => n.for === 'patient')).toBe(true);
		expect(SAMPLE_PORTAL.notifications.some((n) => n.for === 'doctor')).toBe(true);
		expect(SAMPLE_PORTAL.messages.length).toBeGreaterThan(0);
		expect(SAMPLE_PORTAL.calls.length).toBeGreaterThan(0);
	});

	test('adding an upload puts the document first and adds the two notifications', () => {
		const doc = newDocument({ name: 'Scan', type: 'image', file: file({ type: 'image/png', name: 'scan.png' }), patient: 'p' }, NOW);
		const next = addUpload(SAMPLE_PORTAL, doc, NOW);
		expect(next.documents[0]).toBe(doc);
		expect(next.documents).toHaveLength(SAMPLE_PORTAL.documents.length + 1);
		expect(next.notifications).toHaveLength(SAMPLE_PORTAL.notifications.length + 2);
		expect(SAMPLE_PORTAL.documents).not.toContain(doc);
	});

	test('what is saved comes back; nothing or damaged data gives the examples', () => {
		const storage = memory();
		expect(loadPortal(storage)).toEqual(SAMPLE_PORTAL);
		const doc = newDocument({ name: 'Scan', type: 'image', file: file(), patient: 'p' }, NOW);
		const next = addUpload(SAMPLE_PORTAL, doc, NOW);
		savePortal(storage, next);
		expect(storage.data.has(PORTAL_STORAGE_KEY)).toBe(true);
		expect(loadPortal(storage)).toEqual(next);
		storage.setItem(PORTAL_STORAGE_KEY, '{oops');
		expect(loadPortal(storage)).toEqual(SAMPLE_PORTAL);
		storage.setItem(PORTAL_STORAGE_KEY, JSON.stringify({ documents: 'no' }));
		expect(loadPortal(storage)).toEqual(SAMPLE_PORTAL);
	});

	test('a full storage does not break saving', () => {
		const full: StorageLike = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
		expect(() => savePortal(full, SAMPLE_PORTAL)).not.toThrow();
	});
});

describe('who a compounder is', () => {
	test('a registered, active number is let in with their access', () => {
		const first = SAMPLE_COMPOUNDERS.find((c) => c.active)!;
		expect(resolveStaff(SAMPLE_COMPOUNDERS, first.phone)).toEqual({ state: 'ok', compounder: first });
	});

	test('an inactive compounder and an unknown number are told apart', () => {
		const paused = SAMPLE_COMPOUNDERS.find((c) => !c.active)!;
		expect(resolveStaff(SAMPLE_COMPOUNDERS, paused.phone)).toEqual({ state: 'inactive', compounder: paused });
		expect(resolveStaff(SAMPLE_COMPOUNDERS, '+8801999999999')).toEqual({ state: 'unknown' });
	});
});

describe('deleting a document', () => {
	test('removes the document and the notifications about it, and nothing else', () => {
		const doc = newDocument({ name: 'Scan', type: 'image', file: { name: 'scan.png', type: 'image/png', size: 10 }, patient: '+880', dataUrl: 'data:x' }, 5);
		const added = addUpload(SAMPLE_PORTAL, doc, 5);
		const next = removeDocument(added, doc.id);
		expect(next.documents).toEqual(SAMPLE_PORTAL.documents);
		expect(next.notifications).toEqual(SAMPLE_PORTAL.notifications);
		expect(next.messages).toEqual(SAMPLE_PORTAL.messages);
		expect(removeDocument(SAMPLE_PORTAL, 'nope')).toEqual(SAMPLE_PORTAL);
	});
});

describe('updating a document', () => {
	const rx = SAMPLE_PORTAL.documents[0]!;

	test('a new name and kind change that document and the notifications about it, and nothing else', () => {
		const next = updateDocument(SAMPLE_PORTAL, rx.id, { name: 'Prescription, November visit', type: 'report' });
		expect(next.documents[0]).toMatchObject({ id: rx.id, name: 'Prescription, November visit', type: 'report', fileName: rx.fileName, size: rx.size });
		expect(next.documents[1]).toEqual(SAMPLE_PORTAL.documents[1]);
		expect(next.notifications.find((item) => item.documentId === rx.id)?.documentName).toBe('Prescription, November visit');
		expect(next.notifications.find((item) => item.documentId !== rx.id)).toEqual(SAMPLE_PORTAL.notifications.find((item) => item.documentId !== rx.id));
		expect(next.messages).toEqual(SAMPLE_PORTAL.messages);
	});

	test('a new file brings its own file facts, and a file too big to keep inside drops the old data address', () => {
		const withData = updateDocument(SAMPLE_PORTAL, rx.id, { dataUrl: 'data:old' });
		const next = updateDocument(withData, rx.id, { fileName: 'new.pdf', mime: 'application/pdf', size: 9000, dataUrl: undefined });
		expect(next.documents[0]).toMatchObject({ fileName: 'new.pdf', size: 9000 });
		expect('dataUrl' in next.documents[0]!).toBe(false);
	});

	test('an unknown id changes nothing, and the original is not touched', () => {
		expect(updateDocument(SAMPLE_PORTAL, 'nope', { name: 'x' })).toEqual(SAMPLE_PORTAL);
		updateDocument(SAMPLE_PORTAL, rx.id, { name: 'changed' });
		expect(SAMPLE_PORTAL.documents[0]!.name).toBe(rx.name);
	});

	test('in Bangla a renamed sample keeps the name the patient gave it, an untouched one is still Bangla', () => {
		const bangla = localizeSample(updateDocument(SAMPLE_PORTAL, rx.id, { name: 'My own name' }), PORTAL_BN);
		expect(bangla.documents[0]!.name).toBe('My own name');
		expect(bangla.notifications.find((item) => item.documentId === rx.id)?.documentName).toBe('My own name');
		expect(bangla.documents[1]!.name).toBe(PORTAL_BN['sample.doc.lab']);
	});
});

describe('deleting a message or a call', () => {
	test('one message goes and the rest stay in order; an unknown id changes nothing', () => {
		const [first, second] = SAMPLE_PORTAL.messages;
		expect(removeMessage(SAMPLE_PORTAL.messages, first!.id)).toEqual([second]);
		expect(removeMessage(SAMPLE_PORTAL.messages, 'nope')).toEqual(SAMPLE_PORTAL.messages);
	});

	test('one call goes from the history; an unknown id changes nothing', () => {
		const [record] = SAMPLE_PORTAL.calls;
		expect(removeCall(SAMPLE_PORTAL.calls, record!.id)).toEqual([]);
		expect(removeCall(SAMPLE_PORTAL.calls, 'nope')).toEqual(SAMPLE_PORTAL.calls);
	});

	test('the originals are not changed', () => {
		const before = [...SAMPLE_PORTAL.messages];
		removeMessage(SAMPLE_PORTAL.messages, before[0]!.id);
		expect(SAMPLE_PORTAL.messages).toEqual(before);
	});
});

describe('the sample data in another language', () => {
	test('English keeps the sample as it is', () => {
		expect(localizeSample(SAMPLE_PORTAL, PORTAL_EN)).toEqual(SAMPLE_PORTAL);
	});

	test('Bangla translates the sample documents, their notifications and the sample messages, and leaves real uploads alone', () => {
		const doc = newDocument({ name: 'My scan', type: 'image', file: { name: 'scan.png', type: 'image/png', size: 10 }, patient: '+880', dataUrl: 'data:x' }, 5);
		const bangla = localizeSample(addUpload(SAMPLE_PORTAL, doc, 5), PORTAL_BN);
		const names = bangla.documents.map((item) => item.name);
		expect(names).toContain('My scan');
		for (const sample of SAMPLE_PORTAL.documents) expect(names).not.toContain(sample.name);
		for (const item of bangla.notifications.filter((n) => n.documentId?.startsWith('doc-sample'))) expect(item.documentName).toMatch(/[ঀ-৲৴-৿]/);
		expect(bangla.notifications.find((n) => n.documentId === doc.id)?.documentName).toBe('My scan');
		for (const message of bangla.messages.filter((item) => item.id.startsWith('msg-sample'))) expect(message.text).toMatch(/[ঀ-৲৴-৿]/);
		expect(bangla.calls).toEqual(SAMPLE_PORTAL.calls);
	});
});

describe('a file must really be what it says', () => {
	const bytes = (...values: number[]) => new Uint8Array([...values, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, 12));
	const text = (value: string) => new TextEncoder().encode(value.padEnd(12, ' '));

	test('a real PDF, PNG, JPEG and WebP are accepted', () => {
		expect(matchesKind(text('%PDF-1.7'), 'application/pdf')).toBe(true);
		expect(matchesKind(text('  junk %PDF-1.5'), 'application/pdf')).toBe(true);
		expect(matchesKind(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a), 'image/png')).toBe(true);
		expect(matchesKind(bytes(0xff, 0xd8, 0xff, 0xe0), 'image/jpeg')).toBe(true);
		expect(matchesKind(bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50), 'image/webp')).toBe(true);
	});

	test('a renamed or broken file is refused', () => {
		expect(matchesKind(text('hello, not a pdf'), 'application/pdf')).toBe(false);
		expect(matchesKind(text('%PDF-1.7'), 'image/png')).toBe(false);
		expect(matchesKind(bytes(0xff, 0xd8), 'image/jpeg')).toBe(false);
		expect(matchesKind(new Uint8Array(0), 'image/webp')).toBe(false);
		expect(matchesKind(text('%PDF-1.7'), 'application/zip')).toBe(false);
	});
});
