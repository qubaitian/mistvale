import * as T from 'three'
import { add, Sculpt, star, tint } from './sculpt.js'

export const cloth = ['#226bd0', '#d83832']
export const light = ['#64d8ff', '#ffab53']
export const deep = ['#153c84', '#802137']
const steel = '#c3d8e2',
  dark = '#31445f',
  brown = '#582f28',
  leather = '#894638',
  gold = '#ffc34b',
  bronze = '#b8752e',
  ink = '#171c2f',
  ivory = '#fff1c7',
  jade = '#27855b',
  skin = '#ffc592'
const formCache = new Map()
const signs = [-1, 1]
const scaled = (pts, s) => pts.map((p) => [p[0] * s, p[1] * s])

function blade(b) {
  b.cyl(brown, 0, -0.075, 0, 0.061, 0.061, 0.51)
  b.gem(gold, 0, -0.35, 0, 0.107, 0.12, 0.107)
  b.box(gold, 0, 0.17, 0, 0.64, 0.092, 0.116)
  for (const i of signs) b.box(bronze, i * 0.288, 0.2, 0, 0.09, 0.19, 0.13, 0, 0, -i * 0.39)
  b.box(gold, 0, 0.229, 0, 0.24, 0.178, 0.15)
  b.gem('#298dcc', 0, 0.22, 0.095, 0.095, 0.1, 0.04)
  b.plate(
    '#d8eef8',
    0,
    0.838,
    0,
    [
      [-0.105, -0.568],
      [-0.137, 0.27],
      [0, 0.68],
      [0.137, 0.27],
      [0.105, -0.568],
    ],
    0.064,
    0.062
  )
  b.box('#608199', 0, 0.64, 0.059, 0.028, 0.57, 0.012)
  star(b, gold, 0, 0.97, 0.065, 0.061)
}

function shield(b, c, k) {
  const shape = [
    [0, 0.63],
    [0.48, 0.43],
    [0.444, -0.19],
    [0.33, -0.45],
    [0, -0.71],
    [-0.33, -0.45],
    [-0.444, -0.19],
    [-0.48, 0.43],
  ]
  b.plate(dark, 0, 0, 0.07, shape, 0.18, 0.06)
  b.plate(gold, 0, 0, 0.1, scaled(shape, 0.982), 0.05, 0.065)
  b.plate(k, 0, 0, 0.135, scaled(shape, 0.85), 0.026, 0.062)
  b.plate(c, 0, 0, 0.16, scaled(shape, 0.72), 0.02, 0.056)
  star(b, ivory, 0, 0.027, 0.234, 0.35)
  b.box(gold, 0, 0.027, 0.26, 0.105, 0.105, 0.04, 0, 0, 0.785)
  for (const [x, y] of scaled(shape, 0.905)) b.gem(ivory, x, y, 0.122, 0.027)
}

function helm(b, side) {
  const c = cloth[side],
    k = deep[side]
  b.cyl(dark, 0, 1.9, 0, 0.436, 0.46, 0.61, 10)
  b.cyl(steel, 0, 2.21, 0, 0.28, 0.474, 0.24, 10)
  b.cyl('#93aabe', 0, 2.07, 0, 0.465, 0.483, 0.095, 10)
  b.cyl(gold, 0, 2.014, 0, 0.484, 0.488, 0.062, 10)
  b.cyl(ink, 0, 1.912, 0, 0.464, 0.456, 0.138, 10)
  b.cyl('#97afcc', 0, 1.689, 0.037, 0.476, 0.376, 0.296, 10)
  for (const i of signs) {
    b.box(steel, i * 0.412, 1.81, -0.04, 0.14, 0.438, 0.41, 0.15)
    b.cyl(gold, i * 0.484, 1.914, 0.048, 0.113, 0.113, 0.072, 8, 0, 0, Math.PI / 2)
    b.box('#cee7f0', i * 0.171, 1.716, 0.437, 0.335, 0.24, 0.11, -0.16, i * 0.4, 0.08 * i)
    for (let j = 1; j <= 3; j++)
      b.box(dark, i * (0.036 + j * 0.06), 1.7, 0.566 - j * 0.025, 0.024, 0.138, 0.038, -0.112, i * 0.38)
  }
  b.box(bronze, 0, 1.931, 0.478, 0.092, 0.49, 0.062)
  b.box(gold, 0, 1.961, 0.507, 0.054, 0.44, 0.041)
  b.box(gold, 0, 2.213, 0.26, 0.068, 0.085, 0.49, 0.689)
  b.cyl(bronze, 0, 2.336, 0, 0.13, 0.18, 0.1)
  b.cyl(gold, 0, 2.41, 0, 0.108, 0.1, 0.108)
  b.gem(k, 0, 2.544, -0.113, 0.184, 0.186, 0.302, 0.15)
  b.rock(c, 0, 2.59, -0.196, 0.178, 0.19, 0.342, -0.045)
  b.gem(c, 0, 2.492, -0.5, 0.146, 0.196, 0.34, -0.39)
  b.gem(c, 0, 2.313, -0.677, 0.122, 0.146, 0.306, -0.87)
  b.gem(light[side], 0, 2.714, -0.203, 0.078, 0.074, 0.243)
}
function face(b, style, c) {
  const hair = style === 'gunner' ? '#994925' : style === 'oracle' ? '#e5dcfc' : '#62311e'
  b.rock(hair, 0, 1.929, -0.04, 0.51, 0.5, 0.48)
  b.cyl(skin, 0, 1.88, 0.074, 0.435, 0.34, 0.62, 9)
  b.plate(
    skin,
    0,
    1.871,
    0.441,
    [
      [-0.311, 0.213],
      [0.311, 0.213],
      [0.311, -0.126],
      [0.193, -0.247],
      [-0.193, -0.247],
      [-0.311, -0.126],
    ],
    0.284,
    0.008
  )
  for (const i of signs) {
    b.box(ink, i * 0.159, 1.91, 0.458, 0.067, 0.102, 0.023)
    b.box(brown, i * 0.164, 2.017, 0.462, 0.145, 0.039, 0.018, 0, 0, i * (style === 'oracle' ? 0.036 : 0.133))
    b.rock(skin, i * 0.411, 1.856, 0.052, 0.106, 0.14, 0.125)
    b.gem(hair, i * 0.34, 2.016, 0.22, 0.123, 0.25, 0.182)
  }
  if (style === 'oracle') {
    b.box('#884331', 0, 1.759, 0.454, 0.107, 0.022, 0.021)
    for (const i of signs) b.box('#eb896b', i * 0.221, 1.821, 0.461, 0.088, 0.038, 0.012)
  }
  if (style === 'ranger') {
    b.cyl('#154535', 0, 1.611, 0.053, 0.417, 0.349, 0.177)
    b.cyl(jade, 0, 1.7, 0.078, 0.462, 0.426, 0.213, 8, -0.12)
    b.plate(
      '#237054',
      0,
      1.679,
      0.493,
      [
        [-0.35, 0.156],
        [0, 0.121],
        [0.35, 0.156],
        [0.278, -0.091],
        [0, -0.163],
        [-0.278, -0.091],
      ],
      0.151,
      0.048
    )
    b.rock('#317553', 0, 2.111, -0.096, 0.586, 0.52, 0.584)
    b.gem('#39925f', 0, 2.319, -0.245, 0.432, 0.329, 0.547, 0.3)
    b.gem('#337350', 0, 2.392, -0.55, 0.24, 0.19, 0.376, 0.15)
    for (const i of signs) {
      b.box(jade, i * 0.385, 1.997, 0.287, 0.182, 0.613, 0.302, 0, i * 0.27, i * 0.1)
      b.box('#55a560', i * 0.24, 2.21, 0.412, 0.534, 0.131, 0.176, 0.02, i * 0.22, -i * 0.31)
    }
    star(b, gold, 0, 2.249, 0.526, 0.134)
    b.beam(gold, [-0.47, 2.201, 0.04], [-0.644, 2.589, -0.298], 0.04)
    b.rock('#ffc94b', -0.595, 2.502, -0.22, 0.067, 0.238, 0.088, -0.732, 0, 0.4)
  } else if (style === 'gunner') {
    b.rock('#82351d', 0, 1.602, 0.119, 0.44, 0.33, 0.436)
    b.gem('#b94c21', 0, 1.52, 0.362, 0.259, 0.336, 0.179)
    for (const i of signs) b.rock('#dd7233', i * 0.187, 1.763, 0.475, 0.247, 0.092, 0.097, 0, 0, -i * 0.23)
    b.gem(skin, 0, 1.825, 0.461, 0.119, 0.089, 0.108)
    b.cyl('#402b2e', 0, 2.157, 0.006, 0.647, 0.634, 0.104, 10, -0.11)
    b.cyl(bronze, 0, 2.204, 0, 0.632, 0.654, 0.045, 10, -0.11)
    b.cyl('#55333a', 0, 2.307, -0.026, 0.339, 0.44, 0.33, 8, -0.09)
    b.cyl(c, 0, 2.239, -0.026, 0.42, 0.45, 0.099)
    b.box(gold, 0, 2.244, 0.415, 0.163, 0.151, 0.057)
    b.box(brown, 0, 2.244, 0.45, 0.084, 0.078, 0.025)
    b.rock('#f9e6ab', -0.45, 2.42, 0, 0.074, 0.34, 0.124, -0.48, 0, 0.39)
  } else {
    b.cyl(ivory, 0, 2.118, -0.038, 0.291, 0.485, 0.412)
    b.rock('#ffe7ae', 0, 2.241, -0.06, 0.47, 0.283, 0.48)
    b.cyl(gold, 0, 2.11, 0.015, 0.488, 0.467, 0.092)
    for (const i of signs) {
      b.gem(hair, i * 0.416, 1.83, -0.038, 0.185, 0.505, 0.361)
      b.gem(gold, i * 0.312, 2.273, 0.366, 0.142, 0.265, 0.079, 0, 0, -i * 0.56)
    }
    b.gem('#33d2bb', 0, 2.123, 0.51, 0.091, 0.17, 0.065)
  }
}
function bow(b) {
  for (const i of signs) {
    b.beam(brown, [0, 0, 0], [0.14, i * 0.552, 0], 0.083, 0.084)
    b.beam(gold, [0.14, i * 0.552, 0], [-0.097, i * 0.971, 0], 0.061, 0.06)
    b.beam(ivory, [-0.097, i * 0.967, 0], [-0.311, 0, 0], 0.014)
  }
  b.cyl(bronze, 0, 0, 0, 0.081, 0.081, 0.32)
}
function rifle(b) {
  b.box('#8e4521', -0.21, 0, 0, 1.52, 0.19, 0.155)
  b.box(brown, -0.889, -0.054, 0, 0.44, 0.292, 0.18, 0, 0, 0.16)
  b.box(gold, -1.077, -0.08, 0, 0.06, 0.29, 0.18, 0, 0, 0.16)
  b.cyl(dark, 0.19, 0.11, 0, 0.093, 0.093, 1.747, 9, 0, 0, -1.571)
  for (const x of [-0.58, 0.117, 0.534, 0.912]) b.cyl(gold, x, 0.11, 0, 0.106, 0.106, 0.077, 8, 0, 0, 1.571)
  b.cyl(bronze, 1.105, 0.11, 0, 0.112, 0.143, 0.206, 10, 0, 0, 1.571)
  b.cyl(ink, 1.214, 0.11, 0, 0.094, 0.094, 0.032, 10, 0, 0, 1.571)
  b.box(dark, -0.133, 0.266, 0, 0.312, 0.131, 0.087)
  b.cyl(bronze, -0.135, 0.367, 0, 0.092, 0.105, 0.65, 8, 0, 0, 1.571)
  b.cyl('#43d3ed', 0.193, 0.367, 0, 0.079, 0.079, 0.052, 8, 0, 0, 1.571)
}
function staff(b) {
  b.cyl(brown, 0, 0.07, 0, 0.049, 0.068, 1.925)
  for (const y of [-0.88, 0.82, 0.97]) b.cyl(gold, 0, y, 0, 0.104, 0.12, 0.154)
  b.gem('#16d9ca', 0, 1.31, 0, 0.171, 0.295, 0.18)
  b.gem('#ccf9fc', 0, 1.33, 0.113, 0.077, 0.135, 0.09)
  for (const i of signs) {
    b.beam(gold, [0, 0.941, 0], [i * 0.259, 1.279, 0], 0.11)
    b.beam(gold, [i * 0.259, 1.279, 0], [i * 0.223, 1.55, 0], 0.067)
  }
}
function pieces(hero, side) {
  const b = new Sculpt(),
    leg = new Sculpt(),
    cape = new Sculpt(),
    weapon = new Sculpt(),
    off = new Sculpt()
  const c = cloth[side],
    k = deep[side]
  const armoured = hero === 'warden',
    ranger = hero === 'ranger',
    wizard = hero === 'oracle'
  const tunic = armoured ? steel : wizard ? ivory : ranger ? jade : '#66433b'
  leg.cyl(dark, 0, -0.113, 0, 0.161, 0.137, 0.35)
  leg.cyl(brown, 0, -0.322, 0.017, 0.187, 0.156, 0.27)
  leg.cyl(armoured ? bronze : leather, 0, -0.212, 0.01, 0.198, 0.192, 0.074)
  leg.box(armoured ? dark : brown, 0, -0.456, 0.068, 0.342, 0.21, 0.478)
  leg.box(armoured ? steel : leather, 0, -0.431, 0.212, 0.344, 0.139, 0.214)
  b.cyl(k, 0, 0.631, 0, 0.397, 0.462, 0.254, 9)
  b.cyl(tunic, 0, 1.068, 0, 0.472, 0.332, 0.761, 9)
  if (armoured) b.cyl('#718ea8', 0, 0.87, 0, 0.405, 0.35, 0.167)
  if (wizard) b.cyl(ivory, 0, 0.558, 0, 0.388, 0.515, 0.585)
  b.cyl(brown, 0, 0.791, 0, 0.426, 0.422, 0.141)
  b.box(gold, 0, 0.8, 0.43, 0.214, 0.144, 0.082)
  b.box(leather, 0, 0.8, 0.481, 0.109, 0.066, 0.03)
  b.cyl(k, 0, 1.419, 0, 0.447, 0.481, 0.187)
  b.cyl(c, 0, 1.51, -0.04, 0.403, 0.503, 0.171, 9, 0.115)
  b.box(c, 0, 1.164, 0.405, 0.353, 0.481, 0.055, 0.04)
  star(b, gold, 0, 1.216, 0.451, 0.152)
  for (const i of signs) {
    b.box(brown, i * 0.465, 1.101, 0.039, 0.261, 0.47, 0.29, -0.233, 0, i * 0.236)
    b.cyl(armoured ? bronze : dark, i * 0.479, 1.246, 0.006, 0.26, 0.275, 0.112, 7, -0.13, 0, -i * 0.305)
    b.rock(
      armoured ? steel : wizard ? gold : ranger ? '#4b7445' : c,
      i * 0.458,
      1.375,
      0,
      0.313,
      0.215,
      0.341
    )
    b.cyl(armoured ? steel : leather, i * 0.585, 0.979, 0.16, 0.187, 0.16, 0.273, 7, -0.67)
    b.rock(dark, i * 0.611, 0.889, 0.294, 0.174, 0.198, 0.187)
  }
  if (armoured) {
    helm(b, side)
    blade(weapon)
    shield(off, c, k)
  } else {
    face(b, hero, c)
    if (ranger) {
      bow(weapon)
      b.cyl(leather, 0.33, 1.389, -0.357, 0.167, 0.142, 0.924, 8, -0.2, 0, -0.36)
      for (let i = 0; i < 4; i++)
        b.box(ivory, 0.466 + i * 0.057, 1.884 + i * 0.035, -0.497, 0.045, 0.377, 0.053, 0, 0, -0.31)
    }
    if (wizard) staff(weapon)
    if (hero === 'gunner') rifle(weapon)
  }
  const tails = [
    [-0.49, 0, -0.21],
    [-0.28, 0, -0.36],
    [0, 0, -0.407],
    [0.28, 0, -0.36],
    [0.49, 0, -0.21],
  ]
  const ends = [
    [-0.65, -1.006, -0.682],
    [-0.338, -1.176, -0.755],
    [0, -1.26, -0.845],
    [0.338, -1.176, -0.737],
    [0.653, -1.08, -0.72],
  ]
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
  for (let i = 0; i < 4; i++) {
    const p = tails[i],
      q = tails[i + 1],
      e = ends[i],
      f = ends[i + 1]
    cape.quad(p, q, f, e, tint(c, 0.68 + i * 0.092))
    cape.quad(
      ...[lerp(p, e, 0.875), lerp(q, f, 0.875), lerp(q, f, 0.917), lerp(p, e, 0.917)].map((a) => [
        a[0],
        a[1],
        a[2] - 0.009,
      ]),
      gold
    )
  }
  return { b, leg, weapon, off, cape }
}
function beast(kind) {
  const b = new Sculpt(),
    leg = new Sculpt(),
    arm = new Sculpt()
  if (kind === 'giant') {
    for (const [y, w] of [
      [0.88, 0.67],
      [1.28, 1.02],
      [1.55, 0.782],
      [2.044, 0.56],
    ])
      b.rock('#614854', 0, y, 0, w, 0.57, w * 0.74)
    b.rock('#362f42', 0, 1.93, 0.261, 0.5, 0.358, 0.33)
    b.gem('#ff902d', 0, 1.96, 0.585, 0.302, 0.119, 0.082)
    b.gem('#ffaa32', 0, 1.336, 0.72, 0.17, 0.253, 0.09)
    for (const i of signs) {
      b.rock('#744f47', i * 0.846, 1.59, 0, 0.516, 0.522, 0.548)
      b.gem('#ef7930', i * 0.97, 2.041, 0, 0.201, 0.568, 0.17, 0, 0, -i * 0.44)
    }
    leg.rock('#463e50', 0, -0.175, 0, 0.386, 0.477, 0.41)
    leg.rock('#a07359', 0, -0.43, 0.058, 0.425, 0.27, 0.46)
    arm.rock('#5c4757', 0, -0.205, 0, 0.317, 0.526, 0.343)
    arm.rock('#765258', 0, -0.605, 0.164, 0.404, 0.44, 0.397)
    arm.cyl('#ff7e29', 0, -0.458, 0.1, 0.355, 0.344, 0.089)
  } else {
    const fur = kind === 'wolf' ? '#676381' : '#713f34'
    b.rock(fur, 0, 0.672, -0.06, 0.47, 0.456, 0.749)
    b.rock(tint(fur, 1.25), 0, 0.865, 0.429, 0.459, 0.451, 0.425)
    b.rock('#e0b785', 0, 0.766, 0.725, 0.274, 0.204, 0.29)
    b.rock(ink, 0, 0.812, 0.946, 0.123, 0.1, 0.078)
    for (const i of signs) {
      b.gem(fur, i * 0.247, 1.175, 0.414, 0.139, 0.3, 0.135, 0, 0, -0.212 * i)
      b.gem('#ffbc3c', i * 0.207, 0.976, 0.764, 0.085, 0.055, 0.062, 0, 0, i * 0.31)
      if (kind === 'beast') b.gem(ivory, i * 0.21, 0.731, 0.88, 0.079, 0.218, 0.083, 0.34, 0, -i * 0.42)
      b.gem(tint(fur, 0.61), i * 0.331, 0.768, 0.242, 0.259, 0.388, 0.431)
    }
    b.gem(fur, 0, 0.834, -0.724, 0.112, 0.117, 0.444, 0.5)
    leg.cyl(tint(fur, 0.68), 0, -0.13, 0, 0.126, 0.092, 0.49, 5)
    leg.box(ink, 0, -0.355, 0.034, 0.187, 0.153, 0.249)
  }
  return { b, leg, arm }
}

export function figure(hero, side = 0) {
  const key = hero + side
  const animal = ['wolf', 'beast', 'giant'].includes(hero),
    giant = hero === 'giant'
  if (!formCache.has(key)) {
    const models = animal ? beast(hero) : pieces(hero, side)
    const parts = {}
    for (const [name, part] of Object.entries(models))
      if (part.pts.length) {
        const mesh = part.mesh()
        mesh.geometry.userData.shared = true
        parts[name] = mesh
      }
    formCache.set(key, parts)
  }
  const parts = formCache.get(key)
  const root = new T.Group(),
    body = add(root, new T.Group()),
    feet = []
  add(body, parts.b.clone())
  let clothPart, weapon, off
  if (animal) {
    for (const i of signs) {
      if (giant) feet.push(add(root, parts.leg.clone(), i * 0.413, 0.68, 0))
      else for (const j of signs) feet.push(add(root, parts.leg.clone(), i * 0.252, 0.43, i * j * 0.4))
    }
    if (giant) {
      weapon = add(body, parts.arm.clone(), 1.027, 1.611, 0.094)
      off = add(body, parts.arm.clone(), -1.027, 1.611, 0.094)
    }
  } else {
    for (const i of signs) feet.push(add(root, parts.leg.clone(), i * 0.208, 0.562, -i * 0.05))
    clothPart = add(body, parts.cape.clone(), 0, 1.474, 0)
    if (hero === 'gunner') weapon = add(body, parts.weapon.clone(), 0.02, 1.014, 0.567)
    else weapon = add(body, parts.weapon.clone(), 0.68, 0.95, 0.385)
    if (parts.off) off = add(body, parts.off.clone(), -0.676, 1.05, 0.554)
  }
  root.userData = { hero, side, body, feet, clothPart, weapon, off, animal, giant }
  return root
}

export function pose(node, t, state) {
  const { hero, body, feet, clothPart, weapon, off, animal, giant } = node.userData
  const moving = state.moving,
    swing = state.swing ? Math.sin((state.swing / 0.35) * Math.PI) : 0
  const s = moving ? Math.sin(t * (giant ? 5 : 12.4)) : 0,
    breath = Math.sin(t * 2.9)
  body.position.y = 0.021 * breath + 0.069 * Math.abs(s)
  body.rotation.x = (moving ? 0.089 : 0) + swing * 0.111 + (state.hurt > 0 ? -0.102 : 0)
  body.rotation.y = s * 0.067 - swing * 0.176
  feet.forEach((leg, i) => (leg.rotation.x = (i % 2 === 0 ? 1 : -1) * (0.03 + 0.66 * s)))
  if (giant) {
    weapon.rotation.x = s * 0.42 - swing * 1.62
    off.rotation.x = -s * 0.42 - swing * 1.62
  }
  if (animal) return
  clothPart.rotation.x = 0.048 * Math.sin(t * 3.6) + Math.abs(s) * 0.244 + (moving ? 0.271 : 0.023)
  if (hero === 'gunner') {
    weapon.rotation.y = -0.25 - swing * 0.914
    weapon.rotation.z = 0.18 - 0.11 * swing
    weapon.position.y = 1.02 + 0.264 * swing
  } else {
    weapon.rotation.z = (hero === 'ranger' ? -0.18 : -0.396) + swing * 0.369
    weapon.rotation.x = 0.18 + s * 0.115 + breath * 0.046 + (hero === 'warden' ? 1.69 : 0.527) * swing
    weapon.rotation.y = hero === 'ranger' ? -0.225 : -0.184
  }
  if (off) {
    off.rotation.y = -0.14 + swing * 0.202
    off.rotation.x = -0.12 + s * 0.084
  }
}
