import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {stat} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {extname,resolve,sep} from 'node:path'
import {standings} from './server/standings.js'
import {attachLobby} from './server/lobby.js'

const root=fileURLToPath(new URL('./dist/',import.meta.url))
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json',
  '.wav':'audio/wav','.woff2':'font/woff2','.png':'image/png','.svg':'image/svg+xml','.mp3':'audio/mpeg','.jpg':'image/jpeg'}
const server=createServer(async(req,res)=>{
  if(!['HEAD','GET'].includes(req.method))return res.writeHead(405).end()
  if(req.url==='/health')return res.writeHead(200).end('OK')
  try{
    const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    if(path==='/'||path==='/Baseball')return res.writeHead(302,{Location:'/Baseball/'}).end()
    if(!path.startsWith('/Baseball/'))return res.writeHead(404).end()
    const file=resolve(root,path.slice(10)||'index.html')
    if(!file.startsWith(root)||file.includes(sep+'.'))return res.writeHead(404).end()
    const info=await stat(file)
    if(!info.isFile())return res.writeHead(404).end()
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Content-Length':info.size,
      'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'})
    if(req.method==='HEAD')return res.end()
    createReadStream(file).on('error',()=>res.destroy()).pipe(res)
  }catch{res.writeHead(404).end()}
})
const store=standings(process.env.SLB_SUPABASE_REF,process.env.SLB_SUPABASE_SECRET)
const rankings=store?await store.load():[]
attachLobby(server,undefined,store,rankings)
if(store)process.once('SIGTERM',async()=>{
  server.close()
  await store.flush()
  process.exit(0)
})
server.listen(Number(process.env.PORT)||3001,process.env.HOST||'0.0.0.0',()=>{
  console.log('State League Baseball at http://localhost:'+server.address().port+'/Baseball/')
})
