import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import {
  EDUCATION_CREDENTIALS_HEADING,
  EDUCATION_CREDENTIALS_IMAGE,
  EDUCATION_CREDENTIALS_ITEMS,
  EDUCATION_CREDENTIALS_LAYOUT,
} from '../../lib/education-credentials/content';

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, 'EducationCredentials.astro'), 'utf8');

describe('EducationCredentials', () => {
  test('uses shared container and content tokens', () => {
    expect(source).toContain('SITE_CONTAINER');
    expect(source).toContain('EDUCATION_CREDENTIALS_HEADING');
    expect(source).toContain('EDUCATION_CREDENTIALS_ITEMS');
    expect(source).toContain('EDUCATION_CREDENTIALS_IMAGE');
    expect(source).toContain('id={EDUCATION_CREDENTIALS_LAYOUT.sectionId}');
  });

  test('matches Figma two-column composition', () => {
    expect(EDUCATION_CREDENTIALS_HEADING).toBe('Education & Credentials');
    expect(EDUCATION_CREDENTIALS_ITEMS).toHaveLength(4);
    expect(EDUCATION_CREDENTIALS_IMAGE.src).toBe(
      '/assets/education-credentials.webp',
    );
    expect(EDUCATION_CREDENTIALS_LAYOUT.sectionId).toBe(
      'education-credentials',
    );
    expect(source).toContain('min-[1020px]:flex-row');
    expect(source).toContain('min-[1020px]:items-center');
    expect(source).toContain('rounded-[');
    expect(source).toContain('bg-surface');
  });
});
