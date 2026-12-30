import { Sculpt, tau, tint, add, star } from './sculpt.js'
import { cloth, deep } from './figures.js'

const stone = '#d6c8ae',
  slate = '#8a8887',
  wood = '#955435',
  bark = '#5d382c',
  cream = '#ffecbb',
  coal = '#323346',
  gold = '#ffbf45'
const navy = '#245482',
  terracotta = '#bf4d2e'
const palettes = [
  ['#1a5642', '#278354', '#57a34d'],
  ['#234e42', '#246957', '#3e9463'],
  ['#13554c', '#247467', '#3f965e'],
  ['#53672f', '#798c36', '#a4b83c'],
  ['#c1521b', '#de7620', '#ffa632'],
]
export function pine(b, x, y, z, h, r, kind = 0, detail = true) {
  const base = palettes[kind % 5],
    w = h * (0.205 + r() * 0.078)
  b.cyl(bark, x, y + h * 0.234, z, h * 0.024, h * 0.054, h * 0.47, 6)
  const layers = detail ? 3 : 2,
    n = detail ? 8 : 6
  for (let i = 0; i < layers; i++) {
    const off = i * 0.54 + r() * 0.36,
      radius = w * (1 - i * (detail ? 0.181 : 0.264))
    const foot = y + h * (0.221 + i * (detail ? 0.209 : 0.284))
    const tip = [
      x + h * 0.048,
      foot + h * (i === layers - 1 ? (detail ? 0.427 : 0.521) : 0.48),
      z - h * 0.029,
    ]
    const points = Array.from({ length: n }, (_, j) => {
      const a = (j * tau) / n + off,
        rad = radius * (0.86 + r() * 0.24)
      return [x + Math.sin(a) * rad, foot + (r() - 0.5) * h * 0.1, z + Math.cos(a) * rad]
    })
    for (let j = 0; j < n; j++) {
      const a = points[j],
        p = points[(j + 1) % n]
      b.tri(tip, a, p, tint(base[i], 0.8 + r() * 0.32))
      b.tri([x, foot - 0.02, z], p, a, tint(base[0], 0.47))
    }
  }
}
export function tree(b, x, y, z, h, r, orange = false) {
  const c = orange
    ? ['#bf5820', '#df781e', '#ffab26', '#ffd24d']
    : ['#497129', '#639638', '#8db539', '#b8ce41']
  b.cyl(bark, x, y + h * 0.33, z, h * 0.032, h * 0.063, h * 0.66, 6)
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5,
      dx = Math.cos(a) * 0.197 * h,
      dz = Math.sin(a) * 0.205 * h,
      top = y + h * (0.56 + r() * 0.184)
    b.beam(wood, [x, y + 0.35 * h, z], [x + dx, top, z + dz], 0.045 * h)
    b.rock(c[i % 3], x + dx, top, z + dz, 0.231 * h, 0.234 * h, 0.227 * h, r(), r())
  }
  b.rock(c[2], x, y + h * 0.839, z, 0.309 * h, 0.232 * h, 0.312 * h, 0.3, 0.33)
  b.rock(c[3], x - h * 0.12, y + h * 0.964, z, 0.178 * h, 0.146 * h, 0.182 * h, 0.56)
}

export function turf(b, x, y, z, s, r, flowers = false) {
  const a = r() * tau
  const color = ['#629339', '#6ba345', '#a6bd3a', '#82a532', '#d0ce52'][Math.floor(r() * 5)]
  for (let i = 0; i < 3; i++) {
    const angle = a + i * 2.09,
      sx = Math.cos(angle) * s,
      sz = Math.sin(angle) * s
    b.tri(
      [x - sz * 0.102, y, z + sx * 0.135],
      [x + sx * 0.34, y + s * (0.44 + r() * 0.612), z + sz * 0.34],
      [x + sz * 0.146, y, z - sx * 0.155],
      color
    )
  }
  if (flowers) {
    const c = ['#ffd12f', '#fff9e4', '#fd7d2e', '#ffebaa', '#fff8e9', '#8fa6ff'][Math.floor(r() * 6)]
    b.box('#69973a', x, y + s * 0.59, z, s * 0.068, 1.21 * s, s * 0.069)
    b.gem(c, x, y + s * 1.16, z, s * 0.334, s * 0.227, s * 0.347)
    b.gem('#ffaf19', x, y + s * 1.307, z, 0.137 * s, 0.135 * s, 0.147 * s)
  }
}
export function mushroom(b, x, y, z, s) {
  b.cyl(cream, x, y + s * 0.35, z, s * 0.112, s * 0.175, s * 0.7, 6)
  b.cyl('#a33c24', x, y + s * 0.665, z, s * 0.45, s * 0.47, s * 0.118, 8)
  b.cyl('#ef5024', x, y + s * 0.832, z, s * 0.25, s * 0.47, s * 0.331, 8)
  b.cyl('#ff692f', x, y + s, z, 0.113 * s, 0.27 * s, 0.113 * s, 8)
  for (let i = 0; i < 5; i++)
    b.gem(
      cream,
      x + s * 0.364 * Math.cos(i * 1.256),
      y + s * 0.869,
      z + s * 0.359 * Math.sin(i * 1.256),
      0.072 * s,
      0.045 * s,
      0.077 * s
    )
}
export function stones(b, x, y, z, s, r) {
  for (let i = 0; i < 5; i++) {
    const size = s * (i === 0 ? 1 : r() * 0.64)
    const a = (i * tau) / 5,
      w = i === 0 ? 0 : s * (0.72 + r() * 0.53)
    b.rock(
      ['#82877b', '#9b9485', '#b1ae97', '#717e7a', '#999685'][i],
      x + Math.sin(a) * w,
      y + size * 0.134,
      z + Math.cos(a) * w,
      size,
      size * (0.46 + r() * 0.49),
      size * 0.8,
      0.12 + r() * 0.246,
      a,
      0.26 * r()
    )
  }
}
export function pennant(b, x, y, z, s, c) {
  b.cyl(bark, x, y + s * 0.65, z, 0.03 * s, 0.044 * s, 1.3 * s, 6)
  b.gem(gold, x, y + s * 1.32, z, s * 0.063, 0.11 * s, 0.063 * s)
  b.tri([x, y + 1.218 * s, z], [x, y + 0.757 * s, z], [x + 0.774 * s, y + 1.08 * s, z + 0.116 * s], c)
}
export function tower(b, x, y, z, s, h, c = navy, pole = true) {
  b.cyl(slate, x, y + 0.15 * s, z, 1.19 * s, 1.32 * s, s * 0.3, 10)
  b.cyl(stone, x, y + h * 0.5, z, 0.91 * s, 1.1 * s, h, 10)
  for (let i = 0; i < 6; i++) {
    const a = (tau / 6) * i
    b.box(
      '#463b3a',
      x + 0.933 * s * Math.sin(a),
      y + h - 0.811 * s,
      z + 0.933 * s * Math.cos(a),
      0.165 * s,
      0.511 * s,
      0.088 * s,
      0,
      a
    )
    b.box(
      '#ffdb82',
      x + 0.947 * s * Math.sin(a),
      y + h - 0.849 * s,
      z + 0.947 * s * Math.cos(a),
      0.068 * s,
      0.26 * s,
      0.097 * s,
      0,
      a
    )
  }
  b.cyl(slate, x, y + h - 0.33 * s, z, 1.117 * s, 0.935 * s, 0.22 * s, 10)
  b.cyl(cream, x, y + h, z, 1.13 * s, 1.106 * s, 0.511 * s, 10)
  if (c) {
    b.cyl(coal, x, y + h + 0.291 * s, z, 1.241 * s, 1.359 * s, 0.163 * s, 10)
    b.cyl(c, x, y + h + 0.707 * s, z, 0.746 * s, 1.367 * s, 0.744 * s, 10)
    b.cyl(c, x, y + h + 1.533 * s, z, 0.332 * s, 0.899 * s, 1.194 * s, 10)
    b.cyl(tint(c, 1.23), x, y + h + 2.475 * s, z, 0.035 * s, 0.398 * s, 1.014 * s, 10)
    b.gem(gold, x, y + h + 2.963 * s, z, 0.119 * s)
  } else {
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10
      b.box(
        stone,
        x + s * Math.sin(a),
        y + h + 0.405 * s,
        z + s * Math.cos(a),
        s * 0.383,
        s * 0.384,
        s * 0.308,
        0,
        a
      )
    }
  }
  if (pole)
    pennant(b, x, y + h + (c ? 2.966 : 0.27) * s, z, s * 1.21, c === terracotta ? '#ffbe36' : '#d93631')
}
export function house(b, x, y, z, s, color = terracotta) {
  b.box('#d4c0a1', x, y + 0.69 * s, z, 2 * s, 1.38 * s, 1.68 * s)
  for (const i of [-1, 1]) {
    b.box(bark, x + i * 0.94 * s, y + 0.74 * s, z + 0.835 * s, 0.117 * s, 1.56 * s, 0.121 * s)
    b.box(bark, x + i * 0.58 * s, y + 0.814 * s, z + 0.864 * s, 0.423 * s, 0.552 * s, 0.122 * s)
    b.box('#ffc151', x + i * 0.58 * s, y + 0.812 * s, z + 0.916 * s, 0.316 * s, 0.433 * s, 0.057 * s)
    b.tri(
      [x - s, y + 1.38 * s, z + i * 0.84 * s],
      [x + s, y + 1.38 * s, z + i * 0.84 * s],
      [x, y + 2.331 * s, z + i * 0.84 * s],
      cream
    )
    b.box(color, x + i * 0.579 * s, y + 1.808 * s, z, s * 1.661, 0.164 * s, s * 2.179, 0, 0, -i * 0.745)
  }
  b.box(wood, x, y + 0.49 * s, z + 0.903 * s, 0.496 * s, 0.981 * s, 0.146 * s)
  b.box(bark, x, y + 1.3 * s, z + 0.902 * s, 2.15 * s, 0.123 * s, 0.134 * s)
  b.box(stone, x + 0.653 * s, y + 2.087 * s, z - 0.29 * s, 0.292 * s, 0.981 * s, 0.396 * s)
  b.box(bark, x + 0.653 * s, y + 2.565 * s, z - 0.29 * s, 0.353 * s, 0.169 * s, 0.44 * s)
}
export function keep(b, x, y, z, s, side = 0) {
  const c = side ? terracotta : navy
  for (let i = -1; i < 2; i += 2) {
    tower(b, x + i * 1.712 * s, y, z + 0.68 * s, 0.598 * s, 2.068 * s, i < 0 ? c : null)
    b.box(stone, x + 1.56 * i * s, y + 0.744 * s, z - 0.723 * s, 0.612 * s, 1.482 * s, 2.56 * s)
  }
  b.box(stone, x, y + 0.911 * s, z + 0.57 * s, 3.5 * s, 1.83 * s, 0.534 * s)
  for (let i = -3; i <= 3; i++)
    b.box(cream, x + i * 0.456 * s, y + 1.93 * s, z + 0.596 * s, 0.231 * s, 0.31 * s, 0.557 * s)
  b.box(slate, x, y + 0.75 * s, z + 0.842 * s, 1.25 * s, 1.489 * s, 0.18 * s)
  b.box(bark, x, y + 0.733 * s, z + 0.951 * s, 0.999 * s, 1.467 * s, 0.107 * s)
  for (let i = -2; i <= 2; i++)
    b.box(wood, x + i * 0.188 * s, y + 0.702 * s, z + 1.022 * s, 0.16 * s, 1.405 * s, 0.084 * s)
  b.box(cloth[side], x - 0.85 * s, y + 1.21 * s, z + 0.917 * s, 0.33 * s, 1.084 * s, 0.047 * s)
  tower(b, x - 0.677 * s, y, z - 0.69 * s, 0.784 * s, 3.522 * s, c)
  tower(b, x + 0.341 * s, y, z - 1.391 * s, 0.751 * s, 4.487 * s, c)
  house(b, x + 0.574 * s, y + 1.3 * s, z, s * 0.875, c)
  tower(b, x + 1.427 * s, y, z - 0.736 * s, 0.472 * s, 3.21 * s, c)
}
export function mill(parent, x, y, z, s = 1) {
  const mesh = new Sculpt()
  mesh.cyl('#e4cea4', 0, 1.42, 0, 0.72, 1.125, 2.84, 10)
  mesh.cyl(bark, 0, 0.213, 0, 1.1, 1.198, 0.418, 10)
  mesh.cyl(wood, 0, 2.524, 0, 0.92, 0.878, 0.306, 10)
  mesh.cyl('#ad422a', 0, 3.123, 0, 0.12, 1.151, 1.042, 10)
  mesh.box(wood, 0, 0.671, 1.02, 0.594, 1.223, 0.134)
  for (let i = -1; i < 2; i += 2) mesh.box(bark, i * 0.477, 1.471, 0.764, 0.221, 0.38, 0.147)
  add(parent, mesh.mesh(), x, y, z, s)
  const spindle = new Sculpt()
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5,
      ss = Math.sin(a),
      cc = Math.cos(a)
    spindle.box(wood, ss * 1.04, cc * 1.04, 0, 0.091, 2.1, 0.084, 0, 0, -a)
    spindle.box(cream, ss * 1.358 + cc * 0.213, cc * 1.358 - ss * 0.213, 0.016, 0.371, 1.334, 0.045, 0, 0, -a)
    for (let j = 0; j < 3; j++)
      spindle.box(
        wood,
        ss * (0.723 + j * 0.639) + cc * 0.207,
        cc * (0.723 + j * 0.639) - ss * 0.207,
        0.044,
        0.426,
        0.051,
        0.067,
        0,
        0,
        -a
      )
  }
  spindle.cyl(wood, 0, 0, 0, 0.235, 0.235, 0.347, 8, Math.PI / 2)
  spindle.cyl(gold, 0, 0, 0.174, 0.14, 0.14, 0.091, 8, Math.PI / 2)
  return add(parent, spindle.mesh(), x, y + 2.42 * s, z + 1.149 * s, s)
}
export function fence(b, a, d, n = 3) {
  const [x, y, z] = a,
    tx = (d[0] - x) / n,
    tz = (d[2] - z) / n
  for (let i = 0; i <= n; i++) {
    b.box(wood, x + tx * i, y + 0.441, z + tz * i, 0.159, 0.873, 0.159)
    b.box(bark, x + tx * i, y + 0.78, z + tz * i, 0.163, 0.087, 0.163)
  }
  for (const h of [0.265, 0.618])
    b.beam('#ad6941', [x, y + h, z], [...d.slice(0, 1), y + h, d[2]], 0.111, 0.117)
}
export function bridge(b, x, y, z, s = 1) {
  const l = s * 7.5,
    w = s * 2.78
  for (let i = 0; i < 17; i++) {
    b.box(
      i % 3 === 0 ? '#bf8051' : '#b17147',
      x - l * 0.5 + ((i + 0.5) * l) / 17,
      y + 0.12 * s,
      z,
      (l / 17) * 0.971,
      0.163 * s,
      w * 2
    )
  }
  for (const side of [-1, 1]) {
    const k = z + s * 2.718 * side
    b.box(bark, x, y - 0.082 * s, k, l, 0.445 * s, s * 0.205)
    b.box(wood, x, y + 0.729 * s, k, l, 0.148 * s, s * 0.141)
    for (let i = -2; i <= 2; i++) {
      b.box(bark, x + (i * l) / 4, y + 0.05 * s, k, 0.316 * s, 1.822 * s, 0.314 * s)
      b.box('#ba8152', x + (i * l) / 4, y + 0.989 * s, k, 0.365 * s, 0.099 * s, 0.365 * s)
      b.box('#d59556', x + (i * l) / 4, y + 0.683 * s, k, 0.338 * s, 0.137 * s, 0.338 * s)
    }
  }
}
export function cart(side = 0) {
  const b = new Sculpt()
  b.box(bark, 0, 0.569, 0, 1.244, 0.39, 1.963)
  for (const i of [-1, 1]) {
    for (let j = 0; j < 3; j++) b.box(wood, i * 0.592, 0.704 + j * 0.145, 0, 0.104, 0.125, 1.999)
    for (const k of [-1, 1]) {
      b.cyl(coal, i * 0.738, 0.383, k * 0.608, 0.395, 0.395, 0.156, 10, 0, 0, 1.571)
      b.cyl(wood, i * 0.821, 0.383, k * 0.608, 0.301, 0.301, 0.047, 10, 0, 0, 1.571)
      b.cyl(gold, i * 0.875, 0.383, k * 0.608, 0.102, 0.102, 0.108, 8, 0, 0, 1.571)
    }
  }
  b.box(cloth[side], 0, 0.939, 0, 1.119, 0.452, 1.814)
  for (let i = -1; i <= 1; i++) b.gem('#9fbace', i * 0.271, 1.245, i * 0.364, 0.359, 0.308, 0.359)
  pennant(b, -0.506, 0.921, -0.721, 1.12, cloth[side])
  return b.mesh()
}
export function banner(parent, x, y, z, side = 0, scale = 1) {
  const b = new Sculpt()
  b.cyl(wood, 0, 1.956, 0, 0.041, 0.06, 3.91, 10)
  for (const h of [0.15, 0.596, 2.756, 3.782]) b.cyl(gold, 0, h, 0, 0.071, 0.07, 0.094)
  b.gem(gold, 0, 3.988, 0, 0.12, 0.232, 0.12)
  b.cyl(darkMetal, 0, 0.218, 0, 0.081, 0.088, 0.456)
  add(parent, b.mesh(), x, y, z, scale)
  const flag = new Sculpt()
  const c = cloth[side],
    k = deep[side]
  const start = 3.775
  for (let i = 0; i < 16; i++) {
    const t = i / 16,
      u = t + 1 / 16,
      a = t * 1.731,
      d = u * 1.731
    const top = (p) => start - 0.16 * Math.sin(p * 2.87) - p * 0.04
    const bottom = (p) => top(p) - 1.056 + Math.pow(p, 4) * 0.193
    flag.quad([a, top(t), 0], [d, top(u), 0], [d, bottom(u), 0], [a, bottom(t), 0], i < 2 ? k : c)
    for (const h of [top, bottom]) {
      const v = h === top ? -0.049 : 0.049
      flag.quad(
        [a, h(t) + v, 0.009],
        [d, h(u) + v, 0.009],
        [d, h(u) + v * 1.65, 0.009],
        [a, h(t) + v * 1.65, 0.009],
        gold
      )
    }
  }
  star(flag, '#fff0a1', 0.752, 3.085, 0.075, 0.399)
  for (const i of [-1, 1])
    flag.plate(
      gold,
      0.752 + i * 0.301,
      3.082,
      0.061,
      [
        [0, 0.038],
        [i * 0.184, 0],
        [0, -0.038],
      ],
      0.01,
      0.01
    )
  const f = add(parent, flag.mesh(), x, y, z, scale)
  const pos = f.geometry.attributes.position,
    original = new Float32Array(pos.array)
  return (time) => {
    for (let i = 0; i < pos.count; i++) {
      const a = original[3 * i]
      pos.setZ(i, original[i * 3 + 2] + (0.037 + 0.107 * a) * Math.sin(a * 4.23 - 3.5 * time) + a * 0.095)
      pos.setY(i, original[i * 3 + 1] + 0.047 * a * Math.cos(a * 3.2 - 3 * time))
    }
    pos.needsUpdate = true
    f.geometry.computeVertexNormals()
  }
}
const darkMetal = '#354655'
