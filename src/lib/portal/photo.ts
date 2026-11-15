/**
 * The profile picture of a patient. MOCK: the picture is made small in the browser and kept in this browser only, next
 * to the rest of the sample data; nothing is sent to a server.
 */
export const PHOTO_MIME = ['image/jpeg', 'image/png', 'image/webp'] as const;

const BYTES_PER_MB = 1024 * 1024;
export const MAX_PHOTO_BYTES = 5 * BYTES_PER_MB;
/** The picture is a square this many pixels wide: sharp on the sidebar and small to keep. */
export const PHOTO_SIZE = 256;
const PHOTO_QUALITY = 0.85;
const KEY_PREFIX = 'portal-photo:';

export type PhotoProblem = 'type' | 'size';

export const photoProblem = (file: Pick<File, 'type' | 'size'>): PhotoProblem | null => {
	if (!(PHOTO_MIME as readonly string[]).includes(file.type)) return 'type';
	return file.size > MAX_PHOTO_BYTES ? 'size' : null;
};

export const photoKey = (phone: string): string => `${KEY_PREFIX}${phone}`;

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function loadPhoto(store: Store, phone: string): string | null {
	try {
		return store.getItem(photoKey(phone));
	} catch {
		return null;
	}
}

/** Returns false when the browser would not keep it; the picture still shows for this visit. */
export function savePhoto(store: Store, phone: string, dataUrl: string): boolean {
	try {
		store.setItem(photoKey(phone), dataUrl);
		return true;
	} catch {
		return false;
	}
}

export function clearPhoto(store: Store, phone: string): void {
	try {
		store.removeItem(photoKey(phone));
	} catch {
		/* nothing to remove */
	}
}

/** Crops the picture to a centred square and scales it to PHOTO_SIZE. */
export async function squarePhoto(file: Blob): Promise<string> {
	const bitmap = await createImageBitmap(file);
	const side = Math.min(bitmap.width, bitmap.height);
	const canvas = document.createElement('canvas');
	canvas.width = PHOTO_SIZE;
	canvas.height = PHOTO_SIZE;
	canvas.getContext('2d')!.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, PHOTO_SIZE, PHOTO_SIZE);
	bitmap.close();
	return canvas.toDataURL('image/jpeg', PHOTO_QUALITY);
}
