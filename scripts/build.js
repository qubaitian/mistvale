import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
const read = (path) => readFile(path, 'utf8')
const result = await build({
  entryPoints: ['web/main.js'],
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  charset: 'utf8',
  target: ['chrome110', 'safari16', 'firefox116'],
  legalComments: 'inline',
})
const font = (await readFile('assets/title.woff2')).toString('base64')
const style = (
  (await read('web/style.css')) +
  (await read('web/play.css')) +
  (await read('web/hud.css')) +
  (await read('web/damage.css'))
).replace('TITLE_FONT', 'data:font/woff2;base64,' + font)
const notices = ['LICENSE', 'assets/OFL.txt', 'node_modules/three/LICENSE']
const license = (await Promise.all(notices.map(read))).join('\n')
const html = (await read('web/page.html'))
  .replace('/* CSS */', () => style)
  .replace('/* JS */', () => result.outputFiles[0].text)
  .replace('<!-- License -->', () => '<script type="text/plain" id="licenses">' + license + '</script>')
await mkdir('dist', { recursive: true })
await writeFile('dist/index.html', html)
console.log('Built dist/index.html (' + Math.round(Buffer.byteLength(html) / 1024) + ' KiB)')
