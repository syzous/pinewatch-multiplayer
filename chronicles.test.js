const test=require('node:test')
const assert=require('node:assert/strict')
const match=require('./game')
function run(seed=37){
 const m=match(()=>((seed=seed*16807%2147483647)/2147483647),null,false,87,0,null,true)
 m.join(1)
 return m
}
test('seven starting worlds are seeded, shared and retained in solo saves',()=>{
 const seen=new Set()
 for(let seed=1;seed<=30;seed++){
  const {s,input,step,publicView,save}=run(seed)
  if(seen.has(s.realm))continue
  seen.add(s.realm)
  assert.equal(publicView().realm,s.realm)
  input(1,{start:true});step()
  const restored=match(Math.random,save())
  assert.equal(restored.s.realm,s.realm)
  assert.deepEqual(restored.s.bag,s.bag)
  if(s.realm==='isles')assert.equal(s.setting,4)
  if(s.realm==='desert')assert.equal(s.bag[3],10)
 }
 assert.equal(seen.size,7)
 assert.equal(match().s.realm,undefined)
})
test('a co-op vote resolves when the last outstanding voter disconnects',()=>{
 const m=run(),{s}=m
 m.join(2);m.configure(s.players[0],{day:5})
 const v=s.ballot
 assert.equal(new Set(v.cards.map(o=>o.key)).size,3)
 m.input(1,{a:'Vote',choice:2,target:v.id})
 assert.ok(s.ballot)
 m.connection(2,false)
 assert.equal(s.ballot,undefined)
 assert.equal(s.blessings[v.cards[2].key],v.cards[2].value)
 m.connection(2,true)
 assert.deepEqual(m.publicView().blessings,s.blessings)
})
test('chronicle draft and active pair survive reload and regenerate damaged gates',()=>{
 const m=run(),{s}=m
 m.input(1,{a:'Gate',x1:2,y1:1})
 s.blessings={gates:6,rampart:9}
 m.configure(s.players[0],{day:5})
 const restored=match(Math.random,m.save())
 assert.deepEqual(restored.s.ballot,s.ballot)
 const gate=restored.s.build.find(b=>b.kind==='Gate')
 restored.s.units=[]
 gate.hp-=100
 for(let i=0;i<100;i++)restored.step()
 assert.equal(gate.hp,gate.max-92)
})
test('irrigation gives exactly three bonus food per farm and winter reduces yield',()=>{
 const harvest=(realm,combo)=>{
  const {s,input,step}=run()
  s.realm=realm;s.blessings={grain:12,water:combo?6:0}
  input(1,{a:'Farm',x1:2,y1:1})
  s.bag[4]=0;s.build.at(-1).harvest=1;step()
  return s.bag[4]
 }
 assert.equal(harvest('winter',true)-harvest('winter',false),3)
 assert.ok(harvest('forest',false)>harvest('winter',false))
})
test('dragon tribute spends gold once or spawns a dragon at dusk',()=>{
 for(const gold of [0,40]){
  const {s,input,step}=run()
  s.realm='dragon';s.tick=3*3000+1799;s.bag[1]=gold
  input(1,{start:true});step()
  assert.equal(s.bag[1],gold?25:0)
  assert.equal(s.units.some(u=>u.boss==='dragon'),!gold)
 }
})

test('a new kingdom starts with only the keep, even after a saved room gains players',()=>{
 const m=run()
 const empty=s=>{
  assert.deepEqual(s.build.map(b=>b.kind),['Keep'])
  assert.equal(s.units.some(u=>u.owner||u.kind==='Villager'),false)
 }
 empty(m.s)
 m.input(1,{start:true})
 const room=match(Math.random,m.save(),false,87,0,{},true)
 room.connection(1,true)
 room.join(2)
 empty(room.s)
 for(const [a,x1,y1] of [['Tower',2,1],['Barracks',-2,1],['Farm',1,2]])room.input(1,{a,x1,y1})
 assert.deepEqual(room.s.build.map(b=>b.kind),['Keep','Tower','Barracks','Farm'])
})

test('castle-only raids ramp up on one front and restore normal waves on Day 4',()=>{
 for(const day of [1,2,3,4,5]){
  const m=run(),{s}=m
  m.join(2)
  m.input(1,{start:true})
  s.tick=(day-1)*3000+1799
  s.day=day
  m.step()
  if(day<=3){
   assert.equal(s.raid.count,day+1)
   assert.ok(!s.raid.flank)
  }else assert.ok(s.raid.flank)
  s.tick+=359
  m.step()
  assert.equal(s.units.some(u=>u.kind==='King'),day===5)
 }
})

test('free villagers share one saved keep timer and wait for warehouse beds',()=>{
 let m=run()
 const count=()=>m.s.units.filter(u=>u.kind==='Villager').length
 const advance=n=>{for(let i=0;i<n;i++)m.step()}
 m.s.bag.fill(0)
 m.input(1,{start:true})
 advance(220)
 m=match(Math.random,m.save(),false,87,0,{},true)
 m.connection(1,true)
 m.join(2)
 advance(179)
 assert.equal(count(),0)
 advance(1)
 assert.equal(count(),1)
 advance(400)
 assert.equal(count(),2)
 advance(401)
 assert.equal(count(),2)
 assert.equal(m.s.nextVillager,undefined)
 m.s.bag=[40,15,0,0,0]
 m.input(1,{a:'Warehouse',x1:2,y1:1})
 advance(399)
 assert.equal(count(),2)
 advance(1)
 assert.equal(count(),3)
})

test('Day 1 gathering avoids hunts and protects the keep area only until dusk',()=>{
 const m=run(),{s}=m,p=s.players[0]
 const tree=s.nodes.find(n=>n.k===0&&Math.hypot(n.x,n.y)<9)
 assert.ok(tree)
 Object.assign(p,{x:tree.x,y:tree.y,auto:true})
 const wood=s.bag[0]
 s.units.push({id:-99,enemy:true,kind:'Imp',x:p.x+.5,y:p.y,hp:10000,max:10000,cd:0})
 m.input(1,{start:true})
 for(let i=0;i<300;i++)m.step()
 assert.ok(s.bag[0]>wood)
 assert.equal(p.hp,p.max)
 assert.equal(p.danger,0)
 assert.ok(!s.units.some(u=>u.hunt===p.id))
 s.tick=1799
 for(let i=0;i<60;i++)m.step()
 assert.ok(p.hp<p.max)
})

test('new villagers walk to damaged towers, repair for free and return to their post',()=>{
 const m=run(),{s}=m
 m.input(1,{a:'Tower',x1:4,y1:2})
 const tower=s.build.find(b=>b.kind==='Tower')
 tower.hp-=60
 s.bag[0]=0
 const until=t=>{while(s.tick<t)m.step()}
 until(400)
 const worker=s.units.find(u=>u.kind==='Villager')
 assert.equal(worker.fix,tower.id)
 assert.ok(worker.marching)
 const start={...worker.returnPost}
 until(480)
 assert.ok(Math.hypot(worker.x-tower.x,worker.y-tower.y)<=2)
 assert.equal(tower.hp,tower.max-30)
 until(580)
 assert.equal(tower.hp,tower.max)
 assert.equal(worker.fix,undefined)
 assert.deepEqual(worker.post,start)
 assert.equal(s.bag[0],0)
})

test('village priorities gather shortages, survive saves and respect direct orders',()=>{
 const m=run(),{s}=m
 m.join(2)
 m.input(2,{a:'VillagePriority',priority:'Military'})
 m.input(1,{a:'VillagePriority',priority:'invalid'})
 assert.equal(s.priority,'Military')
 s.bag=[160,100,40,40,0]
 while(s.tick<400)m.step()
 const u=s.units.find(u=>u.kind==='Villager')
 assert.equal(u.job.k,4)
 assert.ok(u.job.automatic)
 while(s.tick<650)m.step()
 assert.ok(s.bag[4]>0)
 m.input(1,{a:'Assign',ids:[u.id],resource:4})
 m.input(2,{a:'VillagePriority',priority:'Emergency'})
 for(let i=0;i<30;i++)m.step()
 assert.equal(u.job.k,4)
 assert.ok(!u.job.automatic)
 m.input(1,{a:'Assign',ids:[u.id],resource:-2})
 m.leave(2)
 const restored=match(Math.random,m.save())
 assert.equal(restored.s.priority,'Emergency')
 assert.equal(restored.s.units.find(v=>v.id===u.id).managed,true)
})

test('expansion staffs only available mine slots and recalls automatic miners',()=>{
 const m=run(),{s}=m
 m.input(1,{a:'VillagePriority',priority:'Expansion'})
 const mine={kind:'Mine',ore:0,id:-567,x:5,y:2,hp:400,max:400,lv:1,extractAt:2000}
 s.build.push(mine)
 while(s.tick<810)m.step()
 assert.equal(mine.miners,1)
 const miners=s.units.filter(u=>u.autoMine)
 assert.equal(miners.length,1)
 m.input(1,{a:'RecallWorkers',recall:true})
 for(let i=0;i<30;i++)m.step()
 assert.equal(mine.miners,0)
 assert.equal(miners[0].job.state,'Recalled')
})

test('construction priority speeds the first nearby farm cycle',()=>{
 const m=run(),{s}=m
 m.input(1,{a:'VillagePriority',priority:'Construction'})
 while(s.tick<400)m.step()
 m.input(1,{a:'Farm',x1:-2,y1:0})
 assert.equal(s.build.find(b=>b.kind==='Farm').harvest,s.tick+300)
})
