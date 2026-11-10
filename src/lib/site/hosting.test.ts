import { describe, expect, test } from 'vitest';
import { isSecureRequest } from '../auth/server';
import { buildSitemap, getSitemapPaths } from './sitemap';
import { SECURITY_HEADERS } from './security';

const request = (url: string, headers: Record<string, string> = {}) => new Request(url, { headers });

describe('isSecureRequest (cookie "Secure" flag behind a reverse proxy)', () => {
	test('true for https, or when the proxy says the visitor used https', () => {
		expect(isSecureRequest(request('https://clinic.example/login'))).toBe(true);
		expect(isSecureRequest(request('http://app:3000/login', { 'x-forwarded-proto': 'https' }))).toBe(true);
		expect(isSecureRequest(request('http://app:3000/login', { 'x-forwarded-proto': 'https, http' }))).toBe(true);
	});

	test('false for plain http, so a login over http still works', () => {
		expect(isSecureRequest(request('http://187.127.164.72:8000/login'))).toBe(false);
		expect(isSecureRequest(request('http://app:3000/login', { 'x-forwarded-proto': 'http' }))).toBe(false);
	});
});

describe('SECURITY_HEADERS (formerly in vercel.json)', () => {
	test('block sniffing, framing and sensor access, and limit the referrer', () => {
		expect(SECURITY_HEADERS).toEqual({
			'X-Content-Type-Options': 'nosniff',
			'Referrer-Policy': 'strict-origin-when-cross-origin',
			'X-Frame-Options': 'DENY',
			'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
		});
	});
});

describe('sitemap', () => {
	test('lists the public pages and every detail page, never the private areas', () => {
		const paths = getSitemapPaths();
		for (const page of ['/', '/about', '/blog', '/services', '/contact', '/book-appointment', '/faq']) expect(paths).toContain(page);
		expect(paths).toContain('/blog/understanding-diabetes-early-signs-and-prevention');
		expect(paths.some((p) => p.startsWith('/services/'))).toBe(true);
		expect(paths.some((p) => p.startsWith('/case-study/'))).toBe(true);
		expect(paths.some((p) => p.startsWith('/areas-of-expertise/'))).toBe(true);
		for (const hidden of ['/login', '/logout', '/dashboard', '/api']) {
			expect(paths.some((p) => p === hidden || p.startsWith(`${hidden}/`)), hidden).toBe(false);
		}
		expect(new Set(paths).size).toBe(paths.length);
	});

	test('builds valid XML with absolute, escaped addresses', () => {
		const xml = buildSitemap('https://clinic.example/', ['/', '/blog/a&b']);
		expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
		expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
		expect(xml).toContain('<loc>https://clinic.example/</loc>');
		expect(xml).toContain('<loc>https://clinic.example/blog/a&amp;b</loc>');
		expect(xml.trim().endsWith('</urlset>')).toBe(true);
	});
});
