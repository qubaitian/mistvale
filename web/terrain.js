import * as T from 'three'
import { Sculpt, add, group, tau, tint } from './sculpt.js'
import { cloth } from './figures.js'
import {
  pine,
  tree,
  keep,
  mill,
  house,
  stones,
  turf,
  mushroom,
  fence,
  bridge,
  tower,
  pennant,
} from './props.js'
import { pointGap, riverX, riverWidth } from '../core/world.js'
import { random, dist, mix } from '../core/rules.js'

const patches = ['#69a24d', '#67a54a', '#74ab4c', '#76ab47', '#70aa48']
const soil = ['#d7aa71', '#daad74', '#dbaf73', '#d8ad73', '#d5aa70']
function ground(w, scene, r) {
  const b = new Sculpt(),
    water = new Sculpt(),
    ripple = new Sculpt()
  const grass = (x, z) => 1 + 0.055 * Math.sin(0.27 * x + z * 0.51) + 0.047 * Math.sin(0.63 * x - z * 0.37)
  function bank(x, z) {
    const d = Math.abs(x - riverX(w, z)) - riverWidth(w, z)
    return d < -0.2 ? -0.65 : d < 0 ? -0.12 : 0
  }
  for (let i = -84; i < 84; i++) {
    const a = i * 0.5,
      d = a + 0.5
    const left = (z) => riverX(w, z) - riverWidth(w, z)
    const right = (z) => riverX(w, z) + riverWidth(w, z)
    const height = -0.215
    for (const k of [-1, 1]) {
      const x1 = k === -1 ? left(a) : right(a),
        x2 = k === -1 ? left(d) : right(d)
      const c0 = riverX(w, a),
        c1 = riverX(w, d)
      b.quad([x1, 0.016, a], [x2, 0.016, d], [x2 + 0.19 * k, 0.015, d], [x1 + 0.19 * k, 0.015, a], '#e0b975')
      b.quad(
        [x1, 0.014, a],
        [x2, 0.014, d],
        [x2 - 0.14 * k, -0.255, d],
        [x1 - 0.14 * k, -0.255, a],
        '#a97448'
      )
      const edgeA = [x1 - 0.15 * k, height, a],
        edgeB = [x2 - 0.15 * k, height, d]
      const pa = [x1 - 0.61 * k, height, d - 0.5],
        pb = [x2 - 0.61 * k, height, d]
      water.quad(edgeA, edgeB, pb, pa, '#70d5c4')
      water.quad(pa, pb, [c1, height, d], [c0, height, a], tint('#279db3', 0.91 + r() * 0.1))
      if (r() < 0.67)
        ripple.box(
          '#93e4d8',
          c0 + k * (0.24 + r() * 1.35),
          height + 0.013,
          a,
          0.06 + r() * 0.36,
          0.016,
          0.031
        )
      if (!w.bridges.some((k) => Math.abs(k - a) < 3.12) && r() < 0.23) {
        b.rock(
          r() > 0.4 ? '#827967' : '#c8ac84',
          x1 - 0.012 * k,
          0.068,
          a,
          0.19 + r() * 0.316,
          0.132 + r() * 0.257,
          0.23,
          0.182,
          r()
        )
        if (r() > 0.6) turf(b, x1 + 0.23 * k, 0.032, a, 0.443, r)
      }
    }
  }
  const grid = []
  for (let j = 0; j <= 68; j++) {
    grid[j] = []
    for (let i = 0; i <= 88; i++) {
      const x = (i - 44) * 1.3 + (r() - 0.5) * 0.89,
        z = (j - 34) * 1.3 + (r() - 0.5) * 0.89
      grid[j][i] = [x, -0.026 + r() * 0.026, z]
      if (i < 1 || j < 1) continue
      const a = grid[j - 1][i - 1],
        p = grid[j][i - 1],
        q = grid[j][i],
        u = grid[j - 1][i]
      const color = () => tint(patches[~~(r() * 5)], grass(x, z))
      b.tri(a, p, q, color()).tri(a, q, u, color())
    }
  }
  const pathRandom = random(w.seed + 6)
  for (const path of w.roads) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        p = path[i],
        d = dist(a, p)
      const n = Math.ceil(d / 0.71),
        main = path === w.roads[0]
      const side = [(a.z - p.z) / d, (p.x - a.x) / d],
        bend = (pathRandom() - 0.5) * (main ? 0.56 : 2.76)
      let prev = []
      const y = main ? 0.014 : 0.003 + (i % 4) * 0.001
      for (let k = 0; k <= n; k++) {
        const t = k / n
        const wave = bend * Math.sin(t * Math.PI * 2)
        const x = mix(a.x, p.x, t) + side[0] * wave,
          z = mix(a.z, p.z, t) + side[1] * wave
        const radius = (main ? 1.52 : 0.847) + 0.122 * Math.cos(d * t * 0.7)
        const now = [-1.265, -1, -0.51, 0.51, 1, 1.265].map((f, j) => {
          const offset = f * radius + (j === 2 || j === 3 ? 0.017 : 0.255) * (pathRandom() - 0.5)
          return [x + side[0] * offset, y, z + side[1] * offset]
        })
        if (k > 0) {
          for (let j = 0; j < now.length - 1; j++) {
            const color = soil[~~(pathRandom() * soil.length)]
            const edge = j === 0 || j === 4
            const mult = edge ? 0.849 : j === 2 ? 0.951 : 1
            const col = tint(color, mult)
            if (edge) col.lerp(new T.Color('#829f49'), 0.38)
            b.quad(prev[j], prev[j + 1], now[j + 1], now[j], col)
          }
        }
        prev = now
        if (pathRandom() < 0.82) {
          const v = (pathRandom() - 0.5) * 2.3 * radius
          b.rock(
            pathRandom() < 0.5 ? '#b89261' : '#e2c790',
            x + side[0] * v,
            y + 0.01,
            z + side[1] * v,
            0.048 + pathRandom() * 0.118,
            0.02,
            0.071,
            0.02,
            pathRandom() * 4
          )
        }
        if (pathRandom() < 0.34 && Math.abs(x - riverX(w, z)) > 4) {
          const v = (pathRandom() > 0.5 ? -1 : 1) * radius * (1.106 + pathRandom() * 0.29)
          turf(b, x + side[0] * v, y, z + side[1] * v, pathRandom() * 0.173 + 0.104, pathRandom)
        }
      }
    }
  }
  for (let i = 1; i < b.pts.length; i += 3) {
    if (b.pts[i] <= 0.064 && b.pts[i] > -0.065) b.pts[i] += bank(b.pts[i - 1], b.pts[i + 1])
  }
  for (const z of w.bridges) bridge(b, riverX(w, z), -0.104, z, 1.05)
  add(scene, b.mesh(undefined, false))
  add(scene, water.mesh(undefined, false))
  const shine = add(scene, ripple.mesh(undefined, false))
  return (t) => {
    shine.position.z = 0.19 * Math.sin(t * 1.075)
    shine.position.x = 0.081 * Math.cos(t)
  }
}

function greenery(w, parent, r, occluders) {
  const chunks = new Map()
  const batch = (x, z) => {
    const key = Math.floor(x / 9) + '/' + Math.floor(z / 9)
    if (!chunks.has(key)) chunks.set(key, new Sculpt())
    return chunks.get(key)
  }
  const open = (x, z, margin) => {
    if (Math.abs(x - riverX(w, z)) < riverWidth(w, z) + margin) return false
    if (w.roads.some((p, i) => pointGap({ x, z }, p) < (i ? 1.25 : 2.2) + margin)) return false
    if (w.sites.some((p) => dist({ x, z }, p) < 3.55 + margin)) return false
    if (w.bases.some((p) => dist({ x, z }, p) < 5.2 + margin)) return false
    return true
  }
  for (let i = 0; i < 5600; i++) {
    const x = r() * 98 - 49,
      z = r() * 72 - 36
    if (!open(x, z, 0.14)) continue
    const b = batch(x, z)
    if (i % 17 === 0) b.rock(r() < 0.5 ? '#b5a37a' : '#969076', x, -0.012, z, 0.17, 0.11, 0.19, 0.11, r())
    else {
      const flowers = r() < 0.16
      const n = flowers ? 3 : 1
      for (let j = 0; j < n; j++)
        turf(b, x + r() * 0.4, -0.01, z + r() * 0.44, 0.085 + r() * 0.265, r, flowers)
    }
  }
  for (let i = 0; i < 265; i++) {
    const x = r() * 106 - 53,
      z = r() * 80 - 40
    const edge = Math.abs(x) > 43 || Math.abs(z) > 31
    if (!edge && !open(x, z, 1.42)) continue
    const color = ~~(r() * 5)
    if (!edge && r() < 0.168) {
      const b = batch(x, z)
      stones(b, x, 0, z, 0.451 + r() * 0.71, r)
      continue
    }
    const n = edge ? 7 : 2 + ~~(r() * 3),
      b = edge ? batch(x, z) : new Sculpt()
    for (let j = 0; j < n; j++) {
      const a = (j * tau) / n
      const tx = x + Math.cos(a) * (j ? 1.6 : 0),
        tz = z + Math.sin(a) * (j ? 1.7 : 0)
      if (!edge && !open(tx, tz, 1.1)) continue
      const h = (edge ? 3.7 : 1.965) + r() * (edge ? 3.1 : 1.675)
      if (color === 4 && j === 0) tree(b, tx, -0.02, tz, h, r, r() > 0.433)
      else pine(b, tx, -0.02, tz, h, r, color % 4, !edge)
      if (!edge) {
        if (r() > 0.4) mushroom(batch(x, z), tx + 0.65, 0.02, tz, 0.31)
        stones(batch(x, z), tx + 0.235, -0.04, tz + 0.3, 0.242, r)
      }
    }
    if (!edge && b.pts.length) {
      const mesh = add(parent, b.mesh())
      occluders.push({ x, z, obj: mesh, radius: 2.22 })
    }
  }
  for (let k = 0; k < 220; k++) {
    const s = k % 2 ? -1 : 1,
      e = k % 4 < 2
    const x = e ? s * (46 + r() * 5) : r() * 101 - 50,
      z = e ? r() * 74 - 37 : s * (35 + r() * 4)
    const b = batch(x, z)
    b.rock(
      ['#888476', '#707871', '#a59b7f'][k % 3],
      x,
      -0.24,
      z,
      2 + r() * 3,
      1 + r() * 4,
      2 + r() * 3,
      0.2,
      r()
    )
  }
  for (const b of chunks.values()) add(parent, b.mesh())
}

function structures(w, scene, r, occluders) {
  const spinners = []
  for (let side = 0; side < 2; side++) {
    const a = w.bases[side],
      b = new Sculpt()
    keep(b, a.x, 0, a.z - 5.47, 1.19, side)
    house(b, a.x + (side ? -1 : 1) * 3.93, 0, a.z - 4.57, 0.787, side ? '#b24327' : '#386281')
    for (const s of [-1, 1]) {
      const x = a.x + s * 3.7,
        z = a.z + 3.25
      tower(b, x, 0, z, 0.632, 1.9, null, false)
      pennant(b, x, 2.34, z, 1.19, cloth[side])
    }
    fence(b, [a.x - 2.9, 0, a.z + 3.24], [a.x - 1.4, 0, a.z + 3.24], 2)
    fence(b, [a.x + 1.4, 0, a.z + 3.24], [a.x + 2.92, 0, a.z + 3.24], 2)
    const obj = add(scene, b.mesh())
    occluders.push({ x: a.x, z: a.z - 2, obj, radius: 4.3 })
  }
  for (const s of w.sites) {
    if (s.type === 'escort') continue
    const b = new Sculpt(),
      p = group(scene, s.x, 0, s.z - 3.09)
    if (s.id === 'mill') {
      spinners.push(mill(p, 0, 0, 0, 1.13))
      fence(b, [-3, 0, 0.9], [-1.16, 0, 0.9], 3)
      house(b, 2.221, 0, -0.624, 0.822)
    } else if (s.id === 'lodge') {
      house(b, 1.1, 0, 0, 1.23)
      tower(b, -1.07, 0, -0.42, 0.73, 2.61, '#aa442b')
      fence(b, [2.51, 0, 0.57], [4, 0, 0.57], 2)
    } else if (s.id === 'iron') {
      for (let i = 0; i < 19; i++) {
        const a = (tau * i) / 19
        b.rock(
          '#77726c',
          Math.sin(a) * 1.712,
          0.314,
          -1.2 + Math.cos(a),
          1.24,
          r() * 2 + 0.481,
          1.021,
          r(),
          a
        )
      }
      b.box('#302633', 0, 0.923, 1.06, 1.817, 1.981, 0.181)
      for (const i of [-1, 1]) {
        b.box('#94532f', i * 0.922, 0.943, 1.162, 0.256, 1.981, 0.213)
        b.gem('#ffa443', i * 1.223, 1.272, 0.992, 0.252, 0.312, 0.221)
        for (let j = 0; j < 4; j++)
          b.gem(
            '#a2c6d5',
            i * (1.69 + j * 0.352),
            0.82,
            0.48 - r() * 0.41,
            0.319,
            0.855,
            0.386,
            0.16,
            r(),
            i * 0.35
          )
      }
      b.box('#9e613d', 0, 1.923, 1.16, 2.278, 0.286, 0.311)
    } else if (s.id === 'grove') {
      house(b, 0, 0, 0, 1.12, '#975233')
      for (let i = 0; i < 5; i++) {
        const x = 1.52 + (i % 3) * 0.512,
          y = 0.249 + Math.floor(i / 3) * 0.441
        b.cyl('#66351e', x, y, -0.174, 0.263, 0.263, 1.866, 8, Math.PI / 2)
        b.cyl('#dc9d56', x, y, 0.761, 0.21, 0.21, 0.011, 8, Math.PI / 2)
      }
      pine(b, -2.1, 0, 0.061, 3.46, r)
    } else {
      tower(b, 0, 0, -0.27, 0.85, 2.864, '#397883', false)
      b.cyl('#d0a152', 0, 2.416, 0.591, 0.429, 0.429, 0.134, 10, Math.PI / 2)
      b.cyl('#fff2c6', 0, 2.416, 0.683, 0.347, 0.347, 0.091, 10, Math.PI / 2)
      b.box('#6e3d20', 0, 2.497, 0.761, 0.04, 0.235, 0.052)
      b.box('#6e3d20', -0.083, 2.45, 0.766, 0.218, 0.042, 0.052, 0, 0, -0.47)
    }
    add(p, b.mesh())
    occluders.push({ x: p.position.x, z: p.position.z, obj: p, radius: 2.71 })
  }
  return (t) => {
    for (const spin of spinners) spin.rotation.z = t * 0.57
  }
}

export function terrain(scene, w) {
  const r = random(w.seed + 8021),
    occluders = []
  const wave = ground(w, scene, r)
  greenery(w, scene, r, occluders)
  const spin = structures(w, scene, r, occluders)
  const fade = new T.MeshStandardMaterial({
    transparent: true,
    opacity: 0.225,
    depthWrite: false,
    side: T.DoubleSide,
    flatShading: true,
    vertexColors: true,
  })
  const shade = document.createElement('canvas')
  shade.width = 1024
  shade.height = 768
  const ctx = shade.getContext('2d')
  function shadeAt(x, z, size, opacity) {
    const a = ((x + 48) * 1024) / 96,
      b = ((z + 36) * 768) / 72
    const g = ctx.createRadialGradient(a, b, 0, a, b, size * 10.7)
    g.addColorStop(0, 'rgba(10,29,22,' + opacity + ')')
    g.addColorStop(1, 'rgba(6,30,22,0)')
    ctx.fillStyle = g
    ctx.fillRect(a - size * 11, b - size * 11, size * 22, size * 22)
  }
  for (const obj of occluders) shadeAt(obj.x, obj.z, obj.radius * 1.47, 0.52)
  const map = new T.CanvasTexture(shade)
  const mat = new T.MeshBasicMaterial({ map, depthWrite: false, transparent: true })
  const shadows = add(scene, new T.Mesh(new T.PlaneGeometry(96, 72), mat), 0, 0.034, 0)
  shadows.rotation.x = -Math.PI / 2
  const prev = new WeakMap()
  return {
    update(t, p) {
      spin(t)
      wave(t)
      for (const o of occluders) {
        const hidden = Math.abs(o.x - p.x) < o.radius && p.z < o.z + 0.68 && o.z - p.z < 4.91
        if (Boolean(o.hidden) === hidden) continue
        o.hidden = hidden
        o.obj.traverse((obj) => {
          if (!obj.isMesh) return
          if (hidden) {
            prev.set(obj, obj.material)
            obj.material = fade
          } else if (prev.has(obj)) obj.material = prev.get(obj)
        })
      }
    },
    dispose: () => fade.dispose(),
  }
}
