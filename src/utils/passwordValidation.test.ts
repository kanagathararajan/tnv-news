import test from 'node:test';
import assert from 'node:assert/strict';
import {
  authenticateUserCredentials,
  getPasswordChecks,
  validatePasswordStrength,
} from './newsLogic';
import { User } from '../types';

const TEST_USERS: User[] = [
  {
    id: 'test-reader',
    name: 'Test Reader',
    email: 'reader@example.test',
    password: 'Password123',
    role: 'reader',
    avatarInitials: 'TR',
    avatarColor: '#176B3A',
    preferredDistrictIds: ['chennai'],
    assignedDistrictIds: [],
    joinedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'test-author',
    name: 'Test Author',
    email: 'author@example.test',
    password: 'Password123',
    role: 'volunteer_author',
    avatarInitials: 'TA',
    avatarColor: '#1F5D4A',
    preferredDistrictIds: ['madurai'],
    assignedDistrictIds: [],
    joinedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'test-admin',
    name: 'Test District Admin',
    email: 'admin@example.test',
    password: 'Password123',
    role: 'district_admin',
    avatarInitials: 'DA',
    avatarColor: '#104D2B',
    preferredDistrictIds: ['chennai'],
    assignedDistrictIds: ['chennai'],
    joinedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'test-super',
    name: 'Test Super Admin',
    email: 'super@example.test',
    password: 'Password123',
    role: 'super_admin',
    avatarInitials: 'SA',
    avatarColor: '#0B361E',
    preferredDistrictIds: [],
    assignedDistrictIds: [],
    joinedAt: '2026-01-01T00:00:00Z',
  },
];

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

test('Credential verification authenticates valid test fixtures across all four roles', () => {
  for (const u of TEST_USERS) {
    const res = authenticateUserCredentials(u.email, 'Password123', TEST_USERS);
    assert.equal(res.success, true, `Expected login success for ${u.email}`);
  }
});
