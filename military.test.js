const test=require('node:test')
const assert=require('node:assert/strict')
const match=require('./game')
function academy(){
 const m=match(()=>.53)
 m.join(1)
 const {s,input}=m
 s.players[0].auto=false
 s.studies=[0,1,2,3,4,5]
 s.bag=[500,500,500,50,50]
 for(const [a,x1] of [['Barracks',2],['Lodge',3],['Chapel',-2]])input(1,{a,x1,y1:1})
 s.units=[];s.camps=[]
 for(const b of s.build)b.cd=500
 m.train=(specialty,kind='Barracks')=>{
  const b=s.build.find(o=>o.kind===kind)
  input(1,{a:'Drill',target:b.id,specialty})
  b.next=s.tick+1
  m.step()
  const g=s.units.find(o=>o.specialty===specialty)
  assert.ok(g,specialty)
  return g
 }
 return m
}
function foe(s,g,dx,extra={}){
 const o={id:900+s.units.length,x:g.x+dx,y:g.y,kind:'Ogre',enemy:true,hp:500,max:500,cd:0,frozenUntil:500,...extra}
 s.units.push(o)
 return o
}
test('specialist orders check school, age, affordability and preserve one paid slot through reload',()=>{
 const m=academy(),{s,input}=m,b=s.build.find(o=>o.kind==='Barracks')
 const drill=specialty=>input(1,{a:'Drill',target:b.id,specialty})
 const studies=s.studies
 s.studies=[];drill('Knight')
 assert.equal(b.order,undefined)
 s.studies=studies
 drill('Mage');drill('constructor')
 assert.equal(b.order,undefined)
 s.bag[2]=4;drill('Knight')
 assert.equal(b.order,undefined)
 s.bag[2]=5
 const gold=s.bag[1]
 drill('Knight');drill('Spearman')
 assert.equal(b.order,'Knight')
 assert.equal(s.bag[1],gold-24)
 assert.equal(s.bag[2],0)
 b.next=1
 const loaded=match(Math.random,m.save())
 loaded.step()
 const unit=loaded.s.units.at(-1)
 assert.equal(unit.specialty,'Knight')
 assert.equal(unit.max,216)
 loaded.s.build.find(o=>o.id===b.id).next=2
 loaded.step()
 assert.equal(loaded.s.units.at(-1).kind,'Guard')
 assert.equal(loaded.s.units.at(-1).specialty,undefined)
})
test('existing troops retain rank and health ratio when specializing and can equip only one kit',()=>{
 const {s,input,step}=academy(),b=s.build.find(o=>o.kind==='Barracks')
 b.next=1;step()
 const u=s.units.at(-1)
 u.hp=u.max/2;u.xp=9
 input(1,{a:'Drill',target:b.id,soldier:u.id,specialty:'Cavalry'})
 assert.equal(u.specialty,'Cavalry')
 assert.equal(u.xp,9)
 assert.ok(Math.abs(u.hp-u.max/2)<=1)
 const silver=s.bag[2]
 for(const kit of ['Vigor','Force'])input(1,{a:'Kit',target:u.id,kit})
 assert.equal(u.kit,'Vigor')
 assert.equal(s.bag[2],silver-5)
 const target=foe(s,u,1)
 u.ride=4;step()
 assert.equal(u.ride,0)
 assert.equal(target.hp,500-2*Math.round(23*1.3*1.2))
})
test('catapult prioritizes structures and ignores flyers, mage hits groups, crossbow pierces armor',()=>{
 const m=academy(),g=m.train('Catapult'),{s}=m
 const flyer=foe(s,g,1,{faction:'wing'})
 const fort=foe(s,g,6,{bastion:true})
 const other=foe(s,g,5)
 m.step()
 assert.equal(fort.hp,320)
 assert.ok(other.hp<500)
 assert.equal(flyer.hp,500)
 const mage=m.train('Mage','Chapel')
 const targets=[foe(s,mage,1),foe(s,mage,1.5)]
 m.step()
 assert.ok(targets.every(o=>o.hp<500))
 s.units=[]
 const archer=m.train('Crossbowman','Lodge')
 const shield=foe(s,archer,4,{role:'shield',mod:'Armored'})
 m.step()
 assert.equal(shield.hp,463)
})
test('engineers respect the wood reserve and spearmen slow enemies',()=>{
 const m=academy(),g=m.train('Engineer'),{s}=m
 const site=s.build.find(b=>b.id===g.source)
 site.hp-=90
 s.bag[0]=20;m.step()
 assert.equal(site.max-site.hp,90)
 s.bag[0]++;m.step()
 assert.equal(s.bag[0],20)
 assert.ok(site.max-site.hp<90)
 assert.equal(g.xp,1)
 const lance=m.train('Spearman')
 const target=foe(s,lance,2)
 m.step()
 assert.ok(target.slow>s.tick)
})
test('priest saves a soldier once and cannot revive another during cooldown',()=>{
 const m=academy(),priest=m.train('Priest','Chapel'),g=m.train('Knight'),{s}=m
 Object.assign(g,{x:15,y:0,hp:1,hold:true})
 Object.assign(priest,{x:16,y:0,cd:100,post:{x:16,y:0}})
 const target=foe(s,g,.4,{frozenUntil:0})
 m.step()
 assert.equal(g.hp,Math.ceil(g.max/2))
 assert.equal(priest.reviveAt,s.tick+900)
 target.cd=0;g.hp=1;m.step()
 assert.equal(g.hp,0)
})
test('assault orders clear defenders first, attack from range and obey Hold',()=>{
 const m=academy(),g=m.train('Catapult'),{s,input,step}=m
 const city={x:0,y:10,kind:'Camp',enemy:true,id:850,hp:500,max:500,defenders:1,level:1,next:3000,faction:'orc'}
 s.camps.push(city)
 Object.assign(g,{x:0,y:2,cd:0})
 const defender=foe(s,g,0,{y:8,hp:1,camp:city.id})
 input(1,{a:'Assault',target:city.id,ids:[g.id]})
 assert.equal(g.assault,city.id)
 step()
 assert.equal(defender.hp,0)
 assert.equal(city.defenders,0)
 g.cd=0;step()
 assert.equal(city.hp,320)
 assert.equal(g.y,2)
 input(1,{a:'Hold',ids:[g.id],x1:0,y1:0})
 g.cd=0;step()
 assert.equal(g.assault,undefined)
 assert.equal(city.hp,320)
})
test('the roster and school panels draw all specialists and send the selected training order',()=>{
 const vm=require('node:vm'),fs=require('node:fs')
 const read=name=>fs.readFileSync(require.resolve('./'+name),'utf8')
 const client=read('client.js'),art=read('art.js')
 const {s,input}=academy(),panel={open:true}
 const ctx=new Proxy({},{get:(target,k)=>target[k]??(()=>{})})
 function element(){
  return {dataset:{},children:[],classList:{toggle(){}},getContext:()=>ctx,
   append(o){this.children.push(o)},prepend(o){this.children.unshift(o)},
   insertAdjacentHTML(_,html){this.innerHTML+=html},replaceChildren(){this.children=[]}}
 }
 const nodes={armyPanel:element(),armyList:element(),armyDetail:element()}
 const refresh=vm.runInNewContext(read('game.js')+'\n'+
  art.slice(art.indexOf('function oval('),art.indexOf('function paintRegions('))+
  art.slice(art.indexOf('const companyColors'),art.indexOf('function drawItem('))+
  art.slice(art.indexOf('const regalia='))+'\n'+
  client.slice(client.indexOf('function refreshArmy'),client.indexOf('function menu(k)'))+
  ';refreshArmy',{s,panel,Image:class {complete=true},document:{createElement:element},$:key=>nodes[key],teamSoldiers:()=>s.units,
  icon:element,price:v=>v.join('/'),send:(a,data)=>input(1,{a,...data})})
 let count=0
 for(const b of s.build.filter(o=>o.period)){
  nodes.armyPanel.dataset.school=b.id
  refresh()
  const buttons=nodes.armyDetail.children
  count+=buttons.length
  buttons[0].onclick()
  assert.ok(b.order)
 }
 assert.equal(count,8)
 delete nodes.armyPanel.dataset.school
 s.units.push({id:910,owner:1,kind:'Guard',hp:100,max:100,lv:1})
 refresh()
 assert.equal(nodes.armyList.children.length,1)
 assert.ok(nodes.armyDetail.children.some(b=>b.innerHTML?.includes('Knight')))
})

test('advanced recruits keep their company and gain distinct combat roles',()=>{
 function recruit(kind,plan,range){
  const m=academy(),{s}=m,b=s.build.find(o=>o.kind===kind)
  b.plan=plan
  b.next=1
  m.step()
  const g=s.units.find(o=>o.source===b.id)
  assert.equal(g.company,plan)
  Object.assign(g,{x:20,y:21,cd:0,post:{x:20,y:21}})
  const first=foe(s,g,range),second=foe(s,g,range+.5)
  m.step()
  s.build=s.build.filter(o=>o!==b)
  const restored=match(Math.random,m.save())
  assert.equal(restored.s.units.find(o=>o.id===g.id).company,plan)
  return [500-first.hp,500-second.hp]
 }
 const [primary,secondary]=recruit('Barracks','Veteran Hall',.6)
 assert.ok(primary>0)
 assert.equal(secondary,Math.round(primary/2))
 for(const [kind,plan,range] of [['Barracks','Legion Hall',1.7],['Lodge','Hawkeye Lodge',6]]){
  assert.equal(recruit(kind,undefined,range)[0],0)
  assert.ok(recruit(kind,plan,range)[0]>0)
 }
})

test('right-click hero attack locks a moving enemy and stops at weapon range',()=>{
 for(const gun of [true,false]){
  const {s,input,step}=academy(),p=s.players[0]
  Object.assign(p,{x:0,y:0,gun})
  const decoy=foe(s,p,1),target=foe(s,p,7,{hp:5000,max:5000})
  input(1,{a:'Assault',target:target.id,ids:[]})
  for(let i=0;i<80;i++)step()
  const range=gun?6:1.35
  assert.ok(target.hp<5000)
  assert.equal(decoy.hp,500)
  assert.ok(target.x-p.x<range&&target.x-p.x>range-.2)
  target.x+=2
  for(let i=0;i<25;i++)step()
  assert.ok(target.x-p.x<range&&target.x-p.x>range-.2)
  input(1,{x:-1})
  step()
  assert.ok(!p.approach)
 }
})
test('mixed assault stops archers behind melee and keeps the hero stationary',()=>{
 const {s,input,step}=academy(),p=s.players[0]
 const squad=['Guard','Archer'].map((kind,i)=>({id:700+i,owner:1,kind,x:0,y:2,hp:100,max:100,cd:0,lv:1}))
 s.units.push(...squad)
 const target=foe(s,squad[0],7,{hp:5000,max:5000})
 const x=p.x
 input(1,{a:'Assault',ids:[700,701],target:target.id})
 for(let i=0;i<65;i++)step()
 assert.equal(p.x,x)
 assert.ok(squad.every(u=>u.attack>0))
 assert.ok(target.x-squad[0].x>1&&target.x-squad[0].x<1.3)
 assert.ok(target.x-squad[1].x>4.8&&target.x-squad[1].x<5)
 target.hp=0
 step()
 assert.ok(squad.every(u=>!u.assault))
})

test('following soldiers reserve distinct destinations around blocked formation slots',()=>{
 const {s,input,step}=academy(),p=s.players[0]
 Object.assign(p,{x:0,y:0,heading:{x:1,y:0},formation:'Line'})
 const group=Array.from({length:5},(_,i)=>({kind:'Guard',owner:1,id:800+i,x:4,y:0,hp:100,max:100,lv:1,cd:0}))
 s.units.push(...group)
 input(1,{a:'Follow',x1:0,y1:0,ids:group.map(g=>g.id)})
 step()
 const goals=group.map(g=>g.path.at(-1))
 assert.ok(goals.every(Boolean))
 assert.equal(new Set(goals.map(o=>o.x+','+o.y)).size,5)
})
