// Node 22. Exercise the web client's actual input, prediction, patch and retry code.
// An ordered TCP relay models jitter and retransmission stalls, not radio packet loss.
const net=require('node:net'),http=require('node:http'),vm=require('node:vm')
const assert=require('node:assert/strict'),host=require('./server')
const read=name=>require('node:fs').readFileSync(require.resolve('./'+name),'utf8')
const client=read('client.js')
const network=client.slice(client.indexOf('let socket,dirty'),client.indexOf('function show(title,body)'))
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const listen=server=>new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve(server.address().port)))
async function waitFor(condition){
 for(let i=0;i<400;i++){if(condition())return;await sleep(25)}
 throw Error('Timed out waiting for client')
}
async function run(port,room,delay,jitter,stall,drop){
 let link,blockedUntil=0,seed=7
 const relay=net.createServer(front=>{
  link=front
  const back=net.connect(port,'127.0.0.1')
  function pipe(source,destination){
   // A single FIFO per direction prevents sub-millisecond timer reordering.
   const queue=[]
   function flush(){
    while(queue.length&&!destination.destroyed){
     const remaining=queue[0].due-performance.now()
     if(remaining>0)return setTimeout(flush,Math.ceil(remaining))
     destination.write(queue.shift().chunk)
    }
   }
   source.on('error',()=>source.destroy())
   source.on('close',()=>destination.destroy())
   source.on('data',chunk=>{
    const now=performance.now()
    seed=seed*16807%2147483647
    const due=Math.max(blockedUntil,now+delay+jitter*seed/2147483647)
    queue.push({due,chunk})
    if(queue.length===1)flush()
   })
  }
  pipe(front,back);pipe(back,front)
 })
 const proxy=await listen(relay),timers=[]
 const env={setWorldSize(width){assert.equal(width,87)},room,online:true,WebSocket,window:{WebSocket},performance,URLSearchParams,
  location:{host:'127.0.0.1:'+proxy,protocol:'http:'},params:new URLSearchParams(),
  document:{createElement:()=>({style:{}}),body:{append(){}}},panel:{dataset:{}},
  setInterval(fn,ms){timers.push(setInterval(fn,ms))},setTimeout,
  mouse:{},keys:{},fire:false,savedName:'',id:1,seq:0,selected:new Set(),poses:new Map(),
  paused:false,s:null,token:null,releaseControls(){env.keys={}},show(title){throw Error(title)}}
 const acks=[]
 env.recordAck=value=>acks.push(value)
 const api=vm.runInNewContext([read('game.js'),read('sync.js'),network,
  `const originalMeasure=measure
   measure=state=>{
    const seq=state.players[0].ack
    if(sentAt.has(seq))recordAck(performance.now()-sentAt.get(seq))
    originalMeasure(state)
   }
   ;({
    present,
    latest:()=>playback.at(-1),
    stop:()=>{keys.d=false;return send(undefined,{},true)},
    close:()=>{socket.onclose=null;socket.close()}
   })`].join('\n;'),env)
 await waitFor(()=>api.latest())
 const hero=()=>api.latest()?.players[0]
 const id=hero().id,start=hero().x
 let frames=0
 const sampler=setInterval(()=>{
  if(!api.latest())return
  api.present()
  frames++
 },10)
 env.keys.d=true
 await sleep(1400)
 assert.ok(hero().x>start)
 blockedUntil=performance.now()+stall
 await sleep(150)
 const before=hero().x,release=performance.now(),stop=api.stop()
 await waitFor(()=>hero()?.ack>=stop.seq)
 const elapsed=Math.round(performance.now()-release),finish=hero().x
 await sleep(450)
 assert.equal(hero().x,finish)
 let recovery='–'
 if(drop){
  const then=performance.now()
  link.destroy()
  await waitFor(()=>!env.token)
  await waitFor(()=>env.token&&hero())
  recovery=Math.round(performance.now()-then)
  assert.equal(hero().id,id);assert.equal(api.latest().players.length,1)
  assert.equal(hero().x,finish)
 }
 clearInterval(sampler);timers.forEach(clearInterval)
 api.close();link.destroy();relay.close()
 assert.ok(frames&&acks.length)
 acks.sort((a,b)=>a-b)
 console.log({room,medianAckMs:Math.round(acks[Math.floor(acks.length/2)]),stopAckMs:elapsed,
  lastSeenToStopTiles:+(finish-before).toFixed(2),reconnectMs:recovery})
}
async function main(){
 const server=http.createServer(host).on('upgrade',host.upgrade)
 const port=await listen(server)
 try{
  await run(port,'LOCAL',0,0,0,false)
  await run(port,'WIFI1',40,80,500,false)
  await run(port,'CELL1',90,150,1400,true)
 }finally{server.close()}
}
main().catch(e=>{console.error(e);process.exit(1)})
