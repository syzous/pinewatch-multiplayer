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

test('every hero pose keeps the selected weapon at the glove, including after a switch',()=>{
 const calls=[]
 const actor=vm.runInNewContext(fs.readFileSync(require.resolve('./game.js'),'utf8')+
  '\n'+art.slice(art.indexOf('const actionSheet='),art.indexOf('function heroPortrait('))+
  ';actorWeapon=(_,style,tier)=>record(style,tier);actionActor',{
   Image:class {naturalWidth=1024},stroke(){},oval(){},record:(...args)=>calls.push(args)
  })
 let frame,grip
 const c={save(){},restore(){},rotate(){},translate(x,y){grip=[x,y]},
  drawImage(_,x,y,w,h,left,top,width,height){frame={x,y,left,top,width,height}}}
 for(let row=0;row<6;row++){
  const o={equipped:[2,3]}
  for(const [phase,age,col] of [[0,NaN,0],[1.6,NaN,1],[4.8,NaN,2],[1.6,2,3],[0,6,0]]){
   for(const [gun,bow,expected,tier] of [[false,3,'cut',2],[true,3,'arrow',3],[true,0,'shot',0]]){
    o.gun=gun;o.equipped[1]=bow
    assert.ok(actor(c,o,row,phase,age,0,0))
    assert.equal(frame.x,col*256+1)
    assert.equal(frame.y,row*256+1)
    assert.ok(grip[0]>frame.left+frame.width/2&&grip[0]<frame.left+frame.width)
    assert.ok(grip[1]>frame.top&&grip[1]<frame.top+frame.height)
    assert.deepEqual(calls.pop(),row<4?[expected,tier]:[row===4?'cut':'arrow',0])
   }
  }
 }
})
