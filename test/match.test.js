import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, riverX, isLand } from '../core/world.js'
import { Match } from '../core/match.js'

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const advance = (match, t) => {
  for (let i = 0; i < Math.round(t * 20); i++) match.step()
}

test('a seed repeats a world with reachable objectives and three river crossings', () => {
  const first = createWorld(32, 'valley')
  assert.deepEqual(first, createWorld(32, 'valley'))
  assert.notDeepEqual(first.sites, createWorld(33, 'valley').sites)
  for (let i = 1; i < 150; i++) {
    const world = createWorld(i, 'valley')
    assert.equal(world.bridges.length, 3)
    for (const z of world.bridges) assert.ok(isLand(world, riverX(world, z), z))
    for (const s of world.sites) {
      assert.ok(isLand(world, s.x, s.z))
      assert.ok(!world.sites.some((t) => t !== s && dist(s, t) < 7))
    }
    assert.deepEqual(new Set(world.sites.map((s) => s.type)), new Set(['capture', 'escort', 'defend']))
  }
})
test('joining replaces a bot and never changes the size of either faction', () => {
  const match = new Match({ seed: 99 })
  const id = match.join(0, 'warden', '松叶')
  const view = match.frame(id)
  assert.equal(view.you, id)
  assert.equal(view.heroes.filter((h) => h.side === 0).length, 20)
  assert.ok(view.heroes.find((h) => h.id === id).human)
  assert.equal(view.sides[1].size, 20)
  match.leave(id)
  assert.equal(match.join(0, 'ranger', '新人'), id)
})
test('moving and fighting, switching heroes and one shared level', () => {
  const m = new Match({ seed: 23 })
  const id = m.join(0, 'warden', '月')
  const player = () => m.frame(id).heroes.find((h) => h.id === id)
  const before = structuredClone(player())
  assert.equal(m.act(id, { type: 'move', x: 1, z: 0 }), true)
  advance(m, 0.4)
  assert.ok(player().x > before.x + 1)
  assert.ok(m.act(id, { type: 'skill', slot: 0, x: 1, z: 0 }))
  assert.ok(!m.act(id, { type: 'skill', slot: 0, x: 1, z: 0 }))
  assert.ok(m.act(id, { type: 'switch', hero: 'gunner' }))
  assert.equal(player().hero, 'gunner')
  assert.ok(player().cool[0] > 0)
  assert.equal(m.act(id, { type: 'switch', hero: 'invalid' }), false)
  assert.ok(m.act(id, { type: 'equip', item: 'boots' }))
  assert.equal(player().item, 'boots')
  assert.equal(m.act(id, { type: 'move', x: Infinity, z: 2 }), false)
  advance(m, 40)
  assert.ok(m.frame(id).sides[0].level > 1)
})
test('a call for help is shared, replies are unique and never move the hero', () => {
  const m = new Match({ seed: 6 })
  const a = m.join(0, 'ranger', '松')
  const b = m.join(0, 'gunner', '燕')
  const c = m.join(1, 'warden', '云')
  const site = m.frame(a).quests.find((s) => s.side === 0 || s.side === -1)
  const before = structuredClone(m.frame(b).heroes.find((h) => h.id === b))
  assert.ok(m.act(a, { type: 'ask', id: site.id }))
  assert.equal(m.frame(b).quests.find((s) => s.id === site.id).request.by, a)
  assert.ok(m.act(b, { type: 'answer', id: site.id }))
  assert.equal(m.act(b, { type: 'answer', id: site.id }), false)
  assert.equal(m.act(c, { type: 'answer', id: site.id }), false)
  const replies = m.frame(a).quests.find((s) => s.id === site.id).request.replies
  assert.deepEqual(replies, [b])
  assert.deepEqual(
    before,
    m.frame(b).heroes.find((h) => h.id === b)
  )
  assert.ok(!m.frame(c).quests.find((s) => s.id === site.id)?.request)
})
test('opponents and unexplored quests are hidden by faction vision', () => {
  const m = new Match({ seed: 19 })
  const a = m.join(0, 'warden', '蓝')
  const b = m.join(1, 'ranger', '红')
  const blue = m.frame(a)
  assert.ok(!blue.heroes.find((h) => h.id === b))
  assert.ok(blue.quests.length >= 2)
  assert.ok(blue.quests.length < m.world.sites.length)
  assert.ok(blue.fog.length > 0)
  assert.notDeepEqual(blue.fog, m.frame(b).fog)
})
test('a pact turns opponents into allies, with a common final outcome', () => {
  const m = new Match({ seed: 17, mode: 'pact', duration: 90 })
  const a = m.join(0, 'warden', '夜')
  const b = m.join(1, 'ranger', '鹿')
  advance(m, 49)
  assert.equal(m.frame(a).allied, true)
  assert.ok(m.frame(a).heroes.some((h) => h.id === b))
  assert.ok(m.frame(a).monsters.some((h) => h.kind === 'giant'))
  advance(m, 45)
  const end = m.frame(a).end
  assert.ok(end)
  assert.equal(end.won[0], end.won[1])
})
test('a battle ends with individual rewards and freezes once settled', () => {
  const m = new Match({ seed: 22, duration: 75 })
  const id = m.join(0, 'gunner', '旅人')
  advance(m, 77)
  const view = m.frame(id)
  assert.ok(view.end)
  assert.ok(view.sides.some((s) => s.score > 0))
  assert.equal(view.end.won.filter(Boolean).length, 1)
  assert.ok(view.heroes.filter((h) => h.side === 0).some((h) => h.adventure > 0 && h.contribution > 0))
  advance(m, 8)
  assert.equal(m.frame(id).time, view.time)
  assert.ok(!m.act(id, { type: 'skill', slot: 1, x: 0, z: 1 }))
})

test('the escort can cross with a smaller team and can also be stopped', () => {
  const winners = new Set()
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const m = new Match({ seed, mode: 'pass' })
    assert.deepEqual(
      m.sides.map((s) => s.size),
      [16, 20]
    )
    for (let i = 0; i < 4000 && !m.end; i++) m.step()
    winners.add(m.end.won[0])
  }
  assert.equal(winners.size, 2)
})
test('the final siege is long enough to allow a fallen hero to return', () => {
  const m = new Match({ seed: 2, mode: 'pact' })
  advance(m, 139)
  assert.equal(m.end, null)
})

test('a defense leaves time to respond, and feedback matches the points actually earned', () => {
  const m = new Match({ seed: 17 })
  const id = m.join(0, 'warden', '星')
  const view = () => m.frame(id)
  const mill = () => view().quests.find((q) => q.id === 'mill')
  advance(m, 8)
  assert.equal(mill().active, true)
  assert.ok(mill().waves > 1)
  const earned = []
  for (let i = 0; i < 800; i++) {
    const previous = view().sides[0].score
    m.step()
    const frame = view()
    for (const event of frame.log) {
      const reward = event.text.match(/\+(\d+) 战功/)
      if (reward && event.time === frame.time) {
        assert.ok(frame.sides[0].score - previous >= Number(reward[1]))
        earned.push(event.text)
      }
    }
  }
  assert.ok(earned.some((t) => t.includes('守住西风磨坊')))
})
test('a late arrival keeps the faction level but does not inherit personal rewards', () => {
  const m = new Match({ seed: 6 })
  const a = m.join(0, 'ranger', '松')
  advance(m, 22)
  const b = m.join(0, 'warden', '月')
  const view = m.frame(b)
  const me = view.heroes.find((h) => h.id === b)
  assert.ok(view.sides[0].level > 1)
  assert.equal(me.kills + me.deaths + me.beasts + me.adventure + me.contribution, 0)
  assert.equal(me.talent, '')
  assert.ok(m.act(b, { type: 'talent', talent: 'swift' }))
  assert.equal(m.act(b, { type: 'talent', talent: 'brave' }), false)
})

test('a lucky scout can reveal a hidden shrine and win without reaching the point limit', () => {
  const m = new Match({ seed: 4 })
  const id = m.join(0, 'ranger', '侦察兵')
  assert.equal(m.frame(id).shrine, null)
  m.act(id, { type: 'move', x: 0, z: -1 })
  let visible = false
  for (let i = 0; i < 140 && !m.end; i++) {
    m.step()
    if (m.frame(id).shrine) visible = true
  }
  const f = m.frame(id)
  assert.ok(visible)
  assert.deepEqual(f.end.won, [true, false])
  assert.ok(f.sides[0].score < f.limit)
  assert.ok(f.heroes.find((h) => h.id === id).adventure >= 350)
})
test('a player can respond to the computer and receive responses when playing solo', () => {
  const m = new Match({ seed: 16 })
  const id = m.join(0, 'gunner', '落叶')
  assert.ok(m.act(id, { type: 'ask', id: 'cart0' }))
  advance(m, 6)
  const qs = m.frame(id).quests
  assert.ok(qs.find((q) => q.id === 'cart0').request.replies.length > 0)
  const request = qs.find((q) => q.request && q.request.by !== id)
  assert.ok(request)
  assert.ok(m.act(id, { type: 'answer', id: request.id }))
})

test('escort clues describe the objective of the faction reading the board', () => {
  const match = new Match({ seed: 2, mode: 'pass' })
  const escort = match.join(0, 'warden')
  const intercept = match.join(1, 'ranger')
  const clue = (id) => match.frame(id).quests.find((q) => q.id === 'cart0').clue
  assert.match(clue(escort), /护送矿车/)
  assert.match(clue(intercept), /拦截矿车/)
  assert.notEqual(clue(escort), clue(intercept))
})
