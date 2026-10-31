import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { expect, test } from 'vitest';
import StatGroup from './StatGroup.astro';

test('StatGroup renders all stat values and labels', async () => {
	const container = await AstroContainer.create();
	const result = await container.renderToString(StatGroup, {
		props: {
			items: [
				{ value: '10k+', label: 'Satisfied Patients' },
				{ value: '10+', label: 'Years of Experience' },
			],
		},
	});

	expect(result).toContain('10k+');
	expect(result).toContain('Satisfied Patients');
	expect(result).toContain('10+');
	expect(result).toContain('Years of Experience');
});
