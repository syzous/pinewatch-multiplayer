const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const read=name=>fs.readFileSync(require.resolve('./'+name),'utf8')
const api=vm.runInNewContext(read('game.js')+'\n'+read('tutorial.js')+';({rehearseLesson,lessonPlan,prepareLesson,match,villagers,placementError,lessonResult,lessonMeasure,lessonDelta})',{document:{documentElement:{lang:'vi'}},uiText:x=>x})
for(const seed of [1,35,127])test('practice objectives work with supplied resources on seed '+seed,()=>{
 let n=seed
 const game=api.match(()=>((n=n*16807%2147483647)/2147483647)),{s}=game
 game.join(1)
 const p=s.players[0],plan=api.lessonPlan(game)
 assert.equal(plan.length,50)
 for(const l of plan){
  api.prepareLesson(game,l)
  if(l.review||l.route)continue
  const before={bag:s.bag.slice(),materials:s.materials.slice(),hp:s.build[0].hp,value:api.lessonMeasure(l,s,p)[1]}
  if(l.button==='Gather'&&l.site.k===0)p.y=3.5
  if(l.button==='Repair')p.y=2
  const label=l.title[0]
  assert.ok(!l.goal(),label+' must wait for input')
  const d={x:0,y:0,a:l.action,index:l.index,target:l.id}
  if(l.move)d.x=1
  if(l.button==='Gather')d.e=true
  if(l.button==='Repair')d.r=true
  if(l.action==='Strike')Object.assign(d,{fire:true,x1:l.site.x,y1:l.site.y})
  if(l.action==='Profession')d.index=seed===1?1:seed===35?2:3
  if(l.action==='Assign')Object.assign(d,{ids:[api.villagers(s)[0].id],resource:1})
  if(l.action==='AcceptOffer')d.offer=s.camps.find(c=>c.id===l.id).offer.id
  if(l.action==='Upgrade')d.level=1
  if(l.action==='Forge')d.tier=1
  if(l.action==='ClaimMine'){
   d.target=l.site.id
   game.input(1,d)
   assert.ok(!l.goal())
   for(let i=0;i<30;i++)game.walkPractice(p,{x:l.site.x-p.x,y:l.site.y-p.y})
  }
  if(l.action==='Formation')d.shape='Wedge'
  if(l.action==='Vote')Object.assign(d,{target:s.ballot.id,choice:0})
  if(l.action==='Talent')d.talent=3
  if(l.action==='Promote')Object.assign(d,{target:s.units.find(u=>u.kind==='Guard').id,rank:0})
  if(l.action==='Drill')Object.assign(d,{target:s.build.find(b=>b.kind==='Barracks').id,soldier:s.units.find(u=>u.kind==='Guard').id,specialty:'Spearman'})
  if(l.action==='Event')d.target=s.worldEvent.id
  if(l.build){
   for(let i=0;i<60&&Math.hypot(p.x-l.site.x,p.y-l.site.y)>5;i++)game.walkPractice(p,{x:l.site.x-p.x,y:l.site.y-p.y})
   assert.equal(api.placementError(s,p,l.build,l.site),'',label)
   Object.assign(d,{x1:l.site.x,y1:l.site.y})
  }
  game.input(1,d)
  if(l.mine){
   assert.ok(l.mine())
   assert.ok(!l.goal())
   l.assign()
   assert.ok(l.staffed())
  }
  if(s.research)s.research.end=s.tick+20
  for(let i=0;i<200&&!l.goal()&&(l.move||l.escort||l.run?.());i++){
   if(l.move&&i===18)game.input(1,{x:-1,y:0})
   const {x,y}=p
   l.beforeStep?.()
   game.step()
   if(l.action==='Strike'&&i===0)assert.ok(l.site.hp>0)
   l.afterStep?.(x,y)
  }
  assert.ok(l.goal(),label+' failed: '+p.msg)
  if(l.drill){
   assert.equal(l.drill.elapsed,40)
   if(p.profession===1)assert.ok(l.drill.shots>=7)
   if(p.profession===3)assert.ok(l.drill.targets.every(u=>u.hp<u.max))
  }
  const result=api.lessonResult(l,s,p,before)
  const delta=api.lessonDelta(l,s,p,before)
  assert.notEqual(before.value,api.lessonMeasure(l,s,p)[1],label+' must show a change')
  assert.doesNotMatch(delta,/undefined|NaN/)
  assert.ok(result.length>8,label)
  assert.doesNotMatch(result,/undefined|NaN/)
 }
 assert.equal(s.studies.length,6)
 assert.ok(s.beacon)
 assert.equal(s.deliveries,1)
 assert.ok(s.units.some(u=>u.kind==='Guard'))
 assert.ok(s.camps.some(c=>c.allied))
})

function practiceController(action){
 const game=api.match(()=>.53)
 game.join(1)
 const s=game.s,p=s.players[0],timers=[]
 function element(){
  return {getContext(){return {}},dataset:{},style:{setProperty(){}},classList:{add(){},toggle(){}},children:[],parts:{},
   set innerHTML(html){this.parts={}},
   setAttribute(){},removeAttribute(){},before(child){this.previous=child},prepend(){},getBoundingClientRect(){return {left:0,width:40,top:10,bottom:40}},
   append(...children){for(const child of children){this.children.push(child);child.parentNode=this}},
   querySelector(name){return this.parts[name]??=element()},
   click(){if(!this.disabled)this.onclick()}
  }
 }
 let opened
 if(action==='ClaimMine')s.studies=[0,2]
 if(action==='Skill')p.profession=1
 const body=element()
 const coach=vm.runInNewContext(read('game.js')+'\n'+read('tutorial.js')+';startLessons(action?lessonPlan(game).filter(l=>l.action===action):lessonPlan(game))',{
  action,mineArt(){},mineMenu(m){opened=m},
  game,s,p,panel:{open:false},keys:{},selected:new Set(),cancel(){},$:()=>null,
  document:{body,createElement:element,documentElement:{lang:'en'}},
  sprites:{Hero:0,Keep:4,Wood:8},icon:element,heroPortrait:element,innerWidth:1280,innerHeight:800,camX:0,camY:0,T:48,uiText:x=>x,setTimeout:f=>timers.push(f)
 })
 const card=body.children[0],step=()=>card.querySelector('small').textContent
 const run=n=>{for(let i=0;i<n;i++)coach.tick()}
 return {coach,s,p,card,run,step,timers,opened:()=>opened}
}

test('practice holds the result until an explicit Continue and keeps earned wood visible',()=>{
 const {coach,s,p,card,run,step,timers}=practiceController()
 coach.input({x:1,y:0})
 run(5)
 assert.equal(step(),'1 / 50')
 assert.equal(timers.length,0)
 run(15)
 coach.input({x:-1,y:0})
 run(20)
 const stopped=s.tick,next=card.querySelector('footer').children[0]
 assert.equal(next.textContent,'Continue')
 next.click()
 assert.equal(step(),'1 / 50')
 timers.shift()()
 coach.input({x:1,y:0})
 run(600)
 assert.equal(s.tick,stopped)
 assert.equal(step(),'1 / 50')
 next.click()
 assert.equal(step(),'2 / 50')
 coach.input({x:0,y:1})
 run(13)
 coach.input({x:0,y:0,e:true})
 run(30)
 const wood=s.bag[0]
 assert.ok(wood>80)
 assert.equal(card.querySelector('p').textContent,'Wood collected · +'+(wood-80))
 timers.shift()()
 run(600)
 assert.equal(s.bag[0],wood)
 assert.equal(step(),'2 / 50')
 card.querySelector('footer').children[0].click()
 assert.equal(step(),'3 / 50')
 const keep=s.build[0]
 assert.equal(keep.hp,keep.max-150)
 assert.equal(s.bag[0],wood)
 coach.input({x:0,y:0,r:true})
 run(50)
 assert.equal(keep.hp,keep.max-150)
 coach.input({x:0,y:-1})
 run(15)
 coach.input({x:0,y:0,r:true})
 run(10)
 assert.ok(keep.hp>keep.max-150&&keep.hp<keep.max)
 run(40)
 assert.equal(keep.hp,keep.max)
 assert.equal(s.bag[0],wood)
 assert.match(card.querySelector('p').textContent,/150 HP/)
 const comparison=card.querySelector('footer').previous
 assert.equal(comparison.className,'lessonComparison')
 assert.equal(comparison.children[0].children[3].value,keep.max-150)
 assert.equal(comparison.children[2].children[3].value,keep.max)
 assert.equal(step(),'3 / 50')
})

test('Z plays two seconds of real attacks before showing the comparison',()=>{
 const {coach,card,run,p}=practiceController('Skill')
 coach.input({a:'Skill',x:0,y:0})
 run(20)
 assert.doesNotMatch(card.querySelector('strong').textContent,/✓/)
 assert.match(card.querySelector('output').textContent,/shots/)
 run(20)
 assert.match(card.querySelector('p').textContent,/8 shots/)
 assert.equal(p.auto,false)
})

test('mine walk can be interrupted, resumed and followed by real extraction',()=>{
 const {coach,card,run,p,opened}=practiceController('ClaimMine')
 const button=()=>card.querySelector('footer').children[0]
 assert.equal(button().textContent,'Walk to mine')
 button().click()
 run(6)
 const x=p.x
 assert.ok(x<0)
 coach.input({x:1,y:0})
 run(4)
 assert.ok(p.x>x)
 coach.input({x:0,y:0})
 button().click()
 run(40)
 assert.equal(button().textContent,'Open mine')
 button().click()
 const m=opened()
 assert.ok(Math.hypot(m.x-p.x,m.y-p.y)<=3)
 coach.input({x:0,y:0,a:'ClaimMine',target:m.id})
 run(1)
 assert.equal(button().textContent,'Send a miner')
 button().click()
 run(200)
 assert.equal(button().textContent,'Finish')
 assert.match(card.querySelector('p').textContent,/6 silver/)
})

test('direct navigation can prepare every lesson, including late campaign prerequisites',()=>{
 for(const profession of [1,2,3]){
  let seed=53+profession
  const game=api.match(()=>((seed=seed*16807%2147483647)/2147483647))
  game.join(1)
  for(const l of api.lessonPlan(game)){
   assert.ok(api.rehearseLesson(game,l,profession),l.title[0]+' '+game.s.players[0].msg)
  }
 }
})
