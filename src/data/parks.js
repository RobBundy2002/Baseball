// Survey stakes every 11.25 degrees from the left pole to the right.
// Distances and wall caps in feet. Board bearing in degrees, width in metres.
// The last two numbers set the ends of the upper decks (bay indices).
const plans={
 AL:[[325,347,372,399,407,405,384,355,333],[17,17,10,9,8],-26,37,6,19],
 AK:[[344,367,398,408,415,402,382,360,333],[10,8,12,8,14],-4,40,5,21],
 AZ:[[331,351,381,413,402,396,388,359,325],[8,8,17,11,11],27,42,4,18],
 AR:[[322,352,389,388,405,411,379,351,340],[9,12,9,7,7],-35,32,4,19],
 CA:[[335,356,387,399,397,405,390,345,311],[8,7,10,15,20],11,41,6,20],
 CO:[[349,380,413,412,426,418,398,372,347],[9,9,11,8,13],-13,46,4,19],
 CT:[[321,346,364,395,401,391,380,343,317],[15,14,8,9,12],-29,32,3,19],
 DE:[[326,351,389,406,398,387,371,348,335],[7,9,14,10,9],19,34,5,21],
 FL:[[325,344,378,395,416,393,369,349,323],[9,10,9,8,8],-6,48,4,18],
 GA:[[332,362,386,401,404,391,370,344,320],[8,9,10,14,16],31,35,5,18],
 HI:[[320,342,379,411,404,391,363,338,309],[12,9,10,15,18],29,36,3,18],
 ID:[[343,359,379,407,419,397,382,356,328],[7,12,12,8,9],15,37,6,21],
 IL:[[326,348,369,387,396,388,374,351,329],[13,13,12,13,13],-10,39,5,19],
 IN:[[340,358,376,392,404,405,383,352,324],[8,8,8,12,16],22,43,6,18],
 IA:[[332,361,392,407,408,394,368,342,318],[7,7,8,9,11],-32,32,5,22],
 KS:[[352,375,398,416,421,414,399,373,350],[7,8,9,8,7],2,45,3,22],
 KY:[[318,337,365,398,413,397,380,356,339],[19,14,10,8,8],-22,36,5,20],
 LA:[[330,351,376,402,395,409,386,353,328],[9,9,18,11,8],12,34,3,20],
 ME:[[307,338,367,398,406,391,374,352,342],[26,21,12,7,8],-27,33,6,19],
 MD:[[343,374,405,400,409,387,365,339,321],[12,14,9,8,18],30,38,4,18],
 MA:[[306,322,348,392,409,418,382,345,314],[34,34,15,8,6],24,35,2,18],
 MI:[[346,367,394,407,429,415,379,352,328],[8,9,14,9,10],-17,42,5,20],
 MN:[[339,356,377,412,403,393,367,341,322],[8,8,11,21,21],-31,34,5,19],
 MS:[[316,343,373,389,403,394,392,360,338],[14,10,8,12,9],20,36,4,21],
 MO:[[333,351,382,401,406,400,384,359,341],[9,9,12,9,9],-3,46,5,20],
 MT:[[350,377,402,425,415,409,391,364,341],[8,7,10,11,8],25,38,3,20],
 NE:[[338,362,386,403,412,405,380,360,340],[10,9,9,8,7],8,41,4,21],
 NV:[[318,341,368,392,399,384,374,343,316],[10,14,15,10,12],-34,39,6,19],
 NH:[[312,336,361,398,405,397,384,351,331],[23,23,10,8,11],28,34,4,19],
 NJ:[[328,356,389,389,408,401,376,343,319],[10,9,13,12,18],-24,40,6,18],
 NM:[[345,367,394,412,417,423,392,367,346],[11,8,9,8,11],-7,44,3,21],
 NY:[[338,360,395,407,403,378,352,330,307],[9,8,10,9,8],5,47,6,17],
 NC:[[321,348,383,401,407,399,378,351,330],[18,14,10,8,9],-28,34,5,20],
 ND:[[347,366,387,409,420,404,391,367,344],[10,8,11,12,10],-15,38,3,20],
 OH:[[324,343,371,387,402,389,365,344,319],[11,9,9,8,8],21,39,4,18],
 OK:[[341,369,398,395,416,404,379,351,331],[9,8,10,13,11],32,33,4,19],
 OR:[[330,352,375,402,411,415,384,358,334],[11,15,11,9,7],13,43,5,21],
 PA:[[320,349,383,416,400,385,371,345,315],[8,8,12,19,24],26,35,3,19],
 RI:[[309,334,366,390,398,396,372,338,313],[22,15,10,11,13],17,32,5,21],
 SC:[[329,354,382,408,405,387,363,341,317],[8,7,11,14,19],-30,35,6,21],
 SD:[[348,372,399,410,418,406,387,362,342],[9,8,9,11,8],-19,36,4,22],
 TN:[[326,347,372,392,408,399,383,358,336],[12,13,8,9,8],16,37,5,19],
 TX:[[342,360,381,407,411,402,373,348,323],[14,12,10,8,9],-25,44,6,19],
 UT:[[353,376,404,419,430,413,387,361,334],[8,8,10,13,10],-9,42,4,20],
 VT:[[314,343,378,394,401,406,376,350,324],[16,11,9,7,8],14,33,3,21],
 VA:[[328,355,389,403,409,414,382,352,338],[13,13,12,9,8],34,34,3,20],
 WA:[[332,356,387,399,406,391,374,347,321],[8,9,11,16,17],23,40,5,18],
 WV:[[319,349,393,403,411,397,365,342,327],[16,10,7,10,13],-21,34,4,21],
 WI:[[334,358,383,396,404,398,380,353,332],[9,10,12,9,8],-16,41,6,20],
 WY:[[355,381,408,417,424,420,406,374,348],[7,7,9,8,8],-33,31,4,22]
}

export const bayAngle=Math.PI/48
export const bearing=i=>(i-12)*bayAngle
const classics={
  MA:['1924 • Beacon Yard',[297,315,348,390,428,406,373,331,305],[29,24,12,10,9],-16,32,3,22],
  IL:['1932 • Lake Street Grounds',[343,374,391,423,441,407,380,352,339],[13,13,13,13,13],0,29,4,20],
  NY:['1938 • Union Oval',[283,313,363,419,464,411,348,302,279],[11,12,14,12,11],12,35,6,18],
  OH:['1947 • Mill Park',[316,343,382,410,432,401,381,348,319],[19,17,10,9,11],-21,30,4,19],
  PA:['1953 • Liberty Grounds',[323,355,392,429,454,414,385,343,298],[10,9,11,17,26],21,34,3,20],
  MO:['1962 • Gateway Field',[330,369,390,401,421,400,387,352,325],[8,9,10,9,8],0,36,2,22]
}
export function classic(team){
  const p=classics[team.id]
  if(!p)return null
  const [stadium,s,c]=p
  return {...team,historic:true,stadium,dims:[s[0],s[4],s[8]],wall:c[2]*.3048}
}
export function harbor(team){
  if(team.historic||!['CA','HI','FL','MD','WA','PA','ME','RI'].includes(team.id))return 0
  return plans[team.id][2]<0?1:-1
}
export function inCove(team,a,d){
  const b=harbor(team)*a
  return b>=bayAngle*8&&b<=bayAngle*12&&d>=fence(team,a)+16&&d<=fence(team,a)+57
}
export function design(id,historic=false){
  const [stakes,caps,angle,width,left,right]=historic&&classics[id]?classics[id].slice(1):plans[id]
  return {stakes,caps,angle:angle*Math.PI/180,width,left,right}
}
// Use the actual ray / flat panel intersection, including between markers.
function project(a,b,span,offset){
  return a*b*Math.sin(span)/(b*Math.sin(span-offset)+a*Math.sin(offset))
}
export function fence(team,angle){
  const q=Math.max(0,Math.min(24,12+angle/bayAngle)),i=Math.min(7,Math.floor(q/3))
  const {stakes}=team.customPark??design(team.id,team.historic)
  return .3048*project(stakes[i],stakes[i+1],3*bayAngle,(q-3*i)*bayAngle)
}
export function cap(team,i){
  const {caps:h}=team.customPark??design(team.id,team.historic),k=Math.min(3,Math.floor(i/6))
  // Level sections with short sloping transitions between different heights.
  return .3048*(h[k]+(h[k+1]-h[k])*Math.max(0,Math.min(1,(i-k*6-2)/2)))
}
// Every section has a continuous padded face, including classic parks.
export function wallSurface(){
  return 'padding'
}
export function wallPanel(team,angle){
  const q=Math.min(24,Math.max(0,12+angle/bayAngle)),i=Math.min(23,Math.floor(q))
  const a=bearing(i),b=bearing(i+1),l=fence(team,a),r=fence(team,b)
  const dx=r*Math.sin(b)-l*Math.sin(a),dz=l*Math.cos(a)-r*Math.cos(b)
  const u=Math.sin((q-i)*bayAngle)*fence(team,angle)/(r*Math.sin(bayAngle))
  return {i,u,material:wallSurface(team,i),length:Math.hypot(dx,dz),normal:Math.atan2(dz,dx),height:cap(team,i)*(1-u)+cap(team,i+1)*u}
}
export function deck(team,i){
  if(team.affiliateLevel)return {upper:false,rows:(team.affiliateLevel===2?9:11)+team.seed%2}
  const item=team.customPark?.items?.find(obj=>obj.bay===i)
  if(item)return {upper:item.type==='upper',rows:item.type==='lower'?10:14+team.seed%3}
  const {left,right}=design(team.id,team.historic)
  const rows=14+team.seed%3
  const outside=i<0||i>=24
  const upper=outside||i<left||i>=right
  return {upper:upper&&(outside||harbor(team)*(i-11.5)<8),rows}
}
