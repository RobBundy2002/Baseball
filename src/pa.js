// Only these fixed clip IDs can ever turn into public requests. A custom name
// is looked up in memory and is never interpolated into an asset URL.
const first="alina andre archer avery brooke cameron carmen carter cole dylan eli elise evan evelyn hannah jalen jordan jules kai keiko keira lily logan mason maya mia micah miles naomi nico noah olivia rafael reese riley samira sydney taylor theo valeria".split(' ')
const last="bennett bishop burke cruz dawson delgado ellis fields foster hawkins hendrix hollis keane kim maddox mercer navarro parks price reyes sato tucker vega wilder".split(' ')
const local=new Map(),recordings=new Map()
const recordingKey=p=>'slb:pronunciation:'+p.id
export function pronunciation(person){
  const key=recordingKey(person)
  if(!recordings.has(key)){
    try{recordings.set(key,JSON.parse(localStorage.getItem(key)))}catch{return}
  }
  const clip=recordings.get(key)
  if(clip?.name===person.name&&typeof clip.wav==='string'&&clip.wav.startsWith('UklGR'))return clip
}

export async function setPronunciation(person,file){
  const key=recordingKey(person)
  if(!file){localStorage.removeItem(key);recordings.delete(key);return}
  if(file.size>300000)throw Error('Use a WAV recording of the full name under 300 KB.')
  const bytes=new Uint8Array(await file.arrayBuffer())
  if(String.fromCharCode(...bytes.slice(0,4))!=='RIFF'||String.fromCharCode(...bytes.slice(8,12))!=='WAVE')
    throw Error('Choose a WAV recording.')
  const context=new AudioContext()
  try{
    const buffer=await context.decodeAudioData(bytes.slice().buffer)
    if(buffer.duration>1.7)throw Error('Trim the recording to 1.7 seconds or less so it fits the lineup.')
  }finally{await context.close()}
  let data=''
  for(let i=0;i<bytes.length;i+=8192)data+=String.fromCharCode(...bytes.subarray(i,i+8192))
  const clip={name:person.name,wav:btoa(data)}
  localStorage.setItem(key,JSON.stringify(clip))
  recordings.set(key,clip)
}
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

const expanded=new Map("adrian alan alec amir antonio asa asher austin basil beau ben blake brandon brett caleb calvin carlos casey cedric charlie chase christian clay cody colin connor cooper cristian darius david declan derek devin diego dominic drew edgar eduardo elijah emilio eric everett ezra felix fernando finn francisco gabriel george grant harrison hector henry hugo hunter isaac isaiah ivan jake james javier jay jeremy joel john jonah jonathan jorge jose joseph josiah julian justin kaito kevin leo liam louis lucas luis marco marcus mateo max miguel nathan oliver omar oscar owen parker patrick paul pedro quentin ramon raul rhys ricardo roman ruben ryan santiago sean seth simon spencer stefan takumi tanner tariq thomas tyler victor vincent wesley wyatt xavier zachary ada adriana aiko alejandra alex alicia amara amelia ana andrea anika aria audrey autumn bianca blair brianna brielle camila carla cassidy celeste chloe clara daisy dana daniela delilah elena ella emilia emily emma erika eva faith fatima fiona francesca gabriela grace hailey harper hazel helena imani ines isabel jade jasmine jenna jessica julia june kaia karen karina kate kennedy kiara kira layla leah lena leona lucia luna mackenzie maeve maria marina marisol martina mina natalia nina nora paige paloma peyton phoebe priya quinn rachel reina remi renata rosa ruby sabrina sadie sara selena sienna simone sofia stella talia tessa valentina vanessa vera victoria violet vivian willow yuna zara zoe abbott alvarez anders archer armstrong arnold ayala bailey baker banks barrett baxter beck bell benson bowen bradley brooks bryant caldwell campbell carrillo castellanos castillo chen choi clark collins cook costa crawford curtis davis diaz dixon dominguez edwards emerson evans fernandez flores ford freeman garcia gardner gibson gilbert gomez gordon graham greene griffin guerrero hall hamilton harris hayes hill holland howard hughes ito jackson jimenez johnson jones kang kelly khan king kline knight lee lewis lin lopez martin martinez mason matthews medina mendoza miller mitchell morales moreno morgan murphy nelson nguyen nishida ortiz owens palmer park patel patterson perez perry phillips pierce porter powell ramirez ramos reed rivera robinson rodriguez rogers romero ross ruiz russell salazar sanchez santos schmidt scott shah shaw singh smith soto stewart sullivan suzuki tanaka taylor torres turner valdez vargas walker walsh wang ward watson weaver west white williams wilson wood wright young zimmerman acevedo adachi aguilar allen alvarado andersen aquino arai barnes bellini berg campos chang cho conway cortez cross daniels desai duarte dunn estrada fisher flynn franklin fujita gallagher garner gil guzman hoffman hunt ibarra inoue jordan lane lawson liu long mack marshall matsuda mccoy montgomery moore murray nakamura newman ochoa olson ortega page pearson reyes rhodes rios silva stone tan thornton tran wagner wells wu yamamoto yang zhang".split(' ').map((n,i)=>[n,'story-'+(i+2)]))
export function playerName(person){
  if(!person?.name)return []
  const name=normalize(person.name)
  const recording=pronunciation(person)
  if(recording)return [recording]
  if(local.has(name))return [local.get(name)]
  // Prefer exact recordings before matching a printed name with accents or a suffix.
  const parts=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ (jr\.?|sr\.?|ii|iii|iv)$/,'').split(' ')
  if(parts.length<2)return []
  // Keep the first and family name when the roster includes middle initials.
  if(parts.length>2)parts.splice(1,parts.length-2)
  const a=first.indexOf(parts[0]),b=last.indexOf(parts[1])
  const given=a>=0?'given-'+a:last.includes(parts[0])?'family-'+last.indexOf(parts[0]):null
  const family=b>=0?'family-'+b:first.includes(parts[1])?'given-'+first.indexOf(parts[1]):null
  const firstClip=given??expanded.get(parts[0]),lastClip=family??expanded.get(parts[1])
  return firstClip&&lastClip?[firstClip,lastClip]:lastClip?[lastClip]:[]
}

export function playerCall(person,role,variation=0){
  const name=playerName(person)
  if(role==='starter')return name.length?['opening-12',...name]:['opening-17']
  if(role==='cage')return name.length?['opening-10',...name]:['opening-16']
  if(role==='relief')return name.length?['lead-9',...name]:['calls-35']
  return name.length?['lead-'+(variation%6),...name]:['lead-11']
}
