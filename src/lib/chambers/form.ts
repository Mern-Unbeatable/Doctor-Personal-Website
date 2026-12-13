import type { ChamberBody, ChamberChanges, ChamberRecord } from '../api/backend';
import { chargeNumber, chargeProblems, isChargeType, type ChargeType } from '../finance/charge';
import { dayNames, dayNumbers, feeNumber, feeText } from './convert';
import { SLOT_MINUTES } from './content';
import { validateSchedule } from './schedule';

/** The chamber form in the dashboard (English and Bangla together; the charge and the picture are handled beside it). */
export interface ChamberForm {
	nameEn: string;
	nameBn: string;
	addressEn: string;
	addressBn: string;
	fee: string;
	chargeType: ChargeType;
	hospitalCharge: string;
	/** Sunday first, like the numbers 0 to 6. */
	days: boolean[];
	opensAt: string;
	closesAt: string;
}

export type ChamberFormErrors = Partial<Record<'nameEn' | 'nameBn' | 'addressEn' | 'fee' | 'hospitalCharge' | 'days' | 'opensAt' | 'closesAt', string>>;

const WEEKDAYS = [false, true, true, true, true, true, false];

export const emptyChamberForm = (): ChamberForm => ({ nameEn: '', nameBn: '', addressEn: '', addressBn: '', fee: '', chargeType: 'none', hospitalCharge: '', days: [...WEEKDAYS], opensAt: '10:00', closesAt: '17:00' });

const amountText = (amount: number): string => (Number.isInteger(amount) ? String(amount) : String(amount));

/**
 * The hospital charge on a signed-in chamber.
 * "FIXED" plus `hospitalChargeAmount` is the taka for each patient.
 * "PERCENT" plus `hospitalChargeAmount` is 0 to 100.
 * "NONE" is no charge. A missing field leaves room for a charge kept beside it.
 */
export function chargeFromApi(record: { hospitalCharge?: string | null; hospitalChargeAmount?: number | null }): { chargeType: ChargeType; hospitalCharge: string } | null {
	const kind = (record.hospitalCharge ?? '').trim().toUpperCase();
	if (!kind) return null;
	if (kind === 'NONE' || kind === 'NO_CHARGE') return { chargeType: 'none', hospitalCharge: '' };
	if (kind !== 'FIXED' && kind !== 'PERCENT' && kind !== 'PERCENTAGE') return null;
	const amount = record.hospitalChargeAmount;
	return { chargeType: kind === 'FIXED' ? 'fixed' : 'percent', hospitalCharge: typeof amount === 'number' && Number.isFinite(amount) ? amountText(amount) : '' };
}

export function formFromChamber(record: ChamberRecord, charge?: { chargeType?: string; hospitalCharge?: string }): ChamberForm {
	const open = new Set(dayNumbers(record.openDays));
	const fromApi = chargeFromApi(record);
	return {
		nameEn: record.name.en ?? '',
		nameBn: record.name.bn ?? '',
		addressEn: record.address.en ?? '',
		addressBn: record.address.bn ?? '',
		fee: feeText(record.offlineFeeText),
		chargeType: fromApi?.chargeType ?? (isChargeType(charge?.chargeType) ? charge.chargeType : 'none'),
		hospitalCharge: fromApi?.hospitalCharge ?? charge?.hospitalCharge ?? '',
		days: Array.from({ length: 7 }, (_, index) => open.has(index)),
		opensAt: record.opensAt,
		closesAt: record.closesAt,
	};
}

/** What is wrong with the form, by field. The name is needed in both languages: the backend refuses a chamber with no Bangla name. */
export function validateChamberForm(form: ChamberForm): ChamberFormErrors {
	const errors: ChamberFormErrors = {};
	if (!form.nameEn.trim()) errors.nameEn = 'Please write the chamber name in English.';
	if (!form.nameBn.trim()) errors.nameBn = 'Please write the chamber name in Bangla.';
	if (!form.addressEn.trim()) errors.addressEn = 'Please write the address.';
	if (!/\d/.test(form.fee)) errors.fee = 'Enter the fee, for example ৳800.';
	const hospital = chargeProblems(form.chargeType, form.hospitalCharge);
	if (hospital.hospitalCharge) errors.hospitalCharge = hospital.hospitalCharge;
	const schedule = validateSchedule({ days: form.days.flatMap((on, index) => (on ? [index] : [])), from: form.opensAt, to: form.closesAt, slotMinutes: SLOT_MINUTES });
	if (schedule.days) errors.days = schedule.days;
	if (schedule.from) errors.opensAt = schedule.from;
	if (schedule.to) errors.closesAt = schedule.to;
	return errors;
}

/** What is sent to the backend to add a chamber. */
export function bodyFromForm(form: ChamberForm): ChamberBody {
	return {
		name: { en: form.nameEn.trim(), bn: form.nameBn.trim() },
		address: { en: form.addressEn.trim(), bn: form.addressBn.trim() },
		offlineFeeText: feeNumber(form.fee),
		openDays: dayNames(form.days.flatMap((on, index) => (on ? [index] : []))),
		opensAt: form.opensAt,
		closesAt: form.closesAt,
	};
}

/** Only what differs from the saved chamber (nothing when nothing changed). */
export function changesFromForm(record: ChamberRecord, form: ChamberForm): ChamberChanges {
	const next = bodyFromForm(form);
	const changes: ChamberChanges = {};
	if (next.name.en !== record.name.en || next.name.bn !== record.name.bn) changes.name = next.name;
	if (next.address.en !== record.address.en || next.address.bn !== record.address.bn) changes.address = next.address;
	if (next.offlineFeeText !== record.offlineFeeText) changes.offlineFeeText = next.offlineFeeText;
	if (next.openDays.join() !== [...record.openDays].sort((a, b) => dayNumbers([a])[0]! - dayNumbers([b])[0]!).join()) changes.openDays = next.openDays;
	if (next.opensAt !== record.opensAt) changes.opensAt = next.opensAt;
	if (next.closesAt !== record.closesAt) changes.closesAt = next.closesAt;
	const saved = chargeFromApi(record);
	if (form.chargeType === 'fixed' || form.chargeType === 'percent') {
		const raw = chargeNumber(form.hospitalCharge);
		const amount = form.chargeType === 'percent' && Number.isFinite(raw) ? Math.min(100, Math.max(0, raw)) : raw;
		const same = saved?.chargeType === form.chargeType && chargeNumber(saved.hospitalCharge) === amount;
		if (!same) {
			changes.hospitalCharge = form.chargeType === 'fixed' ? 'FIXED' : 'PERCENT';
			changes.hospitalChargeAmount = amount;
		}
	} else if (saved && saved.chargeType !== 'none') {
		changes.hospitalCharge = null;
		changes.hospitalChargeAmount = null;
	}
	return changes;
}

export const chargeChanged = (form: ChamberForm, charge?: { chargeType?: string; hospitalCharge?: string }): boolean =>
	form.chargeType !== (isChargeType(charge?.chargeType) ? charge.chargeType : 'none') || (form.chargeType !== 'none' && form.hospitalCharge.trim() !== (charge?.hospitalCharge ?? '').trim());
