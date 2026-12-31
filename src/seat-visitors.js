import * as T from 'three'
import {seatedFan} from './plaza-fans.js'

// Order by distance, with a small preference for the centre of the frame.
// The pool stays bounded while the camera moves between different decks.
export function seatsInView(groups,camera,range=24){
  const eye=camera.position
  const clip=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const frustum=new T.Frustum().setFromProjectionMatrix(clip)
  const body=new T.Sphere(new T.Vector3(),.49)
  const ahead=camera.getWorldDirection(new T.Vector3())
  const seats=[]
  for(const group of groups){
    for(let i=0;i<group.rows.length;i++){
      const [pos]=group.rows[i]
      const x=pos[0]-eye.x,y=pos[1]+.68-eye.y,z=pos[2]-eye.z
      const d=x*x+y*y+z*z
      if(d>range*range)continue
      body.center.set(pos[0],pos[1]+.68,pos[2])
      if(!frustum.intersectsSphere(body))continue
      const dot=x*ahead.x+y*ahead.y+z*ahead.z
      seats.push({group,i,d,score:d+.9*(d-dot*dot)})
    }
  }
  return seats.sort((a,b)=>a.score-b.score)
}

// Hero seats and midrange instances replace the corresponding background
// instances. A negative cap flag clips only that one original instance.
// Reset the flag on a camera cut or exit, including when a park is reused.
export function seatVisitors(root,groups,makeMiddle,makeFan=seatedFan){
  const detail=new T.Group(),actors=[],hidden=[]
  const oldClip=new T.Matrix4(),clip=new T.Matrix4(),matrix=new T.Matrix4(),color=new T.Color()
  let middle,prevBudget,prevOccupancy,shown=false
  function restore(){
    for(const {group,i,flag} of hidden){
      group.hats.setW(i,flag)
      group.hats.needsUpdate=true
    }
    hidden.length=0
  }
  function mask(group,i){
    hidden.push({group,i,flag:group.hats.getW(i)})
    group.hats.setW(i,-1)
    group.hats.needsUpdate=true
  }
  function hide(){
    if(!shown)return
    restore()
    shown=detail.visible=false
    for(const actor of actors)actor.row=null
  }
  function update(camera,t,economy){
    const catchSpot=root.userData.catchSpot
    const stretch=!!root.userData.stretchSeats
    if(!root.userData.tourSeats&&!catchSpot&&!stretch)return hide()
    // Keep the actual catching glove and the visible ball on the same
    // instanced animation instead of replacing it with an idle spectator.
    const budget=catchSpot||root.userData.preview?.moment==='playoffs'?0:stretch?(economy?12:26):economy?18:32
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const occupancy=root.userData.occupancy??1
    if(!shown||prevBudget!==budget||occupancy!==prevOccupancy||!clip.equals(oldClip)){
      prevOccupancy=occupancy
      const seats=seatsInView(groups,camera,stretch?42:24).filter(({group,i})=>{
        const [x,,z]=group.rows[i][0]
        const rank=(x*8.21+z*17.91)*13.738
        return rank-Math.floor(rank)<=occupancy
      })
      if(!seats.length){hide();return}
      if(!detail.parent){
        detail.name='Explorer seating'
        root.add(detail)
        middle=makeMiddle()
        detail.add(middle)
      }
      oldClip.copy(clip)
      prevBudget=budget
      detail.visible=shown=true
      restore()
      const nearby=seats.filter(s=>s.d<16**2).slice(0,budget)
      const assigned=new Set()
      for(const actor of actors){
        if(!nearby.some(s=>s.group.rows[s.i]===actor.row))actor.row=null
        actor.root.visible=!!actor.row
      }
      for(const seat of nearby){
        const {group,i}=seat,row=group.rows[i]
        let actor=actors.find(a=>a.row===row)
        if(!actor){
          actor=actors.find(a=>!a.row)
          if(!actor){
            actor=makeFan(root.userData.tour.team,1000+actors.length)
            if(!actor)break
            actors.push(actor)
            detail.add(actor.root)
          }
          actor.row=row
          actor.place(row)
          actor.root.visible=true
        }
        mask(group,i)
        assigned.add(seat)
      }

      // Nearby sections beyond the skinning budget still have real faces,
      // forearms, folded knees and jersey art. Submit them in one draw.
      const {headwear,skinTone}=middle.geometry.attributes
      let j=0
      for(const seat of seats){
        const {group,i}=seat
        if(assigned.has(seat)||group.close&&(!economy||stretch))continue
        if(j>=(economy&&!stretch?176:448))break
        group.mesh.getMatrixAt(i,matrix)
        middle.setMatrixAt(j,matrix)
        group.mesh.getColorAt(i,color)
        middle.setColorAt(j,color)
        headwear.copyAt(j,group.hats,i)
        skinTone.copyAt(j,group.faces,i)
        mask(group,i)
        j++
      }
      middle.count=j
      middle.visible=j>0
      if(j)headwear.needsUpdate=skinTone.needsUpdate=middle.instanceMatrix.needsUpdate=middle.instanceColor.needsUpdate=true
    }
    for(const actor of actors)if(actor.row)actor.pose(t,root.userData.reaction||0,stretch)
  }
  root.userData.visitSeats=update
  root.userData.clearSeats=hide
}
