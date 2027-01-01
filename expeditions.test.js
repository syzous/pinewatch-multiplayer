const test=require('node:test'),assert=require('node:assert/strict'),match=require('./game')
function setup(players=1,day=10,size=87){
 let seed=13
 const m=match(()=>((seed=seed*16807%2147483647)/2147483647),null,false,size)
 for(let i=1;i<=players;i++)m.join(i)
 const {s}=m,p=s.players[0]
 m.configure(p,{day,night:0,waves:0,patrols:0,enemyDamage:0})
 const start=(index,id=1)=>m.input(id,{a:'Journey',index,day:s.day})
 const tick=n=>{while(n--)m.step()}
 return {m,s,p,start,tick}
}
test('one shared expedition per day with teammate handoff and atomic purchases',()=>{
 const {m,s,p,start,tick}=setup(2,10,257)
 start(0);start(1,2)
 const j=s.journey
 assert.equal(j.index,0)
 assert.equal(m.publicView().journey.sites.length,3)
 for(const [i,site] of j.sites.entries()){
  Object.assign(s.players[i%2],site)
  tick(40)
  assert.equal(j.step,i+1)
 }
 assert.equal(s.guild.seals,1)
 start(2);assert.ok(!s.journey)
 const buy={a:'Charter',index:0,rank:0,wins:1}
 m.input(1,buy);assert.equal(s.guild.seals,1)
 Object.assign(p,{x:0,y:1})
 m.input(1,buy);m.input(1,buy)
 assert.equal(s.guild.ranks[0],1);assert.equal(s.guild.seals,0)
 m.configure(p,{day:11,night:0})
 start(1);assert.equal(s.journey.index,1)
})
test('a save keeps expedition progress and timeout removes only mission enemies',()=>{
 const {m,s,p,start,tick}=setup()
 start(1)
 Object.assign(p,s.journey.sites[0])
 tick(10)
 const restored=match(Math.random,m.save()),state=restored.s
 assert.equal(state.journey.held,10)
 assert.equal(state.journey.waves,1)
 state.journey.end=state.tick+1;restored.step()
 assert.ok(!state.journey)
 assert.equal(state.guild.seals,0)
 assert.ok(!state.units.some(u=>u.journeyId))
 assert.ok(state.units.some(u=>u.enemy))
})
test('watch requires both time in the ring and all ambushes cleared',()=>{
 const {s,p,start,tick}=setup()
 start(1);const j=s.journey
 p.auto=false
 Object.assign(p,j.sites[0]);tick(100)
 Object.assign(p,{x:0,y:1});tick(100)
 assert.equal(j.held,100)
 Object.assign(p,j.sites[0]);tick(400)
 assert.equal(j.waves,3);assert.equal(s.guild.seals,0)
 for(const u of s.units)if(u.journeyId)u.hp=0
 tick(1);assert.equal(s.guild.seals,2)
})
test('guardian can be defeated without consuming a shrine or regular boss kill',()=>{
 const {s,p,start,tick,m}=setup()
 start(2);assert.ok(!s.journey.guardian)
 Object.assign(p,s.journey.sites[0],{auto:false})
 tick(1)
 const guardian=s.units.find(u=>u.journeyId)
 assert.equal(guardian.kind,'Guardian')
 // A randomized site may place the guardian diagonally outside sword reach.
 guardian.hp=1;p.cd=0;p.gun=true
 m.input(1,{fire:true,x1:guardian.x,y1:guardian.y})
 tick(5)
 assert.equal(s.guild.seals,3);assert.ok(!s.journey)
 assert.equal(s.crowns,0);assert.ok(!s.shrines.some(o=>o.cleared))
})
test('locked and stale expedition starts are ignored',()=>{
 const {s,start,p,m}=setup(1,9)
 start(1);assert.ok(!s.journey)
 m.configure(p,{day:10,boss:0})
 start(2);start(-1);start(9);m.input(1,{a:'Journey',index:0,day:9})
 assert.ok(!s.journey)
})
test('shared upgrades cap at rank three and emergency repairs cannot be billed twice',()=>{
 const {s,m,p}=setup(2)
 s.guild={ranks:[0,0,0],wins:4,seals:10,day:10}
 const buy=(index,rank,id=1)=>m.input(id,{a:'Charter',index,rank,wins:4})
 for(let rank=0;rank<4;rank++)buy(2,rank)
 assert.equal(s.guild.ranks[2],3);assert.equal(s.guild.seals,4)
 const wall=s.build.find(b=>b.kind==='Wall'),gate=s.build.find(b=>b.kind==='Gate')
 wall.hp=10;gate.hp=gate.max-50
 buy(3,0);buy(3,0,2)
 assert.equal(wall.hp,160);assert.equal(gate.hp,gate.max)
 assert.equal(s.guild.seals,3)
 buy(0,0)
 s.build[0].hp-=100
 const hp=s.build[0].hp
 Object.assign(p,{x:0,y:1})
 m.input(1,{a:'Repair',target:s.build[0].id})
 for(let i=0;i<8;i++)m.step()
 assert.equal(s.build[0].hp,hp+40)
})

test('day three co-op signals need simultaneous presence and prevent conflicting assignments',()=>{
 const {s,m,start,tick}=setup(2,3,257)
 s.realm='forest'
 start(1);assert.ok(!s.journey)
 start(3)
 const {sites,id}=s.journey
 assert.equal(sites.length,2)
 const claim=i=>m.input(i,{a:'Volunteer',target:id,label:'A'})
 claim(1);claim(2)
 assert.equal(sites[0].assigned,1)
 const move=(i,o)=>Object.assign(s.players[i],{x:o.x,y:o.y})
 move(0,sites[0]);tick(110)
 assert.ok(!sites[0].done)
 move(0,{x:0,y:0});move(1,sites[1]);tick(105)
 assert.equal(sites[0].progress,0)
 move(0,sites[0]);tick(100)
 assert.equal(s.guild.seals,2)
 assert.ok(!s.journey)
})
test('disconnected volunteers release their markers and solo heroes can finish sequentially',()=>{
 const {s,m,p,start,tick}=setup(2)
 start(3)
 const {id,sites}=s.journey
 m.input(2,{a:'Volunteer',target:id,label:'B'})
 m.connection(2,false)
 tick(1)
 assert.equal(sites[1].assigned,undefined)
 for(const site of sites){
  Object.assign(p,{x:site.x,y:site.y})
  tick(100)
  assert.ok(site.done)
 }
 assert.equal(s.guild.wins,1)
})
test('refugees wait for an escort, survive reload, and make it through the gates',()=>{
 const {m,s,p,start,tick}=setup()
 start(4)
 const site=s.journey.sites[0]
 Object.assign(p,{x:site.x,y:site.y});tick(10)
 assert.ok(site.rescued)
 Object.assign(p,{x:0,y:2})
 const x=site.x,y=site.y
 tick(10);assert.deepEqual([site.x,site.y],[x,y])
 const restored=match(Math.random,m.save()),r=restored.s
 let ambushes=0
 for(const villager of r.journey.sites){
  for(let i=0;i<800&&!villager.done;i++){
   Object.assign(r.players[0],{x:villager.x,y:villager.y})
   restored.step()
   if(villager.fighting){
    ambushes++
    for(const f of r.units)if(f.journeyId)f.hp=0
   }
  }
  assert.ok(villager.done)
 }
 assert.equal(ambushes,2)
 assert.equal(r.guild.seals,3)
})
test('siege crews block sabotage and victory stops artillery for 90 seconds',()=>{
 const {s,p,start,tick}=setup()
 start(5)
 const {sites,id}=s.journey
 for(const o of sites){
  Object.assign(p,{x:o.x,y:o.y,auto:false})
  tick(5)
  assert.ok(o.guards>0)
  assert.equal(o.progress,0)
  for(const f of s.units)if(f.journeyId===id&&f.crew===o.label)f.hp=0
  tick(60)
  assert.ok(o.done)
 }
 assert.equal(s.guild.silenceUntil,s.tick+1800)
 const gun={kind:'Ogre',id:9202,x:0,y:6,hp:900,max:900,enemy:true,role:'artillery',cd:40,rockfall:s.tick+4,marks:[{x:0,y:1}]}
 s.units.push(gun)
 tick(1)
 assert.ok(!gun.rockfall)
})

test('a full party can split into four signal squads on a 257 map',()=>{
 const {m,s,start,tick}=setup(16,3,257)
 s.realm='isles'
 start(3)
 const j=s.journey
 assert.equal(j.sites.length,4)
 for(const [i,site] of j.sites.entries()){
  m.input(i+1,{a:'Volunteer',target:j.id,label:site.label})
  Object.assign(s.players[i],{x:site.x,y:site.y})
 }
 tick(99)
 assert.ok(s.journey)
 assert.deepEqual(m.publicView().journey.sites.map(o=>o.assigned),[1,2,3,4])
 tick(1)
 assert.equal(s.guild.seals,2)
 start(5)
 assert.ok(!s.journey)
})
