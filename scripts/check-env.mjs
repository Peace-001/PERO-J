#!/usr/bin/env node
import { readFileSync } from 'node:fs';

const modeArg = process.argv.find((arg) => arg.startsWith('--mode='));
const mode = modeArg?.split('=')[1] ?? 'local';
if (!['local', 'staging', 'mainnet'].includes(mode)) {
  console.error('Usage: node scripts/check-env.mjs --mode=local|staging|mainnet [env-file]');
  process.exit(2);
}
const path = process.argv.find((arg) => !arg.startsWith('--') && arg.endsWith('.env')) ?? '.env';
let source;
try { source = readFileSync(path, 'utf8'); }
catch { console.error(`Environment file not found: ${path}`); process.exit(1); }
const values = new Map();
for (const line of source.split(/\r?\n/)) {
  const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
  if (match) values.set(match[1], match[2].replace(/^['"]|['"]$/g, ''));
}
const required = ['DATABASE_URL', 'API_ADMIN_KEY'];
if (mode !== 'local') required.push('SOROBAN_RPC_URL', 'NETWORK_PASSPHRASE');
const errors = required.filter((key) => !values.get(key));
if (mode === 'mainnet' && values.get('NETWORK_PASSPHRASE') !== 'Public Global Stellar Network ; September 2015') {
  errors.push('NETWORK_PASSPHRASE must be the Stellar Public network passphrase');
}
if (mode === 'mainnet' && /localhost|testnet/i.test(values.get('SOROBAN_RPC_URL') ?? '')) {
  errors.push('SOROBAN_RPC_URL must not target localhost or testnet');
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Environment configuration is valid for ${mode}.`);
