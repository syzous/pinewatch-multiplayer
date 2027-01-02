const test=require('node:test'),assert=require('node:assert/strict'),match=require('./game')
function trial(index){
 let seed=730
 const m=match(()=>((seed=seed*16807%2147483647)/2147483647))
 m.join(1)
 const {s}=m,p=s.players[0],site=s.sanctuaries.find(o=>o.type===index)
 s.units=[];p.auto=false;m.configure(p,{patrols:0,boss:0,waves:0})
 const wait=n=>{for(let i=0;i<n;i++)m.step()}
 const pads=[[[0,-2.6],[2.6,0],[0,2.6],[-2.6,0]],[[-1.8,-1.8],[1.8,-1.8],[1.8,1.8],[-1.8,1.8]],[[-1,-3],[3,-1],[.5,2.8],[-2.9,.35]]][index]
 const move=i=>{const [x,y]=pads[i]||[0,0];p.x=site.x+x;p.y=site.y+y}
 const start=()=>m.input(1,{a:'Unseal',index})
 assert.deepEqual(m.publicView().sanctuaries,[])
 start();assert.ok(!site.run)
 move(4);wait(5);assert.ok(site.found&&!site.run)
 start();assert.ok(site.run)
 return {m,p,s,site,wait,move,start}
}
test('orrery traps wrong steps, preserves the sequence on save and rewards once',()=>{
 const {m,p,site,wait,move,start}=trial(0)
 move(site.run.order[1]);wait(1)
 assert.ok(p.hp<p.max)
 const old=p.hp
 wait(3);assert.equal(p.hp,old)
 move(4);wait(1)
 const saved=match(Math.random,m.save())
 assert.deepEqual(saved.s.sanctuaries[0].run,site.run)
 for(const i of site.run.order){move(i);wait(1)}
 assert.ok(site.cleared)
 assert.equal(p.shards,12);assert.equal(p.hoard.at(-1).grade,5)
 move(4);start();assert.ok(!site.run)
})
test('bell resolves the shelter at impact, resetting on a miss',()=>{
 const {p,site,wait,s,move}=trial(1)
 wait(70);assert.ok(p.hp<p.max);assert.equal(site.run.step,0)
 for(const i of site.run.order){move(i);wait(site.run.next-s.tick)}
 assert.ok(site.cleared)
})
test('ember marks strike delayed positions and retreat resets the trial',()=>{
 const {p,site,wait,move,start}=trial(2)
 wait(36);assert.equal(p.hp,p.max)
 wait(1);assert.ok(p.hp<p.max)
 p.x+=6;wait(1);assert.ok(!site.run)
 move(4);start();assert.ok(!site.run)
 wait(100);start()
 for(const i of site.run.order){move(i);wait(1)}
 assert.ok(site.cleared)
})
test('bell checks every participating hero but leaves distant teammates alone',()=>{
 const {m,p,site,s,move,wait}=trial(1)
 m.join(2);m.join(3)
 const [,other,home]=s.players
 other.x=site.x;other.y=site.y
 move(site.run.order[0]);wait(70)
 assert.equal(p.hp,p.max);assert.ok(other.hp<other.max)
 assert.equal(home.hp,home.max);assert.equal(site.run.step,0)
})
test('a chest reveals a shared lead without publishing hidden coordinates',()=>{
 const {m,p,s,site}=trial(0)
 const chest=s.treasures[0]
 p.x=chest.x;p.y=chest.y
 m.input(1,{e:true});m.step()
 const view=m.publicView()
 assert.equal(view.rumors.length,1)
 assert.deepEqual(Object.keys(view.rumors[0]).sort(),['range','side','type'])
 assert.equal(view.sanctuaries.length,1)
 assert.equal(view.sanctuaries[0].type,site.type)
})
test('deep patrols give more breathing room, then bring stronger hunters as days pass',()=>{
 for(const [day,rank] of [[4,1],[20,3],[1000,6]]){
  let seed=730
  const m=match(()=>((seed=seed*16807%2147483647)/2147483647))
  m.join(1)
  const {s}=m,p=s.players[0]
  m.configure(p,{day,night:0,waves:0,boss:0})
  s.units=[];s.camps=[]
  Object.assign(p,{x:0,y:-31,exposure:6,auto:false})
  m.input(1,{start:true})
  for(let i=0;i<20;i++)m.step()
  assert.ok(!s.units.some(o=>o.hunt===p.id))
  p.exposure=12
  for(let i=0;i<20;i++)m.step()
  const hunter=s.units.find(o=>o.hunt===p.id)
  assert.equal(hunter?.hunterRank,rank)
  assert.ok(hunter.max>=50*(1+.8*rank))
 }
})
