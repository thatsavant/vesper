export const names=['The Meridian','Night Garden','The Lightworks','Crystal Chimes','The Astral Crown']
export const numerals=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII']
export const icons=[
'M15 2 A13 13 0 1 0 28.9 21.2 A12.5 12.5 0 0 1 15 2 Z M21.5 5 L23 10 L28 11.5 L23 13 L21.5 18 L20 13 L15 11.5 L20 10 Z',
'M23 16 A7 7 0 1 1 9 16 A7 7 0 1 1 23 16 M16 1 V6 M16 26 V31 M1 16 H6 M26 16 H31 M5.4 5.4 L9 9 M23 23 L26.6 26.6 M5.4 26.6 L9 23 M23 9 L26.6 5.4 M12 16 A4 4 0 1 1 20 16 A4 4 0 1 1 12 16',
'M16 1 L19 11 L26.4 5.6 L21 13 L31 16 L21 19 L26.4 26.4 L19 21 L16 31 L13 21 L5.6 26.4 L11 19 L1 16 L11 13 L5.6 5.6 L13 11 Z M16 12 L19 16 L16 20 L13 16 Z',
'M26 16 A10 10 0 1 1 6 16 A10 10 0 1 1 26 16 M6 18 C-8 29 10 26 22 17 C36 8 31 5 23 9 M9 18 Q14 17 22 11',
'M3 10 L9 16 L16 5 L23 16 L29 10 L26 24 H6 Z M7 27 H25 M16 13 L13 18 L16 21 L19 18 Z']
export const hours=[8,3,11,6], order=[2,0,3,1], song=[0,3,1,4,2,1]
export const pipes=[6,12,10,6,12,9,5,6,9,3,3,3,9,10,9]
export const id='vesper.clockwork.1'
const editions=[
 [[8,3,11,6],[0,3,1,4,2,1],[8,2,3],[0,1,3,4]],
 [[7,12,5,10],[2,4,3,0,2,1],[5,7,2],[1,2,3,4]],
 [[9,4,7,1],[1,2,0,3,4,0],[7,9,10],[0,2,3,4]],
 [[2,10,4,9],[3,0,2,1,4,2],[4,9,8],[0,1,2,4]],
 [[11,1,7,5],[4,1,0,2,3,2],[9,3,1],[0,1,2,3]]
]
export function edition(index=0){
 const tag=(index%editions.length+editions.length)%editions.length
 const [numbers,melody,dials,switches]=editions[tag]
 hours.splice(0,4,...numbers);song.splice(0,6,...melody)
 let s=fresh();s.version=tag;s.dials=dials.slice();s.lamps.fill(true)
 for(let n of switches)move(s,1,n)
 if(tag)s.tiles=s.tiles.map((v,i)=>(v+tag*(1+Math.floor(i/4))+(i%2))%4)
 return s
}
export function fresh(){return {solved:[false,false,false,false],dials:[8,2,3],lamps:[false,true,true,true,false],tiles:[1,2,0,2,1,3,1,3,2,1,2,0,1,1,2],won:false,muted:false}}
export function conduit(tiles){
 const masks=tiles.map((a,i)=>{let d=a&3;return ((pipes[i]<<d)|(pipes[i]>>(4-d)))&15})
 let on=Array(15).fill(false),stack=(masks[5]&8)?[5]:[]
 while(stack.length){
   let i=stack.pop();if(on[i])continue
   on[i]=true
   for(let j=0;j<4;j++){
    if(!(masks[i]&(1<<j))||i%5===4&&j===1||i%5===0&&j===3)continue
    let k=i+[-5,1,5,-1][j];if(masks[k]&(1<<((j+2)%4)))stack.push(k)
   }
 }
 return {on,win:on[9]&&!!(masks[9]&2)}
}
export function move(st,f,k,d=1){
 if(f===0){
   st.dials[k]+=d;if(k<2)st.dials[k+1]+=k?-d:d
   return st.dials.every(n=>n%12===0)
 }
 if(f===1){
  for(let i of [4,5,6])st.lamps[(k+i)%5]=!st.lamps[(k+i)%5]
  return st.lamps.every(Boolean)
 }
 if(f===2){st.tiles[k]+=d;return conduit(st.tiles).win}
 if(f===3){if(song[st.step]===k)return ++st.step===song.length;st.step=0;return null}
 if(f===4){if(hours[order[st.code]]===k+1)return ++st.code===4;st.code=0;return null}
}
export const guide=[
 'Turn the three rings to line up their jewels at twelve.',
 'Light all five flowers. Each tap flips three lights.',
 'Turn the pipes to carry light from left to right.',
 'Repeat the melody on the five crystal keys.',
 'Press the seals’ hours in the order of the gold dots.'
]
export function hints(f,s){
 const dial=k=>((12-s.dials[k])%12+12)%12
 let k=s.dials.findIndex(x=>x%12),lamp=0
 for(let i=0;i<32;i++){let b={lamps:s.lamps.slice()};for(let j=0;j<5;j++)if(i&(1<<j))move(b,1,j);if(b.lamps.every(Boolean)){lamp=i;break}}
 const nextLamp=['top','upper right','lower right','lower left','upper left'].filter((v,i)=>lamp&(1<<i))
 const path=[5,0,1,6,11,12,7,8,3,4,9],tile=path.find(i=>s.tiles[i]%(i===6?2:4)!==0)
 let left=s.solved.findIndex(x=>!x)
 if(f===-1||f===4&&left!==-1)return left===-1?['All four seals are free. Inspect the clock on the lid.']:['There’s a mechanism on each side. Select a seal below to go straight to it.','Try '+names[left]+'. Its symbol is the '+['moon','sun','star','planet'][left]+'.']
 return [
 ['Each jewel belongs to a separate ring. Aim for the gold point at the top.','Work inward. The outer ring turns the middle with it. The middle turns the inner one backwards.','Turn the '+['outer','middle','inner'][k]+' ring clockwise '+dial(k)+' more '+(dial(k)===1?'step.':'steps.')],
 ['Each flower flips itself and its two immediate neighbors. A bright violet flower is on.','Order doesn’t matter. Tapping a flower twice cancels the change.','From here, tap each of these once. '+nextLamp.join(' · ')],
 ['The violet light flows only through connected openings. Follow its leading edge.','From the left, bend the light up. Bring it down through the second column, then climb again in the third.','Count from the top left. Turn row '+(Math.floor(tile/5)+1)+', column '+(tile%5+1)+' until the openings face '+({6:'right and down',12:'down and left',9:'left and up',3:'up and right',5:'up and down'})[pipes[tile]]+'.'],
 ['Select Replay and follow the light. You can play the tune without sound.','Count keys from left to right, starting with 1. The first three notes are '+song.slice(0,3).map(n=>n+1).join(', ')+'.','Play '+song.map(n=>n+1).join(' · ')+', from left to right.'],
 ['Match the four symbols here to the seals you collected. The gold dots tell you which symbol comes first.','Read the star first, then the moon, planet and sun. Use their hours on the clock.','Press '+order.map(i=>numerals[hours[i]-1]).join(' · ')+' on the clock.']
 ][f]
}
