import type { WeeklySchedule } from './content';

/** Day switches in the dashboard form, Sunday first (the same order as the numbers 0 to 6). */
export const WEEKDAY_KEYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;

export const MIN_SLOT_MINUTES = 5;
export const MAX_SLOT_MINUTES = 240;

const MINUTES_PER_HOUR = 60;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

type Form = Record<string, unknown>;

export function scheduleToForm(schedule: WeeklySchedule): Form {
	return {
		days: Object.fromEntries(WEEKDAY_KEYS.map((key, index) => [key, schedule.days.includes(index)])),
		from: schedule.from,
		to: schedule.to,
		slotMinutes: schedule.slotMinutes,
		breakFrom: schedule.breakFrom ?? '',
		breakTo: schedule.breakTo ?? '',
	};
}

const asText = (value: unknown): string => (typeof value === 'string' ? value : '');

/** Turns the form values back into a schedule. A break needs both of its times. */
export function scheduleFromForm(values: Form): WeeklySchedule {
	const switches = (typeof values.days === 'object' && values.days !== null ? values.days : {}) as Record<string, unknown>;
	const breakFrom = asText(values.breakFrom);
	const breakTo = asText(values.breakTo);
	return {
		days: WEEKDAY_KEYS.flatMap((key, index) => (switches[key] === true ? [index] : [])),
		from: asText(values.from),
		to: asText(values.to),
		slotMinutes: Number(values.slotMinutes),
		...(breakFrom && breakTo ? { breakFrom, breakTo } : {}),
	};
}

const toMinutes = (time: string): number => {
	const [hours = 0, minutes = 0] = time.split(':').map(Number);
	return hours * MINUTES_PER_HOUR + minutes;
};

const isTime = (time: string | undefined): time is string => typeof time === 'string' && TIME_PATTERN.test(time);

/** What is wrong with a schedule, by field name (days, from, to, slotMinutes, breakTo). Empty when it is fine. */
export function validateSchedule(schedule: WeeklySchedule): Record<string, string> {
	const errors: Record<string, string> = {};
	if (schedule.days.length === 0) errors.days = 'Choose at least one day.';
	if (!isTime(schedule.from)) errors.from = 'Enter a time like 09:00.';
	if (!isTime(schedule.to)) errors.to = 'Enter a time like 17:00.';
	const slotOk = Number.isFinite(schedule.slotMinutes) && schedule.slotMinutes >= MIN_SLOT_MINUTES && schedule.slotMinutes <= MAX_SLOT_MINUTES;
	if (!slotOk) errors.slotMinutes = `Use between ${MIN_SLOT_MINUTES} and ${MAX_SLOT_MINUTES} minutes.`;

	if (isTime(schedule.from) && isTime(schedule.to) && !errors.to) {
		const open = toMinutes(schedule.to) - toMinutes(schedule.from);
		if (open <= 0) errors.to = 'Closing time must be after opening time.';
		else if (slotOk && open < schedule.slotMinutes) errors.to = 'There is not enough time for even one appointment.';
	}
	if (schedule.breakFrom && schedule.breakTo && isTime(schedule.from) && isTime(schedule.to)) {
		const insideHours = schedule.breakFrom >= schedule.from && schedule.breakTo <= schedule.to;
		if (!isTime(schedule.breakFrom) || !isTime(schedule.breakTo) || schedule.breakTo <= schedule.breakFrom || !insideHours) {
			errors.breakTo = 'The break must be inside the working hours and end after it starts.';
		}
	}
	return errors;
}
