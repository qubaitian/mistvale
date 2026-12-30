import { HEROES, MODES, TEAMS, ITEMS, TALENTS, TYPES } from '../core/rules.js'
import { DEFAULT_DAMAGE } from '../core/damage.js'
import { icon, roleIcon, questIcon } from './icons.js'
export const $ = (id) => document.getElementById(id)
export const escapeText = (text) =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
export const clock = (seconds) =>
  [Math.floor(seconds / 60), Math.floor(seconds % 60)]
    .map((n) => String(Math.max(0, n)).padStart(2, '0'))
    .join(':')
export const opts = (id, i, title) =>
  `<button class="round" id="${id}" title="${title}" aria-label="${title}">${icon(i)}</button>`
export const primary = (id, i, label) =>
  `<button class="primary" id="${id}"><i></i>${icon(i)}${label}<i></i></button>`
export const minor = (id, i, label) => `<button class="minor" id="${id}">${icon(i)}${label}</button>`
const dynamic = (html) => {
  $('menus').innerHTML = html
}
export function panel(title, body, kind = '', back = true) {
  dynamic(`<div class="scrim"><section class="sheet ${kind}" role="dialog" aria-modal="true" aria-label="${title}">
    <header><span class="rune"></span><h2>${title}</h2><span class="rune"></span>
      ${back ? opts('close', 'x', '关闭') : ''}</header>${body}</section></div>`)
}
export function help() {
  const keys = [
    ['W A S D', '移动'],
    ['点击地面', '直线移动'],
    ['点击敌人', '锁定目标'],
    ['Q E R', '施放技能'],
    ['H', '更换英雄'],
    ['T', '装备与天赋'],
    ['Tab', '任务看板'],
    ['M', '阵营地图'],
    ['B', '伤害面板'],
    ['滚轮', '缩放战场'],
    ['Esc', '菜单或返回'],
  ]
  panel(
    '玩法指南',
    `
    <div class="tutorial"><p>靠近敌人会自动普攻。鼠标指向目标后按技能键，或直接按键攻击附近敌人。</p>
      <div class="key-guide">${keys.map(([key, action]) => `<div><kbd>${key}</kbd>${action}</div>`).join('')}</div>
      <div class="type-guide">${[
        ['flag', '占点', '进入旗帜范围，压制敌人。'],
        ['cart', '护送', '守在矿车旁，清除阻挡。'],
        ['ward', '守卫', '在时限内击退兽群。'],
      ]
        .map(([i, type, text]) => `<div>${icon(i)}<b>${type}</b>${text}</div>`)
        .join('')}</div>
      <p>全队共享等级和已探索的地图。看板上可以求援或响应，如何会合由你决定。</p>
      <p>按 B 或点右上角“伤害”查看每次命中。单人局可实时改值，联机局只读。</p>
      <p class="dim">触屏可拖动左侧摇杆移动，点技能施放。单人远征打开菜单会暂停，联机时对局继续。</p>
    </div>${primary('closeGuide', 'check', '明白了')}`,
    'howto'
  )
}
export function heroes(selected) {
  return `<div class="hero-pick">${Object.keys(HEROES)
    .map(
      (id) =>
        `<button data-hero="${id}" class="${selected === id ? 'chosen' : ''}">${icon(roleIcon[id])}<b>${HEROES[id].name}</b></button>`
    )
    .join('')}</div>`
}
export function detail(hero) {
  const config = HEROES[hero]
  return `<div class="hero-detail"><div class="role"><b>${config.name}</b> ${config.role}</div>
    <p>${config.tip}</p>
    <div class="row-skills">${config.skills.map(([name, cd, desc, key], i) => `<div title="${desc}">${icon(key)}<b>${'QER'[i]}</b> ${name}</div>`).join('')}</div>
    </div>`
}
export function modes(selected) {
  return `<div class="segmented">${Object.entries(MODES)
    .map(
      ([id, m]) =>
        `<button data-mode="${id}" class="${selected === id ? 'chosen' : ''}">${icon(m.icon)}${m.name}</button>`
    )
    .join('')}</div>`
}
export function muster(pref) {
  const m = MODES[pref.mode]
  dynamic(`<div class="splash ready">
    <section class="choices">
      <div class="choice-heading">${opts('close', 'back', '返回')}<h2>远征准备</h2><span>单人 · 电脑补位</span></div>
      <h3>选择剧本 <span>${m.size.join(' 对 ')}</span></h3>
      ${modes(pref.mode)}
      <p class="story">${m.hint}</p>
      <h3>选择阵营</h3>
      <div class="sides">${TEAMS.map((n, i) => `<button class="${pref.side === i ? 'chosen' : ''} color${i}" data-side="${i}">${icon('flag')}${n}</button>`).join('')}</div>
      <h3>选择英雄 <span>局内可更换</span></h3>
      ${heroes(pref.hero)}${detail(pref.hero)}
      ${primary('deploy', 'swords', '进入战场')}
    </section></div>`)
}
export function changeHero(me) {
  panel(
    '更换英雄',
    `<p class="explain">阵营等级与生命比例保留。技能冷却继续计算。</p>
  <div class="heroes-grid">${Object.entries(HEROES)
    .map(
      ([id, h]) => `
    <button data-hero="${id}" ${me.hero === id ? 'disabled' : ''}>
    ${icon(roleIcon[id])}<div><b>${h.name}</b> <em>${me.hero === id ? '当前英雄' : h.role}</em><p>${h.tip}</p>
    <small>${h.skills.map((k) => k[0]).join(' · ')}</small></div></button>`
    )
    .join('')}</div>`,
    'hero-dialog'
  )
}
export function growth(me, level, unlocked, damage = DEFAULT_DAMAGE) {
  const descriptions = { blade: `伤害提高 ${damage.blade}%`, brave: `承受伤害降低 ${damage.brave}%` }
  function row(data, attr, active, disabled) {
    return `<div class="pick-ups">${Object.entries(data)
      .map(
        ([
          id,
          [name, desc, i],
        ]) => `<button data-${attr}="${id}" class="${active === id ? 'chosen' : ''}" ${disabled || (id === 'charm' && !unlocked) ? 'disabled' : ''}>
    ${icon(i)}<b>${name}</b><span>${id === 'charm' && !unlocked ? '完成首局解锁' : (descriptions[id] ?? desc)}</span></button>`
      )
      .join('')}</div>`
  }
  panel(
    '装备与天赋',
    `<h3>随身装备 <span>每次更换需间隔 10 秒</span></h3>${row(ITEMS, 'equip', me.item, false)}
    <h3>个人天赋 <span>${level < 2 ? '阵营 2 级解锁' : me.talent ? '本局已选定' : '本局可选一次'}</span></h3>${row(TALENTS, 'talent', me.talent, level < 2 || !!me.talent)}
    <p class="explain">阵营等级 ${level} · 装备和天赋由自己选择。</p>`,
    'gear'
  )
}
export function questLabel(q, side) {
  if (q.side >= 0 && q.side !== side) {
    if (q.type === 'escort') return '拦截'
    if (q.type === 'defend') return '干扰'
  }
  return TYPES[q.type]
}
export function board(frame, me, tracked) {
  panel(
    '任务看板',
    `
    <p class="explain">${TEAMS[me.side]} · 已发现 <b id="qcount">${frame.quests.length}</b> 项任务</p>
    <div class="quest-list" id="board"></div>
    <p class="dim">新的发现自动同步给队友。响应后自行前往任务地点。</p>`,
    'quest-panel'
  )
  updateBoard(frame, me, tracked)
}
export function updateBoard(frame, me, tracked) {
  const board = $('board')
  if (!board) return
  const scroll = board.scrollTop
  const find = (id) => escapeText(frame.heroes.find((h) => h.id === id)?.name || '队友')
  const rows = frame.quests
    .map((q) => {
      const req = q.request,
        isSelf = req?.by === me.id,
        answered = req?.replies.includes(me.id)
      const status = !q.active
        ? '已结束 · 等待下一轮'
        : q.type === 'capture'
          ? (q.owner < 0 ? '中立' : TEAMS[q.owner]) + (q.contested ? ' · 争夺中' : '')
          : q.side < 0
            ? '共同防守'
            : q.side === me.side
              ? '己方'
              : '敌方'
      const action = isSelf ? '已求援' : answered ? '已响应' : req ? '响应' : '求援'
      const names = req?.replies.map(find).join('、')
      return `<article class="${tracked === q.id ? 'tracking' : ''}">
      <div class="quest-glyph">${icon(questIcon[q.type])}</div>
      <div class="quest-words"><h4>${q.name} <small>${questLabel(q, me.side)} · ${status}</small></h4>
      <p>${q.clue}</p>
      ${req ? `<div class="reply">${find(req.by)} 求援 · ${names ? '已响应 ' + names : '等待响应'}</div>` : ''}</div>
      <div class="quest-buttons"><button data-${req ? 'answer' : 'ask'}="${q.id}" ${isSelf || answered || !q.active ? 'disabled' : ''}>${action}</button>
      <button class="track" data-track="${q.id}" ${!q.active ? 'disabled' : ''}>${tracked === q.id ? '取消标记' : '标记'}</button></div>
    </article>`
    })
    .join('')
  if (board.dataset.content !== rows) {
    board.innerHTML = rows
    board.dataset.content = rows
    board.scrollTop = scroll
  }
  $('qcount').textContent = frame.quests.length
}
export function pause(online, code) {
  panel(
    online ? '远征菜单' : '远征暂停',
    `<p class="explain">${online ? '房间 ' + escapeText(code) + ' · 对局仍在继续' : '单人远征 · 已暂停'}</p>
    <div class="stack">${primary('closePause', 'swords', '继续游戏')}${minor('damageMenu', 'sword', '伤害面板')}${minor('guide', 'book', '玩法指南')}${minor('soundMenu', 'sound', '音效开关')}${minor('return', 'return', '退出本局')}</div>`,
    'pause-panel'
  )
}
export function result(frame, me, newItem) {
  const win = frame.end.won[me.side]
  panel(
    win ? '远征胜利' : '远征失利',
    `<div class="result-crest">${icon(win ? 'crown' : 'ward')}</div>
    <p>${escapeText(frame.end.reason)}</p>
    <div class="result-points"><span>冒险奖励<strong>${Math.floor(me.adventure)}</strong></span><span>阵营贡献<strong>${Math.floor(me.contribution)}</strong></span></div>
    <p class="dim">击败英雄 ${me.kills}　·　击败怪物 ${me.beasts}　·　阵营等级 ${frame.sides[me.side].level}</p>
    ${newItem ? '<p class="unlock">已解锁新装备 · 山灵符</p>' : ''}
    <div class="end-tools">${minor('return', 'return', '返回主界面')}${primary('again', 'swords', '再次远征')}</div>`,
    'results',
    false
  )
}
