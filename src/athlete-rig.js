import * as T from 'three'
import models from './data/athlete-rig.json' with {type:'json'}

// Local +Y runs along the forearm, +Z cups the ball. The action controller
// continues to aim at the center of the palm, not the base of the wrist.
export function articulatedHand(parent,mesh,woman,side,color,gloved,onBat=false){
  const hand=models[woman?0:1].hand
  const geometry=new T.BufferGeometry()
  const scale=(woman?1:.92)*(gloved?1.055:1)
  const place=source=>{
    const data=new Float32Array(source.length)
    for(let i=0;i<data.length;i+=3){
      data[i]=side*scale*source[i]*.0001
      data[i+1]=scale*source[i+1]*.0001-.059
      data[i+2]=scale*source[i+2]*.0001-.014
    }
    return new T.BufferAttribute(data,3)
  }
  const rest=place(hand.pos),grip=place(hand.grip)
  if(onBat){
    // Curl the fingertips in toward the 34 mm handle. Keep the cuff
    // and open target untouched for the glove adjustment between pitches.
    for(let i=0;i<grip.count;i++){
      const y=grip.getY(i),z=grip.getZ(i)
      const pad=T.MathUtils.smoothstep(y,-.048,.022)
      const tip=T.MathUtils.smoothstep(z,.018,.064)
      const u=y-pad*(woman?.008:.019)-tip*.012-.005*pad
      const v=z-pad*.006-tip*(woman?.019:.026)-.011*pad
      // Seat the interior surface against the tape while retaining the
      // thickness of the knuckles and the contour of the wrist opening.
      const r=Math.hypot(u,v)
      const contact=1-T.MathUtils.smoothstep(r,.021,.041)
      const scale=r<.018?.018/Math.max(.0001,r):1+contact*(.018/r-1)*.92
      grip.setXYZ(i,grip.getX(i)*(.98-.05*pad),u*scale,v*scale)
    }
  }else if(!gloved){
    // Leave the palm and cuff in place. Shape the finger pads around the
    // ball while allowing the open-hand morph to release it.
    for(let i=0;i<grip.count;i++){
      const x=grip.getX(i),y=grip.getY(i),z=grip.getZ(i)
      const pad=T.MathUtils.smoothstep(rest.getY(i),.012,.063)
      const r=Math.max(.001,Math.hypot(x,y-.008,z-.039))
      const k=1+pad*T.MathUtils.clamp((.039-r)/r,-.095,.19)
      grip.setXYZ(i,x*k,.008+(y-.008)*k,.039+(z-.039)*k)
    }
  }
  const index=hand.tris.slice()
  if(side<0)for(let i=0;i<index.length;i+=3){
    const x=index[i];index[i]=index[i+1];index[i+1]=x
  }
  geometry.setIndex(index)
  geometry.setAttribute('position',grip)
  geometry.computeVertexNormals()
  const closed=geometry.attributes.normal
  geometry.deleteAttribute('normal')
  geometry.setAttribute('position',rest)
  geometry.computeVertexNormals()
  geometry.morphAttributes.position=[grip]
  geometry.morphAttributes.normal=[closed]
  const rgb=new Float32Array(rest.count*3),tone=new T.Color(color)
  for(let i=0;i<rest.count;i++){
    const y=rest.getY(i),edge=T.MathUtils.smoothstep(y,-.071,-.031)
    let shade=.65+.33*edge
    if(gloved){
      const x=rest.getX(i)*side,z=rest.getZ(i)
      const back=T.MathUtils.smoothstep(-z,.016,.035)
      // Flexible knuckle panels and stitched leather on the back of the hand.
      const seam=Math.abs(Math.abs(x+.011*Math.sin(y*54))-.018)
      const piping=1-T.MathUtils.smoothstep(seam,.001,.004)
      const inset=.5+.5*Math.cos(156*y+7*x)
      const pad=T.MathUtils.smoothstep(y,-.037,-.024)*(1-T.MathUtils.smoothstep(y,.009,.024))
      shade*=1-back*(.32*piping+.26*inset)*pad
      if(Math.abs(y+.04)<.004)shade*=.41
      if(y>.026)shade*=.89+.11*Math.cos(247*y)
    }
    tone.toArray(rgb,i*3)
    for(let k=0;k<3;k++)rgb[i*3+k]*=shade
  }
  geometry.setAttribute('color',new T.BufferAttribute(rgb,3))
  const model=mesh(parent,geometry)
  model.name='Articulated hand'
  return amount=>{model.morphTargetInfluences[0]=T.MathUtils.clamp(amount,0,1)}
}

// Smooth over the source mesh's horizontal edge loops, keeping the
// rise from the waistband and the hollow just above the hamstrings.
export function backPanel(woman,t){
  const values=models[woman?0:1].seat
  const x=T.MathUtils.clamp(4+36*t,0,values.length-1)
  const j=Math.floor(x)
  const at=k=>values[T.MathUtils.clamp(k,0,values.length-1)]
  const sample=k=>(at(k-2)+4*at(k-1)+6*at(k)+4*at(k+1)+at(k+2))/16
  return .0001*T.MathUtils.lerp(sample(j),sample(j+1),x-j)
}

// The resampled skin uses the same joint-space coordinates as the game.
// Read only at mesh construction. Animation deforms the resulting vertices.
export function anatomy(woman){
  const model=models[woman?0:1]
  return (part,t,angle)=>{
    const rings=model[part]
    const y=T.MathUtils.clamp(t,0,1)*(rings.length-1),j=Math.min(rings.length-2,Math.floor(y))
    const u=angle*(16/Math.PI)+32,i=Math.floor(u)
    const ring=k=>T.MathUtils.lerp(rings[k][i&31],rings[k][(i+1)&31],u-i)
    return T.MathUtils.lerp(ring(j),ring(j+1),y-j)*.0001
  }
}
