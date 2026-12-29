import * as T from 'three'
import {canvasTex,random} from './ground.js'
import {smooth,ballRadius} from './fielding.js'

// Preserve the hand and plate dimensions. Only help distant pitches, and
// ease out the small allowance well before the ball reaches the strike zone.
export function pitchRadius(span,progress,level){
  const help=level===0?.015:level===1?.009:.005
  return ballRadius+help*smooth(progress/.09)*smooth((span-2.4)/5.2)
}

// Tilt, gyro angle, revolutions over a full delivery. The same seam pose
// is shown at a given point of flight in real time and on replay.
const rotation={
  Fastball:[.13,.09,16],Slider:[1.14,1.02,18],Curveball:[2.78,.23,20],
  Changeup:[-.64,.42,12],Sinker:[-.72,.22,15],Cutter:[.58,.63,17],
  Splitter:[-.24,.53,8],Sweeper:[1.48,.41,19],'Circle change':[-.84,.32,13],Slurve:[2.13,.47,19],
  'Two-seam':[-.56,.26,15],'12-6 curve':[Math.PI,.04,21],'Knuckle curve':[2.85,.32,22],
  'Gyro slider':[1.28,1.44,18],Forkball:[2.96,.54,6],Screwball:[-2.2,.28,16],
  Palmball:[-.82,.74,9],Knuckleball:[.18,.25,.58]
}
export function pitchRotation(ball,pitch,progress){
  const [axis,gyro,turns]=rotation[pitch.name]??rotation.Fastball
  const side=pitch.side||1
  ball.rotation.set(-progress*2*Math.PI*turns,gyro*side,axis*side,'ZYX')
}

export function ballModel(){
  const rng=random(2942)
  const map=canvasTex(1024,512,(c,w,h)=>{
    c.fillStyle='#fffdf5';c.fillRect(0,0,w,h)
    for(let i=0;i<31000;i++){
      c.fillStyle=i%4?'#83664816':'#ac81532a'
      c.fillRect(rng()*w,rng()*h,rng()*2,1.6)
    }
    // One continuous figure-eight seam traced on a unit sphere. Wrap the
    // equirectangular texture so the stitching crosses the back cleanly.
    function seam(t){
      const x=.75*Math.cos(t)+.25*Math.cos(3*t)
      const z=.75*Math.sin(t)-.25*Math.sin(3*t)
      const y=Math.sqrt(.75)*Math.sin(2*t)
      return [w*(.5+Math.atan2(z,x)/(2*Math.PI)),h*(.5-Math.asin(y)/Math.PI)]
    }
    c.lineJoin=c.lineCap='round'
    const delta=2*Math.PI/108
    for(let i=0;i<108;i++){
      const t=i*delta,[x,y]=seam(t),[a,b]=seam(t+.001)
      const u=(a-x+w*1.5)%w-w*.5
      const cos=Math.sin(y*Math.PI/h)
      const angle=Math.atan2(b-y,u*cos)
      for(const shift of (x<36?[0,w]:x>w-36?[0,-w]:[0])){
        c.save();c.translate(x+shift,y);c.scale(1/cos,1);c.rotate(angle)
        c.strokeStyle='#99493781';c.lineWidth=2.8
        c.beginPath();c.moveTo(-6,0);c.lineTo(6,0);c.stroke()
        for(const k of [-1,1]){
          c.strokeStyle='#a01e19';c.lineWidth=2.9
          c.beginPath();c.moveTo(-3,k*10.3);c.quadraticCurveTo(3,k*3.8,3,0);c.stroke()
          c.strokeStyle='#e35039';c.lineWidth=.94;c.stroke()
          c.fillStyle='#62332a';c.beginPath();c.arc(-3,k*10.3,1.65,0,Math.PI*2);c.fill()
        }
        c.restore()
      }
    }
  })
  map.wrapS=T.RepeatWrapping
  const leather=new T.MeshStandardMaterial({map,roughness:.74,bumpMap:map,bumpScale:-.0004})
  return new T.Mesh(new T.SphereGeometry(1,40,28),leather)
}
