import {Color,Vector3} from 'three'

// Each game creates fresh player objects. Reuse the marks when someone
// goes from the field to the batter's box or returns as a runner.
const uniforms=new WeakMap(),workload=new WeakMap()
const soil={slide:1,dive:2}

export function uniformWear(person,seed){
  const panels=[],marks=new Vector3()
  let current=0
  function add(geometry,region,side=1,mappedCloth=null){
    const panel={limb:geometry.userData.limb,uv:geometry.attributes.uv,buffer:geometry.attributes.color,region,side,offset:0,
      cloth:mappedCloth?new Color(mappedCloth):null}
    geometry.userData.panel=panel
    panels.push(panel)
  }
  function repaint(mask){
    if(current===mask)return
    for(const panel of panels){
      const {uv,offset,buffer:color}=panel
      if(!panel.base)panel.base=color.array.slice(offset*3,(offset+uv.count)*3)
      for(let i=0;i<uv.count;i++){
        const part=panel.limb?.[i]
        const side=part?Math.sign(part):panel.side
        const region=part?Math.abs(part)===2?'arm':'thigh':panel.region
        const cloth=region==='arm'?null:panel.cloth
        const u=uv.getX(i),v=uv.getY(i)
        const a=2*Math.PI*u
        const front=(1+Math.sin(a))*.5
        const fleck=.5+.5*Math.sin(82*v+Math.sin(a*7+seed%17)*5+3*Math.sin(91*a))
        const streak=(center,width)=>Math.max(0,1-Math.abs(center+.083*Math.sin(5*a)-v)/width)
        let scuff=0
        if(mask&soil.slide){
          if(region==='hip')scuff=(1-front)*streak(.46,.47)
          if(region==='thigh')scuff=(side<0?.82:.46)*streak(.53,.58)
          if(region==='shin')scuff=(side>0?.39:.77)*streak(.16,.32)
          if(region==='chest')scuff=(1-front)*streak(.11,.23)
        }
        if(mask&soil.dive){
          if(region==='chest')scuff=Math.max(scuff,front*streak(.42,.52))
          if(region==='arm')scuff=.74*streak(.53,.41)
          if(region==='thigh')scuff=Math.max(scuff,.67*front*streak(.77,.38))
          if(region==='shin')scuff=Math.max(scuff,.84*streak(.15,.26))
        }
        if(mask&&region==='shin')scuff+=.23*streak(.33+.04*side,.23)*Math.max(0,2.3*fleck-1.55)
        const blend=Math.min(.89,scuff*(.67+.48*fleck)*(.68+.16*(mask>>2)))
        const base=panel.base,k=i*3
        color.setXYZ(i+offset,
          base[k]*(1-blend)+blend*.327/(cloth?.r||1),
          base[k+1]*(1-blend)+blend*.114/(cloth?.g||1),
          base[k+2]*(1-blend)+blend*.048/(cloth?.b||1))
      }
      color.needsUpdate=true
    }
    marks.set(mask&1,(mask>>1)&1,Math.min(1,(mask>>2)*.21+.28)*Number(!!mask))
    current=mask
  }
  function sync(){repaint(uniforms.get(person)||0)}
  function stain(kind){
    const last=uniforms.get(person)||0
    const mask=(last&3)|(soil[kind]||0)|(Math.min(5,(last>>2)+1)<<2)
    uniforms.set(person,mask)
    repaint(mask)
  }
  // Share effort when a fielder becomes a hitter or baserunner. Actors
  // are tied to a single game's roster and do not keep previous games alive.
  function work(dt,motion,delivery){
    const intensity=Math.max(motion,delivery>0&&delivery<1.45?.72:0)
    const previous=workload.get(person)||0
    if(previous||intensity)workload.set(person,Math.max(0,Math.min(.46,previous+Math.min(dt,.05)*(intensity*.078-.004))))
  }
  function clean(){uniforms.delete(person);workload.delete(person);repaint(0)}
  return {add,stain,sync,clean,marks,work,get exertion(){return workload.get(person)||0}}
}
