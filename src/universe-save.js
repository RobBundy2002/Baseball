// Keep this separate from franchise and exhibition checkpoints. One
// transaction protects both the revision and the full season snapshot.
let connection
// Sealed seasons are immutable. Keep the mutable voting data with the league.
// Cache ownership only after commit, never across databases or league slots.
const sealed=new WeakMap()
const archivePrefix=slot=>'archive:'+slot+':'
const archives=slot=>IDBKeyRange.bound(archivePrefix(slot),archivePrefix(slot)+'\uffff')
function collectArchives(store,slot,keep){
  const keys=store.getAllKeys(archives(slot))
  keys.onsuccess=()=>{for(const k of keys.result)if(!keep.has(k))store.delete(k)}
}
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
    const tx=database.transaction('seasons'),store=tx.objectStore('seasons'),req=store.get(slot)
    let problem
    req.onsuccess=()=>{
      const s=req.result
      if(!s?.archiveKeys)return // original single-object save
      s.archiveKeys.forEach((key,i)=>{
        const read=store.get(key)
        read.onsuccess=()=>{
          const report=read.result
          if(!report||report.year!==s.history[i].year){
            problem=Error('An archived season is missing. Restore a league backup.')
            tx.abort()
            return
          }
          Object.assign(report,s.history[i])
          s.history[i]=report
          sealed.set(report,{key,slot})
        }
      })
      delete s.archiveKeys
    }
    tx.oncomplete=()=>resolve(req.result)
    tx.onabort=()=>reject(problem||tx.error||Error('Could not open this league.'))
  })
}
export async function saveSlot(slot,s){
  const database=await db()
  return new Promise((resolve,reject)=>{
    const tx=database.transaction('seasons','readwrite'),store=tx.objectStore('seasons')
    const key='revision-'+slot,req=store.get(key)
    const revision=s.revision||0,pending=[]
    req.onsuccess=()=>{
      if((req.result||0)!==revision){
        reject(Error('This league changed in a different tab. Reopen it before simulating.'))
        tx.abort()
        return
      }
      try{
        const root={...s,revision:revision+1}
        if(s.history?.length){
          root.archiveKeys=s.history.map((report,index)=>{
            const prior=sealed.get(report)
            if(prior?.slot===slot)return prior.key
            const key=archivePrefix(slot)+(revision+1)+':'+index
            store.put(report,key)
            pending.push([report,{slot,key}])
            return key
          })
          root.history=s.history.map(({year,ballot})=>({year,ballot}))
        }
        store.put(root,slot)
        if(pending.length){
          const backup=store.get('backup-'+slot)
          backup.onsuccess=()=>collectArchives(store,slot,new Set([...root.archiveKeys,...(backup.result?.archiveKeys||[])]))
        }
        store.put(slotSummary(s),'summary-'+slot)
        store.put(revision+1,key)
      }catch(e){tx.abort();reject(e)}
    }
    tx.oncomplete=()=>{
      for(const [report,ref] of pending)sealed.set(report,ref)
      s.revision=revision+1;resolve()
    }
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
      store.delete(archives(slot));store.delete(slot);store.delete(key);store.delete('backup-'+slot);store.delete('summary-'+slot)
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
      if(!restore)collectArchives(store,slot,new Set(primary.result.archiveKeys||[]))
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
