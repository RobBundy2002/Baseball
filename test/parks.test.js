import test from 'node:test'
import assert from 'node:assert/strict'
import {teams} from '../src/data/teams.js'
import {design,bearing,wallPanel,cap,fence} from '../src/data/parks.js'
import {boardLayout,seating,rearRail} from '../src/video-wall.js'
import {landmark} from '../src/plays.js'

test('50 surveys with matching caps, ray intersections and scoreboard hits',()=>{
  const layouts=new Set(),positions=new Set()
  for(const team of teams){
    layouts.add(design(team.id).stakes.join(','))
    const board=boardLayout(team)
    positions.add(board.a)
    for(let i=0;i<24;i++){
      const a=bearing(i),b=bearing(i+1)
      for(const f of [0,.25,.5,.75]){
        const angle=a+f*(b-a),{u,height}=wallPanel(team,angle)
        const x=(1-u)*Math.sin(a)*fence(team,a)+u*Math.sin(b)*fence(team,b)
        assert.ok(Math.abs(x-Math.sin(angle)*fence(team,angle))<1e-6,team.id)
        assert.ok(Math.abs(height-((1-u)*cap(team,i)+u*cap(team,i+1)))<1e-6,team.id)
      }
    }
    const play={angle:board.a,wall:fence(team,board.a),air:7,flight:t=>t*30,elev:()=>board.y}
    const hit=landmark({opts:{home:team},play})
    assert.equal(hit?.name,'Scoreboard',team.id)
    const point=board.point(0,board.y,.9)
    assert.ok(hit.point.every((v,i)=>Math.abs(v-point[i])<.001),team.id)
  }
  assert.equal(layouts.size,50)
  assert.equal(positions.size,50)
})

test('a 14-foot liner clears the Buffalo porch but stays in play at the Boston wall',()=>{
  const team=id=>teams.find(t=>t.id===id)
  assert.ok(wallPanel(team('NY'),.70).height<14*.3048)
  assert.ok(wallPanel(team('MA'),-.70).height>14*.3048)
  assert.equal(team('VA').dims[1],409)
})

test('scoreboard and every roof ad clear the back row and the upper decks',()=>{
  for(const team of teams){
    const {screen,ads,open}=seating(team)
    for(const item of [screen,...ads]){
      const {yaw=item.a,h,y,bays}=item
      const [sx,,sz]=item.point(0,0)
      const depth=([x,,z])=>(sx-x)*Math.sin(yaw)-(sz-z)*Math.cos(yaw)
      assert.ok(bays.length>0)
      const left=rearRail(team,bays[0]),right=rearRail(team,bays.at(-1)+1)
      assert.ok(Math.abs(depth(left)-depth(right))<1e-6,team.id)
      for(const i of bays){
        assert.ok(open.has(i))
        for(const k of [i,i+1]){
          const rail=rearRail(team,k),top=rail[1]
          assert.ok(depth(rail)>(item===screen?1.3:.4),team.id)
          if(item===screen)assert.ok(y-h/2>top+1.2,team.id)
          else assert.ok(Math.abs(y-h/2-top)<1e-6,team.id)
        }
      }
    }
  }
})

test('all outfield bays use uninterrupted padding, including classic parks',()=>{
  for(const team of teams)for(const historic of [false,true]){
    for(let i=0;i<24;i++){
      assert.equal(wallPanel({...team,historic},bearing(i+.5)).material,'padding',team.id)
    }
  }
})
