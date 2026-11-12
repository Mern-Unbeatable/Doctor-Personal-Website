import type { VideoItem } from '../../videos/content';

/** Bangla title and picture description of each sample video, by video id. */
export const VIDEOS_BN: Record<string, { title: string; alt: string }> = {
	'diabetes-basics': { title: 'ডায়াবেটিস বোঝা: সহজ নির্দেশিকা', alt: 'রোগীকে ডায়াবেটিস সেবা বুঝিয়ে দিচ্ছেন চিকিৎসক' },
	'blood-pressure-at-home': { title: 'বাড়িতে রক্তচাপ মাপার নিয়ম', alt: 'রোগীদের সঙ্গে রক্তচাপ নিয়ে আলোচনা করছেন চিকিৎসক' },
	'preventive-checkups': { title: 'নিয়মিত চেকআপ কেন জরুরি', alt: 'ট্যাবলেটে প্রতিরোধমূলক সেবার তথ্য দেখাচ্ছেন চিকিৎসক' },
};

export type VideoText = Pick<VideoItem, 'title'> & { alt: string };
