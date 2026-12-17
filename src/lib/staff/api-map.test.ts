import { describe, expect, test } from 'vitest';
import { attachApiIds, permissionPayload, permissionsFromApi, sameCompounderPhone } from './api-map';
import { setModule } from './permissions';
import type { Compounder } from './store';

const person = (patch: Partial<Compounder>): Compounder => ({
	id: 'cmp-main',
	name: 'kamrul',
	phone: '+8802222222222',
	email: 'compounder@gmail.com',
	active: true,
	permissions: { collections: ['view', 'add'] },
	createdAt: 0,
	...patch,
});

describe('compounder area switches', () => {
	test('Save sends the 14 areas and leaves Clinic Settings out', () => {
		const permissions = setModule(setModule({}, 'collections', true), 'settings', true);
		const body = permissionPayload(permissions);
		expect(body).toHaveLength(14);
		expect(body.find((item) => item.area === 'COLLECTIONS')).toEqual({ area: 'COLLECTIONS', allowed: true });
		expect(body.find((item) => item.area === 'APPOINTMENTS')).toEqual({ area: 'APPOINTMENTS', allowed: false });
		expect(body.some((item) => item.area === 'SETTINGS')).toBe(false);
	});

	test('a backend list turns the matching switches on', () => {
		const permissions = permissionsFromApi({
			permissions: [
				{ area: 'COLLECTIONS', allowed: true },
				{ area: 'FINANCE', allowed: false },
			],
		});
		expect(permissions?.collections).toEqual(['view', 'add']);
		expect(permissions?.finance).toBeUndefined();
		expect(permissions?.settings).toBeUndefined();
	});

	test('the same number matches 017… and +880…, and the backend id is kept', () => {
		expect(sameCompounderPhone('+8802222222222', '02222222222')).toBe(true);
		const next = attachApiIds([person({})], [{ id: 'uuid-1', fullName: 'kamrul', phone: '02222222222', countryCode: '+880', status: 'inactive' }]);
		expect(next).toHaveLength(1);
		expect(next[0]?.apiId).toBe('uuid-1');
		expect(next[0]?.active).toBe(false);
		expect(next[0]?.permissions.collections).toEqual(['view', 'add']);
	});
});