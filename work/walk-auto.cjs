const {chromium}=require('playwright-core')
const assert=require('assert/strict'),path=require('path')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1280,height:800},offline:true})
const errors=[]
p.on('pageerror',m=>{console.log('ERROR',m.message,m.stack);errors.push(m.message)})
p.on('console',m=>{if(m.type()==='error'){console.log(m.text());errors.push(m.text())}})
p.on('request',r=>{if(!r.url().startsWith('file:')&&!r.url().startsWith('data:'))errors.push(r.url())})
await p.goto(require('url').pathToFileURL(path.resolve('../outputs/Vesper.html')).href)
await p.waitForSelector('#hud:not([hidden])')
await p.waitForTimeout(700)
await p.click('#walkStart')
await p.evaluate(()=>{
 window.steps=[]
 new MutationObserver(()=>{const n=Number(document.getElementById('wRange').value);if(!steps.includes(n))steps.push(n)}).observe(document.getElementById('wLabel'),{subtree:true,characterData:true,childList:true})
})
await p.click('#wSpeed');await p.click('#wPlay')
await p.waitForFunction(()=>document.getElementById('name').textContent==='Vesper takes flight',undefined,{timeout:61000})
let steps=await p.evaluate(()=>steps)
console.log('Stepped',steps)
assert.deepEqual(steps,Array.from({length:49},(_,i)=>i))
await p.waitForTimeout(4650)
await p.screenshot({path:'walkFinal.jpg',type:'jpeg',quality:93})
await p.click('#wExit')
const st=await p.evaluate(()=>JSON.parse(localStorage.getItem('vesper.clockwork.1')))
console.log('after playback',st)
assert.equal(st.won,false);assert.equal(st.solved.some(Boolean),false);assert.deepEqual(errors,[])
}finally{await b.close()}
})()
