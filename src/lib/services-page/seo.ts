import type { ServiceRecord } from '../api/backend';
import type { Locale } from '../i18n/locale';

/** Google's `MedicalProcedure` structured data for one medical service page. */
export function serviceJsonLd(input: {
	service: { title: string };
	record: ServiceRecord;
	locale: Locale;
	url: string;
	description: string;
	providerName: string;
}): Record<string, unknown> {
	const { service, record, locale, url, description, providerName } = input;
	const image = record.imageUrl?.trim();
	return {
		'@context': 'https://schema.org',
		'@type': 'MedicalProcedure',
		name: service.title,
		...(description ? { description } : {}),
		...(image ? { image: [image] } : {}),
		inLanguage: locale,
		url,
		mainEntityOfPage: { '@type': 'WebPage', '@id': url },
		provider: { '@type': 'Physician', name: providerName },
	};
}
