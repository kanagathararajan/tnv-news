import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DISTRICTS,
  GENERAL_DISTRICT,
  OPERATIONAL_DISTRICTS,
} from '../mock/districts';
import {
  getMoreFromDistrictRoute,
  hasInternalHistory,
} from './articleNavigation';

test('getMoreFromDistrictRoute routes statewide articles to /general', () => {
  assert.equal(getMoreFromDistrictRoute(GENERAL_DISTRICT), '/general');
});

test('getMoreFromDistrictRoute routes all 35 operational districts dynamically to /district/:slug', () => {
  assert.equal(OPERATIONAL_DISTRICTS.length, 35);
  for (const district of OPERATIONAL_DISTRICTS) {
    assert.equal(
      getMoreFromDistrictRoute(district),
      `/district/${district.slug}`,
    );
  }
});

test('getMoreFromDistrictRoute handles Thanjavur and unknown districts without hardcoded Chennai fallback', () => {
  const thanjavur = DISTRICTS.find((d) => d.id === 'thanjavur');
  assert.ok(thanjavur);
  assert.equal(getMoreFromDistrictRoute(thanjavur), '/district/thanjavur');
  assert.equal(getMoreFromDistrictRoute(undefined), '/');
});

test('hasInternalHistory returns true only for finite positive numeric router idx', () => {
  assert.equal(hasInternalHistory({ idx: 1 }), true);
  assert.equal(hasInternalHistory({ idx: 7, key: 'abc' }), true);

  assert.equal(hasInternalHistory({ idx: 0 }), false);
  assert.equal(hasInternalHistory({ idx: -1 }), false);
  assert.equal(hasInternalHistory({ idx: Number.NaN }), false);
  assert.equal(hasInternalHistory({ idx: Number.POSITIVE_INFINITY }), false);
  assert.equal(hasInternalHistory({ idx: '1' }), false);
  assert.equal(hasInternalHistory({}), false);
  assert.equal(hasInternalHistory(null), false);
  assert.equal(hasInternalHistory(undefined), false);
  assert.equal(hasInternalHistory('history'), false);
});
