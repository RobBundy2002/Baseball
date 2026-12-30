// Keep this separate from franchise and exhibition checkpoints. One
// transaction protects both the revision and the full season snapshot.
let connection
function db(){
  if(!connection)connection=new Promise((resolve,reject)=>{
    const r=indexedDB.open('slb-universe',1)
    r.onupgradeneeded=()=>r.result.createObjectStore('seasons')
    r.onsuccess=()=>resolve(r.result)
    r.onerror=()=>reject(r.error)
  })
  return connection
}
// Keep the picker cheap even with ten multi-decade saves. Index updates
// commit in the same transaction as the snapshot they describe.
export function slotSummary(s){
  return {name:s.leagueName,year:s.year,day:s.day,club:s.favorite,record:s.table?.[0]?.[s.favorite],
    draft:!!s.fantasy,champion:s.winner}
}
export async function slotDirectory(){
  const database=await db()
  const store=database.transaction('seasons').objectStore('seasons')
  const keys=store.getAllKeys(IDBKeyRange.bound(1,10))
  const rows=Array.from({length:10},(_,i)=>store.get('summary-'+(i+1)))
  return new Promise((resolve,reject)=>{
    store.transaction.oncomplete=()=>resolve(new Map(keys.result.map(n=>[n,rows[n-1].result])))
    store.transaction.onabort=()=>reject(store.transaction.error||Error('Cannot open league directory.'))
  })
}
export async function loadSlot(slot){
  const database=await db()
  return new Promise((resolve,reject)=>{
    const req=database.transaction('seasons').objectStore('seasons').get(slot)
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(req.error)
  })
}
export async function saveSlot(slot,s){
  const database=await db()
  return new Promise((resolve,reject)=>{
    const tx=database.transaction('seasons','readwrite'),store=tx.objectStore('seasons')
    const key='revision-'+slot,req=store.get(key)
    const revision=s.revision||0
    req.onsuccess=()=>{
      if((req.result||0)!==revision){
        reject(Error('This league changed in a different tab. Reopen it before simulating.'))
        tx.abort()
        return
      }
      try{
        store.put({...s,revision:revision+1},slot)
        store.put(slotSummary(s),'summary-'+slot)
        store.put(revision+1,key)
      }catch(e){tx.abort();reject(e)}
    }
    tx.oncomplete=()=>{s.revision=revision+1;resolve()}
    tx.onabort=()=>reject(tx.error||Error('The league could not be saved.'))
  })
}

// Look up numeric slot keys without deserializing ten full league histories.
export async function usedSlots(){
  const database=await db()
  return new Promise((resolve,reject)=>{
    const req=database.transaction('seasons').objectStore('seasons').getAllKeys(IDBKeyRange.bound(1,10))
    req.onsuccess=()=>resolve(new Set(req.result))
    req.onerror=()=>reject(req.error)
  })
}

export async function deleteSlot(slot,revision){
  const database=await db()
  return new Promise((resolve,reject)=>{
    const tx=database.transaction('seasons','readwrite'),store=tx.objectStore('seasons')
    const key='revision-'+slot,req=store.get(key)
    req.onsuccess=()=>{
      if(req.result==null||req.result!==revision){
        reject(Error('This league changed in another tab. Reopen it before deleting.'))
        tx.abort()
        return
      }
      store.delete(slot);store.delete(key);store.delete('backup-'+slot);store.delete('summary-'+slot)
    }
    tx.oncomplete=()=>resolve()
    tx.onabort=()=>reject(tx.error||Error('The league could not be deleted.'))
  })
}

// Keep one recovery point per slot. A restore exchanges snapshots, so
// restoring again undoes it. Revision checks protect open tabs.
export async function checkpoint(slot,revision,restore=false){
  const database=await db()
  return new Promise((resolve,reject)=>{
    const tx=database.transaction('seasons','readwrite'),store=tx.objectStore('seasons')
    const key='backup-'+slot,primary=store.get(slot)
    const copy=restore?store.get(key):null
    const version=store.get('revision-'+slot)
    let problem=''
    version.onsuccess=()=>{
      if(!primary.result||version.result!==revision)problem='Reopen this league before changing its backup.'
      else if(restore&&!copy.result)problem='This league has no backup yet.'
      if(problem){tx.abort();return}
      store.put(primary.result,key)
      if(restore){
        store.put({...copy.result,revision:revision+1},slot)
        store.put(slotSummary(copy.result),'summary-'+slot)
        store.put(revision+1,'revision-'+slot)
      }
    }
    tx.oncomplete=()=>resolve()
    tx.onabort=()=>reject(Error(problem||tx.error?.message||'Unable to update the backup.'))
  })
}
