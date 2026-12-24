// A single local match. Advancing the story changes the clock, never the world.
function survivalMatch(){
 let seed=35
 return match(()=> (seed=seed*16807%2147483647)/2147483647)
}
function survivalCampaign(game,t){
 const {s}=game,p=s.players[0],keep=s.build[0]
 const gate=s.build.find(b=>b.kind==='Gate'&&b.y===-4&&b.x===0)
 const friend=s.camps.find(c=>c.peace&&c.trust===1)
 const mine=s.mines.find(m=>m.ore===1&&!m.guarded&&m.y<0&&dist(m,keep)<14)
 const tree={x:3,y:2,k:0,ready:0}
 s.nodes=s.nodes.filter(n=>dist(n,keep)>5)
 s.nodes.push(tree)
 s.camps=s.camps.filter(c=>dist(c,keep)>12)
 s.units=s.units.filter(u=>!u.enemy||dist(u,keep)>12)
 s.started=true;s.nextCaravan=Infinity;p.auto=false
 s.rules={waves:0,patrols:0,boss:0,enemyDamage:50,damage:100}
 s.bag=[30,15,15,25,30]
 const initialWorkers=villagers(s).length
 const building=k=>s.build.find(b=>b.kind===k&&!b.starter)
 const foe=()=>s.units.find(u=>u.trainingWave&&u.hp>0)
 function spawn(id,kind,y,hp,solo=false){
  s.units.push({id,kind,x:0,y,hp,max:hp,cd:0,enemy:true,trainingWave:true,practiceTarget:solo,
   ...(kind==='Ogre'?{role:'breaker'}:{})})
 }
 function wagon(){
  s.units=s.units.filter(u=>u.raider!==-46)
  s.cart={kind:'Wagon',id:-46,job:0,x:0,y:-14,hp:260,max:260,deadline:s.tick+2400,stage:0,travel:0,
   status:'Meet the wagon',route:Array.from({length:13},(_,i)=>({x:0,y:i-13}))}
 }
 const stages=[]
 function add(day,action,hint,done,outcome,options={}){
  stages.push({day,action,hint,done,outcome,...options})
 }
 function build(day,kind,x,y,hint,outcome){
  add(day,kind,hint,()=>building(kind),outcome,{site:{x,y},build:true,selector:'[data-kind="'+kind+'"]',phase:900})
 }
 add(1,'Scout',t('The central keep must survive. Walk north with W to inspect its gate.','Bảo vệ thành chính ở giữa. Giữ W đi lên để kiểm tra cổng Bắc.'),()=>dist(p,gate)<1.5,t('This gate guards the northern road.','Cổng này chặn địch trên đường phía Bắc.'),{site:gate})
 add(1,'Gather',t('Walk to the tree with WASD. Stand still and hold E for wood.','Dùng WASD tới cây. Đứng yên và giữ E lấy gỗ.'),()=>tree.ready>0,t('Wood pays for farms and defenses.','Dùng gỗ để xây trại và tháp.'),{site:tree})
 build(1,'Farm',-3,2,t('Feed your troops. Press B, choose Farm and click the marked tile.','Nuôi quân. Nhấn B, chọn Nông trại rồi nhấp ô vàng.'),t('The farm produces food every 20 seconds.','Trại sản xuất lương thực mỗi 20 giây.'))
 build(1,'Tower',2,-3,t('Walk north. B → Tower. Build beside the gate before dark.','Đi lên. B → Tháp. Xây cạnh cổng Bắc trước khi trời tối.'),t('Your tower will fire automatically tonight.','Tháp tự bắn khi địch đến đêm nay.'))
 add(1,'Defense',t('Defend the north gate. F switches weapons. Hold Space near the marked enemy. Only you can finish the brute.','Giữ cổng Bắc. F đổi vũ khí. Giữ phím cách gần địch. Chỉ bạn hạ được quỷ lớn.'),()=>!foe(),t('The road is clear. Inspect the gate at dawn.','Đã đẩy lùi địch. Kiểm tra cổng lúc bình minh.'),{
  phase:2100,enter(){s.guidedDefense=true;spawn(-101,'Ogre',-4.8,165,true);spawn(-102,'Imp',-8,65);spawn(-103,'Imp',-9,65)},focus:foe})
 add(2,'Repair',t('Walk beside the damaged north gate. Hold R to restore HP for free.','Đến sát cổng Bắc bị hỏng. Giữ R hồi máu miễn phí.'),()=>gate.hp===gate.max,t('North gate at full strength. No wood spent.','Cổng Bắc đầy máu. Không tốn gỗ.'),{site:gate})
 build(2,'Warehouse',-3,-2,t('B → Warehouse. Add beds for new villagers.','B → Nhà kho. Xây thêm chỗ ở cho dân.'),t('Two extra beds available.','Đã thêm hai chỗ ở.'))
 add(2,'Arrival',t('Watch the keep. Villagers arrive free every 20 seconds while beds are available.','Quan sát thành chính. Khi còn chỗ ở, cứ 20 giây sẽ có một dân làng miễn phí.'),()=>villagers(s).length>initialWorkers,t('Your workforce has grown.','Làng có thêm nhân công.'),{enter(){s.nextVillager=s.tick+80}})
 for(const index of [0,2])add(3,'Research',index?t('Near the keep, open U and research Hot meals. Two studies unlock Bronze.','Gần thành, mở U nghiên cứu Bữa ăn nóng. Hai nghiên cứu mở thời Đồ đồng.'):t('Return to the central keep. U → Stonework improves repairs.','Về gần thành chính. Mở U nghiên cứu kỹ thuật xây đá để sửa nhanh hơn.'),()=>s.studies.includes(index),index?t('Bronze Age reached. Mines and keep level 2 unlocked.','Đã vào thời Đồ đồng. Mở mỏ và thành cấp 2.'):t('Repairs now restore 45 HP instead of 30.','Mỗi lần sửa hồi 45 máu thay vì 30.'),{index,site:keep,selector:'#study'+index})
 add(3,'Upgrade',t('Click the keep and buy level 2 to unlock the smith.','Nhấp thành chính, nâng lên cấp 2 để mở lò rèn.'),()=>keep.lv>=2,t('Keep level 2. Blacksmith unlocked.','Thành cấp 2. Đã mở lò rèn.'),{site:keep,selector:'#upgradePreview button'})
 add(4,'ClaimMine',t('Leave through the north gate. Walk within 3 tiles of the mine and claim it.','Qua cổng Bắc. Đến cách mỏ tối đa 3 ô rồi chiếm mỏ.'),()=>building('Mine'),t('The silver mine belongs to you. It needs a worker.','Đã chiếm mỏ bạc. Cần cử người khai thác.'),{site:mine,selector:'#claimStatus'})
 add(4,'Move',t('Send a villager to the mine. Wait for the first ore shipment.','Cử dân tới mỏ. Chờ chuyến quặng đầu tiên.'),()=>building('Mine').lastOre?.[1],t('Silver extracted. A cart carries it home.','Đã khai thác bạc. Xe chở quặng về kho.'),{site:mine})
 add(5,'Escort',t('Stay within 3 tiles of the wagon all the way home. Hold Space against ambushes. R repairs it.','Theo sát xe trong 3 ô về thành. Giữ phím cách đánh quân phục kích. R sửa xe.'),()=>s.deliveries>0,t('Cargo delivered. Supplies and 25 XP earned.','Giao hàng thành công. Nhận vật tư và 25 XP.'),{enter:wagon,focus:()=>s.cart})
 const selector='[data-realm-target="'+friend.id+'"]'
 add(6,'AcceptOffer',t('O → Accept the friendly trade for 5 silver.','Mở O, dùng 5 bạc giao thương với nước thân thiện.'),()=>friend.traded===6,t('Trust gained. An alliance is available.','Tín nhiệm tăng. Có thể kết minh.'),{selector,enter(){friend.offer={id:-500,type:'RealmTrade',day:6}}})
 add(6,'AcceptOffer',t('O → Accept the alliance for 15 gold.','Mở O, trả 15 vàng để kết minh.'),()=>friend.allied,t('Your ally can send reinforcements.','Đồng minh có thể gửi viện binh.'),{selector})
 build(6,'Barracks',3,1,t('B → Barracks. Prepare specialist training.','B → Trại lính. Chuẩn bị huấn luyện chuyên binh.'),t('Specialist training unlocked.','Đã mở huấn luyện chuyên binh.'))
 add(6,'Drill',t('Open the army roster and train a guard as a spearman.','Mở quân số, huấn luyện lính gác thành lính giáo.'),()=>s.units.some(u=>u.specialty),t('Your specialist is ready.','Chuyên binh đã sẵn sàng.'),{selector:'#armyDetail .drill:not(:disabled)',phase:900})
 build(6,'Blacksmith',2,-1,t('B → Blacksmith. Prepare a ranged weapon.','B → Lò rèn. Chuẩn bị vũ khí tầm xa.'),t('Forge unlocked. Iron and leather supplied.','Có thể rèn đồ. Đã cấp sắt và da.'))
 add(6,'Forge',t('Open I and upgrade the ranged slot for the final battle.','Mở I và nâng ô đánh xa cho trận cuối.'),()=>worn(p,1),t('Ranged attack upgraded. F switches range.','Đã nâng đòn đánh xa. F đổi tầm đánh.'),{phase:900,index:1,selector:'button[data-item="Bow"]',enter(){s.materials=[5,5,0]}})
 add(6,'Boss',t('Meet the Bear King north of the gate. Use F for the bow, hold Space to shoot and C to dodge rocks.','Ra cổng Bắc gặp Vua Gấu. F đổi sang cung, giữ phím cách bắn và C né đá.'),()=>!foe(),t('Victory! Your kingdom survived six days.','Chiến thắng! Vương quốc đã trụ vững sáu ngày.'),{phase:2100,enter(){spawn(-105,'King',-8,480,true)},focus:foe})
 let index=-1,current,result='',report='',startedHP,startingWood,grant
 function next(){
  if(current&&(!result||index===stages.length-1))return
  current=stages[++index];result='';report=''
  game.input(1,{x:0,y:0})
  s.day=s.calendarDay=current.day;s.night=current.phase===2100
  s.origin=s.tick-((s.day-1)*3000+(current.phase||1))
  // Reserve building and research supplies even if a learner spent time exploring.
  const budget=current.build?costs[current.action]:({
   Research:studies[current.index]?.cost,Upgrade:upgradeCost(keep),
   Drill:specialties.Spearman.cost,AcceptOffer:friend.traded===6?[0,15]:[0,0,5]
  })[current.action]||[]
  const supplies=[]
  budget.forEach((n,i)=>{
   const added=n-s.bag[i]
   if(added>0){
    s.bag[i]+=added
    supplies.push('+'+added+' '+t(goods[i],['gỗ','vàng','bạc','nước','lương thực'][i]))
   }
  })
  grant=supplies.length?t('Training supplies ','Hỗ trợ tập luyện ')+supplies.join(' · '):''
  startingWood=s.bag[0]
  current.enter?.()
  startedHP=gate.hp
 }
 next()
 function input(d){
  if(result||s.over)return
  if(d.a&&d.a!==current.action&&!['Dash','Switch','Skill','Strike'].includes(d.a))return
  if(current.build&&d.a===current.action&&(d.x1!==current.site.x||d.y1!==current.site.y))return
  if(d.a==='Research'&&d.index!==current.index||d.a==='Forge'&&d.index!==1||d.a==='Upgrade'&&d.target!==keep.id||d.a==='AcceptOffer'&&d.target!==friend.id||d.a==='ClaimMine'&&d.target!==mine.id)return
  game.input(1,{...d,e:d.e&&current.action==='Gather',r:d.r&&['Repair','Escort'].includes(current.action)})
  if(s.research&&d.a==='Research')s.research.end=s.tick+20
  if(d.a==='Move'&&d.target!=null&&d.target===building('Mine')?.id)building('Mine').extractAt=s.tick+40
 }
 function tick(){
  if(result||s.over)return
  // Keep the chapter's time of day while the player reads or explores.
  s.origin++
  game.step()
  if(current.done()){
   result=current.outcome
   if(current.action==='Repair')s.guidedDefense=false
  }else if(current.action==='Escort'&&!s.cart){
   wagon();report=t('Wagon lost. Try again.','Mất xe. Hãy thử lại.')
  }
 }
 function assign(){
  const b=building('Mine'),worker=villagers(s).find(v=>!v.workSite&&!v.job)||villagers(s)[0]
  if(b&&worker)input({a:'Move',x:0,y:0,x1:b.x,y1:b.y,ids:[worker.id],target:b.id})
 }
 return {next,input,tick,assign,friend,gate,mine,get current(){return current},get result(){return result},
  get last(){return index===stages.length-1},get target(){return current.focus?.()||current.site},
  get status(){
   if(grant&&!result)return grant
   if(current.action==='Repair'||current.action==='Defense')return t('Gate','Cổng')+' '+startedHP+' → '+gate.hp+'/'+gate.max
   if(current.action==='Gather')return t('Wood','Gỗ')+' '+startingWood+' → '+s.bag[0]
   if(current.action==='Escort'&&s.cart)return (s.cart.stage?'':report)+' '+s.cart.hp+'/'+s.cart.max+' HP · '+Math.floor(s.cart.travel)+'/13'
   if(current.action==='Move')return t('Miners','Thợ mỏ')+' '+building('Mine').miners+' · '+t('Silver','Bạc')+' +'+(building('Mine').lastOre?.[1]||0)
   if(current.action==='Boss')return 'HP '+(foe()?.hp||0)+'/480'
   return ''
  }}
}

function startSurvival(){
 const t=lessonText,run=survivalCampaign(game,t)
 const card=document.createElement('aside'),pin=document.createElement('div')
 const {hand,point}=lessonPointer()
 document.body.classList.add('learning','survival')
 card.id='coach';card.translate=false;pin.id='lessonPin';pin.hidden=true
 card.innerHTML='<header><strong></strong></header><progress max="6"></progress><p></p><output></output><div></div>'
 document.body.append(card,pin)
 const buttons=card.lastChild
 function exit(){
  const url=new URL(location.href)
  url.searchParams.delete('tutorial');url.searchParams.delete('survival')
  location.assign(url)
 }
 const actions={
  Arrival:[t('Village','Làng'),economyView],
  Research:[t('Research','Nghiên cứu'),guildView],
  Upgrade:[t('Inspect keep','Xem thành'),()=>inspect(s.build[0])],
  ClaimMine:[t('Open mine','Mở mỏ'),()=>mineMenu(run.mine)],
  Move:[t('Send miner','Cử thợ mỏ'),run.assign],
  AcceptOffer:[t('Diplomacy','Ngoại giao'),openDiplomacy],
  Drill:[t('Army roster','Quân số'),()=>{selected.clear();militaryView()}],
  Forge:[t('Inventory','Túi đồ'),inventoryView]
 }
 let previous,primary,marked
 function draw(){
  const step=run.current,done=!!run.result,target=run.target
  const key=step.action+step.hint+done+s.over
  if(previous!==key){
   previous=key
   if(panel.open)panel.close()
   for(const name of ['Build','Auto','Squad','Skill','Repair','Gather']){
    $(name).classList.toggle('fieldLocked',!({Build:step.build,Repair:['Repair','Escort'].includes(step.action),Gather:step.action==='Gather'})[name])
   }
   place='';cancel()
   card.classList.toggle('lessonDone',done)
   const phase=step.phase===2100?t('Night','Đêm'):step.phase?t('Afternoon','Chiều'):t('Morning','Sáng')
   card.querySelector('strong').textContent=(done?'✓ ':'')+t('Survival','Sinh tồn')+' · '+phase+' '+step.day+'/6'
   card.querySelector('progress').value=step.day
   card.querySelector('p').textContent=s.over?t('Keep lost. Try again.','Thành thất thủ. Thử lại nhé.'):run.result||step.hint
   buttons.replaceChildren();primary=null
   const shortcut=step.build?[t('Build','Xây'),constructionMenu]:actions[step.action]
   if(s.over||done&&run.last)primary=lessonButton(buttons,t('Replay','Chơi lại'),()=>location.reload())
   else if(done)primary=lessonButton(buttons,t('Continue','Tiếp tục'),()=>{clear();run.next();draw()})
   else if(shortcut)primary=lessonButton(buttons,...shortcut)
   lessonButton(buttons,t('Exit','Thoát'),exit).className='exitLesson'
  }
  const range=target?dist(p,target):0
  let detail=run.status
  if(target&&!done&&range>1.5){
   const dx=target.x-p.x,dy=target.y-p.y
   const direction=[dy<-.7?'W':dy>.7?'S':'',dx<-.7?'A':dx>.7?'D':''].filter(Boolean).join(' + ')
   detail+=[detail?' · ':'',direction,' · ',range.toFixed(1),t(' tiles',' ô')].join('')
  }
  if(!done&&step.build&&(place||range>5))detail=range>5?t('Move within 5 tiles','Đến cách ô vàng tối đa 5 ô'):t('Click the gold tile','Nhấp ô vàng')
  card.querySelector('output').textContent=detail
  pin.hidden=done||!target||panel.open||s.over
  if(!pin.hidden)Object.assign(pin.style,{left:camX+target.x*T+'px',top:camY+target.y*T+'px',width:T+'px',height:T+'px'})
  if(primary&&!done&&!s.over)primary.disabled=step.build?range>5:step.action==='Research'?range>3||!!s.research:step.action==='ClaimMine'?range>3:step.action==='Move'&&villagers(s).some(v=>v.workSite===s.build.find(b=>b.kind==='Mine')?.id)
  let el=panel.open?(step.selector&&panel.querySelector(step.selector)):place&&!pin.hidden?pin:primary
  if(el?.id==='claimStatus')el=el.closest('button')
  if(marked!==el){
   marked?.removeAttribute('data-lesson');marked=el||null
   if(marked&&panel.open){marked.setAttribute('data-lesson','');marked.scrollIntoView({block:'nearest'})}
  }
  point(panel.open?panel:document.body,el)
 }
 return {
  catalog:kind=>run.current.build&&kind===run.current.action,
  objectAt(m){const o=run.target;if(o&&m.x===o.x&&m.y===o.y&&['ClaimMine','Upgrade'].includes(run.current.action))return o},
  input(d){
   run.input(d)
   if(panel.open&&d.a===run.current.action&&(run.current.done()||s.research))panel.close()
  },
  tick(){if(!panel.open&&!paused)run.tick();draw()}
 }
}
