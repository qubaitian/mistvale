import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../core/match.js'
import { strike, cast } from '../core/combat.js'
import { Damage, DEFAULT_DAMAGE, damagePreview } from '../core/damage.js'

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-8, actual + ' != ' + expected)
}

test('a damage preview multiplies all bonuses and both defenses without rounding', () => {
  const plain = damagePreview(DEFAULT_DAMAGE, 'gunner.attack', { level: 1, blade: true })
  close(plain.value, 36.96)
  const all = damagePreview(DEFAULT_DAMAGE, 'gunner.shot', {
    level: 5,
    blade: true,
    iron: true,
    shield: true,
    brave: true,
  })
  close(all.value, 80 * 1.3 * 1.12 * 1.1 * 0.48 * 0.82)
  assert.equal(all.base, 80)
  assert.equal(all.level, 1.3)
  assert.equal(all.shield, 0.48)
  assert.equal(all.brave, 0.82)
  assert.equal(
    damagePreview(DEFAULT_DAMAGE, 'giant.attack', { level: 12, blade: true, iron: true }).value,
    52
  )
  assert.equal(damagePreview(DEFAULT_DAMAGE, 'beast.attack', { shield: true }).value, 12 * 0.48)
  assert.equal(damagePreview(DEFAULT_DAMAGE, 'gunner.bomb', { immune: true }).value, 0)
})

test('edits are validated, isolated by match and reversible', () => {
  const a = new Damage()
  const b = new Damage()
  const before = a.values
  assert.ok(a.set('gunner.attack', 99.25))
  assert.ok(a.set('shield', 100))
  assert.ok(a.set('iron', 0))
  assert.equal(a.values['gunner.attack'], 99.25)
  assert.equal(before['gunner.attack'], 33)
  assert.equal(b.values['gunner.attack'], 33)
  for (const bad of [NaN, Infinity, -1, 10000, '55', null, {}, false]) {
    assert.equal(a.set('gunner.attack', bad), false)
  }
  for (const key of ['constructor', '__proto__', 'damage', 'warden.ward', 'ranger.dash', 'oracle.heal']) {
    assert.equal(a.set(key, 123), false)
  }
  assert.equal(a.set('brave', 101), false)
  assert.equal(a.values['gunner.attack'], 99.25)
  a.reset()
  assert.deepEqual(a.values, DEFAULT_DAMAGE)
})

test('a real hit records the calculation, health lost and source only for the participants', () => {
  const m = new Match({ seed: 2 })
  const id = m.join(0, 'gunner')
  const other = m.join(1, 'warden')
  assert.equal(m.act(id, { type: 'damage', key: 'gunner.attack', value: 700 }), false)
  m.step()
  const first = m.frame(id).damage
  const hit = first.hits[0]
  assert.ok(hit.outgoing)
  assert.equal(hit.source, 'gunner.attack')
  assert.equal(hit.target, 'wolf')
  close(hit.value, 36.96)
  close(hit.lost, 36.96)
  close(first.dealt, 36.96)
  close(first.dps, 36.96 / 5)
  assert.ok(!m.frame(other).damage.hits.some((h) => h.id === hit.id))
  const fx = m.frame(id).effects.find((e) => e.kind === 'hit' && e.from === id)
  assert.equal(fx.amount, 37)
  assert.ok(m.damage.set('gunner.shot', 500))
  assert.ok(m.act(id, { type: 'skill', slot: 0, x: 0, z: 0 }))
  const now = m.frame(id).damage
  const shot = now.hits.find((e) => e.source === 'gunner.shot')
  assert.equal(shot.base, 500)
  close(shot.value, 560)
  assert.ok(shot.lost > 0 && shot.lost <= 90)
  assert.ok(now.dealt < now.hits.reduce((n, h) => n + h.value, 0))
  assert.equal(first.hits.length, 1)
  m.damage.reset()
  assert.equal(shot.base, 500)
  m.leave(id)
  const next = m.join(0, 'warden')
  assert.equal(next, id)
  assert.equal(m.frame(next).damage.hits.length, 0)
  assert.equal(m.frame(next).damage.dealt, 0)
})

function actors() {
  const m = new Match({ seed: 6 })
  const attacker = {
    id: 501,
    human: true,
    hero: 'gunner',
    side: 0,
    x: 0,
    z: 0,
    item: 'blade',
    attack: 0,
    hp: 185,
    max: 185,
    cool: [0, 0, 0],
    contribution: 0,
  }
  const target = {
    id: 502,
    human: true,
    hero: 'warden',
    side: 1,
    x: 1,
    z: 0,
    shield: 2,
    talent: 'brave',
    hp: 500,
    max: 500,
  }
  m.heroes = [attacker, target]
  m.units = [attacker, target]
  return { m, attacker, target }
}
test('shield, talent and mine reflect live edits on the next strike without changing healing', () => {
  const { m, attacker, target } = actors()
  m.sides[0].level = 3
  m.sites.find((q) => q.id === 'iron').owner = 0
  const hit = () => {
    attacker.attack = 0
    strike(m, attacker, target)
    return m.damage.report(target.id, m.time).hits[0]
  }
  const first = hit()
  assert.equal(first.outgoing, false)
  close(first.value, 33 * 1.15 * 1.12 * 1.1 * 0.48 * 0.82)
  for (const [key, value] of Object.entries({
    'gunner.attack': 55,
    level: 10,
    blade: 25,
    iron: 30,
    shield: 50,
    brave: 20,
  }))
    assert.ok(m.damage.set(key, value))
  const before = target.hp
  const second = hit()
  close(second.value, 55 * 1.2 * 1.25 * 1.3 * 0.5 * 0.8)
  close(second.lost, before - target.hp)
  close(m.damage.report(target.id, 0).taken, first.lost + second.lost)
  const after = target.hp
  target.grace = 1
  assert.equal(hit().value, 0)
  target.grace = 0
  m.damage.set('gunner.attack', 0)
  assert.equal(hit().lost, 0)
  assert.equal(target.hp, after)
  attacker.hero = 'oracle'
  attacker.hp = 1
  cast(m, attacker, 1, 0, 0)
  close(attacker.hp, 1 + 56 * 1.15 * 1.12 * 1.1)
  assert.equal(m.damage.report(attacker.id, 5).dps, 0)
})
test('every damaging skill and monster attack reads the corresponding live setting', () => {
  for (const [hero, skills] of Object.entries({
    warden: ['slash', 'charge'],
    ranger: ['arrows', null, 'rain'],
    gunner: ['shot', 'blast', 'bomb'],
    oracle: ['spark'],
  })) {
    for (const [slot, name] of skills.entries()) {
      if (!name) continue
      const { m, attacker, target } = actors()
      attacker.hero = hero
      const key = hero + '.' + name
      assert.ok(m.damage.set(key, 11))
      assert.ok(cast(m, attacker, slot, 1, 0))
      const hit = m.damage.report(attacker.id, 0).hits[0]
      assert.equal(hit.source, key)
      close(500 - target.hp, 11 * 1.12 * 0.48 * 0.82)
    }
  }
  for (const kind of ['wolf', 'beast', 'giant']) {
    const { m, attacker, target } = actors()
    m.damage.set(kind + '.attack', 25)
    strike(m, { kind, side: -1, id: 818, x: 0, z: 0, attack: 0 }, target)
    close(500 - target.hp, 25 * 0.48 * 0.82)
  }
})
