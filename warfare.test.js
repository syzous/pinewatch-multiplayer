const test=require('node:test'),assert=require('node:assert/strict'),match=require('./game')
function setup(n=1){
 let seed=730
 const m=match(()=>((seed=seed*16807%2147483647)/2147483647))
 for(let id=1;id<=n;id++)m.join(id)
 const {s}=m,p=s.players[0]
 const input=(a,extra)=>m.input(1,{a,x:0,y:0,...extra})
 const advance=n=>{while(n--)m.step()}
 const config=opts=>m.configure(p,{boss:0,waves:0,patrols:0,...opts})
 return {m,s,p,input,advance,config}
}
test('keep 5 → 6 → 7 with warehouse upgrades, research and capped shared stock',()=>{
 const {s,p,input,config,advance}=setup(2)
 config({day:1,daySeconds:3600})
 const keep=s.build[0]
 s.studies=[0,1,2,4];s.banners=1
 p.x=0;p.y=1
 const upgrade=b=>input('Upgrade',{target:b.id,level:b.lv})
 const stock=n=>{s.bag=[160+100*n,100+60*n,40+30*n,40,40]}
 stock(0);input('Warehouse',{x1:2,y1:1})
 const warehouse=s.build.find(b=>b.kind==='Warehouse')
 assert.ok(warehouse)
 for(let i=1;i<3;i++){stock(i);upgrade(warehouse)}
 for(let i=1;i<5;i++){stock(3);upgrade(keep)}
 assert.equal(keep.lv,5)
 stock(3);upgrade(keep);assert.equal(keep.lv,5)
 assert.match(p.msg,/Imperial/)
 warehouse.lv=2;input('Research',{index:5});assert.ok(!s.research)
 warehouse.lv=3
 for(const index of [3,5]){
  input('Research',{index});assert.equal(s.research.index,index)
  advance(800);assert.ok(s.studies.includes(index))
 }
 assert.equal(s.deliveries,0);assert.equal(s.caches,0)
 stock(3);upgrade(keep);assert.equal(keep.lv,6)
 assert.deepEqual(s.bag.slice(0,3),[10,55,67])
 stock(3);upgrade(keep);assert.equal(keep.lv,6)
 for(let i=3;i<5;i++){stock(i);upgrade(warehouse)}
 stock(5);upgrade(keep);assert.equal(keep.lv,7)
})
test('recruitment respects the gold reserve and waits for supplies',()=>{
 const {s,input,config,advance}=setup()
 config({day:10});s.bag=[100,100,20,20,20]
 input('Lodge',{x1:2,y1:1})
 const b=s.build.find(o=>o.kind==='Lodge')
 const count=()=>s.units.filter(u=>u.source===b.id).length
 s.bag[1]=26;b.next=s.tick+1
 input('RecruitReserve',{enabled:true})
 advance(1);assert.equal(count(),0)
 s.bag[1]=28;advance(20);assert.equal(count(),1)
 assert.equal(s.bag[1],25);assert.equal(s.bag[4],17)
 input('RecruitReserve',{enabled:false})
 b.next=s.tick+1;s.bag[4]=2;advance(1);assert.equal(count(),1)
 s.bag[4]=3;advance(20);assert.equal(count(),2);assert.equal(s.bag[4],0)
})
function forecast(n,wealthy=false,holdings=0){
 const {s,config,m}=setup(n)
 const c=s.camps.find(o=>!o.peace&&o.vault==null)
 c.level=3
 s.camps=[c]
 for(const mine of s.mines.slice(0,holdings))mine.domain=c.id
 if(wealthy){s.bag.fill(9000);for(const b of s.build)b.lv=7}
 config({day:15,night:0,waves:1,left:25})
 return {s,m,c}
}
test('forecasts ignore player wealth, spend hostile stores and resize without double billing',()=>{
 const {s,m,c}=forecast(4)
 const rich=forecast(4,true).s.raid
 assert.equal(s.raid.budget,rich.budget)
 assert.deepEqual(s.raid.force,['breaker'])
 assert.deepEqual(forecast(4,false,1).s.raid.force,['artillery'])
 assert.equal(c.warGold,1);assert.equal(c.warFood,2)
 const budget=s.raid.budget
 m.connection(4,false);assert.ok(s.raid.budget<budget)
 m.connection(4,true);assert.equal(s.raid.budget,budget)
 assert.equal(c.warGold,1)
 for(const n of [1,2,4,8,16]){
  const {raid}=forecast(n).s
  assert.equal(raid.budget,Math.round(11*(1+.7*(n-1)))+2)
  assert.ok(raid.count+(raid.flank?.count||0)+(raid.third?.count||0)<=54)
 }
})
test('a scout must survive the reporting window to counter archers',()=>{
 for(const intercept of [true,false]){
  const {s,p,advance,config}=setup()
  for(const c of s.camps)c.level=3
  config({day:11,waves:1,night:0,left:56,damage:0})
  advance(20)
  const scout=s.units.find(u=>u.role==='scout')
  assert.ok(scout)
  scout.x=0;scout.y=-9
  for(let i=0;i<4;i++)s.units.push({kind:'Archer',id:-5-i,hp:70,max:70,x:1,y:-2,hold:true,lv:1,owner:1,cd:0})
  advance(1);assert.equal(scout.reportAt,s.tick+120)
  if(intercept){
   p.x=0;p.y=-9;p.gun=false;p.auto=true;p.cd=0;scout.hp=1;s.rules.damage=100
  }
  advance(121)
  if(intercept){assert.ok(s.raid.intercepted);assert.equal(s.raid.intel,undefined)}
  else assert.equal(s.raid.intel,'shield')
 }
})
test('siege shots mark the ground for two seconds and killing the gunner cancels the shot',()=>{
 for(const canceled of [true,false]){
  const {s,config,advance}=setup()
  config({day:11,damage:0})
  const tower=s.build.find(b=>b.kind==='Tower')
  const gunner={kind:'Ogre',role:'artillery',id:-11,hp:200,max:200,x:tower.x,y:tower.y-5,enemy:true,cd:0}
  s.units.push(gunner)
  advance(1)
  const target=s.build.find(b=>b.x===gunner.marks[0].x&&b.y===gunner.marks[0].y)
  const hp=target.hp
  if(canceled)gunner.hp=0
  advance(39);assert.equal(target.hp,hp)
  advance(1);assert.equal(target.hp,canceled?hp:hp-85)
 }
})


test('midgame patrols bring shields then breachers on a fixed schedule',()=>{
 for(const [day,batch,roles] of [[9,8,[]],[10,8,['shield']],[15,8,['shield','breaker']],[25,12,['shield','breaker']]]){
  const {s,config,advance}=setup()
  config({day,night:1,patrols:1,damage:0,enemyDamage:0})
  const threat=8+Math.round(12*(day-8)/(day+8))
  advance(batch*Math.max(30,85-5*threat)-1)
  const ids=new Set(s.units.map(o=>o.id))
  advance(1)
  assert.deepEqual(s.units.filter(o=>!ids.has(o.id)&&o.nightRaid).map(o=>o.role),roles)
 }
})

test('a paid wagon survives a save and delivers its sponsor’s trained specialist exactly once',()=>{
 const {m,s,config}=setup()
 s.realm='winter'
 const c=s.camps.find(o=>o.faction&&!o.peace)
 s.camps=[c]
 c.warGold=20;c.warFood=10
 config({day:11,night:0,waves:1,left:30,damage:0})
 const order=s.raid.orders[0]
 assert.equal(c.drill,1)
 const restored=match(Math.random,m.save())
 const state=restored.s
 assert.ok(restored.publicView().units.some(o=>o.id===order.cart))
 for(let i=0;i<600;i++)restored.step()
 const troops=state.units.filter(u=>u.sponsor===c.id)
 assert.equal(troops.length,1)
 assert.equal(troops[0].role,order.role)
 assert.equal(troops[0].drill,1)
 assert.ok(!state.units.some(o=>o.role==='supply'))
 assert.equal(state.camps[0].warGold,c.warGold)
})
test('intercepting a convoy pays silver and removes its specialists and troop budget',()=>{
 const {s,m,c}=forecast(4)
 const order=s.raid.orders[0],wagon=s.units.find(o=>o.id===order.cart)
 const before=s.raid.budget,silver=s.bag[2]
 const g=s.units.find(u=>u.owner===1)
 m.input(1,{a:'Assault',ids:[g.id],target:wagon.id})
 assert.equal(g.assault,wagon.id)
 Object.assign(g,{x:wagon.x,y:wagon.y,cd:0})
 wagon.hp=1
 m.step()
 assert.equal(s.bag[2],silver+4)
 assert.equal(s.raid.budget,before-2)
 assert.equal(s.raid.force.length,0)
 for(let t=1;t<500;t++)m.step()
 assert.ok(!s.units.some(u=>u.sponsor===c.id))
 assert.equal(s.raid.budget,before-2)
})
test('a diplomatic truce or a missed supply deadline cancels the order without silver',()=>{
 for(const truce of [true,false]){
  const {s,m,c}=forecast(1)
  const silver=s.bag[2]
  if(truce)c.allied=true
  else s.units.find(u=>u.role==='supply').frozenUntil=s.tick+700
  for(let i=0;i<(truce?5:500);i++)m.step()
  assert.ok(s.raid.orders[0].cancelled)
  assert.equal(s.bag[2],silver)
  assert.equal(s.raid.force.length,0)
 }
})
test('scout intelligence belongs to its sponsor and expires after two more days',()=>{
 const {s,config,advance}=setup()
 s.realm='forest'
 for(const c of s.camps){c.warGold=20;c.warFood=12}
 config({day:11,waves:1,night:0,left:56,damage:0})
 advance(20)
 const f=s.units.find(u=>u.role==='scout')
 f.x=0;f.y=-9
 for(const x of [2,-2])s.build.push({id:900+x,kind:'Farm',hp:400,max:400,lv:1,x,y:-2})
 advance(121)
 const c=s.camps.find(o=>o.id===f.sourceCamp)
 assert.equal(c.report.role,'forager')
 assert.equal(c.report.expires,13)
 assert.ok(!s.camps.some(o=>o!==c&&o.report))
 advance(379)
 assert.equal(s.raid.orders.find(o=>o.source===c.id).role,'forager')
 config({day:14,left:25,waves:1})
 assert.ok(!s.raid.orders.some(o=>o.role==='forager'))
})

test('battery moves through a breached lane before aiming a fresh shot at the keep',()=>{
 const {s,advance,config}=setup()
 config({day:20,damage:0})
 s.raid.side=1
 const keep=s.build[0],gate=s.build.find(o=>o.kind==='Gate'&&o.x===7&&o.y===0)
 const gun={kind:'Ogre',enemy:true,id:-50,captain:true,battery:10,x:11,y:0,hp:1000,max:1000,cd:0}
 s.units.push(gun)
 gate.hp=1
 advance(1)
 assert.deepEqual(gun.marks,[{x:7,y:0}])
 advance(40)
 assert.equal(gate.hp,0)
 const hp=keep.hp
 advance(41)
 assert.equal(keep.hp,hp)
 assert.ok(gun.x<11)
 for(let i=0;i<120&&!gun.rockfall;i++)advance(1)
 assert.ok(gun.rockfall)
 assert.ok(Math.hypot(gun.x,gun.y)<=4.5)
 assert.equal(gun.rockfall-s.tick,40)
 advance(39)
 assert.equal(keep.hp,hp)
 advance(1)
 assert.ok(keep.hp<hp)
})
test('mortar splash respects keep range and intact gate cover',()=>{
 for(const [y,blocked] of [[7,true],[4.4,true],[3,false]]){
  const {s,advance,config}=setup()
  config({day:20,damage:0})
  const keep=s.build[0],hp=keep.hp
  s.units.push({kind:'Ogre',role:'artillery',enemy:true,id:-51,storm:true,siegeMortar:true,x:0,y,hp:1000,max:1000,cd:0,marks:[{x:0,y:1}],rockfall:s.tick+1})
  advance(1)
  assert.equal(keep.hp===hp,blocked)
 }
})

test('V59 forecasts cover each commander and omen once per cycle and survive roster changes',()=>{
 const leaders=new Set(),omens=new Set()
 for(let day=10;day<15;day++){
  const {m,s,p}=setup()
  m.configure(p,{day,night:0,left:20})
  const {command,omen}=s.raid
  leaders.add(command);omens.add(omen)
  m.join(2)
  m.configure(p,{night:1})
  assert.equal(s.raid.omen,omen)
  const leader=s.units.find(u=>u.captain)
  assert.equal(leader.command,command)
  const guard=s.units.filter(u=>u.escort===leader.id)
  assert.ok([guard.some(u=>u.role==='breaker'),guard.some(u=>u.pursuer),
   guard.some(u=>u.role==='forager'),guard.some(u=>u.beast==='Ram'),guard.some(u=>u.role==='artillery')][command])
 }
 assert.deepEqual([...leaders].sort(),[0,1,2,3,4])
 assert.deepEqual([...omens].sort(),[0,1,2,3,4])
})
test('treasure commander pays once and interrupts the escort barrage',()=>{
 const {m,p,s,advance}=setup()
 m.configure(p,{day:20,night:1})
 s.raid.omen=4
 const leader=s.units.find(u=>u.captain),escort=s.units.find(u=>u.escort===leader.id)
 Object.assign(leader,{x:p.x+.4,y:p.y,hp:1})
 Object.assign(escort,{role:'artillery',rockfall:s.tick+30,marks:[{x:0,y:0}]})
 const gold=s.bag[1],silver=s.bag[2]
 m.input(1,{a:'Strike',x1:leader.x,y1:leader.y,target:leader.id})
 advance(1)
 assert.ok(s.raid.cleared)
 assert.equal(escort.fallBack,s.tick+50)
 assert.equal(escort.rockfall,undefined)
 assert.ok(s.bag[1]>=gold+50&&s.bag[2]>=silver+12)
 const after=s.bag.slice(1,3)
 advance(3)
 assert.deepEqual(s.bag.slice(1,3),after)
})

test('defensive rally assigns a common opening volley and manual orders release it',()=>{
 const {m,p,s,input}=setup()
 m.configure(p,{day:10,night:1,troops:2,count:6})
 const archers=s.units.filter(u=>u.owner&&u.kind==='Archer')
 input('Rally')
 assert.equal(archers.length,6)
 assert.ok(archers.every(u=>u.volleyAt===s.tick+24))
 input('Hold',{ids:[archers[0].id],x1:0,y1:0})
 assert.equal(archers[0].volleyAt,undefined)
 assert.equal(archers[1].volleyAt,s.tick+24)
})

test('a reported healer line changes siege targeting only if its wagon arrives',()=>{
 for(const stop of [false,true]){
  const {s,advance,config}=setup()
  s.realm='winter'
  const camp=s.camps.find(c=>c.faction&&!c.peace)
  s.camps=[camp];camp.warGold=20;camp.warFood=12
  config({day:11,waves:1,patrols:1,night:0,left:56,damage:0,enemyDamage:0})
  advance(20)
  const scout=s.units.find(u=>u.role==='scout')
  Object.assign(scout,{x:0,y:-9})
  for(const x of [-1,1])s.units.push({id:-100+x,x,y:-2,hp:80,max:80,kind:'Healer',hold:true,lv:1,owner:1,cd:0})
  advance(500)
  assert.equal(s.raid.counter.plan,'healers')
  const cart=s.units.find(u=>u.id===s.raid.orders[0].cart)
  if(stop)cart.hp=0
  else Object.assign(cart,cart.dest)
  advance(840)
  assert.equal(!!s.raid.counter.stopped,stop)
  const wave=s.units.filter(u=>u.storm)
  assert.equal(wave.length,5)
  assert.equal(wave.filter(u=>u.counter==='healers'&&u.role==='raider').length,stop?0:2)
 }
})

test('unopposed large-map wagons can deliver a real scout plan before nightfall',()=>{
 let seed=730
 const m=match(()=>((seed=seed*16807%2147483647)/2147483647),null,false,257,0,null,true)
 m.join(1)
 const s=m.s
 for(const c of s.camps){c.warGold=20;c.warFood=12}
 m.configure(s.players[0],{day:11,waves:1,patrols:1,night:0,left:56,damage:0,enemyDamage:0})
 for(let i=0;i<20;i++)m.step()
 const scout=s.units.find(u=>u.role==='scout')
 for(let i=0;i<4;i++)s.units.push({id:-100-i,kind:'Archer',x:scout.x*.4,y:scout.y*.4,hp:80,max:80,owner:1,hold:true,lv:1,cd:0})
 for(let i=0;i<1100;i++)m.step()
 assert.equal(s.raid.counter.plan,'archers')
 assert.ok(!s.raid.counter.stopped)
 assert.ok(s.raid.orders.length>=1)
 assert.ok(s.raid.orders.every(o=>!o.cancelled))
 for(let i=0;i<240;i++)m.step()
 assert.ok(s.units.some(u=>u.storm&&u.counter==='archers'&&u.role==='raider'))
})

test('scouts distinguish compact troops, tower lines, exposed farms and absent heroes',()=>{
 for(const plan of ['crowd','towers','farms','absent']){
  const {s,p,config,advance}=setup()
  for(const c of s.camps){c.warGold=20;c.warFood=12}
  config({day:11,waves:1,night:0,left:56,damage:0})
  advance(20)
  const f=s.units.find(u=>u.role==='scout')
  Object.assign(f,{x:0,y:-9})
  if(plan==='crowd')for(let i=0;i<5;i++)s.units.push({kind:'Guard',id:-20-i,hp:80,max:80,x:i*.2,y:-3,hold:true,lv:1,owner:1,cd:0})
  if(plan==='absent'){
   p.x=21;p.y=10
   s.build=s.build.filter(b=>b.kind!=='Tower')
  }
  if(plan==='farms'||plan==='towers')for(const x of [-2,2]){
   s.build.push({kind:plan==='farms'?'Farm':'Tower',id:-50+x,hp:400,max:400,x,y:-3,lv:1,cd:1000})
  }
  advance(121)
  assert.equal(s.raid.counter?.plan,plan)
 }
})
