// Render is the sole writer. Neither a recovery credential nor any lineup
// field belongs in the public game bundle or the cloud stat sheet.
const fields='id,name,avatar,rating,w,l,totals,history'
export function standings(ref,secret,request=fetch){
  if(!ref&&!secret)return null
  if(!/^[a-z0-9]{20}$/.test(ref)||!secret)throw new Error('Incomplete Baseball storage configuration')
  const url='https://'+ref+'.supabase.co/rest/v1/slb_standings'
  const headers={apikey:secret,'Content-Type':'application/json'}
  if(!secret.startsWith('sb_secret_'))headers.Authorization='Bearer '+secret
  async function call(query,options={}){
    const response=await request(url+query,{redirect:'error',signal:AbortSignal.timeout(9000),headers,...options})
    if(!response.ok)throw new Error('Standings database HTTP '+response.status)
    return response
  }
  const pending=new Map()
  let writing,retry,delay=1000,healthy=true
  async function drain(){
    while(pending.size){
      const rows=[...pending.values()].slice(0,100)
      await call('?on_conflict=id',{method:'POST',headers:{...headers,Prefer:'resolution=merge-duplicates,return=minimal'},
        body:JSON.stringify(rows)})
      for(const row of rows)if(pending.get(row.id)===row)pending.delete(row.id)
      delay=1000;healthy=true
    }
  }
  function flush(){
    clearTimeout(retry)
    if(!writing)writing=drain().catch(()=>{
      healthy=false
      console.warn('Standings sync delayed. Retrying pending results.')
      retry=setTimeout(flush,delay);retry.unref()
      delay=Math.min(60000,delay*2)
    }).finally(()=>{writing=null})
    return writing
  }
  return {
    async load(){
      const all=[]
      for(;;){
        const response=await call('?select='+fields+'&order=id&limit=500&offset='+all.length)
        const page=await response.json()
        if(!Array.isArray(page))throw Error('Malformed standings')
        all.push(...page)
        if(page.length<500)return all
      }
    },
    submit(players){
      for(const {id,name,avatar,rating,w,l,totals={},history} of players){
        pending.set(id,{id,name,avatar,rating,w,l,totals:{...totals},history:history.slice()})
      }
      return flush()
    },
    flush,
    get healthy(){return healthy}
  }
}
