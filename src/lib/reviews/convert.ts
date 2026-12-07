import type { ReviewRecord } from '../api/backend';
import type { Locale } from '../i18n/locale';
import type { PatientReview } from './content';

/** What a review with no label says, in each language (the old website wrote "Patient" when the label was left empty). */
export const DEFAULT_LABEL = { en: 'Patient', bn: 'রোগী' } as const;

const pick = (text: { en?: string; bn?: string } | null | undefined, locale: Locale): string => (locale === 'bn' ? text?.bn?.trim() || text?.en || '' : text?.en?.trim() || text?.bn || '');

/** A backend review as the home page carousel uses it (the language chosen; no label gives "Patient"). */
export function toReview(record: ReviewRecord, locale: Locale): PatientReview {
	return {
		id: record.id,
		quote: pick(record.body, locale),
		name: record.patientName,
		role: pick(record.label, locale) || DEFAULT_LABEL[locale],
		rating: record.ratingText || record.rating.toFixed(1),
	};
}
