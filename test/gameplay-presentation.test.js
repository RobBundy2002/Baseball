import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {breakChance} from '../src/batting.js'
import {looseBat} from '../src/field-effects.js'
import {finishScene} from '../src/celebration.js'
import {plateTime} from '../src/finish.js'
import {teams} from '../src/data/teams.js'

test('jammed contact is usually intact, including hard pitches',()=>{
  assert.equal(breakChance(.73,99,.4),0)
  assert.equal(breakChance(1,89,.4),0)
  assert.equal(breakChance(1,100,.63),0)
  assert.ok(breakChance(.9,96,.4)>0)
  for(let i=0;i<=200;i++)assert.ok(breakChance(i/100,105,.23)<=.06)
})

test('dropped and tossed bats start on the grip, clear the clay and settle',()=>{
  for(const toss of [true,false])for(const side of [1,-1]){
    const mesh=new T.Object3D(),origin=new T.Vector3(.6,1.13,.19)
    const axis=new T.Vector3(side,.9,-.6).normalize()
    const end=y=>new T.Vector3(0,y,0).applyQuaternion(mesh.quaternion).add(mesh.position)
    for(let i=0;i<180;i++){
      looseBat(mesh,origin,axis,side,i/60,toss)
      if(!i)assert.ok(end(.5).distanceTo(origin)<1e-8)
      assert.ok(end(0).y>=.026&&end(.858).y>=.033)
    }
    assert.ok(Math.abs(end(0).y-end(.858).y)<.001)
  }
})

test('home run and walk-off scenes keep the hero in frame with the cooler only for walk-offs',()=>{
  const offense=teams[1],hitter=offense.roster[3]
  for(const [homer,walkoff] of [[true,false],[true,true],[false,true]]){
    const view={crew:new T.Group(),models:new Map(),park:{userData:{}},camera:{aspect:1.8},shot(a,b){
      assert.ok(a.distanceTo(b)>2)
    }}
    const g={offense,half:1,hitter,walkoff,play:{homer,runners:[{player:hitter,pos:homer?.23:1,start:0}]}}
    for(const offset of [.12,.36,1.3,2.5,3.2]){
      g.age=(homer?plateTime(g):3)+offset
      g.time=g.age+28
      finishScene(view,g,g.time,.033)
      assert.ok(view.models.get('finish|'+hitter.id).root.visible)
    }
    assert.equal(view.models.has('cooler'),walkoff)
    assert.ok(view.crew.children.filter(c=>c.visible).length>=5)
  }
})

test('walk-off teammates arrive in waves and celebrate around the final landing point',()=>{
  const offense=teams[1],hitter=offense.roster[3]
  const g={offense,half:1,hitter,walkoff:true,play:{homer:true,runners:[{player:hitter,pos:.23,start:0}]}}
  const view={crew:new T.Group(),models:new Map(),park:{userData:{}},camera:{aspect:1.8},shot(){}}
  for(const p of offense.roster){
    const root=new T.Group(),head=new T.Object3D()
    root.add(head);view.crew.add(root)
    view.models.set('finish|'+p.id,{root,head,pose(t,opts){this.opts=opts}})
  }
  const landings=new Map()
  for(let frame=0;frame<=80;frame++){
    g.age=plateTime(g)+4+frame*.05
    g.time=g.age+28
    finishScene(view,g,g.time,.05)
    for(const actor of view.models.values()){
      const pile=actor.opts?.pile
      if(pile?.weight>.9&&!landings.has(pile.role))landings.set(pile.role,g.age)
    }
  }
  assert.ok(landings.get('top')>landings.get('cross')+.2)
  const center=view.models.get('finish|'+hitter.id).root.position
  const crew=[...view.models.values()].filter(a=>a.opts?.pile)
  assert.ok(crew.filter(a=>a.opts.celebrate>.5).length>=2)
  for(const {root,opts} of crew){
    if(['top','cross'].includes(opts.pile.role))assert.ok(root.position.distanceTo(center)<.78)
    if(opts.pile.role==='knee'){
      const toCenter=center.clone().sub(root.position).normalize()
      assert.ok(toCenter.dot(root.getWorldDirection(new T.Vector3()))>.9)
    }
  }
})
