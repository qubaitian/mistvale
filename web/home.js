import * as T from 'three'
import { Sculpt, add, tau, tint, dispose, group } from './sculpt.js'
import { figure, pose } from './figures.js'
import { pine, tree, keep, mill, banner, house, stones, turf, mushroom, fence, bridge } from './props.js'
import { random, mix } from '../core/rules.js'
import { daylight, sky, contact } from './light.js'

function horizon(scene, r) {
  const b = new Sculpt()
  for (let i = 0; i < 42; i++) {
    const x = (r() - 0.5) * 153,
      z = -44 - r() * 43,
      h = 8 + r() * 12
    const peak = [x - 2 + r() * 4, h - 9, z]
    const count = 7
    const ring = Array.from({ length: count }, (_, k) => [
      x + Math.cos((k * tau) / count) * (6 + r() * 8),
      -10,
      z + Math.sin((k * tau) / count) * (6 + 6 * r()),
    ])
    for (let j = 0; j < count; j++) {
      const p = ring[j],
        q = ring[(j + 1) % count]
      const part = (a, k) => a.map((n, i) => mix(peak[i], n, k))
      const k = 0.17 + 0.12 * r()
      b.tri(peak, p, q, ['#628895', '#6c94a2', '#517482', '#72949a'][i % 4])
      b.tri([peak[0], peak[1] + 0.063, peak[2]], part(p, k), part(q, k + 0.052), '#e0eff1')
    }
  }
  for (let i = 0; i < 32; i++) {
    const x = (r() - 0.5) * 95,
      z = -26 - r() * 24
    b.rock('#508276', x, -6, z, r() * 7 + 4, r() * 5 + 3, r() * 7 + 5, 0.04, r())
    for (let j = 0; j < 6; j++) pine(b, x + r() * 6, -2.2 + r() * 2, z, 1.8 + r() * 3, r, 0, false)
  }
  for (let i = 0; i < 12; i++) {
    const x = (r() - 0.5) * 80,
      y = r() * 4 + 5.13,
      z = -39 - r() * 27
    b.rock('#ffedd2', x, y, z, 5 + r() * 7, 0.43 + r() * 0.53, 1.52)
    b.rock('#fffbec', x - 2, y + 0.561, z, 2.45, 1.174, 1.534)
  }
  add(scene, b.mesh(undefined, false))
}
function river(z) {
  return -1 + Math.sin(z * 0.419 + 0.82) * 2.276
}
function valley(scene, r) {
  const b = new Sculpt(),
    water = new Sculpt()
  const y = -3.46
  b.box('#79ab51', 0, y - 0.674, -16, 80, 1.1, 41)
  for (let i = -54; i < 12; i++) {
    const a = i * 0.637,
      z = a + 0.637,
      x = river(a),
      u = river(z)
    const edge = [-1, 1].map((k) => [x + 1.78 * k, y - 0.021, a])
    const next = [-1, 1].map((k) => [u + 1.78 * k, y - 0.021, z])
    water.quad(edge[0], edge[1], next[1], next[0], tint('#27b9b8', 0.85 + r() * 0.12))
    for (const k of [-1, 1]) {
      b.beam('#f2d58a', [x + k * 1.81, y - 0.126, a], [u + k * 1.81, y - 0.126, z], 0.32, 0.29)
      if (r() < 0.33) stones(b, x + 2.06 * k, y, a, 0.31 + r() * 0.295, r)
    }
    water.box('#c1fefe', x + r() * 2.8 - 1.4, y + 0.004, a, r() * 0.57 + 0.07, 0.012, 0.055)
  }
  bridge(b, river(-8.7), y + 0.035, -8.7, 0.64)
  b.rock('#738675', 1.126, -4.14, -20.5, 7.62, 3.94, 5.08, 0.03)
  b.rock('#83a845', 0.884, -2.023, -20.21, 6.347, 2.173, 4.142)
  keep(b, 1.05, -0.152, -20.7, 0.91)
  for (let i = 0; i < 17; i++) {
    const x = r() * 10 - 4
    b.rock('#879080', x, -2.6, -16 - r() * 1.476, 1.01, 1.143 + r() * 1.14, 1.46, 0.07, r())
    if (i % 2 === 0) pine(b, x, -2.43, -15.38, 0.76 + r() * 1.76, r)
  }
  for (let i = 0; i < 400; i++) {
    const x = (r() - 0.5) * 46,
      z = -r() * 28 - 1
    if (Math.abs(x - river(z)) < 2.6 || Math.abs(z + 8.7) < 1.171 || (x > 1 && x < 10 && z > -16 && z < -10))
      continue
    const h = 0.8 + r() * 2.65
    if (i % 14 === 0) tree(b, x, y, z, h, r, i % 28 === 0)
    else pine(b, x, y - 0.16, z, h, r, i % 4, i % 3 === 0)
  }
  for (const [x, z, s] of [
    [4.57, -11.55, 0.7],
    [5.89, -13.1, 0.61],
    [3.58, -14.05, 0.89],
    [-5, -6.23, 0.8],
    [-6, -8.95, 0.71],
  ])
    house(b, x, y - 0.1, z, s)
  b.rock('#7ca954', 8, -3.55, -12, 4.53, 1.81, 4.21)
  const sails = mill(scene, 8.116, -1.94, -12, 1.038)
  for (let k = 0; k < 24; k++) {
    const x = 10 + r() * 11,
      z = -4 - r() * 16
    pine(b, x, -1.275, z, 1 + r() * 5, r, k % 3)
  }
  add(scene, b.mesh())
  add(scene, water.mesh(undefined, false))
  return sails
}

function hill(scene, r) {
  const b = new Sculpt()
  const height = (x, z) =>
    Math.min(
      0.017,
      0.05 - 0.051 * ((x - 2) ** 2 + (z - 1.23) ** 2) + 0.046 * Math.sin(x * 1.485) + 0.043 * Math.cos(2 * z)
    )
  const points = []
  for (let i = 0; i < 18; i++) {
    points[i] = []
    for (let j = 0; j < 30; j++) {
      const x = (j - 12) * 0.522 + r() * 0.203,
        z = i * 0.56 - 1.54 + r() * 0.131
      points[i].push([x, height(x, z) - 0.024, z])
    }
  }
  for (let i = 0; i < 17; i++)
    for (let j = 0; j < 29; j++) {
      const a = points[i][j],
        p = points[i][j + 1],
        q = points[i + 1][j],
        u = points[i + 1][j + 1]
      const col = () => tint(j < 12 ? '#427844' : j > 21 ? '#659234' : '#8bb739', 0.91 + r() * 0.164)
      b.tri(a, p, q, col()).tri(q, p, u, col())
    }
  for (let j = 1; j < 30; j++) {
    const a = points[0][j],
      p = points[0][j - 1]
    b.quad(a, p, [p[0], -5, p[2]], [a[0], -5, a[2]], '#836344')
  }
  for (let i = 0; i < 1350; i++) {
    const x = r() * 11 - 4.26,
      z = r() * 6 - 1.313,
      dist = Math.hypot(x - 2.066, z - 1.5)
    if (dist < 0.85) continue
    const s = (0.068 + r() ** 2 * 0.294) * (0.72 + Math.min(dist, 2) * 0.09)
    turf(b, x, height(x, z) - 0.025, z, s, r, r() < 0.106)
  }
  for (const [x, z, s] of [
    [-0.24, 0.697, 0.463],
    [0.05, 0.118, 0.34],
    [0.86, -0.39, 0.255],
    [3.65, 2.03, 0.561],
    [4.058, 1.431, 0.39],
    [2.95, -0.214, 0.36],
    [0.562, 3.14, 0.364],
    [4.313, 3.157, 0.957],
    [-1.31, 1, 0.974],
  ])
    stones(b, x, height(x, z), z, s, r)
  for (const [x, z, s] of [
    [0.32, 1.24, 0.27],
    [0.139, 1.392, 0.176],
    [3.25, 2.501, 0.37],
    [3.509, 2.567, 0.23],
    [3.02, -0.217, 0.215],
  ])
    mushroom(b, x, height(x, z), z, s)
  for (let i = 0; i < 36; i++) {
    const x = r() * 6.4 - 1.19,
      z = r() * 3 - 0.5
    if (Math.hypot(x - 2, z - 1.21) > 0.78)
      b.rock('#c8bc82', x, height(x, z), z, 0.117 + r() * 0.13, 0.036, 0.089, r() * 0.1, r())
  }
  for (const [x, z, h] of [
    [-4, -1, 7.4],
    [-3.1, -2, 5.12],
    [-6, 1, 9],
    [5.85, -1.44, 5.54],
    [6.781, -0.17, 6.44],
    [5.253, -2.73, 4.236],
    [-2.23, -2.44, 2.76],
  ])
    pine(b, x, -1.95, z, h, r, 1)
  fence(b, [-1.78, -0.57, -1.36], [-0.26, -0.57, -1.16], 2)
  add(scene, b.mesh())
}

export function homeScene() {
  const scene = new T.Scene(),
    r = random(12693)
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 160)
  scene.fog = new T.FogExp2('#eff9ff', 0.0105)
  const far = new T.Scene()
  far.fog = new T.FogExp2('#c2e8fa', 0.022)
  const farCamera = camera.clone()
  const layers = new T.WebGLRenderTarget(4, 4, { type: T.UnsignedByteType })
  const base = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const soft = new T.ShaderMaterial({
    uniforms: { map: { value: layers.texture }, stepSize: { value: new T.Vector2() } },
    vertexShader: 'varying vec2 coord; void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D map;uniform vec2 stepSize;varying vec2 coord;
    void main(){
      vec3 c=texture2D(map,coord).rgb*4.;
      for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
        c+=texture2D(map,coord+vec2(float(x),float(y))*stepSize).rgb;
      }
      c/=13.;
      c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.27);
      c+=vec3(.16,.095,.034)*max(0.,1.-distance(coord,vec2(.33,.99))*1.78);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  })
  add(base, new T.Mesh(new T.PlaneGeometry(2, 2), soft))
  function render(r) {
    const w = Math.floor(innerWidth * 0.78),
      h = Math.floor(innerHeight * 0.78)
    if (layers.width !== w || layers.height !== h) {
      layers.setSize(w, h)
      soft.uniforms.stepSize.value.set(1.09 / w, 1.09 / h)
    }
    r.setRenderTarget(layers)
    r.render(far, farCamera)
    r.setRenderTarget(null)
    r.render(base, flat)
    r.autoClear = false
    r.clearDepth()
    r.render(scene, camera)
    r.autoClear = true
  }
  sky(far)
  daylight(far, { center: [1, 0, -14], span: 21 })
  daylight(scene, { center: [1, 0, -3], span: 13 })
  horizon(far, r)
  const sails = valley(far, r)
  hill(scene, r)
  const poles = [group(scene), group(scene)]
  const flags = poles.map((g, i) => banner(g, 3.186, -0.128, 0.235, i, 1.07))
  contact(scene, 1.988, 0.012, 1.45, 1.119, 0.47)
  const motes = new Sculpt()
  for (let i = 0; i < 50; i++)
    motes.gem('#fff299', r() * 14 - 6, r() * 6 - 2, r() * 7 - 4, r() * 0.022 + 0.011)
  const dust = add(scene, motes.mesh(undefined, false))
  const birds = new Sculpt()
  for (let i = 0; i < 12; i++) {
    const x = 0.2 + r() * 8,
      y = 2.7 + r() * 1.72,
      z = -15 - r() * 8
    const size = r() * 0.08 + 0.084
    for (const s of [-1, 1])
      birds.tri([x, y, z], [x + s * size, y + 0.47 * size, z], [x, y, z + 0.147], 0x243740)
  }
  const flock = add(scene, birds.mesh(undefined, false))
  let hero,
    model,
    side,
    angle = 0,
    tilt = 0,
    aim = 0
  function select(key, team = 0) {
    if (hero === key && side === team) return
    if (model) scene.remove(model)
    hero = key
    side = team
    model = add(scene, figure(key, team), 2.026, 0.006, 1.47, 1.192, -0.54)
  }
  select('warden')
  return {
    scene,
    camera,
    render,
    select,
    dispose: () => {
      dispose(scene)
      dispose(far)
      dispose(base)
      layers.dispose()
    },
    pointer: (x) => (aim = x),
    update(t, dt, w, h) {
      const ratio = w / h,
        vertical = ratio < 0.94
      camera.aspect = ratio
      camera.fov = vertical ? 45 : ratio < 1.4 ? 36 : 32
      camera.updateProjectionMatrix()
      tilt = mix(tilt, aim, 1 - Math.exp(-dt * 2.5))
      angle = mix(angle, Math.sin(t * 0.615) * 0.061, 1 - Math.exp(-dt * 4))
      const center = vertical ? 1.877 : 2.026 - ratio * 1.197
      camera.position.set(center + tilt * 0.25, vertical ? 4.9 : 4.118, vertical ? 10.45 : 11.5)
      camera.lookAt(center + tilt * 0.062, vertical ? 0.476 : 1.648, 0)
      farCamera.copy(camera)
      farCamera.lookAt(center + tilt * 0.05, vertical ? 1.4 : 2.42, 0)
      model.rotation.y = -0.549 + angle - 0.1 * tilt
      pose(model, t, {})
      poles[0].visible = side === 0
      poles[1].visible = side === 1
      flags[side](t)
      sails.rotation.z = t * 0.444
      dust.position.set(0.431 * Math.sin(t * 0.54), 0.31 * Math.cos(t * 0.41), 0.311 * Math.sin(0.35 * t))
      flock.position.set(1.516 * Math.sin(0.15 * t), 0.15 * Math.cos(t * 0.515), 0)
    },
  }
}
