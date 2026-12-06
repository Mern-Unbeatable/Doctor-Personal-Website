/** The words for something that went wrong with a chamber, in plain language. `status` is the backend's answer (0: it could not be reached). */
export function problemText(status: number, said: string): string {
	if (status === 401) return 'Your sign-in has ended. Please sign in again.';
	if (status === 403) return 'You do not have permission to change the chambers.';
	if (status === 404) return 'This chamber no longer exists. The list will be refreshed.';
	if (status === 0) return 'The server cannot be reached. Please check your connection and try again.';
	return said || 'Something went wrong. Please try again.';
}
