// Anchored dropdown placement: src/components/common/menuLayout.ts
import { it } from 'node:test'
import assert from 'node:assert/strict'
const { getMenuLayout: layout } = await import('../src/components/common/menuLayout.ts')

it('aligns a right-edge menu to the trigger right edge and keeps the opening gap', () => {
  const result = layout({ x: 1720, y: 70, w: 140, h: 48 }, { width: 1920, height: 1080 }, { width: 240, height: 206 }, 16, 8)
  assert.equal(result.left, 1620)
  assert.equal(result.top, 126)
  assert.equal(result.width, 240)
  assert.equal(result.maxHeight, 938)
})

it('does not flip horizontally while one popup width fits', () => {
  const result = layout({ x: 600, y: 20, w: 60, h: 48 }, { width: 1000, height: 600 }, { width: 250, height: 300 }, 16, 8)
  assert.equal(result.left, 600)
})

it('opens upward near the bottom and scrolls overlong menus in the larger space', () => {
  const window = { width: 1000, height: 600 }
  const result = layout({ x: 900, y: 500, w: 80, h: 48 }, window, { width: 240, height: 400 }, 16, 8)
  assert.equal(result.bottom, 108)
  assert.equal(result.top, undefined)
  assert.equal(result.maxHeight, 476)
  const long = layout({ x: 400, y: 200, w: 80, h: 48 }, window, { width: 5000, height: 5000 }, 16, 8)
  assert.equal(long.left, 16)
  assert.equal(long.width, 968)
  assert.equal(long.top, 256)
  assert.equal(long.maxHeight, 328)
})

it('keeps menus inside the window for anchors at every edge, including stale offscreen ones', () => {
  for (const window of [{ width: 1920, height: 1080 }, { width: 1080, height: 1920 }, { width: 640, height: 360 }]) {
    for (const x of [-100, 0, window.width / 2, window.width, window.width + 100]) {
      for (const y of [-100, 0, window.height / 2, window.height, window.height + 100]) {
        const result = layout({ x, y, w: 80, h: 48 }, window, { width: 900, height: 600 }, 16, 8)
        assert.ok(result.left >= 16)
        assert.ok(result.left + result.width <= window.width - 16)
        assert.ok(result.maxHeight >= 0)
        if (result.top != null) assert.ok(result.top + result.maxHeight <= window.height - 16)
        else assert.ok(result.bottom + result.maxHeight <= window.height - 16)
      }
    }
  }
})
