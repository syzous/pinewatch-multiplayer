const test=require('node:test')
const assert=require('node:assert/strict')
const {EventEmitter}=require('node:events')
const {diff,patch,wireSnapshot,wireUpdate}=require('./sync')
const match=require('./game')

test('patches preserve earlier playback frames while sharing untouched data',()=>{
 const initial={units:[{id:1,hp:10},{id:2,hp:30}],chart:[0,2],bag:[2],vote:1}
 const original=structuredClone(initial)
 const changed={units:[{id:1,hp:8},{id:2,hp:30}],chart:[0,2],bag:[1,3]}
 const next=patch(initial,diff(initial,changed))
 assert.deepEqual(next,changed)
 assert.equal(next.chart,initial.chart)
 assert.equal(next.units[1],initial.units[1])
 const reordered={...changed,units:[{id:2,hp:29},{id:3,hp:20}],bag:[]}
 assert.deepEqual(patch(next,diff(next,reordered)),reordered)
 assert.deepEqual(next,changed)
 assert.deepEqual(initial,original)
})

test('wire snapshots match the previous JSON format and stay isolated from live mutations',()=>{
 const legacy=(k,v)=>['input','path','cd'].includes(k)?undefined:typeof v==='number'&&!Number.isInteger(v)?
  (/^[xyXY]$/.test(k)?Math.round(v*100)/100:Math.round(v*1000)/1000):v
 let seed=25
 const m=match(()=>((seed=seed*16807%2147483647)/2147483647))
 for(let i=1;i<=match.partySize;i++)m.join(i)
 m.configure(m.s.players[0],{day:125,night:1,left:43})
 let prev,mirror
 for(let i=0;i<80;i++){
  m.input(1,{seq:i,x:1,y:-1,fire:true})
  m.step()
  const view=m.publicView(),state=wireSnapshot(view)
  const expected=JSON.parse(JSON.stringify(view,legacy))
  assert.deepEqual(state,expected)
  if(!prev)mirror=structuredClone(state)
  else{
   const updated=wireUpdate(prev,view)
   assert.deepEqual(updated.state,expected)
   assert.deepEqual(updated.patch,diff(prev,state))
   if(prev.bag&&expected.bag&&prev.bag.length===expected.bag.length&&prev.bag.every((n,i)=>n===expected.bag[i]))assert.equal(updated.state.bag,prev.bag)
   assert.notEqual(updated.state.players[0],m.s.players[0])
   mirror=patch(mirror,JSON.parse(JSON.stringify(updated.patch)))
  }
  assert.deepEqual(mirror,expected)
  prev=state
 }
 const hp=prev.players[0].hp
 m.s.players[0].hp+=1
 assert.equal(prev.players[0].hp,hp)
})

test('slow connections catch up and reconnect via a full independent snapshot',t=>{
 let tick
 t.mock.method(global,'setInterval',(fn,ms)=>{
  assert.equal(ms,50)
  tick=fn
  return {unref(){}}
 })
 process.env.PINEWATCH_SAVE_DIR=require('node:fs').mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'pw-sync-'))
 const host=require('./server')
 function connect(key=''){
  const res=Object.assign(new EventEmitter(),{
   setHeader(){},end(){},write(text){
    if(!text.startsWith('data: '))return
    const data=JSON.parse(text.slice(6))
    if(data.replaced)return
    if(data.key){this.key=data.key;this.id=data.id;return}
    this.frame=data.s||patch(this.frame,data.p)
   }
  })
  host({url:'/events?room=SYNC1&key='+key,headers:{}},res)
  return res
 }
 const a=connect(),b=connect()
 tick()
 const old=b.frame
 b.writableNeedDrain=true
 for(let seq=1;seq<=8;seq++){
  const req=Object.assign(new EventEmitter(),{method:'POST',url:'/input',headers:{'x-player':a.key}})
  host(req,{writeHead(code){assert.equal(code,204)},end(){}})
  req.emit('data',JSON.stringify({x:1,seq}))
  req.emit('end')
  tick()
 }
 assert.equal(b.frame,old)
 assert.ok(a.frame.tick>old.tick)
 b.writableNeedDrain=false
 tick()
 assert.deepEqual(b.frame,a.frame)
 // When all clients block, the simulation must advance without publishing.
 const before=a.frame
 a.writableNeedDrain=b.writableNeedDrain=true
 for(let i=0;i<5;i++)tick()
 assert.equal(a.frame,before)
 a.writableNeedDrain=false
 tick()
 assert.equal(a.frame.tick,before.tick+6)
 b.writableNeedDrain=false
 tick()
 assert.deepEqual(a.frame,b.frame)
 b.emit('close')
 tick()
 const resumed=connect(b.key)
 tick()
 assert.equal(resumed.id,b.id)
 assert.deepEqual(resumed.frame,a.frame)
 function post(key,seq,x,status=204){
  const req=Object.assign(new EventEmitter(),{method:'POST',url:'/input',headers:{'x-player':key}})
  host(req,{writeHead(code){assert.equal(code,status)},end(){}})
  req.emit('data',JSON.stringify({x,seq}))
  req.emit('end')
 }
 const x=a.frame.players[0].x
 post(a.key,9,1);post(a.key,10,1);post(a.key,11,0)
 tick()
 assert.equal(a.frame.players[0].ack,11)
 assert.equal(a.frame.players[0].x,x)
 post(a.key,12,1);tick()
 const moving=a.frame.players[0].x
 assert.ok(moving>x)
 const clock=Date.now()
 const time=t.mock.method(Date,'now',()=>clock+400)
 tick()
 assert.equal(a.frame.players[0].x,moving)
 assert.equal(a.frame.players[0].ack,12)
 time.mock.restore()
 const replacement=connect(a.key)
 assert.equal(replacement.id,a.id)
 assert.notEqual(replacement.key,a.key)
 post(a.key,13,1,403)
 tick()
 assert.equal(replacement.frame.players[0].x,moving)
 assert.equal(replacement.frame.players.length,2)
 assert.equal(old.tick,0)
 // A second defender can keep playing while one hero reconnects.
 resumed.emit('close')
 const last=replacement.frame.tick
 tick()
 assert.equal(replacement.frame.tick,last+1)
 replacement.emit('close')
 for(let i=0;i<40;i++)tick()
 const back=connect(replacement.key)
 tick()
 assert.equal(back.frame.tick,last+2)
 assert.equal(back.id,replacement.id)
})

test('wire updates preserve untouched entities across insertions, reordering, deletion and fog changes',()=>{
 const prev=wireSnapshot({units:[{id:3,x:1},{id:5,x:2,msg:'hi'}],chart:[0,1,3],vote:1})
 const live={units:[{id:5,x:2.002,msg:undefined},{id:8,x:8},{id:3,x:.999}],chart:[0,2],bag:[1,,3]}
 const after=wireSnapshot(live)
 const update=wireUpdate(prev,live)
 assert.deepEqual(update.patch,diff(prev,after))
 assert.equal(update.state.units[2],prev.units[0])
 assert.equal(prev.units[1].msg,'hi')
 assert.deepEqual(patch(prev,JSON.parse(JSON.stringify(update.patch))),after)
 const unchanged=wireUpdate(update.state,live)
 assert.equal(unchanged.state,update.state)
 assert.equal(unchanged.patch,undefined)
})

function onlineFixture(width=87){
 let seed=730
 const net={monitor:true}
 const m=match(()=>((seed=seed*16807%2147483647)/2147483647),null,false,width,2,net)
 m.join(1)
 m.configure(m.s.players[0],{waves:0,boss:0,patrols:0})
 return {m,s:m.s,p:m.s.players[0],net}
}

test('publication cache stays exact through skipped frames, gathering, research and fog changes',()=>{
 const {m,s,p}=onlineFixture()
 s.wildlife=[]
 const node=s.nodes.find(o=>o.k===0)
 p.x=node.x;p.y=node.y
 m.survey()
 let prev=wireSnapshot(m.publicView(null))
 const quiet=m.publicView(prev)
 for(const key of ['chart','sight','nodes','bag','studies'])assert.equal(quiet[key],prev[key])
 const initial=prev
 s.research={index:0,end:s.tick+3}
 for(let t=1;t<=60;t++){
  m.input(1,{seq:t,e:t<=22,x:t>22?1:0})
  m.step()
  if(t===26){p.x=24;p.y=20;m.survey()}
  if(t%5)continue
  const expected=wireSnapshot(m.publicView())
  const result=wireUpdate(prev,m.publicView(prev))
  assert.deepEqual(result.state,expected)
  assert.deepEqual(patch(prev,result.patch),expected)
  prev=result.state
 }
 assert.notEqual(initial.bag[0],prev.bag[0])
 assert.notDeepEqual(initial.chart,prev.chart)
 assert.deepEqual(prev.studies,[0])
})

test('only remote ambient movement is deferred, and fog removal is immediate',()=>{
 const {m,s,p}=onlineFixture()
 const a={animal:true,kind:'Rabbit',id:-71,x:25,y:1}
 s.wildlife=[a]
 s.build.push({kind:'Outpost',id:600,x:25,y:1,hp:90})
 m.survey()
 const base=wireSnapshot(m.publicView(null))
 s.tick=1;a.x+=.25
 s.build.at(-1).hp=30
 let view=m.publicView(base)
 assert.equal(view.wildlife[0].x,25)
 assert.equal(wireUpdate(base,view).state.build.at(-1).hp,30)
 s.tick=4
 assert.equal(m.publicView(base).wildlife[0].x,25.25)
 s.tick=5;p.x=25
 assert.equal(m.publicView(base).wildlife[0].x,25.25)
 p.x=0;s.build.pop();m.survey()
 assert.deepEqual(m.publicView(base).wildlife,[])
})

test('large route rebuilds span ticks and retain invalidations during a siege',()=>{
 const {m,s,net}=onlineFixture(257)
 s.camps=[]
 const f={kind:'Ogre',x:30,y:0,hp:9999,max:9999,id:8787,cd:0,enemy:true}
 s.units=[f]
 m.step()
 assert.equal(net.rebuilds,1)
 const wall=s.build.find(b=>b.kind==='Wall')
 wall.hp--
 m.step()
 assert.equal(net.pending,true)
 assert.equal(net.rebuilds,1)
 m.input(1,{a:'Wall',x1:2,y1:2})
 assert.ok(s.build.some(b=>b.kind==='Wall'&&b.x===2&&b.y===2))
 for(let i=0;i<18;i++)m.step()
 assert.ok(net.rebuilds>=3)
 assert.equal(net.pending,false)
 assert.ok(net.routeMs>0)
})

test('prediction tolerates short stalls and smooths recoverable corrections',()=>{
 const {predictionWindow,predictionCorrection}=require('./sync')
 assert.equal(predictionWindow(30,0),150)
 assert.equal(predictionWindow(200,1),350)
 assert.equal(predictionWindow(1500,5),450)
 assert.ok(predictionCorrection(5,0,1,false)>predictionCorrection(.1,0,0,false))
 assert.equal(predictionCorrection(9,0,1,false),null)
 assert.equal(predictionCorrection(3,0,1,true),null)
})

test('effects keep an id and end tick, so an unchanged effect is sent once',()=>{
 const m=match(()=>.5)
 m.join(1)
 m.input(1,{seq:1,x:1})
 const p=m.s.players[0]
 m.s.fx.push({x:p.x,y:p.y,X:p.x+1,Y:p.y,t:7,style:'arrow'})
 const live=m.s.fx.at(-1)
 const prev=wireSnapshot(m.publicView(null)),before=prev.fx.at(-1)
 assert.equal(before.t,undefined)
 assert.equal(before.end-prev.tick,7)
 m.step()
 const {state,patch}=wireUpdate(prev,m.publicView(prev))
 const after=state.fx.find(f=>f.id===before.id)
 assert.equal(after,before)
 assert.ok(!patch?.fx||!Object.hasOwn(patch.fx,before.id))
 assert.equal(after.end-state.tick,live.t)
})
