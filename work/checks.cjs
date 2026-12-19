const {chromium}=require('playwright-core')
const path=require('path')
const assert=require('node:assert').strict
const delay=n=>new Promise(r=>setTimeout(r,n))
;(async()=>{
 let b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true,args:['--disable-background-timer-throttling','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']})
 try{
 const w=1440,h=900
 const p=await b.newPage({viewport:{width:w,height:h},offline:true})
 let errors=[]
 p.on('console',m=>{console.log(m.type(),m.text().slice(0,2400));if(m.type()==='error')errors.push(m.text())})
 p.on('pageerror',m=>{console.log('ERROR',m.message,m.stack);errors.push(m.message)})
 const prod=process.argv.includes('prod')
 const file=prod?'../outputs/Vesper.html':'qa.html'
 p.on('request',req=>{if(!/^(file:|data:|blob:)/.test(req.url()))errors.push('unexpected request '+req.url())})
 await p.goto(require('url').pathToFileURL(path.resolve(file)).href)
 await p.waitForSelector('#hud:not([hidden])',{timeout:15000})
 const shot=async name=>{await p.screenshot({path:name+'.jpg',type:'jpeg',quality:94,timeout:45000});console.log(name)}
 const get=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('vesper.clockwork.1')||'null'))
 await delay(1070);await shot('home')
 if(process.argv.includes('mobile')){
 for(let [w,h] of [[390,844],[820,440],[1152,720],[2560,1080],[768,1024]]){
 await p.setViewportSize({width:w,height:h});await delay(270);await shot('home'+w)
 await p.locator('.cell').nth(0).click();await delay(860);await shot('dial'+w);await p.keyboard.press('Escape');await delay(920)
 }
 return
 }
 if(process.argv.includes('home'))return
 await p.click('#sound');assert.equal((await get()).muted,true);await p.click('#sound');assert.equal((await get()).muted,false)
 await p.click('#help');await shot('help');await p.click('#resume')
 await p.mouse.move(930,477);await delay(320);await shot('hover')
 await p.mouse.click(930,477);await delay(870);await shot('dial')
 assert.equal(await p.locator('#name').textContent(),'The Meridian')
 await p.click('#hint');await p.click('#nextTip');await p.click('#nextTip');await shot('hint');await p.click('#closeTip')
 function loc(f,x,y){
 let d=[7.18-.223,7.18-.196,7.18-.153,7.18-.162,9.64-.152][f]
 let scale=h/(2*Math.tan(14*Math.PI/180)*d)
 return [w*.5+x*scale,h*.5-y*scale]
 }
 async function hit(f,x,y,count=1,btn='left'){
 const [u,v]=loc(f,x,y)
 for(let i=0;i<count;i++){await p.mouse.click(u,v,{button:btn});await delay(111)}
 }
 await hit(0,.82,0);await shot('tap')
 await hit(0,.82,0,1,'right')
 assert.deepEqual((await get()).dials,[8,2,3])
 await hit(0,.82,0,4);await hit(0,.58,0,6);await hit(0,.34,0,3);await shot('solve0')
 assert.equal((await get()).solved[0],true)
 await p.click('#next');await delay(940);await shot('flowers')
 for(let n of [0,1,3,4]){
 await hit(1,.653*Math.sin(n*Math.PI*.4),.653*Math.cos(n*Math.PI*.4));console.log((await get()).lamps)
 }
 assert.equal((await get()).solved[1],true);await shot('solve1')
 await p.click('#next');await delay(910);await shot('pipes')
 await hit(2,0,0);await p.click('#reset')
 let data=await get()
 for(let i of [5,0,1,6,11,12,7,8,3,4,9]){
 let t=data.tiles[i]%4;await hit(2,(i%5-2)*.59,(1-Math.floor(i/5))*.584,t===3?1:t,t===3?'left':'right')
 }
 console.log(await get());assert.equal((await get()).solved[2],true);await shot('solve2')
 await p.reload();await delay(1150);assert.deepEqual((await get()).solved,[true,true,true,false]);await shot('resume')
 await p.locator('.cell').nth(3).click();await delay(869);await shot('chime');await delay(4050)
 await hit(3,-.484,-.44);await shot('wrong')
 for(let n of [0,3,1,4,2,1])await hit(3,(n-2)*.484,-.44)
 assert.equal((await get()).solved[3],true)
 await p.click('#next');await delay(1080);await shot('crown')
 await hit(4,0,.903);await shot('incorrect')
 for(let n of [11,8,6,3]){
 await hit(4,.903*Math.sin(n*Math.PI/6),.903*Math.cos(n*Math.PI/6));await delay(140)
 }
 console.log(await get());assert.equal((await get()).won,true)
 await delay(960);await shot('open');await delay(2150);await shot('treasure');await delay(2210);await shot('end')
 await p.click('#again');await delay(1120);assert.deepEqual((await get()).solved,[false,false,false,false]);await shot('again')
 console.log('all done');assert.equal(errors.length,0)
 }finally{await b.close()}
})()
