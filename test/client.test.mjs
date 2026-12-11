import test from 'node:test';
import assert from 'node:assert/strict';
import { decodePaymentRequiredHeader } from '../src/pluck-client.mjs';

test('decodePaymentRequiredHeader parses base64 x402 payload', () => {
  const sample = { x402Version: 2, accepts: [{ network: 'eip155:8453', amount: '2000' }] };
  const encoded = Buffer.from(JSON.stringify(sample), 'utf8').toString('base64');
  assert.deepEqual(decodePaymentRequiredHeader(encoded), sample);
});

test('decodePaymentRequiredHeader returns null on invalid input', () => {
  assert.equal(decodePaymentRequiredHeader(null), null);
  assert.equal(decodePaymentRequiredHeader('not-valid-json'), null);
});
