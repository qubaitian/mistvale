import { network } from './network.js'
import { renderer } from './light.js'
import { homeScene } from './home.js'
import { icon, crest, roleIcon } from './icons.js'
import { HEROES, STEP, clamp } from '../core/rules.js'
import { Match } from '../core/match.js'
import { battlefield } from './battle.js'
import { createHUD } from './hud.js'
import { createDamagePanel, loadDamage } from './damage-panel.js'
import { $, muster, panel, help, changeHero, growth, result, board, updateBoard, pause } from './panels.js'
import { enableAudio, fx, soundEnabled, toggleSound } from './audio.js'
const r = renderer($('world'))
let viewport = r ? homeScene() : null,
  last = 0
function size() {
  if (!r) return
  r.setPixelRatio(Math.min(devicePixelRatio, 1.75))
  r.setSize(innerWidth, innerHeight, false)
}
size()
window.addEventListener('resize', size)
const menus = document.querySelector('#menus')
const button = (name, title) =>
  '<button class="round" aria-label="' +
  title +
  '" title="' +
  title +
  '" id="' +
  name +
  '">' +
  icon(name) +
  '</button>'
function menu(hero) {
  menus.innerHTML = `<div class="splash"><div class="tools">${button('sound', '音效')}${button('full', '全屏')}</div>
    <main class="front">${crest}<h1>雾岭战记</h1><div class="latin">MISTVALE</div>
    <div class="entry">
      <button class="primary" id="play"><i></i>${icon('swords')}开始远征<i></i></button>
      <button class="minor" id="multi">${icon('team')}联机对战</button>
      <button class="minor" id="guide">${icon('book')}玩法指南</button>
    </div></main>
    <div class="showcase"><button class="browse" id="prev" aria-label="上个英雄">${icon('left')}</button>
      <span>${icon(roleIcon[hero])}${HEROES[hero].name}</span>
      <button class="browse" id="next" aria-label="下个英雄">${icon('right')}</button></div></div>`
}
const canvas = $('world')
const pref = { hero: 'warden', mode: 'valley', side: 0 }
const keys = new Set()
let screen = 'home',
  dialog = '',
  returnDialog = '',
  game = null
let unlocked = false,
  nTimer,
  net
try {
  unlocked = localStorage.getItem('mistvale:charm') === '1'
  const hero = localStorage.getItem('mistvale:hero')
  if (Object.hasOwn(HEROES, hero)) pref.hero = hero
} catch {}
function notice(message) {
  const n = $('notice')
  n.textContent = message
  n.classList.add('visible')
  clearTimeout(nTimer)
  nTimer = setTimeout(() => n.classList.remove('visible'), 2450)
}
function updatePrefs() {
  const sound = $('sound')
  if (sound) {
    sound.innerHTML = icon(soundEnabled() ? 'sound' : 'mute')
    sound.title = soundEnabled() ? '关闭音效' : '打开音效'
  }
  if ($('full')) {
    $('full').hidden = !document.fullscreenEnabled
    $('full').innerHTML = icon(document.fullscreenElement ? 'exit' : 'full')
  }
}
function lobby() {
  net?.close()
  net = null
  if (game) {
    game.close?.()
    game = null
    viewport.dispose()
    viewport = homeScene()
    $('overlay').innerHTML = ''
  }
  screen = 'home'
  dialog = ''
  keys.clear()
  viewport.select(pref.hero, 0)
  menu(pref.hero)
  updatePrefs()
}
function prepare() {
  screen = 'muster'
  dialog = ''
  viewport.select(pref.hero, pref.side)
  muster(pref)
}
function newGame(connection = null, seed) {
  const sim = connection
    ? null
    : new Match({ seed: seed ?? Math.floor(Math.random() * 0x7fffffff), mode: pref.mode })
  if (sim) loadDamage(sim.damage)
  const id = sim?.join(pref.side, pref.hero, '旅人')
  const frame = connection?.frame || sim.frame(id)
  const world = connection?.world || sim.world
  const me = frame.heroes.find((h) => h.id === frame.you)
  screen = 'battle'
  dialog = ''
  menus.innerHTML = ''
  keys.clear()
  viewport.dispose()
  const hud = createHUD(world)
  viewport = battlefield(world, $('labels'), fx)
  game = {
    sim,
    id,
    frame,
    me,
    hud,
    damagePanel: createDamagePanel(sim?.damage, notice, stopMoving),
    acc: 0,
    elapsed: 0,
    connection,
    online: !!connection,
    act: connection?.act || ((cmd) => sim.act(id, cmd)),
    close: connection?.close,
    aim: null,
    finished: false,
  }
  try {
    if (seed === undefined) localStorage.setItem('mistvale:hero', pref.hero)
  } catch {}
  updatePrefs()
  connectStick()
  fx('deploy')
}
function stopMoving() {
  if (keys.size && game) game.act({ type: 'stop' })
  keys.clear()
}
function hideDialog() {
  dialog = ''
  if (screen === 'home') lobby()
  else menus.innerHTML = ''
}
function show(name) {
  if (dialog === name) return hideDialog()
  if (game?.finished) return
  stopMoving()
  returnDialog = dialog
  dialog = name
  if (name === 'help') return help()
  if (!game) return
  const { frame, me, hud } = game
  if (name === 'board') board(frame, me, hud.tracked)
  if (name === 'map') {
    panel(
      '阵营地图',
      '<canvas id="largemap"></canvas><div class="map-legend"><span style="color:#fff495">● 你</span><span style="color:#60cbff">● 苍松盟</span><span style="color:#ff886e">● 赤枫盟</span><span>◆ 据点</span><span>■ 矿车 / 营地</span></div>',
      'map-dialog'
    )
  }
  if (name === 'pause') pause(game.online, game.connection?.room || '')
  if (name === 'hero') changeHero(me)
  if (name === 'gear') growth(me, frame.sides[me.side].level, unlocked, game.sim?.damage.values)
}
function back() {
  if (dialog === 'result') return
  if (dialog === 'help' && returnDialog === 'pause') {
    show('pause')
    return
  }
  if (dialog) {
    hideDialog()
    return
  }
  if (screen === 'muster' || screen === 'network') {
    lobby()
    return
  }
  if (game?.damagePanel.open) return game.damagePanel.show(false)
  if (game) show('pause')
}
function refresh() {
  if (!game) return
  const { sim, id, connection } = game
  game.frame = connection?.frame || sim.frame(id)
  game.me = game.frame.heroes.find((h) => h.id === game.frame.you)
}
function selectHero(hero) {
  if (game) {
    if (game.me.hero === hero) return
    if (game.me.swap > 0.05) return notice('还需 ' + Math.ceil(game.me.swap) + ' 秒才能更换英雄')
    game.act({ type: 'switch', hero })
    refresh()
    hideDialog()
    notice('已切换为' + HEROES[hero].name)
    return
  }
  pref.hero = hero
  viewport.select(hero, screen === 'home' ? 0 : pref.side)
  if (screen === 'muster') muster(pref)
  else if (screen === 'network') networkMenu()
  else {
    menu(hero)
    updatePrefs()
  }
}
function skill(slot, auto = false) {
  if (!game || game.me.dead > 0 || dialog) return
  const me = game.me
  if (me.cool[slot] > 0.05) return
  const point =
    !auto && game.aim && performance.now() - game.aim.time < 5500
      ? viewport.unproject(game.aim.x, game.aim.y)
      : null
  let x = point ? point.x - me.x : 0,
    z = point ? point.z - me.z : 0
  const skill = HEROES[me.hero].skills[slot][3]
  if (!point && ['dash', 'charge'].includes(skill) && keys.size) {
    const v = direction()
    x = v.x
    z = v.z
  }
  game.act({ type: 'skill', slot, x, z })
}
function settle() {
  const fresh = !unlocked
  unlocked = true
  try {
    localStorage.setItem('mistvale:charm', '1')
  } catch {}
  game.finished = true
  stopMoving()
  dialog = 'result'
  result(game.frame, game.me, fresh)
  fx('upgrade')
}
function tick(ms) {
  const dt = clamp((ms - last) / 1000, 0, 0.15)
  last = ms
  if (!game) {
    viewport.update(ms / 1000, dt, innerWidth, innerHeight)
  } else {
    const active = (!dialog || game.online) && !game.finished
    if (active) {
      game.acc += dt
      game.elapsed += dt
      if (game.sim) {
        while (game.acc >= STEP) {
          game.sim.step()
          game.acc -= STEP
        }
      }
      refresh()
      if (game.frame.end) settle()
    }
    const { frame, me, hud } = game
    viewport.update(game.elapsed, dt, innerWidth, innerHeight, frame, me)
    hud.update(frame, me, viewport, game.online)
    game.damagePanel.update(frame, me)
  }
  viewport.render(r)
}
function direction() {
  const v = (key) => Number(keys.has(key))
  return { x: v('d') - v('a'), z: v('s') - v('w') }
}
function keyboard(e) {
  if (e.target.matches('input,select,textarea') || e.metaKey || e.altKey || e.ctrlKey) return
  const key = e.key.toLowerCase()
  if (key === 'escape' && !e.repeat) {
    e.preventDefault()
    back()
    return
  }
  if (!game || game.finished) return
  if (key === 'b' && !dialog) {
    e.preventDefault()
    if (!e.repeat) game.damagePanel.show()
    return
  }
  if (['tab', 'h', 't', 'm', 'q', 'e', 'r', 'w', 'a', 's', 'd', ' '].includes(key)) e.preventDefault()
  if (e.repeat) return
  const action = { tab: 'board', h: 'hero', t: 'gear', m: 'map' }[key]
  if (action && (!dialog || dialog === action)) {
    show(action)
    return
  }
  if (dialog) return
  if (['a', 's', 'w', 'd'].includes(key)) {
    keys.add(key)
    game.act({ type: 'move', ...direction() })
  }
  if (['q', 'e', 'r'].includes(key)) skill('qer'.indexOf(key))
  if (key === ' ') game.act({ type: 'stop' })
}
function release(e) {
  const key = e.key.toLowerCase()
  if (keys.delete(key) && game && !dialog)
    game.act(keys.size ? { type: 'move', ...direction() } : { type: 'stop' })
}
document.addEventListener('keydown', keyboard)
document.addEventListener('keyup', release)
document.addEventListener('fullscreenchange', updatePrefs)
document.addEventListener('pointerdown', enableAudio, { passive: true })
window.addEventListener('blur', () => {
  stopMoving()
  if (game && !dialog && !game.online) show('pause')
})
document.addEventListener('pointermove', (e) => {
  if (!game) viewport?.pointer((2 * e.clientX) / innerWidth - 1)
  else if (e.pointerType === 'mouse' && !dialog && e.target === canvas)
    game.aim = { x: e.clientX, y: e.clientY, time: performance.now() }
})
canvas.addEventListener('contextmenu', (e) => e.preventDefault())
canvas.addEventListener(
  'wheel',
  (e) => {
    if (!game || dialog) return
    e.preventDefault()
    viewport.zoom(clamp(e.deltaY * 0.022, -3, 3))
  },
  { passive: false }
)
canvas.addEventListener('pointerdown', (e) => {
  if (!game || dialog || game.finished || game.me.hp <= 0) return
  const p = viewport.unproject(e.clientX, e.clientY)
  const { frame, me } = game
  let id = -1,
    best = 32
  for (const u of frame.heroes.concat(frame.monsters)) {
    if (u.hp <= 0 || u.side === me.side || (u.hero && frame.allied)) continue
    const [x, y] = viewport.screen(u.x, u.z, u.hero ? 0.95 : 0.68)
    const d = Math.hypot(e.clientX - x, e.clientY - y)
    if (d < best) {
      id = u.id
      best = d
    }
  }
  if (id >= 0 && e.button !== 2) game.act({ type: 'focus', id })
  else {
    game.act({ type: 'walk', ...p })
    viewport.marker(p.x, p.z)
  }
})
function connectStick() {
  const el = $('joystick'),
    knob = el.firstElementChild
  function drag(e) {
    if (!el.hasPointerCapture(e.pointerId) || dialog || !game) return
    const b = el.getBoundingClientRect()
    const x = e.clientX - b.x - b.width * 0.5,
      z = e.clientY - b.y - b.height * 0.5
    const scale = Math.max(32, Math.hypot(x, z))
    knob.style.transform = 'translate(' + (x / scale) * 34 + 'px,' + (z / scale) * 34 + 'px)'
    game.act({ type: 'move', x: x / scale, z: z / scale })
  }
  el.onpointerdown = (e) => {
    el.setPointerCapture(e.pointerId)
    drag(e)
  }
  el.onpointermove = drag
  el.onlostpointercapture = () => {
    knob.style.transform = ''
    game?.act({ type: 'stop' })
  }
}
function networkMenu() {
  screen = 'network'
  net ??= network(pref, newGame, notice, lobby)
  net.menu()
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest('button')
  if (!btn || btn.disabled) return
  fx('click')
  const d = btn.dataset
  if (d.mode) {
    pref.mode = d.mode
    screen === 'network' ? networkMenu() : muster(pref)
    return
  }
  if (d.side !== undefined) {
    pref.side = Number(d.side)
    viewport.select(pref.hero, pref.side)
    screen === 'network' ? networkMenu() : muster(pref)
    return
  }
  if (d.hero) return selectHero(d.hero)
  if (d.slot !== undefined) return skill(Number(d.slot), true)
  if (d.ask || d.answer) {
    game.act({ type: d.ask ? 'ask' : 'answer', id: d.ask || d.answer })
    refresh()
    if (d.answer && game.hud.tracked !== d.answer) game.hud.mark(d.answer)
    updateBoard(game.frame, game.me, game.hud.tracked)
    return
  }
  if (d.track) {
    game.hud.mark(d.track)
    viewport.track(game.hud.tracked)
    if (dialog === 'board') updateBoard(game.frame, game.me, game.hud.tracked)
    return
  }
  if (d.equip || d.talent) {
    if (d.equip && game.me.equipCd > 0)
      return notice('还需 ' + Math.ceil(game.me.equipCd) + ' 秒才能更换装备')
    game.act(d.equip ? { type: 'equip', item: d.equip } : { type: 'talent', talent: d.talent })
    refresh()
    hideDialog()
    fx('upgrade')
    return
  }
  switch (btn.id) {
    case 'next':
    case 'prev': {
      const order = Object.keys(HEROES)
      selectHero(order[(order.indexOf(pref.hero) + (btn.id === 'prev' ? 3 : 1)) % 4])
      break
    }
    case 'play':
      prepare()
      break
    case 'multi':
      networkMenu()
      break
    case 'join':
    case 'create':
      net?.connect(btn.id)
      break
    case 'deploy':
      newGame()
      break
    case 'quests':
      show('board')
      break
    case 'openMap':
      show('map')
      break
    case 'gear':
      show('gear')
      break
    case 'damageToggle':
      game.damagePanel.show()
      break
    case 'damageMenu':
      hideDialog()
      game.damagePanel.show(true)
      break
    case 'hero-status':
    case 'hero':
      show('hero')
      break
    case 'guide':
      show('help')
      break
    case 'pause':
      show('pause')
      break
    case 'soundMenu':
    case 'sound':
      toggleSound()
      updatePrefs()
      notice(soundEnabled() ? '已开启音效' : '已关闭音效')
      break
    case 'full':
      ;(document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
      ).catch(() => notice('当前环境不支持全屏'))
      break
    case 'closePause':
    case 'closeGuide':
    case 'close':
      back()
      break
    case 'return':
      lobby()
      break
    case 'again': {
      const net = game.online
      lobby()
      net ? networkMenu() : prepare()
      break
    }
  }
})
if (r) {
  lobby()
  const options = new URLSearchParams(location.search)
  if (options.has('online')) networkMenu()
  else if (options.has('damage')) {
    pref.hero = 'gunner'
    newGame(null, 2)
    game.damagePanel.show(true)
  }
  r.setAnimationLoop(tick)
} else {
  panel(
    '雾岭战记',
    '<p>浏览器无法启动 WebGL 2。请打开浏览器的图形加速，或用新版 Chrome、Safari 或 Firefox 打开游戏。</p><button class="primary" id="retry">重新尝试</button>',
    'howto',
    false
  )
  $('retry').onclick = () => location.reload()
}
