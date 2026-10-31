import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { expect, test } from 'vitest';
import Footer from './Footer.astro';

test('Footer renders site name and copyright year', async () => {
  const container = await AstroContainer.create();
  const result = await container.renderToString(Footer);
  const year = String(new Date().getFullYear());

  expect(result).toContain('Doctor Personal Website');
  expect(result).toContain(year);
  expect(result).toContain('aria-label="Site"');
});
