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
