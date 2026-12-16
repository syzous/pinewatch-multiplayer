const http=require('node:http'), fs=require('node:fs'),crypto=require('node:crypto')
const files=['index.html','game.js','sync.js','art.js','client.js','atlas.png','frontier.png','allies.png','monsters.png','royal.png','moon.png','moon-royal.png','night.js','meadow.mp3','nightfall.mp3']
// dist/ is gitignored, so hosts that deploy straight from git serve the repo root.
const root=files.every(f=>fs.existsSync(__dirname+'/dist/'+f))?__dirname+'/dist':__dirname
const match=require(root+'/game'),{diff}=require(root+'/sync')
const zlib=require('node:zlib')
// Positions need less precision than timers and rates, and coarser values change less often.
const wire=(k,v)=>['input','path'].includes(k)?undefined:typeof v==='number'&&!Number.isInteger(v)?(/^[xyXY]$/.test(k)?Math.round(v*100)/100:Math.round(v*1000)/1000):v
const rooms=new Map(),users=new Map()
const validRoom=name=>/^[A-Z0-9]{5}$/.test(name||'')
// A connection supplies send(text), busy() and ping(); SSE and WebSocket share everything else.
function join(name,link){
 const room=rooms.get(name)||{game:match(),clients:new Map()}
 if(room.clients.size>=match.partySize)return null
 rooms.set(name,room)
 const id=Array.from({length:match.partySize},(_,i)=>i+1).find(i=>!room.clients.has(i)),key=crypto.randomUUID()
 const user={...link,name,room,id,key,last:Date.now(),seq:0}
 room.clients.set(id,user);users.set(key,user);room.game.join(id)
 user.send(JSON.stringify({key,id}))
 return user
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
   if(data.reset&&u.room.game.s.over){
    const old=u.room.game.s.players
    const g=u.room.game=match()
    for(const c of u.room.clients.values()){
     c.queue=[]
     g.join(c.id)
     g.input(c.id,{a:'Rename',name:old.find(p=>p.id===c.id)?.displayName})
    }
   }else{
    // One input per tick keeps the acknowledged input in step with the client's prediction.
    // A long backlog is applied at once so it never delays the hero by more than a few ticks.
    const queue=u.queue||=[]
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
  if(!u)return end(403)
  let body=''
  req.on('data',chunk=>{body+=chunk;if(body.length>1024)req.destroy()})
  req.on('end',()=>end(receive(u,body)?204:400));return
 }
 if(url.pathname==='/events'){
  const name=url.searchParams.get('room')
  if(!validRoom(name))return end(400)
  res.setHeader('Content-Type','text/event-stream')
  res.setHeader('Cache-Control','no-store, no-transform')
  res.setHeader('X-Accel-Buffering','no')
  if((rooms.get(name)?.clients.size||0)>=match.partySize)return res.end('data: {"full":true}\n\n')
  let stream=res
  if(/\bgzip\b/.test(req.headers['accept-encoding']||'')){
   res.setHeader('Content-Encoding','gzip')
   stream=zlib.createGzip({level:1,flush:zlib.constants.Z_SYNC_FLUSH})
   stream.pipe(res)
   stream.on('error',()=>res.destroy())
  }
  const user=join(name,{
   send:text=>stream.write('data: '+text+'\n\n'),
   busy:()=>res.writableNeedDrain||stream.writableNeedDrain,
   ping:()=>stream.write(':\n\n')
  })
  res.on('close',()=>{
   if(stream!==res)stream.destroy()
   leave(user)
  })
  return
 }
 let file=url.pathname.slice(1)||'index.html'
 if(!files.includes(file))return end(404)
 res.setHeader('Content-Type',file.endsWith('mp3')?'audio/mpeg':file.endsWith('png')?'image/png':file.endsWith('js')?'text/javascript':'text/html')
 res.end(fs.readFileSync(root+'/'+file))
}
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
 const url=new URL(req.url,'http://localhost'),key=req.headers['sec-websocket-key'],name=url.searchParams.get('room')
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
 if((rooms.get(name)?.clients.size||0)>=match.partySize){socket.end(frame(1,Buffer.from('{"full":true}')));return}
 let zip,out=[],pending=0
 if(deflate){
  zip=zlib.createDeflateRaw({level:1})
  zip.on('data',chunk=>out.push(chunk))
  zip.on('error',()=>socket.destroy())
 }
 const send=text=>{
  if(!socket.writable)return
  if(!zip)return void socket.write(frame(1,Buffer.from(text)))
  pending++
  zip.write(text)
  zip.flush(zlib.constants.Z_SYNC_FLUSH,()=>{
   pending--
   let body=Buffer.concat(out);out=[]
   if(body.length>=4&&body.subarray(-4).equals(tail))body=body.subarray(0,-4)
   if(socket.writable)socket.write(frame(1,body,true))
  })
 }
 const user=join(name,{send,busy:()=>socket.writableNeedDrain||pending>2,ping:()=>socket.writable&&socket.write(frame(9,Buffer.alloc(0)))})
 let buf=Buffer.alloc(0),parts=[],size=0,op=1,packed=false
 socket.on('data',chunk=>{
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
   receive(user,message.toString())
  }
 })
 socket.on('close',()=>{zip?.destroy();leave(user)})
}
setInterval(()=>{
 for(const room of rooms.values()){
  const {game,clients}=room
  for(let u of clients.values()){
   if(u.queue?.length)game.input(u.id,u.queue.shift())
   else if(Date.now()-u.last>1000)game.input(u.id,{})
  }
  game.step()
  // Clients reconcile predicted movement against the last input the server applied.
  for(const p of game.s.players)p.ack=p.input?.seq
  const json=JSON.stringify(game.publicView(),wire),state=JSON.parse(json)
  const prev=room.last,change=prev&&diff(prev,state)
  room.last=state
  const delta=change===undefined?null:'{"p":'+JSON.stringify(change)+'}'
  room.idle=delta?0:(room.idle||0)+1
  for(const u of clients.values()){
   // A backed-up client skips deltas, then gets one delta from the last state it received.
   if(u.busy()){if(u.synced&&!u.behind)u.behind=prev;continue}
   if(!u.synced){u.send('{"s":'+json+'}');u.synced=true}
   else if(u.behind){
    const d=diff(u.behind,state)
    u.behind=null
    if(d!==undefined)u.send('{"p":'+JSON.stringify(d)+'}')
   }
   else if(delta)u.send(delta)
   else if(room.idle%300===0)u.ping()
  }
 }
},50).unref()
host.upgrade=upgrade
if(require.main===module){const port=Number(process.env.PORT)||8080;http.createServer(host).on('upgrade',upgrade).listen(port,()=>console.log('Pinewatch running at http://localhost:'+port))}
module.exports=host
