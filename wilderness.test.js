const test=require('node:test')
const assert=require('node:assert/strict')
const match=require('./game')
function setup(){
 let seed=730
 const m=match(()=>((seed=seed*16807%2147483647)/2147483647))
 m.join(1)
 const {s}=m,p=s.players[0]
 s.units=[];s.camps=[];s.mines=[]
 s.bag[0]=0
 m.input(1,{start:true})
 p.auto=false
 const advance=n=>{for(let i=0;i<n;i++)m.step()}
 return {m,s,p,advance}
}
test('heroes repair by command and by holding R, even with an empty wood store',()=>{
 const {m,s,p,advance}=setup(),keep=s.build[0]
 p.x=0;p.y=1
 keep.hp-=100
 m.input(1,{a:'Repair',target:keep.id})
 advance(8)
 assert.equal(keep.hp,keep.max-70)
 s.bag[0]=15
 m.input(1,{r:true})
 advance(8)
 assert.equal(keep.hp,keep.max-40)
 assert.equal(s.bag[0],15)
})
test('manual and automatic villager repairs do not require wood',()=>{
 for(const manual of [true,false]){
  const {m,s,advance}=setup()
  const gate=s.build.find(b=>b.kind==='Gate'&&b.x===7)
  gate.hp-=70
  const u={id:777,kind:'Villager',hp:65,max:65,x:6,y:0,post:{x:6,y:0},cd:0}
  s.units.push(u)
  if(manual)m.input(1,{a:'Move',ids:[u.id],target:gate.id,x1:gate.x,y1:gate.y})
  advance(25)
  assert.equal(gate.hp,gate.max-40)
  assert.equal(s.bag[0],0)
 }
})
test('the four outer regions rotate through three native enemies',()=>{
 for(const [i,[x,y]] of [[0,-31],[31,4],[0,31],[-31,0]].entries()){
  const {s,p,advance}=setup()
  Object.assign(p,{x,y,exposure:6})
  advance(20)
  const pair=s.units.filter(o=>o.species!=null)
  assert.deepEqual(pair.map(o=>o.species),[i*2,i*2+1])
  s.units=[];p.exposure=6
  advance(20)
  assert.ok(s.units.some(o=>o.species===8+i))
 }
})
function cast(species){
 const env=setup(),{p,s,advance}=env
 p.x=2;p.y=-31
 const f={kind:'Imp',species,id:778,x:0,y:-31,hp:40,max:80,enemy:true,cd:0}
 s.units.push(f)
 if(species===7)s.units.push({kind:'Imp',id:779,x:1,y:-30,hp:5,max:50,enemy:true,cd:100})
 advance(1)
 assert.ok(f.cast)
 return {...env,f}
}
test('all twelve telegraphs delay damage, overlapping segments hit only once',()=>{
 for(const [n,damage] of [16,10,18,23,7,16,15,0,14,13,0,17].entries()){
  const {s,f,p,advance}=cast(n)
  advance(f.cast.end-s.tick-1)
  assert.equal(p.hp,p.max)
  advance(1)
  assert.equal(p.hp,p.max-damage)
  if(n===9){advance(14);assert.equal(p.hp,p.max-26)}
  if(n===11)assert.equal(f.hp,57)
  if(n===1||n===8)assert.ok(p.chilled>s.tick)
  if(n===4){advance(28);assert.equal(p.hp,p.max-21)}
  if(n===5)assert.equal(f.hp,56)
  if(n===7)assert.equal(s.units[1].hp,25)
 }
})
test('leaving a telegraph or stepping into the shockwave center avoids damage',()=>{
 for(const n of [0,1,2,3,4,5,6]){
  const {s,p,f,advance}=cast(n)
  p.y=n===3?-31:-26
  if(n===3)p.x=.4
  advance(f.cast.end-s.tick)
  assert.equal(p.hp,p.max)
  assert.equal(f.hp,40)
 }
})

test('each region hides one optional guardian, shared discovery and one reward per shrine',()=>{
 for(const [index,key] of ['aurora','sun','tide','bloom'].entries()){
  const {m,s,p,advance}=setup()
  assert.equal(s.shrines.length,4)
  assert.deepEqual(m.publicView().shrines,[])
  const site=s.shrines[index]
  p.x=site.x;p.y=site.y
  m.input(1,{a:'Challenge'})
  assert.equal(s.units.length,0)
  advance(10)
  assert.equal(m.publicView().shrines[0].boss,key)
  assert.equal(s.units.length,0)
  m.input(1,{a:'Challenge'})
  m.input(1,{a:'Challenge'})
  const f=s.units[0]
  assert.equal(f.boss,key)
  assert.equal(s.units.length,1)
  advance(20)
  assert.ok(f.cast.marks.length)
  const restored=match(Math.random,m.save())
  assert.equal(restored.s.units[0].boss,key)
  assert.ok(restored.s.shrines[index].active)
  advance(f.cast.end-s.tick)
  assert.ok(f.exposedUntil>s.tick)
  const [,gold,silver]=s.bag
  f.hp=1;p.auto=true;p.cd=0
  advance(1)
  assert.ok(site.cleared)
  assert.ok(s.bag[1]>=gold+80)
  assert.equal(s.bag[2],silver+30)
  assert.deepEqual(s.relicsWon,[key])
  m.input(1,{a:'Challenge'})
  assert.ok(!s.units.some(u=>u.boss===key))
 }
})
test('late bosses rotate their own spells and shorten warnings below half health',()=>{
 for(const [day,key,cycle] of [[25,'forge','core rails'],[40,'storm','storm beam'],[60,'eclipse','fan eye'],[90,'wyrm','ring flower'],[125,'nova','storm cross flower']]){
  const {m,s,p,advance}=setup()
  m.configure(p,{day,night:1,left:43,waves:0,patrols:0,damage:0,enemyDamage:0})
  advance(20)
  const f=s.units.find(u=>u.kind==='King')
  assert.equal(f.boss,key)
  Object.assign(f,{x:p.x,y:p.y+1,powerAt:s.tick})
  for(const spell of cycle.split(' ')){
   advance(Math.max(1,f.powerAt-s.tick))
   assert.equal(f.cast.spell,spell)
   assert.equal(f.cast.end-s.tick,f.hp===f.max?38:29)
   advance(f.cast.end-s.tick)
   assert.ok(f.exposedUntil>s.tick)
   f.hp=Math.floor(f.max*.4)
  }
 }
})

test('Wild Lords occupy separate hidden corners on every world size',()=>{
 for(const width of [87,129,181,257]){
  let seed=width
  const m=match(()=>((seed=seed*16807%2147483647)/2147483647),null,false,width)
  m.join(1)
  assert.deepEqual(m.publicView().lairs,[])
  assert.equal(m.s.lairs.length,4)
  assert.equal(new Set(m.s.lairs.map(o=>[Math.sign(o.x),Math.sign(o.y)].join())).size,4)
  for(const o of m.s.lairs){
   assert.ok(Math.min(Math.abs(o.x),Math.abs(o.y))>width*.28)
  }
 }
})
test('Wild Lords require discovery, use distinct spells and grant one mythical reward per lair',()=>{
 for(const [i,spell] of ['antlers','fault','plumes','shell'].entries()){
  const {m,s,p,advance}=setup(),site=s.lairs[i]
  Object.assign(p,{x:site.x,y:site.y,hp:500,max:500})
  const challenge=()=>m.input(1,{a:'Challenge'})
  challenge()
  assert.ok(!site.active)
  advance(10)
  assert.equal(m.publicView().lairs[0].boss,site.boss)
  challenge();challenge()
  const f=s.units.find(u=>u.lord)
  assert.equal(s.units.filter(u=>u.lord).length,1)
  assert.ok(f.max>=5200&&f.roaming&&!site.active)
  m.input(1,{a:'Strike',target:f.id,x1:f.x,y1:f.y})
  advance(1)
  assert.ok(site.active&&!f.roaming&&f.hp<f.max)
  advance(20)
  assert.equal(f.cast.spell,spell)
  if(i===2){
   f.hp=Math.floor(f.max/2)
   advance(1)
   assert.ok(f.hp<=f.max/2&&!f.reborn)
  }
  advance(f.cast.end-s.tick)
  assert.equal(f.cast.step,2)
  assert.ok(f.cast.marks.length&&!f.exposedUntil)
  advance(f.cast.end-s.tick)
  if(i===2){
   assert.equal(f.cast.step,3)
   advance(f.cast.end-s.tick)
  }
  assert.ok(f.exposedUntil>s.tick)
  f.hp=1;p.auto=true;p.cd=0;p.gun=true
  advance(1)
  if(i===2){
   assert.ok(f.eggUntil&&!site.cleared)
   f.hp=1;p.cd=0;advance(1)
  }
  assert.ok(site.cleared)
  assert.equal(p.hoard.length,1)
  assert.equal(p.hoard[0].grade,5)
  assert.equal(p.shards,12)
  assert.deepEqual(p.wildTrophies,[site.boss])
  const recipe={a:'Heirloom',op:'wildCraft',boss:site.boss,shards:12}
  m.input(1,recipe)
  assert.equal(p.shards,12)
  Object.assign(p,{x:0,y:1})
  m.input(1,recipe);m.input(1,recipe)
  assert.equal(p.shards,0)
  assert.equal(p.hoard.length,2)
  assert.equal(p.hoard[1].origin,site.boss)
  assert.equal(p.wildTrophies.length,0)
  assert.equal(s.blessings[['armor','steel','valor','shelter'][i]],5)
  assert.ok(match(Math.random,m.save()).s.lairs[i].cleared)
  challenge()
  assert.ok(!s.units.some(u=>u.lord))
 }
})
test('a full pack converts lord loot to shards and distant heroes receive no local drop',()=>{
 const {m,s,p,advance}=setup(),site=s.lairs[0]
 m.join(2);m.join(3)
 const [,q,r]=s.players
 for(const hero of [p,q])Object.assign(hero,{x:site.x,y:site.y,auto:false})
 q.hoard=Array.from({length:18},(_,id)=>({id}))
 advance(10)
 m.input(1,{fire:true})
 advance(1)
 assert.ok(site.active)
 s.units.find(u=>u.lord).hp=1;p.cd=0
 p.auto=true;advance(1)
 assert.equal(q.shards,36)
 assert.deepEqual(q.wildTrophies,[site.boss])
 assert.equal(q.hoard.length,18)
 assert.equal(r.shards||0,0)
 assert.equal(r.hoard?.length||0,0)
})

test('Wild Lords roam peacefully until a hero lands an in-range strike',()=>{
 const {m,s,p,advance}=setup(),site=s.lairs[0]
 Object.assign(p,{x:site.x,y:site.y+3,auto:true,gun:true})
 advance(10)
 const animal=s.units.find(u=>u.roaming),x=animal.x
 advance(25)
 assert.notEqual(animal.x,x)
 assert.equal(animal.hp,animal.max)
 assert.ok(!site.active)
 const restored=match(Math.random,m.save())
 restored.step()
 assert.equal(restored.s.units.filter(u=>u.roaming).length,1)
 p.auto=false;p.gun=false
 m.input(1,{a:'Strike',target:animal.id})
 advance(6)
 assert.ok(animal.roaming&&!site.active)
 p.gun=true
 m.input(1,{a:'Strike',target:animal.id})
 advance(1)
 assert.ok(site.active&&animal.hp<animal.max)
})

test('habitat growth uses free terrain once and keeps the family approach clear',()=>{
 const {m,s}=setup()
 const site=s.lairs[0]
 s.nodes=[]
 delete s.habitatGrowth
 const grown=match(Math.random,m.save())
 const nodes=grown.s.nodes
 assert.ok(nodes.some(n=>Math.hypot(n.x-site.x,n.y-site.y)<5))
 const occupied=new Set([...s.paths,...s.build,...s.crossings].map(o=>[o.x,o.y].join()))
 for(const n of nodes){
  const key=[n.x,n.y].join()
  assert.ok(!occupied.has(key))
  occupied.add(key)
  assert.ok(!s.lairs.some(o=>Math.abs(n.x-o.x)<3&&Math.abs(n.y-o.y)<2))
 }
 assert.deepEqual(match(Math.random,grown.save()).s.nodes,nodes)
})

test('enraged Wild Lords lock their aim, punish standing still and allow a dodge',()=>{
 for(let i=0;i<4;i++){
  const {m,s,p,advance}=setup(),site=s.lairs[i]
  Object.assign(p,{x:site.x,y:site.y+3,hp:500,max:500,gun:true})
  advance(10)
  const f=s.units.find(u=>u.roaming)
  f.hp=Math.floor(f.max*.4)
  m.input(1,{a:'Strike',target:f.id})
  advance(21)
  assert.equal(f.cast.end-s.tick,23)
  advance(23)
  assert.equal(f.cast.step,2)
  const hp=p.hp
  advance(16)
  assert.ok(p.hp<hp)
  assert.equal(f.cast.step,3)
  const marks=JSON.stringify(f.cast.marks),before=p.hp
  if(i===3)m.input(1,{x:0,y:1})
  else m.input(1,{x:1,y:0})
  advance(15)
  assert.equal(JSON.stringify(f.cast.marks),marks)
  advance(1)
  assert.equal(p.hp,before)
  assert.equal(f.exposedUntil-s.tick,26)
 }
})

test('each Wild Lord cycles three exclusive openers and a signature follow-up',()=>{
 const spells=new Set()
 for(const [i,finish] of ['iceRush','quake','afterglow','drain'].entries()){
  const {m,s,p,advance}=setup(),site=s.lairs[i]
  Object.assign(p,{x:site.x,y:site.y+3,hp:2000,max:2000,gun:true})
  advance(10)
  const f=s.units.find(u=>u.roaming)
  m.input(1,{a:'Strike',target:f.id})
  advance(21)
  for(let turn=0;turn<3;turn++){
   assert.ok(f.cast,site.boss+' should return to casting after movement')
   spells.add(f.cast.spell)
   assert.ok(f.cast.marks.every(o=>Number.isFinite(o.x+o.y)&&o.radius>o.inner))
   const y=p.y
   advance(f.cast.end-s.tick)
   assert.equal(f.cast.spell,finish)
   if(turn===0){
    if(i===0)assert.ok(p.chilled>s.tick)
    if(i===1)assert.ok(p.y>y+.8)
    if(i===2)assert.ok(f.cast.marks.some(o=>o.ember))
   }
   const hp=f.hp
   advance(f.cast.end-s.tick)
   if(i===3)assert.ok(f.hp>hp||f.hp===f.max)
   Object.assign(p,{x:site.x,y:site.y+3})
   advance(f.powerAt-s.tick)
   assert.ok(f.motion)
   for(let n=0;n<200&&!f.cast;n++)advance(1)
  }
  spells.add(finish)
 }
 assert.equal(spells.size,16)
})

function physicalTrial(index,round=0){
 const trial=setup(),{s,p,advance,m}=trial,site=s.lairs[index]
 Object.assign(p,{x:site.x,y:site.y+3,gun:true,hp:1000,max:1000})
 advance(10)
 const f=s.units.find(o=>o.roaming)
 m.input(1,{a:'Strike',target:f.id});advance(1)
 Object.assign(f,{physical:true,round,powerAt:s.tick+1})
 return {...trial,f,site}
}

test('charging into a resource stuns the elk and leaves a temporary ice trail',()=>{
 const {s,f,advance}=physicalTrial(0)
 advance(1)
 const m=f.motion
 assert.equal(m.kind,'charge')
 s.nodes.push({x:m.x+2*Math.cos(m.a),y:m.y+2*Math.sin(m.a),k:0,ready:0})
 advance(m.go-s.tick+6)
 assert.ok(f.ice.length&&f.exposedUntil-s.tick>60&&!f.motion)
 advance(90)
 assert.ok(!f.ice)
})
test('Caldera throws a soldier into the hero and releases it',()=>{
 const {s,f,p,advance}=physicalTrial(1,1)
 const guard={kind:'Guard',x:f.x+2,y:f.y,id:99999,hp:250,max:250,cd:200,owner:p.id,lv:1}
 s.units.push(guard)
 advance(1)
 const m=f.motion
 assert.equal(m.grab,guard.id)
 advance(m.go-s.tick+8)
 assert.ok(guard.lift>1)
 advance(m.end-s.tick+2)
 assert.ok(!guard.lift&&guard.hp<250&&p.hp<1000)
})
test('phoenix takes ranged hits in flight and an unbroken egg revives exactly once',()=>{
 const {s,f,p,m,advance}=physicalTrial(2)
 advance(1);advance(f.motion.go-s.tick+6)
 assert.ok(f.motion.feathers.length)
 const hp=f.hp
 Object.assign(p,{x:f.x,y:f.y+1,gun:false,cd:0})
 m.input(1,{a:'Strike'});advance(1)
 assert.equal(f.hp,hp)
 p.gun=true;p.cd=0;f.hp=1
 m.input(1,{a:'Strike'});advance(1)
 assert.equal(f.eggUntil,s.tick+160)
 assert.ok(!p.wildTrophies&&!f.motion)
 advance(160)
 assert.ok(f.reborn&&!f.eggUntil)
 f.hp=1;p.cd=0;m.input(1,{a:'Strike'});advance(1)
 assert.deepEqual(p.wildTrophies,['vesper'])
})
test('Jadeback reflects ranged shots during its roll and exposes its shell afterward',()=>{
 const {s,f,p,m,advance}=physicalTrial(3)
 advance(1)
 const hp=f.hp,end=f.motion.end
 p.cd=0;m.input(1,{a:'Strike'});advance(1)
 assert.equal(f.hp,hp)
 assert.ok(p.hp<1000)
 advance(end-s.tick)
 assert.equal(f.exposedUntil,s.tick+55)
 Object.assign(p,{x:f.x,y:f.y+1,cd:0})
 m.input(1,{a:'Strike'});advance(1)
 assert.ok(f.hp<hp)
})

test('habitat previews lead with physical moves and survive a mid-attack save',()=>{
 for(const [i,kind] of ['charge','boulder','flight','roll'].entries()){
  const {s,m,p,advance}=setup(),site=s.lairs[i]
  s.habitatTrial=true
  Object.assign(p,{gun:true,x:site.x,y:site.y+3})
  advance(10)
  m.input(1,{a:'Strike'})
  advance(21)
  const f=s.units.find(o=>o.lord)
  assert.equal(f.motion.kind,kind)
  const restored=match(Math.random,m.save())
  assert.deepEqual(restored.s.units.find(o=>o.lord).motion,f.motion)
 }
})
test('repair dispatch protects the keep first, splits jobs and respects Hold',()=>{
 const {s,advance}=setup()
 const keep=s.build[0],tower=s.build.find(b=>b.kind==='Tower')
 keep.hp-=90;tower.hp=10
 const add=(id,x,hold=false)=>{
  const v={id,kind:'Villager',hp:65,max:65,x,y:1,post:{x,y:1},cd:0,hold}
  s.units.push(v)
  return v
 }
 const held=add(771,0,true),near=add(772,1),other=add(773,3)
 advance(20)
 assert.equal(held.fix,undefined)
 assert.equal(near.fix,keep.id)
 assert.equal(other.fix,tower.id)
})

test('regional impacts match the resolved skill on every pulse, including later species',()=>{
 const styles=['iceRake','hail','fireBurst','quake','venom','leech','briars',null,'twinIce','sting','pincer','petalDrain']
 for(const [n,style] of styles.entries()){
  const {s,f,p,advance}=cast(n)
  if(n===10)p.x+=1
  let pulses=0
  do{
   const end=f.cast.end
   advance(end-s.tick)
   assert.equal(f.spellImpact,end)
   assert.ok(s.fx.some(v=>style?v.style===style:v.heal),String(n))
   pulses++
  }while(f.cast&&pulses<4)
  assert.equal(pulses,n===4?3:n===9?2:1)
 }
})
test('protected heroes do not take chill or show a false impact',()=>{
 for(const n of [1,8]){
  const {s,p,f,advance}=cast(n)
  p.protectedUntil=f.cast.end+1
  advance(f.cast.end-s.tick)
  assert.equal(p.hp,p.max)
  assert.ok(!p.chilled)
  assert.ok(!s.fx.some(v=>v.style==='hail'||v.style==='twinIce'))
 }
})

test('signature weapons respect the windup, do not track a dodge and only strike once',()=>{
 for(const evade of [false,true]){
  const {m,s,p,advance}=setup()
  const site=s.shrines[0]
  Object.assign(p,{x:site.x,y:site.y,hp:1000,max:1000})
  advance(10)
  m.input(1,{a:'Challenge'})
  const boss=s.units.find(u=>u.boss==='aurora')
  Object.assign(p,{x:boss.x+3,y:boss.y})
  advance(20)
  const cast=boss.cast
  assert.equal(cast.signature,'aurora')
  const before=p.hp
  advance(15)
  assert.equal(p.hp,before)
  if(evade)p.y+=3
  advance(14)
  const hp=p.hp
  assert.equal(hp<before,!evade)
  assert.equal(cast.struck.length,evade?0:1)
  advance(cast.end-s.tick)
  assert.equal(p.hp,hp)
  assert.ok(boss.exposedUntil>s.tick)
 }
})
