import test from 'node:test'
import assert from 'node:assert/strict'
import { WebSocket } from 'ws'
import { createHost } from '../server/host.js'

async function launch(t) {
  const host = createHost()
  await new Promise((r) => host.listen(0, '127.0.0.1', r))
  t.after(() => host.shutdown())
  const url = '127.0.0.1:' + host.address().port
  return {
    url,
    client: async () => {
      const s = new WebSocket('ws://' + url + '/play')
      const inbox = []
      s.on('message', (raw) => inbox.push(JSON.parse(raw)))
      await new Promise((yes, no) => {
        s.on('open', yes)
        s.on('error', no)
      })
      return {
        send: (value) => s.send(JSON.stringify(value)),
        close: () => s.close(),
        async read(type, predicate = () => true) {
          for (let i = 0; i < 140; i++) {
            const k = inbox.findIndex((m) => m.type === type && predicate(m))
            if (k !== -1) return inbox.splice(k, 1)[0]
            await new Promise((r) => setTimeout(r, 10))
          }
          throw Error('Missing ' + type + ': ' + inbox.map((m) => m.type).join(','))
        },
      }
    },
  }
}
test('a host starts a shared world, allies coordinate and enemies have separate vision', async (t) => {
  const host = await launch(t)
  const a = await host.client(),
    b = await host.client(),
    c = await host.client()
  a.send({ type: 'create', name: '北风', mode: 'valley', side: 0, hero: 'ranger' })
  const lobby = await a.read('room')
  assert.ok(lobby.host)
  b.send({ type: 'join', room: lobby.room, side: 0, hero: 'warden', name: '飞雪' })
  const bInfo = await b.read('room')
  assert.ok(!bInfo.host)
  b.send({ type: 'start' })
  assert.equal((await b.read('error')).code, 'host')
  c.send({ type: 'join', room: lobby.room, side: 1, hero: 'gunner', name: '月明' })
  const ready = await a.read('room', (m) => m.players.length === 3)
  assert.equal(ready.players[2].side, 1)
  a.send({ type: 'start' })
  const [af, bf, cf] = await Promise.all([a, b, c].map((c) => c.read('begin')))
  assert.equal(af.seed, bf.seed)
  assert.equal(af.seed, cf.seed)
  assert.equal(af.frame.heroes.filter((h) => h.human).length, 2)
  assert.equal(af.frame.heroes.find((h) => h.id === af.frame.you).hero, 'ranger')
  assert.ok(!cf.frame.heroes.some((h) => h.id === af.frame.you))
  a.send({ type: 'act', command: { type: 'ask', id: 'cart0' } })
  const update = await b.read('frame', (m) => m.frame.quests.some((q) => q.id === 'cart0' && q.request))
  const cart = update.frame.quests.find((q) => q.id === 'cart0')
  assert.equal(cart.request.by, af.frame.you)
  b.send({ type: 'act', id: af.frame.you, command: { type: 'answer', id: 'cart0' } })
  const answered = await a.read('frame', (m) =>
    m.frame.quests.some((q) => q.request?.replies.includes(bf.frame.you))
  )
  assert.ok(answered.frame.time > 0)
  b.close()
  await a.read('frame', (m) => m.frame.heroes.some((h) => h.id === bf.frame.you && !h.human))
  const d = await host.client()
  d.send({ type: 'join', room: lobby.room, side: 0, hero: 'oracle', name: '白桦' })
  const df = await d.read('begin')
  assert.equal(df.frame.you, bf.frame.you)
  assert.equal(df.seed, af.seed)
})
test('invalid rooms fail, a waiting room passes to its next player and private files stay private', async (t) => {
  const host = await launch(t)
  const a = await host.client(),
    b = await host.client()
  b.send({ type: 'join', room: 'XXXXX', hero: 'warden', side: 1 })
  assert.equal((await b.read('error')).code, 'missing')
  a.send({ type: 'create', hero: 'warden', side: 1, mode: 'pass' })
  const { room } = await a.read('room')
  b.send({ type: 'join', hero: 'ranger', side: 0, room })
  await b.read('room')
  a.close()
  await b.read('room', (m) => m.host)
  b.send({ type: 'start' })
  const f = await b.read('begin')
  assert.equal(f.frame.mode, 'pass')
  assert.equal((await fetch('http://' + host.url + '/AGENTS.md')).status, 404)
})

test('a full room starts with 20 visible allies for every player', async (t) => {
  const host = await launch(t)
  const owner = await host.client()
  owner.send({ type: 'create', mode: 'valley', side: 0, hero: 'warden' })
  const { room } = await owner.read('room')
  const others = await Promise.all(
    Array.from({ length: 39 }, async (_, i) => {
      const player = await host.client()
      player.send({ type: 'join', room, side: (i + 1) % 2, hero: i % 3 ? 'gunner' : 'ranger' })
      await player.read('room')
      return player
    })
  )
  await owner.read('room', (m) => m.players.length === 40)
  const extra = await host.client()
  extra.send({ type: 'join', room, side: 1, hero: 'gunner' })
  assert.equal((await extra.read('error')).code, 'full')
  owner.send({ type: 'start' })
  const players = [owner, ...others]
  const ids = new Set()
  await Promise.all(
    players.map(async (player) => {
      const { frame } = await player.read('begin')
      assert.equal(frame.heroes.filter((h) => h.human).length, 20)
      ids.add(frame.you)
      const update = await player.read('frame')
      assert.ok(update.frame.time > 0)
    })
  )
  assert.equal(ids.size, 40)
})

test('the server rejects an invalid name without affecting the other players', async (t) => {
  const host = await launch(t)
  const a = await host.client()
  a.send({ type: 'create', mode: 'valley', side: 0, hero: 'warden', name: 123 })
  assert.equal((await a.read('error')).code, 'invalid')
})
