import test from 'node:test';
import assert from 'node:assert/strict';
import { readMenuConfig } from './config.ts';
const valid = { VITE_API_URL: 'https://coffee.example/v1/', VITE_MERCHANT_ID: '11111111-1111-4111-8111-111111111111' };
test('local default matches backend example port and leaves checkout disabled', () => {
  const config = readMenuConfig({});
  assert.equal(config.base, 'http://localhost:3001/v1');
  assert.equal(config.mockOrder, false);
  assert.equal(config.estimatedTax, null);
});
test('hosted builds require HTTPS and a merchant', () => {
  assert.throws(() => readMenuConfig({}, true), /Hosted builds/);
  assert.throws(() => readMenuConfig({ ...valid, VITE_API_URL: 'http://coffee.example/v1' }, true), /Hosted builds/);
  assert.throws(() => readMenuConfig({ ...valid, VITE_API_URL: 'https://localhost/v1' }, true), /Hosted builds/);
  assert.equal(readMenuConfig(valid, true).base, 'https://coffee.example/v1');
});
test('reject invalid API URL and tenant values', () => {
  for (const url of ['https://coffee.example', 'https://coffee.example/v1?x=1', 'https://user:pass@coffee.example/v1', 'file:///v1']) {
    assert.throws(() => readMenuConfig({ ...valid, VITE_API_URL: url }));
  }
  assert.throws(() => readMenuConfig({ ...valid, VITE_MERCHANT_ID: 'not-a-uuid' }));
});
test('tax estimate and checkout simulation must be configured explicitly', () => {
  assert.equal(readMenuConfig({ ...valid, VITE_ESTIMATED_TAX_PERCENT: '8', VITE_MOCK_ORDER: '1' }).estimatedTax, 8);
  assert.equal(readMenuConfig({ ...valid, VITE_MOCK_ORDER: '1' }).mockOrder, true);
  assert.throws(() => readMenuConfig({ VITE_ESTIMATED_TAX_PERCENT: '-1' }));
  assert.throws(() => readMenuConfig({ VITE_MOCK_ORDER: 'true' }));
});
