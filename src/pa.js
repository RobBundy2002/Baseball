// Only these fixed clip IDs can ever turn into public requests. A custom name
// is looked up in memory and is never interpolated into an asset URL.
const first="alina andre archer avery brooke cameron carmen carter cole dylan eli elise evan evelyn hannah jalen jordan jules kai keiko keira lily logan mason maya mia micah miles naomi nico noah olivia rafael reese riley samira sydney taylor theo valeria".split(' ')
const last="bennett bishop burke cruz dawson delgado ellis fields foster hawkins hendrix hollis keane kim maddox mercer navarro parks price reyes sato tucker vega wilder".split(' ')
const local=new Map()
const normalize=s=>s.trim().toLowerCase().replace(/\s+/g,' ')
if(typeof window!=='undefined'&&import.meta.env.DEV&&['localhost','127.0.0.1'].includes(location.hostname)){
  try{
    const r=await fetch(import.meta.env.BASE_URL+'local-announcer.json',{
      headers:{'X-Local-Roster':'1'},mode:'same-origin',cache:'no-store'
    })
    if(r.ok)for(const [name,wav] of Object.entries(await r.json())){
      if(typeof wav==='string'&&wav.startsWith('UklGR'))local.set(normalize(name),{wav})
    }
  }catch{ /* Local recordings are optional. */ }
}

export function playerName(person){
  if(!person?.name)return []
  const name=normalize(person.name)
  if(local.has(name))return [local.get(name)]
  const parts=name.split(' ')
  if(parts.length!==2)return []
  const a=first.indexOf(parts[0]),b=last.indexOf(parts[1])
  return a<0||b<0?[]:['given-'+a,'family-'+b]
}

export function playerCall(person,role,variation=0){
  const name=playerName(person)
  if(role==='starter')return name.length?['opening-12',...name]:['opening-17']
  if(role==='cage')return name.length?['opening-10',...name]:['opening-16']
  if(role==='relief')return name.length?['lead-9',...name]:['calls-35']
  return name.length?['lead-'+(variation%6),...name]:['lead-11']
}
