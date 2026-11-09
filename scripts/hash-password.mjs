// Usage: node scripts/hash-password.mjs "<password>"
// Prints the value for DOCTOR_PASSWORD_HASH. Never commit the password itself.
import { randomBytes, scryptSync } from 'node:crypto';

const password = process.argv[2];
if (!password || password.length < 10) {
	console.error('Pass a password of at least 10 characters:  node scripts/hash-password.mjs "<password>"');
	process.exit(1);
}
const salt = randomBytes(16);
const key = scryptSync(password, salt, 64);
console.log(`scrypt:${salt.toString('hex')}:${key.toString('hex')}`);
console.log('AUTH_SECRET (random, keep private):', randomBytes(32).toString('hex'));
