import { rename } from 'node:fs/promises';

/**
 * Puts the new file in place of the old one. On Windows this fails for a moment while another request is reading the old
 * file (EPERM, EBUSY, EACCES), so it tries again a few times before giving up.
 */
export async function replaceFile(temp: string, target: string): Promise<void> {
	for (let attempt = 0; ; attempt += 1) {
		try {
			await rename(temp, target);
			return;
		} catch (error) {
			const code = (error as NodeJS.ErrnoException).code ?? '';
			if (attempt >= 8 || !['EPERM', 'EBUSY', 'EACCES'].includes(code)) throw error;
			await new Promise((resolve) => setTimeout(resolve, 25 * (attempt + 1)));
		}
	}
}
