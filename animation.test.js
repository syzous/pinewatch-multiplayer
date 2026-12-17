const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const art=fs.readFileSync(require.resolve('./art.js'),'utf8')
const client=fs.readFileSync(require.resolve('./client.js'),'utf8')

test('stride follows distance and small corrections do not reverse facing',()=>{
 const pose=vm.runInNewContext(client.slice(client.indexOf('const poses=new Map()'),client.indexOf('// One small, smoothed mask'))+';pose',{
  room:true,online:true,guess:null,ahead:null,dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 })
 const unit={kind:'Guard',id:1,x:0,y:0}
 const v=pose(unit,0)
 unit.x=.1
 pose(unit,16)
 assert.equal(v.stride,.5)
 assert.equal(v.face,1)
 pose(unit,32)
 assert.equal(v.stride,.5)
 unit.x=.095
 pose(unit,48)
 assert.equal(v.face,1)
 unit.x=0
 pose(unit,64)
 assert.equal(v.face,-1)
 unit.x=12
 assert.equal(pose(unit,80).stride,0)
})

test('opposite feet advance on alternate half cycles and the torso stays centered',()=>{
 const draw=vm.runInNewContext(art.slice(art.indexOf('function drawFigure('),art.indexOf('function regimentArt('))+';drawFigure',{frontierFigures:{}})
 const sheet={texture:{},tiles:[[0,0,100,100]]}
 function frame(phase){
  const legs=[],images=[]
  const c={save(){},restore(){},translate(){},transform(a,b,x){legs.push(x)},drawImage(...args){images.push(args)}}
  assert.ok(draw(c,sheet,0,1,phase))
  assert.equal(images[0][5],-.5)
  return legs
 }
 assert.deepEqual(frame(0),[])
 const [left,right]=frame(Math.PI/2)
 assert.ok(left<0&&right>0)
 assert.deepEqual(frame(3*Math.PI/2),[right,left])
})

test('attack anticipates, reaches contact, and recovers between server ticks',()=>{
 const pose=vm.runInNewContext(art.slice(art.indexOf('function strikePose('),art.indexOf('function drawItem('))+';strikePose')
 assert.equal(pose(0),0)
 assert.ok(pose(1)<0&&pose(1.5)>0)
 assert.equal(pose(2),1)
 assert.ok(pose(3)>pose(3.5)&&pose(3.5)>pose(4))
 assert.equal(pose(7),0)
})
