const test=require('node:test')
const assert=require('node:assert/strict')
const match=require('./game')
function setup(){
 let seed=55
 const game=match(()=>((seed=seed*16807%2147483647)/2147483647))
 game.join(1)
 game.s.bag=[5000,5000,5000,5000,5000]
 return game
}
test('an assigned miner ignores group orders and replacements inherit the post across saves',()=>{
 const {s,input,step,save}=setup()
 const [a,b]=s.units.filter(u=>u.kind==='Villager')
 const mine={kind:'Mine',id:9999,ore:0,x:-3,y:1,hp:400,max:400,lv:1}
 s.build.push(mine)
 input(1,{a:'Move',ids:[a.id],target:mine.id,x1:mine.x,y1:mine.y})
 input(1,{a:'Assign',ids:[a.id,b.id],resource:0})
 input(1,{a:'Hold',ids:[a.id,b.id],x1:0,y1:0})
 assert.equal(a.workSite,mine.id)
 assert.ok(!a.hold&&b.hold)
 input(1,{a:'Assign',ids:[b.id],resource:4})
 a.hp=b.hp=0
 step()
 const restored=match(Math.random,save())
 for(let i=0;i<810;i++)restored.step()
 const team=restored.s.units.filter(u=>u.kind==='Villager')
 assert.ok(team.some(u=>u.job?.k===4))
 assert.ok(team.some(u=>u.workSite===mine.id&&!u.marching))
})
test('ordinary buildings temporarily cover resources',()=>{
 const {s,input}=setup()
 const node={x:2,y:1,k:0,ready:0}
 s.nodes.push(node)
 input(1,{a:'Warehouse',x1:2,y1:1})
 const b=s.build.at(-1)
 assert.equal(b.coveredNode,node)
 assert.ok(!s.nodes.includes(node))
 input(1,{a:'Demolish',target:b.id,level:1,refund:[0,0]})
 assert.ok(s.nodes.includes(node))
})
test('specialist buildings auto train at cost and respect pause',()=>{
 for(const [kind,specialty,gold] of [['Stable','Cavalry',24],['Tavern','Crossbowman',20]]){
  const {s,input,step}=setup()
  s.build[0].lv=4
  input(1,{a:kind,x1:2,y1:1})
  const b=s.build.at(-1)
  const pause=paused=>input(1,{a:'Maintenance',target:b.id,paused})
  step();b.recruitAt=2;pause(true);step()
  assert.ok(!s.units.some(u=>u.source===b.id))
  const before=s.bag[1]
  pause(false);step()
  assert.ok(s.units.some(u=>u.source===b.id&&u.specialty===specialty))
  assert.equal(before-s.bag[1],gold)
 }
})
test('hero stat purchases require progression and have a hard cap',()=>{
 const {s,input}=setup(),p=s.players[0]
 for(let i=0;i<4;i++)for(const a of ['Blade','Vitality'])input(1,{a})
 assert.equal(p.max,160);assert.equal(p.blade,2)
 p.rankLevel=50;s.build[0].lv=15
 const before=s.bag[1];input(1,{a:'Blade'})
 assert.equal(before-s.bag[1],20)
 for(let i=0;i<20;i++)for(const a of ['Blade','Vitality'])input(1,{a})
 assert.equal(p.blade,9);assert.equal(p.max,440)
})
test('several ranks of attackers arrive beyond an expanded perimeter on multiple fronts',()=>{
 let previous=0
 for(const day of [19,20,29,37,100,1000]){
  const {s,input,step,configure}=setup(),p=s.players[0]
  for(const sign of [-1,1])for(let i=-5;i<=5;i++){
   for(const [x,y] of [[i,sign*18],[sign*18,i]]){
    p.x=x;p.y=y
    input(1,{a:'Wall',x1:x,y1:y})
   }
  }
  p.x=0;p.y=2
  configure(p,{day,night:1})
  for(let i=0;i<40;i++)step()
  const army=s.units.filter(u=>u.horde)
  if(day<20){assert.equal(army.length,0);continue}
  assert.ok(army.length>previous)
  previous=army.length
  if(day===37)assert.ok(army.length>=60&&new Set(army.map(u=>u.front)).size===3)
  assert.ok(new Set(army.map(u=>u.front)).size>=2)
  assert.ok(army.every(u=>Math.max(Math.abs(u.x),Math.abs(u.y))>18))
  assert.ok(army.some(u=>u.role==='breaker')&&army.some(u=>u.role==='mender'))
 }
})
test('keep level eight opens one hidden shared hunt, with saved progress and a guarded entrance',()=>{
 const {s,input,step,save,publicView}=setup(),p=s.players[0]
 input(1,{a:'CrownHunt'});assert.ok(!s.crownHunt)
 s.build[0].lv=8
 input(1,{a:'CrownHunt'});input(1,{a:'CrownHunt'})
 const sites=s.camps.filter(c=>c.crownRank)
 assert.equal(sites.length,1)
 assert.ok(!publicView().camps.some(c=>c.crownRank))
 p.x=sites[0].x;p.y=sites[0].y
 step()
 assert.ok(sites[0].defenders>=5)
 assert.equal(match(Math.random,save()).s.crownHunt.room,1)
})
test('a squad can finish all three chambers and claim one team reward per day',()=>{
 const {s,input,step,join}=setup()
 join(2)
 const [p,q]=s.players
 s.build[0].lv=8
 input(1,{a:'CrownHunt'})
 const vault=s.camps.find(c=>c.crownRank)
 Object.assign(p,{x:vault.x,y:vault.y,gun:true,blade:500,max:10000,hp:10000})
 for(let i=0;i<900&&vault.hp;i++)step()
 assert.equal(vault.hp,0)
 assert.equal(s.crownHunt.room,3)
 assert.ok(s.crownHunt.open)
 input(1,{e:true});step()
 assert.equal(s.crownWins,1)
 assert.ok(q.hoard.some(item=>item.grade>=4))
 input(2,{a:'CrownHunt'})
 assert.ok(!s.crownHunt)
})
