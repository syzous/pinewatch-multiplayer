const test=require('node:test')
const assert=require('node:assert/strict')
const match=require('./game')
function setup(){
 let seed=151
 const game=match(()=>((seed=seed*16807%2147483647)/2147483647))
 game.join(1)
 const {s}=game
 game.configure(s.players[0],{patrols:0,waves:0,boss:0})
 game.input(1,{start:true})
 s.nodes=[];s.camps=[];s.units=s.units.filter(u=>!u.enemy)
 return game
}
function cart(s,x=4,y=0){
 const w={x,y,id:800,kind:'Freight',source:801,hp:165,max:165,route:[],cargo:[12,6],travel:0}
 s.freight.push(w)
 return w
}
test('road building is atomic, skips paved tiles and speeds up loaded carts',()=>{
 const {s,input,step}=setup()
 const road={a:'Road',x1:2,y1:0,x2:4,y2:0}
 input(1,{...road,x2:15})
 assert.equal(s.paths.length,0)
 input(1,road);input(1,road)
 assert.equal(s.paths.length,3)
 assert.equal(s.bag[0],94)
 assert.equal(s.ledger.buckets[0].spent[0],6)
 const w=cart(s)
 step()
 assert.ok(Math.abs(w.travel-.144)<.0001)
 assert.equal(s.bag[1],40)
 for(let i=0;i<50;i++)step()
 assert.equal(s.bag[1],52)
 assert.equal(s.bag[2],18)
 assert.deepEqual(s.ledger.buckets[0].income.slice(1,3),[12,6])
 assert.equal(s.ledger.delivered,1)
})
test('warehouse delivery uses the closer depot and retries when a wall opens',()=>{
 const {s,input,step}=setup()
 Object.assign(s.players[0],{x:2,y:-1})
 input(1,{a:'Warehouse',x1:2,y1:-1})
 const depot=s.build.at(-1)
 assert.equal(depot.kind,'Warehouse')
 const w=cart(s,4,-1)
 for(const [x1,y1] of [[3,-1],[5,-1],[4,-2],[4,0]])input(1,{a:'Wall',x1,y1})
 step()
 assert.equal(w.status,'Route blocked')
 input(1,{a:'Gate',x1:3,y1:-1})
 for(let i=0;i<45;i++)step()
 assert.equal(w.destination,depot.id)
 assert.equal(w.status,'On the move')
 for(let i=0;i<15;i++)step()
 assert.equal(s.ledger.delivered,1)
})
test('a broken bridge displaces a supply cart and invalidates its route',()=>{
 const {s,input,step}=setup(),land=match.landscape(s),hero=s.players[0]
 const span=land.rivers[0].rows[53]
 const bank={x:span.x-(span.vertical?span.half+1:0),y:span.y-(span.vertical?0:span.half+1)}
 Object.assign(hero,bank,{auto:false})
 input(1,{a:'Bridge',x1:span.x,y1:span.y})
 assert.equal(s.crossings.length,1)
 s.crossings[0].hp=1
 const w=cart(s,span.x,span.y)
 s.units.push({...bank,id:950,enemy:true,hp:100,cd:0,kind:'Imp'})
 step()
 assert.equal(s.crossings.length,0)
 assert.equal(w.route.length,0)
 assert.ok(!land.water.has(Math.round(w.x)+512*Math.round(w.y)))
 step()
 assert.ok(w.route.length||w.status==='Route blocked')
})
test('guards escort a cart, raiders destroy it, and cargo can be reclaimed only once',()=>{
 const {s,input,step}=setup(),w=cart(s,10,2),guard=s.units.find(o=>o.kind==='Guard')
 input(1,{a:'EscortCart',ids:[guard.id],target:w.id})
 assert.equal(guard.convoy,w.id)
 w.hp=1
 s.units.push({x:10.2,y:2,id:950,enemy:true,hp:100,cd:0,kind:'Imp',intercept:w.id})
 step()
 assert.equal(s.ledger.lost,1)
 assert.equal(guard.convoy,undefined)
 const crate=s.crates[0],recover=()=>input(1,{a:'RecoverCargo',target:crate.id})
 recover()
 assert.equal(s.crates.length,1)
 Object.assign(s.players[0],{x:crate.x,y:crate.y})
 s.bag[1]=98
 recover()
 assert.deepEqual(crate.cargo,[10,0])
 s.bag[1]=0
 recover();recover()
 assert.equal(s.crates.length,0)
 assert.equal(s.bag[1],10)
 assert.equal(s.bag[2],18)
})
test('cart routing favors a faster paved detour and retains the route after loading',()=>{
 const m=setup(),{s}=m
 const w=cart(s,13,0)
 s.paths=Array.from({length:14},(_,i)=>({x:i,y:-1}))
 // Cross the eastern gate, then take the faster lane on the inside.
 const loaded=match(Math.random,m.save())
 loaded.step()
 const route=loaded.s.freight.find(o=>o.id===w.id).route
 assert.ok(route.some(n=>n.y===-1))
 assert.ok(route.every(n=>!s.build.some(b=>b.x===n.x&&b.y===n.y&&b.kind==='Wall')))
 const copy=match(Math.random,loaded.save())
 assert.deepEqual(copy.s.freight[0].route,route)
})
test('a distant shipment can trigger an actual bandit ambush after day one',()=>{
 const m=setup(),s=m.s
 m.configure(s.players[0],{day:2,patrols:1})
 const w=cart(s,16,0)
 w.travel=4
 const loaded=match(()=>.1,m.save())
 loaded.step()
 assert.equal(loaded.s.units.filter(u=>u.intercept===w.id).length,2)
 assert.equal(loaded.s.freight[0].status,'Under attack')
})
test('kingdom dashboard reports delivered goods, spending and five-minute history',()=>{
 const fs=require('node:fs'),vm=require('node:vm')
 const read=name=>fs.readFileSync(require.resolve('./'+name),'utf8')
 const {s,input,step}=setup(),root={dataset:{}}
 const client=read('client.js')
 const draw=vm.runInNewContext(read('game.js')+'\n'+read('vi.js')+read('i18n.js')+
  client.slice(client.indexOf('function updateKingdom'),client.indexOf('function drawRoads'))+
  ';()=>{updateKingdom();return $("kingdom").innerHTML.split(/<[^>]*>/).map(uiText).join(" ")}',
  {s,panel:{open:true},$:()=>root,teamSoldiers:()=>[],villagerStatus:()=> 'Idle'})
 input(1,{a:'Road',x1:2,y1:0})
 cart(s,1,0)
 step()
 assert.match(draw(),/Tài nguyên chung/)
 assert.match(root.innerHTML,/Wood<\/td><td>98 \/ 160<\/td><td>0<\/td><td>2/)
 assert.match(root.innerHTML,/Gold<\/td><td>52 \/ 100<\/td><td>12/)
 for(let i=1;i<=11;i++){s.tick=i*600-1;step()}
 draw()
 assert.equal(s.ledger.history.length,10)
 assert.equal(s.ledger.history[0].tick,1200)
 assert.doesNotMatch(root.innerHTML,/Gold<\/td><td>52 \/ 100<\/td><td>12/)
})
