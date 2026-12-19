import {edition,move,song,hours,order,numerals} from './logic'
export function solution(version=0){
 const s={...edition(version),code:0,flash:-1,step:0,drive:0,charge:0}
 const snapshot=()=>JSON.parse(JSON.stringify(s))
 let seq=[{f:0,k:-1,caption:'Align the three jewels at twelve. Start with the outer ring.',snapshot:snapshot()}]
 function act(f,k,caption,done){
   const result=move(s,f,k)
   if(result===null)throw Error('invalid demonstration move')
   if(result){
    if(f===4)s.won=true;else s.solved[f]=true
   }
   seq.push({f,k,solved:result,caption:result?done:caption,snapshot:snapshot()})
 }
 const rings=['outer','middle','inner']
 for(let k=0;k<3;k++){
   let count=(12-s.dials[k]%12)%12
   for(let j=0;j<count;j++)act(0,k,
    'Turn the '+rings[k]+' ring clockwise. '+['The middle ring follows.','The inner ring turns back.','Only this jewel moves.'][k]+'  ('+(j+1)+'/'+count+')',
    'All three jewels meet at twelve. The moon holds '+numerals[hours[0]-1]+'.')
 }
 const labels=['top','upper right','lower right','lower left','upper left']
 for(let mask=0;mask<32;mask++){
   let a={lamps:s.lamps.slice()}
   for(let n=0;n<5;n++)if(mask&1<<n)move(a,1,n)
   if(a.lamps.every(Boolean)){
     for(let n=0;n<5;n++)if(mask&1<<n)act(1,n,'Tap the '+labels[n]+' flower. Both neighbors change with it.',
       'Tap the '+labels[n]+' flower to light all five. The sun holds '+numerals[hours[1]-1]+'.')
     break
   }
 }
 const path=[5,0,1,6,11,12,7,8,3,4,9]
 for(const k of path){
   let p=k===6?2:4,count=(p-s.tiles[k]%p)%p
   for(let j=0;j<count&&!s.solved[2];j++)act(2,k,
    'Turn row '+(Math.floor(k/5)+1)+', column '+(k%5+1)+' clockwise. '+(j+1===count?'Follow the light.':(count-j-1)+' more '+(count-j>2?'turns.':'turn.')),
    'The last bend connects the two gems. The star holds '+numerals[hours[2]-1]+'.')
 }
 song.forEach((n,i)=>act(3,n,'Play key '+(n+1)+' from the left.   '+song.map((a,j)=>i===j?'['+(a+1)+']':a+1).join(' · '),
   'Finish on key '+(n+1)+'. The planet holds '+numerals[hours[3]-1]+'.'))
 const signs=['moon','sun','star','planet']
 order.forEach((n,i)=>act(4,hours[n]-1,'Press '+numerals[hours[n]-1]+' for the '+signs[n]+'. Count '+(i+1)+' gold '+(i?'dots.':'dot.'),
   'Press '+numerals[hours[n]-1]+' for the sun. The vault opens.'))
 if(!s.won||!s.solved.every(Boolean))throw Error('invalid walkthrough')
 return seq
}
