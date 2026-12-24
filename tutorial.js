// Local practice only. The normal game owns command validation and rewards.
function lessonText(en,vi){return document.documentElement.lang==='vi'?vi:en}
function lessonButton(parent,text,click){
 const b=document.createElement('button')
 b.translate=false;b.type='button';b.textContent=text;b.onclick=click;parent.append(b)
 return b
}
function addTutorialButton(parent){
 const t=lessonText
 lessonButton(parent,t('Tutorial','Tập luyện'),()=>{
  show(t('Tutorial','Tập luyện'),'<div id="trainingModes" class="choices" translate="no"></div>')
  const choices=$('trainingModes')
  const url=new URL(location.pathname,location.origin)
  if(online)url.searchParams.set('server','1')
  url.searchParams.set('tutorial','1')
  lessonButton(choices,t('Survival campaign · 6 days in one world','Chiến dịch sinh tồn · 6 ngày trong cùng một thế giới'),()=>{
   url.searchParams.set('survival','1')
   location.assign(url)
  })
  lessonButton(choices,t('Free practice · Choose from 50 lessons','Tập luyện tự do · Chọn trong 50 bài'),()=>location.assign(url))
  lessonButton(choices,t('Back','Quay lại'),()=>paused?pauseMenu():setupLessons())
 }).id='learn'
}
function setupLessons(){
 if(tutorialMode){
  if(survivalMode){coach=startSurvival();return}
  const lessons=lessonPlan(game),start=Number(params.get('lesson'))-1
  const profession=Number(params.get('class'))
  coach=startLessons(lessons,Number.isInteger(start)&&lessons[start]?start:0,[1,2,3].includes(profession)?profession:1)
  return
 }
 if(saveEnabled&&!restored){
  show('Pinewatch',worldBrief()+'<div id=startDefense translate=no></div><div id=startChoices class=choices></div>')
  $('startDefense').append(icon('Keep',2),lessonText('Defend your keep in a live match with optional tips. Practice has its own supplies and never changes your save.','Bảo vệ thành trong trận thật với gợi ý khi cần. Chế độ tập luyện có tài nguyên riêng và không ảnh hưởng bản lưu.'))
  lessonButton($('startChoices'),lessonText('Play solo','Chơi đơn'),resumeSolo).id='startSolo'
  addTutorialButton($('startChoices'))
  if(online)lessonButton($('startChoices'),lessonText('Multiplayer','Chơi cùng bạn'),()=>{panel.close();$('party').click()})
 }
}
function lessonPlan(game){
 const {s}=game,p=s.players[0],keep=s.build[0]
 const home=()=>{p.x=0;p.y=2;delete p.dash;p.auto=false}
 const building=kind=>s.build.find(b=>b.kind===kind)
 const lessons=[]
 function task(title,viTitle,en,vi,goal,options={}){
  lessons.push({title:[title,viTitle],body:[en,vi],goal,...options})
 }
 function build(kind,name,viName,en,vi,x,y){
  task(name,viName,en,vi,()=>s.build.some(b=>b.kind===kind&&b.x===x&&b.y===y),{action:kind,menu:'Build',target:'#actions [data-kind="'+kind+'"]',site:{x,y},build:kind})
 }
 function review(title,viTitle,en,vi,menu,target){
  task(title,viTitle,en,vi,null,{menu,target,review:true})
 }
 function study(index,name,viName,en,vi){
  task(name,viName,en,vi,()=>s.studies.includes(index),{menu:'guild',target:'#study'+index,action:'Research',index,run:()=>!!s.research})
 }
 s.rules={waves:0,boss:0,patrols:0,damage:100,enemyDamage:0,gather:12,daySeconds:3600}
 s.nextCaravan=Infinity
 home()
 // Keep resource and placement exercises reproducible across world seeds.
 s.nodes=s.nodes.filter(n=>Math.max(Math.abs(n.x),Math.abs(n.y))>5)
 s.bag=[80,95,35,30,30];s.materials=[40,40,40]
 const tree={x:1,y:4,k:0,ready:0}
 s.nodes.push(tree)
 let walked=0,turned=false,firstDirection
 task('Protect the keep','Bảo vệ thành chính','Hold W, A, S or D to walk 4 tiles in total. Change direction at least once. Protect the central keep to stay in the game.','Giữ W, A, S hoặc D để đi tổng cộng 4 ô. Đổi hướng ít nhất một lần. Hãy bảo vệ thành chính để không thua trận.',()=>walked>=4&&turned,{
  move:true,
  afterStep(x,y){
   const dx=p.x-x,dy=p.y-y,distance=Math.hypot(dx,dy)
   if(distance<.001)return
   walked+=distance
   firstDirection??={x:dx/distance,y:dy/distance}
   if((dx*firstDirection.x+dy*firstDirection.y)/distance<.9)turned=true
  },
  progress(){return [Math.min(4,Math.floor(walked*10)/10),turned]}
 })
 task('Harvest wood','Thu thập gỗ','Stand beside the marked tree. Hold E or the highlighted button until wood enters storage.','Đứng cạnh cây được đánh dấu. Giữ E hoặc nút sáng đến khi nhận được gỗ.',()=>s.bag[0]>80,{button:'Gather',site:tree,enter:home,run:()=>p.input.e})
 task('Repair the keep','Sửa thành chính','A practice raid removed 150 HP. If the keep reaches zero, you lose. Walk within 2 tiles, then hold R to restore 30 HP per repair without wood.','Đợt tập kích giả định khiến thành mất 150 máu. Thành hết máu là thua. Đi tới cách thành tối đa 2 ô, rồi giữ R để hồi 30 máu mỗi lần mà không tốn gỗ.',()=>keep.hp===keep.max,{button:'Repair',site:keep,enter(){keep.hp=keep.max-150},run:()=>p.input.r})
 task('Dodge danger','Né đòn','Press C or click Dash to escape a marked attack. Add a movement key to choose direction.','Nhấn C hoặc nút Lướt để né vùng nguy hiểm. Giữ thêm phím di chuyển để chọn hướng.',()=>p.dash&&s.tick>=p.dash.end,{button:'Dash',action:'Dash',run:()=>!!p.dash})
 task('Fight at range','Đánh tầm xa','Press F to use your class’s ranged attack.','Nhấn F để chuyển sang đòn đánh xa của lớp tướng.',()=>p.gun,{button:'Sword',action:'Switch',enter:home})
 const foe={kind:'Imp',practiceTarget:true,enemy:true,id:-44,x:3,y:2,hp:100,max:100,cd:100,frozenUntil:10000}
 task('Defeat the raider','Hạ kẻ đột kích','Hold Space or click the imp repeatedly. Try Z to use your skill. In a real fight, move out of enemy attacks.','Giữ phím cách hoặc nhấp quái nhiều lần. Thử Z để dùng kỹ năng. Khi chiến đấu hãy di chuyển để né đòn.',()=>!foe.hp,{action:'Strike',site:foe,enter(){home();foe.max=foe.hp=5*heroPower(p,s);s.units.push(foe)},run:()=>p.swing||p.input.fire||skillActive(p,s.tick)})
 task('Auto mode','Chế độ tự động','Press T. Auto attacks nearby enemies and gathers resources while you stand still in safety.','Nhấn T. Tướng tự đánh kẻ địch gần đó và thu thập tài nguyên khi đứng yên ở nơi an toàn.',()=>p.auto,{button:'Auto',action:'Auto'})
 task('Choose a class','Chọn lớp tướng','Open H and choose another class. Change near the keep when skills are ready. Classes share forged gear.','Mở H và chọn lớp khác. Đổi lớp gần thành khi kỹ năng đã hồi. Các lớp dùng chung trang bị.',()=>p.profession!==0,{menu:'life',target:'#classes button:not(:disabled)',action:'Profession',enter(){p.auto=false;p.skillEnd=p.skillAt=0}})
 // Let two full seconds of combat play out before freezing the result.
 const drill={elapsed:0,shots:0,targets:[]}
 task('Class ability','Kỹ năng lớp','','',()=>drill.elapsed>=40,{
  button:'Skill',action:'Skill',drill,
  enter(){
   home()
   p.gun=true;p.cd=0
   const heal=p.profession===2,rapid=p.profession===1
   if(heal){
    const guard=s.units.find(isSoldier)
    Object.assign(guard,{x:2,y:2,hp:Math.max(1,guard.max-36)})
    drill.subject=guard
   }else{
    for(let i=0;i<(rapid?1:3);i++){
     const enemy={...foe,id:-80-i,x:3,y:2-i,hp:500,max:500,cd:200}
     drill.targets.push(enemy)
     s.units.push(enemy)
    }
    drill.subject=drill.targets[0]
   }
   this.site=drill.subject
   this.body=heal?['Press Z beside the wounded guard. Watch their health rise with each healing pulse.','Nhấn Z cạnh lính gác bị thương. Quan sát máu của lính tăng sau mỗi nhịp hồi phục.']:
    rapid?['Press Z. Your hero will fire at the training imp for two seconds. Watch the shot counter and its HP.','Nhấn Z. Tướng sẽ tự bắn quái tập luyện trong 2 giây. Quan sát số phát bắn và máu quái.']:
    ['Press Z near the three imps. Watch lightning jump between them.','Đứng gần ba quái và nhấn Z. Quan sát tia sét truyền từ mục tiêu này sang mục tiêu khác.']
  },
  run:()=>skillActive(p,s.tick),
  beforeStep(){if(p.profession===1)p.auto=true},
  afterStep(){
   drill.elapsed++
   if(p.profession===1&&p.attack===s.tick)drill.shots++
   if(drill.elapsed===40)p.auto=false
  }
 })
 const initialBlade=p.blade
 task('Upgrade damage','Tăng sát thương','Open H and buy the damage upgrade. Kills, caches and deliveries also earn shared XP.','Mở H và mua nâng cấp sát thương. Diệt địch, mở rương và hộ tống xe giúp cả đội nhận kinh nghiệm.',()=>p.blade>initialBlade,{menu:'life',target:'#actions button:nth-child(2)',action:'Blade',enter(){
  s.units=s.units.filter(u=>!drill.targets.includes(u))
  p.auto=false;p.skillEnd=p.skillAt=0;p.cd=0
 }})
 build('Farm','Food production','Sản xuất thức ăn','B → Farm. Click the gold square. Troops consume food every 30 seconds.','B → Nông trại. Nhấp ô vàng. Quân lính tiêu thụ thức ăn mỗi 30 giây.',-3,2)
 build('Tower','Defend a gate','Phòng thủ cổng','B → Tower. Place it on the gold square. Towers shoot automatically. Use walls to channel attackers.','B → Tháp. Đặt vào ô vàng. Tháp tự bắn. Dùng tường để dẫn địch vào tầm bắn.',3,2)
 build('Warehouse','Storage and housing','Kho và chỗ ở','B → Warehouse. Each level adds two beds and increases storage limits.','B → Kho. Mỗi cấp tăng sức chứa và thêm hai chỗ ở.',-2,-1)
 const initialWorkers=villagers(s).length
 task('Villagers arrive automatically','Dân làng tự đến','The keep welcomes a free villager every 20 seconds while beds are available. Watch the first arrival in 4 seconds here.','Khi còn chỗ ở, cứ 20 giây thành chính tự đón một dân làng miễn phí. Trong bài này, hãy chờ 4 giây.',()=>villagers(s).length>initialWorkers,{action:'Arrival',enter(){s.nextVillager=s.tick+80},run:()=>true})
 task('Give a job','Phân công','Open L. Use the first job list to assign a villager to gold. Recall workers before a raid.','Mở L. Trong danh sách việc đầu tiên, chọn vàng cho dân làng. Gọi dân về trước đợt tấn công.',()=>villagers(s)[0]?.job?.k===1,{menu:'economyBtn',target:'#assignments select',action:'Assign'})
 study(0,'Research','Nghiên cứu','Open U near the keep. Research Stonework for stronger repairs. Practice research takes one second.','Mở U gần thành. Nghiên cứu kỹ thuật xây đá để sửa nhiều máu hơn. Trong bài tập chỉ mất một giây.')
 study(2,'Reach Bronze','Lên thời Đồ đồng','Open U and research Hot meals. Each pair of completed studies advances the age and unlocks upgrades.','Mở U và nghiên cứu bữa ăn nóng. Mỗi hai nghiên cứu hoàn tất giúp lên thời và mở khóa nâng cấp.')
 task('Upgrade your keep','Nâng cấp thành','Click the central keep, compare both columns, then buy level 2. Costs vary by building and level.','Nhấp thành chính, so sánh hai cột rồi mua cấp 2. Chi phí tùy công trình và cấp.',()=>keep.lv>=2,{site:keep,target:'#upgradePreview button',action:'Upgrade',id:keep.id})
 build('Blacksmith','Crafting','Rèn trang bị','B → Blacksmith. Place it on the gold square to unlock equipment and army gear.','B → Lò rèn. Đặt vào ô vàng để mở trang bị cho tướng và quân lính.',2,-1)
 task('Upgrade ranged attacks','Nâng đòn đánh xa','Press I or click the guide shortcut. Upgrade ranged attacks using iron and leather. It equips automatically. Use F to switch.','Nhấn I hoặc mở túi từ hướng dẫn. Dùng sắt và da để nâng ô thứ hai. Nhấn F để đổi tầm đánh.',()=>!!worn(p,1),{open:()=>inventoryView(),target:'button[data-item="Bow"]',action:'Forge',index:1})
 const deposit={id:-45,kind:'Deposit',x:-4,y:-2,ore:1}
 task('Claim the silver mine','Chiếm mỏ bạc','Walk within 3 tiles with WASD or use Walk to mine. Click the mine or Open mine, then claim it for free.','Dùng WASD hoặc chọn Đi tới mỏ để đến cách mỏ tối đa 3 ô. Nhấp mỏ hoặc Mở mỏ, rồi chọn Chiếm mỏ miễn phí.',()=>!!building('Mine')?.lastOre?.[1],{
  mine:()=>building('Mine'),
  staffed(){return !!this.mine()&&villagers(s).some(v=>v.workSite===this.mine().id)},
  assign(){
   const b=this.mine(),workers=villagers(s),v=workers.find(u=>!u.job&&!u.workSite)||workers[0]
   if(!v||!b||this.staffed())return
   game.input(1,{a:'Move',x:0,y:0,x1:b.x,y1:b.y,ids:[v.id],target:b.id})
   b.extractAt=s.tick+12
  },
  run(){return this.staffed()},
  site:deposit,action:'ClaimMine',target:'#actions button:has(#claimStatus)',enter(){home();s.mines.push(deposit)}
 })
 build('Barracks','Train soldiers','Huấn luyện quân','B → Barracks. Place it on the gold square. It trains guards. Lodges train archers and chapels train healers.','B → Trại lính. Đặt vào ô vàng để huấn luyện lính gác. Nhà cung thủ và nhà nguyện huấn luyện cung thủ và người chữa trị.',-3,0)
 task('Lead your squad','Chỉ huy đội quân','Open Q and choose Wedge. Drag to select soldiers and right-click to order them. The roster lists specialists and promotions.','Mở Q và chọn đội hình mũi nhọn. Kéo để chọn lính, nhấp phải để ra lệnh. Xem quân số để biết binh chủng và thăng cấp.',()=>p.formation==='Wedge',{menu:'Squad',target:'#actions [data-shape=Wedge]',action:'Formation',enter(){building('Barracks').next=s.tick+1;game.step()}})
 task('Promote a guard','Thăng cấp lính','Use the roster shortcut below (normally Q → Army roster). Spend silver for a promotion. Combat XP also raises rank.','Mở quân số bên dưới (thường dùng Q → Danh sách quân). Dùng bạc thăng cấp. Kinh nghiệm chiến đấu cũng tăng cấp lính.',()=>s.units.some(u=>isSoldier(u)&&rankOf(u)>0),{open:()=>militaryView(),target:'#armyDetail button:nth-of-type(2)',action:'Promote'})
 task('Train a specialist','Huấn luyện chuyên binh','Open the roster again. Pick an available specialist. Spearmen slow enemies and engineers repair nearby structures.','Mở lại quân số. Chọn chuyên binh khả dụng. Lính giáo làm chậm địch, kỹ sư sửa công trình gần đó.',()=>s.units.some(u=>isSoldier(u)&&u.specialty),{open:()=>militaryView(),target:'#armyDetail .drill:not(:disabled)',action:'Drill'})
 build('Market','Build a market','Xây chợ','B → Market. Place it on the gold square to exchange team resources.','B → Chợ. Đặt vào ô vàng để đổi tài nguyên chung.',3,0)
 task('Exchange supplies','Đổi vật tư','Open L and exchange 20 wood for 5 gold. Check storage first. The market must rest between trades.','Mở L và đổi 20 gỗ lấy 5 vàng. Kiểm tra sức chứa trước. Chợ cần thời gian nghỉ giữa hai lần đổi.',()=>s.tradeAt>s.tick,{menu:'economyBtn',target:'#deals button',action:'Exchange',index:0})
 const friend=s.camps.find(c=>c.peace&&c.trust===1)
 task('Trade with a kingdom','Giao thương','Open O and accept the highlighted trade. Five silver buys wood, food and trust.','Mở O và nhận đề nghị giao thương được đánh dấu. Dùng 5 bạc đổi gỗ, thức ăn và tăng tín nhiệm.',()=>friend.traded===s.day,{menu:'diplomacy',target:'[data-realm-target="'+friend.id+'"]',action:'AcceptOffer',id:friend.id})
 task('Form an alliance','Kết đồng minh','Open O. Accept the alliance for 15 gold. Allies send reinforcements and provide silver at dawn.','Mở O. Đồng ý liên minh với 15 vàng. Đồng minh gửi viện binh và cấp bạc lúc bình minh.',()=>friend.allied,{menu:'diplomacy',target:'[data-realm-target="'+friend.id+'"]',action:'AcceptOffer',id:friend.id})
 task('A caravan arrives','Đoàn xe xuất hiện','Open V and click Open map. Look for the gold route. In a normal game, meet the wagon before time runs out.','Mở V rồi chọn mở bản đồ. Tìm tuyến đường vàng. Khi chơi thật hãy đến xe trước khi hết giờ.',()=>false,{menu:'trade',target:'#showRoute',route:true,enter(){
  home()
  s.cart={id:-46,kind:'Wagon',job:0,x:0,y:4,hp:200,max:200,deadline:s.tick+2400,stage:2,travel:0,status:'Meet the wagon',route:[3,2,1].map(y=>({x:0,y}))}
 }})
 task('Escort the wagon','Hộ tống xe','Follow the gold path. Stay within three tiles, hold R to repair and protect against two ambushes. Click to escort the safe final stretch.','Theo đường vàng, đứng cách xe tối đa 3 ô, giữ R để sửa và chống hai đợt phục kích. Nhấp để hộ tống đoạn cuối an toàn.',()=>s.deliveries>0,{escort:true})
 task('Wandering merchant','Thương nhân lưu động','Open K. Spend 25 gold for materials. Other council events include refugees, disasters and invasions.','Mở K. Dùng 25 vàng đổi nguyên liệu. Hội đồng cũng báo người tị nạn, thiên tai và xâm lược.',()=>s.worldEvent.done,{menu:'council',target:'#resolveEvent',action:'Event',enter(){s.worldEvent={key:'merchant',id:-47,next:s.tick+300}}})
 review('Prepare for night','Chuẩn bị ban đêm','Open the clock (N). Check weather before dusk. Protect gates, store food and water, and use G to rally when a raid is announced.','Mở đồng hồ (N). Xem thời tiết trước khi tối. Bảo vệ cổng, tích thức ăn và nước. Nhấn G tập kết khi có cảnh báo.', 'time','#forecast')
 review('Explore the frontier','Khám phá biên giới','Open M. Explore fog, find treasures with E and challenge shrine bosses with Enter. Roads speed up carts. Bridges cross rivers.','Mở M. Khám phá sương mù, lấy kho báu bằng E và thách đấu trùm ở đền bằng Enter. Đường giúp xe đi nhanh, cầu giúp vượt sông.','map','#overview')
 review('Kingdom report','Báo cáo vương quốc','Open the kingdom report (Tab). Compare income, defense and upkeep. Silver funds research, forging and promotions.','Mở báo cáo vương quốc (Tab). So sánh thu nhập, phòng thủ và chi phí. Bạc dùng nghiên cứu, rèn và thăng cấp.',null,'#kingdom')
 lessons.at(-1).open=()=>kingdomMenu()
 task('Vote on a blessing','Bỏ phiếu phúc lành','Open K and choose a blessing. Every five days, the team votes for a shared bonus.','Mở K và chọn phúc lành. Mỗi năm ngày cả đội bỏ phiếu chọn một lợi ích chung.',()=>!!s.lastChoice,{menu:'council',target:'#ballot button',action:'Vote',enter(){
  s.ballot={id:-48,end:s.tick+1200,cards:['valor','harvest','armor'].map(key=>({key,rank:0,value:5})),votes:{}}
 }})
 task('Recover a cache','Nhặt rương trại địch','Hold E by the chest. Defeat enemy camps to expose these caches. This is the last of three practice chests.','Giữ E gần rương. Đánh bại trại địch để lấy rương. Đây là rương cuối trong ba rương tập luyện.',()=>s.caches===3,{button:'Gather',site:{x:1,y:2},enter(){
  s.caches=2;s.chests.push({kind:'Chest',id:-49,x:1,y:2})
 },run:()=>p.input.e})
 study(3,'Improve farms','Tăng năng suất','Open U. Looting a cache unlocked Irrigation. Research it to improve all farms and unlock Recall.','Mở U. Rương vừa nhặt đã mở khóa Thủy lợi. Nghiên cứu để tăng năng suất và mở khóa Dịch chuyển về thành.')
 task('Return from exploration','Trở về từ vùng xa','Press X. Stand still for three seconds. Movement or damage interrupts Recall. Nearby followers come with you.','Nhấn X và đứng yên ba giây. Di chuyển hoặc bị đánh sẽ hủy lệnh. Quân theo sát sẽ về cùng bạn.',()=>p.recallAt>s.tick,{action:'Recall',button:'recall',enter(){p.x=0;p.y=4},run:()=>!!p.recalling})
 study(4,'Reach Iron','Lên thời Đồ sắt','Open U and research Trail boots. This fourth study unlocks Iron and increases travel speed outside the keep.','Mở U và nghiên cứu giày đi rừng. Nghiên cứu thứ tư mở thời Đồ sắt và tăng tốc ngoài thành.')
 study(5,'Faster wagons','Tăng tốc xe','Open U and research Coachworks. Delivering the wagon unlocked it. Four studies unlock Iron, six unlock Imperial.','Mở U và nghiên cứu nâng cấp xe đã mở nhờ hộ tống. Bốn nghiên cứu lên thời Đồ sắt, sáu lên thời Đế chế.')
 task('Enchant equipment','Phù phép trang bị','Open I. Apply Frost rune to your ranged slot for 10 silver. Hits slow enemies.','Mở I. Dùng 10 bạc gắn ngọc băng vào ô đánh xa. Đòn đánh làm chậm địch.',()=>p.runes?.[1],{open:()=>inventoryView(),target:'#frostLesson',action:'Enchant',index:1})
 function practiceEnemy(captain){
  const enemy={kind:captain?'Ogre':'King',id:captain?-50:-51,x:1,y:2,enemy:true,practiceTarget:true,cd:100,frozenUntil:10000,captain}
  return {site:enemy,action:'Strike',run:()=>p.swing||p.input.fire||skillActive(p,s.tick),enter(){
   home();p.cd=0;p.skillEnd=p.skillAt=0
   enemy.max=enemy.hp=heroPower(p,s)*(captain?6:9)
   if(captain){s.banners=1;s.raid.leader=enemy.id;s.raid.cleared=false}
   s.units.push(enemy)
  }}
 }
 task('Capture a banner','Thu cờ','Hold Space and try Z against the captain before dawn. Each captured banner grants a talent point. This is your second practice banner.','Giữ phím cách và thử Z để hạ đội trưởng trước bình minh. Mỗi cờ cho một điểm tài năng. Đây là cờ thứ hai trong bài tập.',()=>s.banners===2,practiceEnemy(true))
 study(1,'Reach Imperial','Lên thời Đế chế','Open U. The banner unlocked Night watch. This sixth study repairs walls at dawn and opens the final age.','Mở U. Cờ vừa thu mở khóa Gác đêm. Nghiên cứu thứ sáu giúp sửa tường lúc bình minh và mở thời cuối.')
 task('Spend a talent','Dùng điểm tài năng','Open talents below (H → Hero talents) and choose a rank. Mastery improves the current class skill.','Mở tài năng bên dưới (H → Tài năng tướng) và chọn một cấp. Thành thạo tăng sức mạnh kỹ năng lớp hiện tại.',()=>spentTalents(p)>0,{open:()=>talentView(),target:'.talents button:not(:disabled)',action:'Talent'})
 task('Equip a relic','Trang bị cổ vật','Open H near the keep. Equip Wind boots for faster movement. You can wear one relic at a time.','Mở H gần thành. Trang bị giày gió để chạy nhanh hơn. Chỉ có thể đeo một cổ vật.',()=>p.relic===0,{menu:'life',target:'#relics button:first-child',action:'Relic',index:0})
 task('Hunt trophies','Chiến lợi phẩm','Beast hunts unlock trophies for the team. Open H and equip the practice Acid Fang. Every fifth hit triggers a burst.','Săn thú mở chiến lợi phẩm cho cả đội. Mở H và trang bị nanh độc được cấp. Mỗi đòn thứ năm kích hoạt hiệu ứng.',()=>p.trophy===0,{menu:'life',target:'#trophies button:first-child',action:'Trophy',index:0,enter(){s.trophies=[0]}})
 task('Unleash a surge','Giải phóng sức mạnh','Three bursts charge Y. This practice charge is ready. Press Y to hit enemies within five tiles.','Ba lần kích hoạt tích đầy năng lượng cho Y. Bài tập đã nạp sẵn. Nhấn Y để đánh địch trong 5 ô.',()=>!!p.surge,{button:'surge',action:'Surge',enter(){
  p.energy=[surgeCost,0,0]
  this.site={...foe,id:-52,x:2,y:2,hp:8,max:8,enemy:true}
  s.units.push(this.site)
 }})
 task('Claim a crown','Giành vương miện','Hold Space and try Z against the night boss for a crown. Dodge marked attacks and coordinate with allies in a real encounter.','Giữ phím cách và thử Z để hạ trùm đêm để lấy vương miện. Trong trận thật hãy né vùng đánh dấu và phối hợp với đồng đội.',()=>s.crowns>0,practiceEnemy(false))
 task('The Last Beacon','Hải đăng cuối cùng','Open J. You have three caches, two banners and a crown. Light the beacon. In a real run defend four waves to unlock endless play.','Mở J. Bạn đã có ba rương, hai cờ và một vương miện. Thắp đèn. Trong trận thật, chống bốn đợt tấn công để mở chế độ vô tận.',()=>!!s.beacon,{menu:'campaign',target:'#light',action:'Beacon'})
 return lessons
}

function prepareLesson(game,lesson){
 const {s}=game
 const floor=lesson.build?costs[lesson.build]:lesson.action==='Research'?studies[lesson.index].cost:
  lesson.action==='Upgrade'?upgradeCost(s.build[0]):({Drill:[15,32,10],AcceptOffer:[0,25,8],Exchange:[20],Event:[0,25],Enchant:[0,0,10],Promote:[0,0,15],Blade:costs.Blade})[lesson.action]
 lesson.aid=[]
 floor?.forEach((amount,i)=>{
  const extra=amount-s.bag[i]
  if(extra>0){s.bag[i]+=extra;lesson.aid.push('+'+extra+' '+goods[i])}
 })
 const hero=s.players[0]
 hero.pickups=[];hero.work='';hero.until=0
 delete s.salvage
 game.input(1,{x:0,y:0})
 lesson.enter?.()
}
// Use values from the running simulation for both the preview and the receipt.
function lessonMeasure(l,s,p){
 const t=lessonText,keep=s.build[0],a=l.action
 const count=kind=>s.build.filter(b=>b.kind===kind).length
 const pair=(en,vi,value)=>[t(en,vi),String(value)]
 const flag=value=>value?t('On','Bật'):t('Off','Tắt')
 if(l.move)return pair('Distance','Quãng đường',l.progress()[0].toFixed(1)+' / 4')
 if(l.button==='Repair')return pair('Keep HP','Máu thành',keep.hp+' / '+keep.max)
 if(l.button==='Gather')return l.site.kind==='Chest'?pair('Caches','Rương',s.caches+' / 3'):pair('Wood','Gỗ',s.bag[0])
 if(l.escort)return pair('Deliveries','Chuyến hàng',s.deliveries)
 if(l.build){
  if(a==='Warehouse')return pair('Beds','Chỗ ở',villagerLimit(s))
  return [uiText(a),String(count(a))]
 }
 switch(a){
  case 'Dash':return pair('Dash','Lướt',p.cool>s.tick?t('Cooling down','Đang hồi'):t('Ready','Sẵn sàng'))
  case 'Switch':return pair('Weapon','Vũ khí',uiText(weaponKit(p)[Number(!!p.gun)]))
  case 'Strike':return pair('Enemy HP','Máu địch',l.site.hp+' / '+l.site.max)
  case 'Auto':return pair('Auto','Tự động',flag(p.auto))
  case 'Profession':return pair('Class','Lớp',uiText(heroClasses[p.profession].name))
  case 'Skill':{
   const u=l.drill.subject
   return pair(p.profession===2?'Guard HP':'Target HP',p.profession===2?'Máu lính':'Máu quái',u.hp+' / '+u.max)
  }
  case 'Blade':return pair('Attack','Sát thương',heroPower(p,s))
  case 'Arrival':return pair('Villagers','Dân làng',villagers(s).length)
  case 'Assign':return pair('Job','Công việc',uiText(goods[villagers(s)[0]?.job?.k]||'Local duties'))
  case 'Research':return pair('Studies','Nghiên cứu',s.studies.length+' / 6')
  case 'Upgrade':return pair('Keep level','Cấp thành',keep.lv+' · '+keep.max+' HP')
  case 'Forge':return pair('Ranged tier','Cấp đánh xa',worn(p,1))
  case 'ClaimMine':return pair('Silver mined','Bạc khai thác',l.mine()?.lastOre?.[1]||0)
  case 'Formation':return pair('Formation','Đội hình',uiText(p.formation||'Line'))
  case 'Promote':return pair('Promoted soldiers','Lính đã thăng cấp',s.units.filter(u=>isSoldier(u)&&rankOf(u)>0).length)
  case 'Drill':return pair('Specialists','Chuyên binh',s.units.filter(u=>isSoldier(u)&&u.specialty).length)
  case 'Exchange':return pair('Gold','Vàng',s.bag[1])
  case 'AcceptOffer':{
   const realm=s.camps.find(c=>c.id===l.id)
   return pair('Trust','Tín nhiệm',realm.allied?uiText('Allied'):realm.trust+' / 2')
  }
  case 'Event':return pair('Iron','Sắt',s.materials[0])
  case 'Vote':return pair('Blessing','Phúc lành',s.lastChoice?uiText(blessings[s.lastChoice.key][0])+' +'+s.lastChoice.value+'%':'—')
  case 'Recall':return pair('Distance to keep','Khoảng cách tới thành',dist(p,keep).toFixed(1))
  case 'Enchant':return pair('Frost rune','Ngọc băng',flag(p.runes?.[1]))
  case 'Talent':return pair('Points left','Điểm còn lại',p.points)
  case 'Relic':return pair('Relic','Cổ vật',relics[p.relic]?uiText(relics[p.relic].name):'—')
  case 'Trophy':return pair('Trophy','Chiến lợi phẩm',trophies[p.trophy]?uiText(trophies[p.trophy].name):'—')
  case 'Surge':return pair('Charge','Năng lượng',p.energy[p.trophy]+' / '+surgeCost)
  case 'Beacon':return pair('Beacon','Đài lửa',flag(s.beacon))
 }
}
function lessonRange(l,s){
 if(l.button==='Repair')return [l.site,2.01]
 if(l.button==='Gather')return [l.site,l.site.kind==='Chest'?1.6:1.499]
 if(l.escort)return [s.cart,3.01]
 if(l.build)return [l.site,5]
 if(l.drill)return [l.site,4]
 if(l.action==='Surge')return [l.site,surgeRadius]
 if(l.action==='Strike')return [l.site,6]
 if(l.action==='ClaimMine'&&!l.mine())return [l.site,3]
 if(['Research','Profession','Relic','Trophy','Beacon','Upgrade'].includes(l.action))return [s.build[0],3]
}
function lessonDelta(l,s,p,before,resourcesOnly=false){
 const [name,now]=lessonMeasure(l,s,p)
 const rows=resourcesOnly?[]:[name+'   '+before.value+' → '+now]
 for(const [names,old,values] of [[goods,before.bag,s.bag],[forgeMaterials,before.materials,s.materials]]){
  names.forEach((key,i)=>{
   if(old[i]!==values[i]&&uiText(key)!==name)rows.push(uiText(key)+' '+old[i]+' → '+values[i])
  })
 }
 return rows.join('   ·   ')
}
// Read the completed action before the next exercise resupplies the player.
function lessonResult(l,s,p,before){
 const t=lessonText
 if(l.move)return t('You walked 4 tiles and changed direction. Release the keys to stop. Your next exercise starts beside the keep.','Bạn đã đi 4 ô và đổi hướng. Thả phím để dừng. Bài sau bắt đầu cạnh thành chính.')
 if(l.button==='Repair')return t('Keep fully repaired','Thành đã hồi đầy máu')+' · +'+(s.build[0].hp-before.hp)+' HP · '+t('No wood spent','Không tốn gỗ')
 if(l.button==='Gather')return l.site.kind==='Chest'?t('Cache recovered. You now have all 3 caches for the beacon.','Đã lấy rương. Bạn đã đủ 3 rương để thắp đài lửa.'):t('Wood collected','Gỗ đã thu thập')+' · +'+(s.bag[0]-before.bag[0])
 if(l.escort)return t('The wagon reached the keep. This delivery unlocks Coachworks research.','Xe đã về thành. Chuyến hàng này mở khóa nghiên cứu nâng cấp xe.')
 if(l.drill){
  const d=l.drill
  if(p.profession===1)return t('Rapid Fire · '+d.shots+' shots in 2s. Range increases from 6 to 8 tiles.','Liên xạ · '+d.shots+' phát trong 2 giây. Tầm bắn tăng từ 6 lên 8 ô.')
  if(p.profession===2)return t('Healing pulses restore allies within 4 tiles.','Mỗi nhịp hồi máu cho đồng minh trong phạm vi 4 ô.')
  const hits=d.targets.filter(u=>u.hp<u.max).length
  return t('Chain lightning hit '+hits+' targets.','Sét lan đã đánh trúng '+hits+' mục tiêu.')
 }
 if(l.action==='Research'){
  const n=s.studies.length
  return uiText(studies[l.index].name)+' · '+uiText(studies[l.index].effect)+' '+(n%2?t('One more study to advance.','Còn một nghiên cứu để lên thời.'):t('Age unlocked','Đã mở thời')+' · '+uiText(ages[ageOf(s)]))
 }
 if(l.action==='Strike'){
  if(l.site.captain)return t('Captain defeated. The second banner earned a talent point and unlocked Night Watch.','Đã hạ đội trưởng. Lá cờ thứ hai giúp bạn nhận điểm tài năng và mở Gác đêm.')
  if(l.site.kind==='King')return t('Crown claimed. You now have all three requirements for the beacon.','Đã lấy vương miện. Bạn đã đủ ba điều kiện để thắp đài lửa.')
  return t('Raider defeated at range. Your keep is safe.','Đã hạ kẻ đột kích từ xa. Thành của bạn an toàn.')
 }
 const results={
  Dash:['You dashed. Use it to leave a danger zone before impact.','Bạn đã lướt. Dùng kỹ năng này để thoát vùng nguy hiểm trước khi trúng đòn.'],
  Switch:['Melee → Ranged. Press F again in battle to return to melee.','Cận chiến → Đánh xa. Khi chiến đấu, nhấn F lần nữa để trở về cận chiến.'],
  Auto:['Auto is on. Standing still near resources starts gathering when the area is safe.','Đã bật tự động. Đứng yên cạnh tài nguyên ở nơi an toàn để tự thu thập.'],
  Profession:['New class equipped','Đã đổi lớp'],
  Blade:['Base attack damage increased by 8.','Sát thương cơ bản tăng 8.'],
  Farm:['Farm built. It produces food every 20 seconds.','Đã xây nông trại. Cứ 20 giây sẽ có thêm lương thực.'],
  Tower:['Tower built. It automatically shoots enemies in range.','Đã xây tháp canh. Tháp tự bắn địch trong tầm.'],
  Warehouse:['Warehouse built. You gained two beds and more storage.','Đã xây nhà kho. Làng có thêm hai chỗ ở và sức chứa.'],
  Arrival:['One new villager joined the village.','Làng có thêm một dân làng.'],
  Assign:['Your villager will gather gold during the day.','Dân làng sẽ thu thập vàng vào ban ngày.'],
  Upgrade:['Keep level 1 → 2. You can now build a blacksmith.','Thành chính cấp 1 → 2. Bạn đã có thể xây lò rèn.'],
  Blacksmith:['Blacksmith built. Equipment crafting is available in I.','Đã xây lò rèn. Mở I để rèn trang bị.'],
  Forge:['Your class now deals more ranged damage.','Đòn đánh xa của tướng đã mạnh hơn.'],
  ClaimMine:['First batch mined · 6 silver. In a match, select a villager and right-click the mine. A cart transports the silver every production cycle.','Đã khai thác 6 bạc. Khi chơi, chọn dân làng rồi nhấp phải vào mỏ. Mỗi 30 giây mỏ tạo 6 bạc để xe chở về thành.'],
  Barracks:['Barracks built. Your first guard will be ready in the next exercise.','Đã xây doanh trại. Lính gác đầu tiên sẽ sẵn sàng ở bài sau.'],
  Formation:['Your soldiers now follow in a wedge formation.','Quân lính giờ theo bạn theo đội hình mũi nhọn.'],
  Promote:['Your recruit earned a higher rank and can use a permanent kit.','Tân binh đã lên cấp và có thể dùng bộ trang bị cố định.'],
  Drill:['Specialist training completed. Check the new role in the roster.','Đã huấn luyện chuyên binh. Xem vai trò mới trong danh sách quân.'],
  Market:['Market built. Resource exchanges are available in L.','Đã xây chợ. Mở L để trao đổi tài nguyên.'],
  Exchange:['You exchanged 20 wood for 5 gold.','Bạn đã đổi 20 gỗ lấy 5 vàng.'],
  AcceptOffer:s.camps.some(c=>c.id===l.id&&c.allied)?['Alliance formed. Your ally sends reinforcements and 5 silver at dawn.','Đã kết minh. Đồng minh gửi viện binh và 5 bạc lúc bình minh.']:['Trade completed. Trust increased and an alliance is available.','Giao thương thành công. Tín nhiệm tăng và đã có đề nghị kết minh.'],
  Event:['Merchant paid. You received 15 iron, 15 leather and 5 essence.','Đã giao dịch. Bạn nhận 15 sắt, 15 da và 5 tinh chất.'],
  Vote:['Vote recorded. The winning blessing applies to the whole team.','Đã bỏ phiếu. Phúc lành thắng cuộc áp dụng cho cả đội.'],
  Recall:['You returned to the keep with nearby followers.','Bạn đã về thành cùng quân theo sát.'],
  Enchant:['Frost rune equipped. Your ranged attack now slows targets.','Đã gắn ngọc băng. Đòn đánh xa giờ làm chậm mục tiêu.'],
  Talent:['Talent point spent. This bonus lasts for the rest of the match.','Đã dùng điểm tài năng. Hiệu ứng kéo dài đến hết trận.'],
  Relic:['Wind boots equipped. Movement speed increased by 12%.','Đã trang bị giày gió. Tốc độ di chuyển tăng 12%.'],
  Trophy:['Acid Fang equipped. Every fifth hit triggers a burst.','Đã trang bị nanh độc. Mỗi đòn thứ năm kích hoạt hiệu ứng.'],
  Surge:['Acid Rain hit nearby enemies. Recharge with three more bursts.','Mưa axit đã đánh trúng địch. Kích hoạt thêm ba lần để nạp lại.'],
  Beacon:['Beacon lit. In a regular match, survive four more waves to reach endless play.','Đã thắp đài lửa. Trong trận thật, vượt qua bốn đợt nữa để chơi vô tận.']
 }
 const label=t(...results[l.action])
 if(l.action==='Profession')return label+' · '+uiText(heroClasses[p.profession].name)
 return label
}
// Keep the artwork in sync with the world sprites, including upgraded keeps.
function lessonPicture(l,s,p){
 const art={Repair:'Keep',Gather:l.site?.kind==='Chest'?'Chest':'Wood',
  Strike:l.site?.kind,Surge:'Imp',Arrival:'Villager',
  Assign:villagers(s)[0]?.job?.k===1?'Gold':'Villager',Research:'Workshop',
  Upgrade:'Keep',Forge:'Archer',Formation:'Guard',Promote:'Guard',
  Drill:'Guard',Exchange:'Gold',AcceptOffer:'Camp',Event:'Market',Vote:'Chapel',
  Recall:'Keep',Enchant:'Frost',Relic:'Chest',Trophy:'King',Beacon:'Flare',
  time:'Farm',map:'Outpost',trade:'Market'}
 const kind=l.build||art[l.action||l.button||l.menu]||(l.escort||l.route?'Market':'Hero')
 const key=kind in sprites?kind:'Hero'
 let image
 if(l.action==='ClaimMine'){
  image=document.createElement('canvas')
  image.width=image.height=128
  mineArt(image.getContext('2d'),s.build.find(b=>b.kind==='Mine')||l.site,64,110,70)
 }else if(l.drill){
  image=icon(l.drill.subject.kind)
 }else if(['Switch','Forge','Blade'].includes(l.action)){
  const ranged=l.action==='Forge'||l.action==='Switch'&&p.gun
  const style=weaponKit(p)[4+Number(ranged)]
  image=heroPortrait(p.profession)
  if(l.action==='Switch'&&ranged&&p.profession===0){
   image=document.createElement('canvas')
   image.width=image.height=128
   const c=image.getContext('2d')
   c.translate(22,64);c.scale(145,145)
   classProjectile(c,'sunwave',.65,5)
  }else if(style){
   image=document.createElement('canvas')
   image.width=image.height=128
   const c=image.getContext('2d')
   c.translate(48,79);c.scale(110,110)
   actorWeapon(c,style,worn(p,Number(ranged)),0,0,Infinity)
  }
 }else image=key==='Hero'?heroPortrait(p.profession):icon(key,key==='Keep'?s.build[0].lv:1)
 image.setAttribute('aria-hidden','true')
 return image
}
function lessonComparison(l,s,p,before){
 const row=document.createElement('div')
 row.className='lessonComparison'
 const [label,value]=lessonMeasure(l,s,p)
 const health=l.button==='Repair'||l.action==='Strike'||l.drill
 const numeric=Number.isFinite(+value)&&Number.isFinite(+before.value)
 const pictures=health&&!l.drill||l.build||['Switch','Profession','Upgrade','ClaimMine','Assign'].includes(l.action)
 for(const old of [true,false]){
  const cell=document.createElement('div'),caption=document.createElement('small'),stat=document.createElement('b')
  const image=old?before.image:lessonPicture(l,s,p)
  const amount=old?before.value:value
  caption.textContent=old?lessonText('Before','Trước'):lessonText('After','Sau')
  stat.textContent=label+' '+amount
  if(old&&l.button==='Repair')image.style.filter='sepia(.8) brightness(.72)'
  if(old&&l.build||!old&&l.action==='Strike')image.className='ghost'
  if(l.drill){
   const scene=document.createElement('div')
   scene.className='skillScene'
   const hero=heroPortrait(p.profession),effect=document.createElement('span')
   effect.textContent=old?'· · ·':p.profession===1?'➵➵➵':p.profession===2?'✚ ✚':'ϟ ϟ'
   scene.append(hero,effect,image)
   cell.append(scene)
  }else if(pictures)cell.append(image)
  cell.append(caption,stat)
  if(numeric&&!pictures){
   const bar=document.createElement('progress')
   bar.max=Math.max(1,+value,+before.value);bar.value=+amount
   bar.setAttribute('aria-label',label);cell.append(bar)
  }
  if(health){
   const meter=document.createElement('progress')
   const [hp,max]=amount.split('/').map(Number)
   meter.max=max;meter.value=hp
   meter.setAttribute('aria-label',label)
   cell.append(meter)
  }
  row.append(cell)
  if(old)row.append('→')
 }
 return row
}
// A jump builds prerequisites in the isolated practice match. Use the same
// commands as a player so building indexes, costs and research stay consistent.
function rehearseLesson(game,l,profession=1){
 const {s}=game,p=s.players[0]
 prepareLesson(game,l)
 if(l.review||l.route)return true
 if(l.button==='Gather'&&l.site.k===0)p.y=3.5
 if(l.button==='Repair')p.y=2
 const d={x:0,y:0,a:l.action,index:l.index,target:l.id}
 if(l.move)d.x=1
 if(l.button==='Gather')d.e=true
 if(l.button==='Repair')d.r=true
 if(l.action==='Strike')Object.assign(d,{fire:true,x1:l.site.x,y1:l.site.y})
 if(l.action==='Profession')d.index=profession
 if(l.action==='Assign')Object.assign(d,{ids:[villagers(s)[0].id],resource:1})
 if(l.action==='AcceptOffer')d.offer=s.camps.find(c=>c.id===l.id).offer.id
 if(l.action==='Upgrade')d.level=1
 if(l.action==='Forge')d.tier=1
 if(l.action==='ClaimMine')d.target=l.site.id
 if(l.action==='Formation')d.shape='Wedge'
 if(l.action==='Vote')Object.assign(d,{target:s.ballot.id,choice:0})
 if(l.action==='Talent')d.talent=3
 if(l.action==='Promote')Object.assign(d,{target:s.units.find(isSoldier).id,rank:0})
 if(l.action==='Drill')Object.assign(d,{target:s.build.find(b=>b.kind==='Barracks').id,soldier:s.units.find(isSoldier).id,specialty:'Spearman'})
 if(l.action==='Event')d.target=s.worldEvent.id
 if(l.build)Object.assign(d,{x1:l.site.x,y1:l.site.y})
 const range=lessonRange(l,s)
 if(range)for(let i=0;i<100&&dist(p,range[0])>range[1];i++)game.walkPractice(p,{x:range[0].x-p.x,y:range[0].y-p.y})
 game.input(1,d)
 if(l.mine)l.assign()
 if(s.research)s.research.end=s.tick+20
 for(let i=0;i<240&&!l.goal()&&(l.move||l.escort||l.run?.());i++){
  if(l.move&&i===18)game.input(1,{x:-1,y:0})
  const {x,y}=p
  l.beforeStep?.()
  game.step()
  l.afterStep?.(x,y)
 }
 return !!l.goal()
}

function lessonPointer(){
 const hand=document.createElement('div')
 hand.id='lessonHand';hand.hidden=true;hand.setAttribute('aria-hidden','true')
 hand.innerHTML='<svg viewBox="0 0 48 56" fill="#fff6dd" stroke="#39273a" stroke-width="2.6" stroke-linejoin="round"><path d="M16 45 4 29Q1 22 8 23L16 29V7C16 1 24 1 24 7V21C24 15 31 15 32 21C34 17 39 20 39 24Q46 22 45 32L40 46Z"/><path d="M15 44H41V53H15Z" fill="#f3b442"/><path d="M24 20V26M32 21V27M39 24V29" stroke-linecap="round"/></svg>'
 function point(container,el){
  hand.hidden=!el||el.disabled
  if(hand.hidden)return
  if(hand.parentNode!==container)container.append(hand)
  const r=el.getBoundingClientRect()
  if(!r.width){hand.hidden=true;return}
  const up=r.bottom+52<innerHeight
  hand.classList.toggle('down',!up)
  hand.style.left=Math.max(22,Math.min(innerWidth-22,r.left+r.width/2))+'px'
  hand.style.top=(up?r.bottom-6:r.top+6)+'px'
 }
 return {hand,point}
}
function startLessons(lessons=lessonPlan(game),start=0,profession=1){
 const t=lessonText
 const card=document.createElement('aside'),pin=document.createElement('div')
 card.id='coach';card.translate=false;card.setAttribute('aria-live','polite')
 pin.id='lessonPin';pin.hidden=true
 document.body.classList.add('learning')
 const {hand,point}=lessonPointer()
 document.body.append(card,pin)
 let completed=false,before,approach=false
 let index=-1,current,marked,last='',escorting=false,routeOpened=false
 function exit(){
  const url=new URL(location.href)
  for(const name of ['tutorial','lesson','class'])url.searchParams.delete(name)
  location.assign(url)
 }
 function jump(i){
  const url=new URL(location.href)
  url.searchParams.set('lesson',i+1)
  url.searchParams.set('class',p.profession||profession)
  location.assign(url)
 }
 function navigation(){
  const nav=document.createElement('nav')
  const select=document.createElement('select')
  nav.className='lessonNav'
  lessonButton(nav,'‹ '+t('Back','Trước'),()=>jump(index-1)).disabled=index===0
  select.setAttribute('aria-label',t('Choose a lesson','Chọn bài học'))
  lessons.forEach((item,i)=>{
   const option=document.createElement('option')
   option.textContent=(i+1)+' · '+t(...item.title)
   select.append(option)
  })
  select.selectedIndex=index
  select.onchange=()=>jump(select.selectedIndex)
  nav.append(select)
  lessonButton(nav,t('Retry','Làm lại'),()=>jump(index))
  if(index<lessons.length-1)lessonButton(nav,t('Skip','Bỏ qua')+' ›',()=>jump(index+1))
  card.querySelector('progress').before(nav)
 }
 function advance(){
  if(panel.open)panel.close()
  paused=false;place='';cancel();selected.clear()
  for(const key in keys)delete keys[key]
  approach=false
  current=lessons[++index];last=''
  completed=false
  if(current){
   prepareLesson(game,current)
   before={image:lessonPicture(current,s,p),bag:s.bag.slice(),materials:s.materials.slice(),hp:s.build[0].hp,value:lessonMeasure(current,s,p)?.[1]}
  }
  refresh()
 }
 function input(d){
  if(!current)return
  if(completed){
   game.input(1,{x:d.x,y:d.y})
   return
  }
  if(d.x||d.y)approach=false
  if(d.a){
   if(d.a!==current.action&&!(current.action==='Strike'&&d.a==='Skill')&&!(current.action==='Formation'&&d.a==='Follow'))return
   if(current.index!=null&&d.index!==current.index||current.id!=null&&d.target!==current.id)return
   if(current.build&&(d.x1!==current.site.x||d.y1!==current.site.y))return
  }
  const range=lessonRange(current,s)
  if(range&&dist(p,range[0])>range[1]){
   if(d.a)return
   d.r=d.e=d.fire=false
  }
  if(current.button!=='Repair')d.r=false
  if(current.button!=='Gather')d.e=false
  if(current.action!=='Strike')d.fire=false
  game.input(1,d)

  if(s.research)s.research.end=Math.min(s.research.end,s.tick+20)
 }
 function updateWalk([distance,turned]){
  const counter=card.querySelector('output')
  const text=distance.toFixed(1)+' / 4 '+t('tiles','ô')+'  ·  '+(turned?t('✓ Turned','✓ Đã đổi hướng'):t('Change direction','Hãy đổi hướng'))
  if(counter&&counter.textContent!==text)counter.textContent=text
 }
 function showRange([site,radius]){
  const output=card.querySelector('output')
  const distance=dist(p,site),direction=Math.round(Math.atan2(site.y-p.y,site.x-p.x)*4/Math.PI)
  const keys=['D','S + D','S','S + A','A','W + A','W','W + D']
  const hint=distance>radius?t('Walk closer','Đi lại gần')+' · '+keys[(direction+8)%8]:t('In range','Đã tới gần')+' ✓'
  if(current.drill){
   const d=current.drill,u=d.subject
   output.textContent=(p.profession===1?d.shots+' '+t('shots','phát')+' · ':'')+u.hp+' / '+u.max+' HP · '+(distance>radius?hint:d.elapsed?Math.ceil((40-d.elapsed)/20)+'s':'Z')
   return
  }
  const hp=current.button==='Repair'||current.action==='Strike'?site.hp+' / '+site.max+' HP · ':''
  const text=hp+distance.toFixed(1)+' '+t('tiles','ô')+' · '+hint
  if(output&&output.textContent!==text)output.textContent=text
 }
 function refresh(){
  const l=current,inPanel=panel.open,container=inPanel?panel:document.body
  if(card.parentNode!==container)container.prepend(card)
  const onRoute=l?.route&&routeOpened&&inPanel&&$('overview')
  const target=completed?null:onRoute||(inPanel&&l?.target?panel.querySelector(l.target):null)
  const placing=l?.build&&place===l.build
  const range=l&&!completed&&lessonRange(l,s)
  const away=range&&dist(p,range[0])>range[1]
  const highlight=completed||away?null:inPanel?target||$('close'):placing?null:$(l?.button||l?.menu)
  if(marked!==highlight){
   marked?.removeAttribute('data-lesson')
   marked=highlight
   marked?.setAttribute('data-lesson','')
   if(inPanel&&target)target.scrollIntoView({block:'center'})
  }
  const site=range?.[0]||l?.mine?.()||l?.site
  pin.hidden=!site||inPanel||!!l?.build&&!placing&&!completed&&!away||completed&&!l.build&&l.button!=='Repair'
  if(!pin.hidden){
   pin.style.left=camX+site.x*T+'px';pin.style.top=camY+site.y*T+'px'
   pin.style.width=pin.style.height=T+'px'
  }
  const progress=l?.progress?.()
  const repair=l?.button==='Repair'
  card.classList.toggle('nearKeep',repair||l?.drill!=null||l?.action==='ClaimMine'||l?.action==='Upgrade')
  if(repair){
   pin.dataset.health=s.build[0].hp+' / '+s.build[0].max+' HP'
   pin.style.setProperty('--health',100*s.build[0].hp/s.build[0].max+'%')
  }else delete pin.dataset.health
  const mine=l?.mine?.(),staffed=l?.staffed?.()
  const signature=[index,!!mine,staffed,completed,!!away,inPanel,!!target,!!onRoute,placing,escorting,document.documentElement.lang].join('/')
  function guide(){
   const primary=card.querySelector('footer button:not(.exitLesson)')
   const world=placing||l?.action==='Upgrade'||l?.action==='Strike'||l?.action==='ClaimMine'
   const aim=completed||!l||onRoute||l.review&&target?primary:
    inPanel?away?$('close'):highlight:away||mine?primary:world?pin:highlight||primary
   point(container,aim)
  }
  if(signature===last){
   guide()
   if(progress&&!completed&&!inPanel)updateWalk(progress)
   if(range&&!inPanel)showRange(range)
   return
  }
  last=signature
  card.innerHTML='<header><strong></strong><small></small></header><progress></progress><p></p><footer></footer>'
  card.querySelector('strong').textContent=l?t(...l.title):t('Practice complete','Hoàn thành hướng dẫn')
  card.querySelector('small').textContent=Math.min(index+1,lessons.length)+' / '+lessons.length
  const bar=card.querySelector('progress');bar.max=lessons.length;bar.value=index
  card.querySelector('p').textContent=!l?t('Ready to defend your own keep? Practice supplies stay here. Your saved run is safe.','Bạn đã sẵn sàng bảo vệ thành. Vật tư tập luyện chỉ dùng tại đây. Bản lưu của bạn vẫn an toàn.'):inPanel&&!target?t('Close this window with × or Esc to return to the lesson.','Đóng cửa sổ bằng × hoặc Esc để quay lại bài học.'):placing?t('Click the marked tile to build. Right-click cancels placement.','Nhấp ô được đánh dấu để xây. Nhấp phải để hủy đặt.'):t(...l.body)
  const footer=card.querySelector('footer')
  if(!l){lessonButton(footer,t('Return to start','Về màn hình đầu'),exit);guide();return}
  card.querySelector('header').prepend(lessonPicture(l,s,p))
  navigation()
  card.classList.toggle('lessonDone',completed)
  if(completed){
   bar.value=index+1
   card.querySelector('strong').textContent='✓ '+t(...l.title)
   card.querySelector('p').textContent=lessonResult(l,s,p,before)
   const delta=document.createElement('output')
   footer.before(lessonComparison(l,s,p,before))
   delta.textContent=lessonDelta(l,s,p,before,true)
   if(delta.textContent)footer.before(delta)
   const next=lessonButton(footer,index===lessons.length-1?t('Finish','Hoàn tất'):t('Continue','Tiếp tục'),advance)
   // A second click on the original control must not dismiss the result.
   hand.hidden=true
   next.disabled=true
   setTimeout(()=>{next.disabled=false},800)
   return
  }
  if(progress&&!inPanel){
   footer.before(document.createElement('output'))
   updateWalk(progress)
  }
  if(!range&&!progress&&!l.route&&!l.review){
   const [label,value]=lessonMeasure(l,s,p)
   const status=document.createElement('output')
   status.textContent=label+' · '+value
   footer.before(status)
  }
  if(range&&!inPanel){
   footer.before(document.createElement('output'))
   showRange(range)
  }
  if(l.aid.length){
   const note=document.createElement('small')
   note.className='aid'
   note.textContent=t('Practice supplies','Tiếp tế tập luyện')+' · '+l.aid.map(uiText).join(' · ')
   footer.before(note)
  }
  if(onRoute)card.querySelector('p').textContent=t('Find the gold route to the keep. The wagon waits when you are more than three tiles away. Continue when ready.','Tìm đường vàng về thành. Xe sẽ đợi khi bạn cách xa hơn ba ô. Tiếp tục khi sẵn sàng.')
  if(inPanel&&away)card.querySelector('p').textContent=t('Close this window and walk closer to the marked target first.','Đóng bảng rồi đi tới gần mục tiêu được đánh dấu trước.')
  if(onRoute||l.review&&target){
   const report=document.createElement('output')
   report.textContent=onRoute?t('Wagon HP','Máu xe')+' · '+s.cart.hp+' / '+s.cart.max:
    l.menu==='time'?t('Current weather','Thời tiết hiện tại')+' · '+uiText(weatherFor(s).name):
    l.menu==='map'?t('Map size','Kích thước bản đồ')+' · '+s.width+' × '+s.width:
    t('Villagers','Dân làng')+' · '+villagers(s).length+' / '+villagerLimit(s)
   footer.before(report)
  }
  if(l.action==='ClaimMine'&&inPanel&&target&&!away)card.querySelector('p').textContent=t('Click Claim mine. The green flag shows ownership.','Nhấn Chiếm mỏ. Cờ xanh cho biết mỏ đã thuộc về bạn.')
  if(l.action==='ClaimMine'&&!inPanel){
   if(mine){
    card.querySelector('p').textContent=staffed?t('Watch the miner walk to the mine. The first batch is sped up for practice.','Quan sát thợ đi đến mỏ. Mẻ bạc đầu tiên được tăng tốc để tập luyện.'):t('The green flag means you own this mine. Send a villager to start production.','Cờ xanh cho biết bạn đã chiếm mỏ. Cử một dân làng đến khai thác bạc.')
    if(!staffed)lessonButton(footer,t('Send a miner','Cử thợ đào bạc'),()=>l.assign())
   }
   else if(away)lessonButton(footer,t('Walk to mine','Đi tới mỏ'),()=>{approach=true})
   else lessonButton(footer,t('Open mine','Mở mỏ'),()=>mineMenu(l.site))
  }
  else if(onRoute||l.review&&target)lessonButton(footer,t('Got it · Continue','Đã hiểu · Tiếp tục'),advance)
  else if(!inPanel&&l.escort&&!escorting)lessonButton(footer,t('Escort','Hộ tống'),()=>{escorting=true})
  else if(!away&&!inPanel&&!placing&&(l.menu||l.open))lessonButton(footer,t('Open panel','Mở bảng'),()=>l.open?l.open():$(l.menu).click())
  lessonButton(footer,t('Exit practice','Thoát tập luyện'),exit).className='exitLesson'
  if(inPanel)target?.scrollIntoView({block:'center'})
  guide()
 }
 function tick(){
  if(!current)return
  if(completed){
   if(!panel.open&&(p.input.x||p.input.y))game.walkPractice(p)
   refresh();return
  }
  if(current.route&&panel.open&&$('jobs'))routeOpened=true
  const walking=!panel.open&&(p.input.x||p.input.y)
  const range=lessonRange(current,s)
  const inRange=!range||dist(p,range[0])<=range[1]
  const testing=current.drill&&current.run()
  if(approach&&(inRange||panel.open))approach=false
  if(approach){
   game.walkPractice(p,{x:current.site.x-p.x,y:current.site.y-p.y})
  }else if(walking&&!current.move&&!testing&&!p.recalling&&!(p.dash?.end>s.tick)){
   game.walkPractice(p)
  }else if(current.move&&walking||testing||inRange&&(current.run?.()||escorting&&current.escort)){
   const {x,y}=p
   current.beforeStep?.()
   game.step()
   current.afterStep?.(x,y)
  }
  if(current.goal?.()){
   if(panel.open)panel.close()
   completed=true
   place=''
   cancel()
   game.input(1,{x:0,y:0})
  }
  refresh()
 }
 while(index+1<start&&rehearseLesson(game,lessons[index+1],profession))index++
 advance()
 function objectAt(point){
  const site=current?.site
  if(!completed&&!current?.mine?.()&&site?.kind&&site.x===point.x&&site.y===point.y)return site
 }
 return {input,tick,objectAt}
}
