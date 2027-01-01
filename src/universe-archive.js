import {newStatLine,rates} from './franchise-stats.js'

const clone=value=>globalThis.structuredClone?structuredClone(value):JSON.parse(JSON.stringify(value))
const categories={
  batting:[
    ['avg','Batting average',s=>s.avg,'asc',s=>s.ab>0],
    ['hits','Hits',s=>s.h,'desc',s=>s.h>0],
    ['homeRuns','Home runs',s=>s.hr,'desc',s=>s.hr>0],
    ['rbi','Runs batted in',s=>s.rbi,'desc',s=>s.rbi>0],
    ['runs','Runs',s=>s.r,'desc',s=>s.r>0],
    ['steals','Stolen bases',s=>s.sb,'desc',s=>s.sb>0],
    ['ops','OPS',s=>s.ops,'desc',s=>s.ab>0]
  ],
  pitching:[
    ['era','Earned run average',s=>s.era,'asc',s=>s.outs>0],
    ['strikeouts','Strikeouts',s=>s.so,'desc',s=>s.so>0],
    ['wins','Wins',s=>s.w,'desc',s=>s.w>0],
    ['saves','Saves',s=>s.sv,'desc',s=>s.sv>0],
    ['whip','WHIP',s=>s.whip,'asc',s=>s.outs>0]
  ]
}

function leaders(lines,people){
  const rows=Object.entries(lines||{}).map(([key,line])=>({id:+key,raw:line,stats:rates({...newStatLine(),...line})}))
  return Object.fromEntries(Object.entries(categories).map(([group,items])=>[group,items.map(([key,label,score,direction,eligible])=>({
    key,label,
    leaders:rows.filter(row=>people[row.id]&&(people[row.id].pos===9)===(group==='pitching')&&eligible(row.raw))
      .sort((a,b)=>((score(a.stats)||0)-(score(b.stats)||0))*(direction==='asc'?1:-1)||a.id-b.id)
      .slice(0,5).map(row=>({id:row.id,amount:score(row.stats)}))
  }))]))
}

function archivedBoxes(boxes=[]){
  return boxes.map(day=>day.map(game=>({
    ...game,runs:[...(game.runs||[])],innings:(game.innings||[]).map(row=>[...row]),
    players:(game.players||[]).map(row=>[...row]),hits:(game.hits||[]).map(row=>[...row])
  })))
}

export function snapshotSeasonArchive(s){
  const milestones=(s.news||[]).filter(item=>item.kind==='Milestone'&&item.year===s.year)
  const highlights=(s.news||[]).filter(item=>item.year===s.year&&/ leads the daily highlights$/.test(item.title))
  return {
    archiveVersion:1,
    recordBook:{year:s.year,leaders:leaders(s.lines,s.people),records:clone(s.records||{}),milestones:clone(milestones)},
    boxes:archivedBoxes(s.boxes),
    highlights:clone(highlights)
  }
}

export function seasonRecordBook(s,year=s.year){
  const archived=s.history?.find(item=>item.year===year)?.recordBook
  if(archived)return archived
  return s.year===year?snapshotSeasonArchive(s).recordBook:null
}

export function seasonGames(s,year=s.year,day=null){
  const report=s.history?.find(item=>item.year===year)
  const boxes=report?.boxes??(s.year===year?s.boxes:[])
  if(!Array.isArray(boxes))return []
  if(day==null)return boxes.flat()
  return Number.isInteger(day)&&day>=0?boxes[day]||[]:[]
}

// Index archived hits by player once per season. Keep references to the
// existing box scores out of the save and let closed leagues be collected.
const hitIndexes=new WeakMap()
export function careerHitLocations(s,id){
  const locations=[]
  for(const season of s.history){
    if(!season.boxes)continue
    let index=hitIndexes.get(season)
    if(!index){
      index=new Map()
      for(const day of season.boxes.slice(0,100))for(const game of day){
        for(const hit of game.hits||[]){
          if(!index.has(hit[0]))index.set(hit[0],[])
          index.get(hit[0]).push(hit,game.b)
        }
      }
      hitIndexes.set(season,index)
    }
    const rows=index.get(id)
    if(rows)for(let i=0;i<rows.length;i+=2){
      const hit=rows[i]
      locations.push([hit[2],hit[5],hit[6],rows[i+1]])
    }
  }
  return locations.concat(s.hits?.[id]||[]).filter(([,a,d])=>Number.isFinite(a)&&Number.isFinite(d))
}

export function seasonHighlights(s,year=s.year){
  const report=s.history?.find(item=>item.year===year)
  if(report)return report.highlights||[]
  return s.year===year?(s.news||[]).filter(item=>item.year===year&&/ leads the daily highlights$/.test(item.title)):[]
}
