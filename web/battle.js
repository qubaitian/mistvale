import * as T from 'three'
import { figure, pose } from './figures.js'
import { add, Sculpt, star, tau, dispose } from './sculpt.js'
import { cart } from './props.js'
import { mix, clamp } from '../core/rules.js'
import { riverX, COLS, ROWS } from '../core/world.js'
import { daylight } from './light.js'
import { terrain } from './terrain.js'

const colors = ['#49baff', '#ff6752', '#f1b146', '#5ee79a']
const sky = [0x69d6ff, 0xff6241, 0xffc63b, 0x74ffbc]
function disk(r1, r2, color, opacity = 1, arc = tau) {
  const material = new T.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const ring = new T.Mesh(new T.RingGeometry(r1, r2, 60, 1, 0, arc), material)
  ring.rotation.x = -Math.PI * 0.5
  return ring
}
function sign(side) {
  const b = new Sculpt()
  b.cyl('#784932', 0, 1.17, 0, 0.037, 0.055, 2.32)
  b.gem('#ffcd60', 0, 2.406, 0, 0.103, 0.188, 0.108)
  const color = side < 0 ? '#d9ae57' : side ? '#e34930' : '#1760c6'
  b.plate(
    color,
    0.42,
    1.951,
    0,
    [
      [-0.42, 0.273],
      [0.581, 0.276],
      [0.36, 0],
      [0.581, -0.273],
      [-0.42, -0.269],
    ],
    0.025
  )
  star(b, '#ffefaf', 0.361, 1.961, 0.034, 0.201)
  return b.mesh()
}
function objective(scene, q, side) {
  const obj = add(scene, new T.Group()),
    escort = q.type === 'escort'
  const radius = escort ? 4.93 : q.type === 'capture' ? 4 : q.id === 'altar' ? 3.6 : 6.64
  const color = sky[side === -1 ? 2 : side]
  add(obj, disk(radius - 0.082, radius, color, 0.84), 0, 0.055, 0)
  add(obj, disk(0, radius, color, 0.078), 0, 0.051, 0)
  for (let i = 0; i < 8; i++) {
    const ring = add(obj, disk(radius - 0.21, radius - 0.135, color, 0.9, 0.219), 0, 0.06, 0)
    ring.rotation.z = (tau * i) / 8
  }
  if (escort) add(obj, cart(q.side), 0, 0.061, 0, 1, q.side ? Math.PI * -0.5 : Math.PI * 0.5)
  else if (q.type === 'capture') add(obj, sign(q.owner), -1.14, 0.068, -1)
  else if (q.id === 'altar') {
    const b = new Sculpt()
    b.cyl('#e5c79a', 0, 0.253, 0, 0.974, 1.15, 0.554)
    b.cyl('#7c5548', 0, 0.713, 0, 0.481, 0.84, 0.749)
    b.cyl('#ffbf3a', 0, 1.184, 0, 0.785, 0.42, 0.361)
    b.gem('#ff872a', 0, 1.917, 0, 0.64, 0.823, 0.62)
    b.gem('#ffdb36', 0.17, 2.41, 0, 0.351, 0.85, 0.318)
    add(obj, b.mesh())
  }
  obj.userData.side = side
  return obj
}
function overhead(ctx, x, y, width, frac, color, extra) {
  ctx.fillStyle = '#111b27df'
  ctx.fillRect(Math.round(x - width * 0.5) - 1, Math.round(y) - 1, width + 2, extra ? 8 : 6)
  ctx.fillStyle = color
  ctx.fillRect(
    Math.round(x - width * 0.5),
    Math.round(y),
    Math.round(width * clamp(frac, 0, 1)),
    extra ? 6 : 4
  )
}
function caption(c, x, y, text, color, size = 12) {
  c.save()
  c.font = 'bold ' + size + 'px "PingFang SC","Microsoft Yahei",sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = color
  c.strokeStyle = '#081723c9'
  c.lineWidth = 3
  c.lineJoin = 'round'
  c.strokeText(text, x, y)
  c.fillText(text, x, y)
  c.restore()
}
const tmp = new T.Object3D()
export function battlefield(w, labels, fxSound) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.5, 110)
  scene.background = new T.Color(0x91b099)
  scene.fog = new T.Fog(0xb6cbbc, 50, 85)
  const sun = daylight(scene, { span: 27, play: true })
  const ground = terrain(scene, w)
  const ctx = labels.getContext('2d')
  const mist = document.createElement('canvas')
  mist.width = COLS
  mist.height = ROWS
  const mctx = mist.getContext('2d')
  let lastFog = ''
  const characters = new Map(),
    sites = new Map(),
    effects = []
  const material = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.24,
    color: 0x031415,
    depthWrite: false,
  })
  const shadows = add(scene, new T.InstancedMesh(new T.CircleGeometry(1, 12), material, 150))
  shadows.frustumCulled = false
  const self = add(scene, disk(0.895, 1.01, 0xfff284), 0, 0.122, 0)
  const selfHalo = add(scene, disk(0.69, 0.895, 0xffe266, 0.23), 0, 0.117, 0)
  const click = add(scene, disk(0.41, 0.5, 0xffeb88, 0.93), 0, 0.11, 0)
  const shrine = new T.Group(),
    object = new Sculpt()
  object.gem('#ffb82b', 0, 1.637, 0, 0.761, 1.45, 0.69).cyl('#7e6f5e', 0, 0.33, 0, 0.92, 1.29, 0.665)
  add(shrine, object.mesh())
  add(shrine, disk(1.6, 1.72, 0xffdc65), 0, 0.136, 0)
  add(scene, shrine)
  let clock = 0,
    clicked = -2,
    highEvent = 0
  let focusX = 0,
    focusZ = 0,
    started = false,
    tracked,
    viewSize = 23,
    aspect = 1
  let width = 1,
    height = 1,
    dpr = 1,
    pixels = 1
  const tilt = 0.7863
  const screen = (x, z, h = 0) => [
    width / 2 + (x - focusX) * pixels,
    height / 2 + (z - focusZ) * pixels * tilt - h * pixels * Math.sqrt(1 - tilt * tilt),
  ]
  function unproject(x, y) {
    return { x: focusX + (x - width / 2) / pixels, z: focusZ + (y - height / 2) / pixels / tilt }
  }
  function redrawCharacter(h, me, allied, dt, shadowIndex) {
    const mine = h.id === me.id,
      isHero = !!h.hero
    const scale = mine ? 0.958 : h.kind === 'giant' ? 1.84 : isHero ? 0.787 : h.kind === 'wolf' ? 0.921 : 1.09
    const kind = h.hero || h.kind
    let obj = characters.get(h.id)
    if (!obj || obj.userData.hero !== kind) {
      if (obj) scene.remove(obj)
      obj = add(scene, figure(kind, h.side), h.x, 0.048, h.z, scale)
      characters.set(h.id, obj)
    }
    const p = obj.position,
      k = mine ? 1 : 1 - Math.exp(-dt * 24)
    p.x = mix(p.x, h.x, k)
    p.z = mix(p.z, h.z, k)
    p.y =
      w.bridges.some((z) => Math.abs(p.z - z) < 2.75) && Math.abs(p.x - riverX(w, p.z)) < 3.93 ? 0.157 : 0.033
    const [sx, sy] = screen(p.x, p.z)
    obj.visible = h.hp > 0 && sx > -190 && sy > -210 && sx < width + 190 && sy < height + 210
    if (!obj.visible) return shadowIndex
    const delta = Math.atan2(h.dx, h.dz) - obj.rotation.y
    obj.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 22))
    pose(obj, clock + h.id * 1.451, h)
    tmp.position.set(p.x, p.y + 0.008, p.z)
    tmp.rotation.x = -Math.PI / 2
    tmp.scale.set(scale * 0.74, scale * 0.57, 1)
    tmp.updateMatrix()
    shadows.setMatrixAt(shadowIndex++, tmp.matrix)
    const friend = h.side === me.side || (allied && isHero)
    const tint = mine ? '#ffed84' : friend ? '#79d6ff' : isHero ? '#ff6250' : '#ffc161'
    if (mine) {
      self.visible = selfHalo.visible = true
      self.position.set(p.x, p.y + 0.024, p.z)
      selfHalo.position.set(p.x, p.y + 0.014, p.z)
      self.scale.setScalar(1 + Math.sin(clock * 4) * 0.036)
    }
    if (h.shield > 0 || h.grace > 0 || h.haste > 0) {
      ctx.save()
      ctx.strokeStyle = h.haste > 0 ? '#bcff7d' : '#99ffff'
      ctx.lineWidth = 2
      ctx.globalAlpha = 0.73
      ctx.beginPath()
      ctx.ellipse(sx, sy, scale * pixels, scale * pixels * tilt, 0, 0, tau)
      ctx.stroke()
      ctx.restore()
    }
    let ay = sy - scale * (isHero || h.kind === 'giant' ? 2.24 : 1.135) * pixels - 5
    if (mine || isHero || h.hp < h.max || h.kind === 'giant') {
      overhead(
        ctx,
        sx,
        ay,
        mine ? 62 : h.kind === 'giant' ? 84 : isHero ? 37 : 28,
        h.hp / h.max,
        mine ? '#9fff98' : tint,
        mine
      )
      if (mine) {
        ctx.fillStyle = '#ffdf4d'
        ctx.lineWidth = 2.5
        ctx.strokeStyle = '#443116'
        const bob = Math.sin(clock * 4) * 2
        ctx.beginPath()
        ctx.moveTo(sx - 10, ay - 19 + bob)
        ctx.lineTo(sx, ay - 7 + bob)
        ctx.lineTo(sx + 10, ay - 19 + bob)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
      } else if (h.human || h.kind === 'giant') caption(ctx, sx, ay - 11, h.human ? h.name : '岩冠巨像', tint)
    }
    return shadowIndex
  }

  function drawEffect(e, age, me) {
    const [x, y] = screen(e.x, e.z, 1)
    const c = ctx,
      pix = pixels
    const hue = colors[e.side] || '#ffc15a'
    const max = e.kind === 'hit' || e.kind === 'heal' ? 0.77 : 0.46
    const f = clamp(age / max, 0, 1)
    if (f >= 1 || x < -800 || y < -800 || x > width + 800 || y > height + 800) return
    c.save()
    c.globalAlpha = 1 - f * f
    if (e.kind === 'hit' || e.kind === 'heal') {
      if (e.kind === 'heal' || e.who === me.id || e.from === me.id)
        caption(
          c,
          x + Math.sin(e.id) * 20,
          y - (0.85 + f) * pix,
          (e.kind === 'heal' ? '+' : '−') + e.amount,
          e.kind === 'heal' ? '#93ff9f' : e.who === me.id ? '#ffa182' : '#fff3c1',
          14
        )
    } else if (e.sx != null) {
      const [ax, ay] = screen(e.sx, e.sz, 1.29)
      const end = e.kind === 'beam' || e.kind === 'dash' ? 1 : Math.min(1, f * 1.82)
      const start = e.kind === 'beam' || e.kind === 'dash' ? 0 : Math.max(0, end - 0.198)
      const color =
        e.kind === 'gunner' || e.kind === 'beam' ? '#ffd266' : e.kind === 'oracle' ? '#ffaafa' : hue
      c.globalAlpha = Math.max(0, 1 - 1.62 * f)
      c.strokeStyle = color
      c.lineWidth = e.kind === 'beam' ? 5 : 2.6
      c.beginPath()
      c.moveTo(mix(ax, x, start), mix(ay, y, start))
      c.lineTo(mix(ax, x, end), mix(ay, y, end))
      c.stroke()
      c.strokeStyle = '#fffadb'
      c.lineWidth = 1.3
      c.stroke()
      if (e.kind === 'gunner' || e.kind === 'beam') {
        c.fillStyle = '#ffffae'
        c.beginPath()
        c.arc(ax, ay, 5 * (1 - f), 0, tau)
        c.fill()
      }
    } else {
      const small = e.kind === 'cut',
        r = (small ? 1.4 : e.r || 1.12) * pix
      const col =
        e.kind === 'bloom'
          ? '#85ffbe'
          : e.kind === 'quake'
            ? '#ffb049'
            : e.kind === 'sweep' || small
              ? '#fff2ae'
              : hue
      const a = small ? Math.atan2(e.dz, e.dx) : 0
      c.translate(x, y + (small ? 0 : 0.49 * pix))
      c.scale(1, tilt)
      if (e.kind === 'rain') {
        c.strokeStyle = '#faffd4'
        c.lineWidth = 1.9
        for (let i = 0; i < 21; i++) {
          const u = Math.cos(i * 2.4) * r * Math.sqrt(i / 21),
            v = Math.sin(i * 2.4) * r * Math.sqrt(i / 21)
          c.beginPath()
          c.moveTo(u + (1 - f) * 0.53 * r, v - r * 2 * (1 - f))
          c.lineTo(u + (1 - f) * 0.44 * r, v - r * 1.6 * (1 - f))
          c.stroke()
        }
      }
      c.strokeStyle = col
      c.lineWidth = (small ? 4 : 5) * (1 - f) + 0.3
      c.beginPath()
      c.arc(0, 0, r * (0.34 + 0.66 * (1 - (1 - f) ** 3)), a - (small ? 1.12 : 0.13), a + (small ? 0.67 : tau))
      c.stroke()
      if (!small) {
        c.globalAlpha = 0.117 * (1 - f)
        c.fillStyle = col
        c.fill()
        c.globalAlpha = 0.87 * (1 - f)
        for (let i = 0; i < 10; i++) {
          const a = (tau * i) / 10,
            dr = (0.31 + 0.687 * f) * r
          c.fillRect(Math.cos(a) * dr, Math.sin(a) * dr - Math.sin(f * Math.PI) * 18, 4, 5)
        }
      }
    }
    c.restore()
  }

  function drawQuests(frame, me, dt) {
    const valid = new Set()
    for (const q of frame.quests) {
      if (!q.active) continue
      const side = q.type === 'capture' ? q.owner : q.side
      let node = sites.get(q.id)
      if (!node || node.userData.side !== side) {
        if (node) {
          scene.remove(node)
          dispose(node)
        }
        node = objective(scene, q, side)
        sites.set(q.id, node)
      }
      valid.add(q.id)
      node.position.set(q.x, q.type === 'escort' ? 0.09 : 0.038, q.z)
      const [x, y] = screen(q.x, q.z, q.type === 'escort' ? 3.4 : 4.55)
      if (x < 18 || x > width - 18 || y < -20 || y > height - 45) continue
      const color = colors[side < 0 ? 2 : side]
      const title = q.name + (q.request ? ' · 求援' : '')
      const bw = title.length * 13 + 22
      let sy = y - 8
      for (let pass = 0; pass < 3; pass++) {
        let clash = false
        for (const h of frame.heroes) {
          if (h.hp <= 0) continue
          const [a, b] = screen(h.x, h.z)
          const top = b - (h.id === me.id ? 2.25 : 1.78) * pixels - 6
          if (Math.abs(a - x) < bw * 0.5 + 22 && Math.abs(sy - top) < 22) clash = true
        }
        if (!clash) break
        sy -= 25
      }
      ctx.fillStyle = '#071c24bd'
      ctx.beginPath()
      ctx.roundRect(x - bw / 2, sy - 12, bw, 24, 5)
      ctx.fill()
      caption(ctx, x, sy - 1, title, '#fff6d6', 12)
      overhead(
        ctx,
        x,
        sy + 9,
        bw - 6,
        q.type === 'escort' ? q.hp / q.max : Math.abs(q.progress),
        color,
        false
      )
    }
    for (const [id, node] of sites)
      if (!valid.has(id)) {
        scene.remove(node)
        dispose(node)
        sites.delete(id)
      }
    shrine.visible = !!frame.shrine
    if (frame.shrine) {
      shrine.position.set(frame.shrine.x, 0.068, frame.shrine.z)
      shrine.rotation.y += dt
      const [x, y] = screen(shrine.position.x, shrine.position.z, 3.8)
      caption(ctx, x, y, '失落圣坛', '#ffe78e')
    }
    const target = frame.quests.find((q) => q.id === tracked && q.active)
    if (target) {
      const [x, y] = screen(target.x, target.z)
      const r = Math.max(
        Math.abs(x - width / 2) / (0.46 * width),
        Math.abs(y - height / 2) / (0.353 * height)
      )
      if (r > 1) {
        const a = Math.atan2(y - height / 2, x - width / 2)
        const u = (x - width / 2) / r + width / 2,
          v = (y - height / 2) / r + height / 2
        ctx.save()
        ctx.translate(u, v)
        ctx.rotate(a)
        ctx.beginPath()
        ctx.moveTo(14, 0)
        ctx.lineTo(-6, -9)
        ctx.lineTo(-2, 0)
        ctx.lineTo(-6, 9)
        ctx.closePath()
        ctx.fillStyle = '#ffdc71'
        ctx.strokeStyle = '#604000'
        ctx.fill()
        ctx.stroke()
        ctx.restore()
        caption(ctx, u, v - 17, target.name, '#fff1b5')
      }
    }
  }
  return {
    world: w,
    scene,
    camera,
    unproject,
    screen,
    track: (id) => (tracked = id),
    marker(x, z) {
      click.position.set(x, 0.254, z)
      clicked = clock
    },
    zoom(d) {
      viewSize = clamp(viewSize + d, 15, 37)
    },
    render(r) {
      r.render(scene, camera)
    },
    dispose() {
      ground.dispose()
      dispose(scene)
      shadows.dispose()
    },
    update(t, dt, W, H, frame, me) {
      if (!frame) return
      clock = t
      if (width !== W || height !== H || dpr !== raster()) {
        dpr = raster()
        width = W
        height = H
        labels.width = W * dpr
        labels.height = H * dpr
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      }
      ctx.clearRect(0, 0, W, H)
      aspect = W / H
      const size = viewSize * Math.max(1, 0.87 / aspect)
      const half = size * 0.5,
        hw = half * aspect
      pixels = H / size
      const blend = started ? 1 - Math.exp(-dt * 12.8) : 1
      focusX = mix(focusX, me.x, blend)
      focusZ = mix(focusZ, me.z - size * 0.016, blend)
      camera.left = -hw
      camera.right = hw
      camera.top = half
      camera.bottom = -half
      camera.position.set(focusX, 28, focusZ + 22)
      camera.lookAt(focusX, 0, focusZ)
      camera.updateProjectionMatrix()
      if (!started || Math.hypot(focusX - sun.target.position.x, focusZ - sun.target.position.z) > 5) {
        sun.target.position.set(focusX, 0, focusZ)
        sun.position.set(focusX - 24, 32, focusZ + 15)
      }
      started = true
      ground.update(t, me)
      if (frame.fog !== lastFog) {
        mctx.clearRect(0, 0, COLS, ROWS)
        for (let i = 0; i < frame.fog.length; i++) {
          if (frame.fog[i] === '2') continue
          mctx.fillStyle = frame.fog[i] === '1' ? 'rgba(20,44,61,.29)' : 'rgba(18,40,61,.85)'
          mctx.fillRect(i % COLS, Math.floor(i / COLS), 1, 1)
        }
        lastFog = frame.fog
      }
      const [left, top] = screen(-44, -32)
      ctx.drawImage(mist, left, top, 88 * pixels, 64 * pixels * tilt)
      drawQuests(frame, me, dt)
      const active = new Set()
      self.visible = selfHalo.visible = false
      let count = 0
      for (const u of [...frame.monsters, ...frame.heroes.filter((h) => h !== me), me]) {
        active.add(u.id)
        count = redrawCharacter(u, me, frame.allied, dt, count)
      }
      shadows.count = count
      shadows.instanceMatrix.needsUpdate = true
      for (const [id, node] of characters)
        if (!active.has(id)) {
          scene.remove(node)
          characters.delete(id)
        }
      click.visible = clock - clicked < 0.69
      if (click.visible) {
        click.material.opacity = 1 - (clock - clicked) / 0.69
        click.scale.setScalar(1 + clock - clicked)
      }
      for (const e of frame.effects)
        if (e.id > highEvent) {
          highEvent = e.id
          effects.push({ e, start: clock })
          if (
            e.who === me.id ||
            Math.hypot(e.x - me.x, e.z - me.z) < 7 ||
            Math.hypot(e.sx - me.x, e.sz - me.z) < 3
          )
            fxSound(e.kind)
        }
      while (effects.length && effects[0].start < clock - 0.85) effects.shift()
      for (const { e, start } of effects) drawEffect(e, clock - start, me)
    },
  }
}
function raster() {
  return Math.min(window.devicePixelRatio, 1.75)
}
