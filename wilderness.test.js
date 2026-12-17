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
