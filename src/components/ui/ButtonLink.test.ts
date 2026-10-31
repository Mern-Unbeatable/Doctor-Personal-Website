import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { expect, test } from 'vitest';
import ButtonLink from './ButtonLink.astro';

test('ButtonLink renders solid CTA with label and href', async () => {
	const container = await AstroContainer.create();
	const result = await container.renderToString(ButtonLink, {
		props: {
			href: '#contact',
			label: 'Book Appointment',
			variant: 'solid',
		},
	});

	expect(result).toContain('Book Appointment');
	expect(result).toContain('href="#contact"');
	expect(result).toContain('btn-link--solid');
});

test('ButtonLink renders outline variant', async () => {
	const container = await AstroContainer.create();
	const result = await container.renderToString(ButtonLink, {
		props: {
			href: '#contact',
			label: 'Contact Me',
			variant: 'outline',
		},
	});

	expect(result).toContain('btn-link--outline');
	expect(result).toContain('Contact Me');
});
