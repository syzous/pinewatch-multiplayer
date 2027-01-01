// A local stage clock and disposable actors. Never start a match or open a room.
const s={tick:0,heroLevel:50,build:[{id:3,kind:'Keep',x:1,y:0,hp:90,max:100,lv:7}],units:[],players:[]}
let subTick=0
;(()=>{
const el=id=>document.getElementById(id)
const vi=document.documentElement.lang==='vi'
const tr=(en,vn)=>vi?vn:en
const names=[tr('All','Tất cả'),tr('Heroes','Anh hùng'),tr('Troops','Quân lính'),tr('Enemies','Quân địch'),tr('Creatures','Sinh vật'),tr('Bosses','Trùm'),tr('Wild Lords','Chúa tể'),tr('Kingdoms','Vương quốc'),tr('Village','Làng')]
const actions={
 family:tr('Family','Gia đình'),idle:tr('Idle','Đứng yên'),run:tr('Run','Di chuyển'),attack:tr('Attack','Tấn công'),heal:tr('Heal','Trị thương'),
 slam:tr('Slam','Đập đất'),rocks:tr('Rockfall','Đá rơi'),barrage:tr('Barrage','Pháo kích'),
 spider:tr('Web trap','Bẫy tơ'),dragon:tr('Firestorm','Mưa lửa'),titan:tr('Earthquake','Động đất'),
 shadow:tr('Mirror army','Đội quân bóng tối'),warlord:tr('Summon goblins','Gọi yêu tinh'),lich:tr('Raise shades','Gọi hồn'),
 beam:tr('Beam','Tia sáng'),ring:tr('Ring','Vòng phép'),cross:tr('Solar cross','Thập tự lửa'),core:tr('Core','Bùng nổ'),
 eye:tr('Eye','Mắt bão'),rails:tr('Triple lanes','Ba luồng'),fan:tr('Fan','Hình quạt'),storm:tr('Storm','Sấm sét'),flower:tr('Petals','Cánh hoa'),
 hammer:tr('Repair','Sửa chữa'),axe:tr('Logging','Chặt cây'),pick:tr('Mining','Đào mỏ'),bucket:tr('Water','Lấy nước'),basket:tr('Harvest','Thu hoạch'),
 cast:tr('Skill','Kỹ năng'),dash:tr('Dash','Lướt'),rest:tr('Rest','Nghỉ ngơi'),graze:tr('Graze','Kiếm ăn')
}
const entries=[]
function add(group,name,actor,keys=[],labels={},desc='',basic='attack'){
 const moves=['idle','run',...(basic?[basic]:[]),...keys]
 entries.push({group,name,actor,desc,moves,labels:moves.map(k=>labels[k]||actions[k]||lordSkillNames[k]||lordMoves[k]?.[0]||k)})
}
heroClasses.forEach((job,profession)=>{
 const [melee,ranged]=heroWeapons[profession],path=paths[profession]
 add(1,job.name,{kind:'Hero',profession},['ranged','skill','tech','ult','dash','policy0','policy1','policy2'],
 {attack:melee,ranged,skill:'Z · '+job.skill,tech:'1 · '+path[2],ult:'2 · '+path[3],...Object.fromEntries(kingdomPowers.map(([name],i)=>['policy'+i,name]))},job.desc)
})
for(const kind of troopKinds)add(2,kind,{kind,owner:1},[],{},schools[kind],kind==='Healer'?'heal':'attack')
for(const [company,unit] of Object.entries(companies))add(2,unit.name,{kind:company==='Hawkeye Lodge'?'Archer':'Guard',owner:1,company},[],{},unit.desc)
for(const [specialty,unit] of Object.entries(specialties))add(2,specialty,{kind:unit.base,owner:1,specialty},specialty==='Engineer'?['hammer']:[],{},unit.desc,unit.heal?'heal':'attack')
for(const kind of ['Imp','Slime','Ogre','Flare'])add(3,kind,{kind,enemy:true})
warLeaders.forEach(([name,desc],command)=>add(3,name,{kind:'Ogre',enemy:true,captain:true,command,battery:command===4},[],{},desc))
for(const [flag,name] of Object.entries({bandit:'Bandit',shade:'Shade',mirror:'Shadow clone',wolf:'Wolf'}))add(3,name,{kind:'Imp',enemy:true,[flag]:true})
for(const [faction,[name,desc]] of Object.entries(factions))add(3,name,{kind:faction==='orc'?'Ogre':'Imp',enemy:true,faction},[],{},desc)
for(const [role,name] of Object.entries(raidRoles))if(role!=='supply')add(3,name,{kind:role==='breaker'?'Ogre':'Imp',enemy:true,role},[],{},'',role==='mender'?'heal':'attack')
wildKinds.forEach(([name,desc],species)=>add(4,name,{kind:'Imp',enemy:true,species},['cast'],{cast:desc.split(' · ')[0]},desc,null))
for(const beast of ['Ram','Spitter','Frost Moth'])add(4,beast,{kind:beast==='Ram'?'Ogre':'Imp',beast,enemy:true},['cast'],{cast:uiText(beast)+' · '+actions.cast},'',null)
for(const [boss,[name,desc]] of Object.entries(bosses)){
 const lord=wildLords.includes(boss)
 // Each entry opens on its actual signature. Shared siege tactics only
 // appear for night attackers, never for wildlife or shrine guardians.
 const spells=lord?[...lordGuideMoves[boss],...lordSpells[boss].filter((_,i)=>i!==1),lordFinish[boss],'rest','graze','family','retreat']:
 bossPatterns[boss]?.slice(1)||[...(boss==='bear'?[]:boss==='devourer'?['warlord','spider','dragon']:[boss]),'slam']
 const guardian=lord||shrineBosses.includes(boss)
 if(!guardian)spells.push('barrage')
 const special=bossSpecials[boss]
 add(lord?6:5,name,{kind:guardian?'Guardian':'King',boss,lord,enemy:true},['signature',...spells],{signature:tr(special[0],special[2])},desc)
}
for(const [faction,house] of Object.entries(courts)){
 add(7,house.name+' · '+raidRoles.supply,{house:faction,role:'supply'},[],{},house.folk,null)
 for(const [kind,role] of [['Guard',''],['Archer',''],['Imp','scout']])
  add(7,house.name+' · '+(role?raidRoles.scout:kind),{kind,camp:1,faction,role,enemy:true},[],{},house.folk)
}
add(8,'Villager',{kind:'Villager'},['hammer','axe','pick','bucket','basket'],{},'',null)
for(const kind of ['Deer','Hen','Rabbit'])add(8,kind,{kind,animal:true},[],{},'',null)

const canvas=el('stage'),ctx=canvas.getContext('2d'),scenery=document.createElement('canvas')
let current=entries[0],group=0,filtered=entries,move=4,clock=0,playing=!reduceNature.matches
const normalize=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d')
function button(text,fn,on){
 const b=document.createElement('button')
 b.textContent=text;b.onclick=fn;b.setAttribute('aria-pressed',on)
 return b
}
function actorArt(c,o,x,y,T,t,run=false){
 const motion={stride:t*.27,roll:t*.16,face:o.face||1,gait:1}
 if(o.role==='supply')return courtHall(c,{...o,travel:run?t*.08:0},x,y,T,t*50)
 if(o.captain)banner(c,x+.42*T,y,T,t*50,warLeaders[o.command][2])
 if(o.animal)drawWildlife(c,o,x,y,T,t*50,motion,run)
 else drawItem(c,o,x,y,T,t*50,run,motion)
 if(o.role&&o.role!=='artillery')raidInsignia(c,o,x,y,T,t*50)
}
const base={id:1,x:0,y:0,hp:100,max:100,face:1,angle:0,talents:[0,0,0,0,0,0]}
function roster(){
 const root=el('roster'),q=normalize(el('search').value.trim())
 filtered=entries.filter(e=>(!group||group===e.group)&&[e.name,...e.labels].some(w=>normalize(w+' '+uiText(w)).includes(q)))
 root.replaceChildren()
 if(!filtered.length){root.textContent=tr('No matches','Không tìm thấy');return}
 for(const item of filtered){
  const b=button(uiText(item.name),()=>choose(item),item===current)
  const icon=document.createElement('canvas');icon.width=176;icon.height=152
  actorArt(icon.getContext('2d'),{...base,...item.actor},88,121,item.actor.boss?49:83,0)
  b.prepend(icon);root.append(b)
 }
 if(!filtered.includes(current))choose(filtered[0])
}
function choose(item){
 current=item
 el('group').textContent=names[item.group]
 el('name').textContent=uiText(item.name)
 Array.from(el('roster').children).forEach((b,i)=>b.setAttribute('aria-pressed',filtered[i]===item))
 select(item.group===1?4:item.actor.boss?3:Math.min(2,item.moves.length-1))
}
function select(index){
 move=index;clock=0
 const key=current.moves[index],role=current.actor.profession
 const desc=key==='signature'?bossSpecials[current.actor.boss][vi?3:1]:lordMoves[key]?.[1]||(key.startsWith('policy')?kingdomPowers[+key.at(-1)][1]:['tech','ult'].includes(key)?paths[role][4]:current.desc)
 el('info').textContent=key==='signature'?desc:uiText(desc)
 el('actions').replaceChildren(...current.labels.map((name,i)=>button(uiText(name),()=>{el('auto').checked=false;select(i)},i===index)))
 render()
}
function step(d){
 if(!filtered.length)return
 choose(filtered[(filtered.indexOf(current)+d+filtered.length)%filtered.length])
 el('roster').querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest'})
}
names.forEach((label,i)=>{
 const b=button(label,()=>{
  group=i;el('search').value=''
  Array.from(el('categories').children).forEach(a=>a.setAttribute('aria-pressed',a===b))
  roster();el('roster').scrollTop=0
 },!i)
 const count=document.createElement('small');count.textContent=entries.filter(e=>!i||i===e.group).length;b.append(count)
 el('categories').append(b)
})
function label(id,text){el(id).title=text;el(id).setAttribute('aria-label',text)}
label('again',tr('Replay','Phát lại'));label('speed',tr('Speed','Tốc độ'));label('seek',tr('Timeline','Dòng thời gian'))
label('prev',tr('Previous','Trước'));label('next',tr('Next','Sau'))
el('search').placeholder=tr('Search characters or skills','Tìm nhân vật hoặc kỹ năng')
el('search').oninput=roster
el('cycle').textContent=tr('Cycle through actions','Tự động chuyển động tác')
el('prev').onclick=()=>step(-1);el('next').onclick=()=>step(1)
function playback(on){playing=on;el('play').textContent=on?tr('Ⅱ Pause','Ⅱ Dừng'):tr('▶ Play','▶ Phát')}
el('play').onclick=canvas.onclick=()=>playback(!playing)
el('again').onclick=()=>{clock=0;playback(true)}
el('seek').oninput=()=>{playback(false);clock=duration()*el('seek').value/1000;render()}
el('language').addEventListener('click',()=>location.reload())
document.addEventListener('keydown',e=>{
 if(e.target.matches('input,button,select'))return
 if(e.code==='Space'){e.preventDefault();playback(!playing)}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')step(e.key==='ArrowLeft'?-1:1)
})

// Cache the landscape independently of the animation timeline.
function landscape(w){
 const c=scenery.getContext('2d'),scale=scenery.height/360
 c.setTransform(scale,0,0,scale,0,0)
 const sky=c.createLinearGradient(0,0,0,360)
 for(const [p,color] of [[0,'#478c9f'],[.35,'#ffe5a2'],[.5,'#b0cb72'],[1,'#508762']])sky.addColorStop(p,color)
 c.fillStyle=sky;c.fillRect(0,0,w,360)
 oval(c,w*.69,74,41,41,'#fff6bc')
 for(let layer=0;layer<3;layer++){
  c.beginPath();c.moveTo(0,168)
  for(let i=0;i<=w+4;i+=4){
   const h=96+layer*26+Math.sin(i*.021+layer*4)*17+Math.sin(i*.053)*6
   c.lineTo(i,h)
   if(layer===2)c.lineTo(i+2,h-9-8*Math.cos(i*3))
  }
  c.lineTo(w,174);c.fillStyle=['#95b7a0','#5e9283','#386962'][layer];c.fill()
 }
 oval(c,w*.5,260,w,103,sky)
 oval(c,w*.5,251,w*.46,65,'#ded18c88')
 for(let i=0;i<180;i++){
  const x=w*(.5+.49*Math.sin(i*37.43)),y=179+((i*i*17.3+i*71.3)%180)
  for(const k of [-1,1])stroke(c,[[x,y],[x+3*k,y-3-i%4]],i%3?'#36663844':'#ffeaa572',1.5)
 }
 for(const side of [0,1]){
  const edge=side*w,dir=side?-1:1
  for(const [d,h,y] of [[112,100,187],[55,173,208],[0,239,233]])sprite(c,'Wood',edge+d*dir-h/2,y-h,h,h)
  sprite(c,'Silver',edge+65*dir-40,185,80,80)
  sprite(c,'Food',edge-68,220,136,136)
  sprite(c,'Food',edge+94*dir-48,293,96,96)
 }
}
const action=()=>current.moves[move]
const physical=()=>lordGuideMoves[current.actor.boss]?.includes(action())
const duration=()=>action()==='signature'?72:physical()?86:current.actor.boss||action()==='cast'?60:48
function render(){
 const ratio=Math.min(devicePixelRatio||1,2)
 const width=Math.round(canvas.clientWidth*ratio),height=Math.round(canvas.clientHeight*ratio)
 if(!width||!height)return
 const w=360*width/height
 if(scenery.width!==width||scenery.height!==height){
  canvas.width=scenery.width=width;canvas.height=scenery.height=height;landscape(w)
 }
 ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(scenery,0,0)
 ctx.save();ctx.scale(height/360,height/360)
 s.tick=Math.floor(clock);subTick=clock-s.tick
 demo({...base,...current.actor},action(),clock,w)
 ctx.restore()
 el('seek').value=1000*clock/duration()
 el('timecode').textContent=(clock/20).toFixed(2)+' / '+(duration()/20).toFixed(2)+'s'
}
// Cache the first collision for a stationary sparring partner. Scrubbing
// backward must restore the pre-hit pose without carrying over prior frames.
const examples=new Map()
function signatureDemo(o,t,w){
 const key=o.boss
 if(!examples.has(key)){
  const target={x:3,y:0}
  const m=signatureCast(o,target,'signature',5,o.lord?33:bossPatterns[key]?43:51)
  let hit=Infinity
  for(let i=m.start;i<=m.end;i+=.25){
   if(signatureFrame(m,i).some(b=>b.live&&dist(b,target)<b.r)){hit=Math.ceil(i);break}
  }
  examples.set(key,{m,hit,target})
 }
 const {m,hit,target}=examples.get(key),age=t-hit
 const T=Math.min(w/10,['forge','nova','vesper','sun'].includes(key)?39:54)
 const x=w/2-(key==='vesper'||key==='sun'?0:1.5*T),y=key==='forge'?247:197
 const shove=({spider:-1,tide:1,bear:1,caldera:1})[key]||0
 const X=x+T*(target.x+shove*Math.min(1,Math.max(0,age/5))),Y=y+T*target.y
 o.angle=m.a
 if(t>=m.start&&t<m.end)o.cast=m
 if(t>=m.end)o.spellImpact=m.end
 const victim={...base,id:2,kind:'Guard',owner:1,face:-1,angle:Math.PI}
 if(age>=0){
  victim.hp=55
  if(['spider','aurora','rimehart'].includes(key))victim.chilled=80
 }
 actorArt(ctx,victim,X,Y,T,t)
 if(o.cast)castEffect(ctx,o,x,y,T,t,w,360)
 actorArt(ctx,o,x,y,T,t)
 if(age>=0&&age<8){
  ctx.save()
  combatEffect(ctx,{style:signatureStyle(key),t:8-age,red:true},x,y-.3*T,X,Y-.3*T,T)
  ctx.restore()
 }
}
function demo(o,k,t,w){
 if(k==='signature')return signatureDemo(o,t,w)
 if(k==='family'||k==='retreat'){
  const index=wildLords.indexOf(o.boss),flee=k==='retreat'
  drawHabitat(ctx,{index,x:0,y:0,active:flee,alarmAt:5},w/2,207,64,t,false)
  actorArt(ctx,o,w/2+(flee?130-4*t:0),200,64,t,flee)
  return
 }
 const solo=['idle','run','rest','graze','egg','dash'].includes(k)||k.startsWith('policy')
 const hero=o.kind==='Hero',job=o.profession,spell=['skill','tech','ult'].indexOf(k)
 const work=['axe','pick','pick','bucket','basket'].indexOf(k)
 const pattern=o.boss&&!solo&&k!=='attack'&&!physical()
 const support=k==='heal'||spell>=0&&!!heroSupport[job]||o.species===7
 o.gun=k==='ranged'||spell>=0&&[1,2,3,6,7].includes(job)
 let style=attackStyle(o),hit=6+21*Math.floor((t-6)/21)
 let d=solo?0:k==='hammer'||work>=0?1.05:k==='attack'&&!['arrow','boulder','lightning'].includes(style)?o.boss?1.9:1.3:3
 if(physical()&&!solo)d=k==='club'?1.8:4
 const gunner=o.role==='artillery'||o.battery
 if(gunner&&!solo)d=3.5
 const fit={herd:40,boulder:50,shell:18,tide:21,rift:27,lotus:32,plumes:32,wings:32,spiral:32,crater:31,flower:38,ring:36,cross:34,fan:29,eye:40,drain:39,antlers:39,barrage:42}
 const T=Math.min(w/(d+2.9),fit[k]||(pattern||k==='cast'?54:physical()&&!solo?54:o.boss?82:solo?144:125))
 let x=(w-d*T)/2,y=k==='herd'?203:pattern||k==='cast'?181:248,X=x+d*T,Y=y
 if(['shell','tide','lotus','ring','drain'].includes(k)){x=w/2;X=x+d*T}
 if(['antlers','beam','glacier','rails','fan','iceRush'].includes(k)){x=w*.24;X=x+d*T}
 const target={x:d,y:0}
 let show=!solo,impact=true
 if(solo){
  if(k==='run')x+=w*.25*(t/48-.5)
  if(k==='dash'){
   const q=Math.min(1,Math.max(0,(t-12)/6))
   x+=w*.45*(q-.5)
   if(q>0&&q<1)for(let i=1;i<=3;i++){
    ctx.save();ctx.globalAlpha=.42/i;actorArt(ctx,o,x-i*34,y,T,t,true);ctx.restore()
   }
  }
  if(k==='rest')o.resting=true
  if(k==='graze')o.grazing=true
  if(k==='egg'&&t>8&&t<62)o.eggUntil=62
  if(k.startsWith('policy')&&t>=5&&t<25)kingdomBurst(ctx,+k.at(-1),x,y,T,(t-5)/20)
 }else if(work>=0||k==='hammer'){
  if(work>=0)o.job={state:'Gathering',k:work}
  else o.fix=3
  sprite(ctx,work>=0?goods[work]:'Wall',X-T*.5,y-T*.8,T,T)
  show=impact=false
 }else if(physical()){
  const m={kind:k,x:0,y:0,X:d,Y:0,a:0,start:3,go:23,end:k==='boulder'?50:77,feathers:[]}
  const q=Math.max(0,Math.min(1,(t-m.go)/(m.end-m.go)))
  if(t<m.end){
   o.motion=m
   if(k==='flight')for(let i=1;i<q*9;i++)m.feathers.push({x:i*.47,y:Math.sin(i*2)})
   lordActionArt(ctx,o,x,y,T)
   if(k==='boulder')airborneStone(ctx,m,x,y,T,t)
  }
  if(['charge','roll','flight'].includes(k)){
   o.x=d*(k==='flight'?q:Math.min(1,q*2));x+=o.x*T
   if(k==='roll'&&t>=77)o.unfoldUntil=89
  }
  if(k==='throw'){
   X=x+T*(1.4+q*(d-1.4));Y-=T*2.9*4*q*(1-q)
  }
  hit=k==='club'?26:k==='herd'?43:k==='jet'?23:k==='charge'||k==='roll'?48:m.end
  style=o.boss
 }else if(pattern||k==='cast'){
  if(k==='cast'){
   if(o.species!=null)wildSpell(o,target,5)
   else o.cast={...target,start:5,end:29,radius:1.45}
   style=support?'bloom':wildImpacts[o.species]||({Ram:'quake',Spitter:'venom','Frost Moth':'hail'})[o.beast]
  }else{
   let marks=patternMarks(o,target,[target],k)
   if(k==='iceRush')marks=Array.from({length:15},(_,i)=>({x:.3+i*.8,y:0,radius:.93}))
   if(k==='drain')marks=[{x:0,y:0,radius:d+1.15,inner:d-1.15}]
   if(k==='slam')marks=[{x:0,y:0,radius:2.7}]
   if(['quake','barrage','afterglow'].includes(k))marks=[-2.45,0,2.45].map(y=>({x:d,y,radius:1.4}))
   if(!marks.length)marks=[{...target,radius:1.65}]
   o.cast={start:5,end:35,marks,spell:k}
   style=o.lord?o.boss:guardianImpacts[o.boss]||'smash'
  }
  hit=o.cast.end
  if(['lich','shadow','warlord'].includes(k)){
   show=impact=false
   if(t>=hit)for(const face of [-1,1])actorArt(ctx,{...base,enemy:true,kind:'Imp',mirror:k==='shadow',shade:k==='lich'},X,Y+face*T*.75,T,t,true)
  }else if(t>=5&&t<hit){
   if(k==='slam')o.wind=hit
   if(['rocks','dragon','spider','titan'].includes(k)){o.rockfall=hit;o.spell=k}
   castEffect(ctx,o,x,y,T,t,w,360)
  }
  if(t<5||t>=hit)delete o.cast
  if(t>=hit)o.spellImpact=hit
 }else if(spell>=0){
  if(t>=5){o.castAt=5;o.castTier=spell;if(!spell)o.skillEnd=39}
  style=heroSupport[job]||(spell===2?finishers:techniques)[job]
  hit=!spell&&t>=26?26:9
 }else if(gunner){
  hit=42;style='smash'
  if(t<hit){
   o.rockfall=hit
   spellGround(ctx,X,Y,T,'#fc9458',t/hit)
   if(t>=18){
    const q=(t-18)/24
    oval(ctx,x+(X-x)*q,y-T*(1-q)*(1+4*q),.16*T,.16*T,'#482e36')
   }
  }
 }
 if(t>=hit&&hit>=0&&impact&&!solo&&spell<1)o.attack=hit
 const age=t-hit
 if(show){
  const friendly=!!o.enemy!==support
  const victim={...base,id:2,kind:friendly?'Guard':'Imp',enemy:!friendly,owner:friendly?1:0,face:-1,angle:Math.PI}
  actorArt(ctx,victim,X+(!support&&age>=0&&age<7?T*.12*Math.sin(age*.45):0),Y,T,t)
 }
 actorArt(ctx,o,x,y,T,t,k==='run'||k==='dash'||!!o.motion&&t>=23)
 if(!solo&&impact&&hit>=0&&age>=0&&age<(support?10:8)){
  ctx.save()
  combatEffect(ctx,{style,heal:support,t:(support?10:8)-age,red:o.enemy},x,y-.3*T,X,Y-.3*T,T)
  ctx.restore()
 }
}
window.addEventListener('load',()=>{
 sprite(el('crest').getContext('2d'),'Keep',0,0,116,116)
 const category=Number(new URLSearchParams(location.search).get('group'))||0
 ;(el('categories').children[category]||el('categories').firstChild).click()
 choose(current);playback(playing)
 new ResizeObserver(render).observe(canvas)
 let last=performance.now()
 function frame(now){
  if(playing){
   clock+=Math.max(0,Math.min(100,now-last))*Number(el('speed').value)/50
   if(clock>=duration()){
    clock=0
    if(el('auto').checked){
     const next=(move+1)%current.moves.length
     select(current.actor.boss&&(next===0||current.moves[next]==='barrage')?3:next)
    }
   }
   render()
  }
  last=now;requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
})
})()
