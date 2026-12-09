import { Room, RoomEvent, Track, type RemoteTrack } from 'livekit-client';

/**
 * Joins the LiveKit room from POST /api/messages/call. The call screen stays the one already on the page;
 * this publishes the microphone (and the camera when the ticket says video) that the click already allowed.
 */
export interface LiveCall {
	stop: () => void;
	setMic: (on: boolean) => Promise<void>;
	setCamera: (on: boolean) => Promise<void>;
	/** Plays the other person's sound, and their picture when they send one. */
	attach: (video: HTMLVideoElement, audio: HTMLMediaElement, onVideo: () => void) => void;
}

export async function connectLiveCall(url: string, token: string, kind: 'audio' | 'video', media: MediaStream, onEnded: () => void): Promise<LiveCall> {
	const room = new Room();
	let closed = false;
	const waiting: RemoteTrack[] = [];
	const keep = (track: RemoteTrack) => {
		if (track.kind === 'video' || track.kind === 'audio') waiting.push(track);
	};
	const mic = media.getAudioTracks()[0];
	const camera = kind === 'video' ? media.getVideoTracks()[0] : undefined;
	room.on(RoomEvent.TrackSubscribed, keep);
	room.on(RoomEvent.Disconnected, () => {
		if (!closed) onEnded();
	});
	try {
		await room.connect(url, token);
		try {
			await room.startAudio();
		} catch {
			// Remote sound still attaches. Playback can start on the next tap.
		}
		if (mic) await room.localParticipant.publishTrack(mic, { source: Track.Source.Microphone });
		if (camera) await room.localParticipant.publishTrack(camera, { source: Track.Source.Camera });
		if (!camera) for (const track of media.getVideoTracks()) track.stop();
	} catch (error) {
		closed = true;
		for (const track of media.getTracks()) track.stop();
		room.disconnect();
		throw error;
	}
	return {
		stop() {
			if (closed) return;
			closed = true;
			for (const track of media.getTracks()) track.stop();
			room.disconnect();
		},
		setMic: async (on) => {
			if (mic) mic.enabled = on;
		},
		setCamera: async (on) => {
			if (camera) camera.enabled = on;
		},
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
