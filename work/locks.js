import * as T from 'three'
import {PI,tau,group,part,box,bead,ring,disk,art,cog,curl,gem,flower,shape,screw,repeat,wire,light,gold,bronze,dark,purple,blue,copper,shadow,neon,lit,clockFace} from './smith'
import {icons,numerals,pipes,conduit,order,song,hours} from './logic'
const signs=[-1,1],sin=Math.sin,cos=Math.cos
// Convex sapphire windows over the secondary wheels.
function crystal(p,x,y){
 let m=new T.ShaderMaterial({
 transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 uniforms:{sec:{value:0},phase:{value:x}},
 vertexShader:`varying vec2 uvp;varying vec3 eye,n;
 void main(){uvp=position.xy;vec4 w=modelViewMatrix*vec4(position,1.);eye=-w.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*w;}`,
 fragmentShader:`varying vec2 uvp;varying vec3 eye,n;uniform float sec,phase;
 void main(){vec2 p=uvp;float r=length(p);float a=atan(p.y,p.x);
 vec3 N=normalize(n);vec3 E=normalize(eye);
 vec3 ref=reflect(-E,N);
 float sweep=.5+.5*cos(2.*a+sec*1.5+phase);
 float neon=pow(max(0.,1.-abs(r-.74)*8.7),5.)*.53;
 float spiral=sin(5.*a+cos(42.*r+sec)*.12+sec*2.+18.*r);
 float arc=exp(-abs(r-.724+.049*spiral)*83.)*sweep;
 float flash=pow(max(0.,dot(ref,normalize(vec3(-.38,.72,.51)))),87.);
 float window=pow(max(0.,dot(ref,normalize(vec3(.33,.32,.894)))),26.);
 float rim=pow(1.-max(0.,dot(N,E)),2.);
 vec3 hue=vec3(.52,.002,1.19);
 vec3 c=hue*((neon+arc+.022+.154*r*r)*(.13+sweep*sweep)*(.71+.29*sin(sec*2.+phase))+.44*rim)+vec3(.84,.45,.95)*(.45*flash+.071*window);
 gl_FragColor=vec4(c,1.);}`
 })
 let j=bead(p,m,x,y,.114,.438,.438,.096,48);j.userData.dyn=true;j.renderOrder=3
 return m
}
function faceMat(tex,metal=.48){
 return new T.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:.014,roughness:.314,metalness:metal,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.31})
}
function engraving(id,ratio=.74){
 const top=id===3
 const tex=art(1024,1024,(c,w,h)=>{
  c.translate(512,512)
  let g=c.createRadialGradient(0,0,ratio*512,0,0,512)
  let ca=id===0||top
  g.addColorStop(0,ca?'#9b5227':'#250c22');g.addColorStop(.42,ca?'#ffe5ad':'#542465');g.addColorStop(.67,ca?'#fff0ca':'#2a123a');g.addColorStop(1,ca?'#ae642d':'#140621')
  c.fillStyle=g;c.fillRect(-512,-512,1024,1024)
  let ink=ca?'#311420':'#ffc074';c.strokeStyle=ink;c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*PI/30)
   c.lineWidth=i%5?2:4;c.beginPath();c.moveTo(0,-510);c.lineTo(0,i%5?-493:-483);c.stroke()
   if(i%5===0){
    if(id===0||top){
      if(top)c.rotate(-i*PI/30)
      c.font=(top?'bold 61px':'bold 55px')+' Georgia'
      let a=top?i*PI/30:0,r=256*(1+ratio)-4
      c.fillText(numerals[(11+i/5)%12],sin(a)*r,-cos(a)*r,146)
    }else{
     c.lineWidth=3
     let k=ratio*512+19
     c.beginPath();c.moveTo(0,-k);c.lineTo(29,-(481+k)/2);c.lineTo(0,-481);c.lineTo(-29,-(481+k)/2);c.closePath();c.stroke()
     c.beginPath();c.arc(0,-(481+k)/2,7,0,tau);c.fill()
    }
   }
   c.restore()
  }
  for(let n of [490,ratio*512+11]){c.beginPath();c.arc(0,0,n,0,tau);c.lineWidth=2;c.stroke()}
 })
 return faceMat(tex,.36)
}
function medallion(root,x,y,z,r,i,dots=0){
 let p=group(root,x,y,z)
 disk(p,bronze,0,0,0,r+.036,.065);disk(p,blue,0,0,.033,r,.031);ring(p,light,0,0,.043,r,.022)
 ring(p,copper,0,0,.045,r*.864,.008)
 let mat=faceMat(art(256,256,c=>{
  c.fillStyle='#1f0b2f';c.fillRect(0,0,256,256);c.translate(128,128);c.scale(5.7,5.7);c.translate(-16,-16)
  c.strokeStyle='#ffde91';c.lineWidth=1.65;c.lineJoin='round';c.stroke(new Path2D(icons[i]))
 }))
 clockFace(p,mat,.05,r*.854)
 for(let k=0;k<dots;k++)bead(p,light,(k-(dots-1)*.5)*.092,-r-.089,.025,.036)
 return mat
}
function pack(face,x,y,z,r,n,mat,spokes=6){
 disk(face,shadow,x,y,z-.051,r*.96,.024)
 ring(face,bronze,x,y,z-.038,r*1.005,.017)
 let a=cog(face,x,y,z,r,n,mat,spokes,true)
 screw(face,x,y,z+.055,r*.103)
 return a
}
export const sockets=[
 [{x:0,y:0,r:.955},{x:0,y:0,r:.682},{x:0,y:0,r:.461}],
 Array.from({length:5},(_,i)=>({x:.653*sin(tau*i/5),y:.653*cos(tau*i/5),r:.292})),
 Array.from({length:15},(_,i)=>({x:(i%5-2)*.59,y:(1-Math.floor(i/5))*.584,r:.29})),
 Array.from({length:5},(_,i)=>({x:(i-2)*.484,y:-.457,r:.21})),
 Array.from({length:12},(_,i)=>({x:.903*sin(tau*(i+1)/12),y:.903*cos(tau*(i+1)/12),r:.225}))]
export const depths=[.223,.196,.153,.162,.152]
export function pick(f,x,y){
 let a=sockets[f],r=Math.hypot(x,y)
 if(f===0)return r<.199||r>1.016?-1:r<.472?2:r<.695?1:0
 if(f===2)return a.findIndex(q=>Math.abs(q.x-x)<.295&&Math.abs(q.y-y)<.292)
 if(f===3)return a.findIndex(q=>Math.abs(q.x-x)<.235&&y>-.82&&y<.865)
 if(f===4)return r<.63||r>1.19?-1:(Math.round(Math.atan2(x,y)*12/tau)+11)%12
 return a.findIndex(q=>Math.hypot(q.x-x,q.y-y)<q.r)
}
export function mechanisms(fs,st){
 let updates=[],floats=[]
 function spin(f,a,speed){floats.push([f,a,speed])}
 function front(p){
  for(let side of signs){
   const a=pack(p,side*1.344,-side*.116,.11,.453,30,side>0?copper:gold,8)
   spin(0,a,.13*side)
   const b=pack(p,side*1.209,side*.526,.109,.246,16,gold,5)
   spin(0,b,-.243*side)
   const c=pack(p,side*1.026,-side*.597,.074,.216,17,copper)
   spin(0,c,-.188*side)
   const lens=crystal(p,side*1.344,-side*.116)
   updates.push(t=>lens.uniforms.sec.value=t+.13*st.drive)
   ring(p,bronze,side*1.344,-side*.116,.147,.44,.018)
   ring(p,gold,side*1.344,-side*.116,.143,.463,.01)
   repeat(18,(s,c,t,i)=>bead(p,i%3?bronze:light,side*1.344+.454*s,-side*.116+.454*c,.159,i%3?.012:.024))
   let u=group(p,side*1.344,-side*.116,.209)
   gem(u,0,0,0,.099,0xc207ff,1.64)
   ring(p,neon,side*1.344,-side*.116,.085,.312,.012)
   for(let sign of signs){
     let a=curl(p,side*1.54,.69*sign,.052,.422,PI*.91,light)
     a.scale.y*=sign;a.scale.x*=side
   }
   let q=group(p);q.scale.x=side
   for(let sideY of signs){
    disk(q,bronze,1.729,sideY*.416,.08,.087,.121)
    ring(q,light,1.729,sideY*.416,.141,.075,.011)
    screw(q,1.729,sideY*.416,.15,.046)
   }
   wire(q,gold,[[.28,-.89,.14],[.75,-.802,.15],[.975,-.434,.164],[1.33,-.27,.222],[1.72,-.416,.137]],.018)
   wire(q,copper,[[.28,.89,.14],[.75,.802,.15],[.975,.434,.164],[1.33,.27,.222],[1.72,.416,.137]],.023)
  }
  disk(p,dark,0,0,.091,1.014,.148)
  ring(p,bronze,0,0,.135,.999,.047)
  ring(p,light,0,0,.165,.985,.022)
  repeat(60,(s,c,a,i)=>bead(p,i%5?gold:light,s*1.014,c*1.014,.168,i%5?.016:.033))
  for(let i=0;i<3;i++){
    let outer=[.948,.674,.45][i],inner=[.709,.489,.256][i],z=.174+i*.039
    let a=group(p,0,0,z,true)
    let m=engraving(i,inner/outer)
    clockFace(a,m,0,outer,inner)
    ring(a,gold,0,0,-.002,outer,.025)
    ring(a,light,0,0,.004,inner,.017)
    ring(a,bronze,0,0,.006,outer-.009,.007)
    const j=gem(a,0,(outer+inner)/2,.026,i===0?.086:.066,0xbe04ff,2.7)
    for(let s of signs)bead(a,light,s*.114,(outer+inner)/2,.022,.023)
    let ang=a.rotation.z=-st.dials[i]*PI/6
    updates.push((t,dt,h)=>{
     ang+=(-st.dials[i]*PI/6-ang)*(1-Math.exp(-dt*16));a.rotation.z=ang
     m.emissiveIntensity=h===i?1.2:i===0?.26:.51
     j.mat.uniforms.tint.value.set(st.dials[i]%12===0?0xff8c08:0xb509ff)
     j.set(1.8+.57*sin(t*3+i))
    })
  }
  shape(p,light,[[0,.915],[-.078,1.061],[.078,1.061]],.279,.017,.005)
  bead(p,gold,0,1.052,.298,.044)
  ring(p,gold,0,0,.247,.222,.03)
  let core=gem(p,0,0,.281,.178,0xab00ff,1.5)
  updates.push(t=>core.set(1.3+.35*sin(t*2.5)))
 }
 function flowers(p){
  for(let s of signs){
   let a=pack(p,s*1.025,-.234,.06,.265,18,gold);spin(1,a,-s*.22)
   let b=pack(p,s*.88,.498,.055,.221,15,copper);spin(1,b,s*.12)
   for(let t of signs){
    let g=group(p);g.scale.set(s,t,1)
    wire(g,light,[[0,.09,.078],[.78,.194,.09],[1.103,.08,.105],[1.19,.46,.108],[.934,.771,.103],[.605,.618,.08]],.017)
    curl(g,.789,.57,.091,.342,.03)
   }
  }
  disk(p,blue,0,0,.058,.797,.066)
  for(let r of [.453,.639,.789,.819])ring(p,r===.639?neon:gold,0,0,.098,r,.014)
  repeat(10,(s,c,t,i)=>{
    let g=group(p,0,0,.11);g.rotation.z=-t
    ring(g,i%2?copper:gold,0,.48,0,.186,.021,40).scale.y=2.41
    if(i%2){bead(g,light,0,.688,.017,.046,.166,.035);bead(g,copper,0,.866,.019,.02,.053,.019)}
  })
  let driver=cog(p,0,0,.126,.355,28,gold,8,true);spin(1,driver,.137)
  let core=gem(p,0,0,.188,.218,0xa409ff,1.75)
  updates.push(t=>core.set(1.53+.59*sin(t*2.9)))
  sockets[1].forEach(({x,y},i)=>{
   const g=group(p,x,y,.138)
   flower(g,0,0,0,.256,gold,12)
   let j=gem(g,0,0,.057,.161)
   let halo=lit(0xbe02ff)
   ring(g,halo,0,0,.047,.215,.012)
   updates.push((t,dt,h)=>{
    let on=st.lamps[i];j.set(on?2.05+.37*sin(t*3+i):.0)
    halo.emissiveIntensity=h===i?3.8:on?1.8:.016
   })
  })
 }
 function circuit(p){
  box(p,bronze,0,0,.036,3.029,1.84,.063,.03);box(p,shadow,0,0,.068,2.977,1.782,.019,.008)
  let state=conduit(st.tiles),list=''
  const dest=gem(p,1.694,0,.133,.118,0xf89228,.1)
  gem(p,-1.694,0,.133,.118,0xbf04ff,2)
  for(let s of signs){
   box(p,gold,s*1.546,0,.137,.168,.127,.062)
   box(p,s===1?gold:neon,s*1.546,0,.161,.181,.053,.035)
  }
  let tiles=sockets[2].map(({x,y},i)=>{
   let g=group(p,x,y,.088,true)
   box(g,bronze,0,0,0,.549,.549,.048,.037)
   box(g,blue,0,0,.023,.508,.508,.037,.031)
   for(let s of signs)for(let t of signs)bead(g,gold,s*.204,t*.204,.048,.021)
   let m=lit(0xb421ff),curve=[]
   for(let j=0;j<4;j++)if((1<<j)&pipes[i]){
    let v=group(g);v.rotation.z=-j*PI/2
    box(v,gold,0,.163,.082,.137,.262,.048)
    box(v,m,0,.157,.104,.068,.275,.026)
    box(v,light,0,.221,.12,.128,.014,.014,.005)
   }
   disk(g,gold,0,0,.087,.106,.062)
   disk(g,m,0,0,.125,.072,.029)
   ring(g,light,0,0,.127,.084,.01)
   g.rotation.z=-st.tiles[i]*PI/2
   return {g,m}
  })
  updates.push((t,dt,h)=>{
    let data=st.tiles.join(',')
    if(list!==data){state=conduit(st.tiles);list=data}
    tiles.forEach(({g,m},i)=>{
     m.emissiveIntensity=(state.on[i]?2.62+.39*sin(t*5):.16)+(h===i?.51:0)
     g.rotation.z+=(-st.tiles[i]*PI/2-g.rotation.z)*(1-Math.exp(-dt*16))
     g.position.z=.088+(h===i?.03:0)
    })
    dest.set(state.win?2.55:.21)
  })
 }
 function chimes(p){
  for(let s of signs)wire(p,gold,[[s*1.05,-.674,.038],[s*1.229,-.588,.059],[s*1.217,.244,.069],[s*.835,.754,.058],[0,.671,.053]],.03)
  sockets[3].forEach(({x,y},i)=>{
    let a=group(p,x,0,.061)
    let length=.98-i*.084
    let m=lit(0xb504ff)
    const tube=box(a,m,0,-.18+length/2,.035,.153,length,.108,.051)
    const slider=group(a,0,0,.107,true)
    box(slider,gold,0,0,0,.176,.045,.026);box(slider,light,0,0,.011,.148,.018,.022)
    bead(slider,light,0,0,.025,.026)
    for(let j=1;j<7;j++)box(a,j===3?gold:bronze,0,-.17+length*j/8,.092,j===3?.082:.04,.01,.012,0)
    for(let s of signs){
     box(a,light,s*.111,-.16+length/2,.042,.036,length+.028,.045)
     box(a,copper,s*.081,-.16+length/2,.084,.018,length,.018)
    }
    for(let t of [0,.084,.88,1])box(a,t===1||t===0?gold:bronze,0,-.173+t*length,.031,.323,.055,.169,.026)
    bead(a,gold,0,length-.178,.022,.109,.097,.105)
    const j=gem(a,0,y,.095,.143,0xa405ff,1.0,1.24)
    for(let k=0;k<=i;k++)bead(a,light,(k-i/2)*.052,-.773,.067,.017)
    updates.push((t,dt,h)=>{
     let active=st.flash===i;let v=active?.79:h===i?.43:.19+.038*sin(t*2.8+1.42*i);slider.position.y+=(-.18+length*v-slider.position.y)*(1-Math.exp(-dt*12))
     j.mat.uniforms.tint.value.set(active?0xff961b:0x9b12ff)
     j.set(active?3.4:h===i?1.79:.57)
     m.emissive.set(active?0xffae2d:0x9a0bff);m.emissiveIntensity=active?3.35:h===i?1.39:.4
    })
  })
 }
 function lid(p){
  for(let side of signs){
   for(let sign of signs){
    let a=group(p);a.scale.set(side,sign,1)
    wire(a,gold,[[0,1.354,.03],[.73,1.307,.04],[1.33,1.056,.038],[1.711,.577,.04],[1.78,0,.038]],.02)
    wire(a,bronze,[[.01,1.409,.03],[.73,1.367,.04],[1.393,1.09,.038],[1.78,.577,.04],[1.852,0,.038]],.021)
    let g=curl(a,1.165,.089,.064,.51,-.32);g.rotation.z=-.32
   }
  }
  disk(p,bronze,0,0,.053,1.186,.09);ring(p,light,0,0,.096,1.169,.025);ring(p,gold,0,0,.1,1.121,.046)
  clockFace(p,engraving(3,.643),.147,1.082,.695)
  repeat(12,(s,c,t,i)=>{
    let q=group(p);q.rotation.z=-t
    box(q,bronze,0,.888,.155,.019,.384,.017,.005).rotation.z=0
    q.rotation.z+=PI/12
    const m=lit(0xbb0aff)
    bead(p,m,s*1.137,c*1.137,.147,.037)
    updates.push((t,dt,h)=>{let sel=order.slice(0,st.code).some(id=>hoursFor(id)===i)
     m.emissive.set(sel?0xffac16:0xbe13ff);m.emissiveIntensity=sel||h===(i+11)%12?3:.31})
  })
  disk(p,blue,0,0,.147,.683,.065)
  ring(p,light,0,0,.172,.679,.033)
  ring(p,neon,0,0,.184,.521,.013)
  const g=cog(p,0,0,.202,.627,36,gold,12,true);spin(4,g,-.094)
  const inner=cog(p,0,0,.251,.385,24,copper,8,true);spin(4,inner,.156)
  let core=gem(p,0,0,.306,.235,0xc30aff,1.4)
  updates.push(t=>core.set(1.26+.37*sin(2*t)))
  for(let i=0;i<4;i++){
   let mat=medallion(p,i%2===0?-1.436:1.436,i<2?.666:-.666,.092,.298,order[i],i+1)
   updates.push(()=>mat.emissiveIntensity=st.code>i?2:st.solved[order[i]]?.99:.31)
  }
 }
 front(fs[0]);flowers(fs[1]);circuit(fs[2]);chimes(fs[3]);lid(fs[4])
 return {update(t,dt,h){
  for(const [i,g,v] of floats)if(fs[i].visible)g.rotation.z=t*v+Math.sin(t*6.283)*.005+st.drive*v*.82
  for(const f of updates)f(t,dt,h)
 }}
}
function hoursFor(id){return hours[id]%12}
