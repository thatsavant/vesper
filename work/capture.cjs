const {chromium}=require('playwright-core')
const fs=require('fs'),path=require('path'),{spawn}=require('child_process'),{once}=require('events')
const test=process.argv.includes('sample'),bench=process.argv.includes('bench'), fps=30, duration=96
;(async()=>{
let b=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
try{
const p=await b.newPage({viewport:test?{width:960,height:450}:{width:2304,height:1080},offline:true})
let err=false
p.on('pageerror',m=>{console.log('ERROR',m.message,m.stack);err=true})
p.on('console',m=>{console.log(m.text().slice(0,1250));if(m.type()==='error')err=true})
await p.goto(require('url').pathToFileURL(path.resolve('film.html')).href)
await p.waitForFunction(()=>window.filmReady,undefined,{timeout:12000})
let frames=test?[1,2,3.3,5,8.4,9.9,11,13,14,16,19.4,21,23.8,25.8,27.44,30,31.5,34.68,37.6,39.5,41,45,50.6,53.3,54.8,58.7,64,65,68.4,71,73.5,75.8,77.36,79.32,82.13,83.7,85.3,86.8,89.6,93.5].map(t=>Math.round(t*fps)):Array.from({length:bench?60:fps*duration},(_,i)=>i)
let encoder,finished
if(!test){
 let file=bench?'bench.mp4':'silent.mp4'
 encoder=spawn(process.env.FFMPEG_PATH||'ffmpeg',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-vf','scale=out_color_matrix=bt709:in_range=full:out_range=limited,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','fast','-threads','8','-crf','16','-movflags','+faststart',file],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 finished=once(encoder,'exit')
}
let start=Date.now()
for(let n of frames){
 let jpg=Buffer.from(await p.evaluate(([n,fps])=>take(n,fps),[n,fps]),'base64')
 if(err||jpg.length<5000)throw Error('failed '+n)
 if(test)fs.writeFileSync('still'+n+'.jpg',jpg)
 else{
 if(!encoder.stdin.write(jpg))await once(encoder.stdin,'drain')
 if(n%150===0||n===frames.at(-1)){console.log(n,((Date.now()-start)/1000).toFixed(2)+'s');fs.writeFileSync('progress.txt',n+' '+((Date.now()-start)/1000).toFixed(2)+'s')}
 }
}
if(encoder){encoder.stdin.end();console.log('encode',await finished)}
}finally{await b.close()}
})()
