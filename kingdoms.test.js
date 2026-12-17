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
