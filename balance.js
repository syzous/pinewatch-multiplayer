// Run the real simulation with repeatable late-game loadouts. Setup materials
// stand in for earlier days. No resources or units are granted during the run.
const match=require('./game')
function runDefense(players,upgrades,day,seed=730,nights=1,fortified=false,guardFlanks=false){
 const game=match(()=>((seed=seed*16807%2147483647)/2147483647))
 const {s}=game,keep=s.build[0]
 for(let id=1;id<=players;id++)game.join(id)
 const hero=s.players[0]
 function improve(building,times){
  for(let i=0;i<times;i++)game.input(1,{a:'Upgrade',target:building.id})
 }
 if(upgrades){
  s.studies=upgrades>=3||nights>1?[0,1,2,3]:[0,2]
  s.bag=[5000,5000,1000,500,500]
  if(fortified){
   // Compare the original two batteries with six additional flank towers.
   if(guardFlanks){
    const {x,y}=hero
    for(let dy=-1;dy<=1;dy++)for(const dx of [-6,6]){
     hero.x=dx;hero.y=dy
     game.input(1,{a:'Tower',x1:dx,y1:dy})
    }
    Object.assign(hero,{x,y})
    s.bag=[5000,5000,1000,500,500]
   }
   for(let x=-5;x<=5;x++)for(const y of [-3,3])game.input(1,{a:'Tower',x1:x,y1:y})
  }
  for(const b of s.build){
   if(b===keep||b.kind==='Tower')improve(b,upgrades)
   if(upgrades>=3&&['Gate','Wall'].includes(b.kind))game.input(1,{a:'Reinforce',target:b.id})
  }
  for(const p of s.players){
   p.gun=true
   game.configure(p,{level:10,blade:1+upgrades,Bow:Math.min(4,upgrades),Armor:3,Shield:3})
  }
  game.configure(hero,{troops:2,count:fortified?16:upgrades*2,Archers:3,Guards:3})
  if(fortified)for(let i=0;i<3;i++)game.configure(hero,{troops:2,count:12})
  if(fortified){
   for(const ally of s.players.slice(1))game.configure(ally,{troops:2,count:16})
   for(const u of s.units)if(u.owner&&u.kind==='Archer'){
    u.lv=4;u.company='Hawkeye Lodge';u.veteran=true
   }
   game.configure(hero,{Archers:4})
  }
  if(nights>1){
   for(const [a,x1,y1] of [['Farm',-2,1],['Lodge',2,1],['Sawmill',2,2],['Workshop',-2,2],['Chapel',2,0]]){
    game.input(1,{a,x1,y1})
    const b=s.build.at(-1)
    if(b.kind!==a)throw Error('Failed to place '+a)
    improve(b,3)
   }
  }
  s.bag=[nights>1?160:100,40,12,20,40]
 }
 game.configure(hero,{day,night:1})
 const initial=s.build.length
 let lastRally=0
 while(!s.over&&s.day<day+nights){
  if(upgrades&&s.night&&lastRally!==s.day){
   game.input(1,{a:'Rally'})
   lastRally=s.day
  }
  game.step()
 }
 return {players,day,nights,upgrades,survived:!s.over,keepHP:keep.hp,lost:initial-s.build.length,banners:s.banners,kills:s.kills}
}
module.exports=runDefense
if(require.main===module){
 const outcomes=[]
 for(const n of [1,4,8,16]){
  for(const upgrades of [0,2,4])outcomes.push(runDefense(n,upgrades,101))
  outcomes.push(runDefense(n,4,99,730,3))
 }
 console.table(outcomes)
}
