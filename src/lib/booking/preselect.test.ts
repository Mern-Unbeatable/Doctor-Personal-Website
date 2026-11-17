import { describe, expect, test } from 'vitest';
import { CHAMBERS } from '../chambers/content';
import { edgeState } from '../ui/carousel';
import { choiceFromParams, selectionFromChoice } from './preselect';

const POPULAR = CHAMBERS[0]!;

describe('choosing a place from a link or a card', () => {
	test('?chamber= names a chamber that exists', () => {
		expect(choiceFromParams(new URLSearchParams(`chamber=${POPULAR.id}`), CHAMBERS)).toEqual({ type: 'offline', chamberId: POPULAR.id });
	});

	test('?type=online is the online consultation', () => {
		expect(choiceFromParams(new URLSearchParams('type=online'), CHAMBERS)).toEqual({ type: 'online', chamberId: '' });
	});

	test('an unknown chamber, a wrong type or nothing at all chooses nothing', () => {
		expect(choiceFromParams(new URLSearchParams('chamber=nowhere'), CHAMBERS)).toBeNull();
		expect(choiceFromParams(new URLSearchParams('type=teleport'), CHAMBERS)).toBeNull();
		expect(choiceFromParams(new URLSearchParams(''), CHAMBERS)).toBeNull();
	});

	test('the choice becomes a selection with no date or time yet', () => {
		expect(selectionFromChoice({ type: 'offline', chamberId: POPULAR.id })).toEqual({ type: 'offline', chamberId: POPULAR.id, date: '', time: '' });
		expect(selectionFromChoice({ type: 'online', chamberId: '' })).toEqual({ type: 'online', chamberId: '', date: '', time: '' });
	});
});

describe('arrows of a card carousel', () => {
	test('at the start only "next" works, in the middle both, at the end only "previous"', () => {
		expect(edgeState({ scrollLeft: 0, clientWidth: 400, scrollWidth: 1200 })).toEqual({ atStart: true, atEnd: false });
		expect(edgeState({ scrollLeft: 300, clientWidth: 400, scrollWidth: 1200 })).toEqual({ atStart: false, atEnd: false });
		expect(edgeState({ scrollLeft: 800, clientWidth: 400, scrollWidth: 1200 })).toEqual({ atStart: false, atEnd: true });
	});

	test('a track that fits has nothing to scroll: both arrows are off', () => {
		expect(edgeState({ scrollLeft: 0, clientWidth: 1200, scrollWidth: 1200 })).toEqual({ atStart: true, atEnd: true });
	});

	test('a pixel of rounding does not count', () => {
		expect(edgeState({ scrollLeft: 799.4, clientWidth: 400, scrollWidth: 1200 }).atEnd).toBe(true);
		expect(edgeState({ scrollLeft: 0.6, clientWidth: 400, scrollWidth: 1200 }).atStart).toBe(true);
	});
});
