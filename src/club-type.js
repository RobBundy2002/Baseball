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
    at('translate(100 155) scale(.82)',path(star,ivory))+letters)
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
  return svg('0 0 '+(left+9)+' 44',at('translate(7 3) skewX(-7)',path(swoosh,team.primary,navy,2)+points))
}
