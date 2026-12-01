/**
 * The date and time shown in the patient dashboard: "Oct 20, 2026, 3:30 PM"; in Bangla "২০ অক্টো, ২০২৬, ৩:৩০ অপরাহ্ণ",
 * with the Bangla words for before and after noon, like the rest of the Bangla website.
 */
const BANGLA_PERIOD = { morning: 'পূর্বাহ্ণ', afternoon: 'অপরাহ্ণ' } as const;
const NOON_HOUR = 12;

export interface PortalDateFormat {
	format: (when: number | Date) => string;
}

export function portalDateFormat(dateLocale: string): PortalDateFormat {
	const formatter = new Intl.DateTimeFormat(dateLocale, { dateStyle: 'medium', timeStyle: 'short' });
	if (!dateLocale.startsWith('bn')) return { format: (when) => formatter.format(when) };
	return {
		format: (when) => {
			const moment = new Date(when);
			const period = moment.getHours() < NOON_HOUR ? BANGLA_PERIOD.morning : BANGLA_PERIOD.afternoon;
			return formatter
				.formatToParts(moment)
				.map((part) => (part.type === 'dayPeriod' ? period : part.value))
				.join('');
		},
	};
}
