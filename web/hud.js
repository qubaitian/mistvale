import { HEROES, MODES, TEAMS, cooldown, dist } from '../core/rules.js'
import { icon, roleIcon, questIcon } from './icons.js'
import { chart } from './map.js'
import { $, clock, opts, questLabel, updateBoard } from './panels.js'

export function createHUD(w) {
  const drawMap = chart(w)
  $('overlay').innerHTML = `<div id="hud">
    <canvas id="labels"></canvas>
    <div class="scoreboard">
      <div class="score blue"><span>${icon('flag')}${TEAMS[0]}<small id="lv0"></small></span><b id="score0">0</b></div>
      <div class="center-score"><b id="time">00:00</b><span id="scene-name">${MODES[w.mode].name}</span></div>
      <div class="score red"><b id="score1">0</b><span><small id="lv1"></small>${TEAMS[1]}${icon('flag')}</span></div>
    </div>
    <div class="mini-goal" id="mini-goal"></div>
    <div class="tools">
      <button id="damageToggle" title="伤害面板 B" aria-label="伤害面板" aria-expanded="false" aria-controls="damagePanel">${icon('sword')}<span>伤害</span><kbd>B</kbd></button>
      ${opts('sound', 'sound', '音效')}${opts('full', 'full', '全屏')}${opts('pause', 'menu', '菜单 Esc')}</div>
    <div class="boardbox">
      <button id="quests">${icon('book')}<strong>任务看板</strong><span id="ask-dot"></span><kbd>Tab</kbd></button>
      <div id="tracked-task"></div>
    </div>
    <div id="events"></div>
    <div id="resurrect"></div>
    <button id="openMap" aria-label="阵营地图"><canvas id="minimap"></canvas><kbd>M</kbd></button>
    <div id="dock"></div>
    <div class="bottom-tools">
      <button id="hero" title="更换英雄 H">${icon('switch')}<span>换英雄</span><kbd>H</kbd></button>
      <button id="gear" title="装备与天赋 T">${icon('gem')}<span>装备</span><kbd>T</kbd></button>
    </div>
    <div id="joystick"><i></i></div>
    <div id="onboard"></div></div>`
  let lastMap = null,
    current = '',
    last = -1,
    slotText = '',
    lastBack = -1,
    tracked = '',
    hinted = false,
    expired = 0
  const text = (id, value) => {
    const node = $(id)
    if (node && node.textContent !== String(value)) node.textContent = value
  }
  return {
    get tracked() {
      return tracked
    },
    mark(id) {
      tracked = tracked === id ? '' : id
    },
    update(frame, me, battle, online) {
      const cfg = HEROES[me.hero],
        fac = frame.sides[me.side]
      if (me.hero !== current) {
        current = me.hero
        $('dock').innerHTML = `<button class="identity" id="hero-status" aria-label="更换英雄">
          <span class="portrait">${icon(roleIcon[me.hero])}<b id="level"></b></span>
          <span class="vitals"><b>${cfg.name}</b><small id="health"></small>
          <span class="hp"><i id="hp-fill"></i></span><span class="xp"><i id="xp-fill"></i></span></span>
        </button>
        <div class="skills">${cfg.skills
          .map(
            ([title, cd, desc, key], i) => `
          <button class="ability skill${i}" data-slot="${i}" aria-label="${title}" title="${title} · ${cd} 秒&#10;${desc}">
          ${icon(key)}<i class="shade"></i><kbd>${'QER'[i]}</kbd><b></b>
          <span class="skill-tip">${title}</span></button>`
          )
          .join('')}</div>`
      }
      cfg.skills.forEach((s, i) => {
        const el = $('dock').querySelector('[data-slot="' + i + '"]'),
          cd = me.cool[i]
        el.classList.toggle('cool', cd > 0.05)
        el.querySelector('b').textContent = cd > 0.05 ? Math.ceil(cd) : ''
        el.querySelector('i').style.height = 100 * Math.min(cd / cooldown(me, i), 1) + '%'
      })
      text('health', Math.ceil(me.hp) + ' / ' + me.max)
      text('level', fac.level)
      $('hp-fill').style.width = (100 * me.hp) / me.max + '%'
      $('xp-fill').style.width = (fac.level >= 12 ? 100 : (100 * (fac.xp % 95)) / 95) + '%'
      $('gear').classList.toggle('upgrade', fac.level >= 2 && !me.talent)
      const sec = Math.ceil(frame.duration - frame.time)
      text('time', clock(sec))
      frame.sides.forEach((s, i) => {
        text('score' + i, Math.floor(s.score))
        text('lv' + i, 'Lv.' + s.level)
      })
      const story =
        frame.mode === 'pass'
          ? (me.side === 0 ? '护送矿车' : '拦截矿车') +
            ' · 已前进 ' +
            Math.floor(frame.quests.find((q) => q.id === 'cart0').progress * 100) +
            '%'
          : frame.mode === 'pact'
            ? frame.allied
              ? '已结盟 · 守住圣火 ' +
                Math.ceil(frame.quests[0].hp) +
                '%　巨像 ' +
                Math.ceil(100 * (1 - frame.quests[0].progress)) +
                '%'
              : '争夺据点 · 距结盟 ' + clock(Math.ceil(frame.duration / 2 - frame.time))
            : '争夺据点 · 先得 ' + frame.limit + ' 战功'
      text('mini-goal', story)
      const dead = Math.ceil(me.dead)
      if (dead !== lastBack) {
        lastBack = dead
        $('resurrect').innerHTML =
          dead > 0 ? `<strong>${dead}</strong><b>即将返回营地</b><span>倒下时也可以更换英雄</span>` : ''
      }
      if (!hinted && frame.time < 9) {
        hinted = true
        $('onboard').textContent =
          (online ? '联机 · ' : '') +
          (matchMedia('(pointer:coarse)').matches
            ? '左手移动 · 点按技能 · 自动普攻'
            : 'WASD 或点击移动 · 自动普攻 · Q E R 施放技能')
        expired = frame.time + 7
      } else if (frame.time > expired && $('onboard').textContent) text('onboard', '')
      const stamp = Math.floor(frame.time * 6)
      const map = $('largemap')
      if (stamp !== last || map !== lastMap) {
        lastMap = map
        last = stamp
        drawMap($('minimap'), frame, me)
        drawMap(map, frame, me, true)
        updateBoard(frame, me, tracked)
        const messages = frame.log.filter((msg) => frame.time - msg.time < 4).slice(-2)
        const log = messages.map((v) => v.text).join('\n')
        text('events', log)
        const requests = frame.quests.filter(
          (s) => s.active && s.request && s.request.by !== me.id && !s.request.replies.includes(me.id)
        ).length
        text('ask-dot', requests || '')
        let target = frame.quests.find((q) => q.id === tracked && q.active)
        if (!target) {
          tracked = ''
          target = frame.quests
            .filter((q) => q.active && (q.type !== 'defend' || q.side === me.side || frame.allied))
            .sort((a, b) => dist(a, me) - dist(b, me))[0]
        }
        if (frame.mode === 'pass' && !tracked) target = frame.quests.find((q) => q.id === 'cart0')
        battle.track(tracked || target?.id)
        if (target) {
          const q = target
          const sub =
            q.type === 'capture'
              ? (q.contested
                  ? '争夺中'
                  : q.owner === me.side
                    ? '己方占领'
                    : q.owner === -1
                      ? '进入旗帜范围'
                      : '敌方占领') +
                ' · ' +
                Math.floor(Math.abs(q.progress) * 100) +
                '%'
              : q.type === 'defend'
                ? frame.allied
                  ? '击败岩冠巨像'
                  : '第 ' + q.wave + ' / ' + q.waves + ' 波 · ' + Math.ceil(q.timer) + ' 秒'
                : (q.side === me.side
                    ? q.moving
                      ? '护送中'
                      : q.contested
                        ? '清除附近敌人'
                        : '靠近矿车'
                    : '阻止敌方护送') +
                  ' · ' +
                  Math.floor(q.progress * 100) +
                  '%'
          const markup = `<button data-track="${q.id}" title="标记任务">${icon(questIcon[q.type])}<span><b>${q.name}</b>　${tracked ? '已标记' : questLabel(q, me.side)}<small>${sub}</small></span></button>`
          if (slotText !== markup) {
            $('tracked-task').innerHTML = markup
            slotText = markup
          }
        } else {
          $('tracked-task').innerHTML = slotText = ''
        }
      }
    },
  }
}
