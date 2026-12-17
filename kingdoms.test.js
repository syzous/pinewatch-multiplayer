const test=require('node:test')
const assert=require('node:assert/strict')
const match=require('./game')
function world(seed=730){
 const m=match(()=>((seed=seed*16807%2147483647)/2147483647))
 m.join(1)
 m.input(1,{start:true})
 return m
}
test('five kingdoms expand through the fog without exposing routes to clients',()=>{
 const m=world(),{s}=m
 assert.deepEqual(new Set(s.camps.map(c=>c.faction).filter(Boolean)),new Set(['ice','goblin','undead','demon','orc']))
 assert.ok(m.publicView().camps.length<s.camps.length)
 s.tick=2999
 m.step()
 assert.ok(s.units.some(u=>u.bastion))
 assert.ok(s.units.some(u=>u.conquest))
 const expedition=s.units.find(u=>u.conquest)
 const loaded=match(Math.random,m.save())
 assert.deepEqual(loaded.s.units.find(u=>u.id===expedition.id).trail,expedition.trail)
 assert.equal(loaded.s.camps.length,s.camps.length)
 assert.ok(m.publicView().units.every(u=>!u.trail))
 for(let i=0;i<550;i++)m.step()
 const mine=s.mines.find(o=>o.domain)
 assert.ok(mine)
 assert.ok(s.units.some(u=>u.mineGuard===mine.id&&u.faction===mine.faction))
 assert.ok(s.camps.find(c=>c.id===mine.domain).holdings)
})
test('rivals can capture a mine without awarding hero loot or experience',()=>{
 const m=world(),{s}=m
 const [a,b]=s.camps,site=s.mines[0]
 Object.assign(site,{x:25,y:25,guarded:false,domain:b.id,faction:'orc'})
 s.units=[
  {kind:'Ogre',id:900,enemy:true,hp:120,max:120,x:25,y:25,cd:0,origin:a.id,faction:'ice',conquest:site.id,trail:[]},
  {kind:'Imp',id:901,enemy:true,hp:1,max:1,x:25,y:26,cd:0,origin:b.id,faction:'orc',mineGuard:site.id,post:{x:25,y:26}}
 ]
 const gold=s.bag[1]
 m.step();m.step()
 assert.equal(site.domain,a.id)
 assert.equal(site.faction,a.faction)
 assert.equal(s.kills,0)
 assert.equal(s.xp,0)
 assert.equal(s.bag[1],gold)
})
test('castle growth needs a mine and fourth-night sieges launch only once',()=>{
 const m=world(),{s}=m
 const [a,b]=s.camps
 a.level=b.level=3
 s.mines[0].domain=a.id
 s.tick=6*3000-1
 m.step()
 assert.equal(a.level,4)
 assert.equal(b.level,3)
 s.tick=7*3000+1800-1
 m.step()
 const siege=()=>s.units.filter(u=>u.origin===a.id&&u.siege)
 assert.equal(siege().length,2)
 for(let i=0;i<22;i++)m.step()
 assert.equal(siege().length,2)
})
test('destroying a watchpost prevents further relief and taking the capital frees its mine',()=>{
 const m=world(),{s}=m
 const c=s.camps[0],p=s.players[0],site=s.mines[0]
 s.units=[];s.camps=[c];c.defenders=1;c.level=2;c.faction='orc'
 Object.assign(p,{x:c.x+1,y:c.y,auto:false})
 Object.assign(site,{domain:c.id,faction:c.faction})
 s.tick=2999;m.step()
 assert.ok(s.units.some(u=>u.relief))
 s.units=[];delete c.reliefDay
 s.tick=3019;m.step()
 assert.ok(!s.units.some(u=>u.relief||u.bastion))
 c.defenders=0;c.hp=1
 p.auto=true;p.cd=0
 m.step()
 assert.ok(!s.camps.includes(c))
 assert.equal(site.domain,undefined)
 assert.equal(site.faction,undefined)
})
test('expeditions attack player mines from day four and leave a recoverable site',()=>{
 const m=world(),{s}=m
 const site=s.mines.find(o=>o.ore===0)
 const c=s.camps[0],p=s.players[0]
 s.studies=[0,2]
 s.units=[]
 Object.assign(p,{x:site.x,y:site.y+1})
 m.input(1,{a:'ClaimMine',target:site.id})
 const mine=s.build.at(-1)
 assert.equal(mine.kind,'Mine')
 mine.hp=1
 Object.assign(p,{x:0,y:2})
 Object.assign(c,{x:mine.x+3,y:mine.y,level:3,next:1e6})
 s.camps=[c];s.mines=[]
 s.tick=3*3000-1
 m.step()
 assert.ok(s.units.some(u=>u.conquest===mine.id))
 for(let i=0;i<120;i++)m.step()
 assert.ok(!s.build.includes(mine))
 assert.ok(s.mines.some(m=>m.x===mine.x&&m.y===mine.y))
})

test('trade requires discovery, is shared daily and unlocks a persistent alliance',()=>{
 const m=world(),{s}=m,p=s.players[0],c=s.camps[0]
 m.join(2)
 s.bag[2]=50
 const order=(a,id=1,target=c.id)=>m.input(id,{a,target})
 const unknown=s.camps.find(o=>o.faction&&!m.publicView().camps.some(q=>q.id===o.id))
 order('RealmTrade',1,unknown.id)
 assert.equal(s.bag[2],50)
 m.step()
 order('RealmTrade');order('RealmTrade',2);order('Alliance')
 assert.equal(s.bag[2],42)
 assert.equal(c.trust,1)
 assert.ok(!c.allied)
 m.configure(p,{day:2,patrols:0})
 order('RealmTrade',2);order('Alliance');order('Alliance',2)
 assert.ok(c.allied)
 assert.equal(s.bag[1],15)
 const g=s.units.find(u=>u.camp===c.id)
 Object.assign(p,{x:g.x,y:g.y})
 m.step()
 assert.equal(g.hp,g.max)
 assert.equal(p.hp,p.max)
 m.leave(2)
 const loaded=match(Math.random,m.save())
 const silver=loaded.s.bag[2]
 loaded.configure(loaded.s.players[0],{day:4,night:1,waves:1})
 loaded.step()
 assert.equal(loaded.s.bag[2],silver+5)
 assert.ok(!loaded.s.units.some(u=>u.origin===c.id&&u.siege))
})
test('a conquered settlement can be rebuilt once and supplies food at dawn',()=>{
 const m=world(),s=m.s,p=s.players[0],c=s.camps[0]
 s.units=[];s.camps=[c]
 Object.assign(c,{defenders:0,hp:1})
 Object.assign(p,{x:c.x+1,y:c.y})
 m.step()
 assert.equal(s.provinces[0].id,c.id)
 const wood=s.bag[0]
 for(let i=0;i<2;i++)m.input(1,{a:'Resettle',target:c.id})
 assert.equal(s.build.filter(b=>b.village===c.id).length,1)
 assert.equal(s.bag[0],wood-20)
 const food=s.bag[4]
 m.configure(p,{day:2})
 assert.equal(s.bag[4],food+6)
})
test('an independent army defeats a garrison and annexes a capital without player rewards',()=>{
 const m=world(),{s}=m,[a,b]=s.camps
 s.camps=[a,b];s.units=[]
 Object.assign(a,{x:14,y:12,defenders:1,level:3})
 Object.assign(b,{x:17,y:12,defenders:1,level:3,faction:'orc'})
 s.units.push({id:776,kind:'Imp',hp:1,max:1,camp:b.id,faction:b.faction,enemy:true,cd:0,x:b.x,y:b.y,post:{x:b.x,y:b.y}})
 b.warDay=3
 a.dispatchDay=b.dispatchDay=3
 s.tick=5999
 m.step()
 assert.ok(s.units.some(u=>u.war===b.id))
 for(let i=0;i<70;i++)m.step()
 assert.equal(b.faction,a.faction)
 assert.equal(b.overlord,a.id)
 assert.ok(b.defenders>0)
 assert.equal(s.kills,0)
})
test('local shifts respect manual holds and return workers at night',()=>{
 const m=world(),s=m.s,p=s.players[0],workers=s.units.filter(u=>u.kind==='Villager')
 s.build.push({kind:'Farm',harvest:500,hp:100,max:100,lv:1,x:2,y:2,id:993})
 m.input(1,{a:'Hold',ids:[workers[0].id],x1:0,y1:1})
 for(let i=0;i<20;i++)m.step()
 assert.equal(workers[0].routine,undefined)
 assert.equal(workers[1].routine,'Morning shift')
 m.configure(p,{night:1,waves:0})
 for(let i=0;i<20;i++)m.step()
 assert.equal(workers[1].routine,'Resting')
 assert.ok(workers[0].hold)
})
test('a citadel fortifies its border and loses that tower when the mine changes hands',()=>{
 const m=world(),s=m.s,c=s.camps[0]
 c.level=3
 for(const mine of s.mines.slice(0,2))mine.domain=c.id
 s.tick=2999;m.step()
 const tower=s.units.find(u=>u.id===c.borderPost)
 assert.ok(tower?.bastion)
 delete s.mines.find(o=>o.id===tower.border).domain
 m.step()
 assert.ok(!s.units.includes(tower))
})

test('starting diplomacy shows two peaceful contacts without disclosing hostile coordinates',()=>{
 const m=world(),s=m.s,view=m.publicView()
 assert.ok(view.contacts.length)
 assert.ok(view.contacts.every(c=>!('x' in c)&&!('y' in c)))
 const friendly=view.camps.find(c=>c.peace&&c.trust===1)
 const neutral=view.camps.find(c=>c.peace&&!c.trust)
 assert.equal(friendly.offer.type,'RealmTrade')
 assert.equal(neutral.offer.type,'RealmTrade')
 assert.ok(s.camps.some(c=>c.faction&&!c.peace))
 const p=s.players[0],guard=s.units.find(u=>u.camp===neutral.id)
 Object.assign(p,{x:guard.x,y:guard.y})
 for(let i=0;i<22;i++)m.step()
 assert.equal(p.hp,p.max)
 assert.equal(guard.hp,guard.max)
 const old=neutral.offer.id
 m.input(1,{a:'AcceptOffer',target:neutral.id,offer:old})
 assert.equal(neutral.trust,1)
 m.configure(p,{day:2})
 const money=s.bag[2]
 m.input(1,{a:'AcceptOffer',target:neutral.id,offer:old})
 assert.equal(s.bag[2],money)
 m.input(1,{a:'AcceptOffer',target:neutral.id,offer:neutral.offer.id})
 assert.equal(neutral.offer.type,'Alliance')
})
test('simultaneous players can accept each invitation only once and allied troops march and fight',()=>{
 const m=world(),s=m.s
 m.join(2)
 const c=s.camps.find(o=>o.peace&&o.trust)
 for(const type of ['RealmTrade','Alliance']){
  assert.equal(c.offer.type,type)
  const data={a:'AcceptOffer',target:c.id,offer:c.offer.id}
  m.input(1,data);m.input(2,data)
 }
 assert.equal(s.bag[1],25)
 assert.equal(s.bag[2],7)
 assert.ok(c.allied&&!c.offer)
 const squad=s.units.filter(u=>u.aid===c.id)
 assert.equal(squad.length,2)
 assert.ok(squad.every(u=>u.x===c.x&&u.y===c.y))
 m.step()
 assert.ok(squad[0].x!==squad[1].x||squad[0].y!==squad[1].y)
 m.leave(2)
 const saved=match(Math.random,m.save())
 saved.configure(saved.s.players[0],{patrols:0})
 const allies=saved.s.units.filter(u=>u.aid===c.id)
 for(let i=0;i<550;i++)saved.step()
 assert.ok(allies.every(u=>u.arrived))
 const archer=allies.find(u=>u.kind==='Archer')
 const foe={kind:'Imp',id:9970,enemy:true,hp:100,max:100,cd:0,x:archer.x,y:archer.y}
 saved.s.units.push(foe)
 archer.cd=0
 saved.step()
 assert.equal(archer.attack,saved.s.tick)
 assert.ok(foe.hp<100)
 saved.configure(saved.s.players[0],{day:2})
 saved.step()
 assert.equal(saved.s.units.filter(u=>u.aid===c.id).length,2)
})

test('friendly capitals grant their own visitor benefits once per team day, including after loading',()=>{
 for(const [key,k,amount] of [['goblin',2,4],['orc',0,20],['demon',4,10],['ice'],['undead']]){
  const m=world(),s=m.s,p=s.players[0],c=s.camps.find(o=>o.peace&&o.trust)
  c.faction=key
  Object.assign(p,{auto:false,x:c.x,y:c.y+1,hp:45})
  const before=s.bag.slice()
  m.step()
  assert.equal(c.visitDay,1)
  if(k!=null)assert.equal(s.bag[k],before[k]+amount)
  if(key==='ice')assert.equal(p.hp,95)
  if(key==='undead')assert.equal(c.scoutingUntil,s.tick+200)
  const loaded=match(Math.random,m.save())
  for(let i=0;i<21;i++)loaded.step()
  assert.deepEqual(loaded.s.bag,s.bag)
  assert.equal(loaded.s.players[0].hp,p.hp)
  assert.equal(loaded.s.camps.find(o=>o.id===c.id).welcomeAt,c.welcomeAt)
 }
})

test('neutral guards move away from visitors and reserve hospitality for trading partners',()=>{
 const m=world(),s=m.s,p=s.players[0],c=s.camps.find(o=>o.peace&&!o.trust)
 const u=s.units.find(v=>v.camp===c.id)
 Object.assign(p,{x:u.x,y:u.y,auto:false})
 for(let i=0;i<20;i++)m.step()
 assert.ok(Math.hypot(u.x-p.x,u.y-p.y)>.55)
 assert.equal(c.visitDay,undefined)
 assert.equal(p.hp,p.max)
 m.input(1,{a:'AcceptOffer',target:c.id,offer:c.offer.id})
 p.hp=50
 for(let i=0;i<20;i++)m.step()
 assert.equal(c.visitDay,s.day)
})
