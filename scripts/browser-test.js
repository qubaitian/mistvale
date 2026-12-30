import { chromium } from 'playwright'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { createHost } from '../server/host.js'

const options = { headless: true }
if (!existsSync(chromium.executablePath())) options.channel = 'chrome'
if (process.platform === 'darwin') options.args = ['--use-angle=metal', '--ignore-gpu-blocklist']
const browser = await chromium.launch(options)
const out = resolve('.test-output')
mkdirSync(out, { recursive: true })
const errors = []
const url = pathToFileURL(resolve('dist/index.html')).href
const server = createHost()
async function newPlayer(address = url, width = 1440, height = 900, touch = false) {
  const p = await browser.newPage({ viewport: { width, height }, isMobile: touch, hasTouch: touch })
  p.setDefaultTimeout(5500)
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(String(e))
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text())
      errors.push(m.text())
    }
  })
  await p.goto(address)
  return p
}
async function screenshot(p, name) {
  await p.evaluate(() => document.fonts.ready)
  await p.screenshot({ path: out + '/' + name + '.png', animations: 'disabled' })
}
async function checkMap(p) {
  await p.click('#openMap')
  const canvas = p.locator('#largemap')
  await canvas.waitFor()
  await p.waitForTimeout(150)
  const colors = await canvas.evaluate((el) => {
    const data = el.getContext('2d').getImageData(0, 0, el.width, el.height)
    return new Set(new Uint32Array(data.data.buffer)).size
  })
  assert.ok(colors > 12, 'The map should be painted even when the local game is paused.')
  await screenshot(p, 'map')
  await p.click('#close')
}
async function offline() {
  const p = await newPlayer()
  await p.waitForSelector('#play')
  const notices = await p.textContent('#licenses')
  for (const file of ['LICENSE', 'assets/OFL.txt', 'node_modules/three/LICENSE']) {
    assert.ok(
      notices.includes(readFileSync(file, 'utf8').trim()),
      'Missing license in offline build: ' + file
    )
  }
  await p.waitForTimeout(460)
  await screenshot(p, 'home')
  if (process.env.HOME_ONLY) {
    await p.close()
    return
  }
  await p.click('#guide')
  await p.click('#closeGuide')
  await p.click('#play')
  await screenshot(p, 'choice')
  await p.click('#deploy')
  await p.waitForSelector('#hud')
  await p.waitForTimeout(800)
  await screenshot(p, 'game')
  await checkMap(p)
  await p.keyboard.press('Tab')
  await p.click('[data-ask="cart0"]')
  await p.getByText('已求援', { exact: true }).waitFor()
  await screenshot(p, 'board')
  await p.keyboard.press('Escape')
  await p.keyboard.press('h')
  await p.click('[data-hero="gunner"]')
  await p.locator('.vitals').getByText('火枪手').waitFor()
  await p.keyboard.press('q')
  await p.waitForSelector('.skill0.cool')
  await p.keyboard.down('d')
  await p.waitForTimeout(2100)
  await p.keyboard.up('d')
  await screenshot(p, 'gunner')
  await p.keyboard.press('t')
  await p.click('[data-equip="boots"]')
  await p.keyboard.press('t')
  assert.ok(await p.locator('[data-equip="boots"].chosen').isVisible())
  await p.keyboard.press('Escape')
  await p.click('#pause')
  const sec = await p.innerText('#time')
  await p.waitForTimeout(1090)
  assert.equal(await p.innerText('#time'), sec)
  await p.click('#return')
  await p.locator('#play').waitFor()
  await p.close()
  console.log('Offline controls, map, board, cooldowns, equipment and pause passed.')
}
async function damagePanel() {
  const p = await newPlayer(url + '?damage', 1366, 768)
  const panel = p.locator('#damagePanel')
  const basic = panel.locator('input[data-key="gunner.attack"]')
  const sample = panel.locator('[data-preview="gunner.attack"]')
  async function checkPreview(defense) {
    const { value, level } = await sample.evaluate((el) => ({
      value: Number(el.textContent),
      level: Number(document.querySelector('#level').textContent),
    }))
    const expected = 50 * 1.12 * (1 + 0.075 * (level - 1)) * defense
    assert.ok(Math.abs(value - expected) < 0.00501, 'Unexpected preview at level ' + level)
  }
  await panel.waitFor()
  assert.equal(await basic.inputValue(), '33')
  await panel.locator('[data-hit]').first().waitFor()
  assert.match(await panel.innerText(), /36\.96/)
  await p.click('[data-example="gunner.shot"]')
  assert.equal(await p.innerText('#damageAction'), '穿甲弹')
  await panel.getByRole('button', { name: '提高穿甲弹' }).click()
  assert.equal(await panel.locator('input[data-key="gunner.shot"]').inputValue(), '81')
  await panel.getByRole('button', { name: '降低穿甲弹' }).click()
  await panel.locator('[data-hit]').last().click()
  assert.match(await p.innerText('#hitDetail'), /已固定/)
  const time = await p.innerText('#time')
  await basic.fill('50')
  await basic.press('Enter')
  await checkPreview(1)
  await p.waitForTimeout(1260)
  assert.notEqual(await p.innerText('#time'), time)
  assert.match(await p.innerText('#hitDetail'), /36\.96/)
  await p.click('#damageFollow')
  assert.doesNotMatch(await p.innerText('#hitDetail'), /已固定/)
  await screenshot(p, 'damage')
  await p.selectOption('#damageTarget', 'both')
  await checkPreview(0.48 * 0.82)
  await p.click('#damageRates')
  assert.doesNotMatch(await p.innerText('#damagePanel'), /undefined|NaN/)
  await panel.locator('input[data-key="shield"]').fill('50')
  await p.click('#damageBases')
  await checkPreview(0.5 * 0.82)
  await p.selectOption('#damageSource', 'monsters')
  assert.equal(await panel.locator('input[data-key="giant.attack"]').inputValue(), '52')
  await p.selectOption('#damageSource', 'current')
  await basic.fill('-9')
  await basic.press('Enter')
  assert.equal(await basic.inputValue(), '50')
  await p.click('#damageSave')
  await p.keyboard.press('b')
  await panel.waitFor({ state: 'hidden' })
  await p.click('#damageToggle')
  await panel.waitFor()
  const [file] = await Promise.all([p.waitForEvent('download'), p.click('#damageExport')])
  const exported = JSON.parse(readFileSync(await file.path(), 'utf8'))
  assert.equal(exported['gunner.attack'], 50)
  assert.equal(exported.shield, 50)
  await p.reload()
  await panel.waitFor()
  assert.equal(await basic.inputValue(), '50')
  await p.locator('#damageHits [data-hit]').first().waitFor()
  assert.match(await p.innerText('#hitDetail'), /56/)
  await p.click('#damageReset')
  assert.equal(await basic.inputValue(), '33')
  await p.reload()
  await panel.waitFor()
  assert.equal(await basic.inputValue(), '33')
  await p.keyboard.press('Escape')
  await panel.waitFor({ state: 'hidden' })
  await p.keyboard.press('b')
  await panel.waitFor()
  await basic.fill('49')
  await basic.press('b')
  await panel.waitFor({ state: 'hidden' })
  await p.click('#pause')
  await p.click('#damageMenu')
  await panel.waitFor()
  assert.equal(await basic.inputValue(), '49')
  await p.keyboard.press('h')
  await p.click('[data-hero="oracle"]')
  await panel.locator('input[data-key="oracle.spark"]').waitFor()
  assert.equal(await panel.locator('input[data-key="oracle.heal"]').count(), 0)
  await p.click('#damageRates')
  await panel.locator('input[data-key="blade"]').fill('30')
  await p.click('#gear')
  assert.match(await p.innerText('[data-equip="blade"]'), /30%/)
  await p.close()
  console.log('Live damage, simulation time, target defenses, storage, export and reset passed.')
}
async function mobile() {
  const p = await newPlayer(url, 390, 844, true)
  await p.tap('#next')
  await screenshot(p, 'phone')
  await p.tap('#play')
  await p.tap('[data-mode="pass"]')
  await p.tap('[data-side="1"]')
  await p.tap('#deploy')
  await p.waitForSelector('#joystick')
  await p.waitForTimeout(300)
  assert.match(await p.innerText('#tracked-task'), /拦截/)
  await p.tap('#quests')
  const cart = p.locator('#board article').filter({ hasText: '苍松矿车' })
  assert.match(await cart.locator('h4').innerText(), /拦截/)
  assert.match(await cart.locator('p').innerText(), /拦截矿车/)
  await p.tap('#close')
  const hp = await p.locator('.identity').boundingBox()
  const hint = await p.locator('#onboard').boundingBox()
  assert.ok(
    hp.y >= hint.y + hint.height || hint.y >= hp.y + hp.height,
    'Hints must not cover the health bar.'
  )
  await screenshot(p, 'phone-game')
  await p.tap('#damageToggle')
  await p.waitForSelector('#damagePanel')
  await screenshot(p, 'phone-damage')
  assert.ok(await p.locator('#damagePanel').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
  await p.tap('#damageClose')
  await p.tap('[data-slot="1"]')
  await p.waitForSelector('.skill1.cool')
  await p.setViewportSize({ width: 844, height: 390 })
  await p.tap('#damageToggle')
  const sheet = await p.locator('#damagePanel').boundingBox()
  const skill = await p.locator('[data-slot="0"]').boundingBox()
  assert.ok(sheet.y + sheet.height <= skill.y, 'The live panel must leave the touch skills accessible.')
  await p.tap('#damageClose')
  await checkMap(p)
  await screenshot(p, 'phone-landscape')
  await p.close()
  console.log('Phone controls and orientation passed.')
}
async function noGraphics() {
  const limited = await chromium.launch({ ...options, args: ['--disable-webgl'] })
  try {
    const page = await limited.newPage()
    page.setDefaultTimeout(5500)
    page.on('pageerror', (error) => errors.push(String(error)))
    await page.goto(url)
    await page.waitForSelector('#retry')
    assert.match(await page.innerText('[role="dialog"]'), /WebGL 2/)
    console.log('Graphics support message and retry button passed.')
  } finally {
    await limited.close()
  }
}
async function online() {
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const address = 'http://127.0.0.1:' + server.address().port + '/?online'
  const [a, b, c] = await Promise.all([
    newPlayer(address, 1366, 768),
    newPlayer(address, 1024, 768),
    newPlayer(address, 1280, 840),
  ])
  await a.fill('#nick', '风行者')
  await a.click('#create')
  const code = await a.textContent('#copy')
  await b.fill('#nick', '小白')
  await b.fill('#room', code)
  await b.click('#join')
  await c.fill('#nick', '铁锤')
  await c.click('[data-side="1"]')
  await c.fill('#room', code)
  await c.click('#join')
  await a.getByText('铁锤', { exact: false }).waitFor()
  await screenshot(a, 'room')
  await a.click('#launch')
  await Promise.all([a, b, c].map((p) => p.waitForSelector('#hud')))
  await a.keyboard.press('b')
  await a.waitForSelector('#damagePanel')
  assert.match(await a.innerText('#damagePanel'), /只读/)
  assert.equal(await a.locator('#damagePanel input[data-key]:enabled').count(), 0)
  assert.equal(await a.locator('#damageSave').count(), 0)
  await a.keyboard.press('b')
  await a.click('#quests')
  await a.click('[data-ask="cart0"]')
  await b.click('#quests')
  await b.click('[data-answer="cart0"]')
  await a.getByText('已响应 小白', { exact: false }).waitFor()
  await c.click('#quests')
  assert.equal(await c.locator('#board').getByText('风行者', { exact: false }).count(), 0)
  await screenshot(a, 'response')
  await c.keyboard.press('Escape')
  await c.keyboard.down('a')
  await c.waitForTimeout(3800)
  await c.keyboard.up('a')
  await screenshot(c, 'fight')
  console.log('Three browser sessions joined. Allied responses and enemy isolation passed.')
}
try {
  if (!process.env.HOME_ONLY) await damagePanel()
  await offline()
  if (!process.env.HOME_ONLY) {
    await mobile()
    await online()
    await noGraphics()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.shutdown()
}
