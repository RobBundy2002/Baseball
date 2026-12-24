import {stances} from './batting.js'
// The first six choices use the original seeded palette, preserving existing
// players when a new option is added. Race is a separate optional profile field.
export const skinTones=['#b47048','#dd9d74','#925338','#793c2d','#c38155','#60382c','#f0c3a3','#40271f','#edac80','#d09b78']
export const hairColors=['#281a18','#493023','#241e21','#6c4330','#382624','#8d6037','#caa56c','#ae502a','#b0aca7','#101015']
export const appearanceSeed=id=>Array.from(String(id)).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261)
export function defaultAppearance(id){
  const seed=appearanceSeed(id)
  return {skinTone:(seed>>>2)%6,hairColor:(seed>>>12)%6,
    bats:seed%10<3?'L':'R',throws:(seed>>>8)%5===0?'L':'R',stance:stances[(seed>>>15)%stances.length]}
}
