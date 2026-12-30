import {warningTrack} from './playing-surface.js'
import * as T from 'three'
import {mowOutfield} from './turf.js'
import {uniformArt} from './uniform-art.js'
import {fence} from './data/teams.js'
export const backstopRadius=13.7
export function foulTerritory(team){
  if(!Number.isFinite(team?.seed)||team.id==='VA')return backstopRadius
  if(team.historic)return 15.1
  return 12.6+(team.seed%9)*.28
}
export const side = 27.432 / Math.SQRT2
export const bases = [[0,0],[side,-side],[0,-2*side],[-side,-side],[0,0]]
export const positions = [[0,-18.44],[0,1.25],[19.5,-23],[10,-33],[-19.5,-23],[-10,-33],[-40,-65],[0,-85],[40,-65]]
export const names = ['Pitcher','Catcher','First base','Second base','Third base','Shortstop','Left field','Center field','Right field']
export function random(seed){
  return ()=>((seed = Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
export function canvasTex(w,h,draw) {
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=8
  return tex
}
export const direction = (a,d)=>[d*Math.sin(a),-d*Math.cos(a)]
export function field(team,pixelsPerMeter=16){
  const backstopRadius=foulTerritory(team)
  // One continuous surface for the turf, base paths, warning track and chalk.
  const rng=random(team.seed)
  const texture = canvasTex(256*pixelsPerMeter,192*pixelsPerMeter,(ctx,w,h)=>{
    ctx.scale(pixelsPerMeter,pixelsPerMeter)
    ctx.translate(128,153)
    ctx.fillStyle='#344e40';ctx.fillRect(-128,-153,256,192)
    // Follow both quarter-circle foul corners and the outfield fence so
    // the warning track keeps its width around differently shaped parks.
    const outline=inset=>{
      const r=backstopRadius-inset
      const L=fence(team,-Math.PI/4),R=fence(team,Math.PI/4)
      ctx.beginPath()
      ctx.moveTo(-r/Math.SQRT2,r/Math.SQRT2)
      const bend=(sign,length,from,to)=>{
        for(let j=0;j<=12;j++){
          const t=from+(to-from)*j/12
          const u=length-backstopRadius+r*Math.cos(t*Math.PI/2),v=r*Math.sin(t*Math.PI/2)
          ctx.lineTo(sign*(u+v)/Math.SQRT2,(v-u)/Math.SQRT2)
        }
      }
      bend(-1,L,1,0)
      for(let i=-48;i<=48;i++){
        const angle=i*Math.PI/192
        ctx.lineTo(...direction(angle,fence(team,angle)-inset))
      }
      bend(1,R,0,1)
      ctx.arc(0,0,r,Math.PI/4,3*Math.PI/4)
      ctx.closePath()
    }
    outline(-.55)
    const track=warningTrack(team)
    ctx.fillStyle=track.color;ctx.fill()
    ctx.save();ctx.clip()
    outline(track.width)
    ctx.rect(-128,-153,256,192)
    ctx.clip('evenodd')
    // Parallel drag lines around the track and a shaded drainage strip.
    const grit=random(team.seed+221)
    for(let j=0;j<34;j++){
      outline(.18+j*(track.width-.25)/34)
      ctx.strokeStyle=j%7?'#fbe3aa29':'#47231336';ctx.lineWidth=j%7?.053:.114;ctx.stroke()
    }
    outline(.23);ctx.strokeStyle='#34181163';ctx.lineWidth=.51;ctx.stroke()
    outline(track.width-.12);ctx.strokeStyle='#411c1244';ctx.lineWidth=.23;ctx.stroke()
    for(let i=0;i<25000;i++){
      ctx.fillStyle=i%2?'#361d1440':'#ffe1b347'
      const a=(grit()-.5)*Math.PI/2
      const [x,z]=direction(a,fence(team,a)-grit()*track.width)
      ctx.fillRect(x,z,.033+.11*grit(),.072)
    }
    ctx.restore()
    outline(track.width)
    ctx.save();ctx.clip()
    mowOutfield(ctx,team)
    for(const item of team.customPark?.items||[]){
      if(item.type!=='paint')continue
      ctx.save()
      ctx.translate(item.x,item.z)
      ctx.rotate(Math.atan2(item.x,-item.z))
      ctx.font='italic 900 '+(6*item.scale)+'px "Barlow Condensed"'
      ctx.textAlign='center';ctx.fillStyle='#fffee4bd'
      ctx.fillText(item.label||team.id,0,0,21)
      ctx.restore()
    }
    // Foul-line art is sampled separately in the turf shader below.
    // Soft variation across the larger mowing passes and striped perimeter cut.
    const turfNoise=random(team.seed+315)
    for(let i=0;i<630;i++){
      const x=turfNoise()*202-101,z=turfNoise()*154-139
      const gradient=ctx.createRadialGradient(x,z,0,x,z,2+turfNoise()*9)
      gradient.addColorStop(0,i%2?'#bde37714':'#06261719')
      gradient.addColorStop(1,i%2?'#bde37700':'#06261700')
      ctx.fillStyle=gradient;ctx.fillRect(x-11,z-11,22,22)
    }
    for(const [offset,w,c] of [[.73,1.46,'#193d25a1'],[1.99,1,'#a2c7644a'],[.09,.19,'#071e1566']]){
      outline(track.width+offset);ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke()
    }
    const mow=(ang,alpha)=>{
      ctx.save();ctx.rotate(ang);ctx.fillStyle='rgba(180,219,93,'+alpha+')'
      for(let i=-180;i<180;i+=11)ctx.fillRect(i,-180,5.5,360)
      ctx.restore()
    }

    ctx.restore()
    const disk=(x,y,r,color)=>{
      ctx.beginPath();ctx.fillStyle=color;ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
    }
    const dirt=team.historic?'#ae6946':['#bc744e','#c07850','#af6848','#c8855e'][team.seed%4]
    ctx.beginPath();ctx.moveTo(0,1.7)
    ctx.lineTo(-27,-25.3);ctx.bezierCurveTo(-26,-54,26,-54,27,-25.3)
    ctx.closePath();ctx.fillStyle=dirt;ctx.fill()
    ctx.strokeStyle='#5326115c';ctx.lineWidth=.23;ctx.stroke()
    // Overlapping curved drag passes follow the lip of the infield.
    ctx.save();ctx.clip()
    for(let j=0;j<142;j++){
      ctx.beginPath()
      ctx.arc(0,-side,13+j*.109,Math.PI,2*Math.PI)
      ctx.lineWidth=j%14?.033:.089
      ctx.strokeStyle=j%14?'#ffe7ae2b':'#6b331729'
      ctx.stroke()
    }
    ctx.restore()
    ctx.save()
    ctx.translate(0,-side);ctx.rotate(Math.PI/4)
    ctx.beginPath();ctx.roundRect(-12.4,-12.4,24.8,24.8,1.3)
    ctx.strokeStyle='#56281463';ctx.lineWidth=.47;ctx.stroke()
    ctx.fillStyle='#37793f';ctx.fill()
    ctx.strokeStyle='#194c2c';ctx.lineWidth=.18;ctx.stroke()
    ctx.save();ctx.clip();mow(0,.12);ctx.restore();ctx.restore()
    // Packed soil under each landing foot, with lifted clay on the edge.
    function scuff(x,z,w,d,angle=0){
      ctx.save();ctx.translate(x,z);ctx.rotate(angle);ctx.scale(w,d)
      const g=ctx.createRadialGradient(0,0,.04,0,0,1)
      g.addColorStop(0,'#401a0b83');g.addColorStop(.46,'#63211149')
      g.addColorStop(.78,'#fad1992b');g.addColorStop(1,'#fcc78300')
      ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2)
      for(let j=0;j<52;j++){
        const a=rng()*Math.PI*2,r=rng()*.87
        ctx.fillStyle=j%3?'#511e0b40':'#ffe19a43'
        ctx.fillRect(r*Math.cos(a),r*Math.sin(a),.11,.058)
      }
      ctx.restore()
    }
    for(let i=1;i<4;i++){
      disk(...bases[i],3,dirt)
      ctx.lineWidth=.105;ctx.strokeStyle='#53281245';ctx.stroke()
      const [x,z]=bases[i],dx=[0,-1,1,1][i]
      scuff(x+dx*.61,z+.59,.51,1.42,dx*-.79)
      scuff(x,z,.62,.62)
      ctx.save();ctx.clip();ctx.translate(...bases[i]);ctx.rotate(i*Math.PI/2-Math.PI/4)
      for(let j=-25;j<=25;j++){
        ctx.fillStyle=j%7?'#ffd69b27':'#77381726'
        ctx.fillRect(j*.12,-3,.038,6)
      }
      // Clumps and loose sand gather around the outer lip of the bag.
      for(let j=0;j<390;j++){
        const a=rng()*Math.PI*2,d=.34+2.51*rng()**2
        ctx.fillStyle=j%3?'#66311745':'#ffd5a455'
        ctx.fillRect(d*Math.sin(a),d*Math.cos(a),.035+rng()*.068,.04+rng()*.121)
      }
      ctx.restore()
    }
    disk(0,0,4.1,dirt)
    disk(0,-18.44,2.8,dirt)
    for(const [z,r] of [[0,4.1],[-18.44,2.8]]){
      for(let j=0;j<13;j++){
        ctx.beginPath();ctx.arc(0,z,r-j*.087,.21*j,Math.PI*1.46+j*.21)
        ctx.strokeStyle=j===0?'#45190777':j%3?'#f1d49947':'#6434183f'
        ctx.lineWidth=j===0?.15:.064;ctx.stroke()
      }
    }
    for(const k of [-1,1]){
      scuff(k*.91,.42,.31,.48,k*.23);scuff(k*.87,-.47,.32,.56,-k*.36)
    }
    scuff(0,1.49,.64,.59)
    scuff(.06,-18.27,.62,.41);scuff(-.04,-16.98,.44,.87,.04)
    for(let s of [-1,1]){
      // Plate chalk is rendered analytically in the turf material.
      ctx.strokeStyle='#fff6de';ctx.lineWidth=.06
      ctx.save()
      ctx.rotate(s*Math.PI/4)
      ctx.strokeRect(4.55*s,-30,2*s,5.7)
      ctx.strokeStyle='#fff6de90';ctx.lineWidth=.08
      ctx.beginPath();ctx.arc(9.1*s,-4.4,1.26,0,Math.PI*2);ctx.stroke()
      ctx.restore()
    }
    // Multiscale grass and clay granularity.
    ctx.resetTransform()
    // Do not retain a second copy of the entire field while painting grain.
    let n=341
    for(let row=0;row<h;row+=64){
      const im=ctx.getImageData(0,row,w,Math.min(h-row,64)),data=im.data
      for(let i=0;i<data.length;i+=4){
        n=Math.imul(1664525,n)+1013904223|0
        const delta=n/160000000
        data[i]+=delta;data[i+1]+=delta;data[i+2]+=delta
      }
      ctx.putImageData(im,0,row)
    }
    ctx.scale(pixelsPerMeter/16,pixelsPerMeter/16)
    for(let i=0;i<14000;i++){
      const x=2048+(rng()-.5)*340,y=(rng()>.45?2448:2153)+(rng()-.5)*120
      ctx.fillStyle=rng()>.5?'#fff0be24':'#4d1c002c';ctx.fillRect(x,y,rng()*1.7,.9)
    }
  })
  texture.addEventListener('dispose',()=>{texture.image.width=texture.image.height=1})
  const mat = new T.MeshStandardMaterial({map:texture,roughness:1})
  // Keep sharp artwork close up without raising the entire field resolution.
  const badge=team.customPark?null:canvasTex(512,256,c=>{
    const art=uniformArt(team)
    for(const i of [0,1])c.drawImage(team.historic?art.cap:i?art.state:art.shield,i*256+4,4,248,248)
  })
  if(badge)mat.addEventListener('dispose',()=>badge.dispose())
  mat.customProgramCacheKey=()=>badge?'turf-badges':'turf-plain'
  // A second UV frequency keeps the dirt detailed up close at home plate.
  const noise=canvasTex(512,512,(ctx,w,h)=>{
    const im=ctx.createImageData(w,h)
    for(let p=0;p<im.data.length;p+=4){
      const k=160+95*rng()
      im.data[p]=im.data[p+1]=im.data[p+2]=k;im.data[p+3]=255
    }
    ctx.putImageData(im,0,0)
  })
  noise.wrapS=noise.wrapT=T.RepeatWrapping
  noise.anisotropy=4
  const daylight={value:new T.Vector3()}
  const windOffset={value:new T.Vector2()},moisture={value:0},rainTime={value:0},wear={value:0},cut={value:new T.Vector2(1,0)},weather={value:new T.Vector4()}
  mat.onBeforeCompile=shader=>{
    shader.uniforms.cloudOffset=windOffset;shader.uniforms.parkLight=daylight;shader.uniforms.grain={value:noise};shader.uniforms.parkWeather=weather
    shader.uniforms.wear=wear;shader.uniforms.cutAxis=cut
    if(badge){
      shader.uniforms.clubBadges={value:badge}
      shader.fragmentShader='uniform sampler2D clubBadges;\n'+shader.fragmentShader
    }
    shader.uniforms.moisture=moisture;shader.uniforms.rainTime=rainTime
    shader.fragmentShader='uniform sampler2D grain; uniform vec3 parkLight; uniform float moisture,rainTime,wear; uniform vec2 cutAxis,cloudOffset; uniform vec4 parkWeather;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        float grainValue=texture2D(grain,vMapUv*vec2(74.,56.)).r;
        float clay=smoothstep(.03,.105,diffuseColor.r-diffuseColor.g);
        float damp=moisture*clay;
        float grass=smoothstep(.018,.09,diffuseColor.g-diffuseColor.r);
        float nearMask=1.-smoothstep(10.,35.,length(vViewPosition));
        float blade=texture2D(grain,vMapUv*vec2(146.,62.)+vec2(.12,.51)).r;
        diffuseColor.rgb *= mix(1.,grainValue,.46)*(1.-damp*.39);
        vec2 fieldPoint=vMapUv*vec2(256.,192.)-vec2(128.,39.);
        ${badge?`
        float paintSide=sign(fieldPoint.x);
        vec2 markOffset=fieldPoint-vec2(paintSide*(38.+${(backstopRadius-6.4).toFixed(3)}),38.-${(backstopRadius-6.4).toFixed(3)})*.70710678;
        vec2 markUv=.5+vec2(markOffset.x+paintSide*markOffset.y,markOffset.y-paintSide*markOffset.x)*.70710678/5.;
        if(all(lessThan(abs(markUv-.5),vec2(.5)))){
          vec4 ink=texture2D(clubBadges,vec2(markUv.x*.5+step(0.,paintSide)*.5,markUv.y));
          diffuseColor.rgb=mix(diffuseColor.rgb,ink.rgb*(.7+.3*grainValue),ink.a*${team.historic?'.63':'.88'});
        }` : ''}
        // Worn launch points and stride channels. Dirt darkens as it packs.
        // World-space chalk, with an anti-aliased edge at every zoom.
        vec2 linePoint=vec2(abs(fieldPoint.x),fieldPoint.y);
        vec2 edge=abs(linePoint-vec2(.95,.12))-vec2(.58,1.);
        float outline=abs(max(edge.x,edge.y))-.027;
        float foulLine=abs(linePoint.x-linePoint.y-.2)*.7071-.054;
        float lineDist=min(outline,max(foulLine,max(-linePoint.y-.2,linePoint.y-(fieldPoint.x<0.?${(fence(team,-Math.PI/4)/Math.SQRT2).toFixed(2)}:${(fence(team,Math.PI/4)/Math.SQRT2).toFixed(2)}))));
        float aa=clamp(fwidth(lineDist)*.65,.001,.2);
        lineDist+=nearMask*(grainValue-.67)*.029;
        // Windrows of loose chalk sit just outside the painted lines.
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.83,.67),nearMask*.15*grainValue*(1.-smoothstep(.0,.074,lineDist)));
        float lineOpacity=1.-smoothstep(-aa,aa,lineDist);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.98,.92,.79),lineOpacity*(.945+.05*grainValue));
        float grit=texture2D(grain,fieldPoint*vec2(.111,.096)).r;
        float detail=nearMask*(1.-lineOpacity)*(1.-smoothstep(.012,.046,fwidth(fieldPoint.y)));
        // Fine rake marks run across the packed dirt. Grass fibers follow
        // the club's mowing axis. Both disappear before they can alias.
        float rake=sin(157.*fieldPoint.y+5.*grit+fieldPoint.x*10.);
        vec2 nearBag=min(abs(linePoint-vec2(19.397,19.397)),vec2(50.));
        float bagDist=min(length(nearBag),length(fieldPoint-vec2(0.,38.795)));
        float compact=max(1.-smoothstep(.24,1.92,bagDist),1.-smoothstep(.45,1.73,length(fieldPoint-vec2(0.,17.9))));
        float flecks=texture2D(grain,fieldPoint*vec2(.64,.58)).r;
        diffuseColor.rgb*=1.+clay*(.21*(grit-.68)-compact*.095+detail*.46*(flecks-.68));
        diffuseColor.rgb*=1.+grass*(.14*(grit-.67)+detail*.28*(blade-.65));
        float fiber=sin(dot(fieldPoint,cutAxis)*215.+11.*blade);
        diffuseColor.rgb*=1.+nearMask*clay*.33*(grit-.66)+detail*(.046*clay*rake+.052*grass*fiber);
        vec2 boxPrint=vec2(abs(fieldPoint.x)-.86,fieldPoint.y);
        float cleats=1.-smoothstep(.048,.155,length(vec2(boxPrint.x,abs(boxPrint.y)-.37)));
        vec2 strideMark=vec2(fieldPoint.x+.04,fieldPoint.y-17.63);
        float drag=1.-smoothstep(.065,.24,length(vec2(strideMark.x,strideMark.y*.22)));
        float divot=smoothstep(.18,.82,wear)*clay*max(cleats,drag);
        diffuseColor.rgb*=1.-divot*(.34+.07*sin(110.*fieldPoint.y));
        float stripe=smoothstep(-.2,.2,sin(dot(fieldPoint,cutAxis)*.42))-.5;
        // The grooves at every bag deepen and darken under foot traffic.
        vec2 lanes=vec2(linePoint.x,abs(linePoint.y-19.397));
        float pathDist=abs(lanes.x+lanes.y-19.397)*.7071;
        float scuff=(1.-smoothstep(.12,.83,pathDist+.25*(flecks-.5)))*smoothstep(.06,.86,wear);
        float track=max(scuff,compact*wear);
        diffuseColor.rgb*=1.-clay*track*(.13+.22*moisture);
        float dew=moisture*grass*(.36+.59*blade);
        diffuseColor.rgb*=1.-.18*dew;
        vec2 drift=fieldPoint*.043+cloudOffset*vec2(4.2,-4.2);
        float billow=.26*sin(2.32*drift.x+drift.y)+.17*cos(3.1*drift.y-drift.x);
        float shade=smoothstep(-.27,1.52,sin(drift.x)+cos(drift.y*1.37)+billow);
        // Two scales of cloud cover share the sky's wind vector.
        shade=mix(shade,smoothstep(.35,.81,texture2D(grain,drift*.091).r),.28);
        float glint=.092+.107*abs(dot(cutAxis,parkWeather.zw));
        diffuseColor.rgb*=1.+grass*(nearMask*(blade-.94)*.30+glint*stripe);\n        diffuseColor.rgb*=vec3(1.)-vec3(.25,.225,.17)*shade*parkWeather.y;
        // Project the curved home-plate roof and supporting ribs across
        // foul territory. Fade out the penumbra as the floodlights take over.
        vec2 towardRoof=vec2(fieldPoint.x,-fieldPoint.y)-parkLight.xy;
        float beam=sin(atan(towardRoof.x,towardRoof.y)*26.);
        float rim=length(towardRoof)+smoothstep(.36,.44,beam)*.64;
        float shelter=smoothstep(19.,21.6,rim)*smoothstep(.04,.56,towardRoof.y/max(1.,rim));
        diffuseColor.rgb*=1.-shelter*parkLight.z*(.3-.18*parkWeather.y);
        // Chalk is abraded in the boxes and along the base paths. Leave
        // the long outfield lines and the physical bags untouched.
        float chalk=smoothstep(.42,.72,diffuseColor.b);
        float traffic=1.-smoothstep(2.,30.,length(fieldPoint));
        float breakup=smoothstep(.13,.91,1.-grainValue*.67+wear*.54);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.16,.065),chalk*breakup*min(1.,traffic*wear+.23*moisture));`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor-=grass*(.09+.06*stripe)+detail*(.043*clay*rake+.047*grass*fiber);
        roughnessFactor=mix(roughnessFactor,.17+.22*grainValue,damp);
        roughnessFactor=mix(roughnessFactor,.27+.11*blade,dew);`)
      .replace('#include <opaque_fragment>',`
        vec3 ray=transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float sheen=pow(1.-abs(ray.y),3.)*(.38+.62*grainValue);
        vec3 reflection=mix(vec3(.26,.34,.43),vec3(.82,.89,1.),smoothstep(.04,.7,ray.y));
        vec2 cell=vMapUv*vec2(370.,278.);
        float pulse=fract(rainTime*1.74+fract(dot(floor(cell),vec2(.753,.291))));
        float ring=1.-smoothstep(.0,.045,abs(length(fract(cell)-.5)-pulse*.45));
        float lamp=pow(max(0.,dot(ray,normalize(vec3(.46,.34,-1.)))),64.);
        lamp+=pow(max(0.,dot(ray,normalize(vec3(-.58,.36,-1.)))),76.);
        // Overlapping stadium light pools, soft enough to preserve the ball.
        vec2 center=fieldPoint-vec2(0.,42.);
        float banks=exp(-dot(center,center)*.00031)+.46*exp(-dot(fieldPoint,fieldPoint)*.0034);
        outgoingLight*=1.+(banks-.34)*.078*(1.-parkLight.z);
        float pools=smoothstep(.38,.81,moisture)*smoothstep(.42,.78,grit*.74+track*.24+compact*.16)*clay;
        outgoingLight+=vec3(.69,.81,.94)*dew*(.14*lamp+.06*sheen);
        reflection=mix(reflection,vec3(.075,.105,.15),.86*(1.-parkLight.z));
        outgoingLight=mix(outgoingLight,reflection,pools*(.085+.26*sheen));
        outgoingLight=mix(outgoingLight,reflection,.36*damp*sheen);
        outgoingLight+=vec3(.9,.94,1.)*damp*(.19*lamp+.057*ring*(1.-pulse));
        #include <opaque_fragment>`)
  }
  const field=new T.Mesh(new T.PlaneGeometry(256,192),mat)
  field.userData.daylight=daylight
  field.name='turf';field.userData.moisture=moisture;field.userData.rainTime=rainTime
  field.userData.windOffset=windOffset;field.userData.noise=noise;field.userData.weather=weather;field.userData.wear=wear;field.userData.cut=cut
  field.rotation.x=-Math.PI/2
  field.position.z=-57
  field.receiveShadow=true
  // A sloped patch with matching turf UVs blends the pitcher's mound
  // into the diamond and leaves the pitching rubber slightly proud.
  const raised=new T.RingGeometry(0,2.76,48,10)
  const {position,uv}=raised.attributes
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i)
    const d=Math.hypot(x,y),t=Math.max(0,(d-.63)/2.13)
    position.setZ(i,.004+.212*(1-t*t*(3-2*t)))
    uv.setXY(i,.5+x/256,.5+(y+18.44-57)/192)
  }
  raised.computeVertexNormals()
  const mound=new T.Mesh(raised,mat)
  mound.position.y=18.44-57
  mound.receiveShadow=true
  field.add(mound)
  return field
}
