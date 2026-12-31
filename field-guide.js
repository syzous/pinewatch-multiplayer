// Non-modal reminders never pause other players or consume shared resources.
// The guide affects only this browser's HUD. It never locks a command or
// changes the room simulation. A new emergency always reveals its controls.
function fieldMilestones(s,p){
 const day=s.day||1,tick=s.tick||0
 const danger=s.night||s.units.some(u=>u.enemy&&u.hp&&!peaceful(u)&&dist(u,p)<6)
 const damaged=s.build.some(b=>b.hp<b.max)
 const combat=danger||day>1||tick>=600
 const build=combat||tick>=300||!!p.pickups?.length
 const village=s.rationTarget<100||combat||tick>=500||s.build.some(b=>b.kind==='Farm')
 const research=day>1||tick>=1000||!!s.studies?.length||!!s.mines?.some(m=>dist(p,m)<=4&&revealed(s,m))
 return {
  Gather:tick>=40||day>1||s.nodes.some(n=>n.ready<=tick&&dist(n,p)<2),Build:build,Auto:build,Repair:damaged||combat,
  Skill:combat,Dash:combat,Squad:combat,supply:village,economyBtn:village,
  guild:research,quest:research,campaign:day>1||!!s.caches,
  diplomacy:day>1||s.camps.some(c=>c.offer),council:day>1||!!s.worldEvent||!!s.ballot
 }
}
function guidedHud(){
 const key='pinewatch.hud.v1',unlocked=new Set()
 let enabled=true
 try{
  const saved=JSON.parse(localStorage.getItem(key)||'null')
  enabled=saved?saved.enabled:!restored
  for(const id of saved?.unlocked||[])unlocked.add(id)
 }catch{}
 function save(){
  try{localStorage.setItem(key,JSON.stringify({enabled,unlocked:[...unlocked]}))}catch{}
 }
 function update(){
  if(!p||!s.build?.length)return
  let changed=false
  for(const [id,ready] of Object.entries(fieldMilestones(s,p))){
   if(ready&&!unlocked.has(id)){unlocked.add(id);changed=true}
   $(id)?.classList.toggle('fieldLocked',enabled&&!unlocked.has(id))
  }
  if(changed)save()
 }
 function toggle(){
  enabled=!enabled;save();update()
 }
 return {update,toggle,get enabled(){return enabled}}
}

function fieldText(en,vi){return document.documentElement.lang==='vi'?vi:en}

// Only return advice that can be acted on in the current situation.
function fieldHint(s,p,seen,placing='',standingAtStart=false){
 const t=fieldText,near=(o,r)=>dist(p,o)<=r
 const hint=(key,control,text,urgent=false)=>({key,control,text,urgent})
 const enemy=s.units.find(u=>u.hp&&u.enemy&&!peaceful(u)&&dist(u,p)<6)
 if(enemy?.kind==='King'&&!seen.has('boss'))return hint('boss','Skill',t('Step out of the red circles. Attack when the king stops to recover.','Ra khỏi vòng đỏ. Tấn công khi vua gấu dừng lại hồi sức.'),true)
 if(enemy&&!seen.has('combat'))return hint('combat','Skill',p.auto?
  t('Auto is on. Press Z for your skill or C to dodge.','Đã bật tự đánh. Nhấn Z dùng kỹ năng hoặc C để né.'):
  t('Hold Space to attack. F switches weapons. C dodges.','Giữ phím cách để đánh. F đổi vũ khí. C lướt né.'),true)
 if(!seen.has('raid')&&s.raid&&raidVisible(s))return hint('raid','map',t('A raid is coming. M shows the threatened gate. G sends guards.','Sắp có tập kích. M xem cổng bị đe dọa. G điều lính đến.'),true)
 if(enemy)return null
 if(placing&&!seen.has('place'))return hint('place','Build',t('Click a green tile to build. Right-click to cancel.','Nhấp ô xanh để xây. Nhấp phải để hủy.'))
 if(placing)return null
 const damaged=s.build.find(b=>b.hp>0&&b.hp<b.max&&near(b,3))
 if(damaged&&!seen.has('repairs'))return hint('repairs','Repair',damaged.hp+' / '+damaged.max+' HP · '+(near(damaged,2)?
  t('Hold R to repair for free.','Giữ R để sửa miễn phí.'):t('Move within 2 tiles and hold R.','Đến cách công trình tối đa 2 ô rồi giữ R.')))
 if(s.cart&&!seen.has('cart'))return hint('cart','trade',near(s.cart,3)?
  t('Stay beside the wagon to escort it. Hold R to repair it.','Đi cạnh xe để hộ tống. Giữ R để sửa xe.'):
  t('Caravan spotted. Press V to find it, then stay within 3 tiles.','Đã thấy đoàn xe. Nhấn V để tìm xe rồi đi cách xe tối đa 3 ô.'))
 const e=s.worldEvent
 if(e&&!e.done&&worldEvents[e.key]&&!seen.has(e.key))return hint(e.key,'council',uiText(worldEvents[e.key][0])+' · '+t('Press K to review your options.','Nhấn K để xem các lựa chọn.'))
 if(s.ballot&&!seen.has('vote'))return hint('vote','council',t('Press K to vote on a shared blessing before time runs out.','Nhấn K bỏ phiếu chọn phúc lành cho cả đội trước khi hết giờ.'))
 if(s.night)return null
 if(standingAtStart&&!seen.has('walk'))return hint('walk',null,t('Use WASD to explore. Return to the keep before dark.','Dùng WASD để khám phá. Trở về thành trước khi trời tối.'))
 const mine=s.mines?.find(m=>near(m,4)&&revealed(s,m))
 if(mine&&!ageOf(s)&&!seen.has('mineAge'))return hint('mineAge','guild',t('Mine locked. Complete two studies near the keep with U to reach Bronze.','Mỏ chưa mở. Về gần thành, nhấn U và hoàn tất hai nghiên cứu để lên thời Đồ đồng.'))
 if(mine&&ageOf(s)&&!seen.has('mine'))return hint('mine',null,t('Clear enemies and click the mine within 3 tiles to claim it.','Dọn địch rồi nhấp mỏ khi đứng cách tối đa 3 ô.'))
 if(!seen.has('miner')&&s.build.some(b=>b.kind==='Mine'&&!b.miners&&near(b,5)))return hint('miner',null,t('Select a villager, then right-click this mine to start production.','Chọn dân làng rồi nhấp phải vào mỏ để bắt đầu khai thác.'))
 if(!seen.has('shrine')&&s.shrines?.some(o=>o.found&&!o.cleared&&!o.active&&near(o,3)))return hint('shrine',null,t('Press Enter to challenge the shrine guardian.','Nhấn Enter để thách đấu hộ vệ đền.'))
 if(!seen.has('cargo')&&s.crates?.some(o=>near(o,3)))return hint('cargo',null,t('Click the fallen cargo within 2 tiles to recover it.','Đứng cách hàng rơi tối đa 2 ô rồi nhấp để thu hồi.'))
 if(!seen.has('freight')&&s.freight?.some(o=>near(o,5)))return hint('freight',null,t('Click the supply cart to assign escorts.','Nhấp xe tiếp tế để cử lính hộ tống.'))
 if(!seen.has('gather')&&s.nodes.some(n=>n.ready<=s.tick&&near(n,1.49)&&revealed(s,n)))return hint('gather','Gather',p.auto?
  t('Stand still to gather automatically. E gathers manually.','Đứng yên để tự thu thập. Giữ E để thu thập thủ công.'):
  t('Stand still and hold E until supplies appear.','Đứng yên và giữ E đến khi nhận được tài nguyên.'))
 if(!seen.has('build')&&p.pickups?.some(o=>o.end>s.tick&&o.items[0])&&costs.Farm.every((n,i)=>n<=s.bag[i]))return hint('build','Build',t('You have enough wood for a farm. Open B → Farm to grow food.','Bạn đủ gỗ xây nông trại. Mở B → Nông trại để sản xuất thức ăn.'))
 if(!seen.has('forge')&&s.build.some(b=>b.kind==='Blacksmith'&&near(b,3)))return hint('forge',null,t('Press I to compare recipes and forge equipment.','Nhấn I để xem công thức và rèn trang bị.'))
 if(!seen.has('rations')&&s.rationTarget<100)return hint('rations','supply',t('Food is low. Press L to assign a villager to food.','Thiếu lương thực. Nhấn L để giao dân làng thu thập thức ăn.'))
 if(!seen.has('alliance')&&s.camps.some(c=>c.offer?.type==='Alliance'&&revealed(s,c)))return hint('alliance','diplomacy',t('An alliance offer is waiting. Press O to review its terms.','Có đề nghị liên minh. Nhấn O để xem điều kiện.'))
 if(near(s.build[0],3)){
  if(p.points&&!seen.has('hero'))return hint('hero','life',t('Talent point available. Press H → Hero talents.','Bạn có điểm tài năng. Nhấn H → Tài năng tướng.'))
  if(s.trophies?.length&&!trophies[p.trophy]&&!seen.has('trophy'))return hint('trophy','life',t('Press H to equip a trophy. Every fifth hit triggers it.','Nhấn H để đeo chiến lợi phẩm. Mỗi đòn thứ năm sẽ kích hoạt hiệu ứng.'))
  if(s.studies?.length===1&&!seen.has('tech'))return hint('tech','guild',t('One more study in U unlocks Bronze and keep level 2.','Hoàn tất thêm một nghiên cứu trong U để mở thời Đồ đồng và thành cấp 2.'))
 }
 return null
}

// Show a small note inside the menu the player chose. Never open a panel,
// issue an input or alter the simulation on the player's behalf.
function fieldMenuNote(section,seen,remember){
 if(!section||section.querySelector('.fieldNote'))return
 const t=fieldText
 const menus=[
  ['buildGroups',t('Choose a building you can afford. Its preview follows your cursor until you place it.','Chọn công trình đủ tài nguyên. Bản xem trước sẽ đi theo con trỏ đến khi bạn đặt.')],
  ['assignments',t('Set a shared priority for automatic workers. Choose a resource beside a villager’s name to override it.','Chọn ưu tiên chung cho dân tự động. Chọn tài nguyên cạnh tên dân làng để giao việc riêng.')],
  ['hall',t('Finish two studies per age. The first pair unlocks mines and keep level 2.','Mỗi hai nghiên cứu giúp lên một thời. Cặp đầu mở mỏ và thành cấp 2.')],
  ['classes',t('Change class near the keep. Compare the Z skill before choosing.','Đổi lớp khi gần thành. Hãy so sánh kỹ năng Z trước khi chọn.')],
  ['armyPanel',t('Select a soldier to compare promotions and available specialist training.','Chọn lính để xem thăng cấp và các hướng huấn luyện.')],
  ['jobs',t('Open the map and follow the gold route. The wagon waits if you move too far away.','Mở bản đồ và theo đường vàng. Xe sẽ đợi nếu bạn đi quá xa.')],
  ['forge',t('Choose a weapon to compare its stats and required materials.','Chọn vũ khí để so sánh chỉ số và nguyên liệu cần thiết.')],
  ['embassy',t('Trade to build trust. Allied kingdoms can send soldiers to your keep.','Giao thương để tăng tín nhiệm. Đồng minh có thể gửi lính đến thành.')],
  ['overview',t('Use the map to find roads, camps and your teammates. M returns to play.','Tìm đường, trại và đồng đội trên bản đồ. Nhấn M để quay lại.')],
  ['upgradePreview',t('Compare the next level and cost. Locked upgrades explain what you still need.','So sánh cấp tiếp theo và chi phí. Xem điều kiện còn thiếu nếu nâng cấp bị khóa.')]
 ]
 const entry=menus.find(([id])=>section.querySelector('#'+id))
 if(!entry||seen.has('menu-'+entry[0]))return
 const note=document.createElement('p')
 note.className='fieldNote';note.translate=false;note.textContent=entry[1]
 section.querySelector('h2')?.after(note)
 remember('menu-'+entry[0])
}

function startFieldGuide(){
 const guide=guidedHud(),key='pinewatch.encounters.v1',seen=new Set()
 try{for(const name of JSON.parse(localStorage.getItem(key)||'[]'))seen.add(name)}catch{}
 function remember(name){
  seen.add(name)
  try{localStorage.setItem(key,JSON.stringify([...seen]))}catch{}
 }
 const tip=document.createElement('aside'),message=document.createElement('span'),close=document.createElement('button')
 tip.id='fieldTip';tip.translate=false;tip.hidden=true
 message.setAttribute('role','status')
 close.textContent='×';close.setAttribute('aria-label',fieldText('Dismiss tip','Đóng gợi ý'))
 tip.append(message,close);document.body.append(tip)
 let active,marked,origin,shownAt=0,quietUntil=0
 function hide(now,acknowledged=false){
  if(!active)return
  if(acknowledged||now-shownAt>=4000)remember(active)
  marked?.removeAttribute('data-field-focus')
  marked=null;active=null;tip.hidden=true
  quietUntil=now+1500
 }
 close.onclick=()=>hide(performance.now(),true)
 const help=$('help'),original=help.onclick
 help.onclick=()=>{
  original()
  const toggle=document.createElement('button')
  toggle.translate=false
  toggle.textContent=guide.enabled?fieldText('Show all controls and turn off tips','Hiện tất cả nút và tắt gợi ý'):fieldText('Enable guided play','Bật gợi ý khi chơi')
  toggle.onclick=()=>{guide.toggle();hide(performance.now());panel.close()}
  panel.querySelector('section').prepend(toggle)
 }
 function update(){
  guide.update()
  const now=performance.now()
  if(!guide.enabled||s.over||!p?.hp||paused||document.hidden){hide(now);return}
  if(panel.open){
   hide(now)
   fieldMenuNote(panel.querySelector('section'),seen,remember)
   return
  }
  origin??={x:p.x,y:p.y}
  if(!seen.has('walk')&&dist(origin,p)>=1.5){
   remember('walk')
   if(active==='walk'){hide(now);quietUntil=now}
  }
  const acted=active==='gather'&&p.pickups?.some(o=>o.end>s.tick)||
   active==='build'&&!!place||active==='repairs'&&p.repair
  if(active&&(acted||now-shownAt>=12000))hide(now,true)
  const next=fieldHint(s,p,seen,place,!seen.has('walk')&&s.day===1&&s.tick<300)
  if(next&&active===next.key){
   if(message.textContent!==next.text)message.textContent=next.text
   return
  }
  hide(now)
  if(!next||!next.urgent&&now<quietUntil)return
  active=next.key;shownAt=now
  marked=next.control?$(next.control):null
  marked?.setAttribute('data-field-focus','')
  message.textContent=next.text
  tip.hidden=false
 }
 update()
 setInterval(update,300)
}
