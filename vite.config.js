import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { defineConfig } from 'vite'

// Personal lineups stay outside the project. Only the loopback development
// server can answer a fetch from the game itself. Builds never read the file.
const privateRoster = {
  name: 'local-roster',
  apply: 'serve',
  configureServer(server) {
    const {base, server: {host}} = server.config
    const files = new Map([
      [base + 'local-roster.json', 'roster.json'],
      [base + 'local-baseball.glb', 'baseball-motion.glb'],
      [base + 'local-motion.json', 'motion.json'],
      [base + 'local-models.json', 'models.json'],
      [base + 'local-fits.json', 'fits.json'],
      [base + 'local-athlete.json', 'player-mesh.json'],
      [base + 'local-athlete.glb', 'player-mesh.glb'],
      [base + 'local-announcer.json', 'announcer.json']
    ])
    server.middlewares.use(async (req, res, next) => {
      const name = files.get(req.url)
      if (!name) return next()
      res.setHeader('Cache-Control', 'private, no-store')
      res.setHeader('Content-Type', 'application/json')
      res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
      if (host !== '127.0.0.1' || req.socket.remoteAddress !== '127.0.0.1' ||
          !/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host) ||
          req.method !== 'GET' || req.headers['sec-fetch-site'] !== 'same-origin' ||
          req.headers['x-local-roster'] !== '1') {
        return res.end('{}')
      }
      try {
        const file = join(homedir(), '.config', 'state-league-baseball', name)
        if(name.endsWith('.glb')){
          const bytes=await readFile(file)
          res.setHeader('Content-Type','model/gltf-binary')
          return res.end(bytes)
        }
        const data = JSON.parse(await readFile(file, 'utf8'))
        res.end(JSON.stringify(data))
      } catch (err) {
        if (err.code !== 'ENOENT') server.config.logger.warn('Could not load local baseball data.')
        res.end('{}')
      }
    })
  }
}

export default defineConfig({
  base: '/Baseball/',
  plugins: [privateRoster],
  server: { host: '127.0.0.1' },
  build: { target: 'es2022', assetsInlineLimit: 4096 }
});
