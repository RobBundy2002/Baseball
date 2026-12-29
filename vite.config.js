import { readFile, readdir } from 'node:fs/promises'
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
    const directory = join(homedir(), '.config', 'state-league-baseball')
    const uniforms = new Map()
    server.middlewares.use(async (req, res, next) => {
      const name = files.get(req.url) ?? uniforms.get(req.url)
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
        const file = join(directory, name)
        if(name.endsWith('.glb')){
          const bytes=await readFile(file)
          res.setHeader('Content-Type','model/gltf-binary')
          return res.end(bytes)
        }
        const data = JSON.parse(await readFile(file, 'utf8'))
        if(name==='roster.json'){
          // Only advertise local files whose names match a current roster slot.
          // Never use a request path as a filename or send filenames to the game.
          uniforms.clear()
          const available = new Set((await readdir(directory,{withFileTypes:true}))
            .filter(entry=>entry.isFile()&&!Array.from(files.values()).includes(entry.name))
            .map(entry=>entry.name))
          for(const [team,club] of Object.entries(data)){
            for(const [slot,player] of Object.entries(club?.players??{})){
              if(!player||typeof player!=='object')continue
              delete player.localUniform
              const slug = String(player.name??'').trim().toLowerCase().replace(/\s+/g,'-')
              if(!/^[a-z]+(?:-[a-z]+)+$/.test(slug)||!available.has(slug+'.glb'))continue
              if(!/^[A-Z]{2}$/.test(team)||!/^[A-Z0-9]{1,3}$/.test(slot))continue
              player.localUniform = true
              uniforms.set(base+'local-uniform-'+team+'-'+slot+'.glb',slug+'.glb')
            }
          }
        }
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
