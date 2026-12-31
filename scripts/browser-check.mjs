import {mkdir,readFile,writeFile,mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {build,preview} from 'vite'
import {chromium,webkit} from 'playwright'
import {PNG} from 'pngjs'
import assert from 'node:assert/strict'

const mode=process.argv[2],update=process.argv.includes('--update')
const baseline='test/visual',output='node_modules/.cache/baseball-checks'
const samples=Number(process.env.FRAMES||24)
const threshold=Number(process.env.VISUAL_THRESHOLD||.003)
assert.ok(['visual','benchmark','parks','memory','live-parks'].includes(mode),'Choose visual, parks, live-parks, memory or benchmark')
assert.ok(Number.isInteger(samples)&&samples>=6&&samples<=500,'FRAMES must be 6–500')
assert.ok(threshold>=0&&threshold<=1,'VISUAL_THRESHOLD must be a fraction between 0 and 1')

async function snapshot(page,name){
  const file=join(baseline,name+'.png')
  const bytes=await page.screenshot({animations:'disabled',caret:'hide',type:'png'})
  if(update){
    await writeFile(file,bytes)
    console.log('Updated '+file)
    return
  }
  const actual=PNG.sync.read(bytes)
  const expected=PNG.sync.read(await readFile(file))
  assert.equal(actual.width,expected.width)
  assert.equal(actual.height,expected.height)
  const diff=new PNG({width:actual.width,height:actual.height})
  let changed=0
  for(let i=0;i<actual.data.length;i+=4){
    const differs=[0,1,2].some(c=>Math.abs(expected.data[i+c]-actual.data[i+c])>24)
    if(differs)changed++
    const dim=actual.data[i+1]>>2
    diff.data.set(differs?[255,37,112,255]:[dim,dim,dim,255],i)
  }
  const rate=changed/(actual.width*actual.height)
  console.log(name+' · '+(rate*100).toFixed(3)+'% pixels changed')
  if(rate>threshold){
    process.exitCode=1
    await writeFile(join(output,name+'.actual.png'),bytes)
    await writeFile(join(output,name+'.diff.png'),PNG.sync.write(diff))
    console.error('Visual mismatch. Review '+name+' artifacts in '+output)
  }
}

async function parkChecks(page){
  await page.setViewportSize({width:640,height:360})
  const ids=await page.evaluate(()=>window.fixture.parks)
  assert.equal(new Set(ids).size,50)
  const file=join(baseline,'stadiums.png')
  const sheet=new PNG({width:128*5,height:72*10})
  const reference=update?null:PNG.sync.read(await readFile(file))
  const failures=[]
  for(const [index,id] of ids.entries()){
    const frame=PNG.sync.read(Buffer.from(await page.evaluate(i=>window.fixture.stadium(i),index),'base64'))
    const x=index%5*128,y=Math.floor(index/5)*72
    PNG.bitblt(frame,sheet,0,0,128,72,x,y)
    let changed=0,low=255,high=0
    for(let row=0;row<72;row++)for(let col=0;col<128;col++){
      const k=(row*128+col)*4,offset=((row+y)*sheet.width+x+col)*4
      const v=frame.data[k+1]
      low=Math.min(low,v);high=Math.max(high,v)
      if(reference&&[0,1,2].some(c=>Math.abs(reference.data[offset+c]-frame.data[k+c])>24))changed++
    }
    assert.ok(high-low>48,id+' has a blank or low-contrast frame')
    const rate=changed/(128*72)
    if(rate>threshold)failures.push(id+' '+(rate*100).toFixed(2)+'%')
    console.log(id+' '+(index+1)+'/50 · '+changed+' changed pixels')
  }
  await writeFile(join(output,'stadiums.actual.png'),PNG.sync.write(sheet))
  if(update)await writeFile(file,PNG.sync.write(sheet))
  assert.deepEqual(failures,[],'Changed stadiums: '+failures.join(', '))
}

async function visuals(page){
  await page.evaluate(()=>window.fixture.render())
  await snapshot(page,'batter')
  await page.evaluate(()=>window.fixture.editor())
  const field=name=>page.locator('form [name="'+name+'"]').first()
  const area=i=>page.locator('[data-edit="section-'+i+'"]')
  await page.locator('.ed-portrait canvas').waitFor()
  await field('height').fill('76')
  await field('weight').fill('210')
  await field('hairStyle').selectOption('Braid')
  await field('eyeColor').selectOption('Hazel')
  await area(1).click()
  await field('batColor').selectOption('Two tone')
  await field('cleats').selectOption('White')
  await area(2).click()
  await field('pitchingStyle').selectOption('High kick')
  await field('runningStyle').selectOption('Quick feet')
  await field('battingStyle').selectOption('Leg kick')
  await page.locator('form button[type=submit]').click()
  await page.locator('[role=status].ed-message').filter({hasText:' saved.'}).waitFor()
  // Reopen the real form to verify the saved state, not the transient inputs.
  await page.locator('[data-edit="exit"]').click()
  await page.evaluate(()=>window.fixture.editor())
  await page.locator('.ed-portrait canvas').waitFor()
  for(const [k,v] of Object.entries({height:'76',weight:'210',hairStyle:'Braid',eyeColor:'Hazel',
    batColor:'Two tone',cleats:'White',pitchingStyle:'High kick',runningStyle:'Quick feet',battingStyle:'Leg kick'}))
    assert.equal(await field(k).inputValue(),v,k+' must persist')
  console.log('Player editor saved and reopened all three sections.')
  await page.evaluate(()=>{
    document.querySelector('.settings').scrollTop=0
    document.activeElement?.blur()
  })
  await page.mouse.move(0,0)
  await snapshot(page,'editor')
}

async function memoryCheck(page){
  await page.setViewportSize({width:768,height:432})
  const client=await page.context().newCDPSession(page)
  const samples=[]
  // Identical matchups, uniforms and time of day for each lap. Ignore
  // the warm-up lap while the shared textures and shader programs load.
  for(let lap=0;lap<4;lap++){
    for(const club of [1,32,46]){
      const assets=await page.evaluate(i=>window.fixture.gameMemory(i),club)
      await client.send('HeapProfiler.collectGarbage')
      const {usedSize}=await client.send('Runtime.getHeapUsage')
      const row={lap,...assets,heapMiB:+(usedSize/1048576).toFixed(2)}
      samples.push(row)
      console.log(JSON.stringify(row))
    }
  }
  await writeFile(join(output,'memory.json'),JSON.stringify(samples,null,2))
  for(const end of samples.slice(-3)){
    const base=samples.find(r=>r.club===end.club&&r.lap===1)
    for(const key of ['geometries','textures','programs']){
      assert.ok(end[key]<=base[key]+2,end.club+' retained '+(end[key]-base[key])+' more '+key)
    }
    assert.ok(end.heapMiB<=base.heapMiB+8,end.club+' JS heap increased by over 8 MiB')
  }
}

async function performanceCheck(page){
  const results=[]
  for(const [width,height] of [[768,432],[1280,720]]){
    await page.setViewportSize({width,height})
    const {rows,...stats}=await page.evaluate(n=>window.fixture.benchmark(n),samples)
    const percentile=(field,q)=>+rows.map(r=>r[field]).sort((a,b)=>a-b)[Math.ceil(rows.length*q)-1].toFixed(2)
    const fps=+(1000*rows.length/rows.reduce((sum,r)=>sum+r.ms,0)).toFixed(2)
    assert.ok(stats.calls>0&&stats.triangles>0&&fps>0&&Number.isFinite(fps))
    const metrics={width,height,samples,fps,medianMs:percentile('ms',.5),p95Ms:percentile('ms',.95),
      medianSubmitMs:percentile('submit',.5),...stats}
    console.log(metrics)
    results.push({...metrics,rows})
  }
  await writeFile(join(output,'frames.json'),JSON.stringify(results,null,2))
}

await mkdir(output,{recursive:true})
if(update)await mkdir(baseline,{recursive:true})
// Dedicated loopback server, without the game's private roster middleware.
const cacheDir=await mkdtemp(join(tmpdir(),'slb-test-'))
let server,browser
try{
  const config={base:'/Baseball/',configFile:false,publicDir:false,cacheDir,logLevel:'error',
    build:{outDir:join(cacheDir,'site'),rolldownOptions:{input:'scripts/fixture.html'}}}
  await build(config)
  server=await preview({...config,preview:{host:'127.0.0.1',port:5319}})
  const url=server.resolvedUrls.local[0]
  const software=mode==='visual'||process.env.SOFTWARE==='1'
  browser=process.env.WEBKIT==='1'?await webkit.launch():await chromium.launch(software
    ?{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}
    :{channel:'chromium',args:['--enable-gpu']})
  const page=await browser.newPage({viewport:{width:1120,height:900},deviceScaleFactor:1,locale:'en-US',serviceWorkers:'block'})
  page.setDefaultTimeout(60000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/*',route=>{
    const request=route.request().url()
    if(request.endsWith('/local-roster.json'))return route.fulfill({json:{}})
    return request.startsWith(url)?route.continue():route.abort()
  })
  await page.goto(url+'scripts/fixture.html')
  // Module evaluation can still be awaiting the face atlas after load.
  await page.waitForFunction(()=>typeof window.fixture?.setup==='function')
  await page.evaluate(async()=>{
    let seed=729
    Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    await window.fixture.setup()
  })
  console.log(browser.browserType().name()+' '+browser.version()+' · '+mode)
  if(mode==='live-parks'){
    await page.setViewportSize({width:960,height:540})
    const ids=await page.evaluate(()=>window.fixture.parks),samples=[]
    assert.equal(new Set(ids).size,50)
    const sheet=new PNG({width:288*5,height:162*5})
    for(const [i,id] of ids.entries()){
      const row=await page.evaluate(i=>window.fixture.livePark(i),i)
      assert.equal(row.club,id)
      samples.push(row)
      console.log(i+1,JSON.stringify(row))
      const frame=PNG.sync.read(Buffer.from(await page.evaluate(i=>window.fixture.stadium(i,288),i),'base64'))
      PNG.bitblt(frame,sheet,0,0,288,162,i%5*288,Math.floor((i%25)/5)*162)
      if(i%25===24)await writeFile(join(output,'parks-'+(i+1)+'.png'),PNG.sync.write(sheet))
    }
    await writeFile(join(output,'live-parks.json'),JSON.stringify(samples,null,2))
  }
  else if(mode==='memory')await memoryCheck(page)
  else if(mode==='benchmark')await performanceCheck(page)
  else if(mode==='parks')await parkChecks(page)
  else await visuals(page)
  assert.deepEqual(errors,[],'Unexpected browser errors: '+errors.join(' | '))
}finally{
  await browser?.close()
  await server?.close()
  await rm(cacheDir,{recursive:true,force:true})
}
