const http=require('node:http'), fs=require('node:fs'),crypto=require('node:crypto')
const files=require('./assets')
const root=__dirname
let routePhase=0
function createGame(size,network,checkpoint=null){
 routePhase=(routePhase+31)%80
 return match(Math.random,checkpoint,process.env.PINEWATCH_DEV==='1',size,routePhase,network,true)
}
const match=require(root+'/game'),{diff,wireSnapshot,wireUpdate}=require(root+'/sync')
const zlib=require('node:zlib')
const rooms=new Map(),users=new Map()
const validRoom=name=>/^[A-Z0-9]{5}$/.test(name||'')
// A dropped player keeps their hero this long, so a reconnect or reload resumes the run.
const grace=30000
const resumes=(name,key)=>!!key&&users.get(key)?.name===name
// Room files are private server data, outside the static asset allowlist.
const path=require('node:path')
const saveDir=process.env.PINEWATCH_SAVE_DIR||path.resolve('.pinewatch-rooms')
const saveFile=name=>path.join(saveDir,name+'.json')
const writes=new Map()
function enqueue(name,task){
 const pending=(writes.get(name)||Promise.resolve()).then(task).catch(err=>{
  console.error('Room checkpoint failed',err.code||err.message)
  return false
 })
 writes.set(name,pending)
 pending.then(()=>{if(writes.get(name)===pending)writes.delete(name)})
 return pending
}
function saveRoom(room){
 const {game,name}=room
 if(!game.s.started||game.s.over)return Promise.resolve(false)
 const seats=Array.from(room.clients.values(),u=>[u.id,u.key])
 const json='{"seats":'+JSON.stringify(seats)+',"game":'+game.save()+'}'
 const file=saveFile(name)
 room.nextSave=Date.now()+30000
 return enqueue(name,async()=>{
  await fs.promises.mkdir(saveDir,{recursive:true,mode:0o700})
  await fs.promises.writeFile(file+'.tmp',json,{mode:0o600})
  await fs.promises.rename(file+'.tmp',file)
  room.savedAt=Date.now()
  return true
 })
}
function restoreRoom(name){
 if(rooms.has(name))return
 let data
 try{data=fs.readFileSync(saveFile(name),'utf8')}
 catch(err){if(err.code==='ENOENT')return;throw err}
 const {game:checkpoint,seats}=JSON.parse(data)
 const network={monitor}
 const game=createGame(checkpoint.state.width,network,JSON.stringify(checkpoint))
 const room={name,network,game,clients:new Map(),serial:++roomSerial,nextSave:Date.now()+30000}
 for(const [id,key] of seats){
  if(typeof key!=='string'||users.has(key)||room.clients.has(id)||!game.s.players.some(p=>p.id===id))throw Error('Invalid seat')
  room.clients.set(id,{name,room,key,id,link:null,gone:0,seq:0,actions:20})
 }
 if(room.clients.size!==game.s.players.length)throw Error('Incomplete seats')
 for(const u of room.clients.values())users.set(u.key,u)
 rooms.set(name,room)
}
function releaseRoom(room){
 for(const u of room.clients.values())users.delete(u.key)
 rooms.delete(room.name)
}
function spareSeat(room){
 return [...room.clients.values()].filter(u=>!u.link&&Date.now()-u.gone>grace).sort((a,b)=>a.gone-b.gone)[0]
}
const full=(name,key)=>!resumes(name,key)&&(rooms.get(name)?.clients.size||0)>=match.partySize&&!spareSeat(rooms.get(name))
// A connection supplies send(text), busy(), ping(), close() and a silence timeout in ms;
// SSE and WebSocket share everything else.
function join(name,link,key,size){
 const old=resumes(name,key)&&users.get(key)
 if(old){
  // A second tab with the same key takes over; the first is told not to reconnect and closes itself.
  if(old.link){const prev=old.link;prev.send('{"replaced":true}');setTimeout(prev.close,1000).unref()}
  // Retire the previous tab's POST credentials as well as its socket.
  if(old.link){
   users.delete(old.key)
   key=crypto.randomUUID()
   users.set(key,old)
  }
  Object.assign(old,{key,link,seen:Date.now(),sentState:null,queue:[]})
  old.room.game.input(old.id,{})
  old.room.game.connection(old.id,true)
  link.send(JSON.stringify({key,id:old.id,seq:Math.max(old.seq,old.nameSeq||0)}))
  return old
 }
 let room=rooms.get(name)
 if(!room){
  const network={monitor}
  room={name,nextSave:Date.now()+30000,game:createGame(size,network),network,clients:new Map(),serial:++roomSerial}
 }
 if(room.clients.size>=match.partySize){
  const expired=spareSeat(room)
  if(!expired)return null
  leave(expired)
 }
 rooms.set(name,room)
 const id=Array.from({length:match.partySize},(_,i)=>i+1).find(i=>!room.clients.has(i))
 key=crypto.randomUUID()
 const user={link,name,room,id,key,last:Date.now(),seen:Date.now(),seq:0,actions:20}
 room.clients.set(id,user);users.set(key,user);room.game.join(id)
 link.send(JSON.stringify({key,id}))
 return user
}
function detach(user,link){
 if(!user||user.link!==link)return
 user.link=null;user.sentState=null;user.gone=Date.now();user.queue=[]
 user.room.game.connection(user.id,false)
 if(![...user.room.clients.values()].some(c=>c.link))saveRoom(user.room)
}
function leave(user){
 if(!user||!users.delete(user.key))return
 const {room}=user
 room.clients.delete(user.id);room.game.leave(user.id)
 if(!room.clients.size)rooms.delete(user.name)
}
function receive(u,body){
 try{
  const data=JSON.parse(body)
  if(!data||typeof data!=='object')return false
  if(data.a==='Rename'){
   if(Number.isSafeInteger(data.seq)&&data.seq>(u.nameSeq||0)){
    u.nameSeq=data.seq
    u.room.game.input(u.id,data)
   }
  }else if(Number.isSafeInteger(data.seq)&&data.seq>u.seq){
   u.seq=data.seq;u.last=Date.now()
   // Each player earns one action per tick, banked up to 20, so spam cannot flood the game.
   if(data.a&&!data.reset){if(u.actions<1)delete data.a;else u.actions--}
   if(data.reset&&u.room.game.s.over){
    const old=u.room.game.s.players
    const g=u.room.game=createGame(u.room.game.s.width,u.room.network)
    u.room.last=null;u.room.finished=false;u.room.savedAt=0
    for(const c of u.room.clients.values()){
     c.queue=[];c.sentState=null
     g.join(c.id)
     if(!c.link)g.connection(c.id,false)
     g.input(c.id,{a:'Rename',name:old.find(p=>p.id===c.id)?.displayName})
    }
   }else{
    // One input per tick keeps the acknowledged input in step with the client's prediction.
    // A long backlog is applied at once so it never delays the hero by more than a few ticks.
    const queue=u.queue||=[]
    // A release supersedes pending movement samples, never discrete actions.
    if(!data.x&&!data.y&&!data.fire&&!data.e&&!data.r){
     while(queue.length&&!queue.at(-1).a&&!queue.at(-1).reset&&!queue.at(-1).start)queue.pop()
    }
    queue.push(data)
    while(queue.length>3)u.room.game.input(u.id,queue.shift())
   }
  }
  return true
 }catch{return false}
}
function host(req,res){
 const url=new URL(req.url,'http://localhost')
 if(url.pathname==='/healthz'){res.writeHead(200);res.end('ok');return}
 if(req.url==='/'){res.writeHead(302,{Location:'/index.html?server=1'});res.end();return}
 const end=(code,msg='')=>{res.writeHead(code);res.end(msg)}
 if(req.method==='POST'){
  const u=users.get(req.headers['x-player'])
  if(!u?.link)return end(403)
  if(url.pathname==='/save-room'){
   const room=u.room
   if(!room.game.s.started||room.game.s.over)return end(409)
   if(room.manual&&Date.now()-room.manual<3000)return end(429)
   room.manual=Date.now()
   saveRoom(room).then(ok=>end(ok?204:503))
   return
  }
  const source=u.link
  u.seen=Date.now()
  let body=''
  req.on('data',chunk=>{body+=chunk;if(body.length>4096)req.destroy()})
  req.on('end',()=>end(source!==u.link?403:receive(u,body)?204:400));return
 }
 if(url.pathname==='/events'){
  const name=url.searchParams.get('room'),key=url.searchParams.get('key')
  if(!validRoom(name))return end(400)
  try{restoreRoom(name)}catch{return end(503)}
  res.setHeader('Content-Type','text/event-stream')
  res.setHeader('Cache-Control','no-store, no-transform')
  res.setHeader('X-Accel-Buffering','no')
  if(full(name,key))return res.end('data: {"full":true}\n\n')
  let stream=res
  if(/\bgzip\b/.test(req.headers['accept-encoding']||'')){
   res.setHeader('Content-Encoding','gzip')
   stream=zlib.createGzip({level:1,flush:zlib.constants.Z_SYNC_FLUSH})
   stream.pipe(res)
   stream.on('error',()=>res.destroy())
  }
  // SSE clients only prove they are alive by posting input, which hidden tabs throttle hard.
  const link={
   // Counted before gzip, so the perf report overstates event-stream traffic.
   bytes:0,
   send:text=>{link.bytes+=Buffer.byteLength(text)+8;return stream.write('data: '+text+'\n\n')},
   busy:()=>res.writableNeedDrain||stream.writableNeedDrain,
   ping:()=>stream.write(':\n\n'),
   // End after queued writes flush; a dead peer that never acknowledges is cut off a second later.
   close:()=>{stream.end();setTimeout(()=>res.destroy(),1000).unref()},
   timeout:120000
  }
  const user=join(name,link,key,url.searchParams.get("size"))
  if(!user)return res.end('data: {"full":true}\n\n')
  res.on('close',()=>{
   if(stream!==res)stream.destroy()
   detach(user,link)
  })
  return
 }
 let file=url.pathname.slice(1)||'index.html'
 if(!files.includes(file))return end(404)
 const a=asset(file)
 res.setHeader('Content-Type',file.endsWith('mp3')?'audio/mpeg':file.endsWith('png')?'image/png':file.endsWith('js')?'text/javascript':'text/html')
 // Names are not versioned, so browsers revalidate every time and get a 304 when nothing changed.
 res.setHeader('Cache-Control','no-cache')
 res.setHeader('ETag',a.etag)
 if(a.gz)res.setHeader('Vary','Accept-Encoding')
 if(req.headers['if-none-match']===a.etag)return end(304)
 if(a.gz&&/\bgzip\b/.test(req.headers['accept-encoding']||'')){res.setHeader('Content-Encoding','gzip');return res.end(a.gz)}
 res.end(a.body)
}
// Files stay in memory so serving them never blocks the game tick; an edit on disk is picked up by mtime.
const assets=new Map()
function asset(file){
 const path=root+'/'+file,{mtimeMs}=fs.statSync(path)
 let a=assets.get(file)
 if(a?.mtimeMs!==mtimeMs){
  const body=fs.readFileSync(path)
  a={mtimeMs,body,gz:/\.(js|html)$/.test(file)?zlib.gzipSync(body):null,
   etag:'W/"'+crypto.createHash('sha1').update(body).digest('base64url').slice(0,16)+'"'}
  assets.set(file,a)
 }
 return a
}
files.forEach(asset)
function frame(opcode,payload,compressed=false){
 const n=payload.length,head=Buffer.alloc(n<126?2:n<65536?4:10)
 head[0]=0x80|(compressed?0x40:0)|opcode
 if(n<126)head[1]=n
 else if(n<65536){head[1]=126;head.writeUInt16BE(n,2)}
 else{head[1]=127;head.writeBigUInt64BE(BigInt(n),2)}
 return Buffer.concat([head,payload])
}
const tail=Buffer.from([0,0,255,255])
function upgrade(req,socket){
 const url=new URL(req.url,'http://localhost'),key=req.headers['sec-websocket-key'],name=url.searchParams.get('room'),player=url.searchParams.get('key')
 if(url.pathname!=='/ws'||!key||req.headers.upgrade?.toLowerCase()!=='websocket'||!validRoom(name)){
  socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');return
 }
 // Client messages are tiny, so they are inflated one at a time without shared context.
 const deflate=/permessage-deflate/.test(req.headers['sec-websocket-extensions']||'')
 socket.write(['HTTP/1.1 101 Switching Protocols','Upgrade: websocket','Connection: Upgrade',
  'Sec-WebSocket-Accept: '+crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64'),
  ...deflate?['Sec-WebSocket-Extensions: permessage-deflate; client_no_context_takeover']:[],'',''].join('\r\n'))
 socket.setNoDelay(true)
 socket.on('error',()=>socket.destroy())
 try{restoreRoom(name)}catch{socket.end(frame(1,Buffer.from('{"saveError":true}')));return}
 if(full(name,player)){socket.end(frame(1,Buffer.from('{"full":true}')));return}
 let zip,out=[],pending=0
 if(deflate){
  zip=zlib.createDeflateRaw({level:1})
  zip.on('data',chunk=>out.push(chunk))
  zip.on('error',()=>socket.destroy())
 }
 const send=text=>{
  if(!socket.writable)return
  if(!zip){const packet=frame(1,Buffer.from(text));link.bytes+=packet.length;return void socket.write(packet)}
  pending++
  zip.write(text)
  zip.flush(zlib.constants.Z_SYNC_FLUSH,()=>{
   pending--
   let body=Buffer.concat(out);out=[]
   if(body.length>=4&&body.subarray(-4).equals(tail))body=body.subarray(0,-4)
   if(!socket.writable)return
   const packet=frame(1,body,true)
   link.bytes+=packet.length
   socket.write(packet)
  })
 }
 // Compressed frames are written from flush callbacks, so a close waits behind them in the same queue.
 function close(){
  const bye=()=>{if(socket.writable)socket.end(frame(8,Buffer.alloc(0)));setTimeout(()=>socket.destroy(),1000).unref()}
  if(zip)zip.flush(zlib.constants.Z_SYNC_FLUSH,bye);else bye()
 }
 // Browsers answer pings on their own, even in hidden tabs, so silence means a dead link.
 const link={bytes:0,send,busy:()=>socket.writableNeedDrain||pending>2,ping:()=>socket.writable&&socket.write(frame(9,Buffer.alloc(0))),close,timeout:15000}
 const user=join(name,link,player,url.searchParams.get("size"))
 if(!user){socket.end(frame(1,Buffer.from('{"full":true}')));return}
 let buf=Buffer.alloc(0),parts=[],size=0,op=1,packed=false
 socket.on('data',chunk=>{
  if(user.link===link)user.seen=Date.now()
  buf=buf.length?Buffer.concat([buf,chunk]):chunk
  while(buf.length>=2){
   const fin=buf[0]&0x80,code=buf[0]&15
   let len=buf[1]&127,at=2
   if(len===126){if(buf.length<4)return;len=buf.readUInt16BE(2);at=4}
   else if(len===127){if(buf.length<10)return;len=Number(buf.readBigUInt64BE(2));at=10}
   if(!(buf[1]&0x80)||len>4096)return void socket.destroy()
   if(buf.length<at+4+len)return
   const mask=buf.subarray(at,at+4),data=Buffer.from(buf.subarray(at+4,at+4+len))
   for(let i=0;i<len;i++)data[i]^=mask[i&3]
   const rsv1=buf[0]&0x40
   buf=buf.subarray(at+4+len)
   if(code===8){socket.end(frame(8,Buffer.alloc(0)));return}
   if(code===9){if(socket.writable)socket.write(frame(10,data));continue}
   if(code>2)continue
   if(code){parts=[];size=0;op=code;packed=!!rsv1}
   parts.push(data);size+=len
   if(size>4096)return void socket.destroy()
   if(!fin)continue
   let message=Buffer.concat(parts);parts=[]
   if(op!==1)continue
   try{if(packed)message=zlib.inflateRawSync(Buffer.concat([message,tail]),{maxOutputLength:8192,finishFlush:zlib.constants.Z_SYNC_FLUSH})}
   catch{return void socket.destroy()}
   if(user.link===link)receive(user,message.toString())
  }
 })
 socket.on('close',()=>{zip?.destroy();detach(user,link)})
}
// Optional aggregate diagnostics. No player or room identifiers.
const monitor=process.env.PINEWATCH_PERF==='1',samples=[],stepSamples=[],syncSamples=[]
let roomSerial=0,beat=0,skips=0,lastStart,maxInterval=0
function recordRoom(room,stepMs,snapshotMs,syncMs,blocked){
 const metrics=room.metrics??={sim:[],routes:[],snapshot:[],sync:[],skips:0,rebuilds:0,bytes:0,linkTicks:0}
 const net=room.network
 metrics.sim.push(Math.max(0,stepMs-net.routeMs))
 metrics.routes.push(net.routeMs)
 metrics.snapshot.push(snapshotMs)
 metrics.sync.push(syncMs)
 metrics.skips+=blocked
 metrics.rebuilds+=net.rebuilds
 // Bytes written to sockets, including compressed frames finished since the last tick.
 for(const u of room.clients.values())if(u.link){metrics.bytes+=u.link.bytes;u.link.bytes=0;metrics.linkTicks++}
 if(metrics.sim.length<200)return
 const summary={room:room.serial,players:room.clients.size,width:room.game.s.width,rebuilds:metrics.rebuilds,skips:metrics.skips,
  outKbpsPerClient:metrics.linkTicks?+(metrics.bytes*8/(metrics.linkTicks*.05)/1000).toFixed(1):0}
 for(const k of ['sim','routes','snapshot','sync']){
  const sorted=metrics[k].sort((a,b)=>a-b)
  summary[k+'P95ms']=+sorted[189].toFixed(3)
  summary[k+'MaxMs']=+sorted[199].toFixed(3)
 }
 console.log('[Pinewatch] room',summary)
 room.metrics=null
}
setInterval(()=>{
 const started=monitor&&performance.now()
 const now=Date.now(),ping=++beat%40===0
 let stepCost=0,syncCost=0
 for(const room of rooms.values()){
  const {game,clients}=room
  for(const u of [...clients.values()]){
   if(u.link&&now-u.seen>u.link.timeout)u.link.close()
  }
  // Expire disconnected slots on wall time, but never simulate an empty room.
  // Backpressured links are still connected and must continue to advance.
  let connected=false
  for(const u of clients.values())if(u.link){connected=true;break}
  if(!connected){
   if(!writes.has(room.name)&&[...clients.values()].every(u=>now-u.gone>grace)){
    if(!game.s.started||game.s.over||room.savedAt>=Math.max(...Array.from(clients.values(),u=>u.gone)))releaseRoom(room)
    else if(now>=room.nextSave)saveRoom(room)
   }
   continue
  }
  for(let u of clients.values()){
   u.actions=Math.min(20,u.actions+1)
   if(u.queue?.length)game.input(u.id,u.queue.shift())
   else if(now-u.last>1000)game.input(u.id,{})
   else if(now-u.last>=350){
    // Walking is refreshed every 50 ms. Stop after seven missed samples
    // without canceling a held interaction or replaying its action.
    const hero=game.s.players.find(p=>p.id===u.id)
    if(hero?.input?.x||hero?.input?.y)hero.input={...hero.input,x:0,y:0}
   }
  }
  room.network.routeMs=room.network.rebuilds=0
  const stepStarted=monitor&&performance.now()
  game.step()
  if(game.s.over&&!room.finished){
   room.finished=true
   enqueue(room.name,()=>fs.promises.rm(saveFile(room.name),{force:true}))
  }else if(game.s.started&&!game.s.over&&now>=room.nextSave)saveRoom(room)
  const stepMs=monitor&&performance.now()-stepStarted
  if(monitor)stepCost+=stepMs
  // Clients reconcile predicted movement against the last input the server applied.
  for(const p of game.s.players)p.ack=p.input?.seq
  // Never let one congested socket block the room. If every client is
  // backed up, keep the previous baseline and skip publication entirely.
  const ready=[]
  let blocked=0
  for(const u of clients.values()){
   if(!u.link)continue
   if(ping)u.link.ping()
   if(u.link.busy()){if(monitor){skips++;blocked++}continue}
   ready.push(u)
  }
  if(!ready.length){if(monitor)recordRoom(room,stepMs,0,0,blocked);continue}
  const syncStarted=monitor&&performance.now()
  const prev=room.last,view=game.publicView(prev)
  const {state,patch}=prev?wireUpdate(prev,view):{state:wireSnapshot(view)}
  const snapshotMs=monitor&&performance.now()-syncStarted
  room.last=state
  // Clients share immutable snapshots. Serialize once per distinct baseline,
  // including when several clients resume after missing the same ticks.
  let fullPacket,delta,recovery
  for(const u of ready){
   const base=u.sentState
   let packet
   if(!base)packet=fullPacket??=JSON.stringify({s:state})
   else if(base===prev){
    if(patch!==undefined)packet=delta??=JSON.stringify({p:patch})
   }else{
    recovery??=new Map()
    if(!recovery.has(base)){
     const change=diff(base,state)
     recovery.set(base,change===undefined?null:JSON.stringify({p:change}))
    }
    packet=recovery.get(base)
   }
   if(packet)u.link.send(packet)
   u.sentState=state
  }
  if(monitor){
   const syncMs=performance.now()-syncStarted
   syncCost+=syncMs
   recordRoom(room,stepMs,snapshotMs,syncMs,blocked)
  }
 }
 if(monitor){
  const elapsed=performance.now()-started
  if(lastStart!==undefined)maxInterval=Math.max(maxInterval,started-lastStart)
  lastStart=started
  if(elapsed>50)console.warn('[Pinewatch] slow tick',{ms:+elapsed.toFixed(2),stepMs:+stepCost.toFixed(2),syncMs:+syncCost.toFixed(2)})
  samples.push(elapsed)
  stepSamples.push(stepCost);syncSamples.push(syncCost)
  if(samples.length===200){
   const p95=list=>{list.sort((a,b)=>a-b);return +list[189].toFixed(2)}
   console.log('[Pinewatch] ticks', {rooms:rooms.size,players:users.size,p95ms:p95(samples),maxMs:+samples[199].toFixed(2),maxIntervalMs:+maxInterval.toFixed(2),stepP95:p95(stepSamples),syncP95:p95(syncSamples),overBudget:samples.filter(ms=>ms>50).length,skips})
   samples.length=stepSamples.length=syncSamples.length=skips=maxInterval=0
  }
 }
},50).unref()
host.upgrade=upgrade
if(require.main===module){const port=Number(process.env.PORT)||8080;http.createServer(host).on('upgrade',upgrade).listen(port,()=>console.log('Pinewatch running at http://localhost:'+port))}
module.exports=host
