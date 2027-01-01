import {Color,Vector3} from 'three'
import {faceKeys} from './appearance.js'
import {library,portraitRelief} from './athlete-face.js'
import {loadUniform} from './local-uniform.js'

const relief=portraitRelief(library)

const outfits={}
{
  const sources={man:new URL('./data/athletes/man.glb',import.meta.url),
    woman:new URL('./data/athletes/woman.glb',import.meta.url)}
  await Promise.all(Object.entries(sources).map(async ([key,url])=>{
    let bytes
    if(url.protocol==='file:'&&!import.meta.env){
      // Node simulation uses the identical GLB geometry and bone weights.
      const {readFile}=await import('node:fs/promises')
      const file=await readFile(url)
      bytes=file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength)
    }else{
      const response=await fetch(url,{cache:'default'})
      if(!response.ok)throw Error('Failed to load '+key+' athlete ('+response.status+')')
      bytes=await response.arrayBuffer()
    }
    outfits[key]=await loadUniform(bytes,key)
  }))
}
export const leagueUniform=woman=>outfits[woman?'woman':'man']

// Mix the stable roster ID so consecutive slots have independent contours.
export function faceTraits(seed){
  return Array.from({length:6},()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/2147483648-1
  })
}

// Roster ID is the only input to identity. A trade, a different jersey
// or a left-handed batting pose must not change a player's features.
export function faceIdentity(seed,woman){
  const count=woman?6:8,offset=woman?8:0
  const slot=seed%count
  let n=Math.imul(seed^(seed>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  n=(n^(n>>>16))>>>0
  const primary=offset+slot
  const secondary=offset+(slot+1+n%(count-1))%count
  // Avoid teeth from smiling portraits crossing the animated lip seam.
  const lips=woman?[8,9,10,12][(n>>>5)%4]:[0,1,3,4,5,7][(n>>>5)%6]
  const [temple,bridge,chinWidth]=faceTraits(n^0x7358b9ec)
  const [mouth,fullness,arch,tilt,cheek,profile]=faceTraits(n)
  return {primary,secondary,lips,mouth,fullness,arch,tilt,cheek,profile,temple,bridge,chinWidth}
}

// Preserve the baked fabric detail while sampling team art in the bind pose.
// No roster information is written into either shared GLB.
export function dress(template,kit){
  const {cloth,trim,ink,skin,pants,shirt,armSleeve,hair,facial,mirrored,woman,frame,variant,boxy,round,eyeWear}=kit
  const mat=template.clone()
  const vintage=kit.kitStyle==='throwback'||kit.kitStyle==='wool'
  mat.roughness=vintage?.96:.86
  mat.normalScale.setScalar(vintage?.57:.43)
  const rgb=x=>new Color(x)
  const [jaw,chin,nose,brow,bridge,eyes]=faceTraits(kit.seed).map((base,i)=>{
    const change=(kit.features?.[faceKeys[i]]||0)/100
    return base*(1-Math.abs(change))+change
  })
  const id=faceIdentity(kit.seed,woman)
  const iris=rgb(({Hazel:'#927440',Green:'#54705a',Blue:'#4f7493',Gray:'#687781'})[kit.features?.eyeColor]??'#694122')
  const expression=mat.userData.expression=new Vector3()
  const uniforms={
    iris,expression,effort:mat.userData.effort=new Vector3(),eyeAim:mat.userData.eyeAim=new Vector3(),wearMarks:kit.wearMarks??new Vector3(),
    reliefMap:relief,portraitTiles:new Vector3(relief?id.primary:-1,id.secondary,id.lips),
    mouthShape:new Vector3(id.mouth,id.fullness,id.arch),
    boneStructure:new Vector3(id.temple,id.bridge,id.chinWidth),
    contourShape:new Vector3(id.tilt,id.cheek,id.profile),
    lowerShape:new Vector3(jaw,chin,nose),upperShape:new Vector3(brow,bridge,eyes),
    shirtArt:shirt,jerseyTint:rgb(cloth),trouserTint:rgb(pants),teamTrim:rgb(trim),
    beltTint:rgb(kit.belt||kit.socks||ink),wool:vintage?1:0,sockTint:rgb(kit.socks||ink),skinTint:rgb(skin),hairTint:rgb(hair),sleeveTint:rgb(armSleeve||skin),
    faceStyle:new Vector3(facial==='Beard'?1:facial==='Stubble'?.48:facial==='Goatee'?.8:0,
      ['Mustache','Goatee','Beard'].includes(facial)?1:0,eyeWear==='Eye black'?1:0),
    bodyStyle:new Vector3(1+frame*.54,(boxy?.08:round?.07:-.04)+.09*(variant-.5),mirrored?-1:1),
    shaved:kit.haircut==='Shaved'?1:0,buildType:woman?1:0
  }
  mat.onBeforeCompile=shader=>{
    for(const [name,value] of Object.entries(uniforms))shader.uniforms[name]={value}
    shader.vertexShader='varying vec4 garment; uniform vec3 eyeAim; uniform float buildType; uniform vec3 bodyStyle,lowerShape,upperShape,expression,effort,mouthShape,contourShape,boneStructure; attribute float sleeveWeight;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        garment=vec4(position,sleeveWeight);
        // Sculpt the front of the head only, before skeletal deformation.
        if(position.y>.558 && position.y<.741){
          float h=position.y+.009*buildType, side=abs(position.x);
          float front=smoothstep(.016,.084,position.z);
          float jaw=smoothstep(.56,.61,h)*(1.-smoothstep(.62,.681,h));
          float chin=jaw*(1.-smoothstep(.018,.052,side))*front;
          float nose=(1.-smoothstep(.004,.032,side))*(1.-smoothstep(.006,.036,abs(h-.68)))*front;
          float eyes=(1.-smoothstep(.007,.029,abs(h-.707)))*front*(1.-smoothstep(.048,.077,side));
          float cheek=front*smoothstep(.017,.046,side)*(1.-smoothstep(.046,.084,side))*(1.-smoothstep(.003,.047,abs(h-.681)));
          transformed.z+=.0026*cheek*(upperShape.z+.65*expression.y);
          transformed.z-=.0014*eyes*(1.+.32*expression.z);
          transformed.x*=1.-.019*chin;
          transformed.y-=.0009*front*jaw*(1.-expression.y);
          transformed.y+=.0017*cheek*expression.y;
          // Keep expression changes inside the fitted crown and collar.
          float browBand=front*(1.-smoothstep(.004,.019,abs(h-.723)))*(1.-smoothstep(.042,.063,side));
          transformed.y+=browBand*(.0019*expression.y-.0024*expression.z*(1.-smoothstep(.015,.055,side)));
          transformed.y-=.0056*effort.y*jaw*front;
          transformed.z-=.0019*effort.y*chin;
          transformed.x*=1.+.018*jaw*front*lowerShape.y;
          transformed.x*=1.+.062*cheek*contourShape.y+jaw*.118*lowerShape.x+nose*.205*upperShape.y+eyes*.125*upperShape.z;
          // Keep the identity deformation in bind space so skin, eyelids,
          // beard and lips follow the same pose and the cap seat stays put.
          float lipDy=position.y-mix(.649,.634,buildType);
          float mouth=front*(1.-smoothstep(.021,.047,side))*(1.-smoothstep(.006,.023,abs(lipDy)));
          transformed.x*=1.+mouth*.145*mouthShape.x;
          transformed.y+=mouth*(lipDy*.18*mouthShape.y+.0017*contourShape.z);
          transformed.z+=mouth*.003*mouthShape.y+.004*cheek*contourShape.y;
          transformed.y+=.004*browBand*mouthShape.z+.00165*eyes*contourShape.x*clamp((side-.03)/.015,-1.,1.);
          transformed.z+=.004*contourShape.z*jaw*front+.003*browBand*upperShape.x;
          transformed.y-=.0035*lowerShape.y*jaw*front;
          transformed.y-=.006*lowerShape.y*chin;
          transformed.z+=.007*lowerShape.y*chin+.009*lowerShape.z*nose+.005*upperShape.x*eyes;
          // Sculpt the zygomatic arch, nose bridge and chin separately.
          // Ease back to the original skull at the fitted headband.
          float temple=smoothstep(.044,.075,side)*smoothstep(.662,.703,h)*(1.-smoothstep(.712,.738,h));
          float bridge=front*(1.-smoothstep(.004,.019,side))*smoothstep(.659,.682,h)*(1.-smoothstep(.689,.714,h));
          transformed.x*=1.+.042*temple*boneStructure.x+.114*chin*boneStructure.z;
          transformed.z+=.005*bridge*boneStructure.y-.003*chin*boneStructure.z;
          transformed.y+=.003*bridge*boneStructure.y;
          // Follow the eye sockets and lip corners of each scan in bind space.
          float dy=position.y-mix(.708,.699,buildType);
          float lid=(1.-smoothstep(.004,.017,abs(dy)))*eyes;
          transformed.y-=dy*lid*(.09+.10*buildType+.29*expression.x+.08*expression.z);
          float corner=front*smoothstep(.005,.024,side)*(1.-smoothstep(.025,.058,side))*
            (1.-smoothstep(.006,.029,abs(position.y-mix(.649,.634,buildType))));
          transformed.y+=corner*(.0006+.0056*expression.y-.0012*expression.z+.00055*expression.y*sign(position.x));
          transformed.x+=position.x*.092*corner*expression.y;
          transformed.z-=corner*.003*expression.y;
          transformed.y+=.0028*cheek*expression.y-.0015*chin*expression.z;
          transformed.y-=.0028*jaw*front*effort.y;
          transformed.z+=.0014*lipDy*mouth*expression.z;
        }
        // Soften the transition from the clavicle into the shoulder cap.
        // Weight the adjustment away from the face and the rotating humerus.
        float flank=abs(position.x);
        float upper=smoothstep(.29,.45,position.y)*(1.-smoothstep(.496,.58,position.y));
        float trap=upper*smoothstep(.03,.126,flank)*(1.-smoothstep(.169,.279,flank));
        transformed.y+=trap*mix(.009,.006,buildType);
        float deltoid=upper*smoothstep(.095,.218,flank);
        transformed.y-=.011*deltoid;
        transformed.x-=sign(position.x)*deltoid*mix(.012,.007,buildType);
        transformed.z*=1.+.026*upper*(1.-sleeveWeight);
        float waist=smoothstep(.05,.185,position.y)*(1.-smoothstep(.19,.34,position.y))*(1.-sleeveWeight);
        transformed.z*=1.-.064*waist;
        float fold=103.*position.y+21.*position.x+6.*position.z;
        float pleat=.72*sin(fold+1.2*sin(23.*flank))+.28*sin(1.83*fold-32.*position.x);
        transformed.z+=waist*pleat*(.0014+.001*eyeAim.z);
        transformed.x+=waist*.0022*eyeAim.z;
        transformed.x*=1.-.058*waist;
        // Weight transfers tension diagonally from the throwing shoulder
        // into the opposite side of the tucked shirt.
        float pull=eyeAim.z*(1.-sleeveWeight)*smoothstep(.07,.19,position.y)*(1.-smoothstep(.31,.42,position.y));
        float seam=sin(position.y*86.+position.x*27.*sign(eyeAim.z)+effort.z*.37);
        transformed.z+=sign(position.z)*.0027*pull*seam;
        transformed.x+=.0017*pull*sin(fold*.78);
        transformed.z*=1.-waist*.015;
        float ribs=smoothstep(.17,.33,position.y)*(1.-smoothstep(.38,.48,position.y))*(1.-sleeveWeight);
        float hipLine=smoothstep(-.22,-.06,position.y)*(1.-smoothstep(.025,.097,position.y));
        transformed.z*=1.+ribs*(.021+.009*effort.z)-.018*waist;
        transformed.x*=1.+.014*ribs-.013*hipLine;
        float tension=position.y*134.+abs(position.x)*27.+position.z*15.+effort.z*.64;
        float creases=(sin(tension)+.45*sin(tension*1.87))*(.0009+.0007*effort.x);
        transformed.z+=creases*sign(position.z)*waist;
        transformed.x+=.67*creases*sign(position.x)*waist;
        transformed.y+=.0012*effort.z*ribs;
        // Cut the yoke on a bias. Compressed folds gather toward the
        // waistband while the chest panel stays taut enough for the print.
        float dart=position.y+.41*abs(position.x)-.095*position.z;
        float gather=(1.-sleeveWeight)*smoothstep(.082,.135,position.y)*
          (1.-smoothstep(.25,.43,position.y))*smoothstep(.032,.154,flank);
        float tail=sin(74.*dart+1.7*pull+1.4*sin(25.*position.y));
        float drape=gather*(.0028*tail+.0012*sin(111.*dart+.79*pull));
        transformed.x+=drape*sign(position.x);
        transformed.z+=drape*sign(position.z);
        float hang=sleeveWeight*smoothstep(.18,.24,position.y)*(1.-smoothstep(.31,.42,position.y));
        transformed.z+=hang*.0024*sin(70.*position.y-34.*flank+.6*eyeAim.z);
        float knee=smoothstep(-.59,-.49,position.y)*(1.-smoothstep(-.42,-.31,position.y));
        float bunch=sin(position.y*151.+7.*abs(position.x)+position.z*39.);
        transformed.z+=knee*bunch*.0017;
        float cheek=smoothstep(.565,.626,position.y)*(1.-smoothstep(.663,.72,position.y));
        transformed.x*=mix(bodyStyle.x,1.+cheek*bodyStyle.y,smoothstep(.4,.58,position.y));
        transformed.z*=mix(bodyStyle.x,1.-.27*cheek*bodyStyle.y,smoothstep(.38,.59,position.y));
      `)
    shader.fragmentShader=`varying vec4 garment;
      uniform sampler2D shirtArt,reliefMap;
      uniform vec3 portraitTiles,mouthShape,contourShape;
      float reliefAt(vec2 p,float tile){
        vec2 uv=clamp(vec2(.5+p.x/208.,(44.-p.y)/195.),.012,.988);
        return texture2D(reliefMap,vec2(uv.x,(tile+uv.y)/14.)).r*1.9922;
      }
      uniform vec3 expression,iris,wearMarks,eyeAim,effort;
      uniform vec3 jerseyTint,trouserTint,teamTrim,sockTint,beltTint,skinTint,hairTint,sleeveTint,faceStyle,bodyStyle;
      uniform float buildType,shaved,wool;
      `+shader.fragmentShader
      .replace('#include <normal_fragment_maps>',`vec3 smoothHead=normal;
        #include <normal_fragment_maps>
        normal=normalize(mix(normal,smoothHead,max(.48*smoothstep(.54,.6,garment.y),smoothstep(.722,.744,garment.y))));
        // Perturb the lit normal in screen space using material-space
        // stitch heights. Includes the mirrored batter and moving arms.
        vec3 tx=dFdx(-vViewPosition),ty=dFdy(-vViewPosition);
        vec3 row=cross(ty,normal),col=cross(normal,tx);
        float area=dot(tx,row);
        vec3 slope=(dFdx(reliefHeight)*row+dFdy(reliefHeight)*col)*sign(area)/max(.00000001,abs(area));
        normal=normalize(normal-slope*min(1.,.29/max(.0001,length(slope))));`)
      .replace('#include <map_fragment>',`#include <map_fragment>
      float lettering=0.,reliefHeight=0.;
      vec3 p=garment.xyz;
      float x=p.x*bodyStyle.z, y=p.y, z=p.z;
      float l=dot(diffuseColor.rgb,vec3(.299,.587,.114));
      float shade=clamp(l*1.13,.37,1.16);
      float dark=clamp(.49+l*6.,.44,1.14);
      // Collar height follows the clavicles and rises around the nape.
      float neckline=mix(.525,.509,buildType)+.047*smoothstep(.0,.097,abs(x))+.032*(1.-smoothstep(-.07,.041,z));
      float collar=y-min(.577,neckline);
      float pores=0.,macro=0.;
      if(garment.w>.48){
        if((l<.18&&y<.32)||y<.18){
          float stretch=.88+.10*smoothstep(.09,.28,y)+.016*sin(234.*y+z*90.)+.03*sin(126.*y-x*32.)*(1.-smoothstep(.03,.11,abs(y-.205)));
          float knitFade=1.-smoothstep(.001,.003,fwidth(y));
          float elbow=1.-smoothstep(.023,.098,abs(y-.172));
          float bend=sin(143.*y+26.*x+19.*z+.51*eyeAim.z);
          float rib=cos(y*665.+abs(x)*490.);
          stretch*=.93+.058*elbow*bend+.023*knitFade*rib;
          reliefHeight=knitFade*(.00132*bend*elbow+.00012*rib);
          diffuseColor.rgb=sleeveTint*dark*stretch;
        }
        else {
          // Project the two sleeve panels in bind space. Their atlas region
          // starts below y=512 on the 1024 x 768 shirt texture.
          float along=(abs(x)-mix(.198,.176,buildType))*.54+(.41-y)*.84;
          float outside=abs(x)*.84+y*.54;
          float mask=smoothstep(mix(.364,.34,buildType),mix(.402,.379,buildType),outside);
          vec2 sleeveUV=vec2((x<0.?.25:.75)+clamp((x<0.?z:-z)*1.45,-.24,.24),.205+(.074-along)*1.92);
          vec3 sleeve=texture2D(shirtArt,clamp(sleeveUV,vec2(.01,.002),vec2(.99,.330))).rgb;
          float cuff=smoothstep(.182,.185,along)*(1.-smoothstep(.190,.193,along));
          diffuseColor.rgb=mix(mix(jerseyTint,sleeve,mask),teamTrim,cuff)*clamp(shade,.55,1.02);
        }
      }else if(collar>0.){
        float face=clamp(l/mix(.30,.44,buildType),.055,1.8);
        float side=abs(x);
        // Keep the hue variation of the lips, brows and eyes. Tint only
        // the skin, without darkening the whites of the eyes.
        vec3 source=diffuseColor.rgb;
        vec3 tone=source/max(.023,l);
        float features=smoothstep(.02,.086,z)*(1.-smoothstep(.06,.099,side));
        float value=mix(clamp(face,.74,1.13),face,features*smoothstep(.57,.603,y));
        vec3 complexion=skinTint*value*mix(vec3(1.),clamp(tone/vec3(1.53,.82,.52),.76,1.28),.19*features);
        if(y<.59)complexion=mix(skinTint*(.83+.12*smoothstep(.51,.58,y)),complexion,smoothstep(.554,.590,y));
        float eyeY=mix(.708,.699,buildType);
        float lip=mix(.649,.634,buildType);
        float front=smoothstep(.044,.078,z);
        vec2 socket=vec2(side-.031,y-eyeY);
        float eye=(1.-smoothstep(.80,1.25,length(socket/vec2(.016,.0063))))*front;
        if(portraitTiles.x>=0. && features>0. && y>.568 && y<.746){
          // Project the original landmarks (eyes, nose, mouth, chin) to
          // the unposed GLB coordinates. Fade out before ears and jaw.
          float v=(y-eyeY)*85./(eyeY-lip);
          vec2 atlas=vec2(p.x*1354.84,v);
          float feather=features*(1.-smoothstep(54.,83.,abs(atlas.x)+.28*max(0.,-v-62.)))*
            smoothstep(-135.,-105.,v)*(1.-smoothstep(26.,43.,v));
          float a=reliefAt(atlas,portraitTiles.x);
          float b=reliefAt(atlas,portraitTiles.y);
          float lips=reliefAt(atlas,portraitTiles.z);
          float mouth=(1.-smoothstep(32.,57.,abs(atlas.x)))*(1.-smoothstep(13.,34.,abs(v+85.)));
          float relief=mix(mix(a,b,.22+.13*contourShape.z),lips,mouth);
          float brows=smoothstep(5.,13.,v)*(1.-smoothstep(25.,39.,v))*smoothstep(4.,24.,abs(atlas.x));
          // The original mesh already carries a defined lip and nostril
          // line. Keep those edges sharp rather than doubling the seam.
          float contrast=.95+.56*brows-.24*mouth;
          float detail=clamp(1.+(relief-1.)*contrast,.14,1.31);
          vec3 surface=skinTint*detail;
          float noseLine=(1.-smoothstep(.012,.026,side))*(1.-smoothstep(5.,15.,abs(v+48.)));
          float layer=(.54+.26*brows-.19*mouth-.31*noseLine)*(1.-eye);
          complexion=mix(complexion,surface,feather*layer);
          float ridge=16.+3.8*mouthShape.z-13.*pow(min(1.,abs(atlas.x)>43.?(abs(atlas.x)-43.)/30.:(43.-abs(atlas.x))/46.),2.);
          float brow=(1.-smoothstep(1.8,6.,abs(v-ridge)))*smoothstep(8.,18.,abs(atlas.x))*(1.-smoothstep(52.,70.,abs(atlas.x)));
          complexion*=1.-brow*feather*(.33+.15*mouthShape.y);
        }
        vec2 pupil=socket-vec2(sign(x)*eyeAim.x*.0038,eyeAim.y*.00165)*(1.-expression.x);
        float pigment=1.-smoothstep(.0037,.006,length(pupil));
        float rim=(1.-smoothstep(.0004,.0013,abs(length(pupil)-.0051)));
        vec3 eyeDetail=mix(source,iris*(.55+3.1*l),pigment*.68*smoothstep(.005,.024,l));
        eyeDetail*=1.-.31*rim;
        eyeDetail+=vec3(.06,.048,.033)*pigment*(1.-smoothstep(.001,.004,abs(pupil.y+.002)));
        eyeDetail*=1.-.09*expression.z*smoothstep(-.004,.006,socket.y);
        eyeDetail*=1.-.54*(1.-smoothstep(.0017,.0029,length(pupil)));
        eyeDetail*=.84+.16*smoothstep(-.005,.001,-socket.y);
        eyeDetail+=vec3(.18)*(1.-smoothstep(.0003,.00095,length(pupil-vec2(-.0012,.0016))));
        float lash=1.-smoothstep(.0005,.0018,abs(socket.y+.0018-8.*socket.x*socket.x));
        eyeDetail=mix(eyeDetail,skinTint*(.83-.61*lash),expression.x);
        complexion=mix(complexion,eyeDetail,eye*.98);
        // Brow, nose and lower lip cast soft contact shadows. A single
        // light in the eyes tracks the gaze, even in a shaded dugout.
        float orbital=exp(-2.8*dot(socket/vec2(.03,.013),socket/vec2(.03,.013)));
        float noseShade=(1.-smoothstep(.004,.014,side))*exp(-pow(abs(y-lip-.014)/.005,2.));
        float lipShade=(1.-smoothstep(.012,.027,side))*exp(-pow(abs(y-lip+.011)/.005,2.));
        complexion*=1.-front*(.18*orbital*(1.-eye)+.19*noseShade+.11*lipShade);
        complexion+=vec3(.23,.239,.25)*eye*(1.-expression.x)*(1.-smoothstep(.0003,.0014,length(pupil-vec2(.0013,.0018))));
        float warmth=front*(1.-smoothstep(.003,.017,abs(y-lip)))*(1.-smoothstep(.016,.03,side));
        complexion*=mix(vec3(1.),vec3(1.01,.83,.85),warmth);
        float gap=(1.-smoothstep(.0004,.0016+effort.y*.0024,abs(y-lip+.002*effort.y+side*side*3.8)))*
          (1.-smoothstep(.009,.023,side))*front;
        complexion*=1.-gap*(.12+.47*effort.y);
        float flush=front*(1.-smoothstep(.01,.049,length(vec2(side-.043,y-eyeY+.033))));
        complexion*=vec3(1.+.066*flush*effort.x,1.-.035*flush*effort.x,1.-.023*flush*effort.x);
        float cheekX=(side-.036)/.018;
        float grease=1.-smoothstep(.003,.005,abs(y-eyeY+.017-.002*cheekX*cheekX)+.0017*abs(cheekX));
        complexion*=1.-.82*grease*faceStyle.z*front*(1.-smoothstep(.85,1.04,abs(cheekX)));
        float grain=sin(2041.*x+25.*sin(y*673.))*cos(y*1241.+z*582.);
        grain*=1.-smoothstep(.0004,.002,fwidth(y));
        float edge=lip-.014+(.038+.008*contourShape.z)*smoothstep(.015,.075,side)+.002*grain;
        float beard=(1.-smoothstep(edge-.009,edge+.006,y))*smoothstep(lip-.057,lip-.041,y);
        float goatee=1.-smoothstep(.02,.031,side-.005*mouthShape.x);
        if(faceStyle.x>.7&&faceStyle.x<.9)beard*=goatee;
        float upper=abs(y-lip-.011+(.007+.003*contourShape.x)*pow(min(1.,side/.028),2.)+.001*grain);
        float mustache=goatee*(1.-smoothstep(.0018,.005+.0014*mouthShape.y,upper))*smoothstep(.0,.006,side+.003);
        float hairMask=max(faceStyle.x*beard,faceStyle.y*mustache)*smoothstep(.013,.058,z);
        hairMask*=clamp(.75+.22*grain+.16*(1.-value),.45,.98);
        float hairline=mix(.655,.743,smoothstep(-.074,.092,z))-.005*smoothstep(.035,.083,side);
        float crown=smoothstep(hairline-.003,hairline+.003,y);
        if(z<-.026&&l<.08)hairMask=1.-shaved;
        // Soften the baked hairline at the temples and behind the ears.
        float temple=smoothstep(.054,.082,side)*(1.-smoothstep(.003,.042,z));
        crown=max(crown,temple*smoothstep(.652+.003*grain,.693,y));
        // Bind-space microdetail fades before it can shimmer in the field view.
        macro=1.-smoothstep(.00065,.0022,max(fwidth(x),fwidth(y)));
        pores=sin(x*2771.+cos(y*412.))*sin(y*2269.+sin(z*2904.));
        complexion*=1.+(.025*grain+.032*macro*pores)*(1.-eye);
        complexion*=1.-.036*features*expression.y*smoothstep(.015,.033,side)*(1.-smoothstep(.033,.052,side))*(1.-smoothstep(.0,.02,abs(y-lip-.009)));
        if(y>.72){
          complexion=mix(complexion,skinTint*.94,smoothstep(.719,.743,y));
          hairMask*=1.-smoothstep(.72,.744,y);
        }
        hairMask=max(hairMask,crown*(1.-shaved));
        dark=mix(dark,.76+.075*sin(1120.*x+43.*z)*cos(y*827.),crown);
        diffuseColor.rgb=mix(complexion,hairTint*dark*mix(.68,1.,crown),hairMask);
      }else if(collar>-.027){
        float rib=.90+.047*cos(1080.*x+z*767.);
        vec3 border=mix(sockTint,teamTrim,smoothstep(-.021,-.019,collar));
        diffuseColor.rgb=mix(jerseyTint,border,smoothstep(-.027,-.024,collar))*rib;
      }else if(y>.078){
        bool front=z>0.;
        // Curve the lettering along the back instead of stretching the
        // outer letters as the jersey wraps around the ribcage.
        float lateral=clamp(x/mix(.415,.361,buildType),-.49,.49);
        float u=front?lateral:asin(lateral*1.86)/1.86;
        vec2 uv=vec2(front?.25+u*.49:.75-u*.49,1.-clamp((.525-y)/.447,0.,.996)*.666667);
        vec3 print=texture2D(shirtArt,uv).rgb;
        float panel=smoothstep(.018,.068,abs(z));
        lettering=smoothstep(.09,.28,length(print-jerseyTint))*panel;
        float shoulder=smoothstep(.434,.505,y);
        float reliefFade=1.-smoothstep(.0018,.006,max(fwidth(x),fwidth(y)));
        float buttonPlacket=front?1.-smoothstep(.0007,.0023,abs(abs(x)-.008)):0.;
        float dart=abs(x)-.126-.42*(.438-y);
        float yoke=1.-smoothstep(.00065,.0026,abs(dart));
        float seamLight=1.-smoothstep(.0007,.0027,abs(dart-.0026));
        float tensionFold=sin(88.*y+29.*abs(x)+1.3*sin(47.*y)+.84*eyeAim.z*sign(x));
        reliefHeight=reliefFade*(.00056*lettering+.00063*buttonPlacket+
          .00075*yoke+.00195*tensionFold*(1.-smoothstep(.18,.35,y))*smoothstep(.045,.144,abs(x)));
        print*=1.+reliefFade*(.09*seamLight-.18*yoke-.052*buttonPlacket);
        float strain=eyeAim.z*sign(x)*smoothstep(.025,.15,abs(x));
        float wrinkle=sin(101.*y+10.*sin(16.*x+z*8.)+1.3*strain+.53*effort.z);
        float fabric=mix(shade,clamp(shade,.79,1.),shoulder);
        float tuck=(1.-smoothstep(.092,.20,y))*(.05*wrinkle-.042)+.021*sin(76.*y+19.*x*sign(z))*(1.-smoothstep(.17,.35,y));
        float biasFold=89.*y-36.*abs(x)+.65*effort.z-2.7*strain;
        tuck+=.035*strain*sin(biasFold)*(1.-smoothstep(.21,.41,y))*(1.-smoothstep(.8,2.8,fwidth(biasFold)));
        float hem=1.-smoothstep(.0007,.002,abs(y-.094+.008*cos(15.*x)));
        float damp=smoothstep(.26,.46,y)*(1.-smoothstep(.025,.14,abs(x)))*effort.x;
        diffuseColor.rgb=mix(jerseyTint,print,panel*(1.-shoulder))*fabric*(1.+tuck-.07*hem-.084*damp);
      }else if(y>.018&&l<.2){
        float welt=smoothstep(.012,.018,abs(y-.049));
        float buckle=(1.-smoothstep(.022,.026,abs(x)))*smoothstep(.065,.105,z);
        diffuseColor.rgb=mix(beltTint*dark*(1.-.21*welt),vec3(.33,.32,.29),buckle*welt);
        // Belt keepers sit in garment coordinates so they follow hip rotation.
        float keeper=abs(abs(x)-.094);
        float loopMask=(1.-smoothstep(.007,.01,keeper))*smoothstep(.031,.061,abs(z));
        diffuseColor.rgb=mix(diffuseColor.rgb,trouserTint*(.86+.14*welt)*shade,loopMask);
      }
      else if(y>-.51){
        float pipe=(1.-smoothstep(.0016,.0035,abs(z+.016)))*smoothstep(.13,.18,abs(x));
        float knee=1.-smoothstep(.013,.136,abs(y+.435));
        float fabric=.036*knee*sin(151.*y+7.*abs(x)+39.*z);
        // Recessed pocket welts and tension folds below the waistband.
        float waist=1.-smoothstep(.07,.21,-y);
        float crease=abs(abs(x)-.091);
        float pocket=(1.-smoothstep(.043,.051,crease))*(1.-smoothstep(-.082,-.035,z));
        float lip=y+.039+.095*crease;
        float aa=max(.001,fwidth(lip));
        float edge=1.-smoothstep(.002,.003+aa,abs(lip));
        float weltLight=1.-smoothstep(.001,.003+aa,abs(lip-.005));
        fabric+=pocket*(.089*weltLight-.21*edge)*(1.-smoothstep(.003,.011,aa));
        fabric+=waist*(.024*sin(92.*abs(x)+y*14.)-.115*smoothstep(-.02,.02,y));
        diffuseColor.rgb=mix(trouserTint,teamTrim,pipe*.88)*clamp(shade+fabric,.54,1.04);
      }
      else if(y>-.852){
        float ribFade=1.-smoothstep(.001,.004,fwidth(x)+fwidth(z));
        float welt=1.-smoothstep(.003,.009,abs(y+.54));
        float knit=.94+.04*ribFade*sin(1240.*x+675.*z)+.035*sin(y*65.+z*42.);
        float stripe=(1.-smoothstep(.012,.015,abs(y+.568)))+(1.-smoothstep(.005,.007,abs(y+.596)));
        vec3 sock=mix(sockTint,teamTrim,stripe);
        sock=mix(sock,vec3(.84,.82,.77),1.-smoothstep(.002,.004,abs(y+.609)));
        diffuseColor.rgb=sock*dark*knit*(1.-.25*welt);
      }
      else{
        // Follow the toe spring and ankle opening in the unposed cleat.
        float toe=smoothstep(.07,.15,z);
        float sole=y+.957-.014*toe*toe;
        float outsole=1.-smoothstep(-.003,.0,sole);
        float midsole=smoothstep(-.004,.0,sole)*(1.-smoothstep(.008,.011,sole));
        float cap=smoothstep(.063,.114,z);
        float heel=1.-smoothstep(-.066,-.025,z);
        float band=abs(y+.912-.28*z);
        float panel=1.-smoothstep(.005,.009,band);
        float lace=smoothstep(.54,.9,l)*smoothstep(-.013,.022,z)*(1.-toe);
        vec3 leather=mix(vec3(.026,.032,.045),sockTint,.34+.47*max(cap,heel));
        leather=mix(leather,teamTrim,panel*(1.-toe));
        leather=mix(leather,vec3(.91,.87,.81),max(lace,midsole));
        diffuseColor.rgb=mix(leather,vec3(.017,.019,.024),outsole)*clamp(shade,.57,1.);
        float scuff=outsole*(.5+.5*sin(318.*x+7.*cos(126.*z)))*clamp(wearMarks.z,0.,1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.177,.091),.42*scuff);
      }
      if(y>-.56&&y<.46&&garment.w<.48&&wearMarks.z>0.){
        float streak=.011*sin(93.*x)+.007*cos(370.*z)+.13*x;
        float dust=smoothstep(.1,.95,wearMarks.z);
        float dirt=max(wearMarks.x*(1.-smoothstep(.05,.25,abs(y+.25+streak))),
          wearMarks.y*smoothstep(.01,.07,z)*(1.-smoothstep(.02,.18,abs(y-.24+streak))));
        float kneecap=1.-smoothstep(.025,.087+.069*dust,abs(y+.42+streak));
        dirt=max(dirt,wearMarks.x*kneecap*(.46+.36*sign(x))*smoothstep(-.02,.06,z));
        float smear=smoothstep(.04,.12,abs(x))*(1.-smoothstep(.045,.14,abs(y+.431+streak)));
        float turf=smear*wearMarks.y*wearMarks.z*(.34+.15*cos(119.*y+143.*x));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.147,.231,.064),turf);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.10,.041),dirt*wearMarks.z*(.57+.17*sin(259.*x+442.*y)));
      }
      `)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        if(garment.y>.54){
          float forehead=smoothstep(.68,.728,garment.y)*(1.-smoothstep(.737,.77,garment.y));
          float skinSheen=smoothstep(.018,.078,garment.z)*(1.-smoothstep(.02,.061,abs(garment.x)));
          roughnessFactor=.76-.07*skinSheen+.046*pores*macro-(.04*expression.z+(.18+.15*forehead)*effort.x)*smoothstep(.03,.09,garment.z);
        }
        if(garment.w>.48&&garment.y<.32)roughnessFactor=.844;
        if(garment.y<-.851)roughnessFactor=mix(.82,.49,smoothstep(-.965,-.91,garment.y));
        if(garment.y>.018&&garment.y<.078&&l<.2)roughnessFactor=.49;
        if(garment.y>.078&&garment.y<.49&&garment.w<.48){
          float weave=.5+.5*cos(garment.x*1260.+garment.y*240.)*cos(garment.y*990.);
          float rib=.5+.5*cos(garment.y*420.+garment.x*470.);
          float attenuation=1.-smoothstep(.0008,.003,fwidth(garment.y));
          float damp=smoothstep(.33,.46,garment.y)*(1.-smoothstep(.046,.14,abs(garment.x)))*clamp(wearMarks.z,0.,1.);
          roughnessFactor=mix(.83+(.08*weave+.03*rib)*attenuation,.96,wool)-.12*damp;
          roughnessFactor=mix(roughnessFactor,mix(.45,.69,wool),lettering);
        }`)
  }
  return mat
}
