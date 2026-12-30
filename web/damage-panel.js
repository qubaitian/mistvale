import { DEFAULT_DAMAGE, damageLimit, damagePreview } from '../core/damage.js'
import { HEROES } from '../core/rules.js'
import { $, clock } from './panels.js'
import { icon } from './icons.js'

const storageKey = 'mistvale:damage:v1'
const monsters = { wolf: '灰狼', beast: '猛兽', giant: '岩冠巨像' }
const modifiers = {
  level: '每级增伤',
  blade: '精铁刃',
  iron: '赤岩矿场',
  shield: '护盾减伤',
  brave: '坚韧减伤',
}
const label = (kind) => HEROES[kind]?.name ?? monsters[kind]
const number = (n) => String(Number(n.toFixed(2)))
const multiplier = (n) => String(Number(n.toFixed(5)))
const sourceName = (key) => {
  const [kind, action] = key.split('.')
  if (action === 'attack') return '普攻'
  return HEROES[kind].skills.find((s) => s[3] === action)[0]
}

export function loadDamage(rules) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    if (saved) for (const [key, value] of Object.entries(saved)) rules.set(key, value)
  } catch {}
}

function exportDamage(values) {
  const data = new Blob([JSON.stringify(values, null, 2) + '\n'], { type: 'application/json' })
  const a = document.createElement('a')
  a.download = 'damage.json'
  a.href = URL.createObjectURL(data)
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

function formula(hit) {
  const parts = [number(hit.base)]
  for (const [key, name] of Object.entries({
    level: '等级',
    blade: '精铁刃',
    iron: '矿场',
    shield: '护盾',
    brave: '坚韧',
  })) {
    if (hit[key] !== 1) parts.push(multiplier(hit[key]) + ' ' + name)
  }
  if (hit.immune) parts.push('0 免疫')
  return parts.join(' × ') + ' = ' + number(hit.value)
}

function adjustment(key, values, editable) {
  const [kind, action] = key.split('.')
  const stat = !action
  const title = stat ? modifiers[key] : monsters[kind] || sourceName(key)
  const skill = HEROES[kind]?.skills.findIndex((s) => s[3] === action) ?? -1
  const symbol =
    { level: 'level', blade: 'blade', iron: 'gem', shield: 'ward', brave: 'ward' }[key] ?? 'sword'
  const prefix = skill >= 0 ? '<kbd>' + 'QER'[skill] + '</kbd>' : icon(symbol)
  const control = editable
    ? `<button data-adjust="-1" aria-label="降低${title}">−</button>
       <input type="number" inputmode="decimal" aria-label="${title}${stat ? '百分比' : '基础伤害'}"
         data-key="${key}" min="0" max="${damageLimit(key)}" step="any" value="${values[key]}">
       <button data-adjust="1" aria-label="提高${title}">+</button>`
    : `<span>${values[key]}</span>`
  return `<div class="damage-row" data-stat="${key}">
    ${stat ? `<span>${prefix}${title}</span>` : `<button class="damage-action" data-example="${key}" title="查看${title}公式">${prefix}${title}</button>`}
    <div class="damage-input">${control}</div>
    <output data-preview="${key}"></output>
  </div>`
}

function markup(editable) {
  return `<header><b>${icon('swords')}伤害面板</b>
    <span class="damage-mode">${editable ? '单人 · 实时' : '联机 · 只读'}</span>
    <button id="damageClose" title="关闭 B" aria-label="关闭伤害面板">${icon('x')}</button></header>
  <div class="damage-body">
    <div class="damage-metrics">
      <span>近 5 秒秒伤<strong id="damageDps">0</strong></span>
      <span>累计造成<strong id="damageDealt">0</strong></span>
      <span>累计承受<strong id="damageTaken">0</strong></span>
    </div>
    <div class="damage-line">
      <select id="damageSource" aria-label="伤害来源">
        <option value="current">当前英雄</option>
        ${Object.entries(HEROES)
          .map(([id, h]) => `<option value="${id}">${h.name}</option>`)
          .join('')}
        <option value="monsters">野怪与巨像</option>
      </select>
      <div class="damage-tabs">
        <button id="damageBases" aria-pressed="true">基础伤害</button>
        <button id="damageRates" aria-pressed="false">加成与减伤</button>
      </div>
    </div>
    <div class="damage-grid">
      <div class="damage-row damage-caption"></div>
      <div id="damageRows"></div>
    </div>
    <div class="damage-sample">
      <div class="damage-line"><span>模拟目标</span>
        <select id="damageTarget" aria-label="模拟目标">
          <option value="plain">无减伤</option><option value="shield">有护盾</option>
          <option value="brave">有坚韧</option><option value="both">护盾 + 坚韧</option>
        </select>
        <span><span id="damageAction"></span> <b id="damageExample"></b></span></div>
      <p id="damageFactors"></p>
    </div>
    ${
      editable
        ? `<p class="damage-scope" id="damageScope">修改立即作用于本局双方，保存后下局沿用。</p>
    <div class="damage-actions">
      <button id="damageSave" title="保存到本浏览器，后续单人局沿用">保存到本机</button>
      <button id="damageExport" title="下载完整的 damage.json">导出 JSON</button>
      <button id="damageReset" title="恢复本局默认值并清除本机保存">恢复默认</button>
    </div>`
        : '<p class="damage-scope">联机由服务器计算伤害。请在单人远征中改值。</p>'
    }
    <div class="damage-line damage-log-title"><b>我的命中记录</b>
      <button id="damageFollow" disabled>跟随最新</button></div>
    <div id="hitDetail"></div>
    <div id="damageHits"></div>
  </div>`
}

// Each panel belongs to one match. Network clients never receive the editor.
export function createDamagePanel(rules, notify, stopMoving) {
  const panel = document.createElement('aside')
  panel.id = 'damagePanel'
  panel.hidden = true
  panel.setAttribute('aria-label', '伤害面板')
  $('hud').append(panel)
  panel.innerHTML = markup(!!rules)
  const toggle = $('damageToggle')
  const select = $('damageSource')
  const target = $('damageTarget')
  const rows = $('damageRows')
  const values = () => rules?.values ?? DEFAULT_DAMAGE
  let frame,
    me,
    rates = false,
    pinned = null,
    lastHit = -1,
    lastStats = '',
    lastPreview = '',
    rowType = '',
    example = ''
  const group = () => (select.value === 'current' ? me.hero : select.value)
  const text = (id, n) => {
    if ($(id).textContent !== n) $(id).textContent = n
  }

  function renderRows() {
    const type = rates ? 'rates' : group()
    if (rowType === type) return
    rowType = type
    $('damageBases').setAttribute('aria-pressed', String(!rates))
    $('damageRates').setAttribute('aria-pressed', String(rates))
    const keys = rates
      ? Object.keys(modifiers)
      : Object.keys(DEFAULT_DAMAGE).filter((key) =>
          type === 'monsters' ? Object.hasOwn(monsters, key.split('.')[0]) : key.startsWith(type + '.')
        )
    panel.querySelector('.damage-caption').innerHTML = rates
      ? '<span>生效条件</span><span>百分比 %</span><span>单项倍率</span>'
      : '<span>来源</span><span>基础值</span><span>预计伤害</span>'
    rows.innerHTML = keys.map((key) => adjustment(key, values(), !!rules)).join('')
    lastPreview = ''
  }

  function preview() {
    const v = values()
    const monster = group() === 'monsters'
    const state = {
      level: frame.sides[me.side].level,
      blade: me.item === 'blade',
      iron: frame.quests.some((q) => q.id === 'iron' && q.owner === me.side),
      shield: ['shield', 'both'].includes(target.value),
      brave: ['brave', 'both'].includes(target.value),
    }
    const kind = example.split('.')[0]
    if (monster ? !Object.hasOwn(monsters, kind) : kind !== group())
      example = (monster ? 'wolf' : group()) + '.attack'
    const key = [state.level, state.blade, state.iron, target.value, group(), rates, example].join('/')
    if (lastPreview === key) return
    lastPreview = key
    const sample = damagePreview(v, example, state)
    for (const row of rows.children) {
      const id = row.dataset.stat
      const output = row.querySelector('output')
      row.classList.toggle('modified', v[id] !== DEFAULT_DAMAGE[id])
      row.querySelector('[data-example]')?.setAttribute('aria-pressed', String(example === id))
      const neg = id === 'shield' || id === 'brave'
      output.textContent =
        id === 'level'
          ? '+' + multiplier(v.level / 100) + '/级'
          : rates
            ? '×' + multiplier((100 + (neg ? -1 : 1) * v[id]) / 100)
            : number(damagePreview(v, id, state).value)
    }
    text('damageAction', monster ? label(example.split('.')[0]) : sourceName(example))
    text('damageExample', number(sample.value))
    text('damageFactors', (monster ? '野怪' : '我方 ' + state.level + ' 级') + ' · ' + formula(sample))
  }

  function renderHistory() {
    const report = frame.damage
    if (!report) return
    const stats = [report.dps, report.dealt, report.taken].map(number)
    const key = stats.join('/')
    if (lastStats !== key) {
      lastStats = key
      text('damageDps', stats[0])
      text('damageDealt', stats[1])
      text('damageTaken', stats[2])
    }
    const hits = report.hits
    const latest = hits[0]?.id ?? 0
    if (lastHit === latest) return
    lastHit = latest
    const shown = pinned || hits[0]
    $('damageFollow').disabled = !pinned
    $('damageFollow').textContent = pinned ? '回到最新' : '跟随最新'
    if (!shown) {
      $('hitDetail').innerHTML = '<p>还没有命中记录，靠近敌人即可自动普攻。</p>'
      $('damageHits').innerHTML = ''
      return
    }
    const who = (h) => (h.outgoing ? '打出 → ' + label(h.target) : '承受 ← ' + label(h.source.split('.')[0]))
    $('hitDetail').innerHTML = `<div>${pinned ? '已固定 · ' : ''}${sourceName(shown.source)} · ${who(shown)}
      <b>实扣 ${number(shown.lost)}</b></div>
      <p>${formula(shown)}</p>`
    $('damageHits').innerHTML = hits
      .map(
        (h) => `<button data-hit="${h.id}" class="${h.outgoing ? 'sent' : 'received'}"
      aria-pressed="${shown.id === h.id}" title="点击固定这一击">
      <time>${clock(h.time)}</time><span>${sourceName(h.source)}</span>
      <span>${who(h)}</span><b>${number(h.lost)}</b></button>`
      )
      .join('')
  }
  function render() {
    if (panel.hidden || !me) return
    const name = '当前 · ' + HEROES[me.hero].name
    if (select.options[0].textContent !== name) select.options[0].textContent = name
    renderRows()
    preview()
    renderHistory()
  }
  function edited() {
    lastPreview = ''
    toggle.classList.toggle(
      'custom',
      Object.keys(DEFAULT_DAMAGE).some((key) => values()[key] !== DEFAULT_DAMAGE[key])
    )
    render()
  }
  function show(open = panel.hidden) {
    panel.hidden = !open
    toggle.setAttribute('aria-expanded', String(open))
    if (open) render()
    else document.activeElement?.blur()
  }
  function apply(input) {
    const key = input.dataset.key
    if (!rates) example = key
    const ok = rules.set(key, input.valueAsNumber)
    input.setAttribute('aria-invalid', String(!ok))
    if (ok) edited()
  }
  select.onchange = target.onchange = (e) => {
    e.target.blur()
    render()
  }
  panel.addEventListener('focusin', (e) => {
    if (e.target.matches('input,select')) stopMoving()
    if (!rates && e.target.matches('input[data-key]')) {
      example = e.target.dataset.key
      preview()
    }
  })
  rows.oninput = (e) => {
    if (rules && e.target.matches('input[data-key]')) apply(e.target)
  }
  rows.addEventListener('focusout', (e) => {
    const input = e.target
    if (!input.matches('input[data-key]')) return
    input.value = values()[input.dataset.key]
    input.removeAttribute('aria-invalid')
  })
  panel.onkeydown = (e) => {
    if (e.target.matches('input') && e.key.toLowerCase() === 'b' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault()
      e.stopPropagation()
      if (!e.repeat) show(false)
      return
    }
    if (e.target.matches('input') && ['Enter', 'Escape'].includes(e.key)) {
      e.preventDefault()
      e.target.blur()
    }
  }
  panel.onclick = (e) => {
    const btn = e.target.closest('button')
    if (!btn || btn.disabled) return
    e.stopPropagation()
    const { id, dataset } = btn
    if (dataset.example) {
      example = dataset.example
      return preview()
    }
    if (id === 'damageClose') return show(false)
    if (id === 'damageRates' || id === 'damageBases') {
      rates = id === 'damageRates'
      return render()
    }
    if (id === 'damageFollow' || dataset.hit) {
      const hit = frame.damage.hits.find((h) => h.id === Number(dataset.hit))
      pinned = hit && hit.id !== pinned?.id ? hit : null
      lastHit = -1
      return renderHistory()
    }
    if (!rules) return
    if (dataset.adjust) {
      const input = btn.parentNode.querySelector('input')
      const key = input.dataset.key
      input.value = Math.min(
        damageLimit(key),
        Math.max(0, values()[key] + Number(dataset.adjust) * (rates ? 0.5 : 1))
      )
      apply(input)
    }
    if (id === 'damageSave') {
      try {
        const patch = Object.fromEntries(Object.entries(values()).filter(([k, v]) => DEFAULT_DAMAGE[k] !== v))
        localStorage.setItem(storageKey, JSON.stringify(patch))
        notify('已保存，本机单人远征将沿用这套数值')
      } catch {
        notify('浏览器无法保存，本局改动仍然有效')
      }
    }
    if (id === 'damageReset') {
      rules.reset()
      rowType = ''
      edited()
      try {
        localStorage.removeItem(storageKey)
        notify('已恢复默认伤害并清除本机保存')
      } catch {
        notify('本局已恢复默认值，无法清除本机保存')
      }
    }
    if (id === 'damageExport') exportDamage(values())
  }
  edited()
  return {
    show,
    get open() {
      return !panel.hidden
    },
    update(nextFrame, nextPlayer) {
      frame = nextFrame
      me = nextPlayer
      render()
    },
  }
}
