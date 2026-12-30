import { createHost } from './host.js'
import { networkInterfaces } from 'node:os'
const lan = process.argv.includes('--lan')
const server = createHost()
const port = Number(process.env.PORT || (lan ? 4174 : 4173))
server.on('error', (e) => {
  console.error(
    e.code === 'EADDRINUSE' ? 'Port ' + port + ' is busy. Try PORT=' + (port + 1) + ' npm start' : e.message
  )
  process.exitCode = 1
})
server.listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
  console.log('Local: http://127.0.0.1:' + port)
  if (lan)
    for (const entry of Object.values(networkInterfaces()).flat()) {
      if (!entry.internal && entry.family === 'IPv4') console.log('LAN: http://' + entry.address + ':' + port)
    }
})
for (const event of ['SIGTERM', 'SIGINT']) process.on(event, () => server.shutdown())
