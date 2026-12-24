// Each club has its own silhouette, colors, proportions and performance.
const fits={
  AL:['hound','9b5839','forge',.53,.54,1.77],AK:['fox','edf6fd','scarf',.43,.59,1.79],
  AZ:['hawk','ad502d','sun',.47,.48,1.85],AR:['otter','824d31','float',.4,.46,1.73],
  CA:['lion','685248','surf',.41,.41,2.07],CO:['owl','fff9df','tufts',.58,.68,1.71],
  CT:['seal','a9bfc8','sailor',.54,.62,1.59],DE:['osprey','e8ddc0','captain',.47,.54,1.87],
  FL:['manatee','8ea9aa','sunshade',.68,.67,1.61],GA:['phoenix','ce3222','flame',.45,.52,1.9],
  HI:['goose','303342','lei',.5,.43,2.15],ID:['elk','895033','rack',.56,.48,1.84],
  IL:['coyote','a69688','rivets',.45,.54,1.89],IN:['fox','cd552b','racer',.45,.52,1.8],
  IA:['hawk','865244','straw',.53,.56,1.68],KS:['dog','bd8753','pilot',.37,.43,1.76],
  KY:['horse','86442f','jockey',.51,.43,2.01],LA:['egret','fff8dc','plume',.35,.41,2.35],
  ME:['lobster','df3728','shell',.45,.45,1.8],MD:['osprey','f1e8de','checker',.52,.58,1.71],
  MA:['falcon','475574','hood',.4,.5,1.91],MI:['caribou','89614b','paddle',.52,.57,1.77],
  MN:['lynx','ceb591','ruff',.47,.58,1.8],MS:['catfish','49888c','barbels',.58,.77,1.73],
  MO:['fox','e26323','arch',.41,.54,1.91],MT:['raven','1e2841','quills',.48,.45,1.87],
  NE:['bison','623728','tumble',.66,.64,1.69],NV:['rabbit','c1a287','neon',.39,.48,1.74],
  NH:['wolverine','553829','band',.54,.55,1.62],NJ:['hawk','883831','crest',.45,.56,1.9],
  NM:['runner','586078','spike',.31,.4,2.12],NY:['owl','d4dfed','crown',.49,.58,1.86],
  NC:['wolf','9c5141','flight',.5,.51,1.91],ND:['bison','d4c6b2','knit',.69,.66,1.67],
  OH:['deer','ce965f','fork',.41,.46,1.98],OK:['coyote','bc8e51','twister',.43,.51,1.77],
  OR:['bear','302a27','plaid',.64,.56,1.69],PA:['eagle','fffbe4','steel',.57,.59,1.83],
  RI:['seal','51627c','anchor',.46,.49,1.95],SC:['heron','83a0b0','streamer',.34,.43,2.27],
  SD:['bison','412b24','mane',.75,.7,1.65],TN:['cardinal','b80b29','notes',.43,.51,1.87],
  TX:['longhorn','bc5928','ranch',.61,.61,1.73],UT:['goat','f9eee2','beard',.5,.49,1.92],
  VT:['bear','45362e','maple',.5,.5,1.71],VA:['falcon','54698d','cavalry',.46,.53,1.88],
  WA:['orca','142131','dorsal',.53,.64,1.88],WV:['bear','241c1c','miner',.62,.63,1.77],
  WI:['badger','34333c','stripe',.52,.58,1.68],WY:['pronghorn','cf9358','prairie',.42,.48,1.88]
}
export function buildSuit(team,{shape,cone,head,suit,arms,legs}){
  const id=team.id,jersey=team.primary,trim=team.secondary
  let [animal,color,style,width,w,level]=fits[id]
  if(id==='VA'&&/cardinal/i.test(team.mascot+' '+team.nickname)){animal='cardinal';color='e62934'}
  const fur='#'+color,ivory='#fff1d2',ink='#111b2d',gold='#ffb62e'
  const is=list=>list.split(' ').includes(animal)
  const tall=is('egret heron goose runner'),bird=tall||is('owl hawk falcon phoenix cardinal eagle raven osprey')
  const sea=is('orca manatee seal lion catfish'),crab=is('lobster'),bull=is('bison longhorn')
  const hoof=bull||is('deer goat pronghorn elk horse caribou')
  const dog=is('fox wolf coyote lynx'),owl=is('owl')
  const height=sea?.89:tall?.54:bull?.69:.64,depth=width*.83
  const H=(...args)=>shape(head,...args),B=(...args)=>shape(suit,...args)
  const spike=(...args)=>cone(head,...args)
  head.position.set(0,level,0)
  B(sea||crab?fur:jersey,0,1.02,0,width,height,depth)
  if(sea||crab){
    B(sea?ivory:'#f68c48',0,.96,depth*.59,width*.68,height*.86,depth*.48)
    B(jersey,0,1.43,0,width*.99,.125,depth*.99)
    if(crab)for(let j=0;j<4;j++)B(fur,0,.42+j*.21,0,.39+j*.025,.156,.39)
    if(is('orca catfish'))cone(suit,fur,0,2.09,-.36,.14,.77,.38,0,-.44)
  }else{
    B(ivory,0,.707,.002,width*.94,.25,depth*.97)
    B(ink,0,.739,0,width*.996,.083,depth)
    B(trim,0,1.44,0,width*.84,.093,depth*.85)
    for(const s of [-1,1])B(ivory,s*width*.54,1.11,depth*.69,.025,.282,.036,s*.15)
  }
  if(level>1.83)B(id==='HI'?'#d8ae6d':fur,0,1.65,0,tall?.19:.32,level-1.24,.24)
  if(style==='lei')for(let j=0;j<16;j++){
    const a=j*Math.PI/8
    B(j%2?gold:'#f74570',Math.cos(a)*.41,1.49-Math.sin(a)*.16,.365*Math.sin(a),.096,.093,.094)
  }
  if(style==='float'||style==='scarf'||style==='ranch'||style==='plaid'){
    B(style==='float'?gold:jersey,0,1.45,0,width+.055,.12,depth+.072)
    B(trim,.33,1.24,.32,.105,.32,.065,.29)
  }
  const faceH=owl?.58:crab?.38:sea?w*.76:hoof?.55:w*.96
  const d=sea?.56:hoof?.51:w*.9
  H(fur,0,.16,0,w,faceH,d)
  const eyeY=crab?.62:.24,eyeX=crab?.24:owl?w*.43:w*.39
  const eyeZ=crab?.23:d*.86
  for(const s of [-1,1]){
    const X=s*eyeX
    if(crab){
      H(fur,X,.49,.18,.065,.21,.073)
      H(fur,s*.44,.76,-.12,.025,.56,.025,-s*.51)
      H(gold,s*.71,1.23,-.12,.059,.06,.06)
    }
    if(owl)H(id==='CO'?'#a29a88':'#5e748e',X,.229,d*.72,.32,.333,.16,-s*.24)
    if(is('falcon osprey eagle cardinal wolf badger wolverine')||style==='racer')
      H(is('badger wolverine')?ivory:ink,X,.22,d*.75,.24,.254,.15,-s*.43)
    if(is('orca'))H(ivory,s*.445,.29,.317,.15,.102,.13,s*.38)
    const e=owl?.205:is('orca manatee')?.094:bird?.147:bull?.115:.133
    H(owl?gold:'#fff9ed',X,eyeY,eyeZ,e,e*1.18,.105)
    H(ink,X*.93,eyeY-.003,eyeZ+.08,e*.63,e*.81,.061)
    H('#ffffff',X*.93-.021,eyeY+.038,eyeZ+.135,.026,.032,.019)
    if(!crab&&!sea)H(owl?fur:ink,X,eyeY+e*1.17,eyeZ+.04,e*1.14,.033,.044,s*(bird||bull?.25:.11))
    if(bird){
      if(!tall&&!owl)for(let j=0;j<3;j++)
        spike(j===1?trim:fur,s*(w-.065),-.05+j*.087,.06,.116,.203,.12,-s*2.28)
      if(style==='tufts')spike('#98acc2',s*.45,.61,0,.17,.3,.14,-s*.58)
      if(style==='hood'||style==='checker')H(ivory,s*.33,-.048,.29,.115,.237,.12,-s*.41)
    }else if(!crab&&!sea){
      if(bull||hoof){
        H(fur,s*w,.42,0,.122,.232,.097,-s*1.01)
        if(is('longhorn bison')){
          const length=is('longhorn')?.55:id==='SD'?.269:.21
          H(ivory,s*(w+length*.77),.46,0,length,.097,.1,s*.19)
          spike(ivory,s*(w+length*1.7),.61,0,.095,.247,.099,-s*.39)
          if(is('bison'))for(let i=0;i<5;i++)H(id==='ND'?ivory:'#402821',s*(w-.11),-.05+i*.14,-.06,.195,.2,.27)
        }else if(!is('horse')){
          const horn=is('goat pronghorn')?ink:'#753e25',size=is('elk')?.54:.38
          spike(horn,s*.42,.51+size*.61,0,.098,size,.089,-s*.46)
          if(is('caribou'))H('#b78756',s*.61,.94,0,.229,.21,.079,-s*.49)
          if(!is('goat'))for(let j=0;j<(is('elk')?4:is('caribou')?3:1);j++)
            spike(horn,s*(.34+j*.174),.82+j*.096,.012,.061,.197,.053,j===0?s*.4:-s*.24)
        }
      }else if(is('hound rabbit')){
        const bunny=is('rabbit'),angle=bunny?-s*.26:s*.14
        H(fur,s*(bunny?.23:.51),bunny?.78:.04,-.02,.16,bunny?.61:.44,.128,angle)
        H(bunny?'#e6999c':'#5a342b',s*(bunny?.23:.51),bunny?.78:.04,.059,.092,bunny?.485:.38,.078,angle)
      }else if(dog){
        spike(fur,s*w*.67,.561,0,.23,id==='IL'?.44:.34,.22,-s*.32)
        spike(id==='AK'?'#abc9d5':ink,s*w*.67,.568,.137,.117,.201,.078,-s*.32)
        H(ivory,s*w*.57,-.013,d*.58,.235,.148,.165,s*.58)
        if(is('lynx'))spike(ink,s*.51,.848,0,.048,.154,.055,-s*.53)
      }else{
        H(fur,s*w*.77,.545,0,.16,.176,.14)
        H('#c59676',s*w*.77,.55,.073,.096,.112,.079)
      }
    }
  }
  if(bird){
    const bill=tall&&!is('goose'),beak=is('raven goose')?ink:is('cardinal')?'#ff762b':gold
    const length=bill?.59:is('eagle')?.33:owl?.154:.229
    spike(beak,0,.025,d+length*.59,bill?.103:.199,length,.135,0,1.7)
    H(beak,0,.017,d-.002,bill?.117:.205,.108,.141)
    if(!bill)H('#bb5f22',0,-.056,d+.06,.157,.074,.131)
    if(is('cardinal phoenix runner raven')||style==='crest'){
      for(let i=-1;i<=1;i++)spike(is('phoenix')&&i?gold:fur,i*.13,.697,-.14,.14,.26+(i?0:.122),.14,-i*.42,-.58)
    }
    if(style==='streamer'||style==='plume')for(const s of [-1,1])H(style==='plume'?ivory:ink,s*.21,.58,-.26,.043,.066,.44,-s*.47)
  }else if(sea){
    const broad=is('manatee catfish orca')
    H(ivory,0,-.05,.42,broad?w*.86:.35,.209,.29)
    H(ink,0,-.079,.667,broad?.32:.137,.041,.053)
    if(!is('orca catfish'))H(ink,0,.048,.677,.123,.075,.064)
    if(!is('orca'))for(const s of [-1,1])for(let j=0;j<3;j++)
      H(is('catfish')?ink:ivory,s*(.416+j*.024),-.062*j,.63,is('catfish')?.46:.241,.018,.019,-s*j*.124)
  }else if(crab){
    H(ink,0,.055,.381,.232,.084,.04);H(ivory,0,.08,.402,.193,.037,.031)
  }else{
    const length=hoof?.36:dog?.27:.207
    H(is('horse')?'#bb8056':ivory,0,hoof?-.14:-.035,d*.85,hoof?.38:.307,hoof?.25:.201,length)
    const tip=d*.85+length
    H(ink,0,hoof?-.214:-.118,tip-.036,.113,.04,.026)
    if(hoof)for(const s of [-1,1])H(ink,s*.134,-.094,tip-.026,.062,.04,.036)
    else H(ink,0,.019,tip-.016,.112,.067,.061)
    if(is('dog rabbit'))H('#fff',0,-.127,tip,.069,.075,.025)
    if(is('goat'))spike(ivory,0,-.36,.49,.158,.267,.1,Math.PI)
    if(is('horse badger pronghorn'))H(ivory,0,.29,d-.03,.082,.346,.066)
  }
  if(style==='sunshade'||style==='flight'||style==='pilot'){
    for(const s of [-1,1]){
      H(gold,s*eyeX,eyeY,eyeZ+.14,.171,.142,.048)
      H('#1a3b57',s*eyeX,eyeY,eyeZ+.17,.158,.123,.044)
      H('#92d8ea',s*eyeX+.035,eyeY+.02,eyeZ+.21,.014,.079,.01,-.57)
    }
    H(ink,0,eyeY+.03,eyeZ+.122,.195,.031,.029)
  }
  if(style==='neon'||style==='band'||style==='racer'){
    H(jersey,0,.48,.02,w*.94,.092,d*.91)
    H(trim,0,.47,.026,w*.95,.023,d*.92)
  }
  const lid=style==='miner'||style==='forge'||style==='steel'
  if(lid||['maple','anchor','rivets','straw','jockey','sailor','captain','twister','arch'].includes(style)){
    const hat=lid?gold:style==='straw'?'#e5b25e':style==='sailor'?ivory:jersey
    const y=.16+faceH*.91
    H(hat,0,y,0,w*.87,.205,d*.85)
    H(hat,0,y-.087,.18,w*(style==='straw'?1.49:1.02),.044,d*(lid?1.04:1.16))
    if(lid)H(ink,0,y+.04,d*.81,.137,.13,.069)
    H(style==='miner'?'#fffbab':trim,0,y+.04,d*.89,.095,.091,.06)
  }else if(style==='crown'||style==='cavalry'){
    H(gold,0,.68,0,.473,.089,.435)
    for(let i=-2;i<=2;i++)spike(gold,i*.18,.769,.36-i*i*.055,.096,.113+(i===0?.087:0),.071,-i*.17)
  }else if(style==='knit'||style==='plaid'){
    H(jersey,0,.66,0,.51,.243,.397);H(trim,0,.58,0,.567,.079,.418);H(ivory,0,.93,0,.143,.143,.143)
  }
  for(let i=0;i<2;i++){
    const s=i?1:-1,arm=arms[i],leg=legs[i]
    arm.position.set(s*width*.8,1.33,0)
    const A=(...v)=>shape(arm,...v),L=(...v)=>shape(leg,...v)
    if(bird){
      A(fur,s*.31,-.29,0,.213,.524,.177,s*.73)
      for(let j=0;j<5;j++)A(j===3?trim:j===4?ink:fur,s*(.43+.118*j),-.69+j*.068,.041,.104,.32,.107,s*(.18+j*.19))
    }else if(crab){
      A(fur,s*.27,-.3,0,.138,.477,.129,s*.74)
      A(fur,s*.57,-.63,0,.307,.299,.207)
      A(fur,s*.78,-.83,0,.126,.311,.112,s*.34)
      A('#ff7251',s*.48,-.91,0,.086,.221,.12,s*.58)
    }else if(sea){
      A(fur,s*.35,-.383,0,.198,.624,.119,s*.73)
      A(ink,s*.62,-.72,0,.144,.272,.104,s*.72)
    }else{
      A(jersey,s*.158,-.15,0,.198,.297,.199,s*.66)
      A(trim,s*.25,-.28,0,.2,.064,.184,s*.66)
      A(fur,s*.35,-.403,0,.133,.21,.16,s*.69)
      A(hoof?ink:fur,s*.546,-.612,0,.2,.213,.193)
      if(!hoof)for(let k=0;k<3;k++)A(ivory,s*(.43+k*.09),-.681,.139,.055,.076,.043)
    }
    if(sea){
      L(fur,s*.12,.147,0,.34,.131,.31,-s*.22)
      L(ivory,s*.07,.12,.17,.22,.083,.18)
    }else{
      L(bird?gold:fur,0,.368,0,tall?.058:bull?.21:.148,.347,.151)
      L(hoof?ink:bird?gold:fur,0,.123,.099,.218,.124,.28)
      for(let j=-1;j<=1;j++)L(bird?gold:hoof?ink:ivory,j*.105,.082,.273,.078,.078,.147)
    }
  }
  return {bird,sea,crab,bull,depth,pace:is('runner rabbit')?1.34:sea?.63:bull?.77:bird?1.12:.98}
}
