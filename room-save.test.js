const test=require('node:test')
const assert=require('node:assert/strict')
const {EventEmitter}=require('node:events')
const fs=require('node:fs')
const path=require('node:path')

test('two defenders resume the same saved world after server restart',async t=>{
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'pw-room-'))
 process.env.PINEWATCH_SAVE_DIR=dir
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 let tick,host
 t.mock.method(global,'setInterval',fn=>{tick=fn;return {unref(){}}})
 function boot(){
  delete require.cache[require.resolve('./server')]
  host=require('./server')
 }
 function connect(key='',size=87){
  const res=Object.assign(new EventEmitter(),{
   setHeader(){},end(){},write(text){
    if(!text.startsWith('data: '))return
    const data=JSON.parse(text.slice(6))
    if(data.key){this.key=data.key;this.id=data.id}
    if(data.s)this.frame=data.s
   }
  })
  host({url:'/events?room=SAVE1&size='+size+'&key='+key,headers:{}},res)
  return res
 }
 function post(url,key,data){
  return new Promise(resolve=>{
   const req=Object.assign(new EventEmitter(),{method:'POST',url,headers:{'x-player':key}})
   host(req,{writeHead(status){resolve(status)},end(){}})
   if(data)req.emit('data',JSON.stringify(data))
   req.emit('end')
  })
 }
 boot()
 const a=connect('',257),b=connect()
 assert.equal(await post('/save-room','invalid'),403)
 assert.equal(await post('/input',a.key,{seq:1,x:1}),204)
 tick()
 assert.equal(await post('/save-room',b.key),204)
 const saved=JSON.parse(fs.readFileSync(path.join(dir,'SAVE1.json'))).game.state
 boot()
 const second=connect(b.key),first=connect(a.key)
 tick()
 assert.equal(first.id,a.id)
 assert.equal(second.id,b.id)
 assert.equal(first.frame.width,257)
 assert.equal(first.frame.players.length,2)
 assert.equal(first.frame.tick,saved.tick+1)
 assert.equal(first.frame.build.length,saved.build.length)
})
