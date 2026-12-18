const test=require('node:test')
const assert=require('node:assert/strict')
const match=require('./game')

function team(count){
 let seed=730
 const m=match(()=>((seed=seed*16807%2147483647)/2147483647))
 for(let id=1;id<=count;id++)m.join(id)
 const {s}=m
 const advance=n=>{for(let i=0;i<n;i++)m.step()}
 return {m,s,advance,p:s.players[0]}
}
test('scouts retain the chosen approach while connected heroes change the invasion size',()=>{
 const {m,s,p}=team(1)
 m.configure(p,{day:5,night:0,left:20})
 const side=s.raid.side
 assert.ok(s.raid.flank)
 assert.ok(!s.raid.third)
 for(let i=2;i<=5;i++)m.join(i)
 assert.equal(s.raid.side,side)
 assert.equal(new Set([side,s.raid.flank.side,s.raid.third.side]).size,3)
 m.connection(5,false)
 assert.ok(!s.raid.third)
 m.connection(5,true)
 m.configure(p,{night:1})
 for(const lane of [s.raid,s.raid.flank,s.raid.third]){
  const dir=[[0,-1],[1,0],[0,1],[-1,0]][lane.side]
  const arrivals=s.units.filter(o=>o.escort===s.raid.leader&&o.x*dir[0]+o.y*dir[1]>=39)
  assert.equal(arrivals.length,lane.count)
 }
 m.input(1,{a:'Rally',front:'third'})
 assert.ok(p.msg.includes(['north','east','south','west'][s.raid.third.side]))
})
test('ordinary raids split from night 3, while a solo run keeps its single approach',()=>{
 for(const [n,day,flank] of [[1,3,false],[2,2,false],[2,3,true]]){
  const {m,p,s}=team(n)
  m.configure(p,{day,night:1})
  assert.equal(!!s.raid.flank,flank)
 }
})
test('an away team gets six seconds to rally to an uncovered gate before flanking troops arrive',()=>{
 const {m,p,s,advance}=team(3)
 m.configure(p,{day:6,night:1,boss:0,patrols:0,damage:0,enemyDamage:0})
 for(const hero of s.players)Object.assign(hero,{x:22,y:12,auto:false})
 advance(160)
 const a=s.raid.ambush
 assert.equal(a.at,s.tick+120)
 assert.ok(![s.raid.side,s.raid.flank.side].includes(a.side))
 advance(119)
 assert.ok(!s.units.some(o=>o.ambush))
 advance(1)
 assert.equal(s.units.filter(o=>o.ambush).length,a.count)
 advance(30)
 assert.equal(s.units.filter(o=>o.ambush).length,a.count)
})
function encounter(n,level=1){
 const env=team(n),{s,m,p,advance}=env
 m.configure(p,{level,day:25,night:1,left:43,waves:0,patrols:0})
 advance(20)
 const b=s.units.find(o=>o.kind==='King')
 s.units=[b];s.camps=[]
 Object.assign(b,{x:21,y:20,frozenUntil:10000})
 for(const hero of s.players)Object.assign(hero,{x:21,y:21,auto:false,cd:0})
 const strike=id=>{
  s.players[id-1].cd=0
  m.input(id,{fire:true,x1:b.x,y1:b.y})
  advance(1)
  m.input(id,{})
 }
 return {...env,b,strike}
}
test('boss strength reflects progression and active players without healing on repeated reconnects',()=>{
 const {b,m}=encounter(2,5)
 assert.ok(b.max>encounter(2).b.max)
 assert.ok(b.power<=30)
 const max=b.max
 b.hp=Math.floor(max*.7)
 const hp=b.hp
 for(let i=0;i<10;i++){
  m.connection(2,false)
  assert.equal(b.party,1)
  assert.ok(Math.abs(b.hp/b.max-hp/max)<.001)
  m.connection(2,true)
  assert.equal(b.hp,hp)
  assert.equal(b.max,max)
 }
 m.join(3)
 assert.equal(b.party,3)
 assert.ok(b.max>max)
 m.leave(3)
 assert.equal(b.hp,hp)
})
test('two distinct heroes must strike within five seconds to earn a five-second damage window',()=>{
 const {s,b,advance,strike}=encounter(2)
 b.hp=Math.floor(b.max/2)
 const hp=b.hp
 strike(1)
 assert.equal(b.hp,hp-13)
 strike(1)
 assert.equal(b.ward.first,1)
 advance(100)
 strike(2)
 assert.equal(b.ward.first,2)
 strike(1)
 assert.equal(b.ward,undefined)
 assert.equal(b.vulnerable,s.tick+100)
 const after=b.hp
 strike(1)
 assert.equal(b.hp,after-64)
 advance(100)
 strike(1)
 assert.equal(b.hp,after-96)
})
test('solo, downed or disconnected teammates never leave a mandatory two-player shield',()=>{
 const {s,b,m,advance}=encounter(2)
 b.hp=Math.floor(b.max*.4);advance(1)
 assert.ok(b.ward)
 m.connection(2,false)
 assert.ok(!b.ward)
 assert.equal(s.players.length,2)
 m.input(2,{x:1})
 assert.deepEqual(s.players[1].input,{})
 for(const n of [1,2]){
  const env=encounter(n)
  if(n===2)Object.assign(env.s.players[1],{hp:0,back:9999})
  env.b.hp=Math.floor(env.b.max/3)
  env.advance(2)
  assert.ok(!env.b.ward)
 }
})
test('duplicate classes add two seconds per teammate to new casts, capped at six',()=>{
 for(const [n,expected] of [[1,20],[2,22],[3,24],[8,26],[16,26]]){
  const {m,p}=team(n)
  m.input(1,{a:'Skill'})
  assert.equal(p.skillAt,expected*20)
 }
 const {m,p}=team(3)
 m.input(2,{a:'Profession',index:1})
 m.connection(3,false)
 m.input(1,{a:'Skill'})
 assert.equal(p.skillAt,400)
})

test('losing players cancels pending flanks, lowers reserves and never respawns a dispatched squad',()=>{
 const {m,s,p,advance}=team(4)
 m.configure(p,{day:10,night:1,boss:0,patrols:0,damage:0,enemyDamage:0})
 for(const hero of s.players)Object.assign(hero,{x:22,y:12,auto:false})
 advance(160)
 const count=s.raid.reserves
 assert.ok(s.raid.ambush)
 for(const id of [2,3,4])m.connection(id,false)
 assert.ok(!s.raid.ambush)
 assert.ok(s.raid.reserves<count)
 advance(401)
 assert.ok(!s.units.some(u=>u.ambush))
 assert.ok(s.raid.sent)
 m.connection(2,true)
 assert.equal(s.raid.reserves,undefined)
})
test('the shrine shield only counts living heroes inside the encounter',()=>{
 const {m,s,p,advance}=team(2)
 const site=s.shrines[0]
 site.found=true
 Object.assign(p,{x:site.x,y:site.y,auto:false})
 m.input(1,{a:'Challenge'})
 const b=s.units.find(u=>u.kind==='Guardian')
 b.hp=Math.floor(b.max/2)
 advance(1)
 assert.ok(!b.ward)
 Object.assign(s.players[1],{x:p.x,y:p.y,auto:false})
 advance(1)
 assert.ok(b.ward)
 m.connection(2,false)
 assert.ok(!b.ward)
 m.connection(2,true)
 assert.ok(b.ward)
})

test('16 heroes spawn separately and reusing slot 16 grants no extra guards',()=>{
 assert.equal(match.partySize,16)
 const {m,s}=team(16)
 const check=()=>{
  assert.equal(s.players.length,16)
  assert.equal(new Set(s.players.map(p=>p.x+','+p.y)).size,16)
  assert.equal(s.units.filter(u=>u.kind==='Guard').length,32)
 }
 check()
 m.leave(16)
 m.join(16)
 check()
})
