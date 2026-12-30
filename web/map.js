import { COLS, ROWS, riverX } from '../core/world.js'
import { random } from '../core/rules.js'
import { tau } from './sculpt.js'
const X = (x) => (x + 44) * 6,
  Z = (z) => (z + 32) * 6
const blue = '#4bbdff',
  red = '#ff684a'
export function chart(world) {
  const paper = document.createElement('canvas')
  paper.width = 528
  paper.height = 384
  const c = paper.getContext('2d'),
    r = random(world.seed + 91)
  c.fillStyle = '#728f4b'
  c.fillRect(0, 0, 528, 384)
  for (let i = 0; i < 700; i++) {
    const x = r() * 528,
      y = r() * 384
    c.fillStyle = i % 6 === 0 ? '#476a42' : '#90a550'
    c.beginPath()
    c.arc(x, y, r() * 6 + 1, 0, tau)
    c.fill()
  }
  c.lineCap = 'round'
  function line(points, color, width) {
    c.beginPath()
    for (const p of points) c.lineTo(X(p.x), Z(p.z))
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  for (const path of world.roads) line(path, '#d1b976', path.length === 2 ? 7 : 5)
  const water = Array.from({ length: 70 }, (_, i) => ({ x: riverX(world, i - 34), z: i - 34 }))
  line(water, '#bad6a3', 31)
  line(water, '#3396ab', 25)
  for (const z of world.bridges) {
    const x = riverX(world, z)
    c.fillStyle = '#775042'
    c.fillRect(X(x) - 21, Z(z) - 8, 42, 16)
    c.fillStyle = '#d49653'
    c.fillRect(X(x) - 20, Z(z) - 5, 40, 10)
  }
  return function draw(canvas, frame, me, large = false) {
    if (!canvas) return
    if (canvas.width !== 528) {
      canvas.width = 528
      canvas.height = 384
    }
    const b = canvas.getContext('2d')
    b.drawImage(paper, 0, 0)
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) {
        const v = frame.fog[y * COLS + x]
        if (v === '2') continue
        b.fillStyle = v === '1' ? '#0e2b3588' : '#0d252e'
        b.fillRect(x * 12, y * 12, 12, 12)
      }
    const dot = (u, color, r, type) => {
      const x = X(u.x),
        y = Z(u.z)
      b.beginPath()
      if (type === 'diamond') {
        b.moveTo(x - r, y)
        b.lineTo(x, y - r)
        b.lineTo(x + r, y)
        b.lineTo(x, y + r)
        b.closePath()
      } else if (type === 'square') b.rect(x - r, y - r, 2 * r, 2 * r)
      else b.arc(x, y, r, 0, tau)
      b.lineWidth = 2.7
      b.strokeStyle = '#102533'
      b.stroke()
      b.fillStyle = color
      b.fill()
    }
    for (const [side, base] of world.bases.entries())
      if (frame.fog[Math.floor((base.z + 32) / 2) * 44 + Math.floor((base.x + 44) / 2)] !== '0')
        dot(base, side === 0 ? blue : red, 12, 'square')
    for (const q of frame.quests) {
      if (!q.active) continue
      const side = q.type === 'capture' ? q.owner : q.side
      dot(
        q,
        side === -1 ? '#f9df9d' : side === 0 ? blue : red,
        12,
        q.type === 'escort' ? 'square' : 'diamond'
      )
    }
    for (const h of frame.heroes)
      if (h.hp > 0 && h.id !== me.id) dot(h, h.side === 0 ? blue : red, large ? 4 : 5)
    for (const u of frame.monsters) if (u.kind === 'giant') dot(u, '#ff8b18', 13, 'diamond')
    if (frame.shrine) dot(frame.shrine, '#ffffc6', 13, 'diamond')
    dot(me, '#fff292', 9)
    b.strokeStyle = '#fff9d4'
    b.lineWidth = 2.5
    b.beginPath()
    b.arc(X(me.x), Z(me.z), 14, 0, tau)
    b.stroke()
    if (large) {
      b.font = 'bold 13px "PingFang SC",sans-serif'
      b.textAlign = 'center'
      for (const q of frame.quests)
        if (q.active) {
          const x = X(q.x),
            y = Z(q.z) - 21
          b.strokeStyle = '#081924'
          b.lineWidth = 4
          b.strokeText(q.name, x, y)
          b.fillStyle = '#fff0bb'
          b.fillText(q.name, x, y)
        }
    }
  }
}
