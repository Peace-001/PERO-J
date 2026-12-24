#!/usr/bin/env node
import { readFileSync } from 'node:fs';
const file = readFileSync('stellar.toml', 'utf8');
for (const key of ['VERSION', 'NETWORK_PASSPHRASE', 'ORG_NAME', 'ORG_URL', 'ORG_DESCRIPTION', 'ORG_OFFICIAL_EMAIL', 'ORG_GITHUB', 'ORG_LICENSE']) {
  if (!new RegExp(`^${key}\\s*=`, 'm').test(file)) throw new Error(`Missing SEP-1 key: ${key}`);
}
if (process.argv.includes('--release') && /issuer\s*=\s*"GAAA+A*WHF5"/.test(file)) throw new Error('Replace the placeholder currency issuer before a mainnet release.');
if (!/^\[\[CURRENCIES\]\]/m.test(file)) throw new Error('Missing [[CURRENCIES]] entry.');
