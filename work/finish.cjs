const fs=require('fs'), path=require('path'),{spawnSync}=require('child_process')
const ff=process.env.FFMPEG_PATH||'ffmpeg'
const file='../outputs/Vesper-Solve.mp4'
function run(args){
 const r=spawnSync(ff,['-hide_banner','-y',...args],{windowsHide:true,encoding:'utf8'})
 if(r.status!==0){console.error(r.stderr);process.exit(1)}
 return r.stderr
}
console.log(run(['-i','silent.mp4','-i','film.wav','-f','ffmetadata','-i','chapters.txt','-map','0:v:0','-map','1:a:0','-map_metadata','2','-map_chapters','2','-c:v','copy','-c:a','aac','-b:a','320k','-ar','48000','-movflags','+faststart',file]).split('Output #0').pop().split('frame=')[0])
console.log('bytes',fs.statSync(file).size)
let info=run(['-xerror','-i',file,'-af','volumedetect','-vf','blackdetect=d=1.0:pix_th=.06,freezedetect=n=-55dB:d=1.4','-f','null','-'])
console.log(info.replace(/frame=.*?\r/g,'').slice(-3600))
