// All curves use the batter's local frame. Handedness selects the set
// before the player's root transform mirrors the pose into the box.
const styles={
  'Compact drive':{hand:'R',stride:.076,lift:.055,sit:.026,coil:.077,extension:.051,wrap:4.99,loft:.228,settle:-.107},
  'Quick kick':{hand:'R',stride:.122,lift:.153,sit:.044,coil:.136,extension:.066,wrap:5.11,loft:.286,settle:-.167},
  'Flowing arc':{hand:'L',stride:.128,lift:.092,sit:.024,coil:.11,extension:.09,wrap:5.15,loft:.345,settle:-.053},
  'Power sweep':{hand:'L',stride:.079,lift:.071,sit:.051,coil:.14,extension:.094,wrap:5.07,loft:.302,settle:-.182},
  'Level stroke':{hand:'L',stride:.082,lift:.04,sit:.018,coil:.052,extension:.059,wrap:4.91,loft:.169,settle:-.148},
  'Upright lift':{hand:'L',stride:.141,lift:.128,sit:.016,coil:.102,extension:.083,wrap:5.13,loft:.361,settle:-.084}
}
export const swingNames=Object.keys(styles)
export const availableSwing=(hand,name)=>!Object.hasOwn(styles,name)||styles[name].hand===hand
export function swingStyle(hand,name){
  if(Object.hasOwn(styles,name)&&availableSwing(hand,name))return styles[name]
  if(hand==='L')return styles[({'Leg kick':'Upright lift','Toe tap':'Power sweep','Quiet hands':'Level stroke',
    'Wide base':'Power sweep','Closed stance':'Level stroke'})[name]||'Flowing arc']
  return styles[name==='Leg kick'||name==='Toe tap'?'Quick kick':'Compact drive']
}
