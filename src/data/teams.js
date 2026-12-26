import {initialDesign} from '../club-design.js'
import {design} from './parks.js'
export {fence} from './parks.js'
import {defaultAppearance,skinTones,hairColors,athleteChoices,measurements} from '../appearance.js'

const rows = [
  ['Alabama','Birmingham','Iron Hammers','Forge Hound','Foundry Field','forest'],
  ['Alaska','Anchorage','Aurora Foxes','Arctic Fox','Aurora Basin','arctic'],
  ['Arizona','Phoenix','Dust Devils','Desert Hawk','Copper Mesa Park','desert'],
  ['Arkansas','Little Rock','River Runners','River Otter','Delta Bend Stadium','river'],
  ['California','San Diego','Pacific Breakers','Sea Lion','Pacific Crown Park','coast'],
  ['Colorado','Denver','Summit Owls','Snowy Owl','Continental Divide Field','mountain'],
  ['Connecticut','Hartford','Nutmeg Navigators','Harbor Seal','Nutmeg Harbor Park','coast'],
  ['Delaware','Wilmington','Blue Coast Captains','Osprey','First State Landing','bay'],
  ['Florida','Tampa','Suncoast Manatees','Manatee','Gulf Lantern Stadium','tropical'],
  ['Georgia','Atlanta','Peachtree Firebirds','Firebird','Piedmont Orchard Park','forest'],
  ['Hawaii','Honolulu','Volcano Royals','Nene Goose','Pacific Ember Grounds','island'],
  ['Idaho','Boise','Sawtooth Stags','Elk','Sawtooth Crown Field','mountain'],
  ['Illinois','Chicago','Lakefront Riveters','Coyote','Foundry Skyline Park','urban'],
  ['Indiana','Indianapolis','Heartland Racers','Fox','Crossroads Stadium','prairie'],
  ['Iowa','Des Moines','Cornfield Corsairs','Red-Tailed Hawk','Golden Row Grounds','prairie'],
  ['Kansas','Wichita','Windrider Comets','Prairie Dog','Prairie Sky Park','prairie'],
  ['Kentucky','Louisville','Bluegrass Stallions','Thoroughbred','Bluegrass Lantern Field','rolling'],
  ['Louisiana','New Orleans','Bayou Egrets','Great Egret','Crescent Bayou Grounds','bayou'],
  ['Maine','Portland','Pine Coast Lobsters','Lobster','Granite Tide Park','coast'],
  ['Maryland','Baltimore','Chesapeake Ospreys','Osprey','Chesapeake Beacon Park','bay'],
  ['Massachusetts','Boston','Harbor Pilgrims','Peregrine Falcon','Liberty Beacon Field','urban'],
  ['Michigan','Detroit','Great Lakes Caribou','Caribou','Motor Harbor Park','lake'],
  ['Minnesota','Minneapolis','Northstar Lynx','Lynx','Northstar Aurora Field','lake'],
  ['Mississippi','Jackson','Delta Mudcats','Catfish','Magnolia Bend Park','river'],
  ['Missouri','St. Louis','Gateway Archers','Red Fox','Gateway Foundry Field','urban'],
  ['Montana','Bozeman','Big Sky Ravens','Raven','Big Sky Ridge Park','mountain'],
  ['Nebraska','Omaha','Sandhills Stampede','Bison','Sandhills Crossing','prairie'],
  ['Nevada','Las Vegas','Silver State Jackrabbits','Jackrabbit','Silver Mirage Park','desert'],
  ['New Hampshire','Manchester','White Mountain Wolverines','Wolverine','Granite Summit Grounds','forest'],
  ['New Jersey','Newark','Garden State Titans','Red-Tailed Hawk','Garden Gate Park','urban'],
  ['New Mexico','Albuquerque','Roadrunner Saints','Roadrunner','High Desert Mesa','desert'],
  ['New York','Buffalo','Empire Knights','Snowy Owl','Empire Crown Stadium','urban'],
  ['North Carolina','Charlotte','Cape Fear Flyers','Red Wolf','Blue Ridge Crown Park','forest'],
  ['North Dakota','Fargo','Frostline Bisons','Bison','Frostline Fieldhouse','prairie'],
  ['Ohio','Cincinnati','Buckeye Riveters','White-Tailed Deer','Riverfront Foundry Park','river'],
  ['Oklahoma','Tulsa','Tornado Chasers','Coyote','Red Dirt Cyclone Park','prairie'],
  ['Oregon','Portland','Timber Bears','Black Bear','Cascade Falls Park','forest'],
  ['Pennsylvania','Pittsburgh','Liberty Foundry','Bald Eagle','Three Rivers Forge','urban'],
  ['Rhode Island','Providence','Ocean State Admirals','Harbor Seal','Ocean Lantern Park','coast'],
  ['South Carolina','Charleston','Lowcountry Herons','Blue Heron','Palmetto Tide Grounds','coast'],
  ['South Dakota','Rapid City','Badlands Bison','Bison','Badlands Crown Park','badlands'],
  ['Tennessee','Nashville','Music City Notes','Cardinal','Music Row Ballpark','city'],
  ['Texas','Austin','Lone Star Longhorns','Longhorn','Lone Star Horizon Park','rolling'],
  ['Utah','Salt Lake City','Wasatch Summit','Mountain Goat','Wasatch Sky Park','mountain'],
  ['Vermont','Burlington','Green Mountain Bears','Black Bear','Green Mountain Commons','forest'],
  ['Virginia','Charlottesville','Blue Ridge Falcons','Peregrine Falcon','Old Dominion Overlook','forest'],
  ['Washington','Seattle','Orcas','Orca','Rainline Harbor Park','coast'],
  ['West Virginia','Charleston','Mountain Railers','Black Bear','Appalachian Switchyard','forest'],
  ['Wisconsin','Milwaukee','Dairyland Waves','Badger','Cream City Lake Park','lake'],
  ['Wyoming','Cheyenne','High Plains Outlaws','Pronghorn','High Plains Frontier Park','prairie']
];

const palette = [
  ['#dc6046','#f4cf85'], ['#5dc2b7','#172d45'], ['#d68d43','#172b3d'], ['#72bd8a','#263f56'],
  ['#5f9fca','#f5d69e'], ['#a78bd0','#d8c7a5'], ['#db8b58','#213653'], ['#e5b34b','#31506a'],
  ['#3faeaa','#ebcf8c'], ['#d66e69','#e3bb62'], ['#4ca8c0','#f0a15c'], ['#ad8050','#cddbe2'],
  ['#bd634f','#8fc4d5'], ['#5a9b73','#e2c777'], ['#ccad52','#5f7c69'], ['#d78d5e','#d4cfb2'],
  ['#5e8faf','#d6b55f'], ['#539e91','#e4a86f'], ['#b7645c','#a8d0ce'], ['#477f91','#edc16f']
];

const hash = (text) => {
  let h = [...text].reduce((v, c) => Math.imul(v ^ c.charCodeAt(0), 16777619), 2166136261)
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}
const firstNames = ['Mason','Jordan','Kai','Dylan','Eli','Cameron','Micah','Noah','Jules','Andre','Logan','Rafael','Theo','Miles','Nico','Carter','Evan','Jalen','Cole','Archer'];
const womenNames = ['Naomi','Olivia','Maya','Carmen','Evelyn','Samira','Keira','Valeria','Hannah','Alina','Avery','Brooke','Reese','Riley','Keiko','Elise','Sydney','Taylor','Lily','Mia']
const lastNames = ['Mercer','Delgado','Bishop','Hollis','Maddox','Navarro','Keane','Ellis','Sato','Cruz','Hendrix','Wilder','Bennett','Reyes','Foster','Parks','Kim','Burke','Dawson','Vega','Tucker','Fields','Price','Hawkins'];

export function makeRoster(seed, count=10) {
  const used = new Set()
  const nums = new Set()
  return Array.from({ length: count }, (_, index) => {
    let n = hash(`${seed}-${index}`)
    let name, number
    do {
      n = hash(String(n))
      name = firstNames[n % firstNames.length] + ' ' + lastNames[(n >>> 6) % lastNames.length]
      number = (n % 89) + 1
    } while (used.has(name) || nums.has(number))
    used.add(name)
    nums.add(number)
    // Keep original IDs, numbers and ratings stable when changing presentation.
    const model=(index*7+hash(seed))%16<8?'woman':'man'
    if(model==='woman')name=womenNames[n%womenNames.length]+' '+name.split(' ')[1]
    const id = `${seed}-${index}`
    return {
      id,model,...defaultAppearance(id),
      name, number,
      contact: 48 + ((n >>> 3) % 48),
      power: 42 + ((n >>> 8) % 55),
      speed: 44 + ((n >>> 13) % 54),
      field: 45 + ((n >>> 18) % 53),
      arm: 44 + ((n >>> 22) % 54)
    };
  });
}

// The first eight batting slots are the fielders in scorekeeping order.
// DH bats ninth and the starting pitcher occupies the next slot.
export const positionCodes = ['C','1B','2B','3B','SS','LF','CF','RF','DH','SP','BN','BN','BN','RP','RP','RP']
const validLabel = value => typeof value==='string' && /^[\p{L}\p{M} .’'\-]{1,49}$/u.test(value)
let localClubs = {}
if (typeof window !== 'undefined' && import.meta.env.DEV && ['localhost','127.0.0.1'].includes(location.hostname)) {
  try {
    const response = await fetch(import.meta.env.BASE_URL+'local-roster.json', {
      headers: {'X-Local-Roster':'1'}, mode:'same-origin', cache:'no-store'
    })
    if(response.ok) localClubs = await response.json() ?? {}
    if(Object.keys(localClubs).length){
      const {loadLikenesses}=await import('../local-likeness.js')
      await loadLikenesses(localClubs,positionCodes)
    }
  } catch {
    console.warn('Local roster unavailable. Using the league roster.')
  }
}

export function isLocalStarter(team,index){
  if(index<0||index>=10)return false
  const entry=localClubs[team.id]?.players?.[positionCodes[index]]
  return !!(validLabel(entry?.name)&&entry.name.trim().includes(' '))
}

export function clubRoster(team,count=10) {
  const roster = makeRoster(team.rosterSeed, count)
  const players = localClubs[team.id]?.players
  if (players) roster.slice(0,10).forEach((person,i)=>{
    const entry = players[positionCodes[i]]
    if (!isLocalStarter(team,i)) return
    person.name = entry.name.trim()
    if (['man','woman'].includes(entry.model)) person.model = entry.model
    if (Number.isInteger(entry.skinTone) && entry.skinTone>=0 && entry.skinTone<skinTones.length) person.skinTone = entry.skinTone
    if(Number.isInteger(entry.hairColor)&&hairColors[entry.hairColor])person.hairColor=entry.hairColor
    if(athleteChoices.hairStyle.includes(entry.hairStyle))person.hairStyle=entry.hairStyle
    for(const key of ['eyeWear','facialHair','battingStyle'])if(athleteChoices[key].includes(entry[key]))person[key]=entry[key]
    for(const [key,[min,max]] of Object.entries(measurements)){
      if(Number.isInteger(entry[key])&&entry[key]>=min&&entry[key]<=max)person[key]=entry[key]
    }
    if (validLabel(entry.race)) person.race = entry.race
    for(const key of ['bats','throws'])if(['R','L'].includes(entry[key]))person[key]=entry[key]
    for(const skill of ['contact','power','speed','field','arm']){
      const value=entry[skill]
      if(Number.isInteger(value)&&value>0&&value<=99)person[skill]=value
    }
  })
  return roster
}

const states = 'AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ')
const colors = [
  'ed4235','ff6627','f59122','23cc96','03a6ff','a78aff','eb6642','ffbd2b','21dacc','ef414a',
  'ea5492','ef9e34','ff534c','48bc8c','fbcb32','d08cff','299fee','18c9a8','f14143','32a4d7',
  'e3475c','31a7de','18cbb7','ffa935','f96243','9a8cfa','fb803d','fd4ca8','65c8f2','2dd795',
  'ff964b','6387fc','30caf1','77b763','f23254','fb913f','31c591','ffd12f','438cf5','f1884b',
  'db9657','37b7e5','ef4b31','be72ff','4ab675','fd5834','21d5cb','e1ae55','3f9ef2','f4ab4c'
]
// Fictional skippers follow the club through lineup changes and franchise saves.
const managers=[
  'Wes Whitaker','Cal Hanley','Diego Solís','Lou Briscoe','Vince Serrano',
  'Dean Holloway','Frank Dwyer','Tony Moretti','Luis Ferrer','Marcus Bell',
  'Kenji Mori','Gene Easton','Curt Wallace','Leon Briggs','Jim Talbot',
  'Ray Sutton','Bo Harlan','André Landry','Hal Porter','Otis Coleman',
  'Jack Callahan','Sam Wilkes','Troy Nystrom','Roy Ellis','Art Maddox',
  'Walt Greer','Nate Henson','Hector Vera','Gus Doyle','Al Russo',
  'Jaime Lucero','Victor Padilla','Clay Bennett','Karl Larsen','Mitch Brennan',
  'Tom Raines','Owen Rhodes','Raymond Price','Pete Marino','Silas Boyd',
  'Scott Jensen','Wayne Tucker','Eddie Villarreal','Cole Harmon','Ben Mercer',
  'Russ Colton','Felix Soto','Neal Hays','Dale Fischer','Hank Mercer'
]
export const teams = rows.map(([state, city, nickname, mascot, stadium, biome], index) => {
  const id = states[index], local = localClubs[id]
  const primary = /^#[a-f0-9]{6}$/i.test(local?.primary) ? local.primary : '#' + colors[index]
  const secondary = palette[index % palette.length][1]
  const key = `${state}-${nickname}`;
  const seed = hash(key)
  const roster = clubRoster({id,rosterSeed:key})
  // A new nickname must not reshuffle ratings, audio, stadiums or player IDs.
  if (validLabel(local?.nickname)) nickname = local.nickname
  if (validLabel(local?.mascot)) mascot = local.mascot
  const avg = trait => Math.round(roster.slice(0,9).reduce((a,b)=>a+b[trait],0)/9)
  const {stakes,caps}=design(id)
  const dims=[stakes[0],stakes[4],stakes[8]]
  return initialDesign({ id, manager:managers[index], rosterSeed:key, index, state, city, nickname, mascot, stadium, biome, primary, secondary, seed, roster,
    dims, wall: caps[2]*.3048, ratings: [avg('contact'),avg('power'),roster[9].arm,avg('speed')] })
});
