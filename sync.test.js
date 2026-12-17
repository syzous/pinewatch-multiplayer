const test=require('node:test')
const assert=require('node:assert/strict')
const {EventEmitter}=require('node:events')
const {diff,patch,wireSnapshot}=require('./sync')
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
 const legacy=(k,v)=>['input','path'].includes(k)?undefined:typeof v==='number'&&!Number.isInteger(v)?
  (/^[xyXY]$/.test(k)?Math.round(v*100)/100:Math.round(v*1000)/1000):v
 let seed=25
 const m=match(()=>((seed=seed*16807%2147483647)/2147483647))
 for(let i=1;i<=8;i++)m.join(i)
 m.configure(m.s.players[0],{day:125,night:1,left:43})
 let prev,mirror
 for(let i=0;i<80;i++){
  m.input(1,{seq:i,x:1,y:-1,fire:true})
  m.step()
  const view=m.publicView(),state=wireSnapshot(view)
  const expected=JSON.parse(JSON.stringify(view,legacy))
  assert.deepEqual(state,expected)
  if(!prev)mirror=structuredClone(state)
  else mirror=patch(mirror,JSON.parse(JSON.stringify(diff(prev,state))))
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
 const host=require('./server')
 function connect(key=''){
  const res=Object.assign(new EventEmitter(),{
   setHeader(){},write(text){
    if(!text.startsWith('data: '))return
    const data=JSON.parse(text.slice(6))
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
 b.emit('close')
 tick()
 const resumed=connect(b.key)
 tick()
 assert.equal(resumed.id,b.id)
 assert.deepEqual(resumed.frame,a.frame)
 assert.equal(old.tick,0)
})
