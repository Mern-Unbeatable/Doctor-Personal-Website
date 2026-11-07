import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { expect, test } from 'vitest';
import Footer from './Footer.astro';

test('Footer renders Figma connect strip, profile, and copyright', async () => {
	const container = await AstroContainer.create();
	const result = await container.renderToString(Footer);
	expect(result.includes("Let's Connect") || result.includes('Let&#39;s Connect')).toBe(true);
	expect(result).toContain('With Me');
	expect(result).toContain('Dr. Kamrul');
	expect(result).toContain('Enter Your Email');
	expect(result).toContain('2026');
	expect(result).toContain('aria-label="Site"');
	expect(result).toContain('Explore');
	expect(result).toContain('Terms &amp; Conditions');
	expect(result).toContain('/terms');
	expect(result).toContain('Privacy Policy');
	expect(result).toContain('/privacy');
	expect(result).toContain('/case-study');
	expect(result).toContain('/faq');
	expect(result).toContain('/book-appointment');
	expect(result).toContain('/#reviews');
	expect(result).toContain('/#fees');
});
