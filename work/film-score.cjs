// VESPER • Original score for the filmed solve, "The Watchmaker's Daughter".
// Render in one pass: node film-score.cjs [master trim dB]
const fs = require('node:fs')
const cues = require('./cues.json')
const rate=48000, sec=96, len=rate*sec, tau=Math.PI*2
const arr=n=>new Float32Array(n), L=arr(len), R=arr(len), A=arr(len), B=arr(len)
let seed=743821
function rnd(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296}
const rnd2=(a,b)=>a+(b-a)*rnd(), sgn=()=>rnd()*2-1
const pow=Math.pow, exp=Math.exp, sin=Math.sin, cos=Math.cos, sqrt=Math.sqrt
const clamp=x=>Math.max(0,Math.min(1,x)), smooth=x=>x<0?0:x>1?1:x*x*(3-2*x)
const key=n=>440*pow(2,(n-69)/12), at=t=>Math.round(t*rate), lin=d=>pow(10,d/20)
const send=(x,y,v,p)=>[x*v*sqrt((1-p)/2),y*v*sqrt((1+p)/2)]
const emit=(i,v,l,r,w)=>{
  L[i]+=l*v;R[i]+=r*v;A[i]+=l*v*w;B[i]+=r*v*w
}
const TAB=4096, mask=TAB-1, sine=Float32Array.from({length:TAB+1},(_,i)=>sin(tau*i/TAB))
function wave(x,w=sine){const k=x|0, j=k&mask;return w[j]+(x-k)*(w[j+1]-w[j])}

// Every resonant plate is struck by a short, band-limited hammer impulse.
function plate(base, duration, modes, tap=0, fade=.0005) {
  const a=arr(at(duration))
  for (const [multiple,volume,time] of modes) {
    const w=base*multiple*tau/rate, r=exp(-1/(rate*time)), k=2*cos(w)*r, rr=r*r
    const end=Math.min(a.length,at(time*8))
    let x=0,y=volume*sin(w)
    for(let i=0;i<end;i++){a[i]+=y;let v=k*y-rr*x;x=y;y=v}
  }
  let fuzz=0, fall=exp(-1/(rate*.0028))
  for(let i=0;i<a.length;i++){
    if(i<1100){fuzz=.49*fuzz+.53*sgn();a[i]+=tap*fuzz;tap*=fall}
    a[i]*=Math.min(i/(rate*fade),1,(a.length-i)/800)
  }
  return a
}
function play(a,t,s,v,p=0,w=.3) {
  const start=at(t), [l,r]=send(1,1,v,p)
  let cursor=Math.max(-start,0)*s
  for(let i=Math.max(0,start);i<len&&cursor<a.length-1;i++,cursor+=s) {
    const j=cursor|0
    emit(i,a[j]+(cursor-j)*(a[j+1]-a[j]),l,r,w)
  }
}
// The key and pin timbres share their partial ratios with the game.
const steel=plate(825,.46,[[1,.34,.036],[1.62,.21,.009],[2.57,.31,.016],[4.18,.19,.064],[6.5,.12,.011]],.77)
const wood=plate(157,.32,[[1,.73,.036],[1.45,.32,.022],[2.89,.21,.018],[5.47,.17,.008]],.46)
const pin=plate(1284,.15,[[1,.36,.014],[2.1,.31,.01],[3.66,.18,.022]],.8)
const bolt=plate(277,.53,[[1,.84,.037],[1.28,.22,.062],[2.19,.4,.024],[4.28,.36,.026],[7.94,.18,.051],[12.2,.18,.028],[21.2,.18,.012]],1.35)
const pipe=plate(479,.57,[[1,.37,.078],[2.026,.22,.059],[3.223,.27,.032],[4.318,.18,.046],[5.48,.17,.023],[8.2,.13,.024]],.58)
const glass=plate(key(71),3,[[1,.7,.41],[1.003,.16,.31],[2,.18,.24],[3.01,.09,.16],[5.37,.063,.066],[8.89,.066,.029]],.14,.0025)
const celesta=plate(key(76),4.4,[[1,.61,.68],[1.002,.13,.53],[2,.23,.3],[2.77,.068,.12],[5.41,.12,.072],[8.94,.034,.055]],.12,.003)
const piano=plate(key(56),6.5,[[1,.55,1.07],[.998,.22,1.12],[1.0022,.13,.95],[2.0002,.27,.68],[3.002,.23,.37],[4.007,.086,.25],[5.015,.081,.3],[6.021,.042,.27],[7.08,.03,.16],[11.09,.013,.095]],.1,.004)
const pizz=plate(key(45),1.37,[[1,.65,.156],[2.004,.41,.083],[3.012,.23,.061],[4.01,.19,.05],[5.015,.136,.056],[7.031,.15,.048],[10.2,.09,.022],[15.01,.048,.021]],.28,.0013)
const bells=plate(key(64),5.1,[[.5,.23,.69],[1,.47,.96],[1.0027,.26,.46],[1.502,.17,.48],[2.01,.1,.46],[2.476,.08,.14],[3.022,.13,.09],[4.18,.075,.19],[5.46,.03,.15],[6.93,.011,.22]],.17,.0022)
const drum=plate(87,2.7,[[1,.51,.38],[1.45,.34,.19],[1.93,.29,.12],[2.62,.31,.14],[3.48,.14,.061],[5.38,.15,.037],[7.69,.09,.039]],.5,.002)
function music(t,midi,v,p=0,echo=true) {
  const s=key(midi)/key(76)
  play(celesta,t,s,v,p,.7)
  if(echo){play(celesta,t+.381,s*1.001,v*.187,-p*.75,.97);play(celesta,t+.751,s*.999,v*.084,p*.71,1.1)}
}
function felt(t,midi,v,p=0){play(piano,t,key(midi)/key(56),v,p,.48)}
function pluck(t,midi,v,p=0){play(pizz,t,key(midi)/key(45),v,p,.31)}

// Stereo air and moving formants. Sweeps cross the lens, the wind stays wide.
function rush(t,dur,v,p,low,high,crest=.61,spread=.38,room=.42) {
  let start=at(t), size=at(dur), dl=0,dr=0,sl=0,sr=0,slow=0
  for(let i=Math.max(0,start);i<Math.min(len,start+size);i++){
    const u=(i-start)/size, a=u<crest?u/crest:(1-u)/(1-crest)
    const shape=a*a*(.37+.63*a)
    const f=(low+(high-low)*shape)*tau/rate, pan=p*(u*2-1), xx=sgn()
    const z=Math.min(.78,f)
    slow+=.0025*(sgn()-slow)
    dl+=z*(xx*(1-spread)+sgn()*spread-dl)
    dr+=z*(xx*(1-spread)+sgn()*spread-dr)
    sl+=z*.26*(dl-sl);sr+=z*.26*(dr-sr)
    const vel=v*shape*(1+slow*4)/sqrt(z)
    const l=(dl-sl)*vel*sqrt(1-pan),r=(dr-sr)*vel*sqrt(1+pan)
    L[i]+=l;R[i]+=r;A[i]+=l*room;B[i]+=r*room
  }
}
function bass(t,note,dur,v,attack=.22) {
  let a=at(t), b=at(dur), f=TAB*key(note)/rate
  for(let k=0;k<b&&a+k<len;k++){
    let u=k/b, amp=smooth(k/(attack*rate))*smooth((1-u)*4.6)
    let ph=k*f
    let x=(wave(ph)+.32*wave(2*ph)+.11*wave(3*ph)+.036*wave(5*ph))*amp*v
    if(a+k>=0)emit(a+k,x,.73,.73,.065)
  }
}
function impact(t,v,note=28,d=1,p=0) {
  const f=key(note), start=at(t), stop=Math.min(len,start+at(3.2*d))
  let ph=0, bend=98, bend2=14, amp=0, end=exp(-1/(.495*d*rate)), ex=exp(-1/(.027*d*rate)), ex2=exp(-1/(.176*d*rate))
  for(let i=start;i<stop;i++) {
    ph+=TAB*(f+bend+bend2)/rate; bend*=ex;bend2*=ex2
    amp=i<start+240?(i-start)/240:amp*end
    let s=v*amp*(wave(ph)+.27*wave(ph*2)+.08*wave(ph*3))
    if(i>=0)emit(i,s,.74,.74,.13)
  }
  play(drum,t+.017,rnd2(.83,1.04)/sqrt(d),v*.72,p,.65)
  rush(t-.036,.71*d,v*.69,p,65,410,.106,.53,.75)
}

// Bowed players, each with independent tuning, bow changes and vibrato.
const cache=new Map()
function wavetable(note,kind,bright){
  const id=[note,kind,bright].join('/')
  if(cache.has(id))return cache.get(id)
  const w=arr(TAB+1)
  for(let h=1;h<=Math.min(25,12800/key(note));h++){
    const f=h*key(note)
    const peak=(center,bw)=>exp(-.5*((f-center)/bw)**2)
    const phase=h===1?0:sin(h*2.7)*.8
    let amp
    if(kind==='choir'){
      amp=(.72+1.07*peak(485,131)+1.7*peak(862,130)+1.0*peak(2550,233)) / pow(h,bright?1.61:1.99)
    }else{
      const resonance=1+.32*peak(470,80)+.55*peak(870,146)+.48*peak(2470,489)
      amp=pow(h,bright?1.22:1.85)*pow(1+f/(bright?8500:3600),1.44)
      amp=resonance/amp*(.91+sin(4.09*h)*.19)
    }
    for(let j=0;j<=TAB;j++)w[j]+=sin(tau*h*j/TAB+phase)*amp
  }
  const gain=1/sqrt(w.reduce((sum,x)=>sum+x*x,0)*2/TAB)
  for(let i=0;i<=TAB;i++)w[i]*=gain
  cache.set(id,w)
  return w
}
function section(t,note,dur,v,pan=0,attack=.61,release=.71,bright=.4,kind='bow',count=5,slide=0){
  const soft=wavetable(note,kind,0), loud=wavetable(note,kind,1)
  const choir=kind==='choir', scale=v/sqrt(count), width=choir?.81:.54
  for(let j=0;j<count;j++){
    let pos=(j+.5)*2/count-1
    let [l,r]=send(1,1,scale*rnd2(.88,1.1),pan+pos*width*(1-Math.abs(pan)))
    const start=at(t+rnd2(-.025,.028)), size=at(dur+rnd2(-.035,.035))
    const fade=rate*attack*rnd2(.77,1.27), out=rate*release*rnd2(.82,1.19)
    const speed=TAB*key(note)*pow(2,(pos*rnd2(3,9)+sgn()*2.5)/1200)/rate
    let phase=rnd()*TAB, vphase=rnd()*TAB, vdepth=rnd2(.003,.008)*(choir?.58:1)
    const vrate=TAB*rnd2(4.65,5.83)/rate, sway=TAB*rnd2(.27,.73)/rate
    let sw=rnd()*TAB, gliss=slide, glissDecay=exp(-1/(rate*.055)), w=choir?.78:.46
    for(let k=0;k<size&&start+k<len;k++){
      let env=smooth(k/fade)*smooth((size-k)/out)
      let a=wave(sw), b=wave(vphase), rise=.7+.3*wave(TAB*.915*k/size+TAB*.625)
      phase+=speed*(1+.0019*a+vdepth*b*env+gliss)
      gliss*=glissDecay;sw+=sway;vphase+=vrate*(1+.055*a)
      let m=bright*(.32+.68*rise+.11*a)*env
      let y=wave(phase,soft)*(1-m)+m*wave(phase,loud)
      y*=env*(.57+.43*rise+.097*a)
      if(start+k>=0)emit(start+k,y,l,r,w)
    }
  }
}

// The harmony changes at the catches, not on an unbroken loop. The final
// phrase opens out from E minor into G major while retaining the sixth.
const chords={
 e:[28,40,47,55,62,66], c:[24,36,48,55,59,64], g:[31,43,50,59,62,69],
 d:[26,38,45,54,57,64], a:[33,45,52,55,60,71], b:[35,47,54,57,63,66],
 s:[35,47,54,57,64,66], f:[30,42,50,57,62,69], r:[31,43,50,59,64,67]
}
// onset, end, voicing, dynamic, edge, pulse
const chart=[
  [.12,4.5,'e',.59,.16,0],[4.5,8.5,'c',.64,.24,0],
  [8.5,12.5,'e',.81,.44,1],[12.5,16.5,'c',.75,.41,1],
  [16.5,20.5,'a',.83,.49,1],[20.5,22,'s',.92,.48,1],[22,23.31,'b',.93,.73,1],
  [23.5,25.5,'e',.96,.57,0],[25.5,28.5,'c',.71,.23,0],[28.5,31.5,'g',.73,.28,0],
  [31.5,34.22,'a',.87,.54,0],[34.5,36.5,'c',1,.54,0],
  [36.5,40.5,'e',.85,.61,2],[40.5,44.5,'d',.89,.71,2],
  [44.5,48.5,'c',.95,.69,2],[48.5,52.5,'a',1.04,.72,3],
  [52.5,54.34,'s',1.06,.82,3],[54.5,56.6,'d',1.02,.71,0],
  [56.6,62.95,'e',.40,.11,0],[62.95,68,'c',.53,.16,0],[68,70.25,'r',1,.55,0],
  [70.25,73.25,'c',.85,.41,1],[73.25,75.65,'a',.89,.61,2],
  [75.65,77.2,'d',1,.71,2],[77.2,79.15,'c',1.06,.79,3],
  [79.15,80.38,'s',1.12,.85,3],[80.38,81.36,'b',1.19,.92,3],
  [82.32,84.56,'e',1.23,.93,0],[84.56,86.56,'c',1.23,.84,0],
  [86.56,88.56,'g',1.37,.79,0],[88.56,90.98,'f',1.21,.81,0],
  [90.98,94.45,'r',1.21,.66,0]
]
function orchestra(){
  for(let [t,end,voicing,v,edge,mode] of chart) {
    const [root,...parts]=chords[voicing], d=end-t, solo=t>56.5&&t<68
    const drop=end===81.36, endTitle=t>90, climax=t>82
    let att=solo?1.15:climax?.25:Math.min(.57,d*.32), release=drop?.27:endTitle?2.5:Math.min(.83,d*.37)
    const over=drop?.03:endTitle?.85:release*.69
    bass(t,root,d+over*.42,(solo?.059:.093)*v,att*.77)
    parts.forEach((n,i)=>{
      if(solo&&i>2)return
      let vol=[.053,.044,.042,.038,.024][i]*v
      section(t-att*.4,n,d+over+att*.4,vol,[.17,.27,-.25,-.46,.23][i],att,release,edge)
      if(i===3&&(climax||solo||t<8.5||t>=25.5&&t<34.5))section(t,n+7,d+over+.29,.019*v,.13,.84,.93,.16,'choir',4)
    })
    if(climax){
      section(t,parts[2]+12,d+over+.42,.028*v,.27,.57,release+.38,.39,'choir',6)
      section(t+.05,parts[0]+12,d+over,.036*v,-.31,.34,release,.89,'bow',5)
      felt(t+.046,parts[0],.153,.24)
    }
    if(!mode)continue
    const rhythm=mode===1?[0,-1,-1,1,2,-1,1,-1]:[0,1,2,1,0,1,3,2,0,1,2,1,0,2,1,3]
    const tick=mode===1?.5:.25
    for(let j=0;j*tick<d-.04;j++){
      const part=rhythm[j%rhythm.length]
      if(part<0)continue
      const when=t+j*tick+rnd2(-.009,.009), vel=[1,.52,.76,.61][j%4]*v
      pluck(when,parts[part],vel*(mode===1?.139:.166),.41-(part%2)*.78)
      if(mode>=2&&j%2===0){
        section(when-.01,parts[0],.31,vel*.063,.19,.048,.165,.96,'bow',3,-.011)
        section(when+.007,parts[2],.27,vel*.044,-.32,.063,.11,.87,'bow',3)
      }
      if(mode===3&&j%4===0)impact(when,.128,root,.42,-.27)
    }
  }
}
function silks(list,v){
  for(let [t,n,d,velocity=1] of list){
    section(t-.052,n,d+.233,v*velocity,-.22,Math.min(.31,d*.4),.264,.58,'bow',5,-.014)
    section(t+.012,n-12,d+.23,v*.6*velocity,.35,.17,.28,.72,'bow',4,-.009)
  }
}
function melody(){
  // Opening phrase from the comb, carried first by glass and then the players.
  for(let [t,m,v=.146,p=-.18] of [
    [1.47,83,.174],[1.98,78,.112,.19],[2.5,79,.164,-.28],[3.95,74,.122,.28],
    [4.84,76,.163],[6.80,71,.123,.22],[8.38,64,.113],
    [10.5,71,.092],[12.58,76,.108],[14.03,79,.082,.33],[16.14,83,.083,.11],
    [18.95,81,.093],[19.5,79,.081],[20.02,76,.098],[22.33,71,.121],
    [25.73,83,.116],[26.45,79,.106,.31],[27.88,76,.086],
    [30.17,74,.108],[30.61,71,.094,.37],[32.48,72,.133],[32.98,71,.114],[33.51,69,.104],
    [36.56,71,.119],[38.13,76,.091],[40.57,81,.11],[43,78,.11],
    [44.58,79,.13],[46.05,83,.114],[48.53,84,.12],[50.56,83,.11],[51.57,81,.112],
    [52.49,78,.1],[53.13,76,.105],[53.72,71,.123],
    [56.69,81,.109],[57.14,78,.094],[57.62,76,.086],
    [70.48,83,.12],[71.19,78,.12,.37],[71.68,79,.127],[72.96,74,.121],[73.56,76,.124],
    [74.06,81,.087],[74.56,83,.105],[75.06,84,.101],
    [91.54,83,.142],[92.04,78,.105,.21],[92.52,79,.133],[93.37,74,.094,.24],[93.84,76,.103]
  ])music(t,m,v,p)
  for(let [t,m,v=.126] of [
    [.38,40,.24],[.405,59,.16],[2.44,55],[4.51,48,.202],[4.58,59],[6.54,55],
    [8.53,40,.144],[12.51,48],[16.49,45,.15],[20.5,47],[23.51,40,.15],
    [25.49,48,.18],[25.57,55],[26.43,59],[27.08,64],[28.49,43,.183],[28.57,59,.15],
    [30.35,55],[31.45,45,.211],[31.52,60,.155],[32.11,64],[34.56,48,.19],
    [56.57,40,.157],[56.66,55,.132],[62.94,48,.127],[63.07,55,.122],
    [68.02,43,.18],[70.29,48,.16],[73.27,45,.183],[75.68,38,.22],[77.19,36,.2],[79.17,47,.21],
    [90.98,43,.19],[91.16,59,.147],[93.86,52,.1]
  ])felt(t,m,v,rnd2(-.41,.37))
  silks([[10.51,62,1.95],[12.52,64,2],[14.56,59,1.89],[16.54,60,1.53],[18.1,59,.85],[19.04,57,1.44],[20.54,59,2.52]],.027)
  silks([[25.5,71,1.52],[27.01,67,1.44],[28.51,69,1.35],[29.98,67,.66],[30.71,66,.66],[31.49,64,2.6]],.029)
  silks([[37.5,71,1.34],[39,66,.45],[39.5,67,.96],[40.52,69,1.42],[42.01,62,2.39],
    [44.5,64,1.91],[46.52,67,.98],[47.53,71,.91],[48.51,72,2],[50.51,71,.98],[51.53,69,.91],[52.53,66,1.76]],.034)
  silks([[70.34,64,1.46],[71.78,67,1.42],[73.26,69,1.43],[74.71,72,.81],[75.68,74,1.49],
    [77.21,76,1.34],[78.58,74,.54],[79.21,71,1.1],[80.32,75,.92]],.041)
  silks([[82.42,71,1.04],[83.49,66,.49],[84.02,67,.52],[84.58,76,1.35],[85.95,74,.53],[86.59,79,1.47],
    [88.03,78,.48],[88.6,76,.97],[89.59,69,.49],[90.11,74,.81],[91.02,71,1.29],[92.36,67,1.68,.8]],.056)
}

function latch(t,p,v,s=1) {
  play(pin,t,1.02*s,.29*v,p,.21)
  play(wood,t+.013,.77*s,.33*v,p,.28)
  play(bolt,t+.024,.84*s,.25*v,p,.39)
  play(steel,t+.049,.93*s,.119*v,p*.64,.36)
  play(pin,t+.074,.84*s,.063*v,p*.62,.4)
}
function gears(t,d,v,p,s=1,num=6){
  rush(t-.013,d*1.42,v*.107,p,140,960,.35,.41,.42)
  for(let j=0;j<num;j++){
    let u=(j+.5)/num,pos=p+(u-.5)*.35, time=t+.92*d*(.41*u+.59*(1-(1-u)**2))
    play(steel,time,s*(1.17-.31*u),v*rnd2(.118,.18),pos,.25)
    play(wood,time+.009,s*(1.42-.44*u),v*.126,pos,.24)
  }
  latch(t+d,p,v*.76,s*.91)
}
function sparkle(t,keys,gap,vol){
  keys.forEach((n,i)=>{
    const u=i/(keys.length-1)
    music(t+i*gap+rnd2(-.009,.009),n,vol*(1-.6*u),.71*(u*2-1),i%2===0)
  })
}
function emitters(){
  for(let j=0;j<164;j++){
    const t=.5*j, side=j%2===0?-1:1
    if(t===0||t>56&&t<68)continue
    const v=t<3.5?.178:t<8.5?.106:t>70?.131:.068
    play(pin,t,.88+side*.13,v,side*.42,.44)
    play(wood,t+.008,1.58+side*.18,v*.89,side*.24,.29)
    play(steel,t+.018,.59+side*.084,v*.41,side*.37,.44)
    if(t>=77.5&&t<81.25)play(pin,t+.25,1.2,v*.73,-side*.41,.28)
  }
  // Air in the room, a little worn leather, and the hour hand winding down.
  for(let j=0;j<22;j++)rush(j*4.33-3.6,9.7,.015,rnd2(-.6,.6),130,1070,.49,.66,.27)
  gears(.21,.5,.91,-.24,.59,7)
  play(bells,.4,.5,.119,.17,.84)
  impact(.37,.368,28,1.5)
  impact(3.58,.317,28,1.34)
  impact(8.52,.252,28,.84)
  impact(12.63,.151,24,.65)
  impact(20.52,.19,35,.91)
  impact(36.58,.25,28,.97)
  impact(44.52,.19,24,.9)
  impact(48.54,.217,33,.88)
  impact(70.41,.263,24,1.06)
  impact(91.05,.327,31,1.31)
  for(let [t,d,v,p] of [[12.71,.66,.123,-.57],[32.22,.75,.124,.42],[39.29,.69,.102,-.61],[85.87,1.13,.153,.52],[90.16,1.01,.157,-.62]]){
    rush(t-d*.58,d,v,p,90,986,.57,.38,.61)
  }
  // Camera traverses each get a swish and a slower, low pressure wave.
  let pipes=0
  for(let {t,name,k,pan:p} of cues){
    if(name==='sweep'){
      let wide=[1,3,6,8,11,13,16,17].includes(k),v=wide?.168:.105
      let d=wide?1.22:.76
      if(k===12)v=.059
      rush(t-d*.5,d,v,p*2.32,49,wide?562:834,.49,.34,.54)
      rush(t-d*.43,d*1.19,v*.48,p*2.2,185,rnd2(1740,3870),.52,.57,.6)
      if([6,8,11,13].includes(k))gears(t+.18,.81,.39,p,.534,11)
    }else if(name==='turn'){
      let s=.69+k*.2+rnd2(-.036,.036),v=t===23.5?.62:.94
      play(wood,t,.68*s,.234*v,p,.21)
      play(bolt,t+.004,.85*s,.172*v,p,.27)
      gears(t+.025,.302-k*.045,.94*v,p,s,7-k)
    }else if(name==='light'){
      const n=[76,79,81,84,83][k]
      latch(t,p,.67,1.21)
      play(glass,t+.046,key(n)/key(71),.298,p,.68)
      play(celesta,t+.214,key(n)/key(64),.089,-p,.89)
      rush(t-.012,.76,.062,-p,250,2304,.35,.59,.79)
    }else if(name==='pipe'){
      ++pipes
      let speed=rnd2(.822,1.06), v=t===54.5?.57:1
      play(wood,t,.86*speed,.252*v,p,.33)
      play(steel,t+.012,1.17*speed,.183*v,p,.35)
      play(pin,t+.047,.98*speed,.128*v,p,.34)
      play(pipe,t+.105,.93*speed,.262*v,p,.36)
      play(bolt,t+.112,1.057*speed,.168*v,p,.26)
      rush(t+.013,.229,.155*v,p,230,1804,.289,.21,.28)
      if([1,4,6,7,10,11,13,15,18].includes(pipes)){
        const n=[64,67,69,74,76,79,81,83,86][[1,4,6,7,10,11,13,15,18].indexOf(pipes)]
        music(t+.151,n,.118,p,false)
        rush(t+.069,.366,.087,p,790,3844,.31,.57,.61)
      }
    }else if(name==='bell'){
      const n=[64,67,71,74,79][k], m=t<62?.88:1
      play(wood,t,1.24,.125*m,p,.28)
      play(pin,t+.004,.88,.069*m,p,.36)
      play(glass,t+.006,key(n)/key(71),(.349+k*.014)*m,p,.54)
      play(celesta,t+.012,key(n)/key(64),.058*m,p*.72,.74)
      if(t>63)felt(t+.021,n-12,.091,-p*.41)
    }else if(name==='solve'){
      const ids=[[71,76,79,86],[72,76,79,83],[74,78,81,88],[71,74,79,88]]
      const time=t+(k===3?.18:.05)
      rush(time-1.32,1.39,.103,-.48,120,2056,.94,.64,.32)
      rush(time-.075,.98,.192,.27,75,637,.122,.46,.78)
      latch(time+.04,-.31,.89,.74)
      latch(time+.16,.34,.71,.69)
      impact(time+.142,[.39,.348,.426,.365][k],[28,24,26,31][k],1.01)
      sparkle(time+.243,ids[k],.119,.26)
      play(bells,time+.287,key(ids[k][0])/key(76),.141,.26,.79)
    }else if(name==='hour'){
      const n={11:62,8:64,6:66,3:71}[k]
      latch(t,p,.94,.77)
      play(bells,t+.031,key(n)/key(64),.246,p,.63)
      play(glass,t+.052,key(n)/key(59),.217,p,.72)
      if(k!==3)impact(t+.079,.238,{11:26,8:24,6:35}[k],.61,-p*.3)
    }else if(name==='open'){
      rush(t-2.22,1.74,.146,.56,126,2440,.92,.55,.28)
      gears(t+.053,.309,1.04,-.27,.71,9)
      latch(t+.332,.27,1.13,.5)
      impact(t+.44,.573,28,1.39)
      play(bells,t+.46,.5,.21,.26,.73)
      rush(t+.117,2.57,.336,.57,54,531,.213,.52,.61)
      rush(t+.362,2.51,.177,-.51,113,3626,.43,.59,.61)
      for(let j=0;j<17;j++){
        let u=j/16
        play(steel,t+.48+1.58*(u*.65+.35*u*u),.51-.21*u,.099-.043*u,.4-u*.7,.66)
      }
      sparkle(t+.852,[64,71,76,79,83,86,90,91],.133,.201)
      impact(t+2.618,.292,24,1.13)
      sparkle(t+2.691,[72,76,79,83,88,91],.149,.154)
      rush(t+1.76,2.19,.149,-.5,180,5144,.492,.7,.73)
    }else if(name==='wings'){
      for(let j=0;j<32;j++){
        let u=j/32, wing=t+.232*j+.037*sin(j*2.55), v=(1-u*.86)*(j%2?.74:1)
        rush(wing,.228,.122*v,j%2?.69:-.69,490,2520,.273,.62,.47)
        play(pin,wing+.036,rnd2(.8,1.36),v*.046,.39*sin(j),.77)
      }
      impact(86.566,.325,31,1.05)
      sparkle(86.63,[79,83,86,91,95],.216,.168)
      sparkle(88.56,[69,74,78,81,86,90],.163,.157)
      sparkle(90.99,[67,74,79],.159,.171)
      // Glints spun off the wings thin out before the last notes on the comb.
      for(let j=0;j<38;j++){
        let a=rnd(),n=[79,83,86,91,95,98][Math.floor(rnd()*6)]
        play(glass,85.7+a*6.62,key(n)/key(71),(.027+rnd()*.052)*(1-.61*a),sgn()*.86,1.11)
      }
    }
  }
}

function tension(){
  // Reversed sympathetic chimes pull into the title and four lock releases.
  const reversed=celesta.slice().reverse()
  for(const [t,k,v] of [[3.53,79,.089],[8.51,76,.066],[23.5,83,.079],[34.49,79,.072],[54.48,81,.081],[68.01,79,.043],[81.41,83,.113],[86.49,86,.103],[91,83,.089]]){
    let s=key(k)/key(76)
    play(reversed,t-4.4/s,s,v,-.41,.88)
    play(reversed,t-4.4/(s*.751)-.117,s*.751,v*.55,.42,.92)
  }
  for(const [t,d,v] of [[20.58,2.51,.071],[50.56,3.51,.078],[77.23,4.01,.105],[89.17,1.46,.058]]){
    // Mallets alternate on the drum skins under the accelerating strings.
    for(let j=0;j<d*10;j++) {
      const u=j/(d*10), side=j%2===0?1:-1
      const time=t+d*(1.42*u-.42*u*u)+rnd2(-.006,.006)
      play(drum,time,1.06+.08*side+rnd2(-.046,.046),v*u*u*rnd2(.61,1),.35*side,.8)
    }
    rush(t,d,v*.59,.72,510,6970,.91,.71,.87)
  }
}

// A predelayed, diffused chamber. The feedback matrix is an orthogonal
// Householder reflection, with longer decay near the bottom of the room.
function diffuse(x,delay,feedback){
  let mem=arr(delay)
  for(let i=0,k=0;i<len;i++){
    let v=mem[k]-feedback*x[i]
    mem[k]=x[i]+feedback*v;x[i]=v
    if(++k===delay)k=0
  }
}
function reverb(){
  diffuse(A,331,.59);diffuse(A,537,.63);diffuse(A,863,.61);diffuse(A,1259,.49)
  diffuse(B,347,.61);diffuse(B,497,.58);diffuse(B,887,.64);diffuse(B,1283,.52)
  let sizes=[1663,2029,2243,2539,2789,3119,3529,4019]
  let buffers=sizes.map(arr), q=arr(8), f=arr(8), head=new Int32Array(8)
  let scales=Float32Array.from(sizes,n=>pow(.001,n/(rate*3.36)))
  let a=0,b=0,h1=0,h2=0
  for(let i=0;i<len;i++){
    h1+=.013*(A[i]-h1); h2+=.013*(B[i]-h2)
    a+=.63*(A[i]-h1-a); b+=.63*(B[i]-h2-b)
    let sum=0
    for(let j=0;j<8;j++){
      const out=buffers[j][head[j]]
      q[j]=out
      f[j]+=.48*(out-f[j])
      sum+=f[j]
    }
    sum*=.25
    for(let j=0;j<8;j++){
      let y=(j&1?b:a)*(j&4?-.52:.52)
      buffers[j][head[j]]=y+scales[j]*(sum-f[j])
      if(++head[j]===sizes[j])head[j]=0
    }
    A[i]=.274*(q[0]+q[2]-q[3]-q[4]+q[5]+q[7])
    B[i]=.274*(q[1]-q[2]+q[3]+q[5]-q[6]-q[7])
  }
  diffuse(A,179,.61);diffuse(A,431,.55)
  diffuse(B,193,.61);diffuse(B,419,.56)
  for(let i=0;i<len;i++){L[i]+=A[i];R[i]+=B[i]}
}

function master(){
  const trim=lin(Number(process.argv[2]||5.1))
  const dynamics=[[0,.94],[1.44,.85],[3.5,1],[5,.84],[8,.78],[8.56,.96],[10,.84],[17,.87],[20,.89],[23.5,1.06],
    [26,.85],[31,.88],[34.5,1.04],[37,.89],[43,.91],[48,.98],[54.5,1.07],[57.5,.77],[62.6,.71],[66.6,.83],[68.3,1.06],
    [71,.9],[75,1],[79,1.08],[81.33,1.12],[81.6,.61],[82.07,1.13],[82.47,1.25],[86.6,1.24],[90,1.16],[91.23,1.11],[93.8,.89],[96,.74]]
  let j=1
  let x=0,y=0,energy=0,short=0, rms=0, max=0
  for(let i=0;i<len;i++){
    x+=.00204*(L[i]-x);y+=.00204*(R[i]-y)
    const fade=smooth(i/(.217*rate))*smooth((len-i)/(.989*rate))
    const t=i/rate
    if(t>dynamics[j][0])j++
    const pre=dynamics[j-1],post=dynamics[j]
    const f=smooth((t-pre[0])/(post[0]-pre[0])), v=pre[1]+(post[1]-pre[1])*f
    const side=(L[i]-x-R[i]+y)*.142
    const l=(L[i]-x+side)*fade, r=(R[i]-y-side)*fade
    const e=.5*(l*l+r*r)
    energy+=.00031*(e-energy)
    short+=(energy>short?.0013:.00013)*(energy-short)
    const g=v*trim*pow(1+short/.008,-.212)
    L[i]=l*g;R[i]=r*g
    A[i]=Math.max(Math.abs(L[i]),Math.abs(R[i]))
    max=Math.max(max,A[i]); rms+=e/len
  }
  console.log('Unmastered stereo RMS',10*Math.log10(rms),'Pre-limiter peak',20*Math.log10(max))
  // Look ahead 4 ms in overlapping 2 ms windows, with a slower release.
  const block=96
  let peak=0, p1=0, p2=0, p3=0
  for(let i=len-block;i>=0;i-=block){
    let p=0
    for(let j=i;j<i+block;j++)p=Math.max(p,A[j])
    A.fill(Math.max(p,p1,p2,p3),i,i+block)
    p3=p2;p2=p1;p1=p
  }
  const samples=Buffer.alloc(44+len*6)
  samples.write('RIFF'); samples.writeUInt32LE(samples.length-8,4)
  samples.write('WAVEfmt ',8);samples.writeUInt32LE(16,16)
  samples.writeUInt16LE(1,20);samples.writeUInt16LE(2,22)
  samples.writeUInt32LE(rate,24);samples.writeUInt32LE(rate*6,28)
  samples.writeUInt16LE(6,32);samples.writeUInt16LE(24,34)
  samples.write('data',36);samples.writeUInt32LE(len*6,40)
  let gain=1, floor=1, ll=0,rr=0,lr=0
  for(let i=0;i<len;i++){
    const g=Math.min(1,.826/Math.max(.001,A[i]))
    gain+=(g<gain?.029:.00027)*(g-gain)
    floor=Math.min(floor,gain)
    let l=L[i]*gain,r=R[i]*gain
    if(!Number.isFinite(l+r))throw Error('Non-finite audio at '+i/rate)
    ll+=l*l;rr+=r*r;lr+=l*r
    peak=Math.max(peak,Math.abs(l),Math.abs(r))
    samples.writeIntLE(Math.round(l*8388607+rnd()-rnd()),44+i*6,3)
    samples.writeIntLE(Math.round(r*8388607+rnd()-rnd()),47+i*6,3)
  }
  console.log('L/R RMS',10*Math.log10(ll/len),10*Math.log10(rr/len),'Correlation',lr/sqrt(ll*rr),'Peak dB',20*Math.log10(peak),'Max reduction dB',20*Math.log10(floor))
  fs.writeFileSync(__dirname+'/film.wav',samples)
}
console.time('render')
orchestra()
melody()
console.timeLog('render','orchestra')
emitters()
tension()
console.timeLog('render',cues.length+' picture cues')
reverb()
master()
console.timeEnd('render')
