import type { VideoRecord } from '../api/backend';
import { parseYoutubeId, type VideoItem } from './content';

/** Test-only: sample videos (the website ships with none; they come from the backend). */
export const VIDEOS: readonly VideoItem[] = [
	{
		id: 'diabetes-basics',
		title: 'Understanding Diabetes: A Simple Guide',
		url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw',
		thumbnail: { src: '/assets/article-diabetes.webp', alt: 'Doctor explaining diabetes care to a patient' },
	},
	{
		id: 'blood-pressure-at-home',
		title: 'How to Check Your Blood Pressure at Home',
		url: 'https://youtu.be/jNQXAC9IVRw',
		thumbnail: { src: '/assets/article-blood-pressure.webp', alt: 'Doctor discussing blood pressure with patients' },
	},
	{
		id: 'preventive-checkups',
		title: 'Why Regular Check-ups Matter',
		url: 'https://www.youtube.com/shorts/jNQXAC9IVRw',
		thumbnail: { src: '/assets/article-preventive-visits.webp', alt: 'Doctor showing preventive care information on a tablet' },
	},
];

/** The sample videos as the backend answers (English only; the id of a sample is its old id). */
export const SAMPLE_VIDEO_RECORDS: VideoRecord[] = VIDEOS.map((video, index) => {
	const youtubeId = parseYoutubeId(video.url) ?? '';
	return {
		id: video.id,
		doctorId: 'doctor-1',
		title: { en: video.title, bn: '' },
		youtubeUrl: video.url,
		youtubeId,
		embedUrl: `https://www.youtube.com/embed/${youtubeId}`,
		imageUrl: video.thumbnail.src,
		imageAlt: video.thumbnail.alt,
		hasBangla: false,
		sortOrder: index,
		createdAt: '2026-12-07T00:00:00.000Z',
		updatedAt: '2026-12-07T00:00:00.000Z',
	};
});
