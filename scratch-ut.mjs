import fs from 'node:fs';
function edit(file, steps) {
	let s = fs.readFileSync(file, 'utf8');
	for (const [from, to] of steps) {
		if (!s.includes(from)) throw new Error(`${file}: missing ${from.slice(0, 70)}`);
		s = s.replace(from, to);
	}
	fs.writeFileSync(file, s);
}
{
	let s = fs.readFileSync('src/components/layout/Navbar.test.ts', 'utf8');
	const a = s.indexOf("test('Navbar has a Login button that opens the three role options");
	const b = s.indexOf("test('Navbar login links stay in Bangla on a Bangla page'");
	s = s.slice(0, a) + `test('Navbar has a Login link to the one login page, in the bar and in the phone menu', async () => {
	const html = await renderNavbar();
	const links = html.match(/<a[^>]*data-login-trigger[^>]*>/g) ?? [];
	// once in the bar and once in the phone menu
	expect(links.length).toBe(2);
	for (const link of links) expect(link).toContain('href="/login"');
	// there is no role menu: the login page finds out who is signing in from the phone number
	expect(html).not.toContain('data-login-menu');
	expect(html).not.toContain('data-login-role');
});

` + s.slice(b);
	s = s.replace(`expect(html).toContain('href="/bn/sign-in/patient"');`, `expect(html).toContain('href="/login?lang=bn"');`);
	fs.writeFileSync('src/components/layout/Navbar.test.ts', s);
}
edit('src/lib/auth-ui/auth-ui.test.ts', [[`		expect(signInPath('patient', 'en')).toBe('/sign-in/patient');
		expect(signInPath('patient', 'bn')).toBe('/bn/sign-in/patient');`, `		expect(signInPath('patient', 'en')).toBe('/login');
		expect(signInPath('patient', 'bn')).toBe('/login?lang=bn');`]]);
edit('src/components/sections/sections.bn.test.ts', [[`			if (/^\/(assets|_astro|favicon)/.test(href!)) continue;`, `			// The login page has one address for both languages: Bangla is asked for with ?lang=bn.
			if (/^\/(assets|_astro|favicon)/.test(href!) || href === '/login?lang=bn') continue;`]]);
