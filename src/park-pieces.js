import * as T from 'three'
import {rearRail} from './video-wall.js'
import {canvasTex} from './ground.js'
import {roofMascot} from './park-mascot.js'

export function parkPieces(root,team,{box,put,sign,night}){
  const motions=[]
  for(const item of team.customPark?.items||[]){
    const {type,bay,scale:s}=item
    if(bay==null||type==='lower'||type==='upper')continue
    const a=rearRail(team,bay),b=rearRail(team,bay+1)
    const x=(a[0]+b[0])/2,z=(a[2]+b[2])/2,y=(a[1]+b[1])/2
    const width=Math.hypot(b[0]-a[0],b[2]-a[2])*.93
    const angle=Math.atan2(a[2]-b[2],b[0]-a[0]),c=Math.cos(angle),q=Math.sin(angle)
    const at=(u,h,v)=>[x+c*u+q*v,y+h,z-q*u+c*v]
    const part=(ink,u,h,v,w,d,l,shape='box')=>put(shape,ink,...at(u,h,v),w,d,l,angle)
    const stone='#55646a'
    const plinth=()=>{
      part(stone,0,-y/2,-2.45,width,y,4.8)
      part('#d1c6a7',0,.03,-2.45,width,.2,4.9)
      for(let i=-1;i<=1;i++)part('#303c45',i*width*.4,-y/2,-4.9,.26,y,.32)
    }
    if(type==='city'||type==='mill'){
      const city=type==='city',count=city?3:1
      for(let i=0;i<count;i++){
        const u=(i-1)*(city?11:0),depth=-37-i*11
        const w=city?10+i:23,h=(city?[32,56,41][i]:21)*s
        const ink=city?['#405768','#415062','#5b6471'][i]:'#8d4f41'
        part(ink,u,h/2-y,depth,w,h,12)
        part('#344459',u,h-y,depth,w+.5,.88,12.45)
        part(ink,u,h+1.45-y,depth,w*.68,2.7,8)
        if(city&&i===1)part('#babdc1',u,h+6-y,depth,.25,10,.25)
        for(let j=2;j<h-1;j+=3){
          for(let k=1;k<w-1;k+=2){
            part(night?(j+k+i)%4?'#ffd890':'#1f3444':city?'#87adbf':'#3a484b',u-w/2+k+.41,j-y,depth+6.05,1.37,1.88,.14,night?'lit':'box')
          }
          part('#253743',u,j-1.1-y,depth+6.12,w,.14,.26)
        }
      }
      continue
    }
    plinth()
    if(type==='palm'||type==='garden'){
      part('#5b7840',0,.18,-2.5,width,.22,4.6)
      if(type==='palm'){
        for(const j of [-1,1]){
          const u=width*.23*j,h=(6+j)*s
          part('#76604c',u,h*.5,-2.3,.37,h,.37,'round')
          for(let k=0;k<9;k++){
            const a=k*Math.PI*2/9
            put('leaf',k%2?'#22724a':'#488549',...at(u+1.24*s*Math.sin(a),h-.24*s,-2.3+1.24*s*Math.cos(a)),.97*s,.49*s,3.65*s,angle+a,.3)
          }
        }
      }else for(let j=0;j<12;j++){
        const u=(j-5.5)*width/12
        part('#285736',u,.84*s,-2.9,width*.14,1.67*s,2,'leaf')
        for(let k=0;k<3;k++)part(['#ece0a3','#db6444','#dc92a9'][(j+k)%3],u+.22*(k-1),(.51+k*.25)*s,-1.15-k*.25,.65,.56*s,.67,'leaf')
      }
    }else if(type==='pine'||type==='oak'||type==='ivy'){
      part('#526d3a',0,.18,-2.5,width,.22,4.6)
      for(let j=0;j<5;j++){
        const u=width*(j-2)*.185,depth=j%2?-3.1:-1.5,h=s*(1+(j*7%5)*.09)
        if(type!=='ivy')part('#564332',u,h*1.9,depth,.31,h*3.8,.31,'round')
        part(j%2?'#3b743e':'#225630',u,(type==='ivy'?1:type==='pine'?4.4:4)*h,depth,
          width*.29*h,(type==='ivy'?1.8:type==='pine'?7.2:4.5)*h,3.6*h,type==='pine'?'needle':'leaf')
      }
    }else if(type==='mascot'){
      const host=new T.Group()
      host.position.set(...at(0,.15,-2));host.rotation.y=angle;host.scale.setScalar(s*1.8);root.add(host)
      motions.push(roofMascot(host,team,[{side:1,panel:5,len:1,rot:0,P:()=>[0,0,0]}]))
    }else{
      const flag=type==='flag',number=type==='number',w=Math.min(width*.94,(number?4:flag?4.2:10)*s),h=number?w:w*.47
      const height=flag?7*s:h*.5+1
      part('#ccd2cc',flag?-w/2:0,(height+h*.5)/2,-2,.16,height+h*.5,.16,'round')
      const tex=canvasTex(768,number?768:360,(ctx,W,H)=>{
        ctx.fillStyle=team.primary;ctx.fillRect(0,0,W,H)
        ctx.strokeStyle='#ffd485';ctx.lineWidth=15;ctx.strokeRect(15,15,W-30,H-30)
        ctx.textAlign='center';ctx.textBaseline='middle'
        ctx.font='italic 900 '+Math.floor(H*.76)+'px "Barlow Condensed"';ctx.fillStyle='#fff3dc'
        ctx.fillText((item.label||team.id).toUpperCase(),W/2,H*.48,W-66)
      })
      part('#152c40',0,height,-2,w+.13,h+.13,.25)
      sign(...at(0,height,-1.84),w,h,angle,tex)
    }
  }
  return (t,game)=>{for(const tick of motions)tick(t,game)}
}
