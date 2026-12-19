import * as T from 'three'
import {solution} from './guide'
import {stage} from './stage'
import {assemble,half} from './case'
import {makeAudio} from './audio'
import {makeMagic} from './magic'
import {PI,tau} from './smith'
import {pick,depths,sockets} from './locks'
import {fresh,edition,names,id,guide,icons,hints,move,song,hours,numerals,order} from './logic'
const $=id=>document.getElementById(id), show=(id,v)=>$(id).hidden=!v
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},nearest=(a,target)=>target+tau*Math.round((a-target)/tau)
const now=()=>performance.now()*.001
const state=edition(0),audio=makeAudio(),world=$('world')
let saving=true
try{
 const old=JSON.parse(localStorage.getItem(id))
 if(old&&['solved','tiles','lamps','dials'].every(k=>Array.isArray(old[k])&&old[k].length===state[k].length))Object.assign(state,edition(old.version||0),old)
}catch{saving=false}
Object.assign(state,{step:0,code:0,flash:-1,drive:0,charge:0})
function persist(){
 if(walk)return
 const {step,code,flash,drive,charge,...data}=state
 try{localStorage.setItem(id,JSON.stringify(data))}catch{saving=false}
}
const complete=()=>state.solved.every(Boolean),finished=()=>state.solved.filter(Boolean).length
const coarse=matchMedia('(pointer:coarse)').matches
let mode=-1,hover=-1,pointed=-1,targetPitch=.356,angle=.614,pitch=targetPitch,yaw=angle,zoom=1,where=1.46,dist=13.8,prev=0,down=null,momentum=0,offset=0,block=0,inspectYaw=0
let scene,camera,draw,resize,box,magic,light,glint
let ending=state.won,started=ending?-20:Infinity,escaped=ending,showEnd=ending
let toastTimer,lastTick=0,lastHover=0,melody=0,busy=false,flashUntil=0,solvedAt=0,played=0,stepAt=0,drift=0,lastTime=0,fade=0,level=0,keys=false
let skim=null,cursorAngle=0,wander=0,nextGlint=0,blink=0
let target=new T.Vector3(),pointer=new T.Vector2(),ray=new T.Raycaster()
const resetIcon='<svg viewBox="0 0 24 24"><path d="M4 11A8 8 0 1 1 6 17M4 5V11H10"/></svg>'
const rightIcon='<svg viewBox="0 0 24 24"><path d="M3 12H21M14 5L21 12L14 19"/></svg>'
const overview=$('foot').innerHTML.replace('Click to inspect',coarse?'Tap to inspect':'Click to inspect')
function say(msg,secs=2.1){
 clearTimeout(toastTimer);show('toast',!!msg);$('toast').textContent=msg
 if(msg)toastTimer=setTimeout(()=>show('toast',false),secs*1000)
}
function mountSeals(){
 let row=$('seals').querySelector('.row')
 icons.slice(0,4).forEach((d,i)=>{
 let el=document.createElement('button');el.className='cell';el.innerHTML='<svg viewBox="0 0 32 32" stroke-width="2"><path d="'+d+'"/></svg><span></span>'
 el.onclick=()=>{if(mode===-1)inspect(i);else if(mode===4&&!complete()&&!state.solved[i])inspect(i)}
 el.onpointerenter=()=>{if(mode===-1){audio.play('hover');setPoint(i)}}
 el.onpointerleave=()=>{if(mode===-1)setPoint(-1)}
 row.appendChild(el)
 })
}
function updateTools(){
 audio.mute(state.muted)
 const s=$('sound')
 s.title=state.muted?'Turn sound on':'Mute sound';s.setAttribute('aria-label',s.title)
 $('wave').setAttribute('d',state.muted?'M16 9L22 15M22 9L16 15':'M15.5 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14')
 show('full',!!document.fullscreenEnabled)
 $('corners').setAttribute('d',document.fullscreenElement?'M10 4V10H4M14 4V10H20M10 20V14H4M14 20V14H20':'M4 10V4H10M14 4H20V10M20 14V20H14M10 20H4V14')
}
function sync(){
 if(walk){updateGuide();return}
 const focus=mode>=0&&!ending,whole=mode===-1&&!ending,done=state.solved[mode],lid=mode===4,locked=lid&&!complete()
 document.body.classList.toggle('focused',focus)
 document.querySelector('.brand').hidden=focus&&innerWidth<1040
 for(let key of ['left','right'])show(key,whole)
 show('seals',!ending&&(whole||lid));$('seals').classList.toggle('hours',lid)
 $('sealName').textContent='Seals  '+finished()+' / 4'
 document.querySelectorAll('.cell').forEach((el,i)=>{
  el.classList.toggle('unlocked',state.solved[i]);el.classList.toggle('active',i===pointed)
  el.querySelector('span').textContent=lid&&state.solved[i]?numerals[hours[i]-1]:''
  el.title=names[i]+(state.solved[i]?' · '+numerals[hours[i]-1]:'')
  el.setAttribute('aria-label',el.title);el.style.cursor=lid&&state.solved[i]?'default':'pointer'
 })
 show('heading',focus);show('back',focus);show('hint',!ending&&!done);show('ending',showEnd);show('foot',!ending&&!lid)
 if(whole){
   if(complete()){$('foot').innerHTML='<button id="crown" class="word">Inspect the lid '+rightIcon+'</button>';$('crown').onclick=()=>inspect(4)}
   else $('foot').innerHTML=overview
 }
 if(!focus)return
 $('name').textContent=names[mode]
 if(done){
  $('instruction').textContent='Seal released  ·  Hour '+numerals[hours[mode]-1]
  $('foot').innerHTML='<button id="next" class="word">'+(complete()?'Inspect the lid':'Next seal')+rightIcon+'</button>'
  $('next').onclick=()=>inspect(complete()?4:[1,2,3,4].map(j=>(mode+j)%4).find(j=>!state.solved[j]))
  return
 }
 $('instruction').textContent=locked?'Release the four side seals to wake the crown.':busy?'Watch and listen. The crystals will play six notes.':guide[mode]
 if(lid)return
 let key=mode===3?'Replay':'Reset'
 $('foot').innerHTML='<div id="action">'+(mode===3?'<div id="mini">'+song.map((_,i)=>'<i class="'+(i<state.step?'on':'')+'"></i>').join('')+'</div>':'')+'<button id="reset" class="word">'+resetIcon+key+'</button></div>'
 $('reset').disabled=busy;$('reset').onclick=resetPuzzle
}
function hint(n=0){
 let set=hints(mode,state)
 level=Math.min(n,set.length-1);show('tip',true)
 $('tipName').textContent=mode===-1?'The vault':names[mode]
 $('message').textContent=set[level]
 show('nextTip',level+1<set.length)
 $('nextTip').textContent=level===1?'Show the next move':'Another hint'
 audio.play('click')
}
function stopMusic(){melody++;busy=false;state.step=0;state.flash=-1}
function tune(k){
 state.flash=k;flashUntil=now()+.38
 audio.play('bell',k);spark(3,k,0xffbf48,1)
}
function demo(){
 stopMusic();busy=true;sync()
 const count=melody
 let i=0
 function next(){
   if(count!==melody||mode!==3||ending)return
   if(document.hidden||$('helpBox').open||$('confirm').open){setTimeout(next,180);return}
   if(i===song.length){busy=false;sync();return}
   tune(song[i]);i++;setTimeout(next,650)
 }
 setTimeout(next,670)
}
function resetPuzzle(){
 if(mode<0||ending||state.solved[mode]||busy)return
 show('tip',false);say('')
 if(mode===3){demo();return}
 audio.play('reset')
 if(mode===4)state.code=0
 else {
 const key=['dials','lamps','tiles'][mode],base=edition(state.version)[key]
 if(mode===0||mode===2)for(let i=0;i<base.length;i++){
  let turns=mode===0?12:4
  base[i]+=turns*Math.round((state[key][i]-base[i])/turns)
 }
 state[key]=base
 }
 sync();persist()
}
function newGame(){
 $('confirm').close();$('helpBox').close();stopMusic();magic.clear();played=0;glint.intensity=0
 Object.assign(state,edition(state.version+(state.won?1:0)),{muted:state.muted,step:0,code:0,flash:-1,drive:0,charge:0})
 started=Infinity;ending=escaped=showEnd=false;mode=-1;zoom=1;hover=-1;pointed=-1;angle=nearest(yaw,.614);targetPitch=.356;momentum=0;down=null
 say('');show('tip',false);audio.play('reset');persist();sync()
}
function inspect(f){
 if(ending)return
 stopMusic();say('');show('tip',false);setPoint(-1)
 hover=-1;keys=false;world.style.cursor='default';momentum=0;zoom=1;down=null;mode=f;block=now()+.46
 inspectYaw=nearest(yaw,(f%4)*PI/2)
 audio.play('focus');sync()
 if(f===3&&!state.solved[3])demo()
}
function back(){
 if(mode===-1||ending)return
 angle=nearest(yaw,(mode%4)*PI/2+.44)
 targetPitch=mode===4?.51:.32
 mode=-1;momentum=0;hover=-1;keys=false;zoom=1;block=now()+.3
 stopMusic();audio.play('back');say('');show('tip',false);sync()
}
function turn(d){
 if(ending||mode!==-1)return
 momentum=0
 angle=(Math.round((angle-.29)/(PI/2))+d)*PI/2+.29;targetPitch=.32;audio.play('turn')
 setPoint(-1)
}
function setPoint(f){
 if(f===pointed)return
 pointed=f;skim=null
 document.querySelectorAll('.cell').forEach((b,i)=>b.classList.toggle('active',i===f))
 if(f!==-1&&mode===-1&&!complete()){
  $('foot').innerHTML='<span class="spark">✧</span><span class="caps">'+names[f]+'</span><span class="spark">✧</span>'
  if(now()-lastHover>.13){audio.play('hover',f);lastHover=now()}
 }else if(mode===-1&&!complete())$('foot').innerHTML=overview
}
function at(f,k){
 let x=0,y=0,z=depths[f]+.083
 if(k===-1)return [x,y,z]
 let p=sockets[f][k];x=p.x;y=p.y
 if(f===0){let a=state.dials[k]*PI/6,r=[.83,.578,.35][k];x=Math.sin(a)*r;y=Math.cos(a)*r}
 return [x,y,z]
}
function spark(f,k,c,n,point){
 let [x,y,z]=at(f,k)
 if(point){x=point.x;y=point.y}
 magic.pulse(f,x,y,z,c,n)
 if(n>.5){state.charge=Math.min(1.52,state.charge+.74);glint.color.set(c);box.faces[f].localToWorld(glint.position.set(x,y,z+.2));glint.intensity=Math.min(2.3,n*1.15);fade=1}
}
function play(k,d=1,point=null){
 if(mode<0||k<0||busy||ending||state.solved[mode])return
 if(mode===4&&!complete()){say('The crown needs all four seals.');audio.play('error');return}
 show('tip',false);say('')
 const result=move(state,mode,k,d)
 if(mode===3)tune(k)
 else{
   audio.play(['turn','light','turn','','click'][mode],k)
   spark(mode,k,result===null?0xff443c:mode===4?0xffbd59:0xd071ff,1,point)
 }
 played+=1
 if(result===null){
  audio.play('error');say(mode===4?'The hours slipped. Start with the first seal.':'Try the melody again from the first note.',1.9)
 }else if(result){
  if(mode===4){
   ending=state.won=true;started=now();hover=-1;mode=-1;audio.play('open');say('');persist();sync();return
  }
  state.solved[mode]=true;solvedAt=now();state.drive+=.78
  spark(mode,-1,0xffbb4f,2.5);audio.play('solve',mode);hover=-1
 }
 if(mode===3||result)sync()
 persist()
}
const plane=new T.Plane(),vec=new T.Vector3(),normal=new T.Vector3(),hit=new T.Vector3()
function trace(e){
 pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
 ray.setFromCamera(pointer,camera)
 let f=-1,k=-1,best=Infinity,point=null
 for(let i=0;i<5;i++){
   if(mode!==-1&&mode!==i)continue
   let face=box.faces[i]
   normal.set(0,0,1).transformDirection(face.matrixWorld)
   if(normal.dot(ray.ray.direction)>-.02)continue
   vec.set(0,0,mode===-1?(i===4?.09:.112):depths[i]);face.localToWorld(vec)
   plane.setFromNormalAndCoplanarPoint(normal,vec)
   if(!ray.ray.intersectPlane(plane,hit))continue
   let dist=ray.ray.origin.distanceToSquared(hit)
   face.worldToLocal(hit)
   if(dist<best&&Math.abs(hit.x)<(i%2?1.87:2.37)&&hit.y>-(i===4?1.82:1.5)&&hit.y<(i===4?1.82:1.84)){
    f=i;k=pick(f,hit.x,hit.y);point=hit.clone();best=dist
   }
 }
 return {f,k,point}
}
function hoverMove(e){
 if(walk||ending||now()<block)return
 keys=false
 const {f,k,point}=trace(e)
 if(mode===-1){
    let changed=f!==pointed
    setPoint(f);skim=point
    cursorAngle=clamp((e.clientX-innerWidth*.5)/innerWidth,-.5,.5)
    if(f>=0&&changed)spark(f,-1,0xe385ff,.36,point)
    world.style.cursor=f===-1?'grab':'pointer'
  }
 else{
  let next=busy||state.solved[mode]||mode===4&&!complete()?-1:k
  if(next!==hover&&next!==-1&&now()-lastHover>.09){
   lastHover=now();audio.play('hover',next)
   spark(mode,next,0xffd193,.3)
  }
  hover=next;world.style.cursor=next>=0?'pointer':'default'
 }
}
let walk=null
function beginGuide(){
 if(walk)return
 const backup={state:JSON.parse(JSON.stringify(state)),angle,pitch:targetPitch,zoom,played,ending,mode}
 const list=solution(state.version)
 walk={backup,list,current:0,speed:1,running:false,alarm:0,pulse:0,snap:0}
 down=null;momentum=0;stopMusic();played=0;magic.clear();glint.intensity=0;pointed=-1;skim=null
 say('');show('tip',false)
 document.body.classList.add('guided','focused')
 for(let key of ['seals','hint','foot','back','left','right','ending'])show(key,false)
 show('walkPanel',true);show('heading',true)
 $('wJump').innerHTML=names.map((name,f)=>'<option value="'+f+'">'+name+'</option>').join('')
 $('wRange').max=list.length-1
 guideStep(0,false)
 $('wPlay').focus({preventScroll:true})
}
function updateGuide(){
 const w=walk,item=w.list[w.current]
 $('name').textContent=ending?'Vesper takes flight':names[item.f]
 $('instruction').textContent=item.caption
 $('wJump').value=item.f
 $('wRange').value=w.current
 $('wRange').style.setProperty('--at',(w.current/(w.list.length-1)*100)+'%')
 $('wPrev').disabled=w.current===0;$('wNext').disabled=w.current===w.list.length-1
 $('wLabel').textContent='Step '+w.current+' / '+(w.list.length-1)
 $('wPlay').innerHTML='<svg viewBox="0 0 24 24"><path d="'+(w.running?'M7 5V19M17 5V19':'M6 4L19 12L6 20Z')+'"/></svg>'+(w.running?'Pause':item.snapshot.won?'Replay':'Play')
 $('wSpeed').textContent=w.speed+'×'
}
function endGuide(){
 if(!walk)return
 let b=walk.backup;walk=null
 show('walkPanel',false);show('wMark',false);document.body.classList.remove('guided')
 magic.clear();glint.intensity=0;hover=-1;light.intensity=0
 const muted=state.muted
 Object.assign(state,b.state,{muted,flash:-1,charge:0})
 angle=nearest(yaw,b.angle);targetPitch=b.pitch;zoom=b.zoom;played=b.played;mode=b.mode
 ending=escaped=showEnd=b.ending;started=ending?-20:Infinity
 audio.play('back');sync();persist();world.style.cursor='grab'
}
function guideStep(n,autoplay=false,quiet=false){
 const w=walk,old=w.current
 let targetIndex=clamp(n,0,w.list.length-1),item=w.list[targetIndex]
 let switching=mode!==item.f||ending
 magic.clear();glint.intensity=0;light.intensity=0
 w.current=targetIndex;w.running=autoplay&&targetIndex<w.list.length-1
 let f=item.f
 const isEnd=item.snapshot.won
 let prev=state.muted
 w.arrive=switching&&targetIndex>0&&targetIndex>old&&!quiet
 Object.assign(state,JSON.parse(JSON.stringify(w.arrive?w.list[targetIndex-1].snapshot:item.snapshot)),{muted:prev,drive:state.drive})
 played=targetIndex
 mode=f;hover=-1;inspectYaw=nearest(yaw,(f%4)*PI/2)
 ending=showEnd=escaped=false;started=Infinity
 state.flash=-1;flashUntil=0
 if(switching&&!quiet)audio.play('focus')
 w.snap=now()+(switching?.57:.02)
 w.alarm=w.snap+(item.solved?2.35:item.k<0?1.38:1.56)/w.speed
 w.pulse=item.k>=0
 w.reveal=isEnd?w.snap+.82:Infinity
 w.quiet=quiet
 if(!switching&&Math.abs(old-targetIndex)>1){w.snap=now()+.17}
 show('wMark',false);updateGuide()
}
function guideToggle(){
 if(walk.current===walk.list.length-1){guideStep(0,true);return}
 walk.running=!walk.running
 walk.alarm=now()+1.02/walk.speed
 updateGuide()
}
const cursor3=new T.Vector3()
function guideTick(){
 const w=walk,item=w.list[w.current],{f,k}=item
 if(w.pulse&&now()>=w.snap){
   w.pulse=false
   if(w.arrive)Object.assign(state,JSON.parse(JSON.stringify(item.snapshot)),{muted:state.muted,drive:state.drive})
   if(!w.quiet){
     if(f===3)tune(k)
     else {
       audio.play(['turn','light','turn','bell','click'][f],k)
       spark(f,k,f===4?0xffbf58:0xdc88ff,1)
     }
     if(item.solved&&f<4){spark(f,-1,0xffba62,2.4);audio.play('solve',f)}
   }
   hover=k
 }
 if(!ending&&now()>w.reveal&&!w.quiet){
   ending=true;mode=-1;started=now();hover=-1;show('wMark',false);audio.play('open');updateGuide()
 }
 if(!ending&&k>=0&&now()>w.snap){
  let [x,y,z]=at(f,k)
  if(f===0){let j=box.faces[0].children.filter(c=>c.isGroup&&c.userData.dyn).slice(-3)[k]
   if(j){const r=[.83,.578,.35][k];x=-Math.sin(j.rotation.z)*r;y=Math.cos(j.rotation.z)*r}}
  cursor3.set(x,y,z)
  box.faces[f].localToWorld(cursor3).project(camera)
  $('wMark').style.left=(cursor3.x*.5+.5)*innerWidth+'px'
  $('wMark').style.top=(.5-cursor3.y*.5)*innerHeight+'px'
  show('wMark',true)
 }
 if(!document.hidden&&w.running&&now()>w.alarm)guideStep(w.current+1,true)
}
function wireGuide(){
 $('walkStart').onclick=beginGuide;$('wExit').onclick=endGuide
 $('wPlay').onclick=guideToggle
 $('wPrev').onclick=()=>guideStep(walk.current-1)
 $('wNext').onclick=()=>guideStep(walk.current+1)
 $('wJump').onchange=e=>guideStep(walk.list.findIndex(m=>m.f===Number(e.target.value)))
 $('wRange').oninput=e=>guideStep(Number(e.target.value),false,true)
 $('wRange').onchange=e=>guideStep(Number(e.target.value))
 $('wSpeed').onclick=()=>{
  walk.speed=walk.speed===1?2:walk.speed===2?.5:1
  walk.alarm=now()+1.51/walk.speed;updateGuide()
 }
 document.addEventListener('visibilitychange',()=>{if(walk&&document.hidden&&walk.running)guideToggle()})
}
function guideKey(e){
 if(e.key==='Escape'){endGuide();return}
 if(e.target.id==='wJump'&&['ArrowDown','ArrowUp','Enter',' '].includes(e.key))return
 const k=e.key
 if([' ','ArrowRight','ArrowLeft','Home','End'].includes(k)){
  e.preventDefault()
  if(k===' ')guideToggle()
  else guideStep(k==='Home'?0:k==='End'?walk.list.length-1:walk.current+(k==='ArrowRight'?1:-1))
 }
}

function install(){
 wireGuide()
 document.addEventListener('pointerdown',()=>audio.start(),true)
 document.addEventListener('keydown',key)
 document.addEventListener('fullscreenchange',updateTools)
 world.addEventListener('contextmenu',e=>e.preventDefault())
 world.onpointerdown=e=>{
 if(walk||ending||down||e.button===1)return
 if(!$('tip').hidden){show('tip',false);return}
 world.setPointerCapture(e.pointerId);keys=false;momentum=0
 down={id:e.pointerId,x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,tm:now(),moved:false,k:trace(e).k}
 }
 world.onpointermove=e=>{
 if(!down){if(e.pointerType==='mouse')hoverMove(e);return}
 if(e.pointerId!==down.id)return
 let dx=e.clientX-down.lx,dy=e.clientY-down.ly,t=now()
 if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>5)down.moved=true
 if(mode===-1&&down.moved){
   setPoint(-1);world.style.cursor='grabbing'
   let da=dx*4.2/Math.min(innerWidth*1.23,innerHeight)
   momentum=clamp(da/Math.max(.009,t-down.tm),-6.8,6.8)
   state.charge=Math.min(1.18,state.charge+Math.abs(da)*.92);angle+=da;targetPitch=clamp(targetPitch+dy*3/innerHeight,.025,1.45)
   if(t-lastTick>.146&&Math.abs(dx)+Math.abs(dy)>1){audio.play('orbit',Math.sign(dx));lastTick=t}
   down.lx=e.clientX;down.ly=e.clientY;down.tm=t
 }
 }
 world.onpointerup=e=>{
 if(!down||e.pointerId!==down.id)return
 let p=down;down=null
 if(now()-p.tm>.1)momentum=0
 if(ending)return
 if(mode===-1){world.style.cursor='grab';if(p.moved)return}
 if(walk||now()<block)return
 let {k,f,point}=trace(e)
 if(mode===-1){if(f>=0)inspect(f);return}
 if(f===-1&&!p.moved){back();return}
 if(p.moved&&mode===0&&p.k>=0){
 let dx=e.clientX-p.x,dy=e.clientY-p.y
 let dir=dx*(innerHeight*.5-p.y)+dy*(p.x-innerWidth*.5)
 play(p.k,dir<0?-1:1);return
 }
 if(!p.moved&&point&&k<0&&(mode===0||mode===1||mode===4)){
  audio.play('turn');spark(mode,-1,0xcb7eff,.67,point);played+=2.7
 }else if(!p.moved)play(k,e.button===2||e.shiftKey?-1:1,point)
 }
 world.onpointercancel=()=>{down=null;momentum=0}
 world.onpointerleave=()=>{if(!walk&&!down){hover=-1;setPoint(-1)}}
 world.onwheel=e=>{e.preventDefault();if(mode===-1&&!ending){zoom=clamp(zoom*Math.exp(e.deltaY*.00065),.763,1.24)}}
 $('left').onclick=()=>turn(1);$('right').onclick=()=>turn(-1)
 $('back').onclick=back
 $('sound').onclick=()=>{state.muted=!state.muted;updateTools();audio.play('click');persist()}
 $('help').onclick=()=>{audio.play('click');$('helpBox').showModal()}
 $('helpBox').querySelector('.dismiss').onclick=$('resume').onclick=()=>$('helpBox').close()
 $('restart').onclick=()=>$('confirm').showModal()
 $('no').onclick=()=>$('confirm').close()
 $('yes').onclick=$('again').onclick=newGame
 $('hint').onclick=()=>{if($('tip').hidden)hint(0);else show('tip',false)}
 $('closeTip').onclick=()=>show('tip',false)
 $('nextTip').onclick=()=>hint(level+1)
 $('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{say('Full screen is unavailable in this browser.')}
 }
}
function key(e){
 if(e.ctrlKey||e.altKey||e.metaKey||$('helpBox').open||$('confirm').open)return
 audio.start()
 let k=e.key
 if(walk){if(k==='m'||k==='M')$('sound').click();else guideKey(e);return}
 if(k==='Escape'){if(!$('tip').hidden)show('tip',false);else back();return}
 if(k==='m'||k==='M'){$('sound').click();return}
 if(ending)return
 if(k==='h'||k==='H'){if(!$('hint').hidden)$('hint').click();return}
 if(e.target.tagName==='BUTTON'&&(k==='Enter'||k===' '))return
 if(k==='r'||k==='R'){resetPuzzle();return}
 if(mode===-1){
 if(/^[1-5]$/.test(k))inspect(Number(k)-1)
 if(k==='ArrowLeft'||k==='ArrowRight')turn(k==='ArrowLeft'?1:-1)
 if(k==='ArrowUp'||k==='ArrowDown')targetPitch=clamp(targetPitch+(k==='ArrowUp'?.27:-.27),.04,1.43)
 if(k==='Enter'||k===' ')inspect(targetPitch>.85?4:(Math.round(angle/(PI/2))%4+4)%4)
 }else{
   if(state.solved[mode]){if(k==='Enter'||k===' ')$('next')?.click();return}
   if(k.startsWith('Arrow')){
    let n=sockets[mode].length,d=(k==='ArrowLeft'||k==='ArrowUp'?-1:1)*(mode===2&&(k==='ArrowUp'||k==='ArrowDown')?5:1)
    hover=hover<0?0:(hover+d+n)%n;keys=true;audio.play('hover',hover)
    world.tabIndex=-1;world.focus({preventScroll:true})
   }
   if(k==='Enter'||k===' '){if(hover>=0)play(hover,e.shiftKey?-1:1)}
   if(/^[1-5]$/.test(k)&&mode===3)play(Number(k)-1)
 }
}
function frame(ms){
 let t=ms*.001,dt=clamp(t-prev,.001,.075);prev=t
 const aspect=innerWidth/innerHeight,small=innerWidth<=600,slim=aspect<.85
 if(state.flash>=0&&now()>flashUntil)state.flash=-1
 if(!down){angle+=momentum*dt;momentum*=Math.exp(-dt*7.8)}
 let wait=t-started,rise=0,open=0,up=targetPitch,rot=angle,cy=1.46,distance=Math.max(13.8+1.02*Math.sin(2*(up-.35)),12.85/aspect+1.34)*zoom
 let off=small?.038:.018
 if(mode>=0){
  rot=inspectYaw;up=mode===4?PI*.5-.00001:.014;cy=mode===4?3.37:1.52;off=0
  let width=slim?[2.98,2.74,3.94,2.83,4.19][mode]:[3.75,2.87,3.986,2.97,4.45][mode]
  distance=half[mode]+Math.max(mode===4?9.64:7.18,2.02*width/aspect+.27)
  if(small)off=.013
 }
 if(ending){
   rot=nearest(yaw,.155+.087*Math.sin(t*.45));up=.181;cy=2.74;distance=Math.max(17.86,11.68/aspect+1.22);off=.056
   open=smooth((wait-.73)/1.49);rise=smooth((wait-1.83)/1.77)
   if(wait>1.82&&!escaped){magic.release();escaped=true}
   if(wait>4.52&&!showEnd){showEnd=true;sync()}
 }
 if(walk){
   if(!ending)distance+=innerHeight<570?1.36:.63
   else distance+=.9
   off=ending?.058:innerHeight<540?.019:small?.047:.017
 }
 let blend=lastTime===0?1:1-Math.exp(-dt*(ending?4.35:down&&mode===-1?20:8.55))
 lastTime=t
 yaw+=(rot-yaw)*blend;pitch+=(up-pitch)*blend;where+=(cy-where)*blend;dist+=(distance-dist)*blend;offset+=(off-offset)*blend
 if(mode<0&&!ending&&!down&&pointed===-1){drift+=(1-drift)*dt*.71}else drift*=Math.exp(-dt*6)
 wander+=((mode===-1&&!down&&!ending?cursorAngle:0)-wander)*(1-Math.exp(-3.51*dt))
 let actual=yaw+drift*.029*Math.sin(t*.52)+.072*wander
 camera.position.set(0,where+Math.sin(pitch)*dist,Math.cos(pitch)*dist);camera.lookAt(0,where,0)
 camera.setViewOffset(innerWidth,innerHeight,0,innerHeight*offset,innerWidth,innerHeight);camera.updateMatrixWorld()
 state.charge*=Math.exp(-dt*3.1);state.drive+=(played-state.drive)*Math.min(1,dt*6.7)
 box.update(t,dt,actual,pitch,open,rise,hover);box.root.updateMatrixWorld()
 if(walk)guideTick()
 if(!ending&&t>nextGlint&&!down){
  let active=Math.round(actual/(PI/2)),index=((active%4)+4)%4
  if(mode===-1){
   let positions=[[1.344,-.116,.27],[-1.34,.116,.27],[.035,1.43,.29],[0,0,.387]]
   if(index===1)positions=[[0,0,.32],[.035,1.43,.29]]
   if(index===2||index===3)positions=[[.035,1.43,.29]]
   const [x,y,z]=positions[blink%positions.length]
   magic.pulse(index,x,y,z,blink%2?0xffc97c:0xe38bff,.33)
  }
  blink++;nextGlint=t+1.52+Math.sin(blink*5)*.6
 }
 magic.update(t,dt)
 let f=mode===-1?pointed:mode
 const on=f>=0&&!ending&&(mode===-1||hover>=0)&&!state.solved[f]
 if(on){
  let [x,y,z]=at(f,mode===-1?-1:hover)
  if(mode===-1){y=skim?skim.y:.25;x=skim?skim.x:0}
  vec.set(x,y,z+(mode===-1?.44:.25))
  box.faces[f].localToWorld(vec)
  light.position.lerp(vec,light.intensity<.04?1:1-Math.exp(-dt*21))
  light.color.set(mode===-1?0xb02bff:0xffae61)
 }
 light.intensity+=((on?mode===-1?2.54:walk&&mode===4?.038:.53:0)-light.intensity)*(1-Math.exp(-dt*9.05))
 glint.intensity*=Math.exp(-dt*5.85)
 draw(t,actual,open)
 requestAnimationFrame(frame)
}
async function boot(){
 await $('plate').decode()
 const engine=stage(world,$('plate'))
 ;({camera,scene,draw,resize}=engine)
 box=assemble(scene,state);magic=makeMagic(T,box.root,box.faces)
 light=new T.PointLight(0xbb27ff,0,2.73,2);glint=new T.PointLight(0xffc367,0,2.28,2)
 scene.add(light,glint);mountSeals();install();updateTools();sync()
 window.addEventListener('resize',()=>{resize();sync();lastTime=0})
 if(QA)window.qa={state,box,camera,inspect,back,play,trace,get mode(){return mode},get busy(){return busy},engine}
 frame(performance.now())
 requestAnimationFrame(()=>{
  show('hud',true);$('loading').style.opacity=0;$('loading').style.pointerEvents='none';setTimeout(()=>$('loading').remove(),750)
 })
}
boot().catch(error=>{console.error(error);$('status').textContent='Could not start the vault. Open it in Chrome or Edge with WebGL 2 and graphics acceleration enabled.'})
