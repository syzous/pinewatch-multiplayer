// A local end-to-end load check. Keep server and test clients on separate event loops.
const assert=require('node:assert/strict')
const {once}=require('node:events')
const {fork}=require('node:child_process')
const {patch}=require('./sync')
const {setTimeout:delay}=require('node:timers/promises')

if(process.argv[2]==='--host'&&process.send){
 const host=require('./server')
 const server=require('node:http').createServer(host).on('upgrade',host.upgrade)
 server.listen(0,'127.0.0.1',()=>process.send(server.address().port))
 process.on('disconnect',()=>process.exit())
}else{
 run().catch(error=>{console.error(error);process.exitCode=1})
}

// Apply jitter on both legs without reordering reliable WebSocket messages.
function channel(rtt,seed){
 if(!rtt)return fn=>fn()
 const queue=[]
 function drain(){
  const now=performance.now()
  while(queue.length&&queue[0].due<=now)queue.shift().fn()
  if(queue.length)setTimeout(drain,Math.max(1,queue[0].due-performance.now()))
 }
 return fn=>{
  seed=seed*16807%2147483647
  const latency=rtt/2+(seed/2147483647-.5)*Math.min(60,rtt*.6)
  queue.push({fn,due:performance.now()+latency})
  if(queue.length===1)setTimeout(drain,latency)
 }
}

async function run(){
 const {partySize}=require('./game')
 const stress=process.argv.includes('--stress')
 const duration=stress?Number(process.env.PINEWATCH_STRESS_SECONDS||60):10.5
 assert.ok(Number.isFinite(duration)&&duration>=10)
 const latencies=stress?[50,100,200,300]:[0]
 const server=fork(__filename,['--host'],{env:{...process.env,PINEWATCH_PERF:'1',PINEWATCH_DEV:'1'}})
 const clients=[],samples=[]
 let timer
 try{
  const [port]=await once(server,'message',{signal:AbortSignal.timeout(10000)})
  const connect=async(room,key='')=>{
   const socket=new WebSocket('ws://127.0.0.1:'+port+'/ws?size=257&room='+room+'&key='+key)
   const rtt=latencies[clients.length%latencies.length]
   const c={socket,room,rtt,sent:new Map(),frames:0,gaps:0,history:new Map(),samples:[]}
   const incoming=channel(rtt,clients.length+99),outgoing=channel(rtt,clients.length+333)
   c.send=packet=>outgoing(()=>{if(socket.readyState===1)socket.send(JSON.stringify(packet))})
   clients.push(c)
   socket.addEventListener('message',({data})=>incoming(()=>{
    const packet=JSON.parse(data)
    if(packet.key){
     c.key=packet.key;c.id=packet.id;c.seq=packet.seq||0
     return
    }
    assert.ok(packet.s||packet.p&&c.state,'missing full snapshot')
    const state=packet.s||patch(c.state,packet.p)
    if(c.state){
     assert.ok(state.tick>=c.state.tick)
     c.gaps+=Math.max(0,state.tick-c.state.tick-1)
    }
    c.frames++
    c.state=state
    c.history.set(state.tick,state)
    if(c.history.size>24)c.history.delete(c.history.keys().next().value)
    const ack=state.players.find(p=>p.id===c.id)?.ack
    if(c.sent.has(ack)){
     const elapsed=performance.now()-c.sent.get(ack)
     samples.push(elapsed);c.samples.push(elapsed)
     for(const seq of c.sent.keys())if(seq<=ack)c.sent.delete(seq)
    }
   }))
   await once(socket,'open',{signal:AbortSignal.timeout(10000)})
   return c
  }
  const ready=async check=>{
   const end=performance.now()+10000
   while(!check()){
    if(performance.now()>end)throw Error('Timed out waiting for synchronized clients')
    await delay(10)
   }
  }
  const active=await Promise.all(Array.from({length:4*partySize},(_,i)=>connect('LOAD'+Math.floor(i/partySize))))
  await ready(()=>active.every(c=>c.state?.players.length===partySize))
  const overflow=new WebSocket('ws://127.0.0.1:'+port+'/ws?room=LOAD0&size=257')
  const [response]=await once(overflow,'message',{signal:AbortSignal.timeout(5000)})
  assert.equal(JSON.parse(response.data).full,true)
  overflow.close()
  for(const c of active)if(c.id===c.state.devHost){
   c.send({a:'Dev',seq:++c.seq,changes:{day:125,night:1,left:50,...(stress?{enemyDamage:0}:{} )}})
  }
  await ready(()=>active.every(c=>c.state.day===125&&c.state.night&&c.state.width===257))
  const start=performance.now()
  timer=setInterval(()=>{
   for(const c of active){
    if(c.socket.readyState!==1||!c.key)continue
    const seq=++c.seq
    c.sent.set(seq,performance.now())
    c.send({seq,x:Math.sin(seq/30+c.id),y:Math.cos(seq/30+c.id),fire:true})
   }
  },50)
  await delay(duration*500-250)
  const old=active.pop()
  old.socket.close()
  if(stress)await delay(1000)
  const resumed=await connect(old.room,old.key)
  await ready(()=>resumed.state)
  assert.equal(resumed.id,old.id)
  assert.equal(resumed.key,old.key)
  active.push(resumed)
  await delay(duration*500+250)
  clearInterval(timer)
  await ready(()=>active.every(c=>c.socket.readyState===1&&c.sent.size===0))
  for(let i=0;i<active.length;i+=partySize){
   const group=active.slice(i,i+partySize)
   // Compare the same authoritative tick even when arrival times differ.
   const common=Math.min(...group.map(c=>c.state.tick))
   const expected=group[0].history.get(common)
   assert.ok(expected)
   for(const c of group)assert.deepEqual(c.history.get(common),expected)
  }
  for(const rtt of latencies){
   const values=clients.filter(c=>c.rtt===rtt).flatMap(c=>c.samples).sort((a,b)=>a-b)
   assert.ok(values.length>0)
   console.log({addedRTTms:rtt,ackP95ms:+values[Math.ceil(values.length*.95)-1].toFixed(2)})
  }
  samples.sort((a,b)=>a-b)
  assert.ok(samples.length>0)
  console.log({clients:active.length,extensions:active[0].socket.extensions||'none',
   day:active[0].state.day,map:active[0].state.width,elapsedSeconds:+((performance.now()-start)/1000).toFixed(2),acknowledgements:samples.length,
   ackP95ms:+samples[Math.ceil(samples.length*.95)-1].toFixed(2),
   missedTicks:clients.reduce((n,c)=>n+c.gaps,0),reconnected:true,consistent:true})
 }finally{
  clearInterval(timer)
  for(const c of clients)c.socket.close()
  server.kill()
 }
}
