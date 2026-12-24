import * as T from 'three'
import {ballpark,dispose} from './park.js'
import {player} from './player.js'
import {bases,canvasTex} from './ground.js'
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
function ballModel(){
  const map=canvasTex(256,128,(c,w,h)=>{
    c.fillStyle='#fffeeb';c.fillRect(0,0,w,h);c.strokeStyle='#c9312f';c.lineWidth=3
    for(let i=0;i<2;i++){
      c.beginPath()
      for(let j=0;j<=256;j++)c.lineTo(j,h*(i?.75:.25)+Math.cos(j/256*PI*2)*18)
      c.stroke()
    }
  })
  return new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshStandardMaterial({map,emissive:0x44402f}))
}
export class View {
  constructor(canvas){
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
    this.renderer.shadowMap.enabled=true
    this.renderer.shadowMap.type=T.PCFShadowMap
    this.scene=new T.Scene()
    this.camera=new T.PerspectiveCamera(44,1,.048,800)
    this.crew=new T.Group();this.scene.add(this.crew)
    this.baseball=ballModel();this.cursor=ring('#d1ff34',1.35);this.drop=ring('#fff9d0',1.32);this.shade=ring('#151622',.34)
    this.scene.add(this.baseball,this.cursor,this.drop,this.shade)
    this.ghosts=Array.from({length:8},(_,i)=>{
      const ghost=new T.Mesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:0xffed97,transparent:true,opacity:.38*(1-i/8),depthWrite:false}))
      this.scene.add(ghost);return ghost
    })
    this.trace=[]
    this.labels=document.createElement('div')
    this.labels.className='labels'
    document.querySelector('#app').append(this.labels)
    this.labels.innerHTML='<div class="zone"><i></i><i></i><i></i><i></i><b></b><span></span></div>'+[1,2,3,4].map(i=>'<div class="base-flag">'+i+'</div>').join('')
    this.zone=this.labels.querySelector('.zone')
    this.flags=[...this.labels.querySelectorAll('.base-flag')]
    this.resize()
    window.addEventListener('resize',()=>this.resize())
  }
  resize(){
    const w=innerWidth,h=innerHeight
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.75,Math.sqrt(2600000/(w*h))))
    this.renderer.setSize(w,h,false)
    this.camera.aspect=w/h
    this.camera.updateProjectionMatrix()
  }
  setPark(team,time){
    const key=team.id+time
    if(key===this.currentPark)return
    this.currentPark=key
    if(this.park)dispose(this.park)
    this.park=ballpark(team,time)
    this.scene.fog=this.park.userData.fog;this.scene.add(this.park)
  }
  shot(pos,focus,fov){
    this.camera.position.copy(pos)
    this.camera.fov=fov
    this.camera.lookAt(focus);this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld()
    this.park.children[0].position.copy(pos)
  }
  rebuild(g){
    dispose(this.crew)
    this.crew=new T.Group();this.scene.add(this.crew)
    const add=(kind,person,team=g.defense,detail=true)=>{
      const actor=player(team,team===g.opts.home,kind,person,detail)
      this.crew.add(actor.root)
      return actor
    }
    this.fielders=g.fielders.map((_,i)=>add(i===0?'pitch':i===1?'catch':'glove',g.defense.roster[i===0?9:i-1],g.defense,i<2))
    this.batter=add('bat',g.hitter,g.offense)
    this.runners=[g.hitter,...g.on].map(r=>r?add('run',r,g.offense,false):null)
    this.rosterKey=g.hitter.id+g.inning+g.outs+g.score[g.half].order
    this.lastHalf=g.half
    this.actorGame=g
  }
  project(x,y,z){
    const p=vec(x,y,z).project(this.camera)
    return {x:(1+p.x)*innerWidth/2,y:(1-p.y)*innerHeight/2,visible:p.z<1&&p.z>-1}
  }
  strikeZone(g){
    const a=this.project(-.284,1.459,0),b=this.project(.284,.595,0)
    const cx=(a.x+b.x)/2,cy=(a.y+b.y)/2,w=Math.abs(a.x-b.x),h=b.y-a.y
    this.screen={cx,cy,w,h,dir:g.hitting?1:-1}
    Object.assign(this.zone.style,{left:cx+'px',top:cy+'px',width:w+'px',height:h+'px'})
    const marker=(el,x,y)=>{
      el.style.left=(50+50*x*this.screen.dir)+'%';el.style.top=(50-50*y)+'%'
    }
    const aim=this.zone.querySelector('b')
    aim.hidden=g.phase==='result'
    marker(aim,...(g.swing&&g.hitting?g.swing.aim:g.aim))
    const loc=this.zone.querySelector('span')
    const assist=g.hitting&&g.opts.level===0&&g.phase==='delivery'&&g.age>g.pitch.wind
    loc.hidden=!assist&&g.phase!=='result'
    loc.classList.toggle('forecast',assist)
    if(assist){
      const left=g.pitch.travel+g.pitch.wind-g.age
      loc.style.setProperty('--size',clamp((left-.176)*4.5+1,1,4.5))
      loc.classList.toggle('now',Math.abs(left-.176)<.116)
    }
    if(g.pitch)marker(loc,g.pitch.x,g.pitch.y)
  }
  aim(x,y){
    const {cx,cy,w,h,dir}=this.screen
    return [2*(x-cx)/w*dir,2*(cy-y)/h]
  }
  render(g,t,dt,intro=0){
    this.cursor.visible=this.drop.visible=this.baseball.visible=this.shade.visible=false
    this.ghosts.forEach(o=>o.visible=false)
    this.flags.forEach(o=>o.hidden=true)
    this.zone.hidden=true
    this.crew.visible=!!g
    if(!g){
      if(this.boardGame){this.park.userData.board();this.boardGame=null}
      const sway=Math.sin(t*.118)*7.4
      this.shot(vec(sway,26,-0+32),vec(-sway*.8,12,-59),Math.max(49,61-this.camera.aspect*6))
    }else{
      if(this.actorGame!==g||this.lastHalf!==g.half||this.rosterKey!==g.hitter.id+g.inning+g.outs+g.score[g.half].order&&g.phase==='ready')this.rebuild(g)
      const boardKey=g.runs.join()+g.inning
      if(this.lastBoard!==boardKey||this.boardGame!==g){
        this.park.userData.board(...g.teams,g.runs,g.inning);this.lastBoard=boardKey;this.boardGame=g
      }
      const live=!!g.play,p=g.play,delivery=g.phase==='delivery',after=g.phase==='result'
      const aspect=this.camera.aspect
      if(intro||g.phase==='change'||g.phase==='final'){
        const angle=intro?1-intro:.6+Math.sin(t*.2)*.3
        this.shot(vec(57-angle*82,46-angle*20,26),vec(0,6,-45),58)
      }else if(live){
        const bp=g.ball
        const aim=p.throw?bp:p.holder>=0?bp:[mix(bp[0],p.dest[0],.27),0,mix(bp[2],p.dest[1],.27)]
        const x=aim[0],z=aim[2]
        const h=38+Math.max(0,-z-22)*.25
        const nextCam=vec(x*.31,h,31+z*.095)
        const nextLook=vec(x*.56,1,Math.min(-14,z*.55-11))
        if(this.lastPlay!==p){
          this.follow=nextCam;this.look=nextLook;this.lastPlay=p;this.trace=[]
        }
        this.follow.lerp(nextCam,1-Math.exp(-dt*4.9));this.look.lerp(nextLook,1-Math.exp(-dt*4.9))
        this.shot(this.follow,this.look,Math.min(89,Math.max(53,76/aspect)))
        if(g.active){
          this.cursor.visible=!g.hitting
          this.cursor.position.copy(flat(g.fielders[p.selected],.075))
          this.drop.visible=p.holder<0&&!p.throw
          this.drop.position.copy(flat(p.target,.063))
          this.drop.scale.setScalar(1.8+.24*Math.sin(t*7))
          for(let i=0;i<4;i++){
            const [x,z]=bases[i+1],sc=this.project(x,1.6,z)
            const el=this.flags[i]
            el.hidden=g.hitting||!sc.visible
            el.classList.toggle('highlight',p.queue===i+1||p.throw?.base===i+1)
            const labelY=clamp(sc.y,48,innerHeight-(innerWidth>1050?97:135))
            el.style.transform='translate('+clamp(sc.x,22,innerWidth-22)+'px,'+labelY+'px) translate(-50%,-100%)'
          }
        }
      }else{
        if(g.hitting)this.shot(vec(.012,1.52,3.19),vec(0,1.11,-5.6),Math.max(36,31/aspect))
        else this.shot(vec(-3.1,2.36,-31.3),vec(1.52,1.1,0),Math.max(15.6,20/aspect))
        this.strikeZone(g);this.zone.hidden=false
      }
      for(let i=0;i<9;i++){
        const o=this.fielders[i],loc=g.fielders[i],obj=o.root
        const vel=live&&g.active?Math.min(.21,Math.hypot(obj.position.x-loc[0],obj.position.z-loc[1])):0
        obj.position.copy(flat(loc,i===0&&!live?.22:.01))
        obj.rotation.y=live?face(loc,p.throw?bases[p.throw.base]:p.pos):i===1?PI:face(loc,[0,0])
        obj.visible=i!==1||!g.hitting||live
        obj.scale.setScalar(live?1.46:1)
        const wind=i===0&&!live?g.wind*clamp(1-(g.age-(g.pitch?.wind||0))*.96):0
        o.pose(t,{speed:vel,wind,live,reach:live&&p.selected===i&&p.holder<0&&!p.throw?clamp(1-flat(loc).distanceTo(flat(p.pos))/4):0,throwing:p?.throw?.from===i?clamp(1-p.throw.elapsed*3):0})
      }
      const bat=this.batter
      bat.root.visible=!live
      bat.root.position.set(-.857,.01,.066);bat.root.rotation.y=PI/2
      const swing=g.swing?clamp(((delivery?g.age:g.pitch.wind+g.pitch.travel+g.age)-g.swing.at)/.39):-1
      bat.pose(t,{swing,aim:g.hitting?g.swing?.aim:[g.pitch?.x||0,g.pitch?.y||0]})
      for(let i=0;i<4;i++){
        const runner=this.runners[i]
        if(!runner)continue
        const run=p?.runners.find(r=>r.start===i)
        const pos=run?run.pos:i
        runner.root.visible=live?!run?.out&&!run?.scored:i>0
        runner.root.scale.setScalar(live?1.44:1)
        runner.root.position.copy(flat(runnerPosition(pos)))
        runner.root.rotation.y=face(runnerPosition(pos),bases[run&&run.goal<pos?Math.floor(pos):Math.min(4,Math.floor(pos)+1)])
        runner.pose(t,{speed:run&&Math.abs(run.goal-pos)>.01&&g.active?dt*5.2:0})
        if(g.hitting&&g.active&&p.focus>=0&&p.runners[p.focus]===run){
          this.cursor.visible=true;this.cursor.position.copy(flat(runnerPosition(pos),.07))
        }
      }
      if(g.ball&&(live||delivery||after&&g.age<.12)){
        const o=this.baseball
        o.visible=true;o.position.set(...g.ball)
        const dist=o.position.distanceTo(this.camera.position)
        const scale=Math.max(.042,dist*Math.tan(this.camera.fov*PI/360)*(live?.014:.013))
        o.scale.setScalar(scale);o.rotation.x=t*25
        this.shade.visible=live;this.shade.position.set(g.ball[0],.046,g.ball[2])
        this.shade.scale.setScalar(scale*.91)
        if(!after){
          this.trace.unshift(o.position.clone());this.trace.length=Math.min(9,this.trace.length)
          this.ghosts.forEach((ghost,i)=>{
            if(this.trace[i+1]){
              ghost.visible=true;ghost.position.copy(this.trace[i+1]);ghost.scale.setScalar(scale*(.91-i*.09))
            }
          })
        }
      }else this.trace=[]
    }
    this.renderer.render(this.scene,this.camera)
  }
}
