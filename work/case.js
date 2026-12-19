import * as T from 'three'
import {PI,tau,group,part,box,bead,ring,disk,art,lathe,cog,curl,gem,flower,shape,screw,repeat,wire,batch,light,gold,bronze,dark,purple,blue,copper,shadow,neon,lit,matSet} from './smith'
import {makeMoth} from './moth'
import {mechanisms} from './locks'
const signs=[-1,1]
const W=4.56,D=3.56
export const half=[D/2,W/2,D/2,W/2,0]
function damask(){
 const tex=art(512,512,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#180e22');g.addColorStop(.5,'#431459');g.addColorStop(1,'#180e22')
  c.fillStyle=g;c.fillRect(0,0,w,h);c.translate(256,256)
  c.strokeStyle='#7c4a77';c.lineWidth=2
  for(let j=0;j<4;j++){
   c.rotate(PI/2)
   for(let i=0;i<9;i++){c.beginPath();c.moveTo(0,-251);c.bezierCurveTo(18+i*10,-125,117,-84-i*12,253,0);c.stroke()}
   c.save();c.translate(154,-154)
   for(let i=0;i<16;i++){c.rotate(PI/8);c.strokeStyle=i%2?'#874367':'#bd7f78';c.beginPath();c.ellipse(46,0,48,9,0,0,tau);c.stroke()}
   c.restore()
   for(let s of signs){
    c.save();c.scale(s,1)
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(124,-43,98,-132,50,-122);c.bezierCurveTo(7,-116,25,-59,51,-80);c.bezierCurveTo(75,-110,33,-108,44,-90)
    c.strokeStyle='#160e1c';c.lineWidth=17;c.stroke();c.strokeStyle='#8c5566';c.lineWidth=9;c.stroke();c.strokeStyle='#e09a79';c.lineWidth=2;c.stroke()
    c.restore()
   }
  }
 })
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(4,3)
 return new T.MeshStandardMaterial({map:tex,roughness:.32,metalness:.72,bumpMap:tex,bumpScale:.04})
}
function column(root,x,z){
 let a=group(root,x,0,z)
 lathe(a,bronze,0,0,0,[0,0,.14,0,.19,.065,.207,.13,.185,.18,.124,.22,.2,.28,.206,.36,.201,.438,.16,.485,.13,.55,.122,.71,.101,1.7,.129,2.29,.163,2.38,.195,2.42,.187,2.62,.172,2.68,0,2.68],32)
 lathe(a,dark,0,0,0,[.145,.5,.15,.72,.131,.83,.119,1.53,.135,2.22,.15,2.4],24)
 for(const [y,r,k] of [[.062,.189,.015],[.14,.197,.024],[.228,.162,.024],[.27,.201,.021],[.39,.207,.028],[.48,.172,.038],[.56,.161,.022],[.66,.144,.017],[.74,.143,.017],[2.27,.15,.015],[2.32,.162,.017],[2.37,.183,.022],[2.451,.209,.045],[2.564,.204,.023],[2.64,.19,.029]]){
 ring(a,k>.018?gold:light,0,y,0,r,k,32).rotation.x=PI/2
 }
 repeat(9,(s,c,t)=>{
  let b=group(a);b.rotation.y=t
  bead(b,gold,0,1.51,.123,.026,.78,.02)
  bead(b,light,0,.735,.14,.03,.073,.027)
  bead(b,gold,0,2.254,.14,.039,.094,.026)
  bead(b,light,0,.34,.205,.033,.051,.026)
 })
 const b=group(a);b.rotation.y=Math.atan2(x/2.13,z/1.63)
 for(let m of signs){
  wire(b,gold,[[0,.648,.159],[m*.085,.94,.163],[m*.096,1.43,.132],[m*.085,1.99,.158],[0,2.34,.16]],.026)
  wire(b,light,[[0,.79,.174],[m*.058,1.39,.17],[0,1.74,.166]],.012)
 }
 bead(b,gold,0,1.54,.16,.056,.385,.052)
 bead(b,bronze,0,1.49,.203,.031,.276,.026)
 gem(b,0,1.5,.226,.046,0x9b00ff,.75,1.75)
}
function clasp(parent,x,z){
 const a=group(parent,x,0,z)
 lathe(a,gold,0,0,0,[.01,2.698,.196,2.698,.23,2.755,.221,3.08,.175,3.263,.138,3.325,.12,3.39,.01,3.39],32)
 for(let [y,r,k,m] of [[2.735,.221,.026,light],[2.778,.233,.014,bronze],[2.83,.228,.021,gold],[3.29,.17,.019,light],[3.367,.129,.023,gold]])
 ring(a,m,0,y,0,r,k,36).rotation.x=PI/2
 bead(a,gold,0,3.39,0,.115,.093,.115)
 let b=group(a);b.rotation.y=Math.atan2(x/2.13,z/1.63)
 for(let s of signs){
  wire(b,light,[[0,2.75,.23],[s*.144,2.865,.2],[s*.187,3.06,.158],[s*.14,3.251,.144],[0,3.369,.116]],.035)
  wire(b,bronze,[[0,2.78,.228],[s*.112,2.91,.226],[s*.156,3.071,.179],[s*.135,3.198,.143],[0,3.315,.134]],.015)
 }
 bead(b,gold,0,3.052,.182,.143,.188,.127)
 ring(b,light,0,3.013,.28,.09,.017).scale.y=1.26
 screw(b,0,3.014,.317,.054)
}
function plaque(a,w){
 for(let s of signs){
  for(let t of signs){
   let q=group(a,s*(w/2-.314),t*.93,.021)
   // scrolls grow inward from the corners
   q.rotation.z=(s>0?PI:0)
   let side=s*t
   let pts=[[.0,0],[.55,0],[.51,.074],[.247,.151],[.157,.237],[.098,.452],[0,.54]].map(([x,y])=>[x,y*side])
   shape(q,bronze,pts,0,.035,.018)
   wire(q,light,pts.slice(1).map(([x,y])=>[x,y,.045]),.014)
   screw(q,.082,side*.087,.051,.051)
   let curl1=curl(q,.113,.09*side,.045,.47,.07*side,gold);if(side<0)curl1.scale.y*=-1
   bead(q,light,.452,.051*side,.039,.126,.026,.015)
  }
 }
}
function lidStrap(a,x,sign){
 let path=[[x,2.787,.024],[x,2.93,.096],[x,3.122,.064],[x,3.28,-.022],[x,3.366,-.16],[x,3.388,-.39],[x,3.366,-.54]]
 wire(a,bronze,path,.121,26,12)
 for(let d of [-.087,0,.087])wire(a,d?light:gold,path.map(([x,y,z],i)=>[x+d,y+(i>=4?.059:.013),z+(i<=3?.059:0)]),d?.029:.075,26,10)
 for(let y of [2.884,3.143])screw(a,x,y,.212,.054)
 let c=curl(a,x-sign*.044,2.854,.104,.31,.1,gold);c.scale.x*=-sign
}
export function assemble(scene,state){
 const root=group(scene),shell=group(root),pivot=group(root,0,2.694,-D/2+.04),lid=group(pivot,0,-2.694,D/2-.04)
 const velvet=damask()
 for(let [y,h,w,d,r,m] of [[.29,.16,W-.08,D-.08,.072,bronze],[.363,.135,W+.026,D+.026,.06,gold],[.435,.04,W-.05,D-.05,.018,dark],[.474,.056,W-.026,D-.026,.026,light],[.512,.048,W-.1,D-.1,.02,bronze],[2.527,.062,W-.04,D-.04,.026,gold],[2.609,.11,W+.01,D+.01,.043,bronze],[2.67,.032,W,D,.015,light]]){
  if(y<1)box(shell,m,0,y,0,w,h,d,r)
  else for(let s of signs){box(shell,m,0,y,s*(d/2-.09),w,h,.18,r);box(shell,m,s*(w/2-.09),y,0,.18,h,d-.23,r)}
 }
 box(shell,dark,0,.507,0,4.32,.11,3.31,.04)
 for(let s of signs)for(let t of signs){column(shell,s*2.13,t*1.63);clasp(lid,s*2.13,t*1.63)}
 for(let [y,h,w,d,r,m] of [[2.732,.078,W,D,.032,gold],[2.878,.254,W-.035,D-.035,.09,blue],[3.027,.568,W-.059,D-.059,.26,velvet],[2.81,.044,W+.008,D+.008,.021,light],[2.858,.041,W-.001,D-.001,.017,bronze],[3.237,.115,W-.235,D-.235,.052,gold],[3.286,.074,W-.29,D-.29,.033,dark],[3.321,.057,W-.354,D-.354,.025,light],[3.349,.035,W-.432,D-.432,.016,velvet]]){
 box(lid,m,0,y,0,w,h,d,r)
 }
 let faces=[],jewels=[],strips=[]
 for(let i=0;i<4;i++){
  let w=i%2?D:W
  let edge=group(shell);edge.rotation.y=-PI*i/2
  const face=group(edge,0,1.52,half[i])
  box(face,dark,0,0,-.13,w-.284,2.15,.203,.07)
  box(face,velvet,0,0,-.035,w-.42,1.982,.061,.024)
  for(let s of signs){
    box(face,gold,s*(w/2-.272),0,.006,.068,2.02,.065,.027)
    box(face,bronze,s*(w/2-.337),0,.012,.022,1.931,.026,.01)
    box(face,light,0,s*.962,.015,w-.5,.028,.026)
    box(face,bronze,0,s*.929,.008,w-.52,.027,.027)
    for(let k=-3;k<=3;k++)screw(face,k*(w-.92)/7,s*1.074,.018,.03)
  }
  plaque(face,w)
  const cp=group(lid);cp.rotation.y=edge.rotation.y
  const rail=group(cp,0,0,half[i])
  for(let a of [-1,1]){
   lidStrap(rail,a*(w/2-.275),a)
   let u=group(rail,a*.198,2.91,.044),sw=curl(u,0,0,0,.309,-.07,gold);sw.scale.x*=a
   for(let k=0;k<(i%2?2:3);k++){
    let b=curl(rail,a*(.585+k*.364),2.934,.028,.316,-.07*a,copper);b.scale.x*=a
   }
   flower(rail,a*(w/2-.58),2.958,.087,.09)
   screw(rail,a*(w/2-.69),2.809,.012,.039)
  }
  box(rail,bronze,0,3.118,-.017,w-.65,.141,.097,.044)
  let tube=lit(0xbe0fff,1.86);strips.push(tube);box(rail,tube,0,3.13,.026,w-.68,.055,.033,.016)
  for(let u of [-1,1])box(rail,light,0,3.126+u*.052,.04,w-.681,.024,.031)
  for(let a of signs){
   wire(rail,gold,[[a*.56,3.077,.12],[a*.284,3.1,.115],[a*.196,3.186,.11],[a*.144,3.285,-.028],[a*.067,3.39,-.173]],.031)
   wire(rail,light,[[a*.38,2.81,.03],[a*.219,2.826,.102],[a*.128,2.745,.147],[0,2.617,.175]],.026)
  }
  let b=group(rail,0,2.94,.13)
  shape(b,gold,[[0,-.334],[.176,-.066],[.184,.138],[.094,.264],[0,.324],[-.094,.264],[-.184,.138],[-.176,-.066]],-.044,.052,.02)
  jewels.push(gem(b,0,0,.056,.113,0xb000ff,1,1.49))
  for(let a of signs)bead(b,light,0,.248*a,.042,.031)
  faces.push(group(root,0,1.52,0,true))
  faces[i].rotation.y=edge.rotation.y;faces[i].translateZ(half[i])
 }
 // inner face of the hinged lid
 let inset=group(lid,0,2.682,0);inset.rotation.x=PI/2
 box(inset,velvet,0,0,-.012,4.21,3.213,.058,.028)
 for(let k of [1.07,1.12,1.335])ring(inset,k>1.1?gold:light,0,0,.016,k,.016)
 repeat(24,(s,c,t,i)=>{
  let a=group(inset);a.rotation.z=-t
  bead(a,i%3?bronze:gold,0,1.215,.016,.055,.126,.021)
  bead(a,gold,0,0.74,.018,.036,.315,.012)
 })
 for(let s of signs)for(let t of signs)flower(inset,1.61*s,1.15*t,.057,.234)
 gem(inset,0,0,.016,.435,0x9114ff,1)
 let top=group(lid,0,3.37,0,true);top.rotation.x=-PI/2;faces.push(top)
 for(let s of signs)for(let t of signs){
  let p=group(top,s*1.91,t*1.395,.015);p.rotation.z=s>0?PI:0
  let b=curl(p,0,0,.02,.53,0,light);b.scale.y*=-s*t
  screw(p,0,0,.045,.055)
 }
 let ui=mechanisms(faces,state)
 shell.updateWorldMatrix(true,true);batch(shell)
 lid.updateWorldMatrix(true,true);batch(lid)
 faces.slice(0,4).forEach(f=>{f.updateWorldMatrix(true,true);batch(f)})
 root.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial){o.castShadow=o.receiveShadow=true}})
 const moth=makeMoth(T,matSet);root.add(moth.root);moth.root.visible=false
 let magic=new T.PointLight(0xc456ff,0,6,2);magic.position.set(0,3.31,.14);root.add(magic)
 const gleam=new T.PointLight(0xae0dff,2.5,3.45,2);gleam.position.set(.46,1.26,2.26);root.add(gleam)
 function update(t,dt,yaw,pitch,open,rise,hover){
   root.rotation.y=yaw
   for(let i=0;i<4;i++){
    let ang=yaw-i*PI/2
    faces[i].visible=Math.cos(ang)*Math.cos(pitch)>.082||open>.005
    let strip=strips[i];strip.emissive.set(state.solved[i]?0xf5841f:0xb300ff);strip.emissiveIntensity=.97+.27*Math.sin(2.2*t+i)+2.88*Math.pow(.5+.5*Math.cos(1.31*t-i*PI/2),8)+state.charge*1.96;let jl=jewels[i];jl.mat.uniforms.tint.value.set(state.solved[i]?0xff991c:0xbe11ff)
    jl.set((state.solved[i]?1.5:.85)+Math.sin(t*2+i)*.16+state.charge*.91)
   }
   ui.update(t,dt,hover)
   pivot.rotation.x=-open*1.835
   magic.intensity=open*(3+.42*Math.sin(2.2*t))
   gleam.position.x=.46+.25*Math.sin(.91*t);gleam.intensity=2.82+.62*Math.sin(t*1.7)+state.charge*2.71
   let b=moth.root
   b.visible=rise>0
   if(b.visible){
    b.position.set(.14*Math.sin(t*1.23)*rise,1.35+rise*3.13+.081*Math.sin(t*2.28),.38+.13*Math.sin(t*1.12))
    b.rotation.set(-.07+.105*Math.sin(t*2),.24*Math.sin(t*1.75)-Math.sin(yaw)*.31,.081*Math.sin(t*1.3))
    b.scale.setScalar(.34+.98*rise)
    moth.update(t,rise)
   }
 }
 return {root,faces,update}
}
