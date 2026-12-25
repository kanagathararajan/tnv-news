import test from 'node:test';
import assert from 'node:assert/strict';
import {
  authenticateUserCredentials,
  getPasswordChecks,
  validatePasswordStrength,
} from './newsLogic';
import { MOCK_USERS } from '../mock/users';

test('Password validation accepts passwords meeting all 5 complexity rules', () => {
  const validPasswords = [
    'Strong@123',
    'Tnv#2026a',
    'Pass!99x',
    'Valid$0z',
    'Secure%1a',
    'Admin&9q',
  ];
  for (const pwd of validPasswords) {
    const res = validatePasswordStrength(pwd);
    assert.equal(res.valid, true, `Expected valid for "${pwd}"`);
    assert.equal(res.error, undefined);
    assert.equal(res.checks.every((c) => c.met), true);
  }
});

test('Password validation rejects invalid passwords with clear error and exact checklist state', () => {
  const cases: Array<{ value: string; unmetIds: string[] }> = [
    { value: '', unmetIds: ['length', 'uppercase', 'lowercase', 'number', 'special'] },
    { value: 'Ab1!', unmetIds: ['length'] },
    { value: 'weak@123', unmetIds: ['uppercase'] },
    { value: 'WEAK@123', unmetIds: ['lowercase'] },
    { value: 'Weak@abc', unmetIds: ['number'] },
    { value: 'Password123', unmetIds: ['special'] },
    { value: 'Password 123', unmetIds: ['special'] },
  ];

  for (const c of cases) {
    const res = validatePasswordStrength(c.value);
    assert.equal(res.valid, false, `Expected invalid for "${c.value}"`);
    assert.match(res.error ?? '', /at least 8 characters/i);
    const unmet = getPasswordChecks(c.value)
      .filter((item) => !item.met)
      .map((item) => item.id);
    assert.deepEqual(unmet, c.unmetIds, `Checklist mismatch for "${c.value}"`);
  }
});

test('Existing demo accounts across all four roles still authenticate with Password123', () => {
  const demoEmails = [
    'reader@tnvnews.demo',
    'author@tnvnews.demo',
    'admin.chennai@tnvnews.demo',
    'superadmin@tnvnews.demo',
  ];
  for (const email of demoEmails) {
    const res = authenticateUserCredentials(email, 'Password123', MOCK_USERS);
    assert.equal(res.success, true, `Expected login success for ${email}`);
  }
});
