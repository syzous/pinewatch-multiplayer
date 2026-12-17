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
 assert.deepEqual(s.bag.slice(0,3),[1365,1680,1912])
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
