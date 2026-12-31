import assert from 'node:assert/strict';
import {
  ICON_LIFT, ROW_LIMIT, TAB_COUNT, TAB_HEIGHT, restingWave, sampleWave,
  tabBarPath, waveCurve, waveDuration,
} from '../src/components/nav/tabGeometry.ts';

assert.equal(ICON_LIFT, 7);
assert.equal(TAB_COUNT, 5);
assert.equal(waveDuration(1), 500);
assert.equal(waveDuration(4), 750);
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.001);

for (const width of [280, 320, 360, 393, 430, 640, 768, 1024]) {
  const row = Math.min(width, ROW_LIMIT);
  for (let i = 0; i <= 80; i++) {
    const position = i / 20;
    const center = (width - row) / 2 + (position + 0.5) * row / TAB_COUNT;
    for (const visible of [0, 0.5, 1]) {
      for (const lean of [-1, 0, 1]) {
        const swell = Math.abs(lean);
        const path = tabBarPath(width, TAB_HEIGHT + 24, position, visible, swell, lean);
        assert.doesNotMatch(path, /NaN|Infinity/);
        const coords = path.match(/-?\d+(?:\.\d+)?/g)!.map(Number);
        const left = coords[2], right = coords[14];
        assert.ok(left >= -0.001 && right <= width + 0.001);
        if (!swell) close((right + left) / 2, center);
        close(coords[8], center);
        close(coords[9], 0.5 + visible * (16 + 9 * swell));
        close(coords[16], width);
        close(coords[17], TAB_HEIGHT + 24);
        assert.ok(path.includes(waveCurve(width, position, visible, swell, lean).slice(1)));
      }
    }
  }
}

for (let start = 0; start < TAB_COUNT; start++) {
  for (let end = 0; end < TAB_COUNT; end++) {
    if (start === end) continue;
    const from = restingWave(start);
    const duration = waveDuration(Math.abs(end - start));
    const at = (ms: number) => sampleWave(from, end, ms, duration);
    assert.deepEqual(at(0), from);
    assert.deepEqual(at(duration), restingWave(end));
    assert.equal(at(60).position, start);
    assert.equal(at(160).focus[start], 0);
    assert.equal(at(duration - 200).focus[end], 0);
    const middle = at(duration / 2);
    assert.ok(middle.swell > 0.9);
    assert.equal(Math.sign(middle.lean), Math.sign(end - start));
    assert.ok(middle.focus.every(value => value === 0));
    for (let ms = 0; ms <= duration; ms += 10) {
      const interrupted = at(ms);
      const reverse = waveDuration(Math.abs(interrupted.position - start));
      assert.deepEqual(sampleWave(interrupted, start, 0, reverse), interrupted);
      const returned = sampleWave(interrupted, start, reverse, reverse);
      close(returned.position, start);
      assert.equal(returned.focus[start], 1);
      assert.equal(returned.swell, 0);
    }
  }
}
console.log('Wave geometry, timing, icon handoff and interrupted transitions passed.');
