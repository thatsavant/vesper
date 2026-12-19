async function shoot(){
 await Promise.all([document.getElementById('plate').decode(),document.fonts.load('42px Cinzel'),document.fonts.load('42px Cor')])
 const engine=stage(canvas,document.getElementById('plate')), {scene,camera,draw,lens}=engine
 const st={...edition(),step:0,code:0,flash:-1,drive:0,charge:0}
 const m=assemble(scene,st),mag=makeMagic(T,m.root,m.faces)
 const fill=new T.PointLight(0xffb45f,0,2.8,2),glow=new T.PointLight(0xffba54,0,2.7,2)
 scene.add(fill,glow)
 const temp=new T.Vector3(),target=new T.Vector3(),up=new T.Vector3(0,1,0)
 const actions=cues.map(ev=>ev.name==='hour'?{...ev,k:ev.k-1}:ev).filter(x=>['turn','light','pipe','bell','hour'].includes(x.name))
 let step=0,previous=0,drive=0,lastActive=0,released=false,flashUntil=-1,impulse=0,flashId=0,hover=-1
 function place(f,k,pt){
   if(k===-1)return pt.set(0,0,.36)
   let {x,y}=sockets[f][k]
   if(f===0){const a=st.dials[k]*PI/6,r=[.83,.578,.35][k];x=r*sin(a);y=r*cos(a)}
   return pt.set(x,y,depths[f]+.099)
 }
 function fx(f,k,color,strength){
   place(f,k,temp);mag.pulse(f,temp.x,temp.y,temp.z,color,strength)
   temp.z+=.205
   glow.position.copy(m.faces[f].localToWorld(temp));glow.color.set(color)
   glow.intensity=1.3*strength;st.charge=Math.min(1.51,st.charge+.95)
   impulse=Math.min(.032,strength*.009);lastActive=previous
 }
 function run(t,render){
   let dt=Math.max(.0001,t-previous);previous=t
   const [face,a,e,d,x,y,z,roll,ap,shift,bias]=track(t)
   let base=face>=0?face*PI/2:0,yaw=base+a*rad,pitch=e*rad
   m.root.rotation.y=yaw;m.root.updateMatrixWorld()
   if(t>flashUntil)st.flash=-1
   while(actions[step]&&actions[step].t<=t+.000001){
     const {name,k,t:when}=actions[step++],f=['turn','light','pipe','bell','hour'].indexOf(name)
     if(f===3){st.flash=k;flashUntil=t+.42}
     fx(f,k,f===3||f===4?0xffb038:0xd367ff,1)
     drive++
     let ok=f===3&&when<63?false:move(st,f,k)
     if(ok===null)throw Error('incorrect move '+t)
     if(ok){
       if(f<4){st.solved[f]=true;console.log('Released',names[f],t)}
       else {st.won=true;console.log('OPEN',t)}
       fx(f,-1,0xffb549,2.55)
     }
   }
   const action=actions[step],timeLeft=action?action.t-t:100,index=action?['turn','light','pipe','bell','hour'].indexOf(action.name):-1
   if(action&&timeLeft<.43&&timeLeft>0){
     let k=action.k
     if(flashId!==step+1){
       flashId=step+1
       if(index!==3||t>63){place(index,k,temp);mag.pulse(index,temp.x,temp.y,temp.z,0xffd7a4,.31)}
     }
     place(index,k,temp);temp.z+=.277;m.faces[index].localToWorld(temp)
     fill.position.lerp(temp,fill.intensity<.04?1:1-Math.exp(-dt*17))
     fill.intensity=(index===3&&t<63?.04:.56)*smooth((.43-timeLeft)/.26)
     hover=index!==3||t>63?k:-1
   }else {fill.intensity*=Math.exp(-dt*12);hover=-1}
   st.drive+=Math.min(1,dt*7)*(drive-st.drive);st.charge*=Math.exp(-dt*3.3);glow.intensity*=Math.exp(-dt*5.4)
   let age=t-82,open=st.won?smooth((age-.54)/1.71):0,rise=st.won?smooth((age-1.86)/1.82):0
   if(age>=1.86&&!released){mag.release();released=true}
   if(t>=83&&!st.won)throw Error('solve failed')
   m.update(t,dt,yaw,pitch,open,rise,hover);mag.update(t,dt)
   if(!render)return
   if(face===-1)target.set(x,y,z)
   else {m.faces[face].updateWorldMatrix(true,false);m.faces[face].localToWorld(target.set(x,y,z))}
   const u=t-lastActive,jolt=impulse*Math.exp(-u*7.3)*sin(34*u)
   let r=d*(1-jolt*.46)
   target.x+=.00135*d*sin(1.79*t)+jolt*.3
   target.y+=.00101*d*cos(1.61*t)-jolt*.46
   camera.position.set(target.x,target.y+sin(pitch)*r,target.z+cos(pitch)*r);camera.lookAt(target)
   camera.rotateZ(roll*rad+.0018*sin(t*1.97)+.113*jolt)
   camera.setViewOffset(innerWidth,innerHeight,shift*innerWidth,0,innerWidth,innerHeight)
   camera.updateMatrixWorld()
   lens(r+bias,ap);draw(t,yaw,open);graphics(t)
 }
 window.take=(n,fps=30,q=.966)=>{
   let t=n/fps
   while(previous+1/fps<t-.0001)run(previous+1/fps,false)
   run(t,true)
   return ctx.toDataURL('image/jpeg',q).slice(23)
 }
 window.filmReady=true
}
shoot().catch(console.error)
