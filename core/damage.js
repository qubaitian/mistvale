import defaults from './damage.json' with { type: 'json' }

export const DEFAULT_DAMAGE = Object.freeze(defaults)
export const damageLimit = (key) => (key.includes('.') ? 9999 : 100)

function attackState(match, unit) {
  if (!unit.hero) return {}
  return {
    level: match.sides[unit.side].level,
    blade: unit.item === 'blade',
    iron: match.sites.some((q) => q.id === 'iron' && q.owner === unit.side),
  }
}

// Healing keeps its original scaling when a designer changes damage.
export function healingPower(match, unit) {
  const { level, blade, iron } = attackState(match, unit)
  return (1 + (level - 1) * 0.075) * (blade ? 1.12 : 1) * (iron ? 1.1 : 1)
}

export function damagePreview(values, source, state = {}) {
  const base = values[source]
  const monster = /^(wolf|beast|giant)\./.test(source)
  const level = monster ? 1 : 1 + ((state.level ?? 1) - 1) * (values.level / 100)
  const blade = !monster && state.blade ? (100 + values.blade) / 100 : 1
  const iron = !monster && state.iron ? (100 + values.iron) / 100 : 1
  const shield = state.shield ? (100 - values.shield) / 100 : 1
  const brave = state.brave ? (100 - values.brave) / 100 : 1
  const immune = !!state.immune
  const value = immune ? 0 : base * (level * blade * iron) * shield * brave
  return { base, level, blade, iron, shield, brave, immune, value }
}

export class Damage {
  #values = DEFAULT_DAMAGE
  #players = new Map()
  #sequence = 0

  get values() {
    return this.#values
  }
  set(key, value) {
    if (typeof key !== 'string' || !Object.hasOwn(DEFAULT_DAMAGE, key)) return false
    if (!Number.isFinite(value) || value < 0 || value > damageLimit(key)) return false
    this.#values = Object.freeze({ ...this.#values, [key]: value })
    return true
  }
  reset() {
    this.#values = DEFAULT_DAMAGE
  }
  forget(id) {
    this.#players.delete(id)
  }

  hit(match, attacker, target, action) {
    const source = (attacker.hero || attacker.kind) + '.' + action
    const calculation = damagePreview(this.#values, source, {
      ...attackState(match, attacker),
      shield: target.shield > 0,
      brave: target.talent === 'brave',
      immune: target.grace > 0,
    })
    const lost = Math.min(target.hp, calculation.value)
    if (attacker.human || target.human) {
      const hit = {
        id: ++this.#sequence,
        time: match.time,
        source,
        target: target.hero || target.kind,
        ...calculation,
        lost,
      }
      if (attacker.human) this.#record(attacker.id, hit, true)
      if (target.human) this.#record(target.id, hit, false)
    }
    return calculation.value
  }

  #record(id, hit, outgoing) {
    if (!this.#players.has(id)) this.#players.set(id, { dealt: 0, taken: 0, window: [], hits: [] })
    const p = this.#players.get(id)
    p[outgoing ? 'dealt' : 'taken'] += hit.lost
    if (outgoing) {
      p.window = p.window.filter((h) => h.time > hit.time - 5)
      p.window.push({ time: hit.time, lost: hit.lost })
    }
    p.hits.unshift(Object.freeze({ ...hit, outgoing }))
    if (p.hits.length > 8) p.hits.pop()
  }

  report(id, time) {
    const p = this.#players.get(id)
    if (!p) return { dealt: 0, taken: 0, dps: 0, hits: [] }
    const total = p.window.reduce((sum, h) => sum + (h.time > time - 5 ? h.lost : 0), 0)
    return { dealt: p.dealt, taken: p.taken, dps: total / 5, hits: p.hits.slice() }
  }
}
