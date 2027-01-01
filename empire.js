// Render progression from the authoritative state. Rebuild only on meaningful changes.
function royalPanel(b){
 const root=$('royalPanel')
 if(!root||b.kind!=='Keep')return
 const left=Math.ceil(((s.policyEnd||0)-s.tick)/20),wait=Math.max(0,Math.ceil(((s.decreeAt||0)-s.tick)/20))
 const near=!!p.hp&&dist(p,b)<=3
 const votes=landmarks.map((_,i)=>policyVotes(s,i))
 const landmark=landmarks[s.policy],built=landmark&&s.build.some(o=>o.kind===landmark&&o.hp)
 const key=JSON.stringify([b.lv,built,s.policy,near,votes,p.policyVote,Math.max(left,0),wait])
 if(root.dataset.key===key)return
 root.dataset.key=key
 const powerHint=i=>kingdomPowers[i]?'<strong>Z · '+kingdomPowers[i][0]+'</strong><small>'+kingdomPowers[i][1]+'</small>':''
 const [title,bonus]=royalStages[b.lv-1]
 root.innerHTML='<b>'+title+' · '+(b.lv>=8?royalEra(b.lv):ages[ageOf(s)]+' Age')+'</b><small>'+bonus+'</small>'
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
function updateCareer(){
 const root=$('career')
 if(!root)return
 const level=heroRank(p,s),near=!!p.hp&&dist(p,s.build[0])<=3,points=pathPoints(p,s)
 const key=JSON.stringify([level,near,p.profession,p.paths,p.focusPath])
 if(root.dataset.key===key)return
 root.dataset.key=key
 const path=paths[p.profession]
 const track=[[5,'+2 attack · +2 HP / 3s'],[10,path[0]],[15,'1 · '+path[2]],[20,'Specialization'],[25,'2 · '+path[3]],[30,'Crown'],[40,'Awakening · +50%'],[50,path[1]+' · +100%']]
 root.innerHTML='<header><b>'+heroTitle(p,s)+' · '+level+'/50</b><strong>'+points+' · Skill points</strong></header>'+
  '<div class=milestones>'+track.map(([n,label])=>'<span class="'+(level>=n?'earned':'')+'">'+(level>=n?'✓ ':'')+n+' · '+label+'</span>').join('')+'</div>'+
  '<small>'+path[4]+'</small><p>'+(near?'One point every five levels. Choose carefully.':'Return to keep')+'</p>'
 const grid=document.createElement('div');grid.className='pathGrid'
 branches.forEach(([,name,hint],index)=>{
  const rank=branch(p,index),box=document.createElement('div'),buy=document.createElement('button')
  buy.innerHTML='<b>'+name+' · '+rank+'/5</b><small>'+hint+'</small>'
  buy.disabled=!near||points<=0||rank>=5
  buy.onclick=()=>send('Branch',{index,rank});box.append(buy)
  if(level>=20){
   const choose=document.createElement('button')
   choose.textContent=(p.focusPath===index?'✓ ':'')+['+8 attack','−10% damage taken','−20% skill cooldowns'][index]
   choose.disabled=!near||p.focusPath===index;choose.onclick=()=>send('FocusPath',{index});box.append(choose)
  }
  grid.append(box)
 })
 root.append(grid)
}
function updatePowers(){
 const level=heroRank(p,s)
 for(const [i,id] of ['Technique','Ultimate'].entries()){
  const btn=$(id)
  btn.hidden=level<(i?25:15)||tutorialMode
  if(btn.hidden)continue
  const wait=Math.ceil(((p[i?'ultimateAt':'techniqueAt']||0)-s.tick)/20)
  btn.disabled=!p.hp||wait>0;btn.title=uiText(paths[p.profession][4])
  const title=paths[p.profession][i+2],key=title+Math.max(0,wait)
  if(btn.dataset.key===key)continue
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
