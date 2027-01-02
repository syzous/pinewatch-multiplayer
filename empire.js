// Render progression from the authoritative state. Rebuild only on meaningful changes.
function royalPanel(b){
 const root=$('royalPanel')
 if(!root||b.kind!=='Keep')return
 const left=Math.ceil(((s.policyEnd||0)-s.tick)/20),wait=Math.max(0,Math.ceil(((s.decreeAt||0)-s.tick)/20))
 const near=!!p.hp&&dist(p,b)<=3
 const votes=landmarks.map((_,i)=>policyVotes(s,i))
 const landmark=landmarks[s.policy],built=landmark&&s.build.some(o=>o.kind===landmark&&o.hp)
 const key=JSON.stringify([s.crownHunt,s.crownWins,s.crownDay===s.day,b.lv,built,s.policy,near,votes,p.policyVote,Math.max(left,0),wait])
 if(root.dataset.key===key)return
 root.dataset.key=key
 const powerHint=i=>kingdomPowers[i]?'<strong>Z · '+kingdomPowers[i][0]+'</strong><small>'+kingdomPowers[i][1]+'</small>':''
 const [title,bonus]=royalStages[b.lv-1]
 root.innerHTML='<b>'+title+' · '+(b.lv>=8?royalEra(b.lv):ages[ageOf(s)]+' Age')+'</b><small>'+bonus+'</small>'
 if(b.lv>=8){
  const hunt=s.crownHunt,won=s.crownDay===s.day
  const card=document.createElement('article')
  const clue=hunt?raidSides[hunt.side].name+' · '+hunt.room+'/3 · '+(hunt.open?'Hold E to loot':'Clear three chambers and break the entrance.'):
   won?'Horde reduced tonight. Return tomorrow.':'Scout the frontier for heirlooms. Clear before dusk to weaken the horde.'
  card.innerHTML='<b>♛ Crown vault · '+(s.crownWins||0)+' ✓</b><small>'+clue+'</small>'
  if(!hunt&&!won){
   const start=document.createElement('button')
   start.textContent=near?'Start hunt':'Return to keep'
   start.disabled=!near;start.onclick=()=>send('CrownHunt');card.append(start)
  }
  root.append(card)
 }
 if(b.lv>=7){
  if(s.policy==null){
   const note=document.createElement('p')
   note.textContent=!near?'Return to keep':left>0?'Kingdom vote · '+left+'s':'Choose a kingdom specialization · Permanent for this match'
   root.append(note)
   const cards=document.createElement('div')
   cards.className='pathGrid';root.append(cards)
   landmarks.forEach((kind,index)=>{
    const [,name,desc]=policies[index]
    const button=document.createElement('button')
    button.innerHTML='<span><b>'+name+' · '+votes[index]+'</b><small>'+desc+'</small>'+powerHint(index)+'<strong>'+kind+'</strong><small>'+plans.get(kind)[3]+'</small><small>'+price(kind)+'</small></span>'
    button.prepend(kingdomPreview(index));button.disabled=!near||p.policyVote===index
    button.classList.toggle('on',p.policyVote===index)
    button.onclick=()=>send('Policy',{index});cards.append(button)
   })
  }else{
   const [,name,desc]=policies[s.policy]
   root.insertAdjacentHTML('beforeend','<b>⚑ '+name+'</b><small>'+desc+'</small>'+powerHint(s.policy))
   if(landmark){
    const button=document.createElement('button')
    button.innerHTML='<span><b>'+landmark+(built?' ✓':' · B')+'</b><small>'+plans.get(landmark)[3]+'</small><small>'+price(landmark)+'</small></span>'
    button.prepend(icon(landmark))
    button.disabled=built
    button.onclick=()=>{panel.close();cancel();place=landmark}
    root.append(button)
   }
  }
 }
 if(b.lv===15){
  const button=document.createElement('button')
  button.textContent='Royal decree · 40% HP'+(wait?' · '+wait+'s':'')
  button.disabled=!near||wait>0;button.onclick=()=>send('Decree');root.append(button)
 }
}
const heroCopy=(en,vi)=>document.documentElement.lang==='vi'?vi:en
const classAdvice=[
 ['Guard the breach. Stand near the gate to shield both the wall and your troops.','Giữ cửa thành. Đứng sát cổng để bảo vệ cả tường lẫn binh lính.'],
 ['Fight behind the front line. Switch to the bow before Quickdraw.','Đứng sau hàng đầu. Đổi sang cung trước khi dùng Liên xạ.'],
 ['Stay in the middle of the squad so Bloom reaches more allies.','Đứng giữa đội hình để Nở hoa hồi máu cho nhiều đồng minh.'],
 ['Aim at clustered enemies so lightning can jump between them.','Nhắm vào nhóm địch đứng sát nhau để sét lan nhiều lần.'],
 ['Meet dense waves at a narrow gate and cleave across the front.','Chặn đại quân ở cổng hẹp để chém lan trúng nhiều địch.'],
 ['Hunt wounded targets. Save your dash for the escape.','Săn địch ít máu. Giữ Lướt để rút lui.'],
 ['Stay behind wounded guards. Save your ultimate for fallen heroes.','Theo sau lính bị thương. Giữ chiêu cuối để cứu đồng đội gục ngã.'],
 ['Keep moving along the edge of the fight while spirits attack.','Di chuyển quanh rìa trận đánh để linh thú tấn công.'],
 ['Hold between damaged towers and gates to repair several at once.','Đứng giữa tháp và cổng bị hỏng để sửa nhiều công trình cùng lúc.']
]
function growthText(i,steps){
 const v=heroCopy
 return [
  '−'+steps+'% '+v('damage taken','sát thương nhận vào'),
  '+'+steps*2+' '+v('ranged damage','sát thương tầm xa'),
  '+'+steps+' HP / '+v('pulse','nhịp'),
  '+'+steps*2+' '+v('per lightning strike','mỗi tia sét'),
  '+'+steps*2+' '+v('melee damage','sát thương cận chiến'),
  '+'+steps*2+'% '+v('critical chance','tỉ lệ chí mạng'),
  '+'+steps*3+' HP / '+v('pulse','nhịp'),
  '+'+steps*2+' '+v('per spirit','mỗi linh thú'),
  '+'+steps*3+' HP / '+v('repair pulse','nhịp sửa chữa')
 ][i]
}
function skillDetail(ultimate){
 const v=heroCopy,i=p.profession,stats=specialStats(p,s,ultimate)
 const {amount,support,radius,targets,cooldown}=stats
 return (support?'+'+amount+' HP':amount+' × '+targets+' '+v('targets max','mục tiêu tối đa'))+
  ' · '+radius+' '+v('tiles','ô')+' · '+cooldown+'s '+v('cooldown','hồi chiêu')+'<br>'+
  (support?([0,8].includes(i)?v('Heals allies and repairs structures.','Hồi máu đồng minh và sửa công trình.'):
    ultimate?v('Heals allies and revives fallen heroes.','Hồi máu đồng minh và hồi sinh anh hùng.'):v('Heals nearby allies.','Hồi máu đồng minh ở gần.')):
    v('Hits the closest enemies.','Đánh các mục tiêu gần nhất.')+([3,5].includes(i)?' '+v('Slows for ','Làm chậm ')+(ultimate?5:2.5)+'s.':''))+(stats.node?' · '+nodeLabel(stats.node):'')
}
function updateProfile(){
 const root=$('profile')
 if(!root)return
 const v=heroCopy,lv=heroRank(p,s),i=p.profession,job=heroClasses[i],path=paths[i],steps=classStep(p,s)
 const atk=gun=>boosted(heroPower({...p,gun},s),boon(s,'valor'))
 const stats=[[weaponKit(p)[0],atk(false)],[weaponKit(p)[1],atk(true)],[v('Critical chance','Tỉ lệ chí mạng'),heroCrit(p,s)+'%'],
  [v('Damage reduction','Giảm sát thương'),heroGuard(p,s)+'%'],[v('Armor & shield','Giáp và khiên'), '−'+worn(p,2)*5+'% · −'+worn(p,3)],
  [v('Recovery','Hồi máu'),'+'+heroRegen(p,s)+' HP / 3s']]
 const key=JSON.stringify([i,lv,stats,p.disciplines,p.gun,p.talents,p.forks,p.paths,p.focusPath,p.empowered,p.relic,p.lootStats,s.policy,s.build[0].lv,abilityCooldown(p,s),v('en','vi')])
 if(root.dataset.key===key)return
 root.dataset.key=key
 const next=5*(steps+1)
 const skill=(key,name,min,desc)=>'<div class="skillLine '+(lv<min?'future':'')+'"><kbd>'+key+'</kbd><div><b>'+name+'</b><small>'+desc+'</small></div><em>'+(lv<min?'🔒 Lv '+min:'✓')+'</em></div>'
 root.innerHTML='<header><b>'+job.name+' · '+heroTitle(p,s)+'</b><strong>'+v('Every 5 levels','Mỗi 5 cấp')+' · '+growthText(i,1)+'</strong></header>'+
  '<p>'+v(...classAdvice[i])+'</p><div class=heroStats>'+stats.map(([name,value],n)=>'<div class="'+(n===+!!p.gun?'current':'')+'"><small>'+name+'</small><b>'+value+'</b></div>').join('')+'</div>'+
  '<p>'+v('F switches weapons. Each hero level adds 1 attack. Team levels give 8 HP.','F đổi vũ khí. Mỗi cấp cá nhân thêm 1 công. Mỗi cấp đội thêm 8 máu.')+'</p>'+
  '<p>'+v('Class bonus','Thưởng theo lớp')+' · '+growthText(i,steps)+(lv<50?' → Lv '+next+' · '+growthText(i,steps+1)+' · +1 '+v('skill point','điểm kỹ năng'):'')+'</p>'+
  skill('Z',job.skill,1,classDescription(i,mastery(p))+' · '+abilitySeconds(p,s)+'s '+v('active','hiệu lực')+' · '+abilityCooldown(p,s)+'s '+v('cooldown','hồi chiêu'))+
  skill('1',path[2],15,skillDetail(false))+skill('2',path[3],25,skillDetail(true))+
  (kingdomPowers[s.policy]?'<small>Z · '+kingdomPowers[s.policy].join(' · ')+'</small>':'')
}
// Small line emblems stay legible at a glance, even on locked tiers.
const nodeMarks={
 wide:'M12 3a9 9 0 1 0 .01 0 M12 8a4 4 0 1 0 .01 0',
 ward:'M12 2L21 6Q21 18 12 22Q3 18 3 6Z M12 3V21',
 scope:'M12 5a7 7 0 1 0 .01 0 M12 1V9M12 15V23M1 12H9M15 12H23',
 haste:'M3 5L10 12L3 19M12 5L19 12L12 19',
 pulse:'M2 12H7L10 3L14 21L17 12H22',
 chain:'M14 2L4 14H11L9 22L20 9H13Z',
 leech:'M12 3Q-3 21 12 21Q27 21 12 3ZM9 15H15M12 12V18',
 finish:'M3 3L7 4L20 17M14 19L19 14M21 3L17 4L4 17M5 14L10 19',
 patient:'M4 20L5 14Q8 11 11 14L12 20ZM8 4a3 3 0 1 0 .01 0M14 9H22M18 5V13',
 pack:'M5 9L4 5M10 6V2M15 6L16 2M20 9L21 5M6 16Q12 4 18 16Q21 22 12 19Q3 22 6 16Z',
 reach:'M3 10V3H10M14 3H21V10M21 14V21H14M10 21H3V14M12 9V15M9 12H15',
 guard:'M12 2L21 6Q21 18 12 22Q3 18 3 6ZM8 11H16M12 7V15',
 mend:'M8 3H16V8H21V16H16V21H8V16H3V8H8Z',
 fortify:'M3 21V5H7V9H10V5H14V9H17V5H21V21ZM12 12V18M9 15H15',
 purify:'M12 2Q12 11 21 12Q12 13 12 22Q12 13 3 12Q12 11 12 2ZM19 3V7M17 5H21',
 power:'M4 20L8 16M4 12L12 20M7 14L17 3L21 3L21 7L10 17',
 scatter:'M12 21V3M8 7L12 3L16 7M12 21L3 9V14M3 9H8M12 21L21 9V14M21 9H16',
 snare:'M12 2V22M3 7L21 17M3 17L21 7M8 4L12 8L16 4M8 20L12 16L16 20',
 cycle:'M20 9A8 8 0 1 0 20 15M20 3V9H14M12 7V12L15 14',
 pierce:'M3 21L21 3M13 3H21V11M4 10L14 20',
 drain:'M12 21L4 13C-2 5 8 1 12 8C16 1 26 5 20 13ZM9 12H15M12 9V15'
}
const disciplineText={
 wide:['+2 tiles of radius','Tăng bán kính thêm 2 ô'],
 ward:['Immune for the first 1.5s','Miễn sát thương trong 1,5 giây đầu'],
 scope:['+2 tiles of shot range','Tăng tầm bắn thêm 2 ô'],
 haste:['Attack 0.05s faster','Đánh nhanh hơn 0,05 giây mỗi đòn'],
 pulse:['+12 per pulse','Thêm 12 mỗi nhịp'],
 chain:['Lightning jumps twice more','Sét lan thêm 2 mục tiêu'],
 leech:['Heal 2 HP per enemy hit','Hồi 2 máu mỗi địch trúng đòn'],
 finish:['Execute below 75% HP','Kết liễu khi địch dưới 75% máu'],
 patient:['Restore one extra target','Phục hồi thêm 1 mục tiêu'],
 pack:['One more spirit strikes','Thêm 1 linh thú tấn công'],
 reach:['+2 tiles of radius','Tăng bán kính thêm 2 ô'],
 guard:['Allies immune for 1.5s','Đồng minh miễn sát thương 1,5 giây'],
 mend:['+25% restoration','Tăng phục hồi 25%'],
 fortify:['Double structure repair','Sửa công trình gấp đôi'],
 purify:['Clear troop wounds','Xóa vết thương của quân lính'],
 power:['+25% damage','Tăng sát thương 25%'],
 scatter:['Hit 5 more enemies','Đánh thêm 5 mục tiêu'],
 snare:['Slow enemies for 3s','Làm chậm địch 3 giây'],
 cycle:['25% shorter cooldown','Giảm 25% hồi chiêu'],
 pierce:['Double damage to nearest foe','Gấp đôi sát thương lên địch gần nhất'],
 drain:['Heal 5 HP per enemy hit','Hồi 5 máu mỗi địch trúng đòn']
}
function nodeLabel(code){return heroCopy(...disciplineText[code])}
function updateCareer(){
 const root=$('career')
 if(!root)return
 const i=p.profession,v=heroCopy,level=heroRank(p,s),near=p.hp>0&&dist(p,s.build[0])<=3
 const route=p.disciplines?.[i]||[],busy=skillActive(p,s.tick),points=pathPoints(p,s)
 const key=JSON.stringify([i,level,near,busy,route,points,v('en','vi')])
 if(root.dataset.key!==key){
  root.dataset.key=key
  const job=heroClasses[i],names=[job.skill,paths[i][2],paths[i][3]]
  root.innerHTML='<div class=treeSwitch><button>'+v('Class paths','Nhánh theo lớp')+'</button><button>'+v('Shared training','Huấn luyện chung')+' · '+points+'</button></div><section id=classTree></section><section id=sharedTree class=empire></section>'
  const tree=$('classTree'),training=$('sharedTree'),buttons=root.querySelectorAll('.treeSwitch button')
  function show(trainingOpen){
   root.dataset.training=+trainingOpen
   tree.hidden=trainingOpen;training.style.display=trainingOpen?'grid':'none'
   buttons.forEach((btn,j)=>btn.setAttribute('aria-pressed',j===+trainingOpen))
  }
  buttons.forEach((btn,j)=>btn.onclick=()=>show(!!j))
  show(root.dataset.training==='1')
  tree.innerHTML='<header><div><b>'+job.name+' · Lv '+level+'</b><small>'+v('Choose one per row. Mix paths freely at the Keep.','Chọn một ô mỗi hàng. Đổi nhánh tự do tại thành chính.')+'</small></div></header>'
  tree.firstElementChild.prepend(heroPortrait(i))
  if(!near||busy)tree.insertAdjacentHTML('beforeend','<strong>'+(near?v('Wait for Z to end','Chờ kỹ năng Z kết thúc'):v('Return to the Keep to choose','Về thành chính để chọn'))+'</strong>')
  disciplineLevels.forEach((min,index)=>{
   const row=document.createElement('div'),ready=level>=min&&(!index||route[index-1]!=null)
   row.className='treeTier'
   row.innerHTML='<div class=tierSkill><kbd>'+['Z','1','2'][index]+'</kbd><span>'+names[index]+'</span><small>'+(level<min?'🔒 Lv '+min:!ready?v('Choose above','Chọn hàng trên'):'Lv '+min)+'</small></div>'
   disciplines[i].forEach(([en,vi,...codes],choice)=>{
    const btn=document.createElement('button'),selected=route[index]===choice
    btn.innerHTML='<svg class=nodeMark aria-hidden="true" viewBox="0 0 24 24"><path d="'+nodeMarks[codes[index]]+'"/></svg><b>'+(selected?'✓ ':'')+v(en,vi)+'</b><small>'+nodeLabel(codes[index])+'</small>'
    btn.setAttribute('aria-pressed',selected)
    btn.disabled=!near||busy||!ready||selected
    btn.onclick=()=>send('Discipline',{profession:i,index,choice})
    row.append(btn)
   })
   if(index){
    const lines=[0,1].flatMap(a=>[0,1].map(b=>'<line x1="'+(a?80:20)+'" y1="0" x2="'+(b?80:20)+'" y2="22" stroke="'+(route[index-1]===a&&route[index]===b?'#ffd778':'#568086')+'" stroke-width="2" vector-effect="non-scaling-stroke"/>'))
    row.insertAdjacentHTML('beforeend','<svg aria-hidden="true" viewBox="0 0 100 22" preserveAspectRatio="none">'+lines.join('')+'</svg>')
   }
   tree.append(row)
  })
 }
 updateTraining()
}
function updateTraining(){
 const root=$('sharedTree')

 if(!root)return
 const level=heroRank(p,s),near=!!p.hp&&dist(p,s.build[0])<=3,points=pathPoints(p,s),v=heroCopy
 const key=JSON.stringify([level,near,p.profession,p.paths,p.focusPath,p.forks,p.points,v('en','vi')])
 if(root.dataset.key===key)return
 root.dataset.key=key
 const path=paths[p.profession]
 const track=[[5,'+2 attack · +2 HP / 3s'],[10,path[0]],[15,'1 · '+path[2]],[20,'Specialization'],[25,'2 · '+path[3]],[30,'Crown'],[40,'Awakening · +50%'],[50,path[1]+' · +100%']]
 root.innerHTML='<header><b>'+points+' · Skill points</b><button id=goTalents>Hero talents · '+p.points+'</button></header>'+
  '<p>'+v('Earn 1 point every 5 levels. At rank 2, choose one bonus per branch. Switch bonuses freely at the Keep. Spent ranks are permanent.','Mỗi 5 cấp nhận 1 điểm. Từ bậc 2, chọn một thưởng mỗi nhánh. Đổi thưởng miễn phí tại thành chính. Không thể hoàn bậc.')+'</p>'+
  (near?'':'<strong>Return to keep</strong>')
 $('goTalents').onclick=talentView
 const grid=document.createElement('div');grid.className='pathGrid'
 const choices=[['+8 '+v('melee damage','công cận chiến'),'+8 '+v('ranged damage','công tầm xa')],
  ['−6% '+v('damage taken','sát thương nhận'),'+6 HP / 3s'],[v('+20% power · 1 & 2','+20% sức mạnh · 1 & 2'),'+2s · Z']]
 branches.forEach(([,name,hint],index)=>{
  const rank=branch(p,index),box=document.createElement('div'),buy=document.createElement('button')
  buy.innerHTML='<b>'+name+' · '+rank+'/5</b><span>'+'◆'.repeat(rank)+'◇'.repeat(5-rank)+'</span><small>'+hint+'</small><strong>'+(rank===5?'MAX':'+1 · '+v('1 point','1 điểm'))+'</strong>'
  buy.disabled=!near||points<=0||rank>=5
  buy.onclick=()=>send('Branch',{index,rank});box.append(buy)
  const split=document.createElement('div');split.className='forkRow'
  choices[index].forEach((text,choice)=>{
   const b=document.createElement('button'),active=fork(p,index)===choice
   b.textContent=(active?'✓ ':rank<2?'🔒 ':'')+text;b.disabled=!near||rank<2||active
   b.setAttribute('aria-pressed',active);b.onclick=()=>send('Fork',{index,choice});split.append(b)
  })
  box.append(split);grid.append(box)
 })
 root.append(grid)
 const focus=document.createElement('div');focus.className='focusRow'
 ;['+8 attack','−10% damage taken',v('−20% cooldown · 1 & 2','−20% hồi chiêu · 1 & 2')].forEach((text,index)=>{
  const b=document.createElement('button')
  b.textContent=(p.focusPath===index?'✓ ':'')+text;b.disabled=!near||level<20||p.focusPath===index
  b.setAttribute('aria-pressed',p.focusPath===index);b.onclick=()=>send('FocusPath',{index});focus.append(b)
 })
 root.insertAdjacentHTML('beforeend','<b>Lv 20 · '+v('Choose one specialization','Chọn một chuyên môn')+'</b>')
 root.append(focus)
 root.insertAdjacentHTML('beforeend','<div class=milestones>'+track.map(([n,label])=>'<span class="'+(level>=n?'earned':'')+'">'+(level>=n?'✓ ':'')+n+' · '+label+'</span>').join('')+'</div>')
}
function updatePowers(){
 const level=heroRank(p,s)
 for(const [i,id] of ['Technique','Ultimate'].entries()){
  const btn=$(id)
  btn.hidden=level<(i?25:15)||tutorialMode
  if(btn.hidden)continue
  const wait=Math.ceil(((p[i?'ultimateAt':'techniqueAt']||0)-s.tick)/20)
  btn.disabled=!p.hp||wait>0
  const title=paths[p.profession][i+2],key=[title,skillNode(p,i+1),Math.max(0,wait),level,p.focusPath,fork(p,2),heroPower(p,s),s.build[0].lv,document.documentElement.lang].join('/')
  if(btn.dataset.key===key)continue
  btn.title=uiText(skillDetail(!!i).replace('<br>',' · '))
  btn.dataset.key=key;btn.querySelector('span').textContent=title
  btn.querySelector('kbd').textContent=wait>0?wait+'s':String(i+1)
 }
}
function vaultView(){
 show('Heirlooms','<article id=heirlooms class=empire></article><button id=backForge>← Inventory · I</button>')
 $('backForge').onclick=inventoryView
 updateVault()
}
function updateVault(){
 const root=$('heirlooms')
 if(!root||!panel.open)return
 const home=s.build[0],near=!!p.hp&&dist(p,home)<=3,items=p.hoard||[],shards=p.shards||0
 const friends=s.players.filter(o=>o!==p&&o.hp&&!o.offline&&dist(o,home)<=3)
 const selected=items.find(o=>o.id===+root.dataset.item)||items.at(-1)
 const key=JSON.stringify([near,items,p.wearing,p.wildTrophies,shards,home.lv,selected?.id,friends.map(o=>o.id),lootSlots(p,s)])
 if(root.dataset.key===key)return
 root.dataset.key=key
 root.innerHTML='<header><b>Heirlooms · '+items.length+'/18</b><strong>◆ '+shards+' Shards</strong></header>'+
  '<small>Loot caches, captains, beasts and bosses. Extra drops become shards when full.</small>'+
  '<small>Sunfire ×2 · +12 Attack　 Moonveil ×2 · +8% Damage reduction　 Stormglass ×2 · +15% Critical chance</small>'+
  '<p>'+(!near?'Return to keep':lootSlots(p,s)<3?'Crown · Lv 30':'✓ Crown')+'</p>'
 const act=(parent,label,disabled,fn)=>{
  const b=document.createElement('button');b.textContent=label;b.disabled=disabled;b.onclick=fn;parent.append(b);return b
 }
 const craft=act(root,'Masterwork · 12 ◆ · Keep Lv 11',!near||home.lv<11||shards<12||items.length>=18,()=>send('Heirloom',{op:'craft',shards}))
 craft.title=uiText('Legendary')+' / '+uiText('Mythical')
 if(p.wildTrophies?.length){
  const label=document.createElement('strong');label.textContent=uiText('Wild trophies');root.append(label)
  for(const boss of p.wildTrophies){
   const [name,slot,,stat,n]=lordGear[boss]
   act(root,uiText(name)+' · '+uiText(heirloomSlots[slot])+' · '+uiText(affixes[stat])+' +'+n+(['','%','','%'][stat])+' · 12 ◆',
    !near||shards<12||items.length>=18,()=>send('Heirloom',{op:'wildCraft',boss,shards}))
  }
 }
 if(!selected)return
 const list=document.createElement('nav');list.className='lootList'
 items.forEach(o=>{
  const b=act(list,(equippedLoot(p,o)?'✓ ':'')+(o.origin?lordGear[o.origin][0]:housesOfOld[o.house])+' · '+heirloomSlots[o.slot]+' +'+o.plus,false,()=>{root.dataset.item=o.id;updateVault()})
  b.style.color=lootColors[o.grade];b.classList.toggle('chosen',o===selected)
 })
 root.append(list)
 const equipped=equippedLoot(p,selected)
 const invoke=(op,extra={})=>send('Heirloom',{op,target:selected.id,revision:selected.revision,...extra})
 const detail=document.createElement('div');detail.className='lootDetail'
 const compare=items.find(o=>o.slot===selected.slot&&equippedLoot(p,o))
 const describe=o=>{
  const box=document.createElement('div')
  box.innerHTML='<b style="color:'+lootColors[o.grade]+'">'+lootGrades[o.grade]+' · '+(o.origin?lordGear[o.origin][0]:housesOfOld[o.house])+' · '+heirloomSlots[o.slot]+' +'+o.plus+'</b>'+
   (o.origin?'<small>✦ '+housesOfOld[o.house]+' · '+affixes[lordGear[o.origin][3]]+' +'+lordGear[o.origin][4]+['','%','','%'][lordGear[o.origin][3]]+'</small>':'')+
   o.rolls.map(([i,n])=>'<small>'+affixes[i]+' +'+n+['','%','','%','s'][i]+'</small>').join('')+
   (o.plus?'<small>Attack +'+o.plus+'</small>':'')+(o.gem!=null?'<small>◆ '+affixes[o.gem]+' +2</small>':'')+
   (o.grade===5?'<small>Every fifth hit slows and deals 45 bonus damage.</small>':'')
  if(equippedLoot(p,o))box.prepend('✓ ')
  detail.append(box)
 }
 if(compare&&!equipped)describe(compare)
 describe(selected);root.append(detail)
 const controls=document.createElement('div');controls.className='lootActions'
 act(controls,equipped?'Unequip':'Equip',!near||selected.slot>=lootSlots(p,s),()=>invoke('wear'))
 act(controls,'Enhance · '+lootCost(selected)+' ◆',!near||selected.plus>=15||shards<lootCost(selected),()=>invoke('enhance'))
 act(controls,'Reroll · 3 ◆',!near||shards<3,()=>invoke('reroll'))
 for(const gem of [0,1,2])act(controls,'Gem · '+affixes[gem]+' · 4 ◆',!near||shards<4||selected.gem===gem,()=>invoke('socket',{gem}))
 function confirmAction(label,fn){
  controls.replaceChildren()
  act(controls,'✓ '+label,false,fn)
  act(controls,'Cancel',false,()=>{delete root.dataset.key;updateVault()})
 }
 if(!equipped){
  const label='Dismantle · +'+(selected.grade+1+selected.plus)+' ◆'
  act(controls,label,!near,()=>confirmAction(label,()=>invoke('salvage')))
  for(const other of friends){
   const text='Gift → P'+other.id
   act(controls,text,!near||other.hoard?.length>=18,()=>confirmAction(text,()=>invoke('gift',{to:other.id})))
  }
 }
 root.append(controls)
}
