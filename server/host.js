import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { WebSocketServer, WebSocket } from 'ws'
import { Match } from '../core/match.js'
import { HEROES, MODES } from '../core/rules.js'

const codes = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function code() {
  return Array.from({ length: 5 }, () => codes[Math.floor(Math.random() * codes.length)]).join('')
}
function send(ws, data) {
  if (ws.readyState !== WebSocket.OPEN) return
  ws.send(JSON.stringify(data))
}

class Room {
  constructor(mode, id, remove) {
    this.id = id
    this.mode = mode
    this.remove = remove
    this.seed = Math.floor(Math.random() * 0x7fffffff)
    this.members = new Map()
  }
  enter(ws, params) {
    const side = params.side
    if (this.m?.end) return 'ended'
    if (![0, 1].includes(side) || typeof params.hero !== 'string' || !Object.hasOwn(HEROES, params.hero))
      return 'invalid'
    if ([...this.members.values()].filter((v) => v.side === side).length >= MODES[this.mode].size[side])
      return 'full'
    if (params.name != null && typeof params.name !== 'string') return 'invalid'
    const name =
      String(params.name ?? '')
        .replace(/[<>\p{C}]/gu, '')
        .trim()
        .slice(0, 10) || '旅人' + (this.members.size + 1)
    this.members.set(ws, { name, side, hero: params.hero })
    if (this.m) {
      this.assign(ws)
      this.begin(ws)
    } else this.share()
  }
  quit(ws) {
    const user = this.members.get(ws)
    if (user?.id != null) this.m.leave(user.id)
    this.members.delete(ws)
    if (!this.members.size) {
      clearInterval(this.task)
      this.remove()
    } else if (!this.m) this.share()
  }
  owner() {
    return this.members.keys().next().value
  }
  share() {
    const players = Array.from(this.members.values())
    for (const ws of this.members.keys())
      send(ws, { type: 'room', host: ws === this.owner(), mode: this.mode, room: this.id, players })
  }
  assign(ws) {
    const user = this.members.get(ws)
    user.id = this.m.join(user.side, user.hero, user.name)
  }
  begin(ws) {
    const user = this.members.get(ws)
    send(ws, { type: 'begin', mode: this.mode, room: this.id, seed: this.seed, frame: this.m.frame(user.id) })
  }
  handle(ws, msg) {
    if (msg.type === 'start' && !this.m) {
      if (ws !== this.owner()) return 'host'
      this.m = new Match({ mode: this.mode, seed: this.seed })
      for (const client of this.members.keys()) this.assign(client)
      for (const client of this.members.keys()) this.begin(client)
      this.task = setInterval(() => {
        this.m.step()
        if (this.m.tick % 2 === 0 || this.m.end) {
          for (const [client, user] of this.members) {
            if (client.bufferedAmount < 128000 || this.m.end)
              send(client, { type: 'frame', frame: this.m.frame(user.id) })
          }
        }
        if (this.m.end) clearInterval(this.task)
      }, 50)
    } else if (this.m && msg.type === 'act') {
      this.m.act(this.members.get(ws).id, msg.command)
    }
  }
}

export function createHost() {
  const rooms = new Map()
  const server = createServer((req, res) => {
    const path = req.url?.split('?')[0]
    if (!['/', '/index.html'].includes(path) || !['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(404).end()
      return
    }
    let html
    try {
      html = readFileSync(new URL('../dist/index.html', import.meta.url))
    } catch {
      res.writeHead(503).end('Run npm run build first.')
      return
    }
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(req.method === 'HEAD' ? undefined : html)
  })
  const sockets = new WebSocketServer({
    server,
    path: '/play',
    maxPayload: 2048,
    perMessageDeflate: false,
    verifyClient: ({ origin, req }) =>
      !origin || origin === 'http://' + req.headers.host || origin === 'https://' + req.headers.host,
  })
  sockets.on('connection', (ws) => {
    let room = null,
      lastWindow = Date.now(),
      count = 0
    const fail = (reason) => send(ws, { type: 'error', code: reason })
    ws.on('error', () => ws.terminate())
    ws.alive = true
    ws.on('pong', () => (ws.alive = true))
    ws.on('close', () => room?.quit(ws))
    ws.on('message', (bytes, binary) => {
      if (Date.now() - lastWindow >= 1000) {
        lastWindow = Date.now()
        count = 0
      }
      if (binary || ++count > 110) return
      let m
      try {
        m = JSON.parse(bytes.toString())
      } catch {
        return fail('invalid')
      }
      if (!m || typeof m !== 'object' || Array.isArray(m)) return fail('invalid')
      if (room) {
        const err = room.handle(ws, m)
        if (err) fail(err)
        return
      }
      let next
      if (m.type === 'create' && typeof m.mode === 'string' && Object.hasOwn(MODES, m.mode)) {
        let id = code()
        while (rooms.has(id)) id = code()
        next = new Room(m.mode, id, () => rooms.delete(id))
      } else if (m.type === 'join' && typeof m.room === 'string') {
        next = rooms.get(m.room.toUpperCase())
        if (!next) return fail('missing')
      } else return fail('invalid')
      const err = next.enter(ws, m)
      if (err) return fail(err)
      room = next
      rooms.set(room.id, room)
    })
  })
  const timer = setInterval(() => {
    for (const ws of sockets.clients) {
      if (!ws.alive) {
        ws.terminate()
        continue
      }
      ws.alive = false
      ws.ping()
    }
  }, 18000)
  timer.unref()
  server.shutdown = () => {
    clearInterval(timer)
    for (const r of rooms.values()) clearInterval(r.task)
    for (const ws of sockets.clients) ws.terminate()
    sockets.close()
    return new Promise((resolve) => server.close(resolve))
  }
  return server
}
