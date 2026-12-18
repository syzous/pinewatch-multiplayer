const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const source=['game.js','survival.js'].map(f=>fs.readFileSync(require.resolve('./'+f),'utf8')).join('\n')
const {survivalMatch,survivalCampaign}=vm.runInNewContext(source+';({survivalMatch,survivalCampaign})')
test('play the six-day tutorial as one continuous match',()=>{
 const g=survivalMatch();g.join(1)
 const {s}=g,p=s.players[0],c=survivalCampaign(g,en=>en)
 const walk=(x,y)=>Object.assign(p,{x,y})
 const send=(a,extra)=>c.input({a,x:0,y:0,...extra})
 const tick=n=>{while(n--)c.tick()}
 for(let i=0;i<25;i++){
  const {action:a,site,index,build}=c.current
  if(build){
   walk(0,0)
   send(a,{x1:site.x+1,y1:site.y})
   tick(1)
   assert.equal(c.result,'')
   send(a,{x1:site.x,y1:site.y})
  }else switch(a){
   case 'Scout':walk(0,-3);break
   case 'Gather':walk(2,2);send(null,{e:true});break
   case 'Defense':
    walk(0,-4);tick(25);assert.ok(c.gate.hp<c.gate.max&&c.gate.hp>0);assert.ok(c.target.hp>0)
    send(null,{fire:true});break
   case 'Repair':assert.ok(c.gate.hp<c.gate.max);send(null,{r:true});break
   case 'Hire':send(a);break
   case 'Research':walk(0,1);send(a,{index});break
   case 'Upgrade':send(a,{target:s.build[0].id,level:1});break
   case 'ClaimMine':walk(site.x,site.y+1);send(a,{target:site.id});break
   case 'Move':c.assign();break
   case 'Escort':{
    tick(50);assert.equal(s.cart.travel,0)
    s.cart.hp=0;tick(1)
    assert.ok(s.cart.hp>0&&!c.result)
    const cart=s.cart
    for(let j=0;j<650&&s.cart;j++){walk(s.cart.x,s.cart.y);send(null,{fire:true});tick(1)}
    assert.equal(cart.stage,2);break
   }
   case 'AcceptOffer':send(a,{target:c.friend.id,offer:c.friend.offer.id});break
   case 'Drill':send(a,{target:s.build.find(b=>b.kind==='Barracks').id,soldier:s.units.find(u=>u.kind==='Guard').id,specialty:'Spearman'});break
   case 'Forge':send(a,{index,tier:1});break
   case 'Boss':walk(0,-4);if(!p.gun)send('Switch');send(null,{fire:true});break
  }
  tick(750)
  assert.ok(c.result,[a,c.status,p.note,s.tick,s.day,JSON.stringify(c.target)].join(' '))
  const time=s.tick;tick(30);assert.equal(s.tick,time)
  if(c.last)break
  c.next()
 }
 assert.ok(c.last&&c.result&&c.friend.allied&&s.day===6&&s.deliveries===1&&!s.over)
})
