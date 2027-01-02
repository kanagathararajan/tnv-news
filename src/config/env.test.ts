import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_ENV, isBackendConfigured, normalizeApiBaseUrl } from './env';

test('normalizeApiBaseUrl handles missing, empty, and whitespace values safely', () => {
  assert.equal(normalizeApiBaseUrl(undefined), '');
  assert.equal(normalizeApiBaseUrl(null), '');
  assert.equal(normalizeApiBaseUrl(''), '');
  assert.equal(normalizeApiBaseUrl('   '), '');
  assert.equal(normalizeApiBaseUrl(123), '');
});

test('normalizeApiBaseUrl trims whitespace and strips trailing slashes', () => {
  assert.equal(normalizeApiBaseUrl('https://api.example.com/'), 'https://api.example.com');
  assert.equal(normalizeApiBaseUrl('  https://api.example.com///  '), 'https://api.example.com');
  assert.equal(
    normalizeApiBaseUrl('https://api.example.com/v1/'),
    'https://api.example.com/v1',
  );
});

test('isBackendConfigured returns false when apiBaseUrl is empty and true when set', () => {
  assert.equal(isBackendConfigured({ apiBaseUrl: '' }), false);
  assert.equal(isBackendConfigured({ apiBaseUrl: 'https://api.example.com' }), true);
});

test('APP_ENV loads safely without throwing when VITE_API_BASE_URL is unset', () => {
  assert.equal(typeof APP_ENV.apiBaseUrl, 'string');
  assert.equal(isBackendConfigured(), APP_ENV.apiBaseUrl.length > 0);
});
