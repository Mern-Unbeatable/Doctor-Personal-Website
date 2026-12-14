/**
 * The hospital charge. Each hospital (chamber) has its own rule, set on the Chambers page:
 *   none     the hospital takes nothing,
 *   fixed    the same amount for every patient (200 for each patient),
 *   percent  a share of the money collected from the patient (20% of what was collected).
 * When a compounder records a payment, the charge is worked out from the rule and taken off, and what is left is the
 * net amount. The rule is copied into the payment, so changing it later never changes an older payment.
 */

export const CHARGE_TYPES = ['none', 'fixed', 'percent'] as const;
export type ChargeType = (typeof CHARGE_TYPES)[number];

export const CHARGE_TYPE_OPTIONS: readonly { value: ChargeType; label: string }[] = [
	{ value: 'none', label: 'No charge' },
	{ value: 'fixed', label: 'Fixed amount for each patient' },
	{ value: 'percent', label: 'Percentage of the amount collected' },
];

export interface ChargeRule {
	type: ChargeType;
	/** The amount for "fixed", or the percentage (0 to 100) for "percent". 0 for "none". */
	value: number;
}

export const NO_CHARGE: ChargeRule = { type: 'none', value: 0 };

const CENTS = 100;
const MAX_PERCENT = 100;
/** A number with at most two digits after the point, as it is typed in the form. */
const MONEY_TEXT = /^\d+(\.\d{1,2})?$/;

export const isChargeType = (value: unknown): value is ChargeType => typeof value === 'string' && (CHARGE_TYPES as readonly string[]).includes(value);

/** The number in what was typed ("200", "৳200", "20%"). Anything that is not a number gives NaN. */
export function chargeNumber(text: string): number {
	const cleaned = text.replace(/[\s,$%]/g, '').replace(/^[^\d.]+/, '');
	return MONEY_TEXT.test(cleaned) ? Number(cleaned) : Number.NaN;
}

/** The rule a chamber record holds. A chamber with no rule (or an unreadable one) takes no charge. */
export function ruleOf(chamber: { chargeType?: string; hospitalCharge?: string } | undefined): ChargeRule {
	if (!chamber || !isChargeType(chamber.chargeType) || chamber.chargeType === 'none') return NO_CHARGE;
	const value = chargeNumber(chamber.hospitalCharge ?? '');
	if (!Number.isFinite(value) || value < 0) return NO_CHARGE;
	if (chamber.chargeType === 'percent') return { type: 'percent', value: Math.min(value, MAX_PERCENT) };
	if (value <= 0) return NO_CHARGE;
	return { type: chamber.chargeType, value };
}

/** The money the hospital takes from one payment, to the cent. */
export function chargeFor(rule: ChargeRule, collected: number): number {
	if (rule.type === 'fixed') return Math.round(rule.value * CENTS) / CENTS;
	if (rule.type === 'percent') return Math.round((collected * rule.value * CENTS) / MAX_PERCENT) / CENTS;
	return 0;
}

/** What is left after the charge. */
export const netOf = (collected: number, charge: number): number => Math.round((collected - charge) * CENTS) / CENTS;

const numberText = (value: number): string => (Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0+$/, ''));

/** The rule in words, for a list or a hint: "No charge", "৳200 for each patient", "20% of the amount collected". */
export function describeRule(rule: ChargeRule, currency = ''): string {
	if (rule.type === 'fixed') return `${currency}${numberText(rule.value)} for each patient`;
	if (rule.type === 'percent') return `${numberText(rule.value)}% of the amount collected`;
	return 'No charge';
}

/** Every amount in the dashboards is in Bangladeshi taka, in English and in Bangla alike. */
export const CURRENCY_SIGN = '৳';

/** A hospital a payment can be recorded for: a chamber with the hospital charge rule it has now. */
export interface HospitalInfo {
	id: string;
	name: string;
	currency: string;
	rule: ChargeRule;
}

/** A chamber is the hospital: it is called by the chamber name. */
export const hospitalNameOf = (chamber: { name: string }): string => chamber.name;

/** Problems with the charge fields of the chamber form (keys of the form fields), or none. */
export function chargeProblems(type: unknown, value: unknown): Record<string, string> {
	if (!isChargeType(type) || type === 'none') return {};
	const text = String(value ?? '').trim();
	const number = chargeNumber(text);
	if (!text) return { hospitalCharge: type === 'fixed' ? 'Enter the amount the hospital takes for each patient.' : 'Enter the percentage the hospital takes.' };
	if (!Number.isFinite(number)) return { hospitalCharge: 'Use a number with at most two digits after the point.' };
	if (type === 'percent') {
		if (text.startsWith('-') || number < 0 || number > MAX_PERCENT) return { hospitalCharge: 'A percentage is a number from 0 to 100.' };
		return {};
	}
	if (number <= 0) return { hospitalCharge: 'Enter more than 0, or choose No charge.' };
	return {};
}

/**
 * A price as it is kept and shown: always in taka. Anything typed with a dollar sign, "USD", "Tk", "BDT" or "taka" becomes
 * "৳" and the amount ("$70" -> "৳70", "1,200 Tk" -> "৳1,200"). Text with no number in it is left as it was typed.
 */
export function takaPrice(text: string): string {
	const trimmed = text.trim();
	const amount = trimmed.replace(/[^\d.,]/g, '').replace(/^[.,]+|[.,]+$/g, '');
	if (!/\d/.test(amount)) return trimmed;
	return `${CURRENCY_SIGN}${amount}`;
}
