// Fixed Day 37 investment, no rebuilding or player intervention during each night.
// Run with node horde-bench.js to compare defenses after calendar jumps.
const match=require('./game')
function run(day,towers){
 let seed=730
 const m=match(()=>((seed=seed*16807%2147483647)/2147483647),null,false,257,0,null,true,true)
 m.join(1)
 const {s}=m,p=s.players[0],keep=s.build[0]
 s.studies=[0,1,2,3,4,5];s.armory=[4,4,4];s.policy=0
 keep.lv=10;keep.hp=keep.max=2580
 s.bag=[3520,7000,1517,1440,2000]
 for(let x=-9;x<=9;x++)for(let y=-7;y<=7;y++){
  const wall=Math.abs(x)===9||Math.abs(y)===7
  const battery=towers&&((Math.abs(x)===8&&y%2===0)||(Math.abs(y)===6&&x%2===0))
  if(!wall&&!battery)continue
  p.x=x;p.y=y
  m.input(1,{a:wall?'Wall':'Tower',x1:x,y1:y})
 }
 p.x=0;p.y=2
 for(const b of s.build)if(b!==keep){b.lv=4;b.hp=b.max=600}
 const batteries=s.build.filter(b=>b.kind==='Tower').length
 for(let i=0;i<144;i++){
  const bow=i%3!==0
  s.units.push({id:40000+i,kind:bow?'Archer':'Guard',owner:1,lv:7,hp:300,max:300,
   company:bow?'Hawkeye Lodge':'Legion Hall',veteran:bow,x:i%15-7,y:Math.floor(i/15)-5,cd:0})
 }
 m.configure(p,{day,night:1,level:10,blade:6,Archers:4,Guards:4})
 p.rankLevel=50;p.gun=true
 let peak=0,ticks=0
 while(ticks<1200&&!s.over&&s.day===day){
  m.step();ticks++
  const active=s.units.filter(u=>u.enemy&&!u.camp&&!u.peace).length
  peak=Math.max(peak,active)
 }
 return {day,batteries,seconds:ticks/20,keep:keep.hp,soldiers:s.units.filter(u=>u.owner).length,peak,kills:s.kills}
}
// Exercise the exact solo URL startup instead of a synthetic defense.
function preview(spec){
 const [day,seed=730]=spec.split(':').map(Number)
 let roll=seed
 const math=Object.create(Math)
 math.random=()=>((roll=roll*16807%2147483647)/2147483647)
 const client=require('node:fs').readFileSync(require.resolve('./client'),'utf8')
 const startup=client.slice(0,client.indexOf('function saveSolo'))
 const game=require('node:vm').runInNewContext(startup+'\nopenMatch()',{
  match,Math:math,URLSearchParams,location:{search:'?server=1&siege=1&day='+day},
  room:null,tutorialMode:false,survivalMode:false,nightStart:false,siegeStart:true
 })
 const {s}=game,keep=s.build[0],buildings=s.build.length
 const army=s.units.filter(u=>u.owner&&!u.enemy&&!u.period)
 let ticks=0,peak=0
 s.started=true
 while(ticks<1200&&!s.over&&s.day===day){
  game.step();ticks++
  peak=Math.max(peak,s.units.filter(u=>u.enemy&&!u.peace&&!u.camp).length)
 }
 return {day,seed,seconds:ticks/20,keep:keep.hp,army:army.length,surviving:army.filter(u=>u.hp>0).length,
  destroyed:buildings-s.build.length,peak,kills:s.kills}
}
if(process.argv[2]==='--preview'){
 const cases=process.argv.slice(3)
 console.table((cases.length?cases:['20','37','50','100','1000']).map(preview))
}else console.table([37,100,1000].flatMap(day=>[run(day,false),run(day,true)]))
