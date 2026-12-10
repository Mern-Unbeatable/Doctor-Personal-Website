import { describe, expect, test } from 'vitest';
import { isSecureRequest } from '../auth/server';
import { stubBackendChambers } from '../chambers/test-support';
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
	test('block sniffing and framing, allow the camera and microphone for a call, and limit the referrer', () => {
		expect(SECURITY_HEADERS).toEqual({
			'X-Content-Type-Options': 'nosniff',
			'Referrer-Policy': 'strict-origin-when-cross-origin',
			'X-Frame-Options': 'DENY',
			'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=()',
		});
	});
});

describe('sitemap', () => {
	test('lists the public pages and every detail page, never the private areas', async () => {
		stubBackendChambers();
		const paths = await getSitemapPaths();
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
		expect(xml).toContain('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');
		expect(xml).toContain('<loc>https://clinic.example/</loc>');
		expect(xml).toContain('<loc>https://clinic.example/blog/a&amp;b</loc>');
		expect(xml.trim().endsWith('</urlset>')).toBe(true);
	});

	test('lists every page in English and in Bangla, each pointing at the other language', () => {
		const xml = buildSitemap('https://clinic.example', ['/', '/blog']);
		for (const loc of ['https://clinic.example/', 'https://clinic.example/bn', 'https://clinic.example/blog', 'https://clinic.example/bn/blog']) {
			expect(xml).toContain('<loc>' + loc + '</loc>');
		}
		expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
		expect(xml).toContain('<xhtml:link rel="alternate" hreflang="en" href="https://clinic.example/blog"/>');
		expect(xml).toContain('<xhtml:link rel="alternate" hreflang="bn" href="https://clinic.example/bn/blog"/>');
		expect((xml.match(/<url>/g) ?? []).length).toBe(4);
	});

	test('never lists private pages in either language', async () => {
		const xml = buildSitemap('https://clinic.example', await getSitemapPaths());
		expect(xml).not.toMatch(/\/(dashboard|login|logout|api)/);
	});
});
