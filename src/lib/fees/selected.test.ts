import { describe, expect, test } from 'vitest';
import { ALL_FEE_PLANS } from './content';
import { chosenPlan } from './selected';

const params = (query: string) => new URLSearchParams(query);
const offline = ALL_FEE_PLANS.find((plan) => (plan.category ?? 'offline') === 'offline')!;
const online = ALL_FEE_PLANS.find((plan) => plan.category === 'online')!;

describe('the package chosen on the pricing section', () => {
	test('gives the kind and the saved price of an offline or online package', () => {
		expect(chosenPlan(params(`type=offline&plan=${offline.id}`), ALL_FEE_PLANS)).toEqual({ type: 'offline', fee: offline.price });
		expect(chosenPlan(params(`type=online&plan=${online.id}`), ALL_FEE_PLANS)).toEqual({ type: 'online', fee: online.price });
	});
	test('is nothing when no package is named, it does not exist, or it is of the other kind', () => {
		expect(chosenPlan(params('type=online'), ALL_FEE_PLANS)).toBeNull();
		expect(chosenPlan(params('type=offline&plan=nope'), ALL_FEE_PLANS)).toBeNull();
		expect(chosenPlan(params(`type=online&plan=${offline.id}`), ALL_FEE_PLANS)).toBeNull();
	});
	test('a paused package is not used', () => {
		expect(chosenPlan(params(`type=offline&plan=${offline.id}`), [{ ...offline, active: false }])).toBeNull();
	});
});
