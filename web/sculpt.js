import * as T from 'three'

export const paint = new T.MeshStandardMaterial({
  vertexColors: true,
  flatShading: true,
  roughness: 0.88,
  side: T.DoubleSide,
})
export const basic = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
export const tint = (color, gain) => new T.Color(color).multiplyScalar(gain)
export const tau = Math.PI * 2
const cache = new Map()
const unit = (id, build) => {
  if (!cache.has(id)) {
    let g = build()
    if (g.index) g = g.toNonIndexed()
    cache.set(id, g.attributes.position.array)
    g.dispose()
  }
  return cache.get(id)
}
const cube = unit('box', () => new T.BoxGeometry())
const faceted = unit('dodeca', () => new T.DodecahedronGeometry())
const ico = unit('ico', () => new T.IcosahedronGeometry())
const up = new T.Vector3(0, 1, 0)
const M = new T.Matrix4(),
  Q = new T.Quaternion(),
  E = new T.Euler(),
  P = new T.Vector3(),
  V = new T.Vector3(),
  C = new T.Color()

// Each rigid part shares one geometry and one material.
export class Sculpt {
  constructor() {
    this.pts = []
    this.rgb = []
  }
  tri(a, b, c, col) {
    this.pts.push(...a, ...b, ...c)
    C.set(col)
    for (let i = 0; i < 3; i++) this.rgb.push(C.r, C.g, C.b)
    return this
  }
  quad(a, b, c, d, col) {
    return this.tri(a, b, c, col).tri(a, c, d, col)
  }
  part(data, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    const rot = rx.isQuaternion ? rx : Q.setFromEuler(E.set(rx, ry, rz, 'YXZ'))
    const e = M.compose(P.set(x, y, z), rot, V.set(w, h, d)).elements
    C.set(color)
    for (let i = 0; i < data.length; i += 3) {
      const a = data[i],
        b = data[i + 1],
        c = data[i + 2]
      this.pts.push(
        e[0] * a + e[4] * b + e[8] * c + x,
        e[1] * a + e[5] * b + e[9] * c + y,
        e[2] * a + e[6] * b + e[10] * c + z
      )
      this.rgb.push(C.r, C.g, C.b)
    }
    return this
  }
  box(c, x, y, z, w, h, d, rx, ry, rz) {
    return this.part(cube, c, x, y, z, w, h, d, rx, ry, rz)
  }
  rock(c, x, y, z, w, h = w, d = w, rx, ry, rz) {
    return this.part(faceted, c, x, y, z, w, h, d, rx, ry, rz)
  }
  gem(c, x, y, z, w, h = w, d = w, rx, ry, rz) {
    return this.part(ico, c, x, y, z, w, h, d, rx, ry, rz)
  }
  cyl(c, x, y, z, top, bottom, h, n = 8, rx, ry, rz) {
    const ratio = bottom > 0 ? Math.round((top / bottom) * 1000) / 1000 : 1
    const data = unit('c' + n + '/' + ratio, () => new T.CylinderGeometry(ratio, 1, 1, n))
    return this.part(data, c, x, y, z, bottom, h, bottom, rx, ry, rz)
  }
  beam(c, a, b, w, d = w, round = false) {
    const diff = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const length = diff.length()
    const q = Q.setFromUnitVectors(up, diff.normalize())
    return this.part(
      round ? unit('rod', () => new T.CylinderGeometry(1, 1, 1, 7)) : cube,
      c,
      (a[0] + b[0]) * 0.5,
      (a[1] + b[1]) * 0.5,
      (a[2] + b[2]) * 0.5,
      w,
      length,
      d,
      q
    )
  }
  plate(c, x, y, z, points, depth = 0.04, ridge = 0.015) {
    const center = [x, y, z + ridge]
    for (let i = 0; i < points.length; i++) {
      const a = points[i],
        b = points[(i + 1) % points.length]
      const p = [x + a[0], y + a[1], z],
        q = [x + b[0], y + b[1], z]
      const r = [p[0], p[1], z - depth],
        s = [q[0], q[1], z - depth]
      this.tri(center, p, q, c)
        .quad(p, q, s, r, c)
        .tri([x, y, z - depth], s, r, c)
    }
    return this
  }
  mesh(material = paint, cast = true) {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.pts, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3))
    geometry.computeVertexNormals()
    const result = new T.Mesh(geometry, material)
    result.castShadow = cast
    result.receiveShadow = true
    return result
  }
}
export function add(parent, child, x = 0, y = 0, z = 0, scale = 1, ry = 0) {
  child.position.set(x, y, z)
  child.scale.setScalar(scale)
  child.rotation.y = ry
  parent.add(child)
  return child
}
export function group(parent, ...args) {
  return add(parent, new T.Group(), ...args)
}
export function star(b, c, x, y, z, s) {
  const shape = []
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      k = i % 2 ? 0.32 : 1
    shape.push([Math.sin(a) * k * s * 0.69, Math.cos(a) * k * s])
  }
  b.plate(c, x, y, z, shape, 0.012, 0.018)
}
export function dispose(root) {
  const seen = new Set()
  root.traverse((obj) => {
    if (obj.isLight) obj.dispose()
    if (obj.geometry && !obj.geometry.userData.shared && !seen.has(obj.geometry)) {
      obj.geometry.dispose()
      seen.add(obj.geometry)
    }
    if (
      obj.material &&
      obj.material !== paint &&
      obj.material !== basic &&
      !obj.material.userData.shared &&
      !seen.has(obj.material)
    ) {
      obj.material.map?.dispose()
      obj.material.dispose()
      seen.add(obj.material)
    }
  })
}
