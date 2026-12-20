/**
 * Every API address, as strings only. The browser (./api.ts, axios, bearer token) and the server
 * (callBackend, fetch, no token on public pages) both import this file. It pulls in neither client.
 */

export const PATHS = {
	/** This website's own server (same address as the pages). */
	site: {
		slots: '/api/booking/slots',
		appointments: '/api/appointments',
		me: '/api/auth/me',
		backendSession: '/api/auth/backend-session',
		compounders: '/api/admin/compounders',
		/** A chamber's hospital charge: private, so it is kept on this website (the backend has no place for it). */
		chamberCharge: (id: string) => `/api/admin/chamber-charges/${encodeURIComponent(id)}`,
		upload: '/api/admin/upload',
		chat: '/api/admin/chat',
		/** The dashboard's lists: /api/admin/appointments, /api/admin/appointments/<id>, and so on. */
		collection: (name: string) => `/api/admin/${name}`,
		item: (name: string, id: string) => `/api/admin/${name}/${encodeURIComponent(id)}`,
	},
	/** The separate backend (its address is BACKEND_API_URL, given to the page by the server). */
	backend: {
		login: '/api/auth/login',
		profile: '/api/auth/profile',
		logout: '/api/auth/logout',
		/** The FAQ: GET (public), POST, PATCH and DELETE (signed in). */
		faq: '/api/faq',
		faqItem: (id: string) => `/api/faq/${encodeURIComponent(id)}`,
		/** The chambers: GET (public), POST, PATCH, DELETE and PATCH .../move (signed in). The picture goes as a file in a PATCH. */
		chambers: '/api/chambers',
		chamber: (id: string) => `/api/chambers/${encodeURIComponent(id)}`,
		chamberMove: (id: string) => `/api/chambers/${encodeURIComponent(id)}/move`,
		/** The patient reviews: GET (public), POST, PATCH and DELETE (signed in). There is no way to reorder them. */
		reviews: '/api/reviews',
		/** The consultation fees: GET (public: only what is shown on the website; with the doctor's token: all), POST, PATCH and DELETE. No reordering. */
		fees: '/api/fees',
		/** The clinic settings: one record. GET is public; POST (first time) and PUT (partial) need the doctor's token. */
		settings: '/api/settings',
		/** The services: GET list/one (public; one by id or slug), POST (multipart: text + 3 pictures), PATCH (JSON, or multipart for pictures), DELETE. No reordering. */
		about: '/api/about',
		/** The areas of expertise: GET list/one (public; one by id or slug), POST multipart, PATCH (JSON for text; multipart for the picture and the sections), DELETE. No reordering. */
		expertise: '/api/expertise',
		expertiseItem: (id: string) => `/api/expertise/${encodeURIComponent(id)}`,
		/** The health videos: GET list/one (public), POST (multipart, the picture is optional), PATCH (JSON, or multipart for the picture), PATCH .../move, DELETE. */
		videos: '/api/health-videos',
		video: (id: string) => `/api/health-videos/${encodeURIComponent(id)}`,
		videoMove: (id: string) => `/api/health-videos/${encodeURIComponent(id)}/move`,
		/** The blog: GET list/one (public; one by id or slug), POST multipart, PATCH (JSON for text; multipart for pictures and sections), DELETE. */
		blog: '/api/blog',
		blogPost: (id: string) => `/api/blog/${encodeURIComponent(id)}`,
		services: '/api/services',
		service: (id: string) => `/api/services/${encodeURIComponent(id)}`,
		fee: (id: string) => `/api/fees/${encodeURIComponent(id)}`,
		review: (id: string) => `/api/reviews/${encodeURIComponent(id)}`,
		/** Case studies: GET list/one (public; one by id or slug), POST multipart, PATCH (JSON for text; multipart for pictures), DELETE. */
		caseStudies: '/api/case-studies',
		caseStudy: (id: string) => `/api/case-studies/${encodeURIComponent(id)}`,
		appointments: '/api/appointments',
		appointment: (id: string) => `/api/appointments/${encodeURIComponent(id)}`,
		appointmentSlots: '/api/appointments/slots',
		/** Patients: GET list/one, POST, PATCH, DELETE, and GET .../export (a PDF). All need the doctor's token. */
		patients: '/api/patients',
		patient: (id: string) => `/api/patients/${encodeURIComponent(id)}`,
		patientExport: '/api/patients/export',
		/** Documents for one patient: POST multipart (file, name, type, patientId), GET ?patientId=, GET one, GET file, GET download, DELETE one. */
		documents: '/api/documents',
		document: (id: string) => `/api/documents/${encodeURIComponent(id)}`,
		documentFile: (id: string) => `/api/documents/${encodeURIComponent(id)}/file`,
		documentDownload: (id: string) => `/api/documents/${encodeURIComponent(id)}/download`,
		/** Chats. GET is the signed-in person's list or thread. POST sends. DELETE one clears that chat. */
		messages: '/api/messages',
		message: (id: string) => `/api/messages/${encodeURIComponent(id)}`,
		/** Starts an audio or video call. Body: conversationId and kind ("audio" or "video"). The answer is a LiveKit url and token. */
		messageCall: '/api/messages/call',
		/** The call waiting for this person, or { incoming: null }. */
		incomingCall: '/api/messages/incoming-call',
		/** Finance charts and totals. GET ?period=today|week|month and, for one place, ?chamberId=. All chambers omits chamberId. */
		finance: '/api/finance',
		/** Collections: GET the list ({ items, page, limit, total }). The list is not filtered by period or chamber. */
		collections: '/api/collections',
		/** Removes one collection. DELETE, no body. */
		collection: (id: string) => `/api/collections/${encodeURIComponent(id)}`,
		/** A patient's name, phone, chamber and date for a collection, looked up by phone. */
		collectionLookup: '/api/collections/lookup',
		/** The signed-in person's overview. The doctor's takes ?date=YYYY-MM-DD or ?range=today|tomorrow|week. */
		dashboard: '/api/dashboard',
		/** Compounders: GET the list, POST a new one. The body is fullName, phone, email and chamberId. */
		compounders: '/api/compounders',
		/** One compounder: GET (for the permission switches), PATCH the name, phone and email. */
		compounder: (id: string) => `/api/compounders/${encodeURIComponent(id)}`,
		/** Active or inactive. Body is { status: "active" | "inactive" }. */
		compounderStatus: (id: string) => `/api/compounders/${encodeURIComponent(id)}/status`,
		/** The 14 area switches. Body is { permissions: [{ area, allowed }] }. */
		compounderPermissions: (id: string) => `/api/compounders/${encodeURIComponent(id)}/permissions`,
		/** Notifications for the signed-in person. GET the list ({ items, role, unreadCount }). There is no create. */
		notifications: '/api/notifications',
		/** One notification. GET returns the row, or a one-item array of that row. DELETE has no body. */
		notification: (id: string) => `/api/notifications/${encodeURIComponent(id)}`,
		/** Marks one read. PATCH, no body. */
		notificationRead: (id: string) => `/api/notifications/${encodeURIComponent(id)}/read`,
		/** Marks every notification read. POST, no body. */
		notificationsReadAll: '/api/notifications/read-all',
	},
} as const;

/** Adds a query string to a shared path. Skips keys whose value is undefined. */
export function withQuery(path: string, query: Record<string, string | number | undefined>): string {
	const params = new URLSearchParams();
	for (const [key, value] of Object.entries(query)) {
		if (value !== undefined) params.set(key, String(value));
	}
	const text = params.toString();
	return text === '' ? path : `${path}?${text}`;
}
