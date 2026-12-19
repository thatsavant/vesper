import * as T from 'three'
import {stage} from './lens'
import {assemble,half} from './case'
import {makeMagic} from './magic'
import {edition,move,hours,numerals,icons,names,song} from './logic'
import {depths,sockets} from './locks'
import cues from './cues.json'
const {PI,sin,cos}=Math,rad=PI/180
const sat=x=>Math.max(0,Math.min(1,x)),smooth=x=>(x=sat(x),x*x*(3-2*x)), lerp=(a,b,f)=>a+(b-a)*f
// The camera is always anchored in the local coordinates of the actual moving mechanism.
// Seconds, horizontal angle, elevation, range, subject xyz, roll, iris, film shift, focus bias
const shots=[]
function shot(face,...data){
 const frames=data.map(([time,yaw,pitch,dist,x=0,y=0,z=0,bank=0,ap=11,shift=0,bias=0])=>[time,yaw,pitch,dist,x,y,z,bank,ap,shift,bias])
 shots.push({face,frames})
}
shot(0,[0,38,21,1.25,-1.38,-.2,.21,-12,29,0,-.41],[1.66,22,9,1.89,-1.17,-.03,.22,-4,26],[3.5,9,3,2.69,-.6,.07,.24,1,19])
shot(-1,[3.5,55,26,13.75,0,1.48,0,0,8,-.142,-2.3],[6.5,32,18,12.77,0,1.47,0,0,8,-.146,-2.1],[7.37,25,16,12.14,0,1.51,0,0,7,-.132,-2.1],[8.6,7,7,7.42,.24,1.311,0,0,7,0,-1.97])
shot(0,[8.6,7,7,5.45,0,.03,.19,0,7],[10.9,-6,1,4.73,0,0,.23,0,9],[12.72,-16,6,4.54,0,.051,.21,-3,13])
shot(0,[12.72,-40,10,1.8,.34,.774,.214,-12,17],[14.87,-16,18,2.54,-.058,.588,.236,-3,19])
shot(0,[14.87,15,17,3.67,-.052,.081,.23,1,12],[17.37,1,4,4.3,0,.04,.23,0,7],[18.9,-8,-2,4.73,0,0,.23,0,8])
shot(0,[18.9,-21,-13,2.58,.33,-.054,.245,-7,15],[20.14,-14,-1,2.93,.13,-.019,.276,-3,12],[21.55,-7,4,3.51,.04,.03,.222,0,10],[23.5,2,3,4.92,0,.06,.23,0,9],[24.9,7,2,5.56,0,.039,.205,.5,8])
shot(-1,[24.9,7,2,7.53,.242,1.49,0,.5,8,0,-1.97],[25.66,42,21,11.62,0,1.64,0,2,8,0,-2.8],[26.66,83,9,8.5,0,1.52,0,0,6,0,-2.54],[29.04,99,.5,7.07,0,1.52,0,0,9,0,-2.57])
shot(1,[29.04,34,18,2.87,.435,.269,.214,-4,17],[30.12,29,12,2.65,.33,.128,.216,-1,16],[31.42,18,-7,2.43,-.255,-.323,.215,3,16],[32.24,13,-8,2.56,-.35,-.339,.215,2,15])
shot(1,[32.24,-13,1,4.55,-.129,.005,.224,0,8],[34.4,-2,3,4.61,0,0,.24,0,8],[36.3,6,7,5.1,0,0,.215,0,8])
shot(-1,[36.3,96,7,7.6,.261,1.213,0,0,8,0,-2.5],[36.99,135,12,11.28,0,1.48,0,-3,7,0,-2.63],[37.93,174,3,8.68,0,1.52,0,0,7,0,-2.03],[39.32,181,1,7.3,0,1.535,0,0,7,0,-1.982])
shot(2,[39.32,24,17,2.78,-1.15,.265,.197,-3,17],[40.64,20,9,2.62,-1.061,.302,.215,-1.5,16],[42.87,4,2,2.56,-.65,.384,.205,0,10])
shot(2,[42.87,-13,8,4.67,-.08,.03,.186,0,10],[44.94,-9,2,4.32,-.05,-.027,.18,0,10],[47.45,6,-6,4.17,.028,-.034,.195,1,9],[48.85,12,-9,4.35,.11,.01,.188,1,9])
shot(2,[48.85,-25,19,3.78,.603,.217,.188,-3,14],[50.99,-14,14,3.31,.792,.289,.179,-1,13],[52.66,0,8,3.43,.986,.233,.19,0,10],[53.56,3,3,4.38,.71,.128,.174,0,8],[54.56,5,2,5.78,.04,.013,.169,0,7],[56.36,9,5,6.28,0,0,.17,0,7])
shot(-1,[56.36,189,5,8.214,.305,1.351,0,0,7,0,-1.934],[57.19,239,19,11.57,0,1.62,0,2,7,0,-2.77],[58.27,267,2,7.55,0,1.53,0,0,7,0,-2.5],[61.68,273,1,6.94,0,1.52,0,0,6,0,-2.54],[63,279,3,6.92,0,1.511,0,0,7,0,-2.55])
shot(3,[63,24,-7,2.86,-.602,-.19,.195,-4,16],[63.9,19,-4,3.26,-.396,-.165,.209,-3,15],[64.87,9,5,3.63,-.006,-.092,.21,0,10],[66.31,-8,4,4.01,.137,-.023,.207,0,9],[68,-6,1,4.36,0,.015,.197,0,8],[70,5,10,5.47,0,.034,.195,0,7])
shot(-1,[70,275,10,7.97,.216,1.121,0,0,7,0,-2.50],[71.23,308,36,12.63,0,1.85,0,1,6,0,-2.825],[72.39,341,68,11.02,0,2.42,0,0,7,0,-1.38],[74.35,360,89.94,9.44,0,3.07,0,0,6,0,-.5],[75.1,360,89.94,9.08,0,3.14,0,0,6,0,-.46])
shot(4,[75.1,11,62,3.36,-.558,.442,.135,-7,16],[76.1,5,70,3.47,-.573,.293,.145,-2,14],[77.29,-4,76,3.44,-.597,-.307,.158,1,15],[78.21,-8,74,3.61,-.397,-.465,.152,1,14],[79.17,-5,72,3.96,-.027,-.449,.158,0,12],[80.33,-2,84,5.41,.014,-.016,.154,0,9])
shot(4,[80.33,-2,84,5.41,.014,-.016,.154,0,9],[82,-1,89,6.24,0,0,.16,0,7],[82.49,2,89.9,6.94,0,0,.156,0,7])
shot(-1,[82.49,31,23,12.1,0,1.93,0,-1,7,0,-2.35],[83.2,27,19,13.68,0,2.23,0,0,6,0,-1.95],[84.78,13,12,15.29,0,2.91,0,0,6,0,-.84],[85.86,2,8,14.81,0,2.91,0,0,7,0,-.75])
shot(-1,[85.86,-17,4,7.91,0,4.19,.32,0,16,0,-.22],[87.08,-9,2,6.09,0,4.45,.32,0,24,0,-.14],[88.74,6,-1,5.67,0,4.44,.32,0,26,0,-.23],[90.17,14,-4,6.82,0,4.42,.32,0,20,0,-.23])
shot(-1,[90.17,23,10,14.69,0,2.91,0,0,7,-.066,-.68],[92.51,13,9,16.07,0,2.84,0,0,7,-.139,-.86],[96,4,7,16.7,0,2.82,0,0,7,-.157,-.8])
function track(t){
 let {face,frames:a}=shots.filter(s=>s.frames[0][0]<=t).at(-1)||shots[0]
 let i=0;while(i+2<a.length&&t>a[i+1][0])i++
 let b=a[i],c=a[i+1],p=a[i-1]||b,d=a[i+2]||c,L=c[0]-b[0],u=sat((t-b[0])/L)
 const z=b.map((v,j)=>{
 let m=(c[j]-p[j])/(c[0]-p[0]),n=(d[j]-b[j])/(d[0]-b[0])
 if((c[j]-v)*(v-p[j])<=0&&i>0)m=0
 if((d[j]-c[j])*(c[j]-v)<=0&&i+2<a.length)n=0
 return lerp(v,c[j],smooth(u))+L*u*(1-u)*((1-u)*m-u*n)
 })
 return [face,...z.slice(1)]
}
const canvas=document.getElementById('world'),ctx=document.createElement('canvas')
ctx.width=innerWidth;ctx.height=innerHeight
let g=ctx.getContext('2d',{alpha:false}),scale=innerHeight/1080,w=innerWidth/scale,h=1080
function letter(text,x,y,size,space,color='#ffe3ac',font='Cinzel'){
 g.fillStyle=color;g.font=size+'px '+font;g.textAlign='center';g.textBaseline='middle'
 let full=Array.from(text).reduce((s,c)=>s+g.measureText(c).width+space,0)-space
 x-=full/2
 for(let c of text){let adv=g.measureText(c).width;g.fillText(c,x+adv/2,y);x+=space+adv}
}
function emblem(i,x,y,s=1){
 g.save();g.translate(x,y);g.rotate(Math.PI/4);g.strokeStyle='#f1bf75';g.lineWidth=1.5;g.strokeRect(-25*s,-25*s,50*s,50*s);g.rotate(-Math.PI/4);g.scale(s,s);g.translate(-16,-16);g.stroke(new Path2D(icons[i]));g.restore()
}
function graphics(t){
 g.drawImage(canvas,0,0);g.save();g.scale(scale,scale)
 function fade(a,b,time=.62){return smooth((t-a)/time)*smooth((b-t)/time)}
 function block(op,fn){if(op<.001)return;g.save();g.globalAlpha=op;g.shadowColor='#05020d';g.shadowBlur=14*scale;fn();g.restore()}
 const title=(text,ratio=.236)=>{
 let x=w*ratio,y=516,r=g.createRadialGradient(x,y,0,x,y,622);r.addColorStop(0,'#08030ff7');r.addColorStop(1,'#08030f00')
 g.fillStyle=r;g.fillRect(0,0,w,h)
 letter('V E S P E R',x,y,96,3);letter(text,x,y+86,25,7,'#fff4dd')
 g.beginPath();g.strokeStyle='#dfa965';g.lineWidth=1.4;g.moveTo(x-121,y-103);g.lineTo(x-32,y-103);g.moveTo(x+121,y-103);g.lineTo(x+32,y-103);g.stroke()
 letter('✧',x,y-105,44,0,'#edc786','Georgia')
 }
 block(fade(3.67,7.78,.72),()=>title('THE CLOCKWORK VAULT'))
 block(fade(91.18,95.38,.87),()=>title('THE CLOCKWORK VAULT'))
 for(let [i,[a,b]] of [[8.73,12.4],[26.35,28.98],[37.45,40.26],[57.86,61.8],[72.09,75.09]].entries()){
   block(fade(a,b,.43),()=>{
   let r=g.createRadialGradient(170,1020,6,170,1020,495);r.addColorStop(0,'#08040ef8');r.addColorStop(1,'#08040e00');g.fillStyle=r;g.fillRect(0,400,780,680)
   emblem(i,102,977,1.2);g.font='39px Cinzel';g.fillStyle='#fff0cf';g.textAlign='left';g.fillText(names[i],173,988)
   })
 }
 for(let [i,a] of [23.62,34.6,54.61,68.1].entries()){
  block(fade(a,a+1.59,.33),()=>{
   let r=g.createRadialGradient(141,952,0,141,952,362);r.addColorStop(0,'#0b0512fa');r.addColorStop(1,'#150a1900');g.fillStyle=r;g.fillRect(0,540,610,540)
   emblem(i,107,968,1.4);letter(numerals[hours[i]-1],233,972,59,3)
  })
 }
 block(fade(72.56,75.05,.49),()=>{
  for(let i=0;i<4;i++){const x=w-433+i*103;emblem(i,x,897);letter(numerals[hours[i]-1],x,967,32,2)}
 })
 g.restore()
 let a=1-smooth(t/.88)*smooth((96-t)/1.48)
 if(a>0){g.fillStyle='rgba(2,0,5,'+a+')';g.fillRect(0,0,innerWidth,innerHeight)}
}
