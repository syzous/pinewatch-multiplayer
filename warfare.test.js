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
