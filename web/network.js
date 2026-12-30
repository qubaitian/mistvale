import { createWorld } from '../core/world.js'
import { HEROES, MODES, TEAMS } from '../core/rules.js'
import { $, panel, escapeText, minor, primary, heroes, modes } from './panels.js'
import { icon } from './icons.js'

const reasons = {
  missing: '找不到房间，请核对房间码。',
  invalid: '请检查昵称与英雄。',
  host: '请等房主开始。',
  full: '这个阵营已满，请换另一方。',
  ended: '该场对局已经结束。',
}
export function network(pref, start, notify, quit) {
  let name = '',
    room = '',
    socket = null,
    session = null,
    closed = false
  try {
    name = localStorage.getItem('mistvale:name') || ''
  } catch {}
  const read = () => {
    name = $('nick')?.value.trim().slice(0, 10) || name
    room = $('room')?.value.trim().toUpperCase() || room
  }
  function menu() {
    if (location.protocol === 'file:') {
      panel(
        '联机对战',
        `<div class="tutorial"><p>单人远征可直接在本地文件中游玩。联机时，所有人需要打开同一台主机上的游戏。</p>
      <div class="server-help">在项目目录使用 <code>npm start</code> 开启本机房间。<br>同一局域网内，请用 <code>npm run lan</code> 并打开终端显示的局域网地址。</div>
      <a class="serverlink" href="http://127.0.0.1:4173/?online">打开本机联机大厅 ${icon('right')}</a></div>`,
        'network'
      )
      return
    }
    read()
    panel(
      '联机对战',
      `<p class="explain">与好友加入同一房间，空位由电脑补齐。</p>
      <div class="room-fields"><label>你的名字<input id="nick" maxlength="10" autocomplete="off" placeholder="旅人" value="${escapeText(name)}"></label>
        <label>加入房间<input id="room" maxlength="5" placeholder="五位房间码" autocomplete="off" value="${escapeText(room)}"></label>
      </div>
      <div class="sides">${TEAMS.map((n, i) => `<button class="${pref.side === i ? 'chosen' : ''} color${i}" data-side="${i}">${icon('flag')}${n}</button>`).join('')}</div>
      ${heroes(pref.hero)}
      <h3>创建新房间 <span>加入已有房间时沿用房主的剧本</span></h3>
      ${modes(pref.mode)}
      <div class="end-tools">${minor('join', 'team', '加入房间')}${primary('create', 'plus', '创建房间')}</div>`,
      'network'
    )
    $('nick').oninput = read
    $('room').oninput = () => {
      room = $('room').value.toUpperCase()
      $('room').value = room
    }
  }
  function waiting(m) {
    panel(
      '集结大厅',
      `
      <div class="invite">房间码 <button id="copy" title="复制房间码">${m.room}</button></div>
      <p class="explain">${MODES[m.mode].name} · ${m.players.length} 人已加入</p>
      <div class="roster">${[0, 1]
        .map(
          (side) => `<div><h3>${TEAMS[side]}</h3>
        ${m.players.map((p, i) => (p.side === side ? `<p>${i === 0 ? icon('crown') : icon('team')}${escapeText(p.name)} <small>${HEROES[p.hero].name}</small></p>` : '')).join('')}</div>`
        )
        .join('')}</div>
      ${m.host ? primary('launch', 'swords', '开始对局') : '<p class="waiting">等待房主开始对局…</p>'}
      <p class="dim">其他玩家打开同一个游戏地址后，使用房间码加入。</p>`,
      'network'
    )
    $('copy').onclick = async () => {
      try {
        await navigator.clipboard.writeText(m.room)
        notify('房间码已复制')
      } catch {
        notify('房间码 ' + m.room)
      }
    }
    if (m.host) $('launch').onclick = () => send({ type: 'start' })
  }
  function close() {
    closed = true
    socket?.close()
  }
  function send(data) {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(data))
  }
  function connect(type) {
    read()
    if (type === 'join' && room.length !== 5) {
      notify('请输入五位房间码')
      return
    }
    if (socket) return
    try {
      localStorage.setItem('mistvale:name', name)
    } catch {}
    let failed = false
    const protocol = location.protocol === 'https:' ? 'wss://' : 'ws://'
    socket = new WebSocket(protocol + location.host + '/play')
    socket.onopen = () => send({ type, ...pref, name, room })
    socket.onmessage = (event) => {
      const data = JSON.parse(event.data)
      if (data.type === 'error') {
        notify(reasons[data.code] || '无法加入，请重试。')
        failed = true
        socket.close()
      } else if (data.type === 'room') {
        waiting(data)
      } else if (data.type === 'begin') {
        session = {
          frame: data.frame,
          world: createWorld(data.seed, data.mode),
          room: data.room,
          close,
          act: (command) => send({ type: 'act', command }),
        }
        pref.mode = data.mode
        start(session)
      } else if (data.type === 'frame' && session) session.frame = data.frame
    }
    socket.onclose = () => {
      socket = null
      if (closed || failed || session?.frame.end) return
      quit()
      notify('连接已断开，请检查主机服务后重新加入')
    }
  }
  return { menu, connect, close }
}
