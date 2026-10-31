import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'StatGroup.svelte'), 'utf8');

test('StatGroup.svelte uses Tailwind layout utilities', () => {
	expect(source).toContain('flex');
	expect(source).toContain('font-display');
	expect(source).toContain('text-muted');
});
