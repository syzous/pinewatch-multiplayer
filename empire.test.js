const test=require('node:test'),assert=require('node:assert/strict'),match=require('./game')
function setup(n=1){
 let seed=730
 const m=match(()=>((seed=seed*16807%2147483647)/2147483647))
 for(let id=1;id<=n;id++)m.join(id)
 const {s}=m,p=s.players[0],keep=s.build[0]
 const send=(a,data={},id=1)=>m.input(id,{x:0,y:0,a,...data})
 return {s,p,keep,send,m}
}
test('Keep progression requires a majority before timeout and caps at 15',()=>{
 const {s,keep,send}=setup(3)
 s.studies=[0,1,2,3,4,5]
 s.bag=[20000,20000,20000,100,100]
 const upgrade=()=>send('Upgrade',{target:keep.id,level:keep.lv})
 for(let i=1;i<7;i++)upgrade()
 send('Policy',{index:0})
 send('Policy',{index:1},2)
 upgrade()
 assert.equal(keep.lv,7)
 send('Policy',{index:0},3)
 assert.equal(s.policy,0)
 for(let i=7;i<=15;i++)upgrade()
 assert.equal(keep.lv,15)
 keep.hp=1
 send('Decree')
 assert.equal(keep.hp,1+Math.ceil(keep.max*.4))
 keep.hp=1
 send('Decree')
 assert.equal(keep.hp,1)
})
test('heirlooms reject stale upgrades and equipped gifts',()=>{
 const {s,p,keep,send}=setup(2)
 p.rankLevel=50
 p.shards=80
 keep.lv=11
 const craft=()=>send('Heirloom',{op:'craft',shards:80})
 craft();craft()
 assert.equal(p.shards,68)
 const item=p.hoard[0]
 const act=(op,revision=item.revision)=>send('Heirloom',{op,target:item.id,revision,to:2})
 const rev=item.revision
 act('enhance');act('enhance',rev)
 assert.equal(item.plus,1)
 act('wear');act('gift')
 assert.equal(p.hoard.length,1)
 act('wear');act('gift')
 assert.equal(p.hoard.length,0)
 assert.equal(s.players[1].hoard[0],item)
})
test('personal levels gate extra actions and limit branch spending',()=>{
 const {p,send,s}=setup()
 send('Ultimate')
 assert.ok(!p.ultimateAt)
 p.rankLevel=25
 for(let rank=0;rank<6;rank++)send('Branch',{index:0,rank})
 send('Branch',{index:1,rank:0})
 assert.deepEqual(p.paths,[5,0,0])
 send('Technique');send('Ultimate')
 assert.ok(p.ultimateAt>s.tick&&p.techniqueAt>s.tick)
})
test('captain kills grant individual XP after the team reaches 10',()=>{
 const {p,s,m}=setup(2)
 s.heroLevel=p.rankLevel=10
 p.rankXP=80
 s.units=[{kind:'Imp',id:-55,x:p.x+.6,y:p.y,hp:1,max:1,enemy:true,cd:100,captain:true}]
 m.input(1,{x:0,y:0,fire:true,x1:p.x+.6,y1:p.y})
 m.step()
 assert.equal(s.heroLevel,10)
 assert.equal(p.rankLevel,11)
 assert.equal(s.players[1].rankXP,20)
})
test('each advanced class requires both its Keep milestone and personal level five',()=>{
 const {p,keep,send}=setup()
 for(let index=4;index<=8;index++){
  p.rankLevel=5
  keep.lv=index-3
  send('Profession',{index})
  assert.notEqual(p.profession,index)
  keep.lv++
  p.rankLevel=4
  send('Profession',{index})
  assert.notEqual(p.profession,index)
  p.rankLevel=5
  send('Profession',{index})
  assert.equal(p.profession,index)
 }
})

const exclusive=['War Bastion','Royal Mint','Astral Spire']
function specialize(index){
 const env=setup(),{s,send,keep,p,m}=env
 s.studies=[0,1,2,3,4,5]
 s.bag=[1000,1000,100,100,100]
 const tile={x1:1,y1:2}
 send('Policy',{index})
 assert.equal(s.policy,undefined)
 keep.lv=7
 send('Policy',{index})
 assert.equal(s.policy,index)
 send('Policy',{index:(index+1)%3})
 assert.equal(s.policy,index)
 const before=s.bag.slice()
 send(exclusive[(index+1)%3],tile)
 assert.deepEqual(s.bag,before)
 send(exclusive[index],tile)
 const b=s.build.find(o=>o.kind===exclusive[index])
 assert.ok(b,p.msg)
 const paid=s.bag.slice()
 send(exclusive[index],{x1:-1,y1:2})
 assert.deepEqual(s.bag,paid)
 assert.equal(s.build.filter(o=>o.kind===b.kind).length,1)
 send('Upgrade',{target:b.id,level:1})
 assert.equal(b.lv,2)
 const restored=match(Math.random,m.save()).s
 assert.equal(restored.policy,index)
 assert.equal(restored.build.find(o=>o.kind===b.kind).lv,2)
 p.auto=false;s.units=[];s.camps=[]
 return {...env,b}
}

test('War Bastion hits four nearby enemies and waits between volleys',()=>{
 const {m,s}=specialize(0)
 for(const tower of s.build.filter(o=>o.kind==="Tower"))tower.cd=100
 const foes=Array.from({length:5},(_,i)=>({id:900+i,kind:'Imp',x:i,y:3,enemy:true,hp:500,max:500,cd:100,frozenUntil:500}))
 s.units=foes
 m.step()
 assert.equal(foes.filter(o=>o.hp===438).length,4)
 m.step()
 assert.equal(foes.filter(o=>o.hp===438).length,4)
})
test('Royal Mint counts only four local farms and respects silver storage',()=>{
 const {m,s,b}=specialize(1)
 s.bag[2]=0
 for(let i=0;i<5;i++)s.build.push({kind:'Farm',hp:50,x:i,y:3,lv:1})
 b.serviceAt=1;m.step()
 assert.equal(s.bag[2],16)
 assert.equal(b.serviceAt,401)
 s.bag[2]=39;b.serviceAt=2;m.step()
 assert.equal(s.bag[2],40)
})
test('Astral Spire only shortens cooldowns for heroes in range',()=>{
 const {m,p,b}=specialize(2)
 p.skillAt=200
 b.serviceAt=1;m.step()
 assert.equal(p.skillAt,160)
 p.x=12;b.serviceAt=2;m.step()
 assert.equal(p.skillAt,160)
})

test('War Cry boosts nearby allies once, expires, and leaves distant troops alone',()=>{
 const {m,s,p,send}=setup(2)
 s.policy=0
 s.units=[];s.camps=[]
 const q=s.players[1]
 Object.assign(p,{x:0,y:2,auto:true})
 Object.assign(q,{x:0,y:3,auto:false})
 const foe={id:999,kind:'Imp',enemy:true,hp:500,max:500,x:0,y:2.5,cd:200,frozenUntil:500}
 const guard={kind:'Guard',id:998,owner:1,x:0,y:4,hp:80,max:80,hold:true}
 const far={...guard,id:997,y:12}
 s.units.push(foe,guard,far)
 for(const tower of s.build)if(tower.kind==='Tower')tower.cd=500
 send('Skill');send('Skill',{},2)
 assert.equal(guard.rallyUntil,100)
 assert.equal(far.rallyUntil,undefined)
 assert.equal(q.rallyUntil,100)
 m.step()
 assert.equal(foe.hp,462)
 p.auto=false
 for(let i=0;i<99;i++)m.step()
 const hp=foe.hp
 p.auto=true;m.step()
 assert.equal(hp-foe.hp,32)
})
test('Emergency Works prioritizes damaged buildings and counts only actual repairs',()=>{
 const {s,p,send}=setup(2)
 s.policy=1
 const sites=[99,65,40,5,0].map((hp,i)=>({kind:'Wall',id:800+i,hp,max:100,x:p.x+i,y:p.y}))
 s.build.push(...sites)
 send('Skill');send('Skill')
 assert.deepEqual(sites.map(o=>o.hp),[99,100,100,80,0])
 assert.equal(p.contribution.repairs,170)
})
test('Starfall targets five hostiles and preserves each class skill and cooldown',()=>{
 for(let job=0;job<9;job++){
  const {s,p,send}=setup()
  s.policy=2;p.profession=job
  s.units=Array.from({length:7},(_,i)=>({kind:'Imp',id:500+i,hp:120,max:120,x:p.x+i*.6,y:p.y,enemy:true,peace:i===0}))
  send('Skill');send('Skill')
  assert.ok(p.skillEnd>s.tick&&p.skillAt>s.tick)
  assert.deepEqual(s.units.map(o=>o.hp),[120,80,80,80,80,80,120])
  assert.equal(s.units[1].slow,60)
 }
})

test('hero forks require two ranks and a nearby Keep, persist per player and can be swapped',()=>{
 const {p,m,send,s}=setup(2)
 p.rankLevel=25
 send('Fork',{index:2,choice:0})
 assert.equal(p.forks,undefined)
 for(const rank of [0,1])send('Branch',{index:2,rank})
 send('Fork',{index:2,choice:2})
 assert.equal(p.forks,undefined)
 send('Fork',{index:2,choice:0})
 p.hp=1
 send('Technique')
 assert.equal(p.hp,1+Math.round(40*1.2*1.2))
 p.x=10
 send('Fork',{index:2,choice:1})
 assert.equal(p.forks[2],0)
 p.x=0
 send('Fork',{index:2,choice:1})
 send('Skill')
 assert.equal(p.skillEnd-s.tick,8*20)
 assert.equal(s.players[1].forks,undefined)
 const saved=match(Math.random,m.save(),false,87,0,{}).s.players[0]
 assert.deepEqual(saved.forks,[null,null,1])
 assert.deepEqual(saved.paths,[0,0,2])
})

test('personal level and weapon choices affect actual hero strikes',()=>{
 function strike(level,profession,gun,choice){
  const {s,m,p,send}=setup()
  p.rankLevel=level
  p.profession=profession
  p.gun=gun
  for(const rank of [0,1])send('Branch',{index:0,rank})
  send('Fork',{index:0,choice})
  const target={kind:'Imp',id:-55,x:p.x+.6,y:p.y,hp:1000,max:1000,enemy:true,cd:100}
  s.units=[target]
  m.input(1,{x:0,y:0,fire:true,x1:target.x,y1:target.y})
  m.step()
  return 1000-target.hp
 }
 assert.equal(strike(11,0,false,0)-strike(10,0,false,0),1)
 assert.equal(strike(10,0,false,0)-strike(10,0,false,1),8)
 assert.equal(strike(10,1,true,1)-strike(10,0,true,1),4)
 assert.equal(strike(10,4,false,0)-strike(10,0,false,0),4)
})

test('class paths require level, proximity and prior choices, persist independently and alter casts',()=>{
 const {p,m,s,send}=setup(2)
 const choose=(index,choice)=>send('Discipline',{profession:p.profession,index,choice})
 choose(0,0)
 assert.equal(p.disciplines,undefined)
 p.rankLevel=25
 choose(1,0);choose(0,2)
 assert.equal(p.disciplines,undefined)
 choose(0,1);choose(1,0);choose(2,0)
 p.hp=1
 send('Technique')
 assert.equal(p.hp,61)
 send('Skill')
 assert.equal(p.protectedUntil,s.tick+30)
 choose(0,0)
 assert.equal(p.disciplines[0][0],1)
 p.skillEnd=0
 p.x=10;choose(0,0)
 p.x=0;p.profession=1
 choose(0,0);choose(1,1);choose(2,0)
 assert.equal(s.players[1].disciplines,undefined)
 const saved=match(Math.random,m.save(),false,87,0,{}).s.players[0]
 assert.deepEqual(saved.disciplines,{0:[1,0,0],1:[0,1,0]})
})
