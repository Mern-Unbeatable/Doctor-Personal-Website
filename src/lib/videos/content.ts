/**
 * Health videos shown under the blog list. Each one has its own YouTube address.
 * SAMPLE DATA: the titles and addresses below are placeholders to be replaced with the doctor's own videos.
 */

export interface VideoItem {
	id: string;
	title: string;
	/** Any YouTube address: watch, youtu.be, shorts, embed or live. */
	url: string;
	/** A picture on this site, so the page does not depend on another server. */
	thumbnail: { src: string; alt: string };
}

const YOUTUBE_ID = /^[\w-]{11}$/;
const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be']);
const YOUTUBE_PATH_KINDS = new Set(['shorts', 'embed', 'live', 'v']);

/** The 11-character video id of a YouTube address, or null when it is not a video address. */
export function parseYoutubeId(address: string): string | null {
	let url: URL;
	try {
		url = new URL(address);
	} catch {
		return null;
	}
	if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
	if (!YOUTUBE_HOSTS.has(url.hostname)) return null;
	const [first, second] = url.pathname.split('/').filter(Boolean);
	const candidate = url.hostname === 'youtu.be' ? first : first === 'watch' ? url.searchParams.get('v') : first && YOUTUBE_PATH_KINDS.has(first) ? second : null;
	return candidate && YOUTUBE_ID.test(candidate) ? candidate : null;
}

export const youtubeWatchUrl = (id: string): string => `https://www.youtube.com/watch?v=${id}`;

export const youtubeThumbnailUrl = (id: string): string => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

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
