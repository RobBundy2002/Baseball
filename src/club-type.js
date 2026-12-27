import {shapes} from './data/state-art.js'
// Original 20 × 28 athletic capitals. Solid outlines work independently of
// local fonts, including inside SVGs uploaded as stadium canvas textures.
const letters={
  A:'M0 28V24H2L7 0H14L18 24H20V28H11V24H13L12 19H8L7 24H9V28ZM8 15H12L10 5Z',
  B:'M0 0H16L20 4V11L17 14L20 17V24L16 28H0V24H2V4H0ZM8 5V12H13L14 11V6L13 5ZM8 16V23H13L14 22V17L13 16Z',
  C:'M0 4L4 0H16L20 4V10H14V6L13 5H7L6 6V22L7 23H13L14 22V18H20V24L16 28H4L0 24Z',
  D:'M0 0H15L20 5V23L15 28H0V24H2V4H0ZM8 5V23H12L14 21V7L12 5Z',
  E:'M0 0H20V9H15V5H8V12H16V16H8V23H15V19H20V28H0V24H2V4H0Z',
  F:'M0 0H20V9H15V5H8V12H17V17H8V24H11V28H0V24H2V4H0Z',
  G:'M0 4L4 0H16L20 4V9H14V6L13 5H7L6 6V22L7 23H13L14 22V17H10V12H20V24L16 28H4L0 24Z',
  H:'M0 0H9V4H7V11H13V4H11V0H20V4H18V24H20V28H11V24H13V16H7V24H9V28H0V24H2V4H0Z',
  I:'M2 0H18V5H13V23H18V28H2V23H7V5H2Z',
  J:'M7 0H20V5H18V24L14 28H4L0 24V16H6V22L7 23H11L12 22V5H7Z',
  K:'M0 0H9V4H7V12L13 4H11V0H20V4H19L12 13L19 24H20V28H11V24H13L9 17L7 19V24H9V28H0V24H2V4H0Z',
  L:'M0 0H11V4H8V23H14V17H20V28H0V24H2V4H0Z',
  M:'M0 0H7L10 10L13 0H20V4H19V24H20V28H13V24H14V11L10 21L6 11V24H7V28H0V24H1V4H0Z',
  N:'M0 0H7L14 16V4H12V0H20V4H19V28H13L6 12V24H8V28H0V24H1V4H0Z',
  O:'M0 4L4 0H16L20 4V24L16 28H4L0 24ZM6 6V22L7 23H13L14 22V6L13 5H7Z',
  P:'M0 0H16L20 4V14L16 18H8V24H11V28H0V24H2V4H0ZM8 5V13H13L14 12V6L13 5Z',
  Q:'M0 4L4 0H16L20 4V23L17 26L20 28H13L12 27H4L0 23ZM6 6V21L7 22H10L8 18H13L14 19V6L13 5H7Z',
  R:'M0 0H16L20 4V13L16 17H15L19 24H20V28H12V24H13L9 17H8V24H10V28H0V24H2V4H0ZM8 5V12H13L14 11V6L13 5Z',
  S:'M0 4L4 0H16L20 4V9H14V6L13 5H7L6 6V10L17 13L20 16V24L16 28H4L0 24V19H6V22L7 23H13L14 22V18L3 15L0 12Z',
  T:'M0 0H20V10H15V5H13V24H16V28H4V24H7V5H5V10H0Z',
  U:'M0 0H9V4H7V22L8 23H12L13 22V4H11V0H20V4H19V24L15 28H5L1 24V4H0Z',
  V:'M0 0H9V4H7L10 21L13 4H11V0H20V4H19L14 28H6L1 4H0Z',
  W:'M0 0H7V4H5L6 19L10 7L14 19L15 4H13V0H20V4H19L17 28H12L10 19L8 28H3L1 4H0Z',
  X:'M0 0H9V4H8L10 9L13 4H12V0H20V4H19L13 14L19 24H20V28H11V24H12L10 19L7 24H8V28H0V24H1L7 14L1 4H0Z',
  Y:'M0 0H9V4H7L10 11L13 4H11V0H20V4H19L13 17V24H16V28H4V24H7V17L1 4H0Z',
  Z:'M0 0H20V5L7 23H14V19H20V28H0V23L13 5H6V9H0Z'
}
const ivory='#fff8e9',navy='#071524'
const path=(d,fill,outline=navy,w=0)=>'<path fill-rule="evenodd" stroke-linejoin="round" fill="'+fill+'" stroke="'+outline+'" stroke-width="'+w+'" d="'+d+'"/>'
const at=(transform,art)=>'<g transform="'+transform+'">'+art+'</g>'
const star='M0-12L3-4L12-4L5 2L7 11L0 6L-7 11L-5 2L-12-4L-3-4Z'
const glyph=letter=>letters[letter]||letters.X
const svg=(box,content)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box+'" aria-hidden="true">'+content+'</svg>'

export function initials(team){
  const [l,r]=team.id
  // Short home-plate anchor on the mascot. No text layout dependency.
  return path('M65 151H135L131 181L100 195L69 181Z',navy,ivory,3.5)+
    path('M71 155H129L127 160H73Z M78 181L100 187L122 181L100 191Z',team.primary)+
    path('M71 155H129L126 157H74Z',team.secondary||ivory)+
    at('translate(83 162) skewX(-7) scale(.86 .67)',path(glyph(l),ivory)+at('translate(23 0)',path(glyph(r),ivory)))
}

const motifs={
  peaks:'M47 57L76 30L86 37L100 19L120 39L130 31L153 57L125 46L121 51L100 33L85 50L75 43Z',
  city:'M57 54V39H70V28H82V44H92V29H96L100 15L104 29H108V44H118V32H129V41H143V54Q100 44 57 54Z',
  forest:'M100 15L82 36H90L77 48L96 45V50H104V45L123 48L110 36H118Z M68 31L48 55L80 50Z M132 31L152 55L120 50Z',
  tide:'M53 45Q79 20 106 34Q128 46 149 32Q130 55 102 43Q77 31 53 45Z M77 28Q106 10 124 30L102 24Z',
  wings:'M46 34L88 36L94 49L68 47Z M154 34L112 36L106 49L132 47Z M100 19L107 33L100 47L93 33Z',
  forge:'M61 31L89 33L92 27L88 22L98 19L101 25L125 20L135 29L112 35L114 46L103 46L101 37L83 41Z'
}
function ornament(team){
  const shape=team.id==='AL'||team.id==='PA'?'forge':
    ['OR','VT','ME','GA'].includes(team.id)?'forest':
    ['AK','CO','WY','SD','ID','UT','NV','AZ','NM','VA','WV','MT','NH'].includes(team.id)?'peaks':
    ['NJ','NY','IL','MI','OH','MA','MO'].includes(team.id)?'city':
    ['WA','CT','RI','CA','FL','MD','WI','HI','LA','SC','MS','DE','AR'].includes(team.id)?'tide':
    ['IN','NC','IA','TN'].includes(team.id)?'wings':null
  const c=team.primary
  if(shape)return path(motifs[shape],c)
  return [68,100,132].map((x,i)=>at('translate('+x+' '+(i===1?33:42)+') scale('+(i===1?1.28:.66)+')',path(star,c))).join('')
}

// Alternate cap or gate mark. The double keyline survives on either a brick
// wall or a bright video board. Colors are baked in for texture rendering.
export function crest(team){
  const c=team.primary
  const edge='M100 6L186 31V104L173 138L100 194L27 138L14 104V31Z'
  const core='M100 16L176 39V102L164 132L100 181L36 132L24 102V39Z'
  const left=glyph(team.id[0]),right=glyph(team.id[1])
  const letters=at('translate(39 54) skewX(-5) scale(2.98 2.93)',
    path(left,ivory,navy,3.5)+path(left,ivory)+
    at('translate(22 2)',path(right,c,navy,3.5)+path(right,c)))
  return svg('0 0 200 200',path(edge,navy,navy,10)+path(edge,c,ivory,4)+
    path(core,navy,navy,3)+ornament(team)+
    path('M50 143L84 149L92 163Z M150 143L116 149L108 163Z',c)+
    at('translate(100 155) scale(.92)',path(star,ivory))+
    at('translate(100 155) scale(.56)',path(star,team.secondary||c))+letters)
}

export function wordmark(team){
  const name=team.nickname.normalize('NFD').toUpperCase().replace(/[^A-Z ]/g,'').trim()||team.id
  let left=0
  const points=[...name].map(letter=>{
    const x=left
    left+=letter===' '?10:23
    return letter===' '?'':at('translate('+x+' 0)',path(glyph(letter),ivory,navy,3.7)+path(glyph(letter),ivory))
  }).join('')
  const swoosh='M4 33L'+(left-4)+' 31L'+(left-8)+' 37L15 36Z'
  const inlay='M15 34L'+(left-9)+' 32L'+(left-11)+' 34Z'
  return svg('0 0 '+(left+9)+' 44',at('translate(7 3) skewX(-7)',path(swoosh,team.primary,navy,2)+path(inlay,team.secondary||ivory)+points))
}

export function capMark(team){
  // Interleave the keylines between the two staggered initials.
  const a=glyph(team.id[0]),b=glyph(team.id[1])
  // Give wide pairs separate stems. Narrow initials can interlock
  // without losing their counters at video-board or hat size.
  const wide=/[WM]/.test(team.id)
  const narrow=/[IJ]/.test(team.id)
  const next=wide?'translate(22 0)':narrow?'translate(12 10)':'translate(16 7)'
  const frame=wide?'translate(21 41) skewX(-4) scale(4 4.2)':narrow?
    'translate(28 18) skewX(-5) scale(4.8 4.35)':'translate(25 18) skewX(-4) scale(4.4 4.65)'
  const [r,g,blue]=team.primary.slice(1).match(/../g).map(v=>parseInt(v,16))
  const ink=.3*r+.59*g+.11*blue<76?ivory:team.primary
  const pair=(outline,w)=>path(a,ivory,outline,w)+at(next,path(b,ink,outline,w))
  return svg('0 0 200 200',at(frame,pair(ivory,4)+pair(navy,2.7)+path(a,ivory)+at(next,path(b,ink,navy,1.55)+path(b,ink))))
}
export function stateMark(team){
  return svg('0 0 200 200',at('scale(2)',path(shapes[team.id],team.primary,ivory,5)+path(shapes[team.id],team.primary,navy,2))+
    at('translate(64 75) skewX(-6) scale(1.9)',[...team.id].map((l,i)=>at('translate('+23*i+' 0)',path(glyph(l),ivory,navy,4)+path(glyph(l),ivory))).join('')))
}

// Miniature flag patches. On seal flags a gold medallion carries the club
// initials instead of lettering too small to resolve on the garment.
export function flagPatch(team){
  const red='#c91e39',blue='#163d85',gold='#f5c846',green='#197052'
  const id=team.id
  const field='M4 36H196V164H4Z'
  const band=(y,h,c,x=4,w=192)=>path('M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z',c)
  const dot=(x,y,r,c)=>path('M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+(2*r)+' 0a'+r+' '+r+' 0 1 0 -'+(2*r)+' 0',c)
  const spark=(x,y,s,c=ivory)=>at('translate('+x+' '+y+') scale('+s+')',path(star,c))
  const disk=dot(100,100,36,gold)+dot(100,100,30,blue)+at('translate(79 86)',path(glyph(id[0]),ivory)+at('translate(23 0)',path(glyph(id[1]),ivory)))
  const bars=(a,b,c)=>band(36,43,a)+band(79,42,b)+band(121,43,c)
  const cross=path('M4 36H27L196 148V164H173L4 52Z',red)+path('M4 164H27L196 52V36H173L4 148Z',red)
  function paint(){
    switch(id){
      case 'AL':return cross
      case 'FL':return cross+disk
      case 'TX':return band(100,64,red)+band(36,128,blue,4,68)+spark(38,100,2.2)
      case 'TN':return path(field,red)+band(36,128,blue,178,18)+dot(91,100,45,ivory)+dot(91,100,42,blue)+spark(91,77,1.4)+spark(72,112,1.4)+spark(110,112,1.4)
      case 'CO':return bars(blue,ivory,blue)+path('M120 82A47 47 0 1 0 120 118L97 107A22 22 0 1 1 97 93Z',red)+dot(77,100,22,gold)
      case 'AK':return path(field,'#132c61')+[[156,57],[31,82],[48,92],[64,107],[88,111],[113,117],[112,136],[89,130]].map(([x,y],i)=>spark(x,y,i?.53:1.1,gold)).join('')
      case 'AZ':return path(field,blue)+band(36,64,gold)+Array.from({length:7},(_,i)=>path('M100 100L'+(4+i*28)+' 36h14Z',red)).join('')+spark(100,101,3.4,'#c67542')
      case 'NM':return path(field,gold)+[0,90,180,270].map(a=>at('rotate('+a+' 100 100)',[88,96,104,112].map((x,i)=>band(56-(i===1||i===2?9:0),34,red,x-2,4)).join(''))).join('')+dot(100,100,19,red)+dot(100,100,15,gold)
      case 'NC':return band(36,64,red)+band(36,128,blue,4,70)+spark(39,100,1.7)+band(56,10,gold,15,48)+band(134,10,gold,15,48)
      case 'MO':return bars(red,ivory,blue)+disk
      case 'AR':return path(field,red)+path('M13 100L100 45L187 100L100 155Z',blue)+path('M35 100L100 59L165 100L100 141Z',ivory)+spark(100,100,2,blue)
      case 'CA':return band(141,23,red)+spark(31,63,1.3,red)+band(119,8,green,37,128)+path('M44 87L65 76L78 64L126 66L151 78L143 116H126L115 98H88L78 116H62V97H41Z','#765139')
      case 'SC':return path(field,blue)+dot(35,67,17,ivory)+dot(42,62,16,blue)+path('M94 141L100 92L67 107L87 83L62 82L95 75L83 58L105 71L129 56L119 76L145 84L122 87L141 105L111 94L115 141Z',ivory)
      case 'GA':return bars(red,ivory,red)+band(36,85,blue,4,75)+spark(42,77,2,gold)
      case 'OH':return [0,2,4].map(i=>band(36+25*i,27,red)).join('')+path('M4 36L117 100L4 164Z',blue)+dot(43,100,24,ivory)+dot(43,100,16,red)
      case 'WY':return path(field,red)+band(44,112,ivory,12,176)+band(51,98,blue,19,162)+path('M34 92L57 78L73 68L159 82L149 133H137L130 110H89L80 133H69L63 108L42 115Z',ivory)+dot(104,94,13,blue)
      case 'HI':return Array.from({length:8},(_,i)=>band(36+16*i,16,[ivory,red,blue][i%3])).join('')+
        band(36,64,blue,4,88)+at('translate(2.2 18) scale(.46 .5)',cross)+band(61,14,ivory,4,88)+band(36,64,ivory,41,14)+band(64,8,red,4,88)+band(36,64,red,44,8)
      case 'IA':return band(36,128,blue,4,52)+band(36,128,red,144,52)+path('M62 75L100 87L138 75L121 101L100 97L84 103Z',navy)+band(113,9,red,68,64)
      case 'MN':return path(field,'#54cdeb')+path('M4 36H100L66 100L100 164H4Z','#102e5d')+
        [0,45].map(a=>at('rotate('+a+' 35 100)',path('M35 75L40 95L60 100L40 105L35 125L30 105L10 100L30 95Z',ivory))).join('')
      case 'MS':return band(36,128,red)+band(36,128,gold,43,114)+band(36,128,blue,51,98)+
        Array.from({length:12},(_,i)=>at('rotate('+i*30+' 100 100)',spark(100,61,.4))).join('')+
        Array.from({length:7},(_,i)=>at('rotate('+i*360/7+' 100 100)',dot(100,86,10,ivory))).join('')+dot(100,100,9,gold)
      case 'UT':return path(field,blue)+path('M4 93L38 78L53 89L96 64L142 92L171 77L196 91V164H4Z',ivory)+band(120,44,red)+path('M68 82H132L147 111L130 139H70L53 111Z',blue)+path('M74 119Q79 79 100 79Q121 79 126 119Z',gold)+spark(100,128,.6)
      case 'MD':return [[4,36],[100,100]].map(([x,y])=>at('translate('+x+' '+y+')',
        path('M0 0H96V64H0Z',gold)+[0,32,64].map(dx=>path('M'+dx+' 0h16v64h-16Z',navy)).join('')+path('M0 0H26L96 45V64H70L0 19Z',navy))).join('')+
        [[100,36],[4,100]].map(([x,y])=>at('translate('+x+' '+y+')',path('M0 0H48V32H96V64H48V32H0Z',red)+
        path('M41 0H48V32H0V25H41ZM48 32H96V39H55V64H48Z',ivory)+path('M48 0H55V25H96V32H48ZM0 32H48V64H41V39H0Z',red))).join('')
      case 'DE':return path(field,'#6a9fb5')+path('M100 38L190 100L100 162L10 100Z','#e8bf78')+disk
      case 'WV':return path(field,blue)+band(44,112,ivory,12,176)+disk
      case 'RI':return path('M96 70H104V116Q122 114 130 100L143 120L131 116Q101 147 69 116L57 120L70 100Q78 114 96 116ZM78 83H122V91H78Z',gold)+dot(100,68,11,gold)+dot(100,68,5,ivory)
      case 'IN':return path(field,blue)+Array.from({length:13},(_,i)=>at('rotate('+i*360/13+' 100 100)',spark(100,49,.55,gold))).join('')+path('M95 134L90 92Q85 74 98 67L99 81L109 70Q117 88 108 94L105 134Z',gold)
      case 'NV':return path(field,blue)+spark(55,87,2.1)+path('M18 65Q52 38 87 65L83 75Q52 55 23 75Z',gold)
      default:return path(field,id==='WA'?green:['IL','MA'].includes(id)?ivory:id==='NJ'?'#eccb88':id==='OK'||id==='SD'?'#378fc8':blue)+disk
    }
  }
  return svg('0 0 200 200',path(field,ivory,navy,8)+paint()+path(field,'transparent',ivory,3))
}
