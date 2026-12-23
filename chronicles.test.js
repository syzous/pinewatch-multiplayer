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
