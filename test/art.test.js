import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3 } from 'three'
import { HEROES } from '../core/rules.js'
import { figure, pose } from '../web/figures.js'

test('all hero models use the same ground plane and have animated silhouettes', () => {
  for (const hero of Object.keys(HEROES)) {
    const model = figure(hero, 0)
    pose(model, 0, {})
    const bounds = new Box3().setFromObject(model, true)
    assert.ok(Math.abs(bounds.min.y) < 0.08, hero + ' feet')
    assert.ok(bounds.max.y > 1.9 && bounds.max.y < 3.6, hero + ' scale')
    const before = bounds.max.clone()
    pose(model, 0.9, { moving: true, swing: 0.15 })
    const swing = new Box3().setFromObject(model, true)
    assert.ok(swing.max.distanceTo(before) > 0.01, hero + ' swing')
    let batches = 0
    model.traverse((obj) => {
      if (obj.isMesh) batches++
    })
    assert.ok(batches < 10, hero + ' draw calls')
  }
})
