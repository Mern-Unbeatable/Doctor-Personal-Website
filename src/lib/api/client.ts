import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios';

/** The header the server's admin and sign-in routes ask for: a plain cross-site form post cannot add it. */
export const REQUEST_SOURCE_HEADER = 'X-Requested-With';
/** Who is asking: the dashboard and the sign-in pages, or the website's chat box. */
export type RequestSource = 'dashboard' | 'site-chat';

const DEFAULT_TIMEOUT_MS = 30_000;
const NETWORK_ERROR = 'Could not reach the server. Is it running?';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/** What every failed request turns into, so a screen deals with one kind of error and never with axios itself. */
export class ApiError extends Error {
	readonly status: number;
	readonly data: Record<string, unknown>;

	constructor(status: number, data: Record<string, unknown>, message: string) {
		super(message);
		this.name = 'ApiError';
		this.status = status;
		this.data = data;
	}

	/** Status 0: the request never got an answer (offline, server down, timed out). */
	get isNetworkError(): boolean {
		return this.status === 0;
	}

	/** The short machine word the server sends as `error` (for example `quota`), when it sends one. */
	get code(): string | undefined {
		return typeof this.data.error === 'string' ? this.data.error : undefined;
	}

	/** The `reason` the server gives for a refused sign-in. */
	get reason(): string | undefined {
		return typeof this.data.reason === 'string' ? this.data.reason : undefined;
	}
}

export const isApiError = (error: unknown): error is ApiError => error instanceof ApiError;

/** Makes an ApiError out of whatever a request threw. */
export function toApiError(error: unknown): ApiError {
	if (error instanceof ApiError) return error;
	if (axios.isAxiosError(error)) {
		const data = isRecord(error.response?.data) ? error.response.data : {};
		const status = error.response?.status ?? 0;
		const said = typeof data.error === 'string' ? data.error : typeof data.message === 'string' ? data.message : '';
		const message = said || (status === 0 ? NETWORK_ERROR : error.message);
		return new ApiError(status, data, message);
	}
	return new ApiError(0, {}, error instanceof Error ? error.message : NETWORK_ERROR);
}

export interface HttpOptions extends AxiosRequestConfig {
	/** Adds the request-source header to every write. On for this website's own server; off for a separate backend (its CORS does not list it). */
	sourceHeader?: boolean;
}

/**
 * An axios instance. By default it talks to this website's own server (same origin, cookies go along, every write carries
 * the request-source header). Every failure becomes an ApiError.
 */
export function createHttp({ sourceHeader = true, ...overrides }: HttpOptions = {}): AxiosInstance {
	const instance = axios.create({
		timeout: DEFAULT_TIMEOUT_MS,
		withCredentials: true,
		headers: { Accept: 'application/json' },
		...overrides,
	});
	instance.interceptors.request.use((config) => {
		const writes = (config.method ?? 'get').toLowerCase() !== 'get';
		if (sourceHeader && writes && !config.headers.has(REQUEST_SOURCE_HEADER)) config.headers.set(REQUEST_SOURCE_HEADER, 'dashboard' satisfies RequestSource);
		return config;
	});
	instance.interceptors.response.use(undefined, (error: unknown) => Promise.reject(toApiError(error)));
	return instance;
}

export const http = createHttp();

/** GET and read the JSON body. Throws an ApiError. */
export const getJson = async <T>(url: string, config?: AxiosRequestConfig): Promise<T> => (await http.get<T>(url, config)).data;

/** POST, PUT or DELETE a JSON body and read the JSON answer. Throws an ApiError. */
export async function sendJson<T>(method: 'post' | 'put' | 'delete', url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
	return (await http.request<T>({ ...config, method, url, data: body })).data;
}

/** Says who is asking, for the routes that tell the dashboard and the chat box apart. */
export const asSource = (source: RequestSource): AxiosRequestConfig => ({ headers: { [REQUEST_SOURCE_HEADER]: source } });

export interface RawResponse {
	ok: boolean;
	status: number;
	data: Record<string, unknown>;
}

/**
 * For code that reads the status itself (the dashboard's forms): it never throws. An error status comes back as
 * `ok: false` with the server's body, and an unreachable server as status 0.
 */
export async function rawRequest(method: 'get' | 'post' | 'put' | 'delete', url: string, body?: unknown, config?: AxiosRequestConfig): Promise<RawResponse> {
	try {
		const response = await http.request({ ...config, method, url, data: body, validateStatus: () => true });
		const data = isRecord(response.data) ? response.data : {};
		return { ok: response.status >= 200 && response.status < 300, status: response.status, data };
	} catch (error) {
		const failure = toApiError(error);
		return { ok: false, status: failure.status, data: { error: failure.message } };
	}
}
