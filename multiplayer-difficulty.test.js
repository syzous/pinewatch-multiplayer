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
test('boss strength ignores hero upgrades and tracks active players without healing on repeated reconnects',()=>{
 const {b,m}=encounter(2,5)
 assert.equal(b.max,encounter(2).b.max)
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

function siegeTest(day=1313,count=282){
 const {m,s,p,advance}=team(1)
 m.configure(p,{day,night:1,left:43,waves:0,patrols:0})
 for(let i=0;i<20;i++)m.step()
 const b=s.units.find(u=>u.kind==='King')
 s.camps=[];s.units=[b];p.auto=false
 Object.assign(b,{x:16,y:16})
 s.studies=[0,1,2,3,4,5]
 s.armory=[4,4,4]
 for(let i=0;i<count;i++){
  const a=i*Math.PI*2/count,r=2.5+(i%10)*.35
  s.units.push({kind:'Archer',id:9000+i,company:'Hawkeye Lodge',lv:7,veteran:true,x:16+r*Math.cos(a),y:16+r*Math.sin(a),owner:1,cd:0,hp:300,max:300})
 }
 return {s,m,b,p,advance}
}
test('night 1313 survives a massed Hawkeye opening and still dies to sustained fire',()=>{
 const {s,b,advance}=siegeTest()
 assert.ok(b.max>siegeTest(125,0).b.max)
 assert.equal(b.max,siegeTest(1313,0).b.max)
 advance(60)
 assert.ok(b.hp>b.max*.7)
 assert.ok(s.units.some(u=>u.kind==='Archer'&&u.hp<u.max))
 advance(360)
 assert.equal(b.hp,0)
})
test('barrage marks fixed positions and exposes the boss after two seconds',()=>{
 const {s,b,advance}=siegeTest(1313,0)
 const troops=Array.from({length:4},(_,i)=>({id:9900+i,owner:1,kind:'Guard',lv:1,hp:100,max:100,x:19,y:19,hold:true}))
 s.units.push(...troops)
 advance(11)
 assert.equal(b.cast.spell,'barrage')
 const delay=b.cast.end-s.tick
 assert.equal(b.cast.end-b.cast.start,40)
 troops[0].x=24
 advance(delay-1)
 assert.equal(troops[1].hp,100)
 advance(1)
 assert.equal(troops[0].hp,100)
 assert.ok(troops[1].hp<100)
 assert.equal(b.cast.repeat,true)
 assert.ok(troops[1].woundedUntil>s.tick)
 troops[1].x=24
 advance(32)
 assert.ok(troops[1].hp>0)
 assert.equal(troops[2].hp,0)
 assert.ok(b.exposedUntil>s.tick)
})
test('heroes bypass the army limit even after troops exhaust the volley',()=>{
 const {m,b,p,advance}=siegeTest(1313,0)
 b.volleyLeft=0;b.volleyTick=m.s.tick
 Object.assign(p,{x:16,y:17,cd:0,blade:10})
 const hp=b.hp
 m.input(1,{fire:true,x1:b.x,y1:b.y})
 advance(1)
 assert.ok(hp-b.hp>b.max*.05/20)
})

test('late raids send larger formations with siege support and stronger regular enemies',()=>{
 function raid(day){
  const {s,p,m,advance}=team(1)
  m.configure(p,{day,night:0,left:1,boss:0,patrols:0})
  s.camps=[];s.units=[]
  advance(20)
  return {s,advance}
 }
 const early=raid(13),late=raid(1313)
 assert.ok(late.s.raid.budget>early.s.raid.budget)
 const units=late.s.units.filter(u=>u.escort)
 assert.ok(units.length>early.s.units.filter(u=>u.escort).length)
 for(const role of ['shield','artillery','mender','breaker'])assert.ok(units.some(u=>u.role===role),role)
 const captain=late.s.units.find(u=>u.captain)
 assert.ok(captain.max>early.s.units.find(u=>u.captain).max)
 const max=captain.max
 late.advance(20)
 assert.equal(captain.max,max)
})
test('night 1315 threatens a distributed mixed army even with one healer per two fighters',()=>{
 const {s,p,m,advance}=team(1)
 m.configure(p,{day:1315,night:0,left:1,waves:0,boss:1,patrols:0})
 s.camps=[];s.units=[];p.auto=false
 s.studies=[0,1,2,3,4,5];s.armory=[4,4,4];s.bag.fill(99999)
 const army=[]
 for(let i=0;i<282;i++){
  const a=i*Math.PI*2/282,r=6.5+(i%10)*.48
  army.push({kind:['Archer','Healer','Guard'][i%3],id:9000+i,company:['Hawkeye Lodge',undefined,'Legion Hall'][i%3],lv:7,veteran:true,x:r*Math.cos(a),y:r*Math.sin(a),owner:1,cd:0,hp:323,max:323})
 }
 s.units.push(...army)
 advance(1219)
 assert.ok(army.some(u=>!u.hp))
 assert.ok(army.some(u=>u.hp))
})

test('opening nights add a fixed escort bonus and leave custom raids alone',()=>{
 for(const [day,count] of [[1,4],[2,4],[3,4],[4,4],[5,5]]){
  const {m,p,s}=team(1)
  m.configure(p,{day,night:1})
  assert.equal(s.raid.count,count)
 }
 const {m,p,s}=team(4)
 m.configure(p,{day:1,night:1,escortCount:3})
 assert.equal(s.raid.count,3)
})

test('the fourth opening patrol arrives as a pair on adjacent tiles',()=>{
 const {m,p,s,advance}=team(1)
 m.configure(p,{day:1,night:1})
 advance(319)
 const ids=new Set(s.units.map(u=>u.id))
 advance(1)
 const batch=s.units.filter(u=>u.enemy&&!ids.has(u.id))
 assert.equal(batch.length,2)
 assert.ok(Math.hypot(batch[0].x-batch[1].x,batch[0].y-batch[1].y)<1.2)
})

test('night ten warns for six seconds, splits the garrison and sends combined arms',()=>{
 const {m,p,s,advance}=team(4)
 m.configure(p,{day:10,night:1,damage:0,enemyDamage:0})
 advance(119)
 assert.ok(!s.raid.push)
 advance(1)
 const {at,sides}=s.raid.push
 assert.equal(at-s.tick,120)
 assert.equal(new Set(sides).size,2)
 m.input(1,{a:'Rally',front:'push'})
 const posts=s.units.filter(u=>u.kind==='Guard').map(u=>u.post)
 assert.ok(posts.some(a=>posts.some(b=>Math.hypot(a.x-b.x,a.y-b.y)>=6)))
 advance(119)
 assert.ok(!s.units.some(u=>u.storm))
 advance(1)
 const wave=s.units.filter(u=>u.storm)
 for(const u of wave){
  const base=['shield','breaker'].includes(u.role)?225:140
  assert.equal(u.max,5*(base+8*9))
 }
 assert.deepEqual(new Set(wave.map(u=>u.front)),new Set(sides))
 for(const role of ['shield','breaker','artillery','mender'])assert.ok(wave.some(u=>u.role===role))
 assert.ok(!s.raid.push)
})
test('siege pushes respect early nights, disabled waves and party disconnects',()=>{
 for(const [day,waves] of [[9,1],[10,0],[10,1]]){
  const {m,p,s,advance}=team(6)
  m.configure(p,{day,night:1,waves,damage:0,enemyDamage:0})
  advance(120)
  if(day===10&&waves){
   assert.equal(s.raid.push.sides.length,3)
   for(let i=2;i<=6;i++)m.connection(i,false)
   advance(1)
   assert.equal(s.raid.push.sides.length,1)
  }else assert.ok(!s.raid.push)
 }
})

test('night ten warlord leads movement, locks aim and replans after a miss',()=>{
 const {m,s,p,b,advance}=siegeTest(10,0)
 Object.assign(p,{x:19,y:16})
 m.input(1,{x:1,y:0})
 advance(11)
 const cast=b.cast
 assert.equal(cast.tactic,'intercept')
 assert.ok(cast.marks[0].x>p.x+1.9)
 const hp=p.hp
 m.input(1,{x:-1,y:0})
 advance(cast.end-s.tick)
 assert.equal(p.hp,hp)
 assert.ok(b.cast.repeat)
 assert.ok(b.cast.marks[0].x<p.x)
 assert.ok(cast.marks[0].x>21)
})
test('tower disruption waits for impact and disables firing for four seconds',()=>{
 const {s,b,advance}=siegeTest(10,0)
 const tower=s.build.find(o=>o.kind==='Tower')
 Object.assign(tower,{x:20,y:16,cd:45})
 const hp=tower.hp
 advance(11)
 assert.equal(b.cast.tactic,'disrupt')
 advance(b.cast.end-s.tick-1)
 assert.equal(tower.hp,hp)
 advance(1)
 assert.ok(tower.hp<hp)
 assert.equal(tower.cd,80)
 assert.ok(b.exposedUntil>s.tick)
})

test('siege preview links open the requested night and spawn its boss',()=>{
 const client=require('node:fs').readFileSync(require.resolve('./client'),'utf8')
 const startup=client.slice(0,client.indexOf('function saveSolo'))
 for(const [day,boss] of [[10,'warlord'],[20,'lich'],[37,null],[50,'titan'],[100,null],[1000,null]]){
  const game=require('node:vm').runInNewContext(startup+'\nopenMatch()',{
   match,URLSearchParams,location:{search:'?server=1&siege=1&day='+day},
   room:null,tutorialMode:false,survivalMode:false,nightStart:false,siegeStart:true
  })
  assert.equal(game.s.day,day)
  const army=game.s.units.filter(u=>u.owner&&!u.enemy&&!u.period)
  assert.equal(army.length,day===10?8:day===20?40:144)
  if(day>=37){
   assert.equal(game.s.width,257)
   assert.equal(game.s.build[0].max,2580)
   const halls=new Set(game.s.build.filter(b=>b.period&&b.lv===7).map(b=>b.id))
   assert.equal(halls.size,17)
   assert.ok(army.every(u=>u.lv===7&&halls.has(u.source)&&u.hp===u.max))
   assert.equal(new Set(army.map(u=>u.x+','+u.y)).size,144)
   assert.equal(army.filter(u=>u.kind==='Archer').length,96)
  }
  if(day===20){
   assert.equal(army.filter(u=>u.kind==='Healer').length,4)
   assert.equal(game.s.build.filter(b=>b.period).length,11)
   assert.ok(army.every(u=>u.source&&u.lv===3))
  }
  assert.ok(game.s.night&&game.s.siegeTrial&&!game.s.started)
  if(!boss)continue
  game.input(1,{x:1})
  for(let i=0;i<361;i++)game.step()
  assert.equal(game.s.units.find(u=>u.kind==='King')?.boss,boss)
 }
})

test('night 20 solo escalates to three fronts and rewards intercepting supplies',()=>{
 for(const cleared of [false,true]){
  const {m,p,s,advance}=team(1)
  m.configure(p,{day:20,night:1,damage:0,enemyDamage:0})
  s.raid.cleared=cleared
  advance(120)
  assert.equal(s.raid.push.sides.length,cleared?1:2)
  advance(120)
  const mortars=s.units.filter(u=>u.siegeMortar)
  assert.equal(mortars.length,cleared?1:2)
  assert.ok(mortars.every(u=>u.role==='artillery'))
  advance(260)
  assert.equal(s.raid.push.sides.length,cleared?1:3)
 }
})

test('help calls identify the caller, use server coordinates and expire after seven seconds',()=>{
 const {m,p,s,advance}=team(2)
 m.input(1,{a:'Ping',help:true,x1:20,y1:20})
 m.input(2,{a:'Ping',x1:4,y1:3})
 assert.deepEqual(m.publicView().pings,[{id:1,x:p.x,y:p.y,help:true,end:140},{id:2,x:4,y:3,end:140}])
 advance(140)
 assert.equal(s.pings.length,0)
})

test('late shrine guardians gain siege protection and retain wound share on reconnect',()=>{
 for(const day of [10,20,50]){
  const {m,p,s}=team(1)
  m.configure(p,{day,night:0})
  const site=s.shrines[0]
  site.found=true
  Object.assign(p,{x:site.x,y:site.y})
  m.input(1,{a:'Challenge'})
  const boss=s.units.find(u=>u.kind==='Guardian'&&u.shrine===site.index)
  assert.equal(boss.siegeTier||0,Math.log2(day/10))
  if(day===10)assert.equal(boss.max,825)
  else assert.ok(boss.max>1600)
  const hp=boss.hp=Math.floor(boss.max*.4)
  m.join(2)
  assert.ok(boss.hp>hp)
  m.connection(2,false)
  assert.equal(boss.hp,hp)
 }
})

test('day 20 veteran growth preserves wounds and avoids double scaling storm troops',()=>{
 const {m,s,p,advance}=team(1)
 m.configure(p,{day:20,night:0,damage:0,enemyDamage:0})
 const unit={id:-23,kind:'Ogre',enemy:true,x:13,y:0,max:100,hp:50,cd:50,role:'shield'}
 const storm={...unit,id:-24,storm:true}
 s.units.push(unit,storm)
 advance(3)
 assert.equal(unit.max,204)
 assert.equal(unit.hp,102)
 assert.ok(storm.max<105)
})

test('team orders coexist with pings and reject stale answers, invalid targets and unauthorized cancellations',()=>{
 const {m,s,advance}=team(3)
 const order=(id,x1=4,signal='Defend here')=>m.input(id,{a:'TeamOrder',signal,x1,y1:1})
 const answer=(serial,join=true)=>m.input(3,{a:'AnswerOrder',serial,join})
 m.input(1,{a:'Ping',help:true,x1:0,y1:0})
 order(1);order(2,7,'Gather here')
 const [first,second]=s.teamOrders
 order(1,44);order(1,0,'unknown')
 m.input(2,{a:'CancelOrder',serial:first.serial})
 answer(first.serial);answer(first.serial)
 assert.deepEqual(first.responders,[3])
 answer(second.serial)
 assert.deepEqual(first.responders,[])
 assert.deepEqual(second.responders,[3])
 answer(first.serial,false)
 assert.deepEqual(second.responders,[3])
 order(2,-7,'Attack here')
 answer(second.serial)
 assert.deepEqual(s.teamOrders[1].responders,[])
 assert.equal(s.pings.length,1)
 m.input(1,{a:'CancelOrder',serial:first.serial})
 assert.equal(s.teamOrders.length,1)
 advance(899)
 assert.equal(s.teamOrders.length,1)
 advance(1)
 assert.deepEqual(s.teamOrders,[])
})

test('roles are optional and disconnecting clears orders and acknowledgments',()=>{
 const {m,s,p}=team(2)
 m.input(1,{a:'TeamRole',role:'Explorer'})
 m.input(1,{a:'TeamRole',role:'invalid'})
 assert.equal(p.teamRole,'Explorer')
 m.input(1,{a:'TeamOrder',signal:'Build here',x1:1,y1:-5})
 const serial=s.teamOrders[0].serial
 m.input(2,{a:'AnswerOrder',serial,join:true})
 assert.deepEqual(m.publicView().teamOrders[0].responders,[2])
 m.connection(2,false)
 assert.deepEqual(s.teamOrders[0].responders,[])
 m.connection(1,false)
 assert.deepEqual(s.teamOrders,[])
})

test('dawn reports count actual hero repair HP and start a fresh day',()=>{
 const {m,s,p,advance}=team(2)
 m.configure(p,{day:1,night:1,left:2,waves:0,patrols:0,boss:0})
 s.build[0].hp-=9
 Object.assign(p,{x:0,y:1})
 m.input(1,{r:true})
 advance(40)
 assert.equal(s.lastShift.day,1)
 assert.equal(s.lastShift.rows[0].repairs,9)
 assert.equal(p.contribution,undefined)
})

function fallenTeam(count=2){
 const env=team(count),{s}=env
 s.started=true
 s.units=[];s.camps=[]
 for(const u of s.players)Object.assign(u,{x:4,y:2,auto:false})
 Object.assign(s.players[1],{hp:0,back:160,x:5})
 return env
}

test('two rescuers cannot stack speed or receive duplicate credit',()=>{
 const {m,s,advance,p}=fallenTeam(3),q=s.players[1]
 m.input(1,{r:true});m.input(3,{r:true})
 advance(39)
 assert.equal(q.hp,0)
 assert.equal(m.publicView().players[0].rescue.ticks,39)
 advance(1)
 assert.equal(q.hp,Math.ceil(q.max/2))
 assert.equal(q.back,undefined)
 assert.equal(q.protectedUntil,s.tick+30)
 assert.equal(p.contribution.rescues,1)
 assert.equal(s.players[2].contribution,undefined)
 assert.ok(s.players.every(u=>!u.rescue))
})

test('rescues reset on movement, release, damage and disconnect',()=>{
 const {m,s,advance,p}=fallenTeam()
 m.input(1,{r:true});advance(10)
 m.input(1,{r:true,x:1});advance(1)
 assert.ok(!p.rescue)
 m.input(1,{r:true});advance(10)
 m.input(1,{});advance(1)
 assert.ok(!p.rescue)
 m.input(1,{r:true});advance(10)
 p.hurt=s.tick;advance(1)
 assert.ok(!p.rescue)
 advance(10)
 assert.equal(p.rescue.ticks,10)
 m.connection(2,false)
 assert.ok(!p.rescue)
 advance(40)
 assert.equal(s.players[1].hp,0)
 m.connection(2,true);advance(5)
 assert.equal(p.rescue.ticks,5)
 m.connection(1,false)
 assert.ok(!p.rescue)
 advance(160-s.tick)
 assert.deepEqual([s.players[1].hp,s.players[1].x,s.players[1].y],[s.players[1].max,0,2])
})

test('joint defense rewards two distinct heroes hitting the same nearby foe only once at dawn',()=>{
 for(const both of [false,true]){
  const {m,s,p,advance}=team(2)
  m.configure(p,{day:3,night:1,left:4,waves:0,patrols:0,boss:0})
  s.camps=[]
  s.units=[{kind:'Imp',enemy:true,id:9999,hp:5000,max:5000,x:4,y:2,cd:200,frozenUntil:10000}]
  for(const u of s.players)Object.assign(u,{x:4,y:2,auto:both||u===p})
  s.started=true
  advance(79)
  const silver=s.bag[2]
  advance(1)
  assert.equal(s.lastShift.defenseSilver,both?10:0)
  assert.equal(s.bag[2],silver+(both?10:0))
 }
})

test('a lethal hit opens the rescue window and protection expires in combat',()=>{
 const {m,s,p,advance}=team(2),q=s.players[1]
 m.configure(p,{day:2,waves:0,boss:0,patrols:0})
 s.started=true
 s.camps=[]
 Object.assign(p,{x:4,y:2,auto:false})
 Object.assign(q,{x:5,y:2,hp:1,auto:false})
 const attacker={id:9999,kind:'Imp',enemy:true,hp:1000,max:1000,x:5,y:2,cd:0}
 s.units=[attacker]
 advance(1)
 assert.equal(q.hp,0)
 assert.equal(q.back,s.tick+160)
 attacker.frozenUntil=s.tick+41
 m.input(1,{r:true});advance(40)
 const hp=q.hp
 assert.equal(hp,Math.ceil(q.max/2))
 attacker.cd=0
 advance(29)
 assert.equal(q.hp,hp)
 advance(1)
 assert.ok(q.hp<hp)
})
