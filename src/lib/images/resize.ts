/**
 * A picture is made smaller in the browser before it is sent to the backend (the way the website's own upload used to do it):
 * at most 2000 pixels wide, never made bigger, saved as WebP at 82% quality. A picture that is already small is only converted.
 */
export const MAX_PICTURE_WIDTH = 2000;
/** The biggest file the person may choose (before it is made smaller). */
export const MAX_PICTURE_BYTES = 12 * 1024 * 1024;
export const PICTURE_QUALITY = 0.82;
export const PICTURE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** The size a picture ends up with: the same shape, at most `max` wide, never enlarged. */
export function fitWithin(width: number, height: number, max = MAX_PICTURE_WIDTH): { width: number; height: number } {
	if (width <= max) return { width, height };
	const scale = max / width;
	return { width: max, height: Math.max(1, Math.round(height * scale)) };
}

/** The file name with a new ending: "clinic front.PNG" -> "clinic front.webp". */
export const renamedAs = (name: string, extension: string): string => `${name.replace(/\.[^./\\]+$/, '') || 'picture'}.${extension}`;

export type PictureProblem = 'type' | 'size' | 'unreadable';

/** Why a picture cannot be used, or null. */
export function pictureProblem(file: { type: string; size: number }): PictureProblem | null {
	if (!(PICTURE_TYPES as readonly string[]).includes(file.type)) return 'type';
	if (file.size > MAX_PICTURE_BYTES) return 'size';
	return null;
}

/** Makes the picture smaller and lighter. Throws when the browser cannot read it. */
export async function resizePicture(file: File): Promise<File> {
	const bitmap = await createImageBitmap(file);
	try {
		const { width, height } = fitWithin(bitmap.width, bitmap.height);
		const canvas = document.createElement('canvas');
		canvas.width = width;
		canvas.height = height;
		const context = canvas.getContext('2d');
		if (!context) throw new Error('no canvas');
		context.drawImage(bitmap, 0, 0, width, height);
		const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', PICTURE_QUALITY));
		if (!blob) throw new Error('no picture');
		return new File([blob], renamedAs(file.name, 'webp'), { type: 'image/webp' });
	} finally {
		bitmap.close();
	}
}
