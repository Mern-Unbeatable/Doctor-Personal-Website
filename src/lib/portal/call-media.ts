let primed: Promise<MediaStream | null> | null = null;
let sound: AudioContext | null = null;

/**
 * Opens the browser's audio during the click. A call's token arrives later, and by then the browser
 * will not start the other person's sound unless this click already unlocked it.
 */
export function unlockCallAudio(): void {
	if (typeof window === 'undefined') return;
	const Ctx = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
	if (!Ctx) return;
	try {
		sound ??= new Ctx();
		if (sound.state === 'suspended') void sound.resume();
		const buffer = sound.createBuffer(1, 1, 22050);
		const source = sound.createBufferSource();
		source.buffer = buffer;
		source.connect(sound.destination);
		source.start();
	} catch {
		// The call still joins. The remote audio element plays once the room is open.
	}
}

function requestMedia(kind: 'audio' | 'video'): Promise<MediaStream | null> {
	if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return Promise.resolve(null);
	const ask = () => navigator.mediaDevices.getUserMedia({ audio: true, video: kind === 'video' });
	// The camera can still be closing from the previous call. One short retry covers that.
	return ask()
		.catch(async () => {
			await new Promise((resolve) => setTimeout(resolve, 400));
			return ask();
		})
		.catch(() => null);
}

/**
 * Asks for the microphone (and the camera on a video call) in the same moment as the click.
 * The token request takes time, and a browser will refuse the microphone if the ask happens after that wait.
 */
export function primeCallMedia(kind: 'audio' | 'video'): void {
	primed = requestMedia(kind);
}

/** The permission started by the click, or a new ask when a call arrived on its own. */
export function takePrimedMedia(kind: 'audio' | 'video'): Promise<MediaStream | null> {
	const mine = primed ?? requestMedia(kind);
	primed = null;
	return mine;
}

export function stopCallMedia(stream: MediaStream | null): void {
	stream?.getTracks().forEach((track) => track.stop());
}

/** Drops a permission ask that this call will not use. Does not ask again. */
export function discardPrimedMedia(): void {
	const mine = primed;
	primed = null;
	void mine?.then((stream) => stopCallMedia(stream));
}
