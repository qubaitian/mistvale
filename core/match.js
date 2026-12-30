import { HEROES, MODES, ITEMS, TALENTS, random, STEP, dist, levelHp } from './rules.js'
import { createWorld, cell, move, COLS, ROWS, crossing } from './world.js'
import { cast, strike, hostile, nearest } from './combat.js'
import { Damage } from './damage.js'
import { initQuests, objectives, processRequest, questView } from './quests.js'

const roster = ['warden', 'ranger', 'gunner', 'warden', 'oracle', 'ranger', 'gunner']
const names =
  '山雀 鹿鸣 风铃 秋岚 白桦 小松果 夜莺 暮色 木槿 松塔 胡桃 碎石 西风 萤火 浮云 旅鸦 岩羊 星落 暖阳 流泉 明月 飞雪 红叶 青禾 夏蝉 月桂 晨星 长风 小鹿 茶树 孤峰 暗礁 渡鸦 暮雨 蓝莓 松鼠 花岗岩 冬青 山楂 细雨'.split(
    ' '
  )
const direction = (v, x, z) => {
  const d = Math.hypot(x, z)
  if (d > 0.001) {
    v.dx = x / d
    v.dz = z / d
  }
}
const pair = (f) => [f(0), f(1)]
const validAxis = (n) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 1000
const active = (h, key) => typeof key === 'string' && Object.hasOwn(h, key)

export class Match {
  constructor({ seed = 1, mode = 'valley', duration } = {}) {
    if (!active(MODES, mode)) throw Error('Unknown scenario')
    const config = MODES[mode]
    this.mode = mode
    this.rng = random(seed + 491)
    this.world = createWorld(seed, mode)
    this.time = 0
    this.tick = 0
    this.duration = duration || config.duration
    this.limit = config.limit
    this.end = null
    this.allied = false
    this.heroes = []
    this.monsters = []
    this.nextId = 100
    this.log = []
    this.damage = new Damage()
    this.effects = []
    this.eventId = 0
    this.sides = pair((s) => ({ xp: 0, level: 1, score: 0, size: config.size[s] }))
    this.known = pair(() => new Set())
    this.fog = pair(() => new Uint8Array(COLS * ROWS))
    for (const side of [0, 1])
      for (let i = 0; i < config.size[side]; i++) {
        const id = this.heroes.length
        const h = {
          side,
          i,
          id,
          human: false,
          name: names[id],
          hero: roster[i % roster.length],
          item: 'blade',
          talent: '',
          kills: 0,
          deaths: 0,
          beasts: 0,
          adventure: 0,
          contribution: 0,
        }
        this.spawn(h, true)
        this.heroes.push(h)
      }
    initQuests(this)
    this.units = this.heroes.concat(this.monsters)
    this.updateVision()
  }

  spawn(h, first = false) {
    const base = this.world.bases[h.side],
      sign = h.side ? -1 : 1
    const spread = h.i % 2 === 0 ? 1 : -1
    h.x = base.x + sign * (first ? (h.i === 0 ? 9.5 : 1 + this.rng() * 7) : this.rng() * 4)
    h.z = base.z + (first ? (h.i === 0 ? 1.2 : spread * (2 + this.rng() * 12)) : (this.rng() - 0.5) * 8)
    Object.assign(h, {
      dx: sign,
      dz: 0,
      attack: 0,
      dead: 0,
      swing: 0,
      hurt: 0,
      dash: 0,
      grace: first ? 0 : 2.5,
      moving: false,
      shield: 0,
      haste: 0,
      calm: 0,
      input: null,
      lock: -1,
      swap: 0,
      cool: [0, 0, 0],
    })
    h.hp = h.max = levelHp(h, this.sides[h.side].level)
  }
  join(side = 0, hero = 'warden', name = '旅人') {
    if (this.end || !active(HEROES, hero)) return -1
    const h = this.heroes.find((u) => !u.human && u.side === side)
    if (!h) return -1
    h.name =
      String(name)
        .replace(/[<>\p{C}]/gu, '')
        .trim()
        .slice(0, 12) || '旅人'
    h.human = true
    h.hero = hero
    h.input = null
    if (this.tick > 0) {
      Object.assign(h, {
        kills: 0,
        deaths: 0,
        beasts: 0,
        adventure: 0,
        contribution: 0,
        talent: '',
        item: 'blade',
        equipCd: 0,
      })
      this.spawn(h)
    }
    h.max = levelHp(h, this.sides[h.side].level)
    h.hp = h.max
    h.dead = 0
    h.swap = 0
    h.attack = 0
    this.updateVision()
    return h.id
  }
  leave(id) {
    const h = this.heroes[id]
    if (!h) return
    h.human = false
    this.damage.forget(id)
    h.name = names[id]
    h.input = null
    for (const q of this.sites) {
      const req = q.requests[h.side]
      if (req?.by === id) q.requests[h.side] = null
      else if (req) req.replies = req.replies.filter((x) => x !== id)
    }
  }
  tell(text, side = -1) {
    this.log.push({ text, side, id: ++this.eventId, time: this.time })
    if (this.log.length > 24) this.log.shift()
  }
  fx(kind, p, data) {
    this.effects.push({ id: ++this.eventId, time: this.time, kind, x: p.x, z: p.z, ...data })
  }
  gain(side, xp) {
    const faction = this.sides[side]
    faction.xp += xp
    const level = Math.min(12, 1 + Math.floor(faction.xp / 95))
    if (level !== faction.level) {
      faction.level = level
      this.tell('阵营升至 ' + level + ' 级' + (level === 2 ? ' · 已解锁天赋' : ''), side)
      for (const h of this.heroes)
        if (h.side === side) {
          const max = levelHp(h, level)
          if (h.hp > 0) h.hp += max - h.max
          h.max = max
          if (level === 2 && !h.human) h.talent = ['swift', 'brave', 'tide'][h.id % 3]
        }
    }
  }
  act(id, cmd) {
    const h = this.heroes[id]
    if (!Number.isInteger(id) || !h?.human || this.end || !cmd || typeof cmd !== 'object') return false
    const { type, x, z } = cmd,
      level = this.sides[h.side].level
    if (type === 'ask' || type === 'answer') return processRequest(this, h, cmd)
    if (type === 'switch' || type === 'equip' || type === 'talent') {
      if (type === 'switch') {
        if (!active(HEROES, cmd.hero) || h.hero === cmd.hero || h.swap > 0) return false
        h.hero = cmd.hero
        h.swap = 10
        h.lock = -1
        this.fx('capture', h, { side: h.side, r: 2.6 })
      }
      if (type === 'equip') {
        if (!active(ITEMS, cmd.item) || h.item === cmd.item || h.equipCd > 0) return false
        h.item = cmd.item
        h.equipCd = 10
      }
      if (type === 'talent') {
        if (!active(TALENTS, cmd.talent) || level < 2 || h.talent) return false
        h.talent = cmd.talent
      }
      const max = levelHp(h, level)
      h.hp = (h.hp / h.max) * max
      h.max = max
      return true
    }
    if (h.dead > 0) return false
    if (type === 'stop') {
      h.input = null
      h.lock = -1
      return true
    }
    if (type === 'focus') {
      const b = this.units.find((u) => u.id === cmd.id)
      if (!b || !hostile(this, h, b) || !this.visible(h.side, b)) return false
      h.lock = b.id
      h.input = null
      return true
    }
    if (!validAxis(x) || !validAxis(z)) return false
    if (type === 'skill') return cast(this, h, cmd.slot, x, z)
    if (type === 'move' || type === 'walk') {
      h.input = { type, x, z }
      h.lock = -1
      return true
    }
    return false
  }
  updateVision() {
    for (const side of [0, 1]) {
      const fog = this.fog[side]
      for (let i = 0; i < fog.length; i++) if (fog[i] === 2) fog[i] = 1
      for (const h of this.heroes) {
        if ((h.side !== side && !this.allied) || h.dead > 0) continue
        const pos = cell(h),
          x = pos % COLS,
          z = Math.floor(pos / COLS)
        const r = h.hero === 'ranger' || h.hero === 'gunner' ? 7 : 6
        let fresh = 0
        for (let j = Math.max(z - r, 0); j <= Math.min(z + r, ROWS - 1); j++) {
          for (let i = Math.max(x - r, 0); i <= Math.min(x + r, COLS - 1); i++) {
            if ((j - z) ** 2 + (i - x) ** 2 > r * r) continue
            const k = i + COLS * j
            if (!fog[k]) fresh++
            fog[k] = 2
          }
        }
        if (this.tick > 0) h.adventure += fresh * 0.45
      }
      for (const q of this.sites) {
        if (this.known[side].has(q.id)) continue
        if (fog[cell(q)] === 2 || q.side === side || (this.mode === 'pass' && q.id === 'cart0')) {
          this.known[side].add(q.id)
          if (this.tick > 0) this.tell('发现任务 · ' + q.name, side)
        }
      }
    }
  }
  visible(side, u) {
    return u.side === side || u.kind === 'giant' || (this.allied && u.hero) || this.fog[side][cell(u)] === 2
  }
  finish(won, reason) {
    this.end ??= { won, reason }
  }
  step() {
    if (this.end) return
    this.time = ++this.tick * STEP
    if (this.tick % 5 === 0) this.updateVision()
    this.effects = this.effects.filter((e) => e.time > this.time - 0.85)
    this.monsters = this.monsters.filter((u) => u.hp > 0)
    this.units = this.heroes.concat(this.monsters)
    for (const u of this.units) {
      u.attack = Math.max(0, u.attack - STEP)
      u.swing = Math.max(0, u.swing - STEP)
      u.hurt = Math.max(0, u.hurt - STEP)
      if (u.hero) this.updateHero(u)
      else if (u.hp > 0) this.updateMonster(u)
    }
    this.separate()
    objectives(this)
    if (this.tick === 90 && !this.allied) {
      for (const side of [0, 1]) {
        const h = this.heroes.find((p) => p.side === side && !p.human)
        const q = this.sites.find((p) => p.type === 'defend' && p.side === side && p.active)
        if (h && q) processRequest(this, h, { id: q.id, type: 'ask' })
      }
    }
  }
  advance(u, x, z, speed) {
    const d = Math.hypot(x, z)
    if (d < 0.05) return
    if (u.swing < 0.15) direction(u, x, z)
    const r = Math.min(1, (speed * STEP) / d)
    move(this.world, u, x * r, z * r)
    u.moving = true
  }
  updateHero(h) {
    h.moving = false
    if (h.dead > 0) {
      h.dead -= STEP
      if (h.dead <= 0) this.spawn(h)
      return
    }
    for (let i = 0; i < 3; i++) h.cool[i] = Math.max(0, h.cool[i] - STEP)
    for (const key of ['shield', 'dash', 'haste', 'grace', 'swap', 'equipCd'])
      h[key] = Math.max(0, (h[key] || 0) - STEP)
    h.calm += STEP
    if (h.calm >= 5 || dist(h, this.world.bases[h.side]) < 4)
      h.hp = Math.min(h.max, h.hp + h.max * STEP * (h.calm >= 5 ? 0.052 : 0.11))
    const stats = HEROES[h.hero]
    const speed =
      stats.speed *
      (h.haste ? 1.5 : 1) *
      (h.item === 'boots' ? 1.16 : 1) *
      (this.sites[0].owner === h.side ? 1.1 : 1)
    const target = this.units.find((u) => h.lock === u.id && hostile(this, h, u) && this.visible(h.side, u))
    const enemy = target || nearest(this, h, h.human ? stats.range + 1 : stats.range + 3.8)
    if (h.human) {
      const input = h.input
      if (input) {
        const byKey = input.type === 'move'
        const x = byKey ? input.x : input.x - h.x,
          z = byKey ? input.z : input.z - h.z
        if (Math.hypot(x, z) < 0.1) h.input = null
        else this.advance(h, x, z, speed)
      } else if (target && dist(h, target) > stats.range - 0.2) {
        this.advance(h, target.x - h.x, target.z - h.z, speed)
      } else if (!target) h.lock = -1
    } else {
      const goal = this.botGoal(h)
      const urgent = goal.kind === 'giant'
      const chase = enemy && (!urgent || dist(h, enemy) < stats.range + 0.5)
      const dest = chase ? enemy : goal
      const radius = chase || urgent ? stats.range * 0.83 : 1.1
      if (dist(h, dest) > radius) {
        const p = crossing(this.world, h, dest)
        const j = chase || urgent || p !== dest ? 0 : 0.93
        this.advance(
          h,
          p.x - h.x + j * Math.cos(h.id * 2.4),
          p.z - h.z + j * Math.sin(h.id * 2.4),
          speed * 0.76
        )
      }
      if (enemy && dist(h, enemy) < stats.range + 0.6 && this.tick % 12 === h.id % 12) {
        const slot = this.rng() < 0.16 ? 2 : 0
        if (this.rng() < 0.4) cast(this, h, slot, enemy.x - h.x, enemy.z - h.z)
      }
      if (
        h.hero === 'oracle' &&
        this.tick % 30 === h.id % 30 &&
        !h.cool[1] &&
        this.heroes.some((b) => b.side === h.side && b.hp > 0 && b.hp < b.max * 0.55 && dist(h, b) < 5)
      )
        cast(this, h, 1, 0, 0)
    }
    if (enemy) strike(this, h, enemy)
  }
  botGoal(h) {
    if (this.allied) return this.giant
    const q = this.sites.find((s) => s.active && s.requests[h.side]?.replies.includes(h.id))
    if (q) return q
    const n = h.i,
      k = h.side
    const defend = this.sites[k + 3],
      escort = this.sites[k + 5]
    if (this.mode === 'pass' && (k === 0 ? n % 4 !== 0 || this.time > 95 : n % 3 === 0 || this.time > 132))
      return this.sites[5]
    if (n % 6 === 1 && defend.active) return defend
    if (n % 5 === 2 && escort?.active) return escort
    if (this.mode !== 'pass' && n % 5 === 3 && this.sites[6 - k]?.active) return this.sites[6 - k]
    const rotation = Math.floor((this.time + n * 0.72) / 34)
    const pick = (n + rotation) % 5
    return this.sites[pick < 2 ? 1 : pick === 2 ? k * 2 : pick === 3 ? (1 - k) * 2 : k * 2]
  }
  updateMonster(u) {
    u.moving = false
    const giant = u.kind === 'giant',
      near = nearest(this, u, giant ? 4 : 7, this.heroes)
    const home = giant ? this.world.altar : { x: u.homeX, z: u.homeZ }
    let dest = near && dist(u, home) < 10 ? near : home
    if (giant) {
      dest = home
      if (this.tick % 75 === 0) {
        this.fx('quake', u, { r: 8, side: 2 })
        for (const b of this.heroes)
          if (dist(u, b) < 8 && b.hp > 0) {
            move(this.world, b, (b.x - u.x) * 0.34, (b.z - u.z) * 0.34)
          }
      }
    }
    if (dist(u, dest) > (giant ? 0.3 : dest === near ? 1.25 : 3.3)) {
      const p = crossing(this.world, u, dest)
      this.advance(u, p.x - u.x, p.z - u.z, giant ? 0.74 : 3)
    }
    if (near) strike(this, u, near)
  }
  separate() {
    const units = this.units
    for (let i = 0; i < units.length; i++) {
      const a = units[i]
      if (a.hp <= 0) continue
      for (let j = i + 1; j < units.length; j++) {
        const b = units[j]
        if (b.hp <= 0) continue
        let x = a.x - b.x,
          z = a.z - b.z
        if (Math.abs(x) > 2.1 || Math.abs(z) > 2.1) continue
        const r = b.kind === 'giant' ? 2.1 : 1.1,
          d = Math.hypot(x, z)
        if (d >= r) continue
        if (d < 0.0001) x = 0.01
        const f = ((r - d) * 0.31) / Math.max(0.01, d)
        move(this.world, a, x * f, z * f)
        if (b.kind !== 'giant') move(this.world, b, -x * f, -z * f)
      }
    }
  }
  frame(id) {
    const player = this.heroes[id]
    if (!player) return null
    const side = player.side,
      visible = (u) => this.visible(side, u)
    const heroes = this.heroes.filter(visible).map((h) => {
      const { input, lock, i, ...publicHero } = h
      return publicHero
    })
    const quests = this.sites
      .filter((q) => this.known[side].has(q.id))
      .map((q) => questView(q, side, this.damage.values))
    return {
      time: this.time,
      duration: this.duration,
      limit: this.limit,
      mode: this.mode,
      allied: this.allied,
      end: this.end,
      sides: this.sides,
      you: id,
      damage: this.damage.report(id, this.time),
      heroes,
      quests,
      monsters: this.monsters.filter((u) => u.hp > 0 && visible(u)),
      fog: this.fog[side].join(''),
      shrine: this.shrine && visible(this.shrine) ? this.shrine : null,
      log: this.log.filter((e) => e.side === -1 || e.side === side).slice(-6),
      effects: this.effects.filter((e) => this.time - e.time < 0.55 && visible(e)),
    }
  }
}
