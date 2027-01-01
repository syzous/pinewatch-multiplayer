const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')

test('gallery can scrub every action independently without a match or invalid coordinates',()=>{
 // Exercise the same classic scripts as the standalone page, with a recording canvas.
 let depth=0,draws=0
 const context=new Proxy({
  save(){depth++},
  restore(){depth--}
 },{get(obj,key){
  return obj[key]||((...args)=>{
   for(const arg of args)if(typeof arg==='number')assert.ok(Number.isFinite(arg),key)
   draws++
   return context
  })
 }})
 const element=()=>({children:[],value:'',height:360,append(){},setAttribute(){},addEventListener(){},getContext:()=>context})
 const sandbox=vm.createContext({
  Image:class{naturalWidth=1024;naturalHeight=1024;complete=true;addEventListener(){}},
  document:{getElementById:element,createElement:element,documentElement:{},addEventListener(){}},
  window:element(),matchMedia:()=>({matches:false}),Path2D:class{},uiText:x=>x
 })
 for(const file of ['game','nature','night','art','gallery']){
  let code=fs.readFileSync(require.resolve('./'+file+'.js'),'utf8')
  if(file==='gallery')code=code.replace("window.addEventListener('load'",`
   window.entries=entries
   window.sample=(item,i,t)=>{
    current=item;move=i;s.tick=t
    demo({...base,...item.actor},action(),t,800)
   }
   window.addEventListener('load'`)
  vm.runInContext(code,sandbox,{filename:file+'.js'})
 }
 const {entries,sample}=sandbox.window
 assert.ok(entries.length>=100)
 for(const item of entries){
  assert.ok(item.name)
  for(const [index,key] of item.moves.entries()){
   const label=item.name+' '+key
   assert.ok(item.labels[index],label)
   for(const t of [0,10,25,35,47,6,30,55,75]){
    const before=draws
    sample(item,index,t)
    assert.equal(depth,0,label)
    assert.ok(draws>before,label)
   }
  }
 }
})

test('every boss has a distinct moving signature with a safe hold and a hittable aim point',()=>{
 const api=vm.runInNewContext(fs.readFileSync(require.resolve('./game.js'),'utf8')+
  ';({bosses,bossSpecials,signatureCast,signatureFrame,dist})')
 const paths=new Set()
 for(const boss of Object.keys(api.bosses)){
  assert.equal(api.bossSpecials[boss].length,4)
  const target={x:0,y:3}
  const cast=api.signatureCast({x:0,y:0,boss},target,'signature',0,40)
  const frames=Array.from({length:41},(_,t)=>api.signatureFrame(cast,t))
  assert.ok(frames.slice(0,17).every(parts=>parts.every(p=>!p.live)),boss)
  assert.ok(frames.some(parts=>parts.some(p=>p.live&&api.dist(p,target)<p.r)),boss)
  paths.add(JSON.stringify(frames.map(parts=>parts.map(p=>[p.x,p.y]))))
 }
 assert.equal(paths.size,Object.keys(api.bosses).length)
})
