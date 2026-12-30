import { HEROES, dist, cooldown, clamp } from './rules.js'
import { move } from './world.js'

export function hostile(m, a, b) {
  if (a === b || b.hp <= 0) return false
  if (a.kind === 'giant' || b.kind === 'giant') return a.side !== b.side
  return a.side !== b.side && (!m.allied || a.side < 0 || b.side < 0)
}

export function nearest(m, a, range, units = m.units) {
  let best = null,
    min = range * range
  for (const b of units) {
    if (!hostile(m, a, b)) continue
    const d = (b.x - a.x) ** 2 + (b.z - a.z) ** 2
    if (d < min) {
      min = d
      best = b
    }
  }
  return best
}

function power(m, a) {
  if (a.side < 0) return 1
  return (
    (1 + (m.sides[a.side].level - 1) * 0.075) *
    (a.item === 'blade' ? 1.12 : 1) *
    (m.sites[2]?.owner === a.side ? 1.1 : 1)
  )
}
function heal(m, a, target, n) {
  if (target.hp <= 0) return
  const amt = Math.min(n, target.max - target.hp)
  target.hp += amt
  if (amt > 2) {
    if (target !== a) a.contribution += Math.ceil(amt / 6)
    m.fx('heal', target, { amount: Math.round(amt), side: a.side })
  }
}

export function hurt(m, a, b, n) {
  if (b.hp <= 0 || b.grace > 0 || !hostile(m, a, b)) return
  const value = n * power(m, a) * (b.shield > 0 ? 0.48 : 1) * (b.talent === 'brave' ? 0.82 : 1)
  b.hp = Math.max(0, b.hp - value)
  b.hurt = 0.13
  b.calm = 0
  if (a.human || b.human) m.fx('hit', b, { amount: Math.round(value), who: b.id, from: a.id, side: b.side })
  if (a.hero && !b.hero) a.adventure += Math.ceil(value / 18)
  if (a.hero && b.hero) a.contribution += Math.ceil(value / 26)
  if (b.hp > 0) return
  if (b.hero) {
    b.dead = 6.5
    b.deaths++
    b.input = null
    b.lock = -1
    m.fx('fall', b, { side: b.side })
    if (a.hero) {
      a.kills++
      a.contribution += 20
      m.gain(a.side, 8)
      if (a.human) m.tell('击败了 ' + b.name, a.side)
    }
  } else {
    m.fx('burst', b, { side: 2 })
    if (a.hero) {
      a.beasts++
      a.adventure += 24
      m.gain(a.side, 12)
    }
  }
}
export function strike(m, a, b) {
  if (a.attack > 0 || !hostile(m, a, b)) return
  const hero = HEROES[a.hero]
  const range = hero?.range ?? (a.kind === 'giant' ? 3.6 : 1.9)
  const d = dist(a, b)
  if (d > range + (b.kind === 'giant' ? 1 : 0)) return
  a.attack = (hero?.period ?? (a.kind === 'giant' ? 1.72 : 1.16)) * (a.talent === 'swift' ? 0.8 : 1)
  a.swing = 0.3
  a.dx = (b.x - a.x) / (d || 1)
  a.dz = (b.z - a.z) / (d || 1)
  if (a.kind === 'giant') {
    m.fx('quake', a, { r: 5.4, side: 2 })
    for (const h of m.heroes) if (dist(h, a) < 5.4) hurt(m, a, h, 52)
    return
  }
  if (hero?.range > 3) m.fx(a.hero, b, { sx: a.x, sz: a.z, side: a.side })
  else if (a.hero) m.fx('cut', a, { dx: a.dx, dz: a.dz, side: a.side })
  hurt(m, a, b, hero?.damage ?? 12)
}

function friendly(m, a, b) {
  return b.hero && b.hp > 0 && (b.side === a.side || m.allied)
}

export function cast(m, h, slot, x, z) {
  if (!Number.isInteger(slot) || slot < 0 || slot > 2 || h.cool[slot] > 0.001 || h.hp <= 0) return false
  const target = nearest(m, h, 11)
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false
  if (x === 0 && z === 0) {
    if (target) {
      x = target.x - h.x
      z = target.z - h.z
    } else {
      x = h.dx * 6
      z = h.dz * 6
    }
  }
  const d = Math.hypot(x, z) || 1,
    dx = x / d,
    dz = z / d
  h.dx = dx
  h.dz = dz
  h.swing = 0.34
  h.grace = 0
  h.cool[slot] = cooldown(h, slot)
  const side = h.side
  const aoe = (p, r, amount, kind) => {
    m.fx(kind, p, { side, r })
    for (const b of m.units) if (dist(p, b) <= r) hurt(m, h, b, amount)
  }
  const dash = (len, amount) => {
    const start = { x: h.x, z: h.z }
    move(m.world, h, dx * len, dz * len)
    h.dash = 0.23
    m.fx('dash', h, { sx: start.x, sz: start.z, side })
    if (amount)
      for (const u of m.units) {
        const a = u.x - start.x,
          b = u.z - start.z,
          t = clamp(a * dx + b * dz, 0, dist(start, h))
        if (Math.hypot(a - t * dx, b - t * dz) < 1.65) hurt(m, h, u, amount)
      }
  }
  const restore = (amt, r, shield) => {
    m.fx('bloom', h, { side, r })
    for (const u of m.heroes)
      if (friendly(m, h, u) && dist(h, u) <= r) {
        heal(m, h, u, amt * power(m, h))
        u.shield = Math.max(u.shield, shield)
      }
  }
  const focus = { x: h.x + dx * Math.min(d, 11), z: h.z + dz * Math.min(d, 11) }
  switch (HEROES[h.hero].skills[slot][3]) {
    case 'slash':
      aoe(h, 4, 46, 'sweep')
      break
    case 'charge':
      dash(5.6, 44)
      h.shield = 1.2
      break
    case 'ward':
      restore(52, 6.5, 4.5)
      break
    case 'dash':
      dash(4.8)
      h.haste = 3
      h.grace = 0.36
      break
    case 'arrows':
    case 'shot': {
      const isArrow = h.hero === 'ranger',
        range = isArrow ? 9 : 14
      const angles = isArrow ? [-0.65, -0.325, 0, 0.325, 0.65] : [0]
      for (const a of angles) {
        const c = Math.cos(a),
          s = Math.sin(a)
        m.fx(
          isArrow ? 'ranger' : 'beam',
          { x: h.x + (dx * c - dz * s) * range, z: h.z + (dx * s + dz * c) * range },
          { sx: h.x, sz: h.z, side }
        )
      }
      for (const u of m.units) {
        const vx = u.x - h.x,
          vz = u.z - h.z,
          dot = vx * dx + vz * dz
        if (
          isArrow
            ? Math.hypot(vx, vz) < range && dot >= 0.71 * Math.hypot(vx, vz)
            : dot > 0 && dot < range && Math.abs(vx * dz - vz * dx) < 1.35
        )
          hurt(m, h, u, isArrow ? 44 : 80)
      }
      break
    }
    case 'blast':
      aoe(h, 4, 48, 'quake')
      dash(-3.5)
      break
    case 'bomb':
      aoe(focus, 4.6, 109, 'quake')
      break
    case 'rain':
      aoe(focus, 5.5, 82, 'rain')
      break
    case 'spark':
      aoe(focus, 3.2, 40, 'star')
      break
    case 'heal':
      restore(56, 6, 0)
      break
    case 'stars':
      restore(112, 9, 3)
      break
  }
  return true
}
