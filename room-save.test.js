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
 function connect(key='',size=87,pick='ask'){
  const res=Object.assign(new EventEmitter(),{
   setHeader(){},end(text){if(text)this.write(text)},write(text){
    if(!text.startsWith('data: '))return
    const data=JSON.parse(text.slice(6))
    if(data.heroes)this.heroes=data.heroes
    if(data.key){this.code=data.recovery;this.key=data.key;this.id=data.id}
    if(data.s)this.frame=data.s
   }
  })
  host({url:'/events?room=SAVE1&size='+size+'&pick='+pick+'&key='+key,headers:{}},res)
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
 assert.equal(await post('/save-room',b.key),403)
 assert.equal(await post('/save-room',a.key),204)
 function api(action,code,file='',body=''){
  return new Promise(resolve=>{
   const req=Object.assign(require('node:stream').Readable.from([body]),{method:'POST',url:'/saves/'+action+'?room=SAVE1&file='+file,headers:{'x-recovery':code}})
   let status
   host(req,{setHeader(){},writeHead(n){status=n},end(text){resolve({status,text})}})
  })
 }
 assert.equal((await api('history',b.code)).status,403)
 assert.equal((await api('recover','wrong')).status,403)
 const [{file}]=JSON.parse((await api('history',a.code)).text)
 const other=JSON.parse(fs.readFileSync(path.join(dir,file)))
 other.seats[0][2]='different-owner'
 const foreign='SAVE1-private.backup.json'
 fs.writeFileSync(path.join(dir,foreign),JSON.stringify(other))
 assert.equal(JSON.parse((await api('history',a.code)).text).length,1)
 assert.equal((await api('restore',a.code,foreign)).status,403)
 assert.equal(JSON.parse((await api('summary',b.code)).text).size,257)
 const download=(await api('export',a.code,file)).text
 assert.ok(download.length>1000&&!download.includes(a.key))
 assert.equal((await api('import',b.code,'',download)).status,403)
 assert.equal((await api('import',a.code,'',download.slice(10))).status,400)
 for(const action of ['restore','import']){
  const result=await api(action,a.code,file,download)
  assert.equal(result.status,200)
  const fork=JSON.parse(result.text)
  assert.notEqual(fork.room,'SAVE1')
  const copy=JSON.parse(fs.readFileSync(path.join(dir,fork.room+'.json')))
  assert.equal(copy.seats[1][2],b.code)
  assert.notEqual(copy.seats[1][1],b.key)
 }
 const saved=JSON.parse(fs.readFileSync(path.join(dir,'SAVE1.json'))).game.state
 boot()
 const recovered=JSON.parse((await api('recover',b.code)).text)
 assert.equal(recovered.key,b.key)
 const second=connect(recovered.key),first=connect(a.key)
 tick()
 assert.equal(first.id,a.id)
 assert.equal(second.id,b.id)
 assert.equal(first.frame.width,257)
 assert.equal(first.frame.players.length,2)
 assert.equal(first.frame.tick,saved.tick+1)
 assert.equal(first.frame.build.length,saved.build.length)
 second.emit('close')
 const picker=connect()
 assert.deepEqual(picker.heroes.map(h=>h.busy),[true,false])
 assert.ok(picker.heroes.every(h=>!h.key&&!h.recovery))
 const winner=connect('',87,b.id),late=connect('',87,b.id)
 assert.equal(winner.id,b.id)
 assert.notEqual(winner.key,b.key)
 assert.ok(late.heroes.every(h=>h.busy))
 assert.equal(late.id,undefined)
 tick()
 assert.equal(winner.frame.players.length,2)
 assert.equal(connect('',87,'new').id,3)
})
