import test from 'node:test';
import assert from 'node:assert/strict';
import { GENERAL_DISTRICT_ID, OPERATIONAL_DISTRICTS } from '../mock/districts';
import { DISTRICT_MAP_OUTLINES } from '../data/districtMapOutlines';

test('All 35 operational districts and Tamil Nadu state have valid SVG outlines', () => {
  assert.equal(OPERATIONAL_DISTRICTS.length, 35);

  const stateOutline = DISTRICT_MAP_OUTLINES[GENERAL_DISTRICT_ID];
  assert.ok(stateOutline, 'Missing complete Tamil Nadu state outline');
  assert.ok(stateOutline.paths.length > 0, 'Tamil Nadu state outline has no paths');

  for (const district of OPERATIONAL_DISTRICTS) {
    const asset = DISTRICT_MAP_OUTLINES[district.id];
    assert.ok(asset, `Missing geographical outline for district: ${district.id}`);
    assert.ok(asset.paths.length > 0, `Empty path list for district: ${district.id}`);
    const vbParts = asset.viewBox.split(/\s+/).map(Number);
    assert.equal(vbParts.length, 4, `Invalid viewBox for ${district.id}: ${asset.viewBox}`);
    assert.ok(vbParts[2] > 0 && vbParts[3] > 0, `Non-positive dimensions for ${district.id}`);
    for (const d of asset.paths) {
      assert.ok(d.startsWith('M') && d.endsWith('Z'), `Malformed SVG path for ${district.id}`);
    }
  }
});

test('Every district outline is geographically unique and never reuses the state outline', () => {
  const seen = new Map<string, string>();
  const stateSig = DISTRICT_MAP_OUTLINES[GENERAL_DISTRICT_ID].paths.join('|');
  seen.set(stateSig, GENERAL_DISTRICT_ID);

  for (const district of OPERATIONAL_DISTRICTS) {
    const sig = DISTRICT_MAP_OUTLINES[district.id].paths.join('|');
    assert.equal(
      seen.has(sig),
      false,
      `District ${district.id} duplicates outline of ${seen.get(sig)}`,
    );
    seen.set(sig, district.id);
  }
  assert.equal(seen.size, 36);
});

test('Unknown district IDs have no fallback shape', () => {
  assert.equal(DISTRICT_MAP_OUTLINES['nonexistent-district'], undefined);
  assert.equal(DISTRICT_MAP_OUTLINES[''], undefined);
});
