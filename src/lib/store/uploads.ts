/** Photos uploaded in the dashboard are saved as `<name>-<random>.webp`; only such names are ever served. */
export const isSafeUploadName = (name: string): boolean => /^[a-z0-9][a-z0-9-]{0,80}\.webp$/.test(name);
