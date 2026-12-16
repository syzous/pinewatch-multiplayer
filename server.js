const http=require('node:http'), fs=require('node:fs'),crypto=require('node:crypto')
const match=require('./dist/game')
const zlib=require('node:zlib')
const rooms=new Map(),users=new Map()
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
  req.on('end',()=>{
   try{
    let data=JSON.parse(body)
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
       g.join(c.id)
       g.input(c.id,{a:'Rename',name:old.find(p=>p.id===c.id)?.displayName})
      }
     }else u.room.game.input(u.id,data)
    }
    end(204)
   }catch{end(400)}
  });return
 }
 if(url.pathname==='/events'){
  let name=url.searchParams.get('room')
  if(!/^[A-Z0-9]{5}$/.test(name||''))return end(400)
  let room=rooms.get(name)||{game:match(),clients:new Map()}
  res.setHeader('Content-Type','text/event-stream')
  res.setHeader('Cache-Control','no-store, no-transform')
  res.setHeader('X-Accel-Buffering','no')
  if(room.clients.size>=match.partySize)return res.end('data: {"full":true}\n\n')
  let stream=res
  if(/\bgzip\b/.test(req.headers['accept-encoding']||'')){
   res.setHeader('Content-Encoding','gzip')
   stream=zlib.createGzip({level:1,flush:zlib.constants.Z_SYNC_FLUSH})
   stream.pipe(res)
   stream.on('error',()=>res.destroy())
  }
  rooms.set(name,room)
  let id=Array.from({length:match.partySize},(_,i)=>i+1).find(i=>!room.clients.has(i)),key=crypto.randomUUID()
  let user={room,id,res,stream,last:Date.now(),seq:0}
  room.clients.set(id,user);users.set(key,user);room.game.join(id)
  stream.write('data: '+JSON.stringify({key,id})+'\n\n')
  res.on('close',()=>{
   if(stream!==res)stream.destroy()
   users.delete(key);room.clients.delete(id);room.game.leave(id)
   if(!room.clients.size)rooms.delete(name)
  })
  return
 }
 let file=url.pathname.slice(1)||'index.html'
 if(!['index.html','game.js','art.js','client.js','atlas.png','frontier.png','allies.png','monsters.png','royal.png','moon.png','moon-royal.png','night.js','meadow.mp3','nightfall.mp3'].includes(file))return end(404)
 res.setHeader('Content-Type',file.endsWith('mp3')?'audio/mpeg':file.endsWith('png')?'image/png':file.endsWith('js')?'text/javascript':'text/html')
 res.end(fs.readFileSync(__dirname+'/dist/'+file))
}
setInterval(()=>{
 for(let {game,clients} of rooms.values()){
  for(let u of clients.values())if(Date.now()-u.last>1000)game.input(u.id,{})
  game.step()
  let out='data: '+JSON.stringify(game.publicView(),(k,v)=>['input','path'].includes(k)?undefined:v)+'\n\n'
  for(const {res,stream} of clients.values())if(!res.writableNeedDrain&&!stream.writableNeedDrain)stream.write(out)
 }
},50).unref()
if(require.main===module){const port=Number(process.env.PORT)||8080;http.createServer(host).listen(port,()=>console.log('Pinewatch running at http://localhost:'+port))}
module.exports=host
