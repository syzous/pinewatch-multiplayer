const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const read=name=>fs.readFileSync(require.resolve('./'+name),'utf8')
const api=vm.runInNewContext(read('game.js')+'\n'+read('field-guide.js')+';({fieldMilestones,fieldHint,match})',{document:{documentElement:{lang:'vi'}},uiText:x=>x})
test('first-play HUD unlocks controls over time and surfaces threats early',()=>{
 const game=api.match(()=>.53)
 game.join(1)
 const {s}=game,p=s.players[0],read=()=>api.fieldMilestones(s,p)
 assert.equal(read().Build,false)
 assert.equal(read().Skill,false)
 s.build[0].hp--
 assert.equal(read().Repair,true)
 s.units.push({x:p.x+2,y:p.y,enemy:true,hp:10})
 assert.equal(read().Skill,true)
 s.units.pop()
 s.tick=300
 assert.equal(read().Build,true)
 assert.equal(read().guild,false)
 s.day=2
 assert.ok(Object.values(read()).every(Boolean))
})

test('live advice follows the hero, prioritizes threats and leaves the match untouched',()=>{
 const game=api.match(()=>.53)
 game.join(1)
 const {s}=game,p=s.players[0],seen=new Set()
 s.units=[];s.camps=[];s.nodes=[];s.mines=[];s.cart=null;s.raid=null
 const readHint=()=>api.fieldHint(s,p,seen)
 s.tick=1200
 assert.equal(readHint(),null)
 const keep=s.build[0]
 keep.hp-=150
 const before=game.save()
 assert.equal(readHint().key,'repairs')
 assert.equal(game.save(),before)
 s.units.push({enemy:true,hp:100,x:p.x+1,y:p.y})
 assert.equal(readHint().key,'combat')
 seen.add('combat')
 assert.equal(readHint(),null)
 s.units.pop()
 p.y=5
 assert.equal(readHint(),null)
 s.cart={x:0,y:12}
 assert.equal(readHint().key,'cart')
 assert.match(readHint().text,/V/)
 p.y=11
 assert.match(readHint().text,/R/)
 seen.add('cart')
 assert.equal(readHint(),null)
})

test('opening construction and selecting a building need no practice state',()=>{
 const game=api.match(()=>.53)
 game.join(1)
 const {s}=game,p=s.players[0]
 s.units=[];s.raid=null
 const seen=new Set()
 assert.equal(api.fieldHint(s,p,seen,'',true).key,'walk')
 assert.equal(api.fieldHint(s,p,seen,'Farm').key,'place')
 seen.add('place')
 assert.equal(api.fieldHint(s,p,seen,'Farm'),null)
})
