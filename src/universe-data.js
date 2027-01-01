import {teams} from './data/teams.js'

export const divisions=['New England','Northeast','Atlantic','Southeast','Great Lakes',
  'Northern Plains','Heartland','Southwest','Pacific','Mountain']
export const conferences=['American','National']
export const groups=['ME VT NH MA RI','NY CT NJ PA DE','VA MD WV NC SC','GA FL AL MS TN',
  'OH MI IN KY IL','MN WI IA ND SD','NE KS MO OK AR','TX LA NM AZ CO','CA OR NV HI UT',
  'AK WA ID MT WY'].map(row=>row.split(' ').map(id=>teams.findIndex(t=>t.id===id)))
export const division=i=>groups.findIndex(ids=>ids.includes(i))
export const conference=i=>Math.floor(division(i)/5)
export const levels=['Major league','AAA','AA','Rookie']
export const stages=['Wild card','Division series','Conference final','States Cup']
export const needed=[2,3,4,4]
export const occasions={0:'Opening Day',24:'State pride series',40:'Rivalry weekend',50:'All-Star break',74:'Trade deadline',96:'Final series'}
const towns=[
 'Montgomery|Mobile','Fairbanks|Juneau','Tucson|Mesa','Fayetteville|Hot Springs','Sacramento|Fresno',
 'Colorado Springs|Boulder','New Haven|Bridgeport','Dover|Newark','Orlando|Jacksonville','Savannah|Athens',
 'Hilo|Kailua-Kona','Idaho Falls|Twin Falls','Springfield|Peoria','Fort Wayne|South Bend','Cedar Rapids|Davenport',
 'Topeka|Lawrence','Lexington|Bowling Green','Baton Rouge|Lafayette','Bangor|Augusta','Annapolis|Frederick',
 'Worcester|Springfield','Grand Rapids|Lansing','St. Paul|Duluth','Gulfport|Hattiesburg','Kansas City|Springfield',
 'Billings|Missoula','Lincoln|Kearney','Reno|Carson City','Concord|Nashua','Trenton|Atlantic City',
 'Santa Fe|Las Cruces','Rochester|Syracuse','Raleigh|Asheville','Bismarck|Minot','Columbus|Toledo',
 'Oklahoma City|Norman','Eugene|Bend','Philadelphia|Erie','Warwick|Newport','Columbia|Greenville',
 'Sioux Falls|Pierre','Memphis|Knoxville','Dallas|San Antonio','Ogden|Provo','Montpelier|Rutland',
 'Richmond|Roanoke','Spokane|Tacoma','Morgantown|Huntington','Madison|Green Bay','Casper|Laramie'
]
const nick=['Railers','Hawks','Owls','Foxes','Spurs','Storm','Pilots','Oaks','Bears','Falcons','Millers','Rooks','Rockets','Arrows','Knights','Aces','Racers','Sparks','Stags','Rangers','Lynx','Express','Stars','Wolves','Bats','Hounds','Caps','Comets','Crows']
export function affiliate(i,level){
  const t=teams[i]
  if(!level)return t
  const city=level===3?t.city:towns[i].split('|')[level-1]
  const nickname=level===3?'Academy':nick[(i*7+level*11)%nick.length]
  return {...t,city,nickname,affiliateLevel:level,seed:(t.seed+level*523)>>>0,stadium:city+' '+['','Field','Park','Complex'][level],
    primary:level===1?t.secondary:t.primary,secondary:level===1?t.primary:t.secondary}
}

// Coordinates for the league map, Alaska and Hawaii in the lower left inset.
export const locations=[[72,70],[9,88],[21,65],[61,62],[6,47],[34,46],[93,27],[87,40],[81,87],[78,69],
 [23,92],[20,25],[65,39],[70,40],[56,34],[46,49],[72,50],[62,79],[97,8],[85,40],
 [94,22],[71,26],[54,17],[67,72],[59,48],[30,15],[46,38],[14,42],[94,15],[89,34],
 [33,67],[87,24],[84,55],[45,15],[75,38],[49,60],[7,22],[83,33],[96,26],[82,62],
 [45,26],[71,57],[48,77],[24,44],[91,14],[83,47],[10,8],[78,45],[62,23],[34,31]]

function pairs(n,r){
  const a=[n-1,...Array.from({length:n-1},(_,i)=>(i+r)%(n-1))]
  return a.slice(0,n/2).map((x,i)=>[x,a[n-i-1]])
}
// Fifteen home-and-away series. Eight 4-game division series, two
// cross-division 4-game series, and twenty 3-game inter-division series.
// Version one is retained for games already in progress on older saves.
export function calendar(year,version=2){
  const blocks=[]
  for(let r=0;r<15;r++){
    const fixtures=[]
    if(r%3===0){
      const byes=[]
      for(const group of groups)for(const [a,b] of pairs(6,r/3+(version>=2?year%5:0))){
        if(a===5)byes.push(group[b])
        else fixtures.push([group[a],group[b]])
      }
      for(const [a,b] of pairs(10,r/3+year))fixtures.push([byes[a],byes[b]])
    }else{
      const n=r-1-Math.floor(r/3)
      for(const [a,b] of pairs(10,n+year))for(let j=0;j<5;j++)
        fixtures.push([groups[a][j],groups[b][(j+year+(version>=2?2*n:n))%5]])
    }
    blocks.push(fixtures.map(([a,b],j)=>(j+r+year)%2?[b,a]:[a,b]))
  }
  const days=[]
  // Shuffle whole series without spending any of the simulation's random draws.
  let seed=Math.imul(year,0x9e3779b1)>>>0
  const draw=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const meetings=blocks.map(set=>new Set(set.map(([a,b])=>Math.min(a,b)*50+Math.max(a,b))))
  const distinct=(a,b)=>![...meetings[a]].some(key=>meetings[b].has(key))
  // Back up one series if the last two slots would repeat a matchup.
  function order(previous,remaining){
    if(!remaining.length)return []
    const choices=remaining.filter(r=>previous==null?r===0:distinct(previous,r))
    while(choices.length){
      const [r]=choices.splice(Math.floor(draw()*choices.length),1)
      const rest=order(r,remaining.filter(n=>n!==r))
      if(rest)return [r,...rest]
    }
  }
  let previous
  for(let half=0;half<2;half++){
    const original=blocks.map((_,i)=>i)
    for(const r of version>=2?order(previous,original):original){
      const match=half?blocks[r].map(([a,b])=>[b,a]):blocks[r]
      for(let k=0;k<(r%3===0?4:3);k++)days.push(match)
      previous=r
    }
  }
  return days
}
export function dateLabel(year,day){
  const date=new Date(Date.UTC(year,3,1+day+Math.floor(day/7)+(day>=50?4:0)))
  return date.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
}
