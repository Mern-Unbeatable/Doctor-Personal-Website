import { Room, RoomEvent, Track, type RemoteTrack } from 'livekit-client';

/**
 * Joins the LiveKit room from POST /api/messages/call. The website only uses the url and the token.
 * The API does not carry the sound or the picture. An audio token can open the microphone. A video token can also open the camera.
 */
export interface LiveCall {
	stop: () => void;
	setMic: (on: boolean) => Promise<void>;
	setCamera: (on: boolean) => Promise<void>;
	/** Plays the other person in the remote elements, and this person's camera in the local one when the call is video. */
	attach: (remoteVideo: HTMLVideoElement, remoteAudio: HTMLMediaElement, localVideo: HTMLVideoElement | null, onVideo: () => void) => void;
	/** Puts this side's camera on the local video. Safe to call again once that element exists. */
	attachLocal: (localVideo: HTMLVideoElement) => void;
}

export async function connectLiveCall(url: string, token: string, kind: 'audio' | 'video', onEnded: () => void, onAnswered?: () => void, media?: MediaStream | null): Promise<LiveCall> {
	const room = new Room();
	let closed = false;
	const waiting: RemoteTrack[] = [];
	room.on(RoomEvent.TrackSubscribed, (track) => {
		if (track.kind === 'video' || track.kind === 'audio') waiting.push(track);
	});
	const leave = () => {
		if (closed) return;
		closed = true;
		onEnded();
		room.disconnect();
	};
	// This side's token ended, or the network dropped.
	room.on(RoomEvent.Disconnected, leave);
	// The other person hung up. A short wait ignores a reconnect blip, which was ending audio calls at once.
	let hangup: ReturnType<typeof setTimeout> | undefined;
	const cancelHangup = () => {
		if (hangup) clearTimeout(hangup);
		hangup = undefined;
	};
	room.on(RoomEvent.ParticipantDisconnected, () => {
		if (room.remoteParticipants.size > 0) return;
		cancelHangup();
		hangup = setTimeout(() => {
			if (!closed && room.remoteParticipants.size === 0) leave();
		}, 1500);
	});
	// The clock starts only when the other person's token is in the room. Joining alone does not start it.
	let ready = false;
	let told = false;
	const answered = () => {
		if (!ready || told || room.remoteParticipants.size === 0) return;
		told = true;
		onAnswered?.();
	};
	room.on(RoomEvent.ParticipantConnected, () => {
		cancelHangup();
		answered();
	});
	try {
		await room.connect(url, token);
		try {
			await room.startAudio();
		} catch {
			// The remote audio element can still play after the next tap.
		}
		// The click already opened these devices. Publishing those tracks keeps the camera on.
		// Asking the browser again here is no longer a click, so the Allow prompt never appears and video never joins.
		await publishGranted(room, kind, media);
		ready = true;
		answered();
	} catch (error) {
		closed = true;
		media?.getTracks().forEach((track) => track.stop());
		room.disconnect();
		throw error;
	}
	return {
		stop() {
			if (closed) return;
			closed = true;
			cancelHangup();
			// Detach only. Removing the elements took the video and audio nodes out of the page, so the next call had nowhere to play.
			room.localParticipant.trackPublications.forEach((publication) => {
				publication.track?.detach();
				publication.track?.stop();
			});
			room.disconnect();
		},
		setMic: (on) => setPublished(room, Track.Source.Microphone, on, (enabled) => room.localParticipant.setMicrophoneEnabled(enabled)),
		setCamera: (on) => (kind === 'video' ? setPublished(room, Track.Source.Camera, on, (enabled) => room.localParticipant.setCameraEnabled(enabled)) : Promise.resolve()),
		attach(remoteVideo, remoteAudio, localVideo, onVideo) {
			const play = (track: RemoteTrack) => {
				if (track.kind === 'video') {
					track.attach(remoteVideo);
					void remoteVideo.play().catch(() => undefined);
					onVideo();
				} else if (track.kind === 'audio') {
					track.attach(remoteAudio);
					void remoteAudio.play().catch(() => undefined);
				}
			};
			for (const track of waiting) play(track);
			room.on(RoomEvent.TrackSubscribed, play);
			room.on(RoomEvent.TrackUnsubscribed, (track) => {
				track.detach();
			});
			void room.startAudio().catch(() => undefined);
			const local = room.localParticipant.getTrackPublication(Track.Source.Camera);
			if (kind === 'video' && local?.track && localVideo) local.track.attach(localVideo);
		},
		attachLocal(localVideo) {
			const local = room.localParticipant.getTrackPublication(Track.Source.Camera);
			if (local?.track) local.track.attach(localVideo);
		},
	};
}

/** Sends the microphone and camera the click already allowed. A second browser ask is not a click, so it never shows Allow. */
async function publishGranted(room: Room, kind: 'audio' | 'video', media?: MediaStream | null) {
	const audio = media?.getAudioTracks().find((track) => track.readyState === 'live');
	const video = kind === 'video' ? media?.getVideoTracks().find((track) => track.readyState === 'live') : undefined;
	try {
		if (audio) await room.localParticipant.publishTrack(audio, { source: Track.Source.Microphone });
		else await room.localParticipant.setMicrophoneEnabled(true);
	} catch {
		await room.localParticipant.setMicrophoneEnabled(true).catch(() => undefined);
	}
	if (kind !== 'video') return;
	try {
		if (video) await room.localParticipant.publishTrack(video, { source: Track.Source.Camera });
		else await room.localParticipant.setCameraEnabled(true);
	} catch {
		await room.localParticipant.setCameraEnabled(true).catch(() => undefined);
	}
}

function setPublished(room: Room, source: Track.Source, on: boolean, enable: (on: boolean) => Promise<unknown>) {
	const publication = room.localParticipant.getTrackPublication(source);
	if (!publication) return enable(on).then(() => undefined);
	return (on ? publication.unmute() : publication.mute()).then(() => undefined);
}
