const fs=require('fs'), esbuild=require('esbuild'), read=p=>fs.readFileSync(p,'utf8'),url=(type,p)=>'data:'+type+';base64,'+fs.readFileSync(p).toString('base64')
const qa=process.argv.includes('qa')
const js=esbuild.buildSync({entryPoints:['play.js'],bundle:true,minify:true,format:'iife',platform:'browser',target:'es2020',define:{QA:String(qa)},write:false,legalComments:'inline'}).outputFiles[0].text
let font=(name,weight=500,style='normal')=>url('font/woff2','node_modules/@fontsource/'+name+'/files/'+name+'-latin-'+weight+'-'+style+'.woff2')
const licenses=['three','@fontsource/cinzel','@fontsource/cormorant-garamond'].map(n=>read('node_modules/'+n+'/LICENSE')).join('\n')
let html=read('ui.html').replace('@ROMAN@',font('cinzel')).replace('@SERIF@',font('cormorant-garamond',600)).replace('@ATELIER@',url('image/png','atelier.png')).replace('@NOTES@',()=>licenses+'\nWorkshop plate • built-in imagegen\n'+read('atelier.txt')).replace('@JS@',()=>js.replace(/<\/script/ig,'<\\/script'))
fs.writeFileSync(qa?'qa.html':'../outputs/Vesper.html',html);console.log('Built',qa?'test':'release',html.length)
