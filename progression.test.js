const test=require('node:test')
const assert=require('node:assert/strict')
const match=require('./game')
function start(size=87){
 let seed=55
 const game=match(()=>((seed=seed*16807%2147483647)/2147483647),null,false,size)
 game.join(1)
 return game
}
test('upgrades enforce prices, age caps, stale levels and permanent tower choices',()=>{
 const {s,input}=start()
 const tower=s.build.find(b=>b.kind==='Tower')
 const upgrade=(level=tower.lv)=>input(1,{a:'Upgrade',target:tower.id,level})
 upgrade()
 assert.deepEqual(s.bag.slice(0,3),[75,30,12])
 upgrade()
 assert.equal(tower.lv,2)
 s.studies=[0,2]
 upgrade(1)
 assert.equal(tower.lv,2)
 s.bag[2]=2
 upgrade()
 assert.deepEqual(s.bag.slice(0,3),[75,30,2])
 s.bag[2]=3
 upgrade()
 assert.deepEqual(s.bag.slice(0,3),[30,10,0])
 s.bag=[2000,2000,2000,0,0]
 upgrade()
 assert.equal(tower.lv,3)
 s.studies.push(1,3)
 upgrade();upgrade();upgrade()
 assert.equal(tower.lv,5)
 s.studies.push(4,5)
 upgrade()
 assert.equal(tower.lv,5)
 for(const pathType of ['constructor','Lightning','Fire'])input(1,{a:'Specialize',target:tower.id,pathType})
 assert.equal(tower.pathType,'Lightning')
 upgrade();upgrade();upgrade()
 assert.equal(tower.lv,7)
 assert.deepEqual(s.bag.slice(0,3),[1479,1794,1872])
})
test('mines scale with the map, obey fog, and guard rich deposits',()=>{
 for(const [size,total] of [[87,21],[129,30],[181,43],[257,63]]){
  const game=start(size),s=game.s
  assert.equal(s.mines.length,total)
  assert.equal(game.publicView().mines.length,0)
  const site=s.mines.find(m=>m.ore===4)
  Object.assign(s.players[0],{x:site.x,y:site.y+1})
  s.studies=[0,2]
  game.input(1,{a:'ClaimMine',target:site.id})
  game.step();game.survey()
  assert.ok(game.publicView().mines.some(m=>m.id===site.id))
  assert.equal(s.units.filter(u=>u.mineGuard===site.id).length,4)
  game.input(1,{a:'ClaimMine',target:site.id})
  assert.ok(s.mines.includes(site))
 }
})
test('mine workers travel, fill storage without overflow, and survive save and reload',()=>{
 const game=start(),{s,input}=game
 const site=s.mines.find(m=>m.ore===0)
 const claim=()=>input(1,{a:'ClaimMine',target:site.id})
 Object.assign(s.players[0],{x:site.x,y:site.y+1})
 s.units=s.units.filter(u=>!u.enemy)
 claim()
 assert.ok(s.mines.includes(site))
 s.studies=[0,2]
 claim();claim()
 const mine=s.build.at(-1)
 assert.equal(mine.kind,'Mine')
 assert.equal(s.build.filter(b=>b.kind==='Mine').length,1)
 const workers=s.units.filter(u=>u.kind==='Villager')
 input(1,{a:'Move',target:mine.id,x1:mine.x,y1:mine.y,ids:workers.map(u=>u.id)})
 assert.equal(workers.filter(v=>v.workSite===mine.id).length,1)
 for(let i=0;i<900;i++){
  s.units=s.units.filter(u=>!u.enemy)
  game.step()
 }
 assert.deepEqual(mine.lastOre,[12,0])
 const restored=match(Math.random,game.save())
 const b=restored.s.build.find(b=>b.id===mine.id)
 restored.s.bag[1]=99
 assert.equal(restored.s.freight.length,1)
 assert.deepEqual(restored.s.freight[0].cargo,[12,0])
 for(let i=0;i<500&&restored.s.bag[1]===99;i++){
  restored.s.units=restored.s.units.filter(u=>!u.enemy)
  restored.step()
 }
 assert.equal(restored.s.bag[1],100)
 assert.deepEqual(restored.s.freight[0].cargo,[11,0])
 assert.equal(restored.s.freight[0].status,'Storage full')
 b.hp=1;b.burning=restored.s.tick+20
 for(let i=0;i<20;i++)restored.step()
 assert.ok(restored.s.mines.some(m=>m.x===site.x&&m.y===site.y))
 assert.ok(!restored.s.units.some(u=>u.workSite===b.id))
})
test('silver promotions, enchantments and ability upgrades resist duplicate purchases',()=>{
 const {s,input}=start()
 const guard=s.units.find(g=>g.kind==='Guard'),hero=s.players[0]
 s.studies=[0,1,2,3]
 s.build.push({kind:'Blacksmith',hp:50,lv:4})
 s.bag[2]=40
 hero.inventory=[1,0,0,0]
 for(let i=0;i<2;i++){
  input(1,{a:'Promote',target:guard.id,rank:0})
  input(1,{a:'Empower'})
  input(1,{a:'Enchant',index:0})
 }
 assert.equal(guard.xp,3)
 assert.equal(hero.empowered,true)
 assert.equal(hero.runes[0],true)
 assert.equal(s.bag[2],12)
})
test('tower paths change shot behavior in the actual simulation',()=>{
 for(const pathType of ['Lightning','Ice','Fire','Cannon','Marksman']){
  const {s,input,step}=start()
  const tower=s.build.find(b=>b.kind==='Tower')
  tower.lv=5
  input(1,{a:'Specialize',target:tower.id,pathType})
  for(const b of s.build)if(b!==tower)b.cd=500
  const dir=tower.x<0?-1:1
  const targets=[0,1,2].map(i=>({id:500+i,kind:'Ogre',enemy:true,hp:500,max:500,cd:90,
   x:tower.x+dir*(pathType==='Marksman'?8:2),y:tower.y+i,mod:'Armored'}))
  s.units=targets
  step()
  const [first,second,third]=targets
  assert.ok(first.hp<500,pathType)
  if(pathType==='Lightning')assert.ok(third.hp<500)
  if(pathType==='Ice')assert.ok(second.slow>s.tick)
  if(pathType==='Fire')assert.ok(second.ignited>s.tick&&second.hp<500)
  if(pathType==='Cannon')assert.equal(first.hp,360)
 }
})

test('upgrade preview shows the real next stats, shortages and age gate',()=>{
 const fs=require('node:fs'),vm=require('node:vm')
 const source=name=>fs.readFileSync(require.resolve('./'+name),'utf8')
 const client=source('client.js')
 const {s,input}=start()
 const button={},root={dataset:{},querySelector:key=>key==='button'?button:{prepend(){}}}
 const preview=vm.runInNewContext(source('game.js')+'\n'+client.slice(client.indexOf('function buildingValues'),client.indexOf('function mineMenu'))+'\nupgradePanel',
  {s,p:s.players[0],$:()=>root,buildingIcon:()=>null,price:nums=>nums.join('/'),send:(a,data)=>input(1,{a,...data})})
 const b=s.build.find(o=>o.kind==='Tower')
 s.bag[0]=10
 preview(b)
 assert.equal(button.disabled,true)
 assert.match(root.innerHTML,/Missing · 15\/0\/0/)
 assert.match(root.innerHTML,/14<\/td><td>28/)
 s.bag[0]=25
 preview(b)
 assert.equal(button.disabled,false)
 button.onclick()
 assert.equal(b.lv,2)
 root.dataset={}
 preview(b)
 assert.match(button.textContent,/Bronze Age/)
 assert.equal(button.disabled,true)
})

test('construction undo refunds once, protects starter buildings and respects ownership',()=>{
 const m=start(),{s,input}=m
 m.join(2)
 const before=s.bag.slice()
 const build=()=>input(1,{a:'Tower',x1:2,y1:1})
 build()
 const b=s.build.at(-1)
 assert.equal(b.builder,1)
 const remove={a:'Demolish',target:b.id,level:1,refund:[25,10]}
 input(2,remove)
 input(1,{...remove,target:s.build[0].id})
 assert.ok(s.build.includes(b)&&s.build[0].kind==='Keep')
 input(1,remove);input(1,remove)
 assert.deepEqual(s.bag,before)
 build()
 remove.target=s.build.at(-1).id
 s.tick+=301
 input(1,remove)
 assert.equal(s.build.at(-1).id,remove.target)
 input(1,{...remove,refund:[12,5]})
 assert.equal(s.bag[0],before[0]-13)
})
test('group upgrades reject stale or duplicate targets and never partially charge',()=>{
 const {s,input}=start()
 const walls=s.build.filter(o=>o.kind==='Wall'),b=walls[0]
 const ids=walls.sort((a,c)=>Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(c.x-b.x,c.y-b.y)||a.id-c.id).slice(0,3).map(o=>o.id)
 const cmd={a:'UpgradeGroup',target:b.id,level:1,ids}
 s.bag[2]=2
 const before=s.bag.slice()
 input(1,cmd)
 assert.deepEqual(s.bag,before)
 s.bag[2]=3
 input(1,{...cmd,ids:[b.id,b.id]})
 assert.equal(b.lv,1)
 input(1,cmd);input(1,cmd)
 assert.deepEqual(s.bag.slice(0,3),[82,37,0])
 assert.equal(walls.filter(o=>o.lv===2).length,3)
})
test('right-click harvest targets the chosen node through idle network inputs',()=>{
 const {s,input,step}=start()
 const p=s.players[0]
 p.auto=false
 s.nodes=[{x:0,y:2,k:0,ready:0},{x:1,y:2,k:2,ready:0}]
 input(1,{a:'Harvest',x1:1,y1:2})
 for(let i=0;i<60;i++){input(1,{x:0,y:0});step()}
 assert.ok(s.bag[2]>12)
 assert.equal(s.bag[0],100)
 assert.equal(p.harvest,null)
})

test('food and water budget training and production upgrades independently',()=>{
 const {s,input}=start()
 s.bag=[160,100,40,40,40]
 for(const [a,x1,k] of [['Barracks',2,4],['Farm',-2,3]]){
  input(1,{a,x1,y1:1})
  const b=s.build.at(-1)
  assert.equal(b.kind,a)
  const before=s.bag.slice()
  input(1,{a:'Upgrade',target:b.id,level:1})
  assert.equal(b.lv,2)
  assert.ok(s.bag[k]<before[k])
  assert.equal(s.bag[k===4?3:4],before[k===4?3:4])
 }
})

function civicTest(kind){
 const m=start(),{s}=m
 s.build[0].lv=4
 s.bag=[160,100,40,40,40]
 m.input(1,{a:kind,x1:2,y1:1})
 const b=s.build.at(-1)
 assert.equal(b.kind,kind)
 return {...m,b}
}
test('well supplies water and infirmary spends it only for injuries',()=>{
 const well=civicTest('Well')
 well.s.bag[3]=0
 well.b.serviceAt=1
 well.step()
 assert.equal(well.s.bag[3],4)
 const {s,b,step}=civicTest('Infirmary')
 const water=s.bag[3],p=s.players[0]
 step()
 assert.equal(s.bag[3],water)
 p.hp=20;b.serviceAt=2
 step()
 assert.equal(s.bag[3],water-1)
 assert.equal(p.hp,38)
})
test('refining respects silver capacity and pays from shared reserves',()=>{
 const {input,s,b}=civicTest('Refinery')
 const refine=()=>input(1,{a:'Refine',level:1,target:b.id})
 s.bag=[0,12,999,2,0]
 refine()
 assert.equal(s.bag[1],12)
 s.bag[2]=0
 refine()
 assert.deepEqual(s.bag,[0,0,4,0,0])
})
test('ballista prioritizes artillery outside its blind spot',()=>{
 const {s,step}=civicTest('Ballista')
 for(const b of s.build)b.cd=500
 const foes=[2,6,8].map((d,i)=>({kind:'Ogre',enemy:true,id:990+i,hp:300,max:300,x:2,y:1+d,cd:50,role:i===1?'melee':'artillery'}))
 s.units.push(...foes)
 step()
 assert.deepEqual(foes.map(u=>u.hp),[300,300,225])
})
test('only the strongest nearby windmill boosts each farm',()=>{
 function harvest(levels,food=0){
  const {s,b,step}=civicTest('Farm')
  s.bag[4]=food
  b.harvest=1
  s.build.push(...levels.map((lv,i)=>({kind:'Windmill',id:900+i,hp:400,max:400,x:i+3,y:1,lv})))
  step()
  return s.bag[4]
 }
 assert.equal(harvest([1,2])-harvest([]),3)
 assert.equal(harvest([1,2],40),40)
})

test('frontier hiring uses paid specialists and caps slots even with two players',()=>{
 for(const [kind,role] of [['Stable','Cavalry'],['Tavern','Crossbowman']]){
  const {s,b,input,join,step}=civicTest(kind)
  join(2)
  for(const id of [1,2,1])input(id,{a:'HireTroop',target:b.id,level:1})
  step()
  assert.deepEqual(s.units.filter(g=>g.source===b.id).map(g=>[g.owner,g.specialty]),[[1,role],[2,role]])
 }
})
test('academy refuses double spending and keeps regular specialist orders separate',()=>{
 const {s,b,input,step}=civicTest('Academy')
 for(const drill of ['March','March','Force'])input(1,{a:'ArmyResearch',target:b.id,level:1,drill})
 assert.ok(b.March&&b.Force)
 assert.equal(s.bag[1],0)
 step()
})
test('tavern bounty reserves payment until shared storage has space',()=>{
 const {s,b,input,step}=civicTest('Tavern')
 input(1,{a:'Bounty',target:b.id,level:1})
 assert.equal(b.bounty,1)
 s.cleared++
 step()
 assert.equal(b.bounty,1)
 s.bag[2]=0
 step();step()
 assert.equal(s.bag[2],15)
})
test('signal beacon is independent of the final beacon event',()=>{
 const {s,b,step}=civicTest('Signal Beacon')
 for(let j=0;j<21;j++)step()
 assert.ok(s.sight)
 assert.equal(b.kind,'Signal Beacon')
})
function frontierSite(kind){
 const m=start(),{s,input}=m
 s.build[0].lv=5;s.bag=[160,100,40,40,40]
 const place=(x,y)=>input(1,{a:kind,x1:x,y1:y})
 place(2,1)
 assert.notEqual(s.build.at(-1).kind,kind)
 for(let y=-30;y<=30;y+=3)for(let x=-32;x<=32;x++){
  Object.assign(s.players[0],{x,y})
  place(x,y)
  if(s.build.at(-1).kind===kind)return {...m,b:s.build.at(-1)}
 }
 assert.fail(kind)
}
test('riverbank port has one active voyage and delivers only once',()=>{
 const {s,b,input,step}=frontierSite('Trading Port')
 for(let i=0;i<2;i++)input(1,{a:'Ship',target:b.id,level:1})
 assert.equal(b.arrival,600)
 assert.equal(s.bag[0],110)
 s.bag[1]=0
 b.arrival=1
 step();step()
 assert.equal(s.bag[1],20)
})
test('citadel provides remote construction and attacks raiders',()=>{
 const {s,b,input,step}=frontierSite('Citadel')
 Object.assign(s.players[0],{x:0,y:2})
 for(let i=1;i<=7&&s.build.at(-1)===b;i++)input(1,{a:'Wall',x1:b.x+i,y1:b.y})
 assert.equal(s.build.at(-1).kind,'Wall')
 const f={kind:'Ogre',enemy:true,id:998,x:b.x+3,y:b.y,hp:300,max:300,cd:30}
 s.units.push(f);step()
 assert.equal(f.hp,268)
})

test('distant harvest follows the gate and gathers once despite idle input packets',()=>{
 const {s,input,step}=start(),p=s.players[0]
 p.auto=false
 s.nodes=[{x:5,y:7,k:0,ready:0}]
 input(1,{a:'Harvest',x1:5,y1:7})
 let crossed=false
 for(let i=0;i<170;i++){
  input(1,{x:0,y:0});step()
  if(Math.round(p.y)===4){assert.equal(Math.round(p.x),0);crossed=true}
 }
 assert.ok(crossed)
 assert.ok(s.bag[0]>100)
 assert.ok(!p.approach&&!p.harvest)
})
test('repair approaches a wall, and keyboard movement cancels a previous job',()=>{
 const {s,input,step}=start(),p=s.players[0]
 const wall=s.build.find(b=>b.kind==='Wall'&&b.x===7&&b.y===3)
 wall.hp-=90
 s.units=[]
 input(1,{a:'Repair',target:wall.id});step()
 assert.ok(p.approach)
 input(1,{x:-1});step()
 assert.ok(!p.approach)
 input(1,{a:'Repair',target:wall.id})
 for(let i=0;i<100;i++)step()
 assert.equal(wall.hp,wall.max)
 assert.ok(Math.hypot(p.x-wall.x,p.y-wall.y)<=2)
})
test('soldier runs through a gate to retaliate against an archer unless ordered to hold',()=>{
 for(const hold of [true,false]){
  const {s,input,step}=start(),g=s.units.find(o=>o.kind==='Guard')
  Object.assign(g,{x:5,y:3,post:{x:5,y:3},hold,hp:900,max:900})
  for(const b of s.build)b.cd=500
  const f={kind:'Goblin',enemy:true,faction:'elf',id:988,x:4,y:2,hp:300,max:300,cd:0}
  s.units=[g,f]
  input(1,{start:true})
  step()
  // The archer retreats behind the wall after its opening shot.
  Object.assign(f,{x:5,y:6})
  for(let i=0;i<135;i++)step()
  assert.ok(g.hp<900)
  if(hold){assert.equal(g.x,5);assert.equal(g.y,3);assert.equal(f.hp,300)}
  else {assert.ok(g.y>4);assert.ok(f.hp<300)}
 }
})

test('artillery damage outside patrol range prompts a counterattack and return to post',()=>{
 const {s,input,step}=start(),g=s.units.find(o=>o.kind==='Guard')
 Object.assign(g,{x:0,y:5,post:{x:0,y:5},hp:500,max:500})
 const gun={kind:'Ogre',enemy:true,id:989,x:0,y:12,hp:10,max:10,role:'artillery',rockfall:1,marks:[{x:0,y:5}]}
 s.units=[g,gun]
 input(1,{start:true})
 step()
 assert.ok(g.hp<500)
 for(let i=0;i<75;i++)step()
 assert.equal(gun.hp,0)
 for(let i=0;i<80;i++)step()
 assert.ok(Math.hypot(g.x,g.y-5)<1)
})

test('idle guards respond to shelling of walls and the keep outside patrol range',()=>{
 for(const keep of [false,true]){
  const {s,input,step}=start(),g=s.units.find(o=>o.kind==='Guard')
  const site=keep?s.build[0]:s.build.find(b=>b.kind==='Wall'&&b.y===4&&b.x===1)
  const gun={kind:'Ogre',enemy:true,id:989,x:keep?3:0,y:keep?0:10,hp:10,max:10,role:'artillery',rockfall:1,marks:[{x:site.x,y:site.y}]}
  Object.assign(g,{x:keep?-5:0,y:2,post:{x:keep?-5:0,y:2},hp:500,max:500})
  const held={...g,id:990,hold:true}
  for(const b of s.build)b.cd=500
  s.units=[g,held,gun]
  input(1,{start:true})
  step()
  assert.ok(site.hp<site.max)
  assert.equal(g.hp,500)
  for(let i=0;i<120;i++)step()
  assert.equal(gun.hp,0)
  assert.equal(held.y,2)
 }
})
