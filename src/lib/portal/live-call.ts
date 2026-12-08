import { Room, RoomEvent, type RemoteTrack } from 'livekit-client';

/**
 * Joins the LiveKit room from POST /api/messages/call. The call screen stays the one already on the page;
 * this only connects the microphone, and the camera when the ticket says video.
 */
export interface LiveCall {
	stop: () => void;
	setMic: (on: boolean) => Promise<void>;
	setCamera: (on: boolean) => Promise<void>;
	/** Plays the other person's sound, and their picture when they send one. */
	attach: (video: HTMLVideoElement, audio: HTMLMediaElement, onVideo: () => void) => void;
}

export async function connectLiveCall(url: string, token: string, kind: 'audio' | 'video', onEnded: () => void): Promise<LiveCall> {
	const room = new Room();
	let closed = false;
	const waiting: RemoteTrack[] = [];
	const keep = (track: RemoteTrack) => {
		if (track.kind === 'video' || track.kind === 'audio') waiting.push(track);
	};
	room.on(RoomEvent.TrackSubscribed, keep);
	room.on(RoomEvent.Disconnected, () => {
		if (!closed) onEnded();
	});
	try {
		await room.connect(url, token);
		await room.startAudio();
		await room.localParticipant.setMicrophoneEnabled(true);
		if (kind === 'video') await room.localParticipant.setCameraEnabled(true);
	} catch (error) {
		closed = true;
		room.disconnect();
		throw error;
	}
	return {
		stop() {
			if (closed) return;
			closed = true;
			room.disconnect();
		},
		setMic: (on) => room.localParticipant.setMicrophoneEnabled(on).then(() => undefined),
		setCamera: (on) => room.localParticipant.setCameraEnabled(on).then(() => undefined),
		attach(video, audio, onVideo) {
			const play = (track: RemoteTrack) => {
				if (track.kind === 'video') {
					track.attach(video);
					onVideo();
				} else if (track.kind === 'audio') track.attach(audio);
			};
			for (const track of waiting) play(track);
			room.on(RoomEvent.TrackSubscribed, play);
			room.on(RoomEvent.TrackUnsubscribed, (track) => track.detach());
		},
	};
}
