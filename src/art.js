import {customAnimal} from './mascots.js'
import {initials} from './club-type.js'
export {crest,wordmark} from './club-type.js'
// Original league marks. Each animal is drawn in a 200-unit design space.
const ink = '#071524', light = '#fff8e9'
const path = (d, fill=ink) => '<path fill="'+fill+'" d="'+d+'"/>'
const mirror = s => s+'<g transform="translate(200 0) scale(-1 1)">'+s+'</g>'
const badge = d => '<path d="'+d+'" stroke-linejoin="round" fill="'+ink+'" stroke="'+light+'" stroke-width="5"/>'
function animal(t){
  const color = t.primary, gold = '#ffbd39'
  const bird = /Hawk|Falcon|Eagle|Osprey|Raven|Egret|Bird|Goose|Heron|Cardinal|Roadrunner/i.test(t.mascot)
  if(t.mascot==='Orca') return (
    badge('M9 128Q14 80 68 57Q73 28 108 8Q102 32 117 47Q171 48 190 82L191 101L178 113L182 123Q168 147 134 156L110 143Q63 169 16 157L40 143L5 150L26 122Z')+
    path('M19 115Q40 73 80 66L96 33L95 64Q152 48 179 80Q115 49 68 106L80 88Q42 96 19 115M12 145L60 113L47 134L81 123L42 148Z',color)+
    path('M99 93Q103 71 141 78L118 94L106 95L103 101L86 107Z M109 125Q153 121 182 103L162 124L173 122L143 140L128 136L128 146L102 131L66 144Z',light)+
    path('M111 115L116 106L129 105Z',color)+path('M33 165L75 154L51 174L111 156L83 184L147 163L132 178L180 152L150 175L108 188L110 180L70 195L77 179L28 184L47 170Z',color))
  if(bird) return (
    badge('M9 62L60 57L24 36L99 42L80 20Q158 28 168 73L163 86Q195 102 181 137L160 119L122 143L130 155L78 175L86 154L27 172L52 141L9 143L38 118L6 116L56 84Z')+
    path('M23 71L91 62L53 46L124 58L104 34Q149 47 156 75L110 83L71 68L97 90L34 102L74 76Z',color)+
    path('M41 118L93 100L77 115L115 102L134 105L109 127L115 136L65 151L81 132L33 138L71 115Z M99 74L154 83L139 90L115 86Z',light)+
    path('M152 91Q177 101 177 119L161 106L126 116Z M122 93L140 95L126 100Z',gold)+path('M118 103L71 135L112 121Z',color))
  if(/Orca|Catfish|Lobster|Manatee|Sea Lion|Seal/.test(t.mascot)) return (
    badge('M12 116L46 111L20 75L48 76L62 44L94 27L137 34L155 57L159 81Q186 94 180 120L164 136L132 137L149 163L115 154L78 176L76 158L31 159L52 143Z')+
    path('M38 84L61 89L64 58L99 39L133 48L147 73L112 58L128 90L101 82L70 104Z M36 122L74 112L97 89L87 129L123 149L88 142L49 150L69 136Z',color)+
    path('M113 76L149 87L125 90Z M106 105L144 96L159 99L148 110L165 113L150 122L119 119L103 133L100 108L48 120Z M152 127L118 128L132 136Z',light)+
    path('M111 109L134 113L126 116Z M131 94L144 92L135 99Z',ink))
  const horns=/Longhorn|Elk|Deer|Bison|Caribou|Pronghorn|Goat/.test(t.mascot)
  const bear=/Bear|Otter|Badger|Wolverine|Prairie Dog/.test(t.mascot)
  const owl=t.mascot.includes('Owl')
  const ears = horns?'M100 40L65 46Q36 50 9 17Q4 69 45 83L28 82L47 108L62 111L72 157L100 184L128 157L138 111L153 108L172 82L155 83Q196 69 191 17Q164 50 135 46Z':
    bear?'M100 27L72 33Q34 3 21 39L29 70L13 122L32 116L34 142L75 171L100 181L125 171L166 142L168 116L187 122L171 70Q166 2 128 33Z':
    'M100 42L76 48L18 13L26 68L41 87L14 108L37 111L20 132L58 141L100 184L142 141L180 132L163 111L186 108L159 87L174 68L182 13L124 48Z'
  return badge(ears)+mirror(
    path(horns?'M18 45L41 59L70 57L53 76L33 69Z':bear?'M38 63Q21 24 63 43Z':'M30 31L73 56L55 76L40 65Z',color)+
    path('M100 51L72 57L46 82L80 82L56 70L100 91Z M100 80L76 67L98 115L100 133Z M47 90L28 104L54 101L36 120L66 126L81 141L87 123L65 113Z',color)+
    path('M100 52L99 92L65 63Z',t.secondary)+
    path('M30 123L61 119L49 111L74 120L100 147L100 172L65 135Z M60 91L86 103L65 103Z',light)+
    path('M69 98L84 104L73 106Z',gold)+
    (owl?path('M29 79L56 105L88 111L64 116L44 108Z M44 52L92 92L52 71Z',light):'')
  )+path(owl?'M83 121L100 108L117 121L100 164Z':'M78 139L89 132L111 132L122 139L100 159Z',owl?gold:ink)+path('M88 138L95 135L109 138L94 141Z',light)
}
export function logo(t){
  let mark=customAnimal(t)||animal(t)
  if(t.id==='MN')mark+=mirror(badge('M23 30L11 4L42 28L35 16L71 49L39 42L16 64Z')+
    path('M27 21L55 42L36 36L24 48Z',t.primary)+path('M34 103L56 105L49 97L68 111L57 112L69 120Z',light))+
    path('M100 45L107 68L125 74L107 80L100 102L93 80L75 74L93 68Z',light)
  return '<svg class="mascot" viewBox="0 0 200 200" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+
    '<g transform="translate(2 0) scale(.98 .96)">'+mark+'</g>'+initials(t)+'</svg>'
}
export const icons = {
 settings:'M3 6H7M11 6H21M3 12H14M18 12H21M3 18H6M10 18H21M7 6A2 2 0 1 0 11 6A2 2 0 1 0 7 6M14 12A2 2 0 1 0 18 12A2 2 0 1 0 14 12M6 18A2 2 0 1 0 10 18A2 2 0 1 0 6 18',
 trophy:'M6 3H18V10A6 6 0 0 1 6 10ZM6 5H2V7Q2 12 7 12M18 5H22V7Q22 12 17 12M12 16V21M7 21H17',replay:'M3 11A9 9 0 1 1 5 18M3 4V11H10M10 9L16 12L10 15Z',
 swap:'M3 7H20L15 2M21 17H4L9 22', next:'M9 5L16 12L9 19',prev:'M15 5L8 12L15 19',
 shuffle:'M2 6H5C10 6 14 18 18 18H22M18 14L22 18L18 22M2 18H5L9 14M14 9L17 6H22L18 2M22 6L18 10',
 close:'M5 5L19 19M5 19L19 5',expand:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
 sound:'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',mute:'M3 9H7L12 5V19L7 15H3ZM16 9L22 15M16 15L22 9',
 controls:'M4 5H20Q21 5 21 7V17Q21 19 19 19H5Q3 19 3 17V7Q3 5 4 5M7 10H7.1M12 10H12.1M17 10H17.1M8 15H16',
 pin:'M12 22Q4 14 4 9A8 8 0 1 1 20 9Q20 14 12 22ZM15 9A3 3 0 1 1 9 9A3 3 0 1 1 15 9',
 user:'M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7M4 21C4 12 20 12 20 21Z',pause:'M8 5V19M16 5V19',
 down:'M6 9L12 15L18 9',play:'M6 3L21 12L6 21Z',search:'M16 10A6 6 0 1 1 4 10A6 6 0 1 1 16 10ZM15 15L21 21',
 cpu:'M3 5H21V17H3ZM8 21H16M12 17V21',ball:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12ZM6 4Q14 12 6 20M18 4Q10 12 18 20'
}
export const icon = key=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke="currentColor"><path d="'+icons[key]+'"/></svg>'
export const brand = '<div class="brand"><svg viewBox="0 0 64 58" aria-hidden="true"><path d="M2 3H62V32L32 56L2 32Z" fill="currentColor"/><path d="M8 9H56V29L32 48L8 29Z" fill="#061425"/><circle cx="32" cy="25" r="15" fill="white"/><path d="M21 14Q34 25 21 36M43 14Q30 25 43 36" stroke="#061425" fill="none" stroke-width="2.7"/></svg><span>STATE LEAGUE<small>BASEBALL</small></span></div>'
