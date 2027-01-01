import {defenseFrame,fieldGuide,receivingBase,firstBaseFrame,homerFrame,flyGlove} from './defense-camera.js'
import {intersectBatter,deflection} from './ball-contact.js'
import {appearanceKey} from './appearance.js'
import {leap} from './plays.js'
import {playReaction} from './crowd.js'
import {wallReach,bobble} from './defense.js'
import {checkedPhase,loadPhase} from './batting.js'
import {leadDistance,jump} from './strategy.js'
import {lanePoint,livePoint,slideLane,clearSlide,plateExit,bendAt,outMomentum,slideTiming} from './basepaths.js'
import {cutAt,runThroughFirst,retiredBatter,hasFinish,visibleRuns} from './finish.js'
import {battingCage,bullpenScene,ceremony,onField,winningLineScene} from './cutscenes.js'
import {downtown} from './downtown.js'
import {warmup} from './pregame.js'
import {insert} from './broadcast-scenes.js'
import {finishScene} from './celebration.js'
import {throwPhase} from './player-motion.js'
import {socketBlend,batteryExit,fieldScale,ballRadius,diveExtension,smooth} from './fielding.js'
import {impactTime,batPhase,boxOffset,boxDepth} from './batting.js'
import * as T from 'three'
import {fieldEffects,looseBat} from './field-effects.js'
import {ballpark,dispose} from './park.js'
import {moundHeight} from './pitching.js'
import {player,catcherRelease} from './player.js'
import {bases} from './ground.js'
import {ballModel,pitchRadius,pitchRotation} from './pitch-ball.js'
import {basepathGuide,runnerShot,runnerToWatch} from './runner-camera.js'
import {runnerPosition,clamp,mix} from './game.js'

const V=T.Vector3, PI=Math.PI
const vec=(x,y,z)=>new V(x,y,z)
const flat=(p,y=0)=>vec(p[0],y,p[1])
const face=(from,to)=>Math.atan2(to[0]-from[0],to[1]-from[1])
function ring(c,w){
  const r=new T.Mesh(new T.RingGeometry(.85,1,56),new T.MeshBasicMaterial({color:c,side:T.DoubleSide,transparent:true,opacity:.88,depthWrite:false}))
  r.rotation.x=-PI/2;r.scale.setScalar(w)
  return r
}
export class View {
  constructor(canvas){
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
    this.renderer.shadowMap.enabled=true
    this.renderer.shadowMap.type=T.PCFShadowMap
    this.scene=new T.Scene()
    this.camera=new T.PerspectiveCamera(44,1,.048,800)
    this.cage=battingCage();this.scene.add(this.cage)
    this.crew=new T.Group();this.scene.add(this.crew)
    this.baseball=ballModel();this.cursor=ring('#8ee5ff',1.19);this.cursor.material.opacity=.91;this.drop=ring('#fff9d0',1.32);this.shade=ring('#151622',.34)
    const arrow=new T.BufferGeometry()
    arrow.setAttribute('position',new T.Float32BufferAttribute([-.72,0,-.46,0,0,.56,.72,0,-.46,0,0,-.12],3))
    arrow.setIndex([0,1,3,1,2,3])
    this.fieldArrow=new T.Mesh(arrow,new T.MeshBasicMaterial({color:0x94eaff,side:T.DoubleSide}))
    this.scene.add(this.baseball,this.cursor,this.drop,this.shade,this.fieldArrow)
    const arc=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(81*3),3))
    this.flightLine=new T.Line(arc,new T.LineBasicMaterial({color:0xd1fa3f,depthTest:false,transparent:true,opacity:.87}))
    this.flightLine.renderOrder=5
    this.landingRing=new T.Mesh(new T.RingGeometry(.76,1,48),
      new T.MeshBasicMaterial({color:0xffd24e,transparent:true,opacity:.91,depthTest:false,depthWrite:false,side:T.DoubleSide}))
    this.landingRing.renderOrder=6
    this.scene.add(this.flightLine,this.landingRing)
    this.ghosts=Array.from({length:8},(_,i)=>{
      const ghost=new T.Mesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:0xffed97,transparent:true,opacity:.38*(1-i/8),depthWrite:false}))
      this.scene.add(ghost);return ghost
    })
    this.trace=[]
    this.labels=document.createElement('div')
    this.labels.className='labels'
    document.querySelector('#app').append(this.labels)
    this.labels.innerHTML='<div class="zone"><i></i><i></i><i></i><i></i><b></b><span></span></div>'
    this.zone=this.labels.querySelector('.zone')
    for(const [key,name] of [['sceneTag','scene-tag'],['landingLabel','landing-readout']]){
      const node=this[key]=document.createElement('div')
      node.className=name;node.hidden=true;this.labels.append(node)
    }
    this.routeGuide=basepathGuide(this.labels)
    this.resize()
    window.addEventListener('resize',()=>this.resize())
  }
  configure({quality='Auto',camera='Broadcast',autoReplay=false,pureBroadcast=false,presentation='Full'}){
    this.reactions=presentation==='Full'&&!pureBroadcast
    this.autoReplay=autoReplay
    this.quality=quality
    this.angle=camera
    this.renderer.shadowMap.enabled=quality!=='Performance'
    this.economy=quality==='Performance'
    this.slowFrames=this.quickFrames=0;this.frameCost=.02;this.autoScale=1
    // Keep retina displays inside the auto budget. Explicit High stays native.
    this.pixelBudget=quality==='Auto'&&navigator.hardwareConcurrency<=4?1350000:
      quality==='Auto'&&navigator.vendor==='Apple Computer, Inc.'&&devicePixelRatio>1?1650000:2100000
    this.resize()
  }
  resize(){
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
    const budget=this.quality==='Performance'?1050000:this.quality==='High'?4300000:this.pixelBudget||2450000
    const minRatio=this.quality==='Performance'?.65:this.quality==='High'?Math.min(1.12,Math.sqrt(2550000/(w*h))):
      Math.min(.9,Math.sqrt(825000/(w*h)))
    const ratio=Math.min(devicePixelRatio,1.85,Math.max(minRatio,Math.sqrt(budget/(w*h))*(this.autoScale||1)))
    if(this.renderer.domElement.width!==Math.floor(w*ratio)||this.renderer.domElement.height!==Math.floor(h*ratio))
      this.renderer.setDrawingBufferSize(w,h,ratio)
    this.camera.aspect=w/h
    this.camera.updateProjectionMatrix()
  }
  setPark(team,time){
    const density=this.quality==='Performance'?8:this.quality==='High'?16:12
    const key=[density,team.id,time,JSON.stringify(team.customPark),team.stadium,!!team.historic,team.turfCut,team.primary,team.secondary,team.universeCity&&JSON.stringify(team.universeCity)].join('|')
    if(key===this.currentPark)return
    this.currentPark=key
    this.fieldPrepared=false
    this.warmLights=[]
    if(this.city){dispose(this.city.scene);this.city=null}
    this.host=team;this.light=time
    if(this.park){
      dispose(this.park)
      this.effects=null
      this.park=null
      this.renderer.renderLists.dispose()
    }
    this.park=ballpark(team,time,density)
    this.park.traverse(o=>{if(o.isLight)this.warmLights.push(o)})
    const turf=this.park.getObjectByName('turf')?.material?.map
    if(turf)turf.anisotropy=Math.min(this.renderer.capabilities.getMaxAnisotropy(),this.quality==='Performance'?4:16)
    this.effects=fieldEffects(this.park)
    this.scene.fog=this.park.userData.fog;this.scene.add(this.park)
    // Upload the stitched ball before the first windup. Only warm up
    // the small group of meshes normally hidden until a live play.
    this.renderer.initTexture(this.baseball.material.map)
    for(const object of [this.baseball,this.shade,this.cursor,this.fieldArrow,this.ghosts[0],this.flightLine,this.landingRing])
      this.renderer.compile(object,this.camera,this.scene)
  }
  shot(pos,focus,fov){
    this.camera.position.copy(pos)
    this.camera.fov=fov
    // Wider park and aerial views use a farther near plane so the depth
    // buffer can distinguish the layered ridges, buildings, and grandstands.
    // Keep the close batting camera's near plane for unobstructed contact shots.
    const span=pos.distanceTo(focus)
    this.camera.near=Math.max(.048,Math.min(.2,span*.0012))
    this.camera.lookAt(focus);this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld()
    this.park.children[0].position.copy(pos)
  }
  releaseGame(){
    this.released?.removeFromParent()
    for(const actor of this.models?.values()??[])dispose(actor.root)
    this.models?.clear()
    this.pendingMotion=[]
    this.pendingMaps=[]
    this.rosterGame=this.lastCut=this.boardGame=this.lastBoard=this.lastReplayAngle=null
    this.released=this.releasePose=this.actorGame=this.lastPlay=this.shoulder=null
    this.batter=this.runners=this.fielders=this.runnerHandoff=null
    this.previousArc=this.boardGame=null
    this.trace=[]
    this.renderer.renderLists.dispose()
  }
  rebuild(g){
    // Shares geometry and materials with the batting actor.
    this.released?.removeFromParent()
    this.released=null
    this.releasePose=null
    const previous=this.models||new Map()
    // Replay camera IDs change per play. Keep the matching rig, mixer
    // and jersey when the underlying game and roster identity still match.
    const source=g.rosterGame??g.cameraId
    if(this.rosterGame!==source){for(const old of previous.values())dispose(old.root);previous.clear()}
    this.models=new Map()
    const add=(kind,person,team=g.defense,detail=true,fieldSlot=-1)=>{
      const key=[kind,fieldSlot,detail,team.id,team.id===g.opts.home.id,person.localId??person.id,person.name,appearanceKey(person)].join('|')
      const actor=previous.get(key)||player(team,team.id===g.opts.home.id,kind,person,detail,fieldSlot)
      previous.delete(key);this.models.set(key,actor)
      this.crew.add(actor.root)
      return actor
    }
    this.fielders=g.fielders.map((_,i)=>add(i===0?'pitch':i===1?'catch':'glove',g.defender(i),g.defense,i<2||this.quality==='High'||!!g.featured?.has(i),i))
    this.batter=add('bat',g.hitter,g.offense)
    if(!g.replay){
      // Reuse the final posed intersection across the crossing ticks, never
      // the earlier CPU swing decision or a different pitch.
      let sampled,point
      g.bodyTrace=pitch=>{
        if(g.age<pitch.wind+.937*pitch.travel)return intersectBatter(this.batter,pitch)
        if(sampled!==pitch){
          point=intersectBatter(this.batter,pitch)
          sampled=pitch
        }
        return point
      }
    }
    this.runners=[g.hitter,...g.on].map((r,i)=>{
      // A result may already have moved players to their destination bases.
      const person=g.play?.runners.find(run=>run.start===i)?.player??r
      if(!person)return null
      // The batter-runner features in the first cut to the bag. Keep
      // this rig through the replay instead of replacing it twice.
      const actor=add('run',person,g.offense)
      actor.runnerId=person.id
      return actor
    })
    for(const unused of previous.values())dispose(unused.root)
    // Bind one player's clips per quiet frame, so contact doesn't build
    // nine animation mixers and their track bindings at once.
    this.pendingMotion=g.cage?[]:[...this.fielders,...this.runners.filter(Boolean)].filter(actor=>!actor.motionReady)
    // Hidden runners enter on the contact frame. Upload their uniform and
    // face maps incrementally while the pitcher is getting set.
    const maps=new Set()
    for(const actor of this.runners)actor?.root.traverse(node=>{
      const map=node.material?.map
      if(map?.image?.width&&!this.renderer.properties?.has?.(map))maps.add(map)
    })
    this.pendingMaps=[...maps]
    this.batter.prepareMotion(['Idle_Stance','Swing','Bunt'])
    this.fielders[0].prepareMotion(['Pitch_Windup'])
    this.rosterKey=this.lineupKey(g)
    this.lastHalf=g.half
    this.actorGame=g.cameraId
    this.rosterGame=source
    this.trace=[]
  }
  lineupKey(g){
    return [g.hitter.id,g.pitcher.id,...g.on.map(r=>r?.id)].join('|')
  }
  project(x,y,z){
    const p=vec(x,y,z).project(this.camera)
    return {x:(1+p.x)*innerWidth/2,y:(1-p.y)*innerHeight/2,visible:p.z<1&&p.z>-1}
  }
  strikeZone(g){
    const a=this.project(-.284,1.459,0),b=this.project(.284,.595,0)
    const cx=(a.x+b.x)/2,cy=(a.y+b.y)/2,w=Math.abs(a.x-b.x),h=b.y-a.y
    this.screen={cx,cy,w,h,dir:g.hitting||g.replayAngle==='Zone'||this.angle==='Behind plate'?1:-1}
    const released=!g.replay&&g.phase==='delivery'&&g.age>=g.pitch.wind
    this.zone.classList.toggle('released',released)
    Object.assign(this.zone.style,{left:cx+'px',top:cy+'px',width:w+'px',height:h+'px'})
    const marker=(el,x,y)=>{
      el.style.left=(50+50*x*this.screen.dir)+'%';el.style.top=(50-50*y)+'%'
    }
    const aim=this.zone.querySelector('b')
    aim.hidden=g.managing||!!g.path&&(g.hitting?g.autoBat:g.autoPitch)||g.phase==='result'||g.replay||released&&!g.hitting
    marker(aim,...(g.swing&&g.hitting?g.swing.aim:g.aim))
    const loc=this.zone.querySelector('span')
    const assist=g.hitting&&!g.replay&&Number(g.opts.level)===0&&g.phase==='delivery'&&!!g.pitch
    loc.hidden=!assist&&g.phase!=='result'&&!(g.replay&&g.replayAngle==='Zone'&&(g.play||g.age>g.pitch.wind+g.pitch.travel-.04))
    loc.classList.toggle('forecast',assist)
    this.zone.classList.toggle('rookie',assist)
    if(!assist)loc.classList.remove('now')
    if(assist){
      const left=g.pitch.travel+g.pitch.wind-g.age
      loc.style.setProperty('--size',clamp((left-impactTime)*4.5+1,1,2.65))
      loc.classList.toggle('now',Math.abs(left-.176)<.116)
    }
    if(g.pitch)marker(loc,g.pitch.x,g.pitch.y)
  }
  aim(x,y){
    const {cx,cy,w,h,dir}=this.screen
    return [2*(x-cx)/w*dir,2*(cy-y)/h]
  }
  openingShot(age,dt){
    const u=smooth(clamp(age/10.2))
    // Stay on the field side of the roof line, with home plate behind us.
    const camera=()=>[vec(-21+33*u,25-12*u,11+4*u),vec(1-9*u,6,-65-15*u),Math.max(51-9*u,60/this.camera.aspect)]
    this.render(null,age,dt,0,camera)
  }
  render(g,t,dt,intro=0,parkShot=this.tourShot){
    this.sceneTag.hidden=this.landingLabel.hidden=true
    // Leave the simulation rate alone. On slow GPUs reduce pixel work before the first pitch.
    if(g&&!g.replay&&dt>0&&dt<.2&&this.quality==='Auto'){
      this.frameCost+=(Math.min(.08,dt)-this.frameCost)*.09
      this.slowFrames=this.frameCost>.026?this.slowFrames+1:Math.max(0,this.slowFrames-2)
      this.quickFrames=this.frameCost<.020?this.quickFrames+1:0
      // Changing the drawing buffer during contact can clear the canvas.
      // Measure continuously but only resize between pitches.
      const safe=!intro&&(g.phase==='ready'||g.phase==='change'||g.phase==='result'&&g.age>.62)
      if(safe&&this.slowFrames>=9&&this.autoScale>.68){
        if(this.autoScale>.9)this.autoScale=.86
        else {this.autoScale=this.economy?.68:.79;this.economy=true}
        this.slowFrames=this.quickFrames=0;this.frameCost=.025;this.resize()
      }else if(safe&&this.quickFrames>=320&&(this.economy||this.autoScale<1)&&g.phase==='ready'){
        if(this.economy&&this.autoScale<1){this.autoScale=.9;this.economy=false}
        else {this.autoScale=this.economy?.82:1;this.economy=false}
        this.quickFrames=0;this.resize()
      }
    }
    const age=intro?this.pregame?.source:null
    const tour=!g&&this.downtownTour
    const flying=tour?.fly||age>=4&&age<13
    if(tour||age!=null&&age<13){
      this.zone.hidden=true
      this.routeGuide()
      this.city??=downtown(this.host,this.light)
      const loop=tour&&!tour.reduced?(performance.now()*.001-tour.start)%16:0
      if(flying){
        this.crew.visible=this.cage.visible=this.baseball.visible=this.shade.visible=false
        this.park.userData.animate(t,0,null,this.economy)
        this.city.fly(this,tour?(tour.reduced?6:loop%10):age-4)
        return
      }
      this.city.shot(this.camera,tour?(tour.reduced?6:loop<9?4+loop*.6:(loop-9)*.56):age)
      this.renderer.render(this.city.scene,this.camera)
      return
    }
    if(this.city){dispose(this.city.scene);this.city=null}
    this.cage.visible=!!g?.cage&&!g.opts.derby
    const parkState=intro?Object.assign(Object.create(g),{warming:true,time:this.pregame?.elapsed??t,pregame:this.pregame}):g
    // Routine outs and throws draw a murmur. Save the full reaction for
    // scoring plays, spectacular catches and home runs.
    const reaction=playReaction(g)
    this.park.userData.animate?.(t,reaction,parkState,this.economy)
    if(this.released)this.released.visible=false
    this.effects(g)
    this.routeGuide()
    this.flightLine.visible=this.landingRing.visible=false
    if(g&&!g.replay){g.wet=this.park.userData.wet||0;g.roofClosed=this.park.userData.roof||0}
    const breeze=this.park.userData.gust||0
    this.fieldArrow.visible=this.cursor.visible=this.drop.visible=this.baseball.visible=this.shade.visible=false
    this.ghosts.forEach(o=>o.visible=false)
    this.baseball.material.emissive.setHex(g?.filmFlight&&g.play&&g.phase!=='final'?0xaaa7a1:0)
    const steadyZone=g&&!g.replay&&!intro&&['ready','delivery','meter'].includes(g.phase)&&!g.interview
    if(!steadyZone)this.zone.hidden=true
    this.crew.visible=!!g&&(g.phase!=='change'||!!g.interview)
    if(!g){
      if(this.boardGame){this.park.userData.board();this.boardGame=null}
      const sway=Math.sin(t*.118)*7.4
      if(parkShot)this.shot(...parkShot(t,this.camera.aspect))
      else this.shot(vec(sway,26,32),vec(-sway*.8,12,-59),Math.max(49,61-this.camera.aspect*6))
    }else{
      if(this.actorGame!==g.cameraId||this.lastHalf!==g.half||this.rosterKey!==this.lineupKey(g)&&!['result','final'].includes(g.phase))this.rebuild(g)
      if(this.pendingMotion?.length&&(g.phase==='ready'||g.phase==='meter'||g.phase==='delivery'&&g.age<g.pitch.wind*.55)){
        const actor=this.pendingMotion.pop()
        actor.prepareMotion(this.fielders.includes(actor)?['Walk','Run','Throw']:['Walk','Run'])
        actor.motionReady=true
      }
      if(!g.replay&&this.pendingMaps?.length&&(g.phase==='ready'||g.phase==='meter')){
        const map=this.pendingMaps.pop()
        if(!this.renderer.properties?.has?.(map))this.renderer.initTexture(map)
      }
      const message=g.tribute?({ring:'CHAMPIONSHIP RINGS',record:'LEAGUE RECORD',retirement:'FINAL SALUTE',induction:'HALL OF FAME'}[g.tribute.ceremony]):
        g.ceremony?g.gameWin?'WALK-OFF WIN':'STATES CUP CHAMPIONS':g.replay?'INSTANT REPLAY':g.phase==='result'?g.msg.toUpperCase():''
      // Don't build a transient scoreboard (including every runner) on
      // every frame of play when the board cannot be updated until the call.
      // Avoid uploading a multi-megabyte board texture during the pitch.
      // The replay video replaces the board while the ball is visible.
      // Do not repaint the hidden high-resolution lineup canvas.
      const replayVideo=g.replay&&g.ball&&!this.host.historic
      const canDrawBoard=!replayVideo&&(this.boardGame!==g.cameraId||g.replay||g.walkoff||g.play?.homer||
        !g.active&&g.phase!=='delivery'&&(g.phase!=='result'||g.age>.24))
      if(canDrawBoard){
        const boardRunners=g.active&&g.play?.runners
        const occupied=boardRunners?[1,2,3].map(base=>boardRunners.some(r=>!r.out&&!r.scored&&Math.floor(r.pos)===base)):g.on
        const runs=visibleRuns(g)
        if(boardRunners)runs[g.half]+=g.play.runs||0
        const boardKey=[...runs,g.inning,g.half,g.balls,g.strikes,g.outs,message,g.hitter.id,g.hitter.number,g.pitcher.id,g.score[1-g.half].pitches,occupied.map(Boolean).join(),g.heat?.length,g.phase==='result',g.walkoff].join('|')
        if(this.boardGame!==g.cameraId||this.lastBoard!==boardKey){
          const scorebug=Object.create(g,{runs:{value:runs},on:{value:occupied}})
          this.park.userData.board(scorebug,message)
          this.lastBoard=boardKey;this.boardGame=g.cameraId
        }
      }
      if(!intro&&g.handshakes==null&&g.stretch==null&&insert(this,g,dt))return
      if(intro||g.interview||g.handshakes!=null||g.reliefEntry!=null||g.ceremony||hasFinish(g)&&g.age>=cutAt(g)){
        if(g.interview)onField(this,g)
        else if(g.handshakes!=null)winningLineScene(this,g,g.handshakes)
        else if(g.reliefEntry!=null)bullpenScene(this,g,g.reliefEntry,dt)
        else if(g.ceremony)ceremony(this,g,g.ceremony,dt)
        else if(intro)warmup(this,g,intro,dt)
        else finishScene(this,g,t,dt)
        this.park.userData.floodShadows?.(this.crew)
        this.park.userData.visitCrew?.(this.camera)
        this.park.userData.visitPlaza?.(this.camera,t)
        if(intro)this.park.userData.visitSeats?.(this.camera,t,this.economy)
        this.park.userData.visitMonuments?.(this.camera,dispose)
        this.renderPark()
        return
      }
      for(const [key,actor] of this.models)if(key==='cooler'||key.startsWith('finish|'))actor.root.visible=false
      const p=g.play,delivery=g.phase==='delivery',after=g.phase==='result'
      // Let the bat cross the plate before the cut to the tracking camera.
      const flipBat=!g.cage&&!p?.broken&&p?.rangeFeet>395&&p.launch>21&&g.swing?.power&&g.hitter.celebration==='Bat toss'
      const dropAt=flipBat?.34:.185
      const followThrough=p&&!p.dash&&g.active&&g.age<dropAt&&g.pitch
      const live=!!p&&!followThrough
      // Hold the shoulder camera through the first-base ruling. Dropping it
      // on the out frame switches both camera and player scale in one tick.
      const lastRunner=this.shoulder?.runner
      const runout=live&&g.hitting&&!g.replay&&!g.overview&&lastRunner&&
        p.runners.includes(lastRunner)&&!p.homer&&!p.caught&&
        (after||lastRunner.throughFirst)
      const following=live&&(!p.foul||p.caught)&&(runnerToWatch(g)||(runout?lastRunner:null))
      const playTime=p?(after?p.elapsed+g.age:g.age):0
      const traffic=[],lanes=[]
      if(live)for(const r of p.runners){
        const lane=slideLane(r,playTime,!!p.dash?.pickoff)
        if(lane)lanes.push(lane)
      }
      if(live&&!p.dash)for(const r of p.runners){
        if(!r.out&&!r.scored&&r.pos>=0)traffic.push(livePoint(r,playTime))
        else{
          const exit=r.scored?plateExit(r,playTime):runThroughFirst(r,playTime)
          const coast=r.out&&outMomentum(r,playTime)
          if(exit)traffic.push(exit.position)
          else if(coast?.visible)traffic.push(lanePoint(r,coast.pos))
        }
      }
      if(!following)this.runnerHandoff=null
      const pitchTime=g.pitch?(delivery?g.age+(!g.replay&&!g.opts.multiplayer?clamp(t-g.time,0,1/120):0):g.pitch.wind+g.pitch.travel+g.age):0
      let tracked=g.ball
      if(delivery&&pitchTime>g.age&&pitchTime>g.pitch.wind&&g.age<=g.pitch.wind+g.pitch.travel){
        tracked=g.pitchPosition(clamp((pitchTime-g.pitch.wind)/g.pitch.travel))
      }
      if(after&&p?.homer&&p.landing?.kind==='stands'){
        const hand=this.park.userData.souvenir(g)
        const u=g.age+p.elapsed-p.landing.time
        if(hand&&tracked&&(!g.filmFlight||Math.hypot(hand[0],hand[2])>p.wall&&
          Math.hypot(...hand.map((v,i)=>v-p.landing.point[i]))<1.5)){
          tracked=tracked.map((x,i)=>mix(x,hand[i],smooth((u+.23)/.23)))
        }
      }
      if(after&&p?.foul){
        const point=this.park.userData.souvenir(g)
        if(point){
          const elapsed=Math.min(g.age,.67)
          tracked=g.ball.map((x,i)=>mix(x,point[i],elapsed/.67))
          tracked[1]+=4.9*elapsed*(.67-elapsed)
        }
      }
      if(!following)this.shoulder=null
      const batSide=g.hitter.bats==='L'?-1:1
      const armSide=g.pitcher.throws==='L'?-1:1
      const transition=p&&!p.dash&&!g.cage&&g.pitch?batteryExit(playTime):null
      const aspect=this.camera.aspect
      // Keep the plate framing stable as the hitter steps in.
      const arriving=!intro&&!g.replay&&g.phase==='ready'&&!g.balls&&!g.strikes&&!g.opts.practice&&g.age<1.85
      const walk=arriving?1-smooth((g.age-1.4)/.45):0
      const entry=this.park.userData.entries?.[g.half]||[g.half?12:-12,0,-3]
      const end=vec(-batSide*boxOffset,.01,boxDepth)
      const dir=vec(...entry).sub(end).setY(0)
      const walkDist=Math.max(0,(1.77-g.age)*1.9)
      const feet=end.clone().addScaledVector(dir.normalize(),walk?walkDist:0)
      const struck=g.msg==='Hit by pitch'&&after
      const returning=after&&!g.cage&&!struck&&!g.walkoff&&!g.replay&&!p&&g.pitch&&!g.escape&&!g.msg.startsWith('Foul')&&g.outs<3
      const toss=returning?clamp((g.age-.18)/.94):0
      const returnFlight=returning?clamp((g.age-.697)/.79):0
      const showReturn=returning&&g.age>=.105
      const zoneCam=g.replayAngle==='Zone'&&!g.pitchLab&&!live&&!g.lineCam&&!g.freeze
      const plateView=zoneCam||!g.replay&&this.angle==='Behind plate'&&!live
      if(g.replaySeek){this.trace=[];this.lastPlay=null}
      const replaySnap=g.replay&&(g.replaySeek||this.lastReplayAngle!==g.replayAngle)
      this.lastReplayAngle=g.replayAngle
      const readyTime=g.phase==='ready'&&!intro?g.age:-1
      const sequence=g.score[1-g.half].pitches
      if(zoneCam){
        this.shot(vec(0,1.077,1.07),vec(0,1.01,-.31),Math.max(66,56/aspect))
        this.strikeZone(g);this.zone.hidden=false
      }else if(g.stretch!=null){
        const age=g.stretch
        if((age<7||age>31)&&this.park.userData.stretch){
          const [eye,focus]=this.park.userData.stretch(age)
          this.shot(eye,focus,Math.max(43,51/aspect))
        }else if(age<15){
          this.shot(vec(10+age*.81,2.6,-17),vec(42,9,-18-age*.5),Math.max(43,58/aspect))
        }else if(age<23){
          this.shot(vec(31-age*1.4,11,4),vec(0,14,-100),Math.max(45,63/aspect))
        }else{
          this.shot(vec(-31+(age-23)*1.35,9,-33),vec(-17,7,9),Math.max(44,58/aspect))
        }
      }else if(g.phase==='change'&&g.rainDelay){
        this.shot(vec(36-g.age*2.3,42,25),vec(0,0,-18),Math.max(52,57/aspect))
      }else if(g.phase==='change'&&g.opts.championship){
        const pan=smooth(g.age/3)
        this.shot(vec(-21+pan*12,18+3*pan,14),vec(0,9,-87),Math.max(41,72/aspect))
      }else if(g.phase==='change'&&!g.half){
        this.shot(vec(25-g.age*.87,3.6,-13),vec(19,1.13,-22.96+g.age*1.3),Math.max(25,40/aspect))
      }else if(g.phase==='change'&&g.half===1&&g.inning%2===0){
        const {P}=this.park.userData.tour.dugouts.find(d=>d.side&&d.panel===5)
        const rise=Math.sin(PI*smooth((g.age-.41)/1.81))
        this.shot(vec(...P(-6,2.29,-7.3)),vec(...P(-1+g.age*.56,1.22+rise*1.42,rise*1.87)),Math.max(43,58/aspect))
      }else if(g.phase==='change'&&this.park.userData.stretch){
        const [eye,focus]=this.park.userData.stretch(g.age)
        this.shot(eye,focus,Math.max(43,51/aspect))
      }else if(intro||g.phase==='change'||g.phase==='final'){
        const sweep=intro?intro*intro*(3-2*intro):.6+Math.sin(t*.2)*.3
        this.shot(vec(-54+66*sweep,47-17*sweep,15+11*sweep),vec(0,6,-45),58-9*sweep)
      }else if(after&&g.appeal&&!g.replay&&g.age>.33){
        const s=g.hitter.bats==='L'?-1:1
        this.shot(vec(s*18.2,1.6,-17.7),vec(s*22.89,1.15,-20.52),28)
      }else if(struck){
        this.shot(vec(2.55*batSide,1.64,-3.65),vec(-batSide*.55,1.03,0),Math.max(34,46/aspect))
      }else if(g.contactCam){
        const focus=vec(.284*g.pitch.x,1.027+g.pitch.y*.432,0)
        const zoom=smooth(1-Math.abs(g.impactOffset)/.197)
        this.shot(focus.clone().add(vec(batSide*(2.31-1.51*zoom),.34-.19*zoom,1.53-1.06*zoom)),focus,Math.max(31-10*zoom,23/aspect))
      }else if(g.pitchLab&&!live){
        const f=delivery?clamp((g.age-g.pitch.wind)/g.pitch.travel):1
        const focus=f>0&&g.ball?vec(...g.ball):vec(...(g.pitch.origin??[-armSide*.36,1.86,-17.22]))
        const zoom=smooth((g.age-g.pitch.wind+.32)/.32)
        this.shot(focus.clone().add(vec(-armSide*(1.46+(1-zoom)*2.54+f*.88),.46,-.74)),focus,Math.max(34,40/aspect))
      }else if(g.filmFlight&&p&&tracked){
        const frame=homerFrame(p,tracked,playTime,aspect)
        this.shot(vec(...frame.eye),vec(...frame.aim),frame.fov)
      }else if(g.replay&&!live&&g.infieldFilm){
        this.shot(vec(1.6,2.8,7.2),vec(0,1,-5),Math.max(39,Math.min(72,46/aspect)))
      }else if(g.replay&&!live&&g.replayAngle==='Baseline'){
        this.shot(vec(6.5*batSide,1.61,1.45),vec(0,.94,-.17),Math.max(25,33/aspect))
      }else if(g.replay&&!live&&g.replayAngle!=='Outfield'&&g.pitch){
        this.shot(vec(-3.55*armSide,2.32,-31.5),vec(-.95*armSide,.915,-7.7),Math.max(14.3,20/aspect))
      }else if(following){
        const target=runnerShot(g,following,this.shoulder,dt,aspect)
        this.shoulder=target
        if(this.runnerHandoff?.runner!==following){
          const direction=new V()
          this.camera.getWorldDirection(direction)
          this.runnerHandoff={runner:following,progress:0,
            camera:this.camera.position.clone(),aim:this.camera.position.clone().addScaledVector(direction,14),
            fov:this.camera.fov}
        }
        const handoff=this.runnerHandoff
        handoff.progress=Math.min(1,handoff.progress+dt/.46)
        const blend=smooth(handoff.progress)
        const camera=handoff.camera.clone().lerp(target.camera,blend)
        const aim=handoff.aim.clone().lerp(target.aim,blend)
        const fov=mix(handoff.fov,target.fov,blend)
        this.shot(camera,aim,fov)
        if(g.active&&!following.out)this.routeGuide(g,following,this.project(...g.ball))
        this.lastPlay=null
      }else if(live){
        const bp=tracked
        const aim=p.throw||p.ground||p.holder>=0?bp:[mix(bp[0],p.dest[0],.27),0,mix(bp[2],p.dest[1],.27)]
        const x=aim[0],z=aim[2]
        const h=32+Math.max(0,-z-22)*.245
        const nextCam=vec(x*.45,h,26+z*.095)
        const nextLook=vec(x*.74,1,Math.min(-12,z*.64-10))
        let cut='field'
        if(g.replay){
          // Manual replay angles keep their selected vantage point.
          const bag=receivingBase(p,playTime)
          const atBag=bag?bases[bag]:null
          if(g.arc){
            this.flightLine.visible=true
            if(g.arc.landing){
              this.landingRing.visible=true
              this.landingRing.position.set(...g.arc.landing)
              this.landingRing.scale.setScalar(1.55)
              this.landingRing.quaternion.copy(this.camera.quaternion)
            }
            if(this.previousArc!==g.arc){
              const geom=this.flightLine.geometry,attr=geom.attributes.position
              g.arc.points.forEach((v,i)=>attr.setXYZ(i,...v))
              attr.needsUpdate=true;geom.computeBoundingSphere()
              this.previousArc=g.arc
            }
          }
          if(g.replayAngle==='Plate'&&!g.lineCam&&!g.freeze){
            cut='home-plate'
            nextCam.set(6.7,2.85,4.2)
            nextLook.set(-2.5,.92,-2.4)
          }else if(g.lineCam){
            const n=g.lineCam.base,[x,z]=bases[n],[u,w]=bases[n-1]
            const dx=(x-u)/27.432,dz=(z-w)/27.432
            cut='line'+n
            // Look across the lane from the infield side, clear of the base umpire.
            const zoom=smooth(((g.reviewGap??0)+.73)/1.21)
            const offset=g.station==='Night Shift'?4.1:4.9
            nextCam.set(x+dx*2.2+dz*offset,1.22-.48*zoom,z+dz*2.2-dx*offset)
            nextLook.set(x-dx*(1.4-1.21*zoom),.7,z-dz*(1.4-1.21*zoom))
          }else if(g.freeze){
            const target=bases[g.freeze.base]
            cut='tag'+g.freeze.side
            nextCam.set(target[0]+g.freeze.side*5.45,2.07,target[1]+3.12)
            nextLook.set(target[0],1.02,target[1])
          }else if(g.replayAngle==='Director'&&p.wallContact&&!p.homer&&!p.throw&&playTime-p.wallContact.at<1.19){
            const {index,angle}=p.wallContact
            const [x,z]=g.fielders[index]
            cut='wall'+index
            const track=smooth((playTime-p.wallContact.at)/1.16)
            const hop=p.jump?.index===index?wallReach(playTime,p.jump):0
            // Track along the wall from the field side so the catch and
            // landing remain visible even with a high fence.
            const lateral=(x<0?1:-1)*(6.7-track*2.3)
            nextCam.set(x-6*Math.sin(angle)+lateral*Math.cos(angle),2.56+hop*.55,z+6*Math.cos(angle)+lateral*Math.sin(angle))
            nextLook.set(x,1.29+hop,z)
          }else if(g.arc&&['Director','Contact'].includes(g.replayAngle)){
            cut='arc'
            const d=g.arc.distance*.3048/2,a=p.angle
            const side=p.angle<0?1:-1
            nextLook.set(Math.sin(a)*d,g.arc.height*.137,-Math.cos(a)*d)
            const lift=g.station==='Night Shift'?.71:g.station==='Coastline'?1.29:1.05
            nextCam.copy(nextLook).add(vec(side*Math.cos(a)*d*1.61,d*lift,side*Math.sin(a)*d*1.61))
            if(g.director){
              const follow=smooth((g.impactOffset-.56)/2.15)
              nextCam.lerp(vec(bp[0]*.8+side*14,Math.max(8,bp[1]+7),bp[2]*.77+18),follow)
              nextLook.lerp(vec(...bp),follow)
            }
          }else if(g.replayAngle==='Director'&&!p.throw&&(g.catchFocus!=null||p.dive||p.jump||p.catchIndex!=null)&&(!p.pickup||p.caught)){
            const i=g.catchFocus??p.catchIndex??p.dive?.index??p.jump.index
            const [fx,fz]=g.fielders[i]
            cut='glove'+i
            const gloveHeight=p.jump?2.9:p.dive?.68:1.43
            const distance=Math.hypot(bp[0]-fx,bp[2]-fz)
            const push=1-smooth((distance-1)/9)
            nextCam.set(fx+(fx<0?1:-1)*(6.4-1.4*push),3.67+(gloveHeight-2.9)*push,fz+7.4-1.5*push)
            nextLook.set(fx+clamp(bp[0]-fx,-3,3)*.28,clamp(bp[1],p.dive?.44:.82,gloveHeight+.9),fz)
          }else if(g.replayAngle==='Outfield'){
            nextCam.set(-6,43,-111)
            nextLook.set(bp[0]*.9,Math.max(1,bp[1]),bp[2]*.94)
          }else if(atBag){
            cut='bag'+atBag.join('/')
            const side=atBag[0]<0?-1:1
            const low=g.replayAngle==='Baseline'
            const slide=p.runners.find(r=>r.slide&&r.slide.base-(p.dash?.pickoff?1:0)===bag)
            const recovery=slideTiming(slide?.slide,playTime)
            const settle=slide?smooth((playTime-slide.slide.start)/Math.max(.1,slide.slide.duration))*
              (1-smooth((playTime-recovery.ready+.41)/.41)):0
            // A higher oblique angle keeps the runner and the tag in separate
            // silhouettes. Stay there through the recovery.
            nextCam.set(atBag[0]+side*(low?6.3:8.5),mix(low?2.08:4.8,low?3.35:5.1,settle),atBag[1]+(low?4.9:6.35)-2.2*settle)
            nextLook.set(atBag[0],mix(low?.67:1.24,.47,settle),atBag[1])
          }else if(g.replayAngle==='Baseline'){
            nextCam.set(23,7.5,-12)
            nextLook.set(bp[0],Math.max(1,bp[1]),bp[2])
          }else{
            nextCam.set(-4,24,19)
            nextLook.set(bp[0]*.93,Math.max(2,bp[1]),Math.min(-6,bp[2]))
          }
        }else if(p.foul&&!p.caught){
          // Stay on the field side of the foul line, including behind
          // the plate. Hold the same shot through a fan's catch.
          const side=Math.sign(p.angle)
          const [fx,fz]=g.fielders[p.selected]||[0,0]
          const showFielder=!p.deadFoul&&!g.cage&&!g.hitting
          const x=showFielder?mix(fx,bp[0],.44):bp[0]
          const z=showFielder?mix(fz,bp[2],.44):bp[2]
          const y=Math.max(1,bp[1]*(showFielder?.45:.84))
          nextCam.set(x-side*(showFielder?19:13),y+(showFielder?14:7),z-10)
          nextLook.set(x,y,z)
        }else if(after&&p.homer){
          cut='seats'
          const a=p.angle,r=p.wall-12
          nextCam.set(Math.sin(a)*r+7,Math.max(21,bp[1]+6),-Math.cos(a)*r+5)
          // A fixed lens just in front of the row keeps the fan and
          // the descending ball in one shot as the catch is made.
          if(p.landing?.kind==='stands'&&playTime>=p.landing.time-.24){
            const [lx,ly,lz]=p.landing.point
            const side=lx<0?1:-1
            cut='souvenir'
            nextCam.set(lx-6*Math.sin(a)+2.5*side*Math.cos(a),ly+1.64,lz+6*Math.cos(a)+2.5*side*Math.sin(a))
            nextLook.set(lx,ly,lz).lerp(vec(...bp),.54)
          }
          if(p.landing?.kind==='water'){
            const [lx,,lz]=p.landing.point
            nextCam.set(lx+11*Math.cos(a),Math.max(10,bp[1]+5),lz+11*Math.sin(a))
          }
          if(cut!=='souvenir')nextLook.set(...bp)
        }else if(p.homer||(!p.ground&&bp[1]>3&&p.rangeFeet>305&&!p.throw&&p.holder<0)){
          const advance=after?Math.min(1,g.age*.52):0
          const blend=p.homer?smooth((playTime+.04)/.58):smooth((bp[1]-3)/10)*smooth((p.rangeFeet-305)/38)
          const offset=g.station==='Coastline'?-11:g.station==='Night Shift'?13:9
          nextCam.lerp(vec(bp[0]*.61+offset,Math.max(10,bp[1]+6+advance*7),bp[2]*.63+8),blend)
          nextLook.lerp(vec(bp[0],Math.max(4,bp[1]),bp[2]-advance*3),blend)
        }
        const defense=defenseFrame(g,bp,aspect)
        if(defense){
          nextCam.set(...defense.eye)
          nextLook.set(...defense.aim)
        }
        // Director replays should pan across the diamond on a 5–3,
        // not jump from third to the first-base camera and then back.
        const finalFlight=g.opts.mode?.kind==='film'&&g.infieldFilm&&p.launch>=12
        const continuous=g.replay&&!g.lineCam&&!g.freeze&&!p.dash&&
          (finalFlight||(g.director||g.opts.mode?.kind==='film')&&(p.launch<12||p.ground&&p.air<1.6)&&!p.homer&&!p.foul)
        if(continuous){
          const frame=firstBaseFrame(p,bp,playTime,bases[1],aspect)
          if(finalFlight){
            const push=smooth((playTime-.15)/1.8)
            const [x,y,z]=bp
            const height=Math.max(1,y)
            const apex=Math.max(0,Math.min(1,height/15))
            nextCam.set(x*.76-4,5+push*(9+apex*11),10+z*.82)
            nextLook.set(x,Math.max(1,height*.79),z)
          }else{
            nextCam.set(...frame.eye);nextLook.set(...frame.aim)
          }
          cut='infield'
          if(this.lastPlay!==(p.token||p)||g.replaySeek){
            if(!g.replaySeek&&playTime<.38){
              this.follow=this.camera.position.clone()
              this.look=this.camera.getWorldDirection(new V()).multiplyScalar(8).add(this.follow)
              this.fieldFov=this.camera.fov
            }else{
              this.follow=nextCam.clone();this.look=nextLook.clone();this.fieldFov=frame.fov
            }
            this.lastPlay=p.token||p;this.trace=[]
          }
          this.lastCut=cut
          const step=Math.min(dt,.045)
          this.follow.lerp(nextCam,1-Math.exp(-step*(playTime<.65?4.3:5.1)))
          this.look.lerp(nextLook,1-Math.exp(-step*14))
          this.fieldFov=mix(this.fieldFov,frame.fov,1-Math.exp(-step*5))
          this.shot(this.follow,this.look,this.fieldFov)
        }else{
          if(replaySnap||this.lastCut!==cut){this.lastPlay=null;this.lastCut=cut}
          if(this.lastPlay!==(p.token||p)){
            this.fieldFov=Math.min(89,Math.max(53,76/aspect))
            this.follow=nextCam;this.look=nextLook;this.lastPlay=p.token||p;this.trace=[]
          }
          const response=defense?7.4:p.foul?12:0
          const panTime=defense?Math.min(dt,.038):dt
          const wide=Math.min(89,Math.max(53,76/aspect))
          this.fieldFov=mix(this.fieldFov,defense?.fov??wide,1-Math.exp(-panTime*5.8))
          this.follow.lerp(nextCam,1-Math.exp(-panTime*(response||(g.replay?9.3:5.65))))
          this.look.lerp(nextLook,cut==='seats'?1:1-Math.exp(-panTime*(response|| (g.replay?17:5.6))))
          this.shot(this.follow,this.look,cut==='souvenir'?Math.max(32,Math.min(54,39/aspect)):cut==='arc'?Math.max(44,72/aspect):g.replay?44:this.fieldFov)
        }
        if(g.active&&!g.cage&&!g.replay&&!p.dash&&!p.deadFoul){
          this.cursor.visible=!g.hitting&&!g.managing
          // Keep the selection ring on the thrower until the ball leaves
          // the hand. Fade across the transfer instead of jumping to the bag.
          const release=p.throw&&!p.throw.carry?p.throw.elapsed-p.throw.setup:null
          const selected=release!=null&&release<0?p.throw.from:p.selected
          this.cursor.position.copy(flat(g.fielders[g.path?.lock??selected],.075))
          this.cursor.material.opacity=.91*(release==null?1:smooth(Math.abs(release)/.14))
          const guide=fieldGuide(p,playTime)
          const tracking=(!!defense||g.opts.level===0)&&p.holder<0&&!p.throw
          this.drop.visible=tracking&&guide.opacity>0
          this.drop.material.opacity=guide.opacity
          const [cx,cz]=g.fielders[p.selected]
          const [tx,tz]=guide.point
          const lead=defense?Math.min(1,16/Math.max(.01,Math.hypot(tx-cx,tz-cz))):1
          this.drop.position.set(tx,.063,tz)
          this.fieldArrow.visible=!!defense&&tracking&&Math.hypot(tx-cx,tz-cz)>3.2
          if(this.fieldArrow.visible){
            const a=Math.atan2(tx-cx,tz-cz)
            this.fieldArrow.position.set(cx+2.15*Math.sin(a),.1,cz+2.15*Math.cos(a))
            this.fieldArrow.rotation.y=a
            if(lead<1)this.fieldArrow.scale.setScalar(1.28)
            else this.fieldArrow.scale.setScalar(1)
          }
          this.drop.scale.setScalar(1.8)
        }
      }else{
        if(g.replay)this.shot(vec(-1,2.4,-25),vec(0,1,0),14)
        else if(plateView)this.shot(vec(0,1.41,1.08),vec(0,.81,-1.24),Math.max(68,57/aspect))
        else if(this.angle==='Wide')this.shot(g.hitting?vec(.012,1.59,4.74):vec(-3.8*armSide,3.1,-32),g.hitting?vec(0,1.11,-5.6):vec(1.48*armSide,1,0),g.hitting?Math.max(45,38/aspect):Math.max(18,23/aspect))
        else if(this.angle==='Tight')this.shot(g.hitting?vec(0,1.44,2.78):vec(-2.1*armSide,2.49,-28),g.hitting?vec(0,1.14,-5.6):vec(1.48*armSide,1,0),g.hitting?Math.max(33,30/aspect):Math.max(14.6,19/aspect))
        else if(g.station==='Coastline')this.shot(g.hitting?vec(.08*batSide,1.45,4.26):vec(-3.72*armSide,2.98,-32.3),g.hitting?vec(0,1.1,-5.6):vec(1.48*armSide,1.04,0),g.hitting?Math.max(43,35/aspect):Math.max(16,21/aspect))
        else if(g.station==='Night Shift')this.shot(g.hitting?vec(-.09*batSide,1.39,4.04):vec(-2.53*armSide,2.21,-29.8),g.hitting?vec(0,1.1,-5.6):vec(1.38*armSide,1.09,0),g.hitting?Math.max(42,35/aspect):Math.max(15,19/aspect))
        else if(g.hitting)this.shot(vec(.012,1.43,4.16),vec(0,.92,-4.4),Math.max(42,35/aspect))
        else this.shot(vec(-3.1*armSide,2.36,-31.3),vec(1.52*armSide,1.1,0),Math.max(15.6,20/aspect))
        if(!followThrough&&!g.replay){this.strikeZone(g);this.zone.hidden=false}
      }
      for(let i=0;i<9;i++){
        const o=this.fielders[i],loc=g.fielders[i],obj=o.root
        // Camera-only collision offsets and player scaling never count as steps.
        // A defender who has planted on a base must stay planted on every view.
        const prior=o.lastPlay===(p?.token||p)&&o.location?o.location:loc
        const moved=Math.hypot(prior[0]-loc[0],prior[1]-loc[1])
        const coveringSteal=delivery&&g.steal&&i>=2&&i<=5&&moved>.002
        const step=(live&&g.active||coveringSteal)&&!replaySnap&&moved>.002?Math.min(.67,moved):0
        // A held network sample must not stop a stride between server frames.
        if(step){o.lastStep=performance.now();o.strideSpeed=step/Math.max(.008,dt)}
        const coasting=g.opts.multiplayer&&!g.replay&&g.active&&p?.holder!==i&&performance.now()-o.lastStep<48
        const vel=coasting?Math.min(.48,(o.strideSpeed||0)*dt,dt*9.7):step
        const stride=live&&g.active&&g.strides?.[i]
        const stepFacing=stride?.heading??(step>.001?face(prior,loc):obj.rotation.y)
        o.lastPlay=p?.token||p
        o.location??=[0,0]
        o.location[0]=loc[0];o.location[1]=loc[1]
        const covering=transition&&i===1&&p.holder!==1&&p.throw?.receiver!==1
        const onRubber=transition&&i===0&&p.selected!==0&&p.holder!==0&&p.throw?.receiver!==0
        const rising=covering?(p.selected===1?smooth(playTime/.26):transition.rise):1
        const settle=covering||onRubber?transition.scale:1
        obj.position.copy(flat(loc,i===0?(onRubber?mix(moundHeight,.01,transition.mound):!live?moundHeight:.01):.01))
        // Make room on the bag in every camera, including defensive replays.
        // Keep the actual tag and throw coordinates fixed.
        // A first baseman stretches from a fixed corner of the bag.
        // Shifting the entire model away from a passing runner used to
        // take the rear foot off first just before the ball arrived.
        const atFirst=live&&((p.throw?.receiver===i&&p.throw.base===1&&!p.throw.bag&&!p.throw.relay)||
          (p.holder===i&&p.pickup?.base===1))
        obj.scale.setScalar(live&&!following&&!g.cage?mix(1,fieldScale,settle):1)
        const lane=lanes.length&&clearSlide(lanes,loc,obj.scale.y,
          p.holder===i||p.throw?.receiver===i||p.tag?.owner===i||p.delivery?.index===i||p.pickup?.index===i)
        let plantPoint=null
        if(lane){
          obj.position.x+=lane.x
          obj.position.z+=lane.z
        }else if(atFirst&&!p.tag){
          const plant=1-smooth(Math.hypot(loc[0]-bases[1][0],loc[1]-bases[1][1])/.85)
          obj.position.x-=.108*plant
          obj.position.z-=.108*plant
        }else if(traffic.length&&(!p.tag||p.tag.owner!==i)){
          let nearest=1.62
          for(const [x,z] of traffic)nearest=Math.min(nearest,Math.hypot(loc[0]-x,loc[1]-z))
          const overlap=smooth(1-nearest/1.62)
          const bag=bases.findIndex(([bx,bz])=>Math.hypot(loc[0]-bx,loc[1]-bz)<.73)
          if(bag>=0&&overlap){
            const [bx,bz]=bases[bag]
            const dx=Math.sign(-bx),dz=bag===2?1:bag===0?-1:0
            const room=Math.max(0,(p.holder===i||p.throw?.receiver===i?.16:.73)-(loc[0]-bx)*dx-(loc[1]-bz)*dz)*(1-smooth((Math.hypot(loc[0]-bx,loc[1]-bz)-.39)/.34))
            obj.position.x+=dx*room*overlap
            obj.position.z+=dz*room*overlap
          }
        }
        const behindHitter=following&&playTime<.63&&p.selected!==1&&p.holder!==1&&p.throw?.receiver!==1
        obj.visible=g.cage?i===0:i===1&&(plateView||behindHitter)?false:i!==1||!g.hitting||live&&!followThrough||!!g.replay
        if(!obj.visible&&(g.cage||i===1&&!live&&!returning))continue
        // Shorten the set with runners on. Follow-through and recovery use
        // real seconds so they have the same pace after either delivery.
        const finishingPitch=onRubber&&playTime<.75&&p.delivery?.index!==0&&Math.abs(loc[1]+18.44)<.02
        const wind=i===0&&(!live||finishingPitch)&&g.pitch
          ? (pitchTime<=g.pitch.wind ? pitchTime/g.pitch.wind : 1+pitchTime-g.pitch.wind) : 0
        const diveAge=live&&p.dive?.index===i?playTime-p.dive.start:-1
        const dive=diveAge>=0?diveExtension(diveAge):0
        const getUp=diveAge>0?smooth((diveAge-.43)/.28)*(1-smooth((diveAge-.73)/.33)):0
        let reach=0,present=0,transfer=0,tag=0,tagPoint=null,throwing=0,receive=null
        if(live){
          const th=p.throw
          const distance=Math.hypot(loc[0]-g.ball[0],loc[1]-g.ball[2])
          const holding=p.holder===i
          let look=stepFacing
          // Turn back to the play when planted instead of staring into
          // the stands after running to cover a base.
          if(!holding&&!step&&!stride&&distance>1.3&&i!==th?.from)look=face(loc,[g.ball[0],g.ball[2]])
          if(!th&&!p.pickup&&(p.selected===i||p.ground&&distance<1.9&&Math.hypot(g.fielders[p.selected][0]-g.ball[0],g.fielders[p.selected][1]-g.ball[2])>distance+.22)){
            reach=smooth(((g.ball[1]<.6?5.2:4.7)-distance)/(g.ball[1]<.6?3.8:3.3))*(1-smooth((g.ball[1]-2.55)/1.45))
            if(p.selected===i&&!dive){
              const prepare=flyGlove(p,playTime,loc)
              present=prepare*(1-smooth((3.4-g.ball[1])/1.25))
              reach=Math.max(reach,prepare)
            }
            if(p.flySpot&&!p.ground&&p.selected===i&&distance<2.4&&(stride?stride.pace<2.1:vel<dt*2.1)){
              // Plant facing the plate. The last few centimetres of ball
              // travel belong to the glove, not a full-body about-face.
              look=face(loc,[0,0])
            }else if(reach>.15&&distance>.08&&(stride?stride.pace<3:vel<dt*3))look=face(loc,[g.ball[0],g.ball[2]])
            receive=vec(...g.ball)
          }
          if(th?.receiver===i&&!th.carry){
            const remaining=th.duration-th.elapsed
            reach=smooth(1-remaining/(th.scoop?.43:.33))
            receive=vec(...th.pocket)
            if(th.scoop){
              // Read the short hop low, then lift through its bounce.
              const afterBounce=smooth(1-remaining/Math.max(.035,(th.duration-th.setup)*.11))
              receive.y=mix(.115,th.pocket[1],afterBounce)
            }
            if(vel<.001||reach>.16)look=face(loc,th.start)
          }
          if(holding){
            const age=playTime-p.pickup.at
            receive=vec(...p.pickup.ball)
            reach=1-smooth(age/p.gather)
            transfer=smooth((age/p.gather-.13)/.84)
            if(p.pickup.from)look=face(loc,p.pickup.from)
            if(p.queue&&bases[p.queue]){
              const arc=face(loc,bases[p.queue])-look
              look+=Math.atan2(Math.sin(arc),Math.cos(arc))*smooth(transfer)*.64
            }
            if(p.tag?.owner===i){
              tag=p.tag.sweep*(1-smooth((playTime-p.tag.at-.16)/.29))
              if(tag){
                look=face([obj.position.x,obj.position.z],p.tag.target)
                transfer=0
                // Blend out the catch crouch as the glove sweeps down.
                // Stacking both bends drives hips through the ground.
                reach*=1-tag
                tagPoint=vec(...p.tag.glove)
              }
            }
          }
          if(p.delivery?.index===i&&!holding){
            if(playTime<p.delivery.at)transfer=1
            throwing=throwPhase(playTime-p.delivery.at,p.delivery.setup)
            if(throwing||transfer)look=face(loc,p.delivery.destination)
          }
          // Turn through the shortest arc while pursuing the ball. Complete
          // the pivot by release so the flight starts in the throwing hand.
          const delta=look-obj.rotation.y
          if(throwing>0&&!replaySnap){
            if(o.pivot!==p.delivery){o.pivot=p.delivery;o.startAngle=obj.rotation.y}
            const arc=look-o.startAngle
            obj.rotation.y=o.startAngle+Math.atan2(Math.sin(arc),Math.cos(arc))*smooth(throwing/.91)
          }else{
            const turn=replaySnap?1:1-Math.exp(-dt*(step?15:8+reach*23))
            obj.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*turn
          }
          if(tagPoint)o.body.worldToLocal(tagPoint)
          if(lane?.plant){
            plantPoint=o.body.worldToLocal(flat(lane.bag,.01))
            plantPoint.weight=lane.plant*(1-smooth(throwing/.42))
            // Keep the same foot on the bag while the shoulders rotate.
            if(o.plantPlay!==(p.token||p)||o.plantBag!==lane.bag||replaySnap){
              o.plantPlay=p.token||p;o.plantBag=lane.bag
              o.plantFoot=plantPoint.x>0?1:0
            }
            plantPoint.foot=o.plantFoot
          }
          if(receive){
            o.body.worldToLocal(receive)
            receive.y=clamp(receive.y,.092,1.885)
            receive.z=clamp(receive.z,.135,dive?1.49:.94)
            if(present)receive.lerp(vec(.28,1.73,.37),present)
          }
        }else{
          obj.rotation.y=coveringSteal?stepFacing:i===1?PI:face(loc,[0,0])
          if(i===1&&g.pitch){
            const progress=(pitchTime-g.pitch.wind)/g.pitch.travel
            reach=smooth((progress-.49)/.49)*(1-smooth((progress-1.28)/.74))
            const frame=after&&!g.pitch.tipped?smooth((g.age-.025)/.116)*(1-.27*smooth((g.age-.22)/.12)):0
            receive=vec(-o.body.scale.x*.284*clamp(g.pitch.x,-1.65,1.65)*(1-(g.pitch.framed?.24:.11)*frame),
              clamp(1.027+.432*g.pitch.y*(1-(g.pitch.framed?.19:.055)*frame),.24,1.63),.542-.11*frame)
          }
        }
        const distance=p?.delivery?.index===i?Math.hypot(p.delivery.destination[0]-loc[0],p.delivery.destination[1]-loc[1]):0
        const catchAge=live&&p.holder===i?playTime-p.pickup.at:
          returning&&i===1?g.age:returning&&i===0?g.age-1.487:-1
        const firstStretch=atFirst&&!lane&&!p.tag&&Math.hypot(loc[0]-bases[1][0],loc[1]-bases[1][1])<.45?
          p.throw?.receiver===i&&!p.throw.carry?reach*(1-smooth(Math.hypot(loc[0]-bases[1][0],loc[1]-bases[1][1])/.45)):
          p.holder===i&&p.pickup?.base===1&&!p.pickup.carry?1-smooth((catchAge-.09)/.32):0:0
        const jump=live&&p.jump?.index===i?leap(playTime,p.jump):0
        const shield=live&&p.glare?.index===i?Math.sin(PI*clamp((playTime-p.glare.at)/.55)):0
        const stumble=live&&p.wallContact?.index===i?(.48+.61*(p.wallContact.impact??.86))*Math.sin(PI*clamp((playTime-p.wallContact.at)/.58)):live&&p.collision?.pair.includes(i)?Math.sin(Math.PI*clamp((playTime-p.collision.at)/.62)):0
        if(jump)obj.position.y+=wallReach(playTime,p.jump)
        const unmask=i===1&&live&&(p.foul||p.dropped)?smooth(playTime/.37):0
        const pivot=live&&p.pivot?.index===i?Math.sin(PI*clamp((playTime-p.pivot.at)/.41)):0
        const calling=live&&p.callOff?.index===i?Math.sin(PI*clamp((playTime-p.callOff.at)/.64)):0
        const bare=live&&(p.holder===i?p.pickup?.bare:p.selected===i&&i<6&&i!==1&&p.ground&&(p.rollSpeed??p.speed)<10.5&&!p.throw)
        const sliding=dive&&p.dive.low&&!p.dive.backhand
        if(pivot)obj.position.y+=pivot*.046
        const chat=!live&&readyTime>=0&&i>=2&&i<=4&&!!g.on[i-2]&&g.balls+g.strikes>0
        if(chat)obj.rotation.y=face(loc,bases[i-1])
        const anticipation=i>=2&&g.pitch?.wind>0&&!live
          ?smooth((pitchTime/g.pitch.wind-.42)/.56)*(1-smooth((pitchTime-g.pitch.wind-g.pitch.travel)/.59)):0
        const sight=live&&g.ball?Math.atan2(g.ball[0]-loc[0],g.ball[2]-loc[1])-obj.rotation.y:0
        const focus=live&&p.holder!==i&&g.ball?(1-smooth(throwing))*smooth((Math.hypot(g.ball[0]-loc[0],g.ball[2]-loc[1])-.12)/.78):0
        const trackX=focus*clamp(Math.atan2(Math.sin(sight),Math.cos(sight)),-1,1)*Math.sign(o.body.scale.x)
        const trackY=focus?clamp((g.ball[1]-1.55)/Math.max(2,Math.hypot(g.ball[0]-loc[0],g.ball[2]-loc[1])),-1,1)*focus:0
        const emotion=after?(p?.homer?-.7:p?.caught||g.msg==='Strikeout'?.36:0):0
        const slot=throwing?p?.delivery?.slot||0:0
        // Keep the battery and active defenders at full rate. Background
        // fielders only need to breathe and shift weight between pitches.
        // Spread idle skeleton work over the interval. Never skip the
        // transition into live play or a replay seek.
        const cadence=anticipation?this.economy?20:30:this.economy?12:18
        const idleBucket=Math.floor(t*cadence+(i-2)/7)
        const awayFromPlay=live&&g.active&&!step&&!coasting&&!throwing&&!reach&&!dive&&!stumble&&!jump&&!calling&&
          i!==p.selected&&i!==p.holder&&i!==p.throw?.receiver&&i!==p.delivery?.index&&
          obj.position.distanceToSquared(this.camera.position)>55*55
        const idle=i>1&&!coveringSteal&&(!live||awayFromPlay)&&!g.replay&&!chat&&!followThrough
        if(idle&&o.idleAt===idleBucket)continue
        o.idleAt=idle?idleBucket:null
        o.pose(t,{pitchType:i===0?g.pitch?.name:null,confidence:g.confidence,sidearm:slot,fatigue:i===0?g.pitch?.fatigue:0,trackX,trackY,emotion,plateRise:rising,postPitch:finishingPitch?smooth((playTime-.12)/.63):1,anticipation,replay:g.replay,talk:chat?.57:0,pivot,calling,bare,backhand:dive&&p.dive.backhand,breeze,shield,unmask,jump,stumble,distance,firstStretch,readyTime,sequence,catchAge,speed:vel/obj.scale.y,sprint:stride?{...stride,scale:obj.scale.y}:null,wind,stretch:g.pitch?.stretch??(g.pitch?.wind<1),returnThrow:i===1?toss:0,live:live&&!finishingPitch,slide:sliding?dive:0,dive:sliding?0:dive,getUp:sliding?0:getUp,reach,throwing,transfer,tag,receive,tagPoint,plantPoint,wallPlant:p?.jump?.plant})
      }
      const bat=this.batter
      bat.root.visible=!live||g.cage||!!p?.deadFoul
      bat.root.position.copy(feet);bat.root.rotation.y=mix(batSide*PI/2,Math.atan2(-dir.x,-dir.z),walk)
      if(struck){
        const recoil=smooth(g.age/.16)*(1-smooth((g.age-.39)/.65))
        bat.root.position.x-=.24*batSide*recoil
        bat.root.rotation.y+=.92*batSide*recoil
      }
      const drop=live&&!g.cage&&!p.deadFoul&&!p.broken&&!p.dash&&g.swing&&g.pitch&&playTime>=dropAt&&playTime<3.6
      const batTime=drop?g.pitch.wind+g.pitch.travel+dropAt:pitchTime
      const check=g.checkedSwing
      const swing=check?checkedPhase(check,pitchTime):batPhase(g.swing,batTime)
      const load=g.pitch?loadPhase(g.pitch,batTime,g.hitter.stance):0
      const target=[g.pitch?.x||0,g.pitch?.y||0]
      const handEye=(g.swing?.onPlane?target:g.swing?.aim||[0,0]).map((v,i)=>clamp(v,-1.68,1.68)*(i===0?batSide:1))
      const emotion=after&&(struck||g.msg==='Strikeout')?-smooth(g.age/.33):after&&p?.hit?.69:0
      const tracking=delivery&&tracked?smooth((pitchTime-g.pitch.wind+.06)/.45):0
      const trackX=tracking?clamp(tracked[0]*batSide*2.2,-1,1)*tracking:0
      const trackY=tracking?clamp((tracked[1]-1.54)*1.25,-1,1)*tracking:0
      const dispute=after&&g.pitch&&!g.swing&&/strike/i.test(g.msg)&&Math.max(Math.abs(g.pitch.x),Math.abs(g.pitch.y))>.91?
        smooth((g.age-.21)/.32)*(1-smooth((g.age-1.04)/.45)):0
      const releaseToken=p?.token||p
      const captureDrop=drop&&this.releasePose?.token!==releaseToken
      if(bat.root.visible||captureDrop)bat.pose(drop?t-playTime+dropAt:t,{trackX,trackY,talk:dispute*.91,breeze,dispute,emotion,readyTime:walk?-1:readyTime,walkedIn:!g.balls&&!g.strikes&&!g.opts.practice,sequence,walk,speed:walk*dt*1.87,swing,load,bunt:g.swing?.bunt,power:g.swing?.power,aim:handEye,recover:after&&!drop?smooth((g.age-.51)/.77):0})
      bat.bat.visible=!(p?.broken&&g.age>.014)
      if(drop){
        if(!this.released){
          this.released=bat.bat.getObjectByName('Turned bat').clone()
          this.crew.add(this.released)
        }
        if(captureDrop){
          const center=bat.bat.localToWorld(vec(0,.5,0))
          const axis=bat.bat.localToWorld(vec(0,1,0)).sub(center).normalize()
          this.releasePose={token:releaseToken,center,axis}
        }
        const {center,axis}=this.releasePose
        this.released.visible=true
        looseBat(this.released,center,axis,batSide,playTime-dropAt,flipBat)
      }
      for(let i=0;i<4;i++){
        const runner=this.runners[i]
        if(!runner)continue
        if(g.cage){runner.root.visible=false;continue}
        const run=p?.runners.find(r=>r.player.id===runner.runnerId)
        const stealing=i>0&&(i===g.steal||g.doubleSteal&&i===1)&&delivery
        const lead=i>0?leadDistance(g,i,delivery?pitchTime:0):0
        const coast=live?outMomentum(run,playTime):null
        const pos=coast?.pos??(run?run.pos:i+lead+(stealing?jump(g,i,pitchTime):0))
        const exit=live&&plateExit(run,playTime)
        const through=live&&runThroughFirst(run,playTime)
        // The simulation clock stops at the ruling but the televised run-out
        // continues. Keep the cleats moving with the body in those frames.
        if(after&&through&&run.firstStride&&!run.out){
          const atCall=runThroughFirst(run,p.elapsed)
          if(atCall)through.meters+=through.travel-atCall.travel
        }
        const peel=i===0&&run?.out&&p.caught&&g.canWalkOff
        runner.root.visible=live?!!run&&(!run.out||through||peel||coast?.visible||playTime-run.outAt<.56)&&(!run.scored||!!exit):i>0
        if(p?.deadFoul)runner.root.visible=i>0
        if(!runner.root.visible)continue
        const leavingBox=i===0&&run&&!run.out&&!through&&!p.dash
        const exitAge=leavingBox?playTime-dropAt:1
        const boxExit=smooth(exitAge/.47)
        runner.root.scale.setScalar(live&&!following?1+.44*boxExit:1)
        runner.root.position.copy(flat(exit?exit.position:through?through.position:peel?retiredBatter(run,playTime):run?lanePoint(run,pos):runnerPosition(pos)))
        if(boxExit<1){
          // Carry the swing's momentum into the first two steps. A cubic
          // catch-up from rest made the runner briefly skate out of the box.
          const carry=1-(1-boxExit)*Math.exp(-Math.max(0,exitAge)*3.4)
          runner.root.position.x=mix(end.x,runner.root.position.x,carry)
          runner.root.position.z=mix(end.z,runner.root.position.z,carry)
        }
        const recovery=slideTiming(run?.slide,playTime)
        const slide=recovery?.amount||0
        const pace=coast?coast.pace:exit?exit.pace:through?through.pace:peel&&playTime-run.outAt<3.8?1.62:stealing&&g.age>(g.stealAt??.55)?8.3:g.active&&!run?.out?Math.max(Math.abs(run?.velocity||0)*27.432,5.8*(1-boxExit)):0
        const bag=Math.round(pos)
        const round=run&&bendAt(run,pos)
        const bank=round?smooth(1-Math.abs(pos-bag)/(bag===1?.19:.16)):0
        const dir=exit?exit.heading:through?face(bases[0],bases[1])+(run.firstStride&&!run.out?through.turn:-.3*through.turn):peel?mix(.52,-.91,smooth((playTime-run.outAt-2.4)/1.2)):slide?(p.dash?.pickoff?face(bases[run.slide.base],bases[run.slide.base-1]):face(bases[run.slide.base-1],bases[run.slide.base])):
          bank?face(lanePoint(run,pos-.018),lanePoint(run,pos+.018)):
          pace>.01?face(runnerPosition(pos),runnerPosition(clamp(pos+(run?.velocity<0?-.045:.045),0,4))):live?runner.root.rotation.y:face(bases[i],bases[i+1])
        if(boxExit<1)runner.root.rotation.y=face(bases[0],bases[1])-.52*batSide*(1-boxExit)
        const diff=dir-runner.root.rotation.y
        runner.root.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*(replaySnap?1:1-Math.exp(-dt*18))
        let watch=0,lookUp=0
        if(following&&run&&!run.out){
          const dx=g.ball[0]-runner.root.position.x,dz=g.ball[2]-runner.root.position.z
          const yaw=Math.atan2(dx,dz)
          const dist=Math.hypot(dx,dz)
          if(pace<.03&&!through&&!slide){
            const delta=yaw-runner.root.rotation.y
            runner.root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*5))*smooth((dist-1)/3)
          }
          const race=run&&p.throw?.base===run.goal?smooth((.28-Math.abs(pos-run.goal))/.22):0
          const glance=pace<.03?1:(.18+.68*smooth((pos%1-.32)/.39))*(1-.88*race)
          const delta=yaw-runner.root.rotation.y
          watch=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-1.23,1.23)*glance
          lookUp=glance*clamp(Math.atan2(g.ball[1]-1.4,dist),-.4,.75)
        }
        const ease=1-Math.exp(-dt*8)
        runner.gaze=(runner.gaze||0)+(watch-(runner.gaze||0))*ease
        const meters=run?.meters
        const sprint=coast?{...coast,top:run.rate*27.432,scale:runner.root.scale.y}:exit?{meters:exit.meters,pace,top:run.rate*27.432,scale:runner.root.scale.y,brake:exit.brake,bank:0}:through?{meters:through.meters,pace,top:run.rate*27.432,scale:runner.root.scale.y,bank:run.firstStride&&!through.straight?smooth(through.pace/8)*.6:0,brake:through.brake}:g.active&&meters!=null&&!peel&&!run.out&&!p.dash
          ?{meters,pace,top:run.rate*27.432,bank,scale:runner.root.scale.y,brake:run.goal===4||run.start===0&&run.goal===1?0:smooth(1-Math.abs(run.goal-pos)/.12)}:null
        if(!live&&readyTime>=0&&i>0&&g.balls+g.strikes>0)runner.root.rotation.y=face(bases[i],g.fielders[i+1])
        runner.pose(t,{replay:g.replay,talk:readyTime>=0&&i>0&&g.balls+g.strikes>0?.65:0,breeze,sprint,slideStyle:run?.slide?.style,slide,slidePush:recovery?.push,speed:dt*pace/runner.root.scale.y,watch:runner.gaze,lookUp})
        if(!following&&!g.replay&&g.hitting&&live&&g.active&&p.focus>=0&&p.runners[p.focus]===run){
          this.cursor.visible=true;this.cursor.position.copy(flat(livePoint(run,playTime),.07))
        }
      }
      if(tracked&&(struck||live||followThrough||delivery||after&&g.age<(g.hitting&&!g.replay?.048:.105)||showReturn&&returnFlight<1&&this.fielders[1].root.visible)){
        const o=this.baseball
        o.visible=true;o.position.set(...(struck?deflection(g.impact||g.ball,g.age):tracked))
        const carrier=live?(p.holder>=0?p.holder:p.throw&&(p.throw.carry||p.throw.elapsed<p.throw.setup)?p.throw.from:-1):-1
        if(carrier>=0)o.position.copy(this.fielders[carrier].ballPosition())
        else if(live&&p.throw&&!p.throw.carry){
          const th=p.throw,[release,catching]=socketBlend(th)
          // Offset the release by the pose error at the seam, never by
          // the whole hand path. The ball must continue moving forward.
          if(release&&th.release&&this.fielders[th.from]){
            const delta=this.fielders[th.from].ballPosition().sub(vec(...th.release))
            o.position.addScaledVector(delta.clampLength(0,.29),release)
          }
          if(catching&&th.pocket&&this.fielders[th.receiver]&&!th.error){
            const delta=this.fielders[th.receiver].ballPosition().sub(vec(...th.pocket))
            o.position.addScaledVector(delta.clampLength(0,.48),catching)
          }
        }
        else if(after&&!struck&&!p&&g.msg!=='Foul ball'){
          o.position.lerp(this.fielders[1].ballPosition(),smooth(g.age/.049))
          if(g.pitch?.tipped&&g.age<.049){
            const deflect=Math.sin(Math.PI*g.age/.049)
            o.position.x+=(g.pitch.tipOffset||0)*deflect
            o.position.y+=.061*deflect
          }
          if(returnFlight){
            // Use the exact release pose, even if the frame skipped over release.
            this.fielders[1].body.localToWorld(o.position.set(...catcherRelease))
            o.position.lerp(this.fielders[0].ballPosition(),returnFlight)
            o.position.y+=4.9*.79*.79*returnFlight*(1-returnFlight)
          }
        }
        if(carrier>=0&&p.throw?.fumble&&p.throw.elapsed<p.throw.fumble){
          o.position.y=bobble(p.throw.elapsed/p.throw.fumble)
        }
        const dist=o.position.distanceTo(this.camera.position)
        // Limit broadcast enlargement after contact. Keep the pitch camera
        // and the physical radius used for catches and bounces independent.
        const span=dist*Math.tan(this.camera.fov*PI/360)
        const batted=!!p&&!p.dash&&!p.throw&&carrier<0
        const inbound=g.pitch&&!p&&!showReturn&&!struck&&(delivery||after)
        const progress=inbound?Math.max(0,(pitchTime-g.pitch.wind)/g.pitch.travel):0
        const scale=inbound?pitchRadius(span,progress,g.opts.level):carrier>=0?ballRadius:batted?Math.max(ballRadius,span*(following?.0039:g.filmFlight?.0068:.0053)):
          showReturn?Math.max(.042,dist*.0027):live&&p.throw?
            Math.max(.042,span*.006):Math.max(.042,span*(following?.007:live?.014:.013))
        o.scale.setScalar(scale)
        if(g.contactCam){
          const crush=.14*smooth(1-Math.abs(g.impactOffset)/.026)
          o.scale.set(ballRadius*(1+crush*.53),ballRadius*(1+crush*.53),ballRadius*(1-crush))
        }
        const rolling=live&&p.ground&&!p.dash&&!p.throw&&carrier<0
        if(rolling){
          // Keep the enlarged broadcast ball sitting on the turf and rotate
          // its seams by distance traveled, including a bounce off the fence.
          o.position.y+=scale-ballRadius
          o.rotation.set(0,-p.angle,0,'YXZ')
          o.rotateX(-Math.hypot(...p.pos)/ballRadius)
        }else if(live&&p.throw&&carrier<0){
          const th=p.throw
          const yaw=Math.atan2(th.pocket[0]-th.release[0],th.pocket[2]-th.release[2])
          o.rotation.set(0,yaw,.17*(g.defender(th.from).throws==='L'?-1:1),'YZX')
          o.rotateX(-(th.elapsed-th.setup)*52)
        }else if(showReturn){
          o.rotation.set(returnFlight*31,0,.18,'ZXY')
        }else if(inbound){
          pitchRotation(o,g.pitch,progress)
        }else o.rotation.set(t*25,0,0,'XYZ')
        if(g.contactCam&&Math.abs(g.impactOffset)<.026)o.rotation.set(0,0,t*24)
        if(p?.homer&&p.landing?.point&&g.arc){
          const [x,y,z]=p.landing.point
          const point=this.project(x,y,z)
          if(point.visible&&point.y>48&&point.y<innerHeight-70){
            const el=this.landingLabel
            el.hidden=false;el.style.left=clamp(point.x,84,innerWidth-84)+'px';el.style.top=point.y+'px'
            el.textContent=`${p.landing.kind} · ${Math.round(Math.hypot(x,z)/.3048)} ft${x< -15?' LF':x>15?' RF':' CF'}`
          }
        }
        this.shade.visible=live&&carrier<0;this.shade.position.set(tracked[0],.046,tracked[2])
        this.shade.scale.setScalar(scale*.91)
        if(!inbound&&!after&&!rolling&&carrier<0&&(!g.replay||dt>0)){
          this.trace.unshift(o.position.clone());this.trace.length=Math.min(batted?5:9,this.trace.length)
          this.ghosts.forEach((ghost,i)=>{
            if(this.trace[i+1]){
              ghost.visible=true;ghost.position.copy(this.trace[i+1]);ghost.scale.setScalar(scale*(batted?.72-i*.13:.91-i*.09))
            }
          })
        }
        else this.trace=[]
      }else this.trace=[]
    }
    this.park.userData.floodShadows?.(this.crew)
    this.park.userData.visitPlaza?.(this.camera,t)
    this.park.userData.visitMonuments?.(this.camera,dispose,!g)
    const prepared=this.park.userData.visitCrew?.(this.camera,g?.phase==='ready'&&!g.replay&&!g.warming&&!g.cage&&g.age<1.9)
if(prepared)this.prepareSideline(prepared)
    this.park.userData.visitSeats?.(this.camera,t,this.economy)
    if(g&&!this.fieldPrepared&&!g.replay&&!g.cage&&g.phase==='ready')this.prepareField()
    this.renderPark()
  }
  // A real draw uploads geometry, morph targets and skeleton textures that
  // compile() cannot. The normal frame clears the one pixel before display.
  warmDraw(camera,actors,isolated=false){
    const renderer=this.renderer
    const scissor=renderer.getScissor(new T.Vector4())
    const enabled=renderer.getScissorTest(),shadows=renderer.shadowMap.autoUpdate
    const masks=[]
    const isolate=node=>{
      masks.push([node,node.layers.mask])
      node.layers.enable(30)
    }
    try{
      for(const node of actors)node.visible=true
      if(isolated){
        renderer.shadowMap.autoUpdate=false
        camera.layers.set(30)
        for(const node of actors)node.traverseVisible(isolate)
        for(const light of this.warmLights)isolate(light)
      }
      renderer.setScissor(0,0,1,1)
      renderer.setScissorTest(true)
      renderer.render(this.scene,camera)
    }finally{
      renderer.setScissor(scissor)
      renderer.setScissorTest(enabled)
      renderer.shadowMap.autoUpdate=shadows
      for(const [node,mask] of masks)node.layers.mask=mask
      for(const node of actors)node.visible=false
    }
  }
  prepareSideline(actor){
    // Prime one hidden actor during setup. All live scene layers stay
    // outside this camera to avoid a second full stadium draw.
    const camera=this.warmCamera??=new T.PerspectiveCamera(100,1,.1,10)
    actor.getWorldPosition(camera.position)
    camera.position.z+=3
    this.warmDraw(camera,[actor],true)
  }
  prepareField(){
    const camera=this.camera.clone()
    camera.position.set(0,36,18)
    camera.fov=76
    camera.lookAt(0,0,-45)
    camera.updateProjectionMatrix()
    const hidden=[this.runners[0]?.root,this.fielders[0]?.heldBall,this.baseball,
      this.fieldArrow,this.drop,this.shade,this.cursor,this.ghosts[0],
      ...this.fielders.map(actor=>actor.root)].filter(node=>node&&!node.visible)
    this.warmDraw(camera,hidden)
    this.fieldPrepared=true
  }
  renderPark(){
    // At altitude the air between the camera and the field should stay clear.
    // Keep weather haze intact for the next ground-level shot.
    if(this.scene.fog?.isFogExp2&&this.camera.position.y>100){
      const fog=this.scene.fog,density=fog.density
      fog.density*=Math.max(.27,80/this.camera.position.y)
      try{this.renderer.render(this.scene,this.camera)}
      finally{fog.density=density}
    }else this.renderer.render(this.scene,this.camera)
  }
}
