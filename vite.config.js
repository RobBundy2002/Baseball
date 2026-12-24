import { execFile } from 'node:child_process'
import { mkdtemp, rm, readFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig } from 'vite'

// Personal lineups stay outside the project. Only the loopback development
// server can answer a fetch from the game itself. Builds never read the file.
const privateRoster = {
  name: 'local-roster',
  apply: 'serve',
  configureServer(server) {
    const {base, server: {host}} = server.config
    let voices=0
    // Some Mac browsers do not expose any installed speech voices. Render
    // the PA line over loopback, with no persistent files or logged names.
    if(process.platform==='darwin'&&host==='127.0.0.1')server.middlewares.use(async(req,res,next)=>{
      if(req.url!==base+'local-pa')return next()
      res.setHeader('Cache-Control','private, no-store')
      res.setHeader('Cross-Origin-Resource-Policy','same-origin')
      const fail=code=>{res.statusCode=code;res.end()}
      if(req.method!=='POST'||req.socket.remoteAddress!=='127.0.0.1'||
        !/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host)||
        req.headers.origin!=='http://'+req.headers.host||req.headers['sec-fetch-site']!=='same-origin'||
        req.headers['x-local-pa']!=='1')return fail(403)
      if(voices>=3)return fail(429)
      let dir
      voices++
      try{
        let data=''
        req.setEncoding('utf8')
        for await(const chunk of req){
          data+=chunk
          if(data.length>155)return fail(413)
        }
        if(!/^[\p{L}\p{M}0-9 .,’'ʻ·\-‐‑]+$/u.test(data))return fail(400)
        dir=await mkdtemp(join(tmpdir(),'ballpark-'))
        const path=join(dir,'voice.wav')
        await new Promise((resolve,reject)=>{
          const process=execFile('/usr/bin/say',['-v','Samantha','-r','182','-o',path,'--data-format=LEI16@22050'],
            {timeout:4400},err=>err?reject(err):resolve())
          process.stdin.on('error',reject)
          process.stdin.end(data)
        })
        const bytes=await readFile(path)
        if(bytes.length<=4096)return fail(503)
        res.setHeader('Content-Type','audio/wav')
        res.end(bytes)
      }catch{fail(503)}
      finally{
        voices--
        if(dir)await rm(dir,{recursive:true,force:true})
      }
    })
    server.middlewares.use(async (req, res, next) => {
      if (req.url !== base + 'local-roster.json') return next()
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
        const file = join(homedir(), '.config', 'state-league-baseball', 'roster.json')
        const data = JSON.parse(await readFile(file, 'utf8'))
        res.end(JSON.stringify(data))
      } catch (err) {
        if (err.code !== 'ENOENT') server.config.logger.warn('Could not load local roster.')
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
