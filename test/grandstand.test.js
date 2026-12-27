import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {teams} from '../src/data/teams.js'
import {blueprint} from '../src/park-venue.js'
import {standProfile,grandstand} from '../src/grandstand.js'
import {canopyTravel,slidingRoof} from '../src/park-canopy.js'

test('every club has a distinct grandstand, with a lower historic roof',()=>{
  const profiles=teams.map(t=>standProfile(t,blueprint(t)))
  assert.equal(new Set(profiles.map(p=>p.kind)).size,6)
  assert.equal(new Set(profiles.map(p=>[p.kind,p.rows,p.reach,p.height].join('/'))).size,50)
  for(const p of profiles){
    assert.ok(p.reach>6&&p.height>1.4&&p.rows>=8)
    assert.ok([p.frame,p.roof,p.edge,p.masonry,p.lining].every(c=>/^#[0-9a-f]{6}$/.test(c)))
  }
  const old=standProfile({...teams[0],historic:true},blueprint(teams[0]))
  assert.equal(old.kind,'crown')
  assert.equal(old.rows,7)
})

test('all 50 grandstands have finite geometry, numbered portals and joined baseline rails',()=>{
  for(const team of teams){
    const points=[],leaves=[],labels=[]
    const stands=grandstand(team,blueprint(team),{
      panel:(c,...pts)=>points.push(...pts),
      beam:(c,a,b,w)=>points.push(a,b,[w]),
      put:(type,c,...args)=>points.push(args),
      seat:(n,y,d)=>[n.x+d,y+2,n.z],
      night:team.index%2===0
    })
    const nodes=[-87,-76,-65].map(z=>({x:50,z,zone:'line'}))
    const travel=canopyTravel(team)
    for(let i=0;i<2;i++){
      const a=nodes[i],b=nodes[i+1]
      stands.bay({a,b,y:16,r:20,top:8,leaves,travel,i})
      stands.suites(a,b,8,11,i)
      stands.tunnel(a,b,5,3,i,i===1,{label:(l,r,n)=>labels.push(n)})
    }
    assert.deepEqual(labels,[101,202])
    assert.ok(points.length>100&&points.every(p=>p.every(Number.isFinite)),team.id)
    assert.equal(leaves.length,travel?2:0)
    if(travel){
      assert.deepEqual(leaves[0][1],leaves[1][0])
      assert.deepEqual(leaves[0][3],leaves[1][2])
    }
  }
})

test('telescoping leaves extend down the rail without stretching their glass panes',()=>{
  const root=new T.Group(),team=teams.find(t=>t.id==='WA')
  const move=slidingRoof(root,team,[[[3,12,1],[4,12,1],[3,13,8],[4,13,8]]])
  assert.equal(root.children.length,1)
  const mesh=root.children[0],g=mesh.geometry
  const closed=g.morphAttributes.position[0],open=g.attributes.position
  const depth=(p,i)=>Math.hypot(p.getY(i)-p.getY(i+3),p.getZ(i)-p.getZ(i+3))
  for(let i=0;i<open.count;i+=4)assert.ok(Math.abs(depth(open,i)-depth(closed,i))<1e-5)
  assert.ok(new T.Box3().setFromBufferAttribute(closed).max.z>new T.Box3().setFromBufferAttribute(open).max.z+4)
  move(0,0)
  assert.equal(mesh.morphTargetInfluences[0],0)
  move(0,1)
  assert.equal(mesh.morphTargetInfluences[0],1)
})
