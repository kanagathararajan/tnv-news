import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LEGACY_DEMO_STORAGE_KEYS,
  STORAGE_KEYS,
  cleanupLegacyDemoStorage,
  mockApi,
} from './mockApi';
import { MOCK_USERS } from '../mock/users';
import {
  MOCK_ARTICLES,
  MOCK_COMMENTS,
  MOCK_INITIAL_BREAKING_NEWS,
  MOCK_INITIAL_NOTIFICATIONS,
} from '../mock/articles';
import { MOCK_INITIAL_REPORTS } from '../mock/reports';
import { OPERATIONAL_DISTRICTS } from '../mock/districts';

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
  return store;
}

test('Demo data collections are empty and all 35 operational districts remain preserved', () => {
  assert.equal(MOCK_USERS.length, 0);
  assert.equal(MOCK_ARTICLES.length, 0);
  assert.equal(MOCK_COMMENTS.length, 0);
  assert.equal(MOCK_INITIAL_NOTIFICATIONS.length, 0);
  assert.equal(MOCK_INITIAL_REPORTS.length, 0);
  assert.equal(MOCK_INITIAL_BREAKING_NEWS.isActive, false);
  assert.equal(MOCK_INITIAL_BREAKING_NEWS.articleId, null);
  assert.equal(OPERATIONAL_DISTRICTS.length, 35);
});

test('Hydration cleans legacy demo storage keys, preserves unrelated storage, migrates theme, and starts empty', async () => {
  const store = installMemoryLocalStorage();

  // Populate legacy demo keys + legacy theme + unrelated app key
  for (const key of LEGACY_DEMO_STORAGE_KEYS) {
    store.set(key, JSON.stringify([{ legacy: true }]));
  }
  store.set('tnv_demo_theme_v1', 'dark');
  store.set('unrelated_browser_key', 'keep-me');

  const res = await mockApi.hydrate();
  assert.equal(res.success, true);
  assert.ok(res.data);

  // All legacy demo keys removed
  for (const key of LEGACY_DEMO_STORAGE_KEYS) {
    assert.equal(store.has(key), false, `Expected legacy key removed: ${key}`);
  }
  assert.equal(store.has('tnv_demo_theme_v1'), false);

  // Theme migrated & unrelated storage preserved
  assert.equal(store.get(STORAGE_KEYS.theme), 'dark');
  assert.equal(store.get('unrelated_browser_key'), 'keep-me');

  // Fresh state starts strictly empty with no auto-login
  assert.deepEqual(res.data.users, []);
  assert.deepEqual(res.data.articles, []);
  assert.deepEqual(res.data.comments, []);
  assert.deepEqual(res.data.notifications, []);
  assert.deepEqual(res.data.reports, []);
  assert.deepEqual(res.data.bookmarksByUser, {});
  assert.deepEqual(res.data.subscriptionsByUser, {});
  assert.equal(res.data.breakingNews.isActive, false);
  assert.equal(res.data.currentUserId, null);
});

test('Hydration clears dangling session IDs and never auto-repopulates demo records', async () => {
  const store = installMemoryLocalStorage();
  store.set(STORAGE_KEYS.sessionUserId, 'user-super-admin');

  const res = await mockApi.hydrate();
  assert.equal(res.success, true);
  assert.equal(res.data?.currentUserId, null);
  assert.equal(store.has(STORAGE_KEYS.sessionUserId), false);
  assert.equal(res.data?.users.length, 0);
  assert.equal(res.data?.articles.length, 0);

  cleanupLegacyDemoStorage();
  assert.equal(store.has(STORAGE_KEYS.sessionUserId), false);
});

test('clearLocalData removes TNV records while keeping theme and unrelated keys intact', async () => {
  const store = installMemoryLocalStorage();
  store.set(STORAGE_KEYS.users, JSON.stringify([{ id: 'u1', email: 'a@example.com' }]));
  store.set(STORAGE_KEYS.theme, 'dark');
  store.set('other_app_setting', 'preserved');

  await mockApi.clearLocalData();
  assert.equal(store.has(STORAGE_KEYS.users), false);
  assert.equal(store.get(STORAGE_KEYS.theme), 'dark');
  assert.equal(store.get('other_app_setting'), 'preserved');
});
