/** Every query key in one place, so a screen that saves something knows exactly what to refresh. */
export const queryKeys = {
	slots: (chamber: string, date: string) => ['booking', 'slots', chamber, date] as const,
	compounders: () => ['admin', 'compounders'] as const,
} as const;
