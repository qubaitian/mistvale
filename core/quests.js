import { clamp, dist, STEP, TEAMS, POINTS } from './rules.js'
import { isLand } from './world.js'

export function questView(q, side, damage) {
  const { requests, homeX, homeZ, ...view } = q
  view.request = requests[side]
  if (q.id === 'iron') view.clue = `控制期间，全队伤害提高 ${damage.iron}%。`
  if (q.side >= 0 && q.side !== side) {
    if (q.type === 'escort') view.clue = '拦截矿车。集结到矿车附近，压制护送队，让矿车停下并持续受损。'
    if (q.type === 'defend') view.clue = '牵制守军，让敌方来不及清除兽群。击杀这里的兽群会帮助敌方完成守卫。'
  }
  return view
}

export function initQuests(m) {
  m.sites = m.world.sites.map((d) => ({
    ...d,
    homeX: d.x,
    homeZ: d.z,
    owner: -1,
    progress: 0,
    cycle: 0,
    timer: 0,
    hp: m.mode === 'pass' ? 1650 : 450,
    max: m.mode === 'pass' ? 1650 : 450,
    active: true,
    requests: [null, null],
  }))
  m.shrine = null
  if (m.mode === 'valley' && m.rng() < 0.18) {
    const x = (m.rng() < 0.5 ? -1 : 1) * (5 + m.rng() * 29)
    m.shrine = { x, z: (m.rng() < 0.5 ? -1 : 1) * 29.5 }
  }
  for (const q of m.sites) {
    if (q.type === 'capture') {
      for (let i = 0; i < 3; i++) monster(m, q, 'wolf', 3.2)
    }
    if (q.type === 'defend') spawnWave(m, q)
  }
  for (const s of [-1, 1]) {
    for (const z of [-8, 8]) {
      const lair = { id: 'wild', x: s * (14 + m.rng() * 13), z }
      for (let i = 0; i < 3; i++) monster(m, lair, 'wolf', 1.5)
    }
  }
}
export function monster(m, q, kind, radius) {
  const angle = m.rng() * Math.PI * 2
  const x = q.x + Math.cos(angle) * radius,
    z = q.z + Math.sin(angle) * radius
  const hp =
    kind === 'giant'
      ? Math.round(2350 * m.sides.reduce((n, s) => n + s.size, 0))
      : kind === 'beast'
        ? 138
        : 90
  const u = {
    x: isLand(m.world, x, z) ? x : q.x,
    z: isLand(m.world, x, z) ? z : q.z,
    kind,
    hp,
    max: hp,
    id: ++m.nextId,
    dx: 0,
    dz: 1,
    attack: 0.5,
    swing: 0,
    hurt: 0,
    side: -1,
    homeX: q.x,
    homeZ: q.z,
    source: q.id,
    moving: false,
  }
  m.monsters.push(u)
  return u
}
function spawnWave(m, q) {
  q.active = true
  q.timer = 42
  q.progress = 0
  q.wave = 0
  q.waves = 3
  q.count = 4 + Math.min(q.cycle, 2)
  nextPack(m, q)
}
function nextPack(m, q) {
  q.wave++
  for (let i = 0; i < q.count; i++) monster(m, q, q.wave === 2 ? 'wolf' : 'beast', 5 + m.rng() * 2)
  m.fx('quake', q, { r: 4.7, side: 2 })
}
export function processRequest(m, h, cmd) {
  const q = m.sites.find((s) => s.id === cmd.id)
  if (!q || !q.active || !m.known[h.side].has(q.id)) return false
  const side = h.side,
    req = q.requests[side]
  if (cmd.type === 'ask') {
    if (req) return false
    q.requests[side] = { by: h.id, replies: [], until: m.time + 35 }
    m.tell(h.name + ' 在「' + q.name + '」请求支援', side)
    return true
  }
  if (!req || h.id === req.by || req.replies.includes(h.id)) return false
  req.replies.push(h.id)
  m.tell(h.name + ' 响应了「' + q.name + '」的求援', side)
  return true
}
function reward(m, side, type, reason, members) {
  const points = POINTS[type]
  m.sides[side].score += points
  m.gain(side, points * 3)
  m.tell(reason + '  +' + points + ' 战功', side)
  for (const h of members)
    if (h.side === side) {
      h.contribution += Math.ceil(points * 1.5)
      h.adventure += points
    }
}
function requests(m, q) {
  for (let side = 0; side < 2; side++) {
    let req = q.requests[side]
    if (!q.active || (req && m.time >= req.until)) {
      q.requests[side] = null
      continue
    }
    if (req && req.replies.length < 2 && req.until - m.time < 32 && m.tick % 32 === 0) {
      const bot = m.heroes
        .filter(
          (h) => !h.human && h.side === side && h.hp > 0 && h.id !== req.by && !req.replies.includes(h.id)
        )
        .sort((a, b) => dist(a, q) - dist(b, q))[0]
      if (bot) processRequest(m, bot, { id: q.id, type: 'answer' })
    }
  }
}
function take(m, q, near) {
  const blue = near.filter((h) => h.side === 0).length
  const count = blue * 2 - near.length
  q.contested = blue > 0 && near.length > blue
  if (count !== 0) {
    const side = count > 0 ? 0 : 1
    q.progress = clamp(
      q.progress + Math.sign(count) * STEP * (0.175 + 0.052 * Math.min(4, Math.abs(count))),
      -1,
      1
    )
    if (q.owner !== -1 && (q.owner === 0 ? q.progress <= 0 : q.progress >= 0)) {
      m.tell(q.name + ' 变为中立')
      q.owner = -1
    }
    if (Math.abs(q.progress) >= 1 && q.owner !== side) {
      q.owner = side
      reward(m, side, q.type, '占领' + q.name, near)
      m.fx('capture', q, { side, r: 4 })
      m.tell(TEAMS[side] + ' 占领了' + q.name, 1 - side)
    }
  }
  if (q.owner !== -1 && m.tick % 20 === 0) {
    m.sides[q.owner].score += q.id === 'spire' ? 1 : 0.5
    m.gain(q.owner, 1.4)
    for (const h of near) if (h.side === q.owner) h.contribution += 1
  }
}

function escort(m, q, near) {
  if (!q.active) {
    if ((q.timer -= STEP) <= 0) {
      q.x = q.homeX
      q.z = q.homeZ
      q.hp = q.max
      q.active = true
      q.progress = 0
    }
    return
  }
  const friends = near.filter((h) => h.side === q.side)
  const foes = near.length - friends.length
  q.contested = foes > 0
  const blocked = foes >= Math.max(1, friends.length * (m.mode === 'pass' ? 1.55 : 1.15))
  q.moving = friends.length > 0 && !blocked
  if (q.moving) {
    const dir = Math.sign(q.end.x - q.homeX)
    q.x += dir * STEP * (m.mode === 'pass' ? 1.14 : 1.25) * (1 + Math.min(3, friends.length - 1) * 0.1)
    q.progress = clamp((q.x - q.homeX) / (q.end.x - q.homeX), 0, 1)
  }
  if (blocked) q.hp = Math.max(0, q.hp - STEP * (4 + Math.min(5, foes) * 2.8))
  if (m.tick % 20 === 0) for (const h of near) h.contribution += 1
  if (q.progress >= 1 || q.hp <= 0) {
    const won = q.hp > 0 ? q.side : 1 - q.side
    reward(m, won, q.type, q.name + (q.hp > 0 ? '抵达终点' : '被截停'), near)
    q.timer = 22
    q.active = false
    q.moving = false
    if (m.mode === 'pass')
      m.finish([won === 0, won === 1], q.hp > 0 ? '矿车安全抵达东岸' : '矿车未能通过封锁')
  }
}
function defend(m, q, near) {
  if (!q.active) {
    q.timer -= STEP
    if (q.timer <= 0) {
      q.cycle++
      spawnWave(m, q)
      m.tell(q.name + ' 遭到兽群袭击', q.side)
    }
    return
  }
  const remaining = m.monsters.filter((u) => u.hp > 0 && u.source === q.id)
  q.timer -= STEP
  q.progress = (q.wave * q.count - remaining.length) / (q.count * q.waves)
  if (q.wave < q.waves) {
    if (q.timer <= 42 - 9 * q.wave) nextPack(m, q)
    return
  }
  if (!remaining.length || q.timer <= 0) {
    if (!remaining.length) reward(m, q.side, q.type, '守住' + q.name, near)
    else {
      remaining.forEach((e) => (e.hp = 0))
      m.tell(q.name + ' 防守失败', q.side)
    }
    q.active = false
    q.timer = 28
  }
}

function pact(m) {
  if (!m.allied) {
    m.allied = true
    m.tell('两军结盟！共同守卫圣火')
    for (const u of m.monsters) u.hp = 0
    m.giant = monster(m, { ...m.world.giant, id: 'final' }, 'giant', 0)
    m.giant.max = m.giant.hp = Math.max(3000, m.giant.hp - (m.sides[0].score + m.sides[1].score) * 4)
    m.sites = [
      {
        ...m.world.altar,
        id: 'altar',
        name: '守护圣火',
        type: 'defend',
        side: -1,
        owner: -1,
        active: true,
        clue: '双方已结盟。赶在圣火熄灭前击败岩冠巨像。',
        hp: 100,
        max: 100,
        progress: 0,
        requests: [null, null],
      },
    ]
    for (const s of m.known) s.add('altar')
    m.fx('capture', m.world.altar, { r: 5, side: 0 })
  }
  const g = m.giant,
    q = m.sites[0]
  requests(m, q)
  if (dist(g, q) < 5.2) q.hp = Math.max(0, q.hp - STEP * 3.5)
  q.progress = 1 - g.hp / g.max
  if (g.hp <= 0) m.finish([true, true], '巨像倒下，圣火长明')
  else if (q.hp <= 0 || m.time >= m.duration) m.finish([false, false], '巨像攻破了最后的防线')
}

export function objectives(m) {
  if (m.mode === 'pact' && m.time >= m.duration / 2) return pact(m)
  for (const q of m.sites) {
    const near = m.heroes.filter(
      (h) => h.hp > 0 && dist(h, q) < (q.type === 'escort' ? 5 : q.type === 'capture' ? 4 : 9)
    )
    if (q.type === 'capture') take(m, q, near)
    if (q.type === 'escort') escort(m, q, near)
    if (q.type === 'defend') defend(m, q, near)
    requests(m, q)
    if (m.end) return
  }
  if (m.mode === 'pass' && m.time >= m.duration) m.finish([false, true], '未能在时限内抵达东岸')
  if (m.mode !== 'valley') return
  if (m.shrine) {
    const hero = m.heroes.find((h) => h.hp > 0 && dist(h, m.shrine) < 2.9)
    if (hero) {
      hero.adventure += 350
      hero.contribution += 200
      return m.finish([hero.side === 0, hero.side === 1], hero.name + ' 在荒野中唤醒了失落的圣坛')
    }
  }
  const [a, b] = m.sides
  if (Math.max(a.score, b.score) >= m.limit || m.time >= m.duration) {
    const blue = a.score > b.score || (a.score === b.score && a.xp >= b.xp)
    m.finish([blue, !blue], TEAMS[blue ? 0 : 1] + ' 赢下了山谷争夺战')
  }
}
