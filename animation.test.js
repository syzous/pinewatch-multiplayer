const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const art=fs.readFileSync(require.resolve('./art.js'),'utf8')
const client=fs.readFileSync(require.resolve('./client.js'),'utf8')

test('stride follows distance and small corrections do not reverse facing',()=>{
 const pose=vm.runInNewContext(client.slice(client.indexOf('const poses=new Map()'),client.indexOf('// One small, smoothed mask'))+';pose',{
  room:true,online:true,guess:null,ahead:null,dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 })
 const unit={kind:'Guard',id:1,x:0,y:0}
 const v=pose(unit,0)
 unit.x=.1
 pose(unit,16)
 assert.equal(v.stride,.5)
 assert.equal(v.face,1)
 pose(unit,32)
 assert.equal(v.stride,.5)
 unit.x=.095
 pose(unit,48)
 assert.equal(v.face,1)
 unit.x=0
 pose(unit,64)
 assert.equal(v.face,-1)
 unit.x=12
 assert.equal(pose(unit,80).stride,0)
})

test('opposite feet advance on alternate half cycles and the torso stays centered',()=>{
 const draw=vm.runInNewContext(art.slice(art.indexOf('function drawFigure('),art.indexOf('function regimentArt('))+';drawFigure',{frontierFigures:{}})
 const sheet={texture:{},tiles:[[0,0,100,100]]}
 function frame(phase){
  const legs=[],images=[]
  const c={save(){},restore(){},translate(){},transform(a,b,x){legs.push(x)},drawImage(...args){images.push(args)}}
  assert.ok(draw(c,sheet,0,1,phase))
  assert.equal(images[0][5],-.5)
  return legs
 }
 assert.deepEqual(frame(0),[])
 const [left,right]=frame(Math.PI/2)
 assert.ok(left<0&&right>0)
 assert.deepEqual(frame(3*Math.PI/2),[right,left])
})

test('attack anticipates, reaches contact, and recovers between server ticks',()=>{
 const pose=vm.runInNewContext(art.slice(art.indexOf('function strikePose('),art.indexOf('function drawItem('))+';strikePose')
 assert.equal(pose(0),0)
 assert.ok(pose(1)<0&&pose(1.5)>0)
 assert.equal(pose(2),1)
 assert.ok(pose(3)>pose(3.5)&&pose(3.5)>pose(4))
 assert.equal(pose(7),0)
})

test('every hero pose keeps the selected weapon at the glove, including after a switch',()=>{
 const calls=[]
 const actor=vm.runInNewContext(fs.readFileSync(require.resolve('./game.js'),'utf8')+
  '\n'+art.slice(art.indexOf('const actionSheet='),art.indexOf('function heroPortrait('))+
  ';actorWeapon=(_,style,tier)=>record(style,tier);actionActor',{
   Image:class {naturalWidth=1024},stroke(){},oval(){},record:(...args)=>calls.push(args)
  })
 let frame,grip
 const c={save(){},restore(){},rotate(){},translate(x,y){grip=[x,y]},
  drawImage(_,x,y,w,h,left,top,width,height){frame={x,y,left,top,width,height}}}
 for(let row=0;row<6;row++){
  const o={equipped:[2,3]}
  for(const [phase,age,col] of [[0,NaN,0],[1.6,NaN,1],[4.8,NaN,2],[1.6,2,3],[0,6,0]]){
   for(const [gun,bow,tier] of [[false,3,2],[true,3,3],[true,0,0]]){
    const expected=['cut',gun?'arrow':'dagger','oak','storm'][row]
    o.gun=gun;o.equipped[1]=bow
    assert.ok(actor(c,o,row,phase,age,0,0))
    assert.equal(frame.x,col*256+1)
    assert.equal(frame.y,row*256+1)
    assert.ok(grip[0]>frame.left+frame.width/2&&grip[0]<frame.left+frame.width)
    assert.ok(grip[1]>frame.top&&grip[1]<frame.top+frame.height)
    assert.deepEqual(calls.pop(),row<4?[expected,tier]:[row===4?'cut':'arrow',0])
   }
  }
 }
})

test('eight distinct attack pairs stay grounded and fall back during loading or recovery',()=>{
 const sheet={naturalWidth:1254},reduceNature={matches:false}
 const paint=vm.runInNewContext(art.slice(art.indexOf('const strikeCells='),art.indexOf('function regimentArt('))+';paintStrike',{strikeSheet:sheet,reduceNature})
 const cells=new Set()
 const c={drawImage(image,x,y,w,h,dx,dy,dw,dh){
  assert.equal(image,sheet)
  assert.ok(x>=0&&y>=0&&x+w<=1254&&y+h<=1254)
  assert.ok(Math.abs(dy+dh-.1)<1e-6)
  assert.ok(dx<0&&dx+dw>0)
  cells.add([x,y].join(','))
 }}
 for(let slot=0;slot<8;slot++){
  for(const age of [NaN,-1,4.2,7])assert.equal(paint(c,slot,age,1),false)
  for(const age of [0,1,2,4])assert.equal(paint(c,slot,age,1),true)
 }
 assert.equal(cells.size,16)
 reduceNature.matches=true
 assert.equal(paint(c,0,2,1),false)
 reduceNature.matches=false
 sheet.naturalWidth=0
 assert.equal(paint(c,0,2,1),false)
})

test('all nine classes keep their signature attacks across range and forge switches',()=>{
 const expected=[['cut','sunwave'],['thrust','longbow'],['thrust','thorn'],['lightning','stormBolt'],
  ['cut','axeThrow'],['claw','knifeThrow'],['thrust','radiance'],['soulFire','soulBolt'],['thrust','cogThrow']]
 const m=require('./game')(()=>.53)
 m.join(1)
 const {s}=m,p=s.players[0]
 s.build[0].lv=7
 p.rankLevel=10
 for(const [index,styles] of expected.entries()){
  m.input(1,{a:'Profession',index,x:0,y:0})
  assert.equal(p.profession,index)
  assert.equal(!!p.gun,[1,2,3,6,7].includes(index))
  for(const tier of [0,3])for(const ranged of [false,true]){
   p.equipped=[tier,tier]
   if(!!p.gun!==ranged)m.input(1,{a:'Switch',x:0,y:0})
   p.cd=0
   s.fx.length=0
   m.input(1,{fire:true,x:0,y:0,x1:p.x+3,y1:p.y})
   m.step()
   assert.ok(s.fx.some(f=>f.style===styles[+ranged]),index+' ranged='+ranged+' tier='+tier)
  }
 }
})

test('ranged silhouettes differ without color and remain valid in every direction',()=>{
 const effects=art.slice(art.indexOf('const projectileTint='),art.indexOf('function combatEffect('))
 const shapes=new Set()
 let depth=0,trace=[]
 const record=(...args)=>{
  const numbers=args.flat(2).filter(x=>typeof x==='number')
  assert.ok(numbers.every(Number.isFinite))
  trace.push(numbers)
 }
 const ctx={save(){depth++},restore(){depth--},rotate:record,translate:record}
 const {styles,draw}=vm.runInNewContext(fs.readFileSync(require.resolve('./game.js'),'utf8')+
  '\n'+effects+';({styles:heroWeapons.map(k=>k[3]),draw:classProjectile})',
  {stroke:(_,points,color,width)=>record(points,width),oval:(_,x,y,w,h)=>record(x,y,w,h)})
 for(const style of styles){
  for(const angle of [0,Math.PI,Math.PI/2,-Math.PI/2]){
   for(const age of [.5,2.5,5,6.9]){
    trace=[]
    draw(ctx,style,6,age,angle)
    assert.ok(trace.length,style)
    assert.equal(depth,0)
    if(!angle&&age===2.5)shapes.add(JSON.stringify(trace))
   }
  }
 }
 assert.equal(shapes.size,9)
})

test('each habitat shelters its family during combat and keeps survivors after victory',()=>{
 const scene=vm.runInNewContext(art.slice(art.indexOf('function familyScene('),art.indexOf('const wildPoses='))+';familyScene')
 for(let index=0;index<4;index++){
  const site={index}
  const family=scene(site,40,false)
  assert.deepEqual(Array.from(family,a=>a.slot).sort((a,b)=>a-b),[1,2,2,3].map(i=>index*4+i))
  assert.notDeepEqual(family,scene(site,130,false))
  site.active=true;site.alarmAt=40
  const hidden=scene(site,80,false)
  assert.equal(hidden.length,4)
  assert.ok(hidden.every(a=>a.y<0&&a.slot!==index*4))
  site.active=false;site.cleared=true;site.peaceAt=80
  const returned=scene(site,190,true)
  assert.equal(returned.length,4)
  assert.ok(returned.every(a=>a.y>0&&a.slot!==index*4))
 }
})

test('local dash uses the newest position while remote playback lags',()=>{
 const hero={kind:'Hero',id:1,x:1,y:0}
 const env={room:true,online:true,id:1,guess:null,playback:[{players:[{...hero,x:3}]}],
  ahead:new Map([['Hero-1',{...hero,x:1.4}]]),blend:.5,dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)}
 const pose=vm.runInNewContext(client.slice(client.indexOf('const poses=new Map()'),client.indexOf('// One small, smoothed mask'))+';pose',env)
 assert.equal(pose(hero,0).x,3)
 assert.equal(pose(hero,16).x,3)
})

test('solo interpolation accounts for a late first frame after the tick',()=>{
 const env={room:null,poseAt:50,dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)}
 const pose=vm.runInNewContext(client.slice(client.indexOf('const poses=new Map()'),client.indexOf('// One small, smoothed mask'))+';pose',env)
 const hero={kind:'Hero',id:1,x:0,y:0}
 pose(hero,0)
 hero.x=.1
 assert.equal(pose(hero,75).x,.05)
 assert.equal(pose(hero,100).x,.1)
})

test('hidden solo tabs suspend simulation and resume without catch-up ticks',()=>{
 const env={document:{hidden:true},coach:null,paused:false,s:{started:true,tick:1},
  game:{step(){env.s.tick++}},performance:{now:()=>100}}
 const tick=vm.runInNewContext(client.slice(client.indexOf('function soloTick()'),client.indexOf('function resumeSolo()'))+';soloTick',env)
 tick()
 assert.equal(env.s.tick,1)
 env.document.hidden=false
 tick()
 assert.equal(env.s.tick,2)
})

test('room reconnect reuses the current hero when session storage is blocked',()=>{
 const urls=[]
 let retry
 const env={room:'ABCDE',online:true,window:{WebSocket:true},location:{protocol:'http:',host:'localhost'},
  document:{createElement:()=>({style:{}}),body:{append(){}}},
  WebSocket:class{constructor(url){urls.push(url)}},params:new URLSearchParams(),
  mapWidth:()=>129,sessionStorage:{getItem(){throw Error()},setItem(){throw Error()}},
  releaseControls(){},resetPrediction(){},savedName:'',predict(){},setInterval(){},
  setTimeout(fn){retry=fn},seq:0}
 vm.runInNewContext(client.slice(client.indexOf('let socket,dirty'),client.indexOf('}else setInterval(soloTick'))+'}',env)
 vm.runInNewContext("socket.onopen();socket.onmessage({data:JSON.stringify({key:'key-1',id:1})});socket.onclose()",env)
 retry()
 assert.equal(new URL(urls[1]).searchParams.get('key'),'key-1')
})

test('Wild Lord movement and body rendering use finite coordinates and balanced canvas state',()=>{
 let depth=0
 const env={s:{tick:0},subTick:.5,stroke(){},oval(){},sprite(){},lordGlyph(){},spellGround(){},
  championArt(){},drawFigure(){return true},wildPoses:{},familyFigures:{},bosses:{rimehart:['','','#fff']}}
 const ctx={save(){depth++},restore(){depth--},translate:check,scale:check,rotate:check}
 function check(...args){assert.ok(args.every(Number.isFinite))}
 const paint=vm.runInNewContext(art.slice(art.indexOf('function lordActionArt'),art.indexOf('function championArt'))+
  ';(c,u)=>{lordActionArt(c,u,0,0,50);lordBody(c,u,100,false)}',env)
 for(const kind of ['charge','herd','roll','flight','jet','boulder','club','retreat','throw']){
  const motion={kind,start:0,go:20,end:74,a:0,x:0,y:0,X:2,Y:3}
  for(const tick of [0,20,35,60]){
   env.s.tick=tick
   paint(ctx,{x:0,y:0,boss:'rimehart',motion})
   assert.equal(depth,0)
  }
 }
 paint(ctx,{x:0,y:0,eggUntil:100})
 assert.equal(depth,0)
})

test('boulder stays in the hands until release and turtle withdraws before rolling',()=>{
 const frames=[]
 const env={s:{tick:0},subTick:0,wildPoses:{},oval(){},championArt(){frames.push('idle')},
  drawFigure(c,sheet,index){frames.push(index);return true}}
 const draw=vm.runInNewContext(art.slice(art.indexOf('function airborneStone('),art.indexOf('function championArt('))+
  ';(c,o)=>{lordBody(c,o,0,false);if(o.motion?.kind==="boulder")airborneStone(c,o.motion,0,0,40,s.tick)}',env)
 const c={save(){},restore(){},translate(){},rotate(){},scale(){}}
 const motion={kind:'boulder',start:0,go:30,end:55,a:0,x:0,y:0,X:3,Y:1}
 for(const tick of [1,13,29,30,45]){env.s.tick=tick;draw(c,{motion})}
 assert.deepEqual(frames,[0,1,1,2,6,'idle',6])
 frames.length=0
 motion.kind='roll'
 for(const tick of [0,10,25,45]){env.s.tick=tick;draw(c,{motion})}
 draw(c,{unfoldUntil:50})
 assert.deepEqual(frames,['idle',7,8,8,7])
})

test('construction groups cover every blueprint once and respect tutorial and unlock filters',()=>{
 const {catalogSections,plans,costs}=vm.runInNewContext(fs.readFileSync(require.resolve('./game.js'),'utf8')+
  client.slice(client.indexOf('const buildingGroups='),client.indexOf('function constructionMenu()'))+
  ';({catalogSections,plans,costs})')
 const all=()=>true,none=()=>false
 const menu=catalogSections('All',1,all,none)
 const cards=[...menu.values()].flat()
 assert.deepEqual(cards.sort(),Object.keys(costs).filter(k=>!['Reinforce','Blade','Vitality'].includes(k)).sort())
 assert.deepEqual([...menu.keys()].slice(-4),['Keep Lv 2','Keep Lv 3','Keep Lv 4','Keep Lv 5'])
 assert.deepEqual([...catalogSections('All',1,k=>k==='Wall',none).values()].flat(),['Wall'])
 const defense=catalogSections('Defense',7,all,k=>k==='Ember Tower')
 assert.deepEqual([...defense.get('Boss rewards')],['Ember Tower'])
 const levels=[...defense.get('Defense')].map(k=>plans.get(k)?.[1]||1)
 assert.deepEqual(levels,levels.slice().sort())
})

test('ready filter reacts to other players spending and replenishing shared wood',()=>{
 const s={bag:[8],build:[{lv:1}]}
 const heading={tagName:'H3'},empty={tagName:'P'}
 const wall={dataset:{kind:'Wall',required:1},querySelector:()=>({dataset:{}})}
 const actions={dataset:{ready:'true'},children:[heading,wall,empty]}
 const buildGroups={dataset:{level:'1',relics:'undefined'},lastElementChild:{setAttribute(){}}}
 const update=vm.runInNewContext(client.slice(client.indexOf('function updateConstruction()'),client.indexOf('function militaryView('))+';updateConstruction',{
  s,panel:{open:true},coach:null,$:id=>({buildGroups,actions})[id],goods:['Wood'],costs:{Wall:[8]},blueprintLock:()=>'',price:String,affordable:()=>s.bag[0]>=8
 })
 for(const wood of [8,0,9]){
  s.bag[0]=wood;update()
  assert.equal(wall.hidden,wood<8)
  assert.equal(heading.hidden,wood<8)
  assert.equal(empty.hidden,wood>=8)
 }
})

test('kingdom silhouettes differ without colours or labels and animate independently',()=>{
 const game=fs.readFileSync(require.resolve('./game.js'),'utf8')
 const section=(src,start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)))
 const {houses,courtHall,courtCitizen}=vm.runInNewContext(
  section(game,'const courts=','const factions=')+
  section(art,'const courtRows=','const armySlots=')+
  section(art,'function courtCitizen','// In simulation ticks')+
  ';({houses,courtHall,courtCitizen})',{
   oval:(c,...args)=>c.ellipse(...args),stroke:(c,...args)=>c.line(...args)
  })
 function draw(key,kind,ms){
  const ops=[]
  const ctx=new Proxy({}, {get:(_,name)=>(...args)=>{
   if(name!=='fillText')ops.push([name,...args.filter(a=>typeof a!=='string')])
  }})
  if(kind==='scout')courtCitizen(ctx,key,ms,true,false,false,false,0,true)
  else courtHall(ctx,{faction:key,role:kind,bastion:kind==='tower',travel:ms/500},0,0,48,ms)
  assert.equal(ops.filter(a=>a[0]==='save').length,ops.filter(a=>a[0]==='restore').length)
  return JSON.stringify(ops)
 }
 for(const kind of ['capital','tower','supply','scout']){
  assert.equal(new Set(houses.map(k=>draw(k,kind,0))).size,5)
  for(const k of houses)assert.notEqual(draw(k,kind,0),draw(k,kind,450))
 }
})

test('night bosses use distinct idle, held and release sprites',()=>{
 const source=art.slice(art.indexOf('const bossAtlasKeys='),art.indexOf('function airborneStone('))
 const {bossActor,keys}=vm.runInNewContext(source+';({bossActor,keys:bossAtlasKeys})',{
  reduceNature:{matches:false},
  figureSheet:texture=>({texture,tiles:Array.from({length:24},(_,i)=>[i,0,100,120])})
 })
 const frames=new Set()
 const c={save(){},restore(){},translate(){},rotate(){},drawImage(sheet,x){frames.add(sheet+x)}}
 for(const boss of keys){
  for(const state of [{},{cast:{end:40}},{spellImpact:19}]){
   assert.ok(bossActor(c,{boss,...state},100,0,20))
  }
 }
 assert.equal(frames.size,48)
})

test('villagers only swing work tools at an active site or gathering job',()=>{
 const tool=vm.runInNewContext(art.slice(art.indexOf('function workerTool('),art.indexOf('function workToolArt('))+';workerTool',
  {workRadius:2,dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)})
 const b={id:12,x:0,y:0,hp:90,max:100,kind:'Mine'},s={build:[b]},u={x:1,y:0,workSite:12}
 assert.equal(tool(u,s),'pick')
 assert.equal(tool({...u,marching:true},s),undefined)
 assert.equal(tool({...u,x:3},s),undefined)
 assert.equal(tool({...u,fix:12},s),'hammer')
 b.hp=100
 assert.equal(tool({...u,fix:12},s),undefined)
 for(const [k,name] of ['axe','pick','pick','bucket','basket'].entries()){
  assert.equal(tool({job:{state:'Gathering',k}},s),name)
  assert.equal(tool({job:{state:'Searching',k}},s),undefined)
 }
})

test('upgrade bills show only shortages or the full affordable price',()=>{
 const bill=vm.runInNewContext(client.slice(client.indexOf('const price=a=>'),client.indexOf('const affordable='))+client.slice(client.indexOf('function upgradeBill('),client.indexOf('function upgradePanel('))+';upgradeBill',
  {goods:['Wood','Gold','Silver']})
 assert.equal(bill([30,40,15],[29,55,10]),'Missing · 1 Wood · 5 Silver')
 assert.equal(bill([30,40,0],[30,40,0]),'30 Wood · 40 Gold')
})

test('battle readout combines local hits, isolates heroes and heals, and resets on rewind',()=>{
 const {view,record}=vm.runInNewContext(client.slice(client.indexOf('const battleReadout='),client.indexOf('function drawBattleReadout'))+';({view:battleReadout,record:recordBattle})')
 const actors=['Guard','Guard','Hero','Imp','Guard'].map((kind,id)=>({o:{kind,id,x:0,y:0,hp:60,max:100,enemy:kind==='Imp'}}))
 record(view,actors,10)
 assert.equal(view.labels.length,0)
 for(const {o} of actors)o.hp+=o.id===4?15:-10
 record(view,actors,11)
 record(view,actors,11)
 assert.deepEqual(Array.from(view.labels,l=>l.delta),[-20,-10,-10,15])
 assert.equal(view.impacts.size,4)
 record(view,[],12)
 record(view,actors,13)
 assert.equal(view.labels.length,4)
 record(view,actors,1)
 assert.equal(view.labels.length,0)
 assert.equal(view.impacts.size,0)
})

test('every civic building draws a fallback when upgrade sheets are unavailable',()=>{
 const drawn=[]
 const {civicFrames,civicArt}=vm.runInNewContext(
  art.slice(art.indexOf('const civicFallback='),art.indexOf('function merchantShip('))+';({civicFrames,civicArt})',{
   Image:class {naturalWidth=0},extra:[],atlas:{naturalWidth:512},
   sprite:(_,kind)=>drawn.push(kind)
  })
 assert.equal(Object.keys(civicFrames).length,18)
 for(const kind of Object.keys(civicFrames)){
  assert.ok(civicArt({},kind,0,0,64,64,{kind,lv:5}),kind)
  assert.ok(drawn.pop(),kind)
 }
})

test('service sprites draw from their own crop without canvas pixel readback',()=>{
 const draws=[]
 const document={createElement:()=>({getContext:()=>({
  drawImage(){},
  getImageData(){throw Error('Canvas readback unavailable')}
 })})}
 const {serviceFrames,civicArt}=vm.runInNewContext(
  art.slice(art.indexOf('const civicFallback='),art.indexOf('function merchantShip('))+';({serviceFrames,civicArt})',
  {Image:class {naturalWidth=1536},document})
 const ctx={drawImage:(...args)=>draws.push(args)}
 for(const [kind,[,,w,h]] of Object.entries(serviceFrames)){
  for(const lv of [1,2,7]){
   assert.ok(civicArt(ctx,kind,0,0,108,108,{lv}))
   const [sheet,x,y,width,height]=draws.at(-1)
   assert.deepEqual([x,y,width,height],[0,0,sheet.width,sheet.height])
   assert.deepEqual([width,height],[w,h])
  }
  assert.equal(draws.at(-1)[0],draws.at(-3)[0])
 }
 assert.equal(new Set(draws.map(d=>d[0])).size,6)
})
