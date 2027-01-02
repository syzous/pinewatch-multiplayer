const test=require('node:test')
const assert=require('node:assert/strict')
const match=require('./game')
const nightLevel=require('./night')
function setup(dev=false){
 let seed=730
 const m=match(()=>((seed=seed*16807%2147483647)/2147483647),null,dev)
 m.join(1)
 return m
}
test('calendar jumps keep the simulation tick and launch one raid',()=>{
 const m=setup(),s=m.s,p=s.players[0]
 m.configure(p,{day:5,night:1,nightSeconds:10,daySeconds:15,escortCount:3})
 assert.equal(s.tick,0)
 assert.equal(s.left,10)
 assert.equal(s.day,5)
 assert.ok(s.raid.major)
 const leader=s.raid.leader
 assert.equal(s.units.filter(u=>u.escort===leader&&!u.flank).length,3)
 m.configure(p,{left:1})
 assert.equal(s.raid.leader,leader)
 for(let i=0;i<20;i++)m.step()
 assert.deepEqual([s.day,s.night,s.left,s.raid.start],[6,false,15,320])
 const restored=match(Math.random,m.save())
 restored.step()
 assert.equal(restored.s.day,6)
 assert.equal(restored.s.left,15)
 assert.equal(nightLevel(300,300,200),1)
 assert.equal(nightLevel(500,300,200),0)
})
test('optional survival limit ends at dawn with the keep intact',()=>{
 const m=setup(),s=m.s
 m.configure(s.players[0],{day:7,limit:7,night:1,left:1,waves:0})
 assert.equal(s.raid.leader,undefined)
 for(let i=0;i<20;i++)m.step()
 assert.ok(s.over&&s.completed&&s.build[0].hp)
 assert.equal(s.day,7)
})
test('host permissions, bounds and succession are enforced by the simulation',()=>{
 for(const enabled of [false,true]){
  const m=setup(enabled),s=m.s
  m.join(2)
  const set=(id,changes)=>m.input(id,{a:'Dev',changes})
  set(2,{day:9})
  set(1,{day:9,Food:-1})
  set(1,{day:9,unknown:1})
  assert.equal(s.day,1)
  set(1,{day:3})
  assert.equal(s.day,enabled?3:1)
  m.leave(1)
  set(2,{day:4})
  assert.equal(s.day,enabled?4:1)
 }
})
test('inventory, level, army, and gather changes take effect',()=>{
 const m=setup(),s=m.s,p=s.players[0]
 p.max+=40
 m.configure(p,{Food:30,Water:0,Iron:40,Sword:4,Archers:2,level:3,health:50,keep:50,strength:60,troops:2,count:3,gather:2,regrow:5})
 assert.deepEqual([p.max,p.hp,p.equipped[0],s.materials[0],s.bag[4]],[176,88,4,40,30])
 assert.equal(s.build[0].hp,s.build[0].max/2)
 assert.equal(s.units.filter(u=>u.kind==='Archer'&&u.max===50).length,3)
 const node={x:p.x,y:p.y,k:3,ready:0}
 s.nodes.unshift(node)
 m.input(1,{e:true})
 m.step()
 assert.equal(s.bag[3],0)
 m.step()
 assert.equal(s.bag[3],5)
 assert.equal(node.ready,102)
})
test('all players command shared soldiers and reconnecting keeps the same army',()=>{
 const m=setup(),s=m.s
 m.join(2)
 const g=s.units.find(u=>u.owner===1)
 m.input(2,{a:'Follow',ids:[g.id],x1:0,y1:0})
 assert.ok(g.follow&&g.guide===2)
 m.leave(1)
 m.join(1)
 assert.equal(s.units.filter(u=>u.owner).length,4)
 assert.ok(s.units.includes(g))
})
test('no food lowers strength to 60% and a full meal restores it',()=>{
 const m=setup(),s=m.s
 m.configure(s.players[0],{Food:0,patrols:0,enemyDamage:0})
 for(let i=0;i<1450;i++)m.step()
 assert.equal(s.strength,60)
 s.bag[4]=40
 for(let i=0;i<400;i++)m.step()
 assert.ok(s.strength>60)
})

test('developer grants exceed storage and persist through ticks and solo saves',()=>{
 for(const online of [false,true]){
  const m=setup(online),s=m.s
  const changes={Wood:500000,Gold:400000,Silver:1200000,Water:2000000,Food:800000,Iron:120000,Leather:200000,Essence:50000}
  if(online)m.input(1,{a:'Dev',changes})
  else m.configure(s.players[0],changes)
  m.step()
  const state=online?m.publicView():match(Math.random,m.save()).s
  assert.deepEqual(state.bag,[500000,400000,1200000,2000000,800000])
  assert.deepEqual(state.materials,[120000,200000,50000])
  for(const Gold of [-1,1.5,Number.MAX_SAFE_INTEGER+1]){
   m.configure(s.players[0],{Gold})
   assert.equal(s.bag[1],400000)
  }
 }
})

test('capturing the banner before 28 seconds halves the second attack on the flank',()=>{
 for(const capture of [false,true]){
  const m=setup(),s=m.s,p=s.players[0]
  m.configure(p,{day:10,night:1,patrols:0,enemyDamage:0,damage:capture?100:0})
  const raid=s.raid,captain=s.units.find(u=>u.id===raid.leader)
  const expected=capture?Math.floor(raid.reserves/2):raid.reserves
  if(capture)Object.assign(captain,{x:p.x,y:p.y+.5,hp:1})
  for(let i=0;i<559;i++)m.step()
  assert.equal(!!raid.cleared,capture)
  assert.equal(raid.sent,undefined)
  const lastId=Math.max(...s.units.map(u=>u.id))
  m.step()
  const arrivals=s.units.filter(u=>u.id>lastId&&u.escort===raid.leader)
  assert.equal(arrivals.length,expected)
  assert.equal(arrivals.some(u=>u.role==='artillery'),!capture)
  assert.ok(arrivals.every(u=>u.flank))
  assert.equal(raid.reserves,undefined)
  assert.equal(raid.sent,expected)
 }
})
test('opening and short nights skip reserves, while late captain health levels off',()=>{
 function raid(day,nightSeconds=60){
  const m=setup(),s=m.s
  m.configure(s.players[0],{day,night:1,nightSeconds})
  return {reserves:s.raid.reserves,hp:s.units.find(u=>u.captain).max}
 }
 assert.equal(raid(8).reserves,undefined)
 assert.ok(raid(9).reserves>0)
 assert.equal(raid(100,30).reserves,undefined)
 assert.ok(raid(100).hp>raid(9).hp)
 assert.equal(raid(500).hp,raid(9999).hp)
})
test('night 101 overwhelms passive light defenses but a fortified garrison can survive',()=>{
 const runDefense=require('./balance')
 assert.equal(runDefense(1,0,101).survived,false)
 for(const n of [1,4]){
  assert.equal(runDefense(n,4,101).survived,false)
  assert.equal(runDefense(n,4,101,730,1,true).survived,false)
  const outcome=runDefense(n,4,101,730,1,true,true)
  assert.ok(outcome.survived)
  assert.ok(outcome.lost>0)
 }
})

test('council votes allow edits, resolve once and reject stale choices',()=>{
 const m=setup(),s=m.s
 m.join(2)
 m.configure(s.players[0],{day:5})
 const v=s.ballot
 assert.equal(new Set(v.cards.map(c=>c.key)).size,3)
 const vote=(id,choice)=>m.input(id,{a:'Vote',target:v.id,choice})
 vote(1,5)
 assert.deepEqual(v.votes,{})
 vote(1,0);vote(1,2)
 assert.deepEqual(m.publicView().ballot.votes,{1:2})
 vote(2,1)
 assert.equal(s.ballot,undefined)
 assert.equal(s.blessings[v.cards[1].key],v.cards[1].value)
 vote(1,0)
 assert.equal(Object.keys(s.blessings).length,1)
 assert.equal(setup().s.blessings,undefined)
})
test('a saved draft keeps its cards and settles at the deadline',()=>{
 const m=setup()
 m.configure(m.s.players[0],{day:5,daySeconds:5,left:5})
 const restored=match(Math.random,m.save())
 assert.deepEqual(restored.s.ballot,m.s.ballot)
 for(let i=0;i<100;i++)restored.step()
 assert.equal(restored.s.ballot,undefined)
 assert.deepEqual(restored.s.lastChoice,m.s.ballot.cards[0])
})
test('world events rotate and one-time trades spend shared goods only once',()=>{
 const events=new Set()
 for(let i=0;i<8;i++){
  let seed=51+i
  const m=match(()=>((seed=seed*16807%2147483647)/2147483647))
  m.join(1)
  const s=m.s
  for(let day=3;day<=30;day+=3){
   const prev=s.worldEvent?.key
   m.configure(s.players[0],{day})
   const e=s.worldEvent
   events.add(e.key)
   assert.notEqual(e.key,prev)
   if(e.key==='merchant'){
    s.bag[1]=40
    const before=s.materials?.[0]||0
    for(let n=0;n<2;n++)m.input(1,{a:'Event',target:e.id})
    assert.equal(s.bag[1],15)
    assert.equal(s.materials[0],before+15)
   }
  }
  if(events.size===12)break
 }
 assert.equal(events.size,12)
})
test('raid escorts use the forecast faction on consecutive nights',()=>{
 const m=setup(),s=m.s,seen=new Set()
 for(let day=13;day<55;day++){
  const prev=s.raid.faction
  m.configure(s.players[0],{day,night:0,left:20})
  const faction=s.raid.faction
  assert.notEqual(faction,prev)
  seen.add(faction)
  m.configure(s.players[0],{night:1,left:60})
  assert.equal(s.raid.faction,faction)
  assert.ok(s.units.some(u=>u.escort===s.raid.leader&&u.faction===faction))
  s.units=s.units.filter(u=>!u.enemy)
 }
 assert.equal(seen.size,7)
})
test('milestone bosses arrive, use distinct powers and grant a first-kill bonus',()=>{
 for(const [day,key] of [[5,'bear'],[10,'warlord'],[15,'spider'],[20,'lich'],[30,'dragon'],[50,'titan'],[75,'shadow'],[100,'devourer'],[105,'bear']]){
  const m=setup(),s=m.s,p=s.players[0]
  m.configure(p,{day,night:1,left:43,waves:0,patrols:0,damage:0})
  for(let i=0;i<20;i++)m.step()
  const boss=s.units.find(u=>u.kind==='King')
  assert.equal(boss.boss,key)
  assert.equal(!!boss.mod,day>100)
  Object.assign(boss,{x:p.x,y:p.y+.4,powerAt:s.tick,graves:[{x:1,y:1}]})
  m.step()
  if(key==='spider'||key==='titan'||key==='dragon')assert.equal(boss.spell,key)
  if(key==='shadow')assert.ok(s.units.some(u=>u.mirror))
  if(key==='lich')assert.ok(s.units.some(u=>u.shade))
  if(key==='warlord'||key==='devourer')assert.ok(s.units.some(u=>u.faction==='goblin'))
  m.configure(p,{damage:100})
  boss.hp=1;p.cd=0
  m.step()
  assert.deepEqual(s.relicsWon,[key])
  assert.ok(Object.values(s.blessings).includes(5))
 }
})

test('boss blueprints and the shadow relic require their team unlocks',()=>{
 const m=setup(),s=m.s,p=s.players[0]
 s.build[0].lv=3
 s.bag=[500,500,500,500,500]
 const order=()=>{
  m.input(1,{a:'Hawkeye Lodge',x1:2,y1:1})
  m.input(1,{a:'Ember Tower',x1:-2,y1:1})
  m.input(1,{a:'Relic',index:3})
 }
 order()
 assert.equal(p.relic,-1)
 assert.equal(s.bag[0],500)
 s.relicsWon=['shadow','warlord','dragon']
 order()
 assert.equal(p.relic,3)
 assert.deepEqual(s.build.slice(-2).map(b=>b.plan),['Hawkeye Lodge','Ember Tower'])
 const lodge=s.build.at(-2)
 lodge.next=1
 m.step()
 assert.ok(s.units.some(u=>u.source===lodge.id&&u.kind==='Archer'&&u.veteran))
})

function workCamp(){
 const m=setup(),s=m.s
 s.units=s.units.filter(u=>!u.enemy)
 s.camps=[];s.nodes=[]
 m.configure(s.players[0],{patrols:0,waves:0,boss:0,gather:2})
 const workers=s.units.filter(u=>u.kind==='Villager')
 const assign=(resource,list=workers)=>m.input(1,{a:'Assign',ids:list.map(u=>u.id),resource})
 const advance=n=>{for(let i=0;i<n;i++)m.step()}
 return {m,s,workers,assign,advance}
}
test('villagers reserve distinct nodes, repeat jobs and preserve harvest progress in saves',()=>{
 const {m,s,workers,assign,advance}=workCamp()
 s.players[0].auto=false // The third node is under the hero. Only villagers should harvest here.
 s.nodes=workers.map(u=>({x:u.x,y:u.y,k:0,ready:0}))
 s.nodes.push({x:0,y:2,k:0,ready:0})
 assign(0)
 advance(2)
 assert.notEqual(workers[0].job.target,workers[1].job.target)
 const loaded=match(Math.random,m.save())
 loaded.step();loaded.step()
 assert.equal(loaded.s.bag[0],118)
 advance(140)
 assert.equal(s.bag[0],127)
 assert.equal(workers.reduce((sum,u)=>sum+u.job.total,0),27)
})
test('workers use gates, respect storage caps and resume when capacity opens',()=>{
 const {s,workers,assign,advance}=workCamp(),u=workers[0]
 s.nodes=[{x:10,y:2,k:3,ready:0}]
 s.bag[3]=39
 assign(3,[u])
 advance(1)
 assert.ok(u.path.some(pt=>pt.x===7&&pt.y===0))
 advance(220)
 assert.equal(s.bag[3],40)
 assert.equal(s.nodes[0].remaining,4)
 assert.equal(u.job.state,'Storage full')
 s.bag[3]=30
 advance(220)
 assert.equal(s.bag[3],34)
})
test('team recall persists at dawn, manual orders cancel gathering, soldiers ignore assignments',()=>{
 const {m,s,workers,advance}=workCamp(),u=workers[0]
 m.join(2)
 const guard=s.units.find(v=>v.kind==='Guard')
 s.nodes=[{x:10,y:2,k:3,ready:0}]
 m.input(2,{a:'Assign',resource:3,ids:[u.id,guard.id]})
 advance(110)
 assert.equal(guard.job,undefined)
 assert.ok(u.x>7)
 m.input(1,{a:'RecallWorkers',recall:true})
 advance(150)
 assert.equal(u.job.state,'Recalled')
 assert.ok(Math.hypot(u.x,u.y)<=2)
 m.configure(s.players[0],{day:2})
 advance(1)
 assert.equal(u.job.state,'Recalled')
 m.input(2,{a:'RecallWorkers',recall:false})
 advance(1)
 assert.equal(u.job.state,'Travelling')
 m.input(1,{a:'Hold',ids:[u.id],x1:0,y1:0})
 advance(50)
 assert.equal(u.job,undefined)
 assert.equal(u.hold,true)
})
test('gatherers shelter before night, then resume work at dawn',()=>{
 const {m,s,workers,assign,advance}=workCamp(),u=workers[0]
 s.nodes=[{x:10,y:2,k:3,ready:0}]
 assign(3,[u])
 advance(90)
 m.configure(s.players[0],{left:20})
 advance(400)
 assert.equal(s.night,true)
 assert.equal(u.job.state,'Sheltering')
 assert.ok(Math.hypot(u.x,u.y)<=2)
 assert.equal(s.bag[3],20)
 m.configure(s.players[0],{left:1})
 advance(20)
 assert.equal(u.job.state,'Travelling')
 const waterAtDawn=s.bag[3]
 advance(160)
 assert.equal(s.bag[3]-waterAtDawn,5)
 assert.equal(u.job.total,5)
})

test('gatherers prioritize a chosen tile, flee threats and avoid unexplored nodes',()=>{
 const {m,s,workers,advance}=workCamp(),u=workers[0]
 s.nodes=[{k:2,x:u.x,y:u.y,ready:0},{k:2,x:4,y:1,ready:0},{k:2,x:24,y:10,ready:0}]
 m.input(1,{a:'Assign',resource:2,ids:[u.id],nodeX:4,nodeY:1})
 advance(1)
 assert.deepEqual(u.post,{x:4,y:1})
 s.units.push({id:999,kind:'Imp',hp:10,max:10,enemy:true,x:u.x,y:u.y,cd:100,frozenUntil:1000})
 advance(1)
 assert.equal(u.job.state,'Danger nearby')
 s.units.pop()
 s.nodes.splice(0,2)
 advance(180)
 assert.equal(u.job.state,'No free node')
 assert.equal(u.job.total,0)
})

test('hens give shared eggs once per minute and preserve their timer on reload',()=>{
 const {m,s}=workCamp()
 const hen=s.wildlife.find(a=>a.kind==='Hen'),p=s.players[0]
 p.x=hen.x;p.y=hen.y
 const action={a:'Forage',target:hen.id}
 m.input(1,action);m.input(1,action)
 assert.equal(s.bag[4],26)
 assert.equal(hen.eggAt,1200)
 const saved=match(Math.random,m.save())
 saved.input(1,action)
 assert.equal(saved.s.bag[4],26)
 saved.s.tick=1200
 saved.input(1,action)
 assert.equal(saved.s.bag[4],28)
})
test('wildlife moves, ignores auto attacks, respects walls and synchronizes a single catch',()=>{
 const {m,s,advance}=workCamp()
 m.join(2)
 const rabbit=s.wildlife.find(a=>a.kind==='Rabbit'&&a.y===-6)
 const action={a:'Forage',target:rabbit.id}
 const [p,q]=s.players
 Object.assign(p,{gun:true,x:rabbit.x,y:-2})
 m.input(1,action)
 assert.equal(s.bag[4],24)
 p.y=-5
 const start=rabbit.y
 advance(24)
 assert.notEqual(rabbit.y,start)
 assert.equal(rabbit.back,undefined)
 Object.assign(q,{gun:true,x:p.x,y:p.y})
 const {diff,patch}=require('./sync')
 const snapshot=()=>JSON.parse(JSON.stringify(m.publicView()))
 const before=snapshot()
 assert.ok(before.wildlife.some(a=>a.id===rabbit.id))
 m.input(1,action);m.input(2,action)
 assert.equal(s.bag[4],28)
 assert.equal(s.kills,0)
 const after=snapshot()
 assert.ok(!after.wildlife.some(a=>a.id===rabbit.id))
 assert.deepEqual(patch(before,diff(before,after)),after)
 s.tick=rabbit.back-1
 advance(1)
 assert.equal(rabbit.back,undefined)
})
test('wildlife cannot be collected at distance or when food storage is full',()=>{
 const {s,m}=workCamp()
 const deer=s.wildlife.find(a=>a.kind==='Deer')
 const action={a:'Forage',target:deer.id}
 m.input(1,action)
 assert.equal(s.bag[4],24)
 const p=s.players[0]
 Object.assign(p,{x:deer.x,y:deer.y})
 s.bag[4]=40
 m.input(1,action)
 assert.equal(deer.back,undefined)
 s.bag[4]=32
 m.input(1,action)
 assert.equal(s.bag[4],40)
})

test('outer vault stays hidden, runs three shared rounds and awards one cache',()=>{
 const m=setup(),s=m.s,p=s.players[0],v=s.camps.find(c=>c.vault===1)
 assert.equal(s.camps.filter(c=>c.vault!=null).length,4)
 assert.ok(!m.publicView().camps.some(c=>c.id===v.id))
 Object.assign(p,{x:v.x,y:v.y,gun:true,auto:true})
 m.survey()
 assert.ok(m.publicView().camps.some(c=>c.id===v.id))
 m.input(1,{start:true})
 for(let room=1;room<=3;room++){
  m.step()
  assert.equal(v.room,room)
  assert.equal(v.defenders,room+1)
  for(const u of s.units.filter(u=>u.camp===v.id)){
   u.hp=1;p.cd=0;m.step()
  }
  assert.equal(v.defenders,0)
 }
 v.hp=1;p.cd=0;m.step()
 assert.equal(s.vaults,1)
 const previous=s.materials.slice()
 m.input(1,{e:true});m.step();m.step()
 assert.deepEqual(s.materials,previous.map(n=>n+3))
 assert.equal(s.caches,0)
 assert.equal(match(Math.random,m.save()).s.vaults,1)
})
test('guarded settlements grow at dawn and exposed camps remain vulnerable',()=>{
 const m=setup(),s=m.s,[a,b]=s.camps
 m.input(1,{start:true});m.step()
 b.defenders=0
 for(const tick of [3000,6000,9000]){
  s.tick=tick-1;m.step()
 }
 assert.equal(a.level,3)
 assert.equal(a.defenders,6)
 assert.equal(b.level,1)
})
test('soldiers share combat experience and follow in distinct column slots',()=>{
 const m=setup(),s=m.s,p=s.players[0],guards=s.units.filter(u=>u.kind==='Guard')
 Object.assign(p,{x:15,y:1,face:1,auto:false})
 for(const g of guards)Object.assign(g,{x:15,y:1,cd:0})
 m.input(1,{a:'Formation',shape:'Column'})
 m.input(1,{a:'Follow',ids:guards.map(g=>g.id),x1:0,y1:0})
 s.units.push({kind:'Imp',hp:1,max:1,enemy:true,id:999,x:15,y:1})
 for(let i=0;i<50;i++)m.step()
 assert.deepEqual(guards.map(g=>g.xp),[2,1])
 assert.deepEqual(guards.map(g=>Math.round(g.x)),[14,13])
})
test('Iron Age increases hero sight and old charts migrate across row boundaries',()=>{
 const m=setup(),s=m.s,p=s.players[0]
 m.input(1,{start:true})
 Object.assign(p,{x:30,y:0})
 s.nodes.push({x:41,y:0,k:1,ready:0})
 m.survey()
 assert.ok(!m.publicView().nodes.some(n=>n.x===41&&n.y===0))
 s.studies=[0,1,2,3];m.survey()
 assert.ok(m.publicView().nodes.some(n=>n.x===41&&n.y===0))
 const old=JSON.parse(m.save())
 old.version=25;old.state.chart=Array(118).fill(0)
 old.state.chart[1]=1<<26
 old.state.nodes.push({x:29,y:-29,k:1,ready:0})
 const loaded=match(Math.random,JSON.stringify(old))
 assert.ok(loaded.publicView().nodes.some(n=>n.x===29&&n.y===-29))
})
test('outer wildlife shifts grazing grounds and stays within the expanded map',()=>{
 const m=setup(),s=m.s
 const herd=s.wildlife.filter(a=>Math.max(Math.abs(a.denX),Math.abs(a.denY))===34)
 assert.equal(herd.length,16)
 const dens=herd.map(a=>[a.denX,a.denY])
 m.input(1,{start:true})
 for(let i=0;i<220;i++)m.step()
 assert.notDeepEqual(herd.map(a=>[a.denX,a.denY]),dens)
 assert.ok(herd.every(a=>Math.max(Math.abs(a.x),Math.abs(a.y))<=43))
})

test('idle auto harvest survives repeated inputs and leaves chests for manual interaction',()=>{
 const {m,s,advance}=workCamp()
 s.nodes=[{x:0,y:2,k:0,ready:0}]
 s.chests=[{x:0,y:2,id:999,kind:'Chest'}]
 for(let i=0;i<2;i++){m.input(1,{x:0,y:0});advance(1)}
 assert.equal(s.bag[0],109)
 assert.equal(s.chests.length,1)
 m.input(1,{e:true});advance(1)
 assert.equal(s.caches,1)
})
test('idle gathering stops for movement, threats and manual control',()=>{
 const {m,s,advance}=workCamp(),p=s.players[0]
 s.nodes=[{x:0,y:2,k:0,ready:0}]
 m.input(1,{start:true});advance(1)
 assert.equal(p.gather.ticks,1)
 const foe={id:999,kind:'Imp',enemy:true,x:6,y:2,hp:100,max:100,frozenUntil:500}
 s.units.push(foe);advance(3)
 assert.equal(p.gather,null)
 foe.x=1;advance(1)
 assert.ok(foe.hp<100)
 s.units=s.units.filter(u=>u!==foe)
 m.input(1,{x:1});advance(3)
 m.input(1,{a:'Auto'});advance(4)
 assert.equal(s.bag[0],100)
 m.input(1,{e:true});advance(2)
 assert.equal(s.bag[0],109)
})
test('two idle heroes cannot double harvest or exceed storage',()=>{
 const {m,s,advance}=workCamp()
 m.join(2)
 Object.assign(s.players[1],{x:0,y:2})
 s.bag[3]=39
 s.nodes=[{x:0,y:2,k:3,ready:0},{x:1,y:2,k:0,ready:0}]
 m.input(1,{start:true});advance(6)
 assert.equal(s.bag[3],40)
 assert.equal(s.nodes[0].remaining,4)
 assert.equal(s.bag[0],109)
})
test('town variation preserves gates and survives save and network snapshots',()=>{
 const m=setup(),s=m.s
 m.input(1,{start:true})
 const loaded=match(Math.random,m.save())
 assert.equal(loaded.s.townSeed,s.townSeed)
 assert.equal(m.publicView().townSeed,s.townSeed)
 const positions=(state,k)=>state.build.filter(b=>b.kind===k).map(b=>[b.x,b.y])
 const other=match(()=>.123456).s
 assert.deepEqual(positions(s,'Gate'),positions(other,'Gate'))
 assert.notDeepEqual(positions(s,'Tower'),positions(other,'Tower'))
 assert.deepEqual(positions(s,'Tower'),positions(loaded.s,'Tower'))
})

function riverMatch(width=87,setting=1){
 let seed=151
 let first=true
 const m=match(()=>{
  if(first){first=false;return (.5+640000+setting)/1000000}
  return (seed=seed*16807%2147483647)/2147483647
 },null,false,width)
 m.join(1)
 m.configure(m.s.players[0],{patrols:0,waves:0,boss:0})
 return m
}
const riverKey=o=>Math.round(o.x)+512*Math.round(o.y)
function crossingPoint(b,along){
 return {x:b.x+(b.vertical?along:0),y:b.y+(b.vertical?0:along)}
}
test('every map size has connected land, accessible objectives and persistent chart borders',()=>{
 for(const [i,width] of [87,129,181,257].entries()){
  const m=riverMatch(width,i+1),s=m.s,edge=(width-1)/2
  const land=match.landscape(s),wet=new Set(land.water)
  assert.ok(land.rivers.length&&land.lakes.length)
  assert.equal(s.setting,i+1)
  for(const b of land.bridges)for(let j=-b.half;j<=b.half;j++)wet.delete(riverKey(crossingPoint(b,j)))
  const reachable=new Set([0])
  for(const k of reachable)for(const n of [k-1,k+1,k-512,k+512]){
   const y=Math.round(n/512)
   if(Math.abs(y)<=edge&&Math.abs(n-y*512)<=edge&&!wet.has(n))reachable.add(n)
  }
  assert.equal(reachable.size+wet.size,width*width)
  for(const o of [...s.camps,...s.treasures,...s.nodes,...s.units,...s.wildlife])assert.ok(reachable.has(riverKey(o)))
  Object.assign(s.players[0],{x:edge,y:-edge})
  s.nodes.push({x:edge,y:-edge,k:1,ready:0})
  m.survey()
  const loaded=match(Math.random,m.save())
  assert.equal(loaded.s.width,width)
  assert.deepEqual(loaded.s.chart,s.chart)
  assert.ok(loaded.publicView().nodes.some(n=>n.x===edge&&n.y===-edge))
  assert.deepEqual(match.landscape(loaded.s).bridges,land.bridges)
 }
})
test('a bank blocks walking, allows fishing and water gathering, then opens with one paid bridge',()=>{
 const m=riverMatch(),s=m.s,p=s.players[0],land=match.landscape(s)
 const b=land.rivers[0].rows[53],bank=crossingPoint(b,-b.half-1)
 Object.assign(p,bank)
 s.nodes=[];s.units=[];s.camps=[]
 const advance=n=>{for(let i=0;i<n;i++)m.step()}
 const move=b.vertical?{x:1}:{y:1}
 m.input(1,move);advance(25)
 assert.equal(riverKey(p),riverKey(bank))
 m.input(1,{e:true});advance(16)
 assert.equal(s.bag[4],25)
 m.input(1,{});advance(16)
 assert.equal(s.bag[3],22)
 const place=a=>m.input(1,{a,x1:b.x,y1:b.y})
 place('Wall')
 assert.equal(s.bag[0],100)
 place('Bridge');place('Bridge')
 assert.equal(s.bag[0],70)
 assert.equal(s.crossings.length,1)
 const loaded=match(Math.random,m.save())
 assert.deepEqual(loaded.s.crossings,s.crossings)
 m.input(1,move);advance(60)
 assert.ok((b.vertical?p.x-b.x:p.y-b.y)>b.half)
 Object.assign(p,{x:b.x,y:b.y,auto:false})
 m.input(1,{})
 s.units.push({...bank,id:900,enemy:true,hp:400,max:400,cd:0,kind:'Imp'})
 advance(145)
 assert.equal(s.crossings.length,0)
 assert.ok(!land.water.has(riverKey(p)))
})
test('soldiers and raiders traverse permanent river bridges without walking on water',()=>{
 const m=riverMatch(),s=m.s,land=match.landscape(s)
 const b=land.bridges.find(o=>o.stone),sign=Math.sign(b.vertical?b.x:b.y)
 const outside=crossingPoint(b,sign*(b.half+4)),inside=crossingPoint(b,-sign*(b.half+4))
 const g=s.units.find(u=>u.kind==='Guard')
 Object.assign(g,inside)
 s.camps=[];s.units=[g]
 m.input(1,{a:'Move',ids:[g.id],x1:outside.x,y1:outside.y})
 assert.ok(g.path.some(pt=>riverKey(pt)===riverKey(b)))
 for(let i=0;i<140;i++)m.step()
 assert.equal(riverKey(g),riverKey(outside))
 const f={...outside,kind:'Ogre',id:900,enemy:true,captain:true,cd:0,hp:500,max:500}
 s.units=[f]
 const open=new Set()
 for(const span of land.bridges)for(let i=-span.half;i<=span.half;i++)open.add(riverKey(crossingPoint(span,i)))
 for(let i=0;i<420;i++){
  m.step()
  if(land.water.has(riverKey(f)))assert.ok(open.has(riverKey(f)))
 }
 assert.ok(Math.hypot(f.x,f.y)<14)
})

test('room members receive the same terrain even when requesting different sizes',async()=>{
 const host=require('./server'),{EventEmitter}=require('node:events')
 const requests=[]
 function connect(room,size){
  return new Promise((resolve,reject)=>{
   const req=new EventEmitter()
   requests.push(req)
   Object.assign(req,{url:'/events?room='+room+'&size='+size,headers:{},method:'GET'})
   const timer=setTimeout(()=>reject(Error('No initial world snapshot')),2000)
   host(req,{on:req.on.bind(req),setHeader(){},write(line){
    if(!line.startsWith('data: '))return
    const data=JSON.parse(line.slice(6))
    if(data.s){clearTimeout(timer);resolve(data.s)}
   }})
  })
 }
 try{
  const [a,b,c]=await Promise.all([connect('TEST1',129),connect('TEST1',257),connect('TEST2',181)])
  assert.equal(a.width,129)
  assert.equal(b.width,a.width)
  assert.equal(c.width,181)
  assert.equal(a.waterSeed,b.waterSeed)
  assert.deepEqual(a.roads,b.roads)
  assert.deepEqual(match.landscape(a).bridges,match.landscape(b).bridges)
 }finally{
  for(const req of requests)req.emit('close')
 }
})

test('Stormcaller chains once per second to three distinct foes, keeps trophy charge and respects cooldowns',()=>{
 const {m,s,advance}=workCamp(),p=s.players[0]
 for(const b of s.build)if(b.kind==='Tower')b.cd=1000
 Object.assign(p,{auto:false,points:9,trophy:1,charge:4,relic:2})
 m.input(1,{a:'Profession',index:3})
 for(const talent of [3,4,5])for(let i=0;i<4;i++)m.input(1,{a:'Talent',talent})
 assert.deepEqual(p.talents,[0,0,0,3,3,3])
 assert.equal(p.points,0)
 const foes=[4,6,8,10].map((x,i)=>({id:9900+i,x,y:2,hp:800,max:800,enemy:true,kind:'Imp',frozenUntil:999}))
 s.units=foes.slice()
 m.input(1,{a:'Skill'})
 assert.equal(p.skillEnd,180)
 assert.equal(p.skillAt,240)
 advance(20)
 assert.deepEqual(foes.map(f=>f.hp),[770,770,770,800])
 advance(1)
 assert.equal(s.fx.filter(f=>f.style==='lightning').length,3)
 assert.equal(p.charge,4)
 m.input(1,{a:'Skill'})
 m.input(1,{a:'ResetTalents'})
 m.input(1,{a:'Profession',index:0})
 assert.equal(p.skillAt,240)
 assert.equal(p.points,0)
 assert.equal(p.profession,3)
 advance(219)
 assert.deepEqual(foes.map(f=>f.hp),[530,530,530,800])
 m.input(1,{a:'ResetTalents'})
 m.input(1,{a:'ResetTalents'})
 assert.equal(p.points,9)
 assert.equal(p.talents.reduce((a,b)=>a+b),0)
})
test('mastery follows class, boosts Bloom and Quickdraw, and refunds only at the keep',()=>{
 const {m,s,advance}=workCamp(),p=s.players[0]
 for(const b of s.build)if(b.kind==='Tower')b.cd=1000
 Object.assign(p,{points:1,hp:50,auto:false})
 m.input(1,{a:'Talent',talent:3})
 m.input(1,{a:'Profession',index:2})
 m.input(1,{a:'Skill'})
 advance(1)
 assert.equal(p.hp,61)
 p.skillAt=p.skillEnd=0
 m.input(1,{a:'Profession',index:1})
 m.input(1,{a:'Skill'})
 const foe={id:9950,kind:'Imp',enemy:true,x:1,y:2,hp:100,max:100,frozenUntil:999}
 s.units=[foe]
 assert.equal(p.gun,true)
 m.input(1,{fire:true,x1:1,y1:2});advance(1)
 assert.equal(foe.hp,76)
 m.input(1,{a:'Switch'})
 foe.hp=100
 p.cd=0
 m.input(1,{fire:true,x1:1,y1:2});advance(1)
 assert.equal(foe.hp,63)
 p.x=10;p.skillAt=p.skillEnd=0
 m.input(1,{a:'ResetTalents'})
 assert.equal(p.points,0)
 const loaded=match(Math.random,m.save())
 assert.equal(loaded.s.players[0].talents[3],1)
})
test('level milestones award the team once, including late arrivals and migrated saves',()=>{
 const {m,s,advance}=workCamp(),p=s.players[0]
 for(const b of s.build)if(b.kind==='Tower')b.cd=1000
 s.treasures=[{x:p.x,y:p.y,region:0}]
 m.input(1,{e:true});advance(1)
 assert.equal(s.heroLevel,2)
 assert.equal(p.points,1)
 const legacy=JSON.parse(m.save())
 delete legacy.state.heroTraining
 legacy.state.players[0].talents=[1,0,0]
 legacy.state.players[0].points=0
 const migrated=match(Math.random,JSON.stringify(legacy))
 assert.deepEqual(migrated.s.players[0].talents,[1,0,0,0,0,0])
 assert.equal(match(Math.random,migrated.save()).s.players[0].points,1)
 m.join(2)
 assert.equal(s.players[1].points,1)
})

test('V32 expedition saves return to the surface with earned equipment',()=>{
 const m=setup()
 m.input(1,{start:true})
 m.step()
 const save=JSON.parse(m.save()),hero=save.state.players[0]
 save.state.ruins=[{index:0,floor:{time:10}}]
 hero.depth={index:0,x:5,y:6}
 hero.inventory=[4,0,0,0]
 const restored=match(Math.random,JSON.stringify(save))
 const p=restored.s.players[0]
 assert.deepEqual([p.x,p.y],[hero.x,hero.y])
 assert.equal(p.inventory[0],4)
 assert.equal(p.depth,undefined)
 assert.equal(restored.s.ruins,undefined)
 restored.step()
 assert.equal(restored.s.tick,save.state.tick+1)
})

test('visitors share escort progress, survive reload and pay out once across players',()=>{
 for(const day of [2,4]){
  let m=setup()
  m.configure(m.s.players[0],{day,patrols:0})
  for(let i=0;i<120;i++){
   const w=m.s.worldEvent.wagon
   Object.assign(m.s.players[0],{x:w.x,y:w.y})
   m.step()
   if(i===60)m=match(Math.random,m.save())
  }
  m.join(2)
  const s=m.s,e=s.worldEvent
  assert.ok(e.wagon.escort>=5)
  const villagers=()=>s.units.filter(u=>u.kind==='Villager').length
  const materials=(s.materials||[0,0,0]).slice()
  const before=villagers(),k=day===2?1:4
  s.bag[k]=100
  for(const id of [2,1])m.input(id,{a:'Event',target:e.id})
  assert.equal(s.bag[k],day===2?75:88)
  if(day===2)assert.deepEqual(s.materials.map((n,i)=>n-materials[i]),[25,25,10])
  else assert.equal(villagers(),before+3)
 }
})
test('quake telegraphs three strikes and spares the keep',()=>{
 const m=setup(),s=m.s,p=s.players[0],home=s.build[0]
 m.configure(p,{day:3,patrols:0})
 const e=s.worldEvent
 assert.equal(e.key,'quake')
 const hp=p.hp
 for(let i=0;i<99;i++)m.step()
 assert.equal(p.hp,hp)
 m.step()
 assert.ok(p.hp<hp)
 assert.equal(e.marks,undefined)
 while(s.tick<700)m.step()
 assert.equal(e.round,3)
 assert.ok(e.done)
 assert.equal(home.hp,home.max)
})
test('two-front invasion is marked through fog and awards shared silver only once',()=>{
 const m=setup(),s=m.s
 m.configure(s.players[0],{day:6,patrols:0})
 for(let i=0;i<200;i++)m.step()
 const e=s.worldEvent,army=m.publicView().units.filter(u=>u.encounter===e.id)
 assert.equal(army.length,8)
 assert.equal(new Set(army.map(u=>u.faction)).size,2)
 const silver=s.bag[2]
 for(const u of s.units)if(u.encounter===e.id)u.hp=0
 m.step();m.step()
 assert.ok(e.done)
 assert.equal(s.bag[2],silver+30)
})
test('legendary hunt uses one modified boss and grants the larger bounty',()=>{
 const m=setup(),s=m.s,p=s.players[0]
 m.configure(p,{day:9,patrols:0})
 for(let i=0;i<200;i++)m.step()
 const king=s.units.find(u=>u.legendary)
 assert.ok(king.mod)
 const silver=s.bag[2]
 Object.assign(king,{hp:1,x:p.x,y:p.y+.5})
 p.cd=0
 m.step();m.step()
 assert.ok(s.worldEvent.done)
 assert.equal(s.bag[2],silver+30)
 m.configure(p,{night:1,left:43,waves:0})
 for(let i=0;i<20;i++)m.step()
 assert.ok(!s.units.some(o=>o.kind==='King'))
})

test('host event selection works across map sizes without advancing the day',()=>{
 const keys=['quake','invasion','legend','moon','meteor','merchant','refugees','wolves','fire','bandits','fallen','springs']
 for(const size of [87,129,181,257]){
  let seed=987
  const m=match(()=>((seed=seed*16807%2147483647)/2147483647),null,true,size)
  m.join(1);m.join(2)
  const activate=(id,scenario)=>m.input(id,{a:'Dev',changes:{scenario}})
  activate(2,1);activate(1,keys.length+1)
  assert.equal(m.s.worldEvent,undefined)
  assert.equal(m.s.width,size)
  for(const [i,key] of keys.entries()){
   activate(1,i+1)
   m.step()
   const e=m.publicView().worldEvent
   assert.equal(e.key,key)
   assert.equal(m.s.day,1)
   if(key==='merchant'||key==='refugees')assert.ok(e.wagon.route.length)
   if(key==='quake')assert.equal(e.marks.length,2)
   if(key==='springs')assert.equal(e.springs.length,2)
  }
 }
})
test('applying a calendar change and event together starts only the selected event',()=>{
 const m=setup(true),s=m.s
 m.input(1,{a:'Dev',changes:{day:3,scenario:6}})
 assert.equal(s.worldEvent.key,'merchant')
 const id=s.worldEvent.id
 m.input(1,{a:'Dev',changes:{waves:0}})
 m.input(1,{a:'Dev',changes:{scenario:2}})
 assert.equal(s.worldEvent.id,id)
 m.input(1,{a:'Dev',changes:{day:4}})
 assert.equal(s.worldEvent.key,'refugees')
})

test('profession skill improves harvest time and survives switching jobs',()=>{
 const {s,workers,assign,advance,m}=workCamp(),u=workers[0]
 s.players[0].auto=false
 m.configure(s.players[0],{gather:10})
 const node={x:u.x,y:u.y,k:0,ready:0}
 s.nodes=[node]
 assign(0,[u])
 for(let i=0;i<4;i++){
  node.ready=0
  advance(20)
  assert.equal(u.experience[0],i+1)
 }
 assign(1,[u]);assign(0,[u])
 node.ready=0
 advance(17)
 assert.equal(u.job.total,0)
 advance(1)
 assert.equal(u.job.total,9)
 const loaded=match(Math.random,m.save())
 assert.equal(loaded.s.units.find(o=>o.id===u.id).experience[0],5)
})

test('day seven springs allow a solo retry and pay once',()=>{
 const m=setup(),s=m.s,p=s.players[0]
 m.configure(p,{day:7,waves:0,boss:0})
 s.started=true
 const e=s.worldEvent
 assert.equal(e.key,'springs')
 const [a,b]=e.springs
 const stay=(site,n)=>{
  p.x=site.x;p.y=site.y
  for(let i=0;i<n;i++)m.step()
 }
 stay(a,50)
 assert.equal(a.charge,50)
 stay(b,1)
 assert.equal(a.charge,0)
 stay(a,100)
 assert.equal(e.deadline,s.tick+600)
 stay({x:0,y:2},601)
 assert.equal(a.charge,0)
 assert.equal(e.deadline,undefined)
 stay(b,100)
 stay(a,99)
 assert.ok(!e.done)
 const before=s.bag.slice(2)
 stay(a,5)
 assert.ok(e.done)
 assert.deepEqual(s.bag.slice(2),before.map((v,i)=>v+[25,30,30][i]))
})

test('two heroes can restore both springs together, offline heroes cannot help',()=>{
 const m=setup(true),s=m.s
 m.join(2)
 m.input(1,{a:'Dev',changes:{scenario:12}})
 s.started=true
 const e=s.worldEvent
 s.players.forEach((p,i)=>{p.x=e.springs[i].x;p.y=e.springs[i].y})
 s.players[1].offline=true
 m.step()
 assert.deepEqual(e.springs.map(o=>o.charge),[1,0])
 s.players[1].offline=false
 for(let i=0;i<100;i++)m.step()
 assert.ok(e.done)
})
