import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'ButtonLink.svelte'), 'utf8');

test('ButtonLink.svelte uses Tailwind solid and outline variants', () => {
	expect(source).toContain('bg-brand');
	expect(source).toContain('border-ink/80');
	expect(source).toContain('rounded-full');
});
