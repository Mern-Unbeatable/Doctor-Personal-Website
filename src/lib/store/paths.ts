import path from 'node:path';

/** Where saved content and uploaded photos live. Point these at a persistent volume in production. */

export const dataDir = (): string => process.env.CONTENT_DATA_DIR || path.join(process.cwd(), 'data');

export const uploadDir = (): string => process.env.UPLOAD_DIR || path.join(process.cwd(), 'public', 'assets', 'uploads');
