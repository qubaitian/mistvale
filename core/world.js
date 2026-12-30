import { random, clamp, POINTS } from './rules.js'

export const WIDTH = 88,
  DEPTH = 64,
  COLS = 44,
  ROWS = 32
export function riverX(w, z) {
  return w.offset + Math.sin(z * 0.146 + w.phase) * w.bend + Math.sin(z * 0.31 + 0.8) * 0.48
}
export function riverWidth(w, z) {
  return 2.22 + 0.26 * Math.sin(z * 0.4 + w.phase)
}
export function isLand(w, x, z) {
  if (Math.abs(x) > WIDTH / 2 || Math.abs(z) > DEPTH / 2) return false
  return Math.abs(x - riverX(w, z)) >= riverWidth(w, z) || w.bridges.some((k) => Math.abs(z - k) < 2.65)
}
export function move(w, h, dx, dz) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.45))
  for (let i = 0; i < steps; i++) {
    const x = clamp(h.x + dx / steps, -43.6, 43.6),
      z = clamp(h.z + dz / steps, -31.6, 31.6)
    if (isLand(w, x, z)) {
      h.x = x
      h.z = z
    } else if (isLand(w, h.x, z)) h.z = z
    else if (isLand(w, x, h.z)) h.x = x
  }
}
export function cell(p) {
  return (
    clamp(Math.floor((p.x + 44) / 2), 0, COLS - 1) + clamp(Math.floor((p.z + 32) / 2), 0, ROWS - 1) * COLS
  )
}
export function createWorld(seed, mode = 'valley') {
  const r = random(seed),
    delta = (n) => (r() - 0.5) * 2 * n
  const bridges = [-19 + delta(3), delta(2), 19 + delta(3)]
  const w = { seed, mode, bridges, phase: r() * 6.28, offset: delta(1.8), bend: 1.4 + r() * 1.55 }
  const [n, m, s] = bridges
  const mirror = r() > 0.5 ? 1 : -1
  const z1 = mirror === 1 ? n : s,
    z2 = mirror === 1 ? s : n
  const point = (x, z) => ({ x, z })
  w.bases = [point(-37, m), point(37, m)]
  w.sites = [
    {
      id: 'grove',
      type: 'capture',
      name: '松林伐木场',
      x: -15 + delta(3),
      z: z2 + delta(2),
      side: -1,
      clue: '控制期间，全队移动速度提高 10%。',
    },
    {
      id: 'spire',
      type: 'capture',
      name: '白石钟塔',
      x: riverX(w, m) + (r() > 0.5 ? 6.4 : -6.4),
      z: m + 0.4,
      side: -1,
      clue: '持续占领钟塔可加快战功积累。',
    },
    {
      id: 'iron',
      type: 'capture',
      name: '赤岩矿场',
      x: 15 + delta(3),
      z: z1 + delta(2),
      side: -1,
      clue: '控制期间，全队伤害提高 10%。',
    },
    {
      id: 'mill',
      type: 'defend',
      name: '西风磨坊',
      x: -23 + delta(2),
      z: z1 + delta(2),
      side: 0,
      clue: '清除袭击磨坊的兽群，为阵营赢得战功。',
    },
    {
      id: 'lodge',
      type: 'defend',
      name: '东岭哨所',
      x: 23 + delta(2),
      z: z2 + delta(2),
      side: 1,
      clue: '保护哨所，击退来袭的兽群。',
    },
  ]
  for (let side = 0; side < 2; side++) {
    if (mode === 'pass' && side === 1) break
    const d = side === 0 ? 1 : -1
    const start = point(-32 * d, m + d * 1.12),
      end = point((mode === 'pass' ? 20 : 13) * d, m + d * 1.12)
    w.sites.push({
      id: 'cart' + side,
      type: 'escort',
      name: side ? '赤枫矿车' : '苍松矿车',
      ...start,
      side,
      end,
      clue:
        mode === 'pass'
          ? '靠近矿车推进。敌军占优时会阻挡，清除守军并护送矿车到东岸。'
          : '靠近矿车并扫清沿途敌人，护送至对岸可得 ' + POINTS.escort + ' 战功。',
    })
  }
  w.roads = []
  const road = (...points) => w.roads.push(points.map((p) => point(p.x, p.z)))
  road(...w.bases)
  for (const z of [n, s]) {
    const pair = w.sites.filter((p) => p.type !== 'escort' && Math.abs(p.z - z) < 4).sort((a, b) => a.x - b.x)
    road(w.bases[0], ...pair.slice(0, 1), point(-6, z), point(6, z), ...pair.slice(1), w.bases[1])
    for (const p of pair) road(p, point(p.x + delta(4), m))
  }
  for (const side of [-1, 1]) road(point(side * 10, n), point(side * 10 + delta(2), m), point(side * 10, s))
  w.altar = point(4 + riverX(w, m), m - 1)
  w.giant = point(riverX(w, n) + 6, n)
  return w
}

export function pointGap(p, road) {
  let nearest = Infinity
  for (let i = 1; i < road.length; i++) {
    const a = road[i - 1],
      b = road[i],
      x = b.x - a.x,
      z = b.z - a.z
    const t = clamp(((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1), 0, 1)
    nearest = Math.min(nearest, Math.hypot(p.x - a.x - x * t, p.z - a.z - z * t))
  }
  return nearest
}
export function crossing(w, h, target) {
  const from = h.x - riverX(w, h.z),
    to = target.x - riverX(w, target.z)
  if (Math.abs(target.z - h.z) < 0.8 && w.bridges.some((z) => Math.abs(h.z - z) < 2.25)) return target
  if (from * to >= 0 && (Math.abs(from) > 5 || Math.abs(to) < 5 || Math.abs(target.z - h.z) < 4))
    return target
  if (from * to > 0 && Math.abs(to) > 5) return { x: riverX(w, h.z) + Math.sign(to) * 6, z: h.z }
  if (from * to >= 0) return target
  const z = w.bridges.reduce((a, b) =>
    Math.abs(h.z - b) + Math.abs(target.z - b) * 0.4 < Math.abs(h.z - a) + Math.abs(target.z - a) * 0.4
      ? b
      : a
  )
  if (Math.abs(h.z - z) > 1.55) return { x: riverX(w, z) + Math.sign(from) * 4.5, z }
  return { x: riverX(w, z) + Math.sign(to) * 4.7, z }
}
