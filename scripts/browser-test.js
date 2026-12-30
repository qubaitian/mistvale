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
    assert.ok(notices.includes(readFileSync(file, 'utf8').trim()), 'Missing license in offline build: ' + file)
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
  await p.tap('[data-slot="1"]')
  await p.waitForSelector('.skill1.cool')
  await p.setViewportSize({ width: 844, height: 390 })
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
