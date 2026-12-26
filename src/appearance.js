import {swingNames} from './swing-styles.js'
import {stances} from './batting.js'
// The first six choices use the original seeded palette, preserving existing
// players when a new option is added. Race is a separate optional profile field.
export const skinTones=['#b47048','#dd9d74','#925338','#793c2d','#c38155','#60382c','#f0c3a3','#40271f','#edac80','#d09b78']
export const hairColors=['#281a18','#493023','#241e21','#6c4330','#382624','#8d6037','#caa56c','#ae502a','#b0aca7','#101015']
export const appearanceSeed=id=>Array.from(String(id)).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261)

// Keep the editor, save validation and CSV round trip on one set of choices.
export const faceControls={jawWidth:'Jaw width',chinLength:'Chin length',noseDepth:'Nose depth',browDepth:'Brow depth',noseWidth:'Nose width',eyeSpacing:'Eye spacing'}
export const faceKeys=Object.keys(faceControls)
export const measurements={height:[60,82],weight:[105,300],...Object.fromEntries(faceKeys.map(k=>[k,[-100,100]]))}
export const athleteChoices={
  faceShape:['Oval','Angular','Rounded','Long'],
  eyeColor:['Brown','Hazel','Green','Blue','Gray'],
  hairStyle:['Auto','Shaved','Fade','Cropped','Curls','Bun','Ponytail','Braid','Long curls','Silver streaks'],
  facialHair:['Auto','Clean shave','Stubble','Mustache','Goatee','Beard'],
  chain:['None','Silver','Gold'],armSlot:['Three-quarter','Overhand','Sidearm'],
  celebration:['Point skyward','Bat toss','Salute','Fist pump'],
  eyeWear:['None','Eye black','Shades'],
  sleeves:['Short','Compression','Team color'],
  cleats:['Black','White','Team color'],
  gloveColor:['Saddle','Blonde','Black','Team color'],
  batColor:['Maple','Walnut','Ash','Black','Two tone'],
  guards:['None','Elbow','Shin','Elbow + shin'],
  runningStyle:['Balanced','Long stride','Quick feet','Forward lean'],
  battingStyle:['Classic','Leg kick','Toe tap','Quiet hands','Wide base','Closed stance',...swingNames],
  pitchingStyle:['Classic','High kick','Rock back','Slide step','Overhead','Compact']
}
export const athleteFields=[...Object.keys(measurements),...Object.keys(athleteChoices)]
export const gearFields=['gloveLeather','gloveLaces','battingGloves','armSleeve']
const visualFields=['id','number','model','skinTone','hairColor','bats','throws','stance','lastName',...athleteFields,...gearFields]
export const appearanceKey=person=>visualFields.map(key=>person[key]).join('|')

export function defaultAppearance(id){
  const seed=appearanceSeed(id)
  const h=66+(seed>>>18)%12
  const select=(key,shift,count=athleteChoices[key].length)=>athleteChoices[key][(seed>>>shift)%count]
  return {...Object.fromEntries(faceKeys.map(k=>[k,0])),skinTone:(seed>>>2)%6,hairColor:(seed>>>12)%6,
    height:h,weight:Math.round(h*h*.035)+(seed>>>4)%31-12,
    faceShape:select('faceShape',14),eyeColor:select('eyeColor',9),
    hairStyle:'Auto',facialHair:'Auto',eyeWear:seed%10===2?'Shades':select('eyeWear',27,2),
    chain:seed%2?'None':select('chain',18),celebration:select('celebration',11),
    armSlot:!/-9$|-1[2345]$/.test(id)||seed%5<3?'Three-quarter':seed%5===3?'Overhand':'Sidearm',
    sleeves:select('sleeves',12),cleats:select('cleats',22),gloveColor:select('gloveColor',5),
    gloveLeather:'',gloveLaces:'',battingGloves:'',armSleeve:'',
    batColor:select('batColor',11),guards:select('guards',20),runningStyle:select('runningStyle',6),
    battingStyle:select('battingStyle',23,4),pitchingStyle:select('pitchingStyle',25,4),
    bats:seed%10<3?'L':'R',throws:(seed>>>8)%5===0?'L':'R',stance:stances[(seed>>>15)%stances.length]}
}
