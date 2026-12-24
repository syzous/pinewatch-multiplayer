// Describe the simulation's live requirements without starting a purchase or study.
function ageAdvice(state,hero,target){
 const current=ageOf(state),done=state.studies.length,active=state.research?.index
 const required=2*target
 const candidates=studies.map((study,i)=>i).filter(i=>{
  const item=studies[i]
  return i!==active&&!state.studies.includes(i)&&(!(i%2)||state.studies.includes(i-1))&&studyGoalMet(state,item)
 })
 const affordable=i=>studies[i].cost.every((n,k)=>n<=state.bag[k])
 candidates.sort((a,b)=>Number(affordable(b))-Number(affordable(a))||studyTime(a)-studyTime(b))
 return {current,target,done,required,remaining:Math.max(0,required-done),active,
  nearby:dist(hero,state.build[0])<=3,choices:candidates.slice(0,Math.min(2,Math.max(0,required-done-Number(active!=null))))}
}
function resourceAdvice(state,cost){
 const sources=[
  'Hold E beside a tree or build a Sawmill.',
  'Hold E beside gold ore or defeat enemies.',
  'Hold E beside silver ore or defeat a boss.',
  'Hold E beside water or use Auto on a riverbank.',
  'Gather berries or build a Farm.'
 ]
 const rows=[]
 cost.forEach((amount,k)=>{
  const missing=amount-state.bag[k]
  if(missing>0)rows.push({art:goods[k],title:'Missing · '+missing+' '+goods[k],body:sources[k]})
 })
 const extra=extraStorage(state,cost)
 if(extra)
  rows.unshift({art:'Warehouse',title:'Additional Warehouse levels needed · '+extra,body:'Build or upgrade a Warehouse before gathering the full cost.'})
 return rows
}
function ageRows(state,hero,target,hall=false){
 const a=ageAdvice(state,hero,target)
 const name=ages[target]+' Age'
 const rows=[{art:'Keep',lv:state.build[0].lv,title:name+' · '+a.done+' / '+a.required+' projects completed',
  body:'Each age raises the building level cap. '+ages[a.current]+' Age · Lv '+ageCaps[a.current]+' → '+name+' · Lv '+ageCaps[target],
  progress:[a.done,a.required]}]
 rows.push({art:'ResearchRange',title:a.nearby?'✓ Within research range':'Move within 3 tiles of the keep to start research.',
  body:'Complete any two projects per age. Research is shared by the whole team.'})
 if(target===3&&state.build[0].lv>=5){
  const levels=warehouseLevels(state)
  rows.push({art:'Warehouse',title:'Imperial logistics · '+Math.min(3,levels)+' / 3',
   body:imperialLogistics(state)?'Field requirements waived. Finish the remaining research below.':'Build or upgrade Warehouses to three combined levels to bypass banner, chest and caravan requirements.',
   progress:[Math.min(3,levels),3]})
 }
 if(a.active!=null){
  const study=studies[a.active]
  rows.push({art:study.icon,title:'Researching · '+study.name,body:'Wait for the current project to finish.'})
 }
 if(hall&&a.choices.length&&a.active==null){
  const first=studies[a.choices[0]]
  const needs=resourceAdvice(state,first.cost)
  for(const row of needs)rows.push({...row,title:first.name+' · '+row.title})
 }
 if(!hall&&a.choices.length){
  for(const i of a.choices){
   const study=studies[i]
   rows.push({suggested:true,art:study.icon,title:'Suggested · '+study.name,body:price(study.cost)+' · '+studyTime(i)/20+'s'})
  }
 }
 return rows
}
function guideContent(context){
 const age=ageOf(s),keep=s.build[0]
 const rows=[]
 let target,action,label
 const add=(art,title,body,lv=1)=>rows.push({art,title,body,lv})
 const keepLevel=level=>{
  add('Keep','Keep Lv '+keep.lv+' → '+level,'Select the central house, then upgrade it to unlock this building.',keep.lv)
  action=()=>inspect(s.build[0]);label='View keep upgrades'
 }
 if(context==='upgrade'){
  const b=s.build.find(o=>o.id===focus)
  if(!b||b.lv>=maxLevel(b))return {rows}
  if(b.lv>=ageCaps[age])target=ageCaps.findIndex(cap=>cap>b.lv)
  else if(b.kind==='Tower'&&b.lv>=5&&!b.pathType)
   add('Tower','Choose a specialization','Choose a permanent tower path below before upgrading.',b.lv)
  rows.push(...resourceAdvice(s,upgradeCost(b)))
 }else if(context==='hall'){
  if(age<ages.length-1)rows.push(...ageRows(s,p,age+1,true))
  else add('Keep','Imperial Age · 6 / 6','All research is complete.',keep.lv)
 }else if(context==='mine'){
  const m=s.mines.find(o=>o.id===+$('unlockHelp').dataset.mine)
  if(!m){panel.close();return {rows}}
  const reason=claimLock(s,p,m)
  $('actions').firstChild.disabled=!!reason
  const status=$('claimStatus')
  if(status.textContent!==uiText(reason||'Claim mine'))status.textContent=reason||'Claim mine'
  if(!age)target=1
  else if(dist(p,m)>3)add('Hero','Move within 3 tiles','Walk to the mine, then click it again.')
  else if(claimLock(s,p,m))add('Guard','Clear nearby enemies','Defeat the mine guards and nearby enemies, then claim the site.')
 }else if(context==='army'){
  const root=$('armyPanel'),school=s.build.find(o=>o.id===+root.dataset.school)
  const g=teamSoldiers().find(u=>u.id===+root.dataset.soldier)||teamSoldiers()[0]
  const base=school?Object.keys(schools).find(k=>schools[k]===school.kind):g?.kind
  if(!base||(!school&&g.specialty))return {rows}
  const building=school||s.build.find(b=>b.kind===schools[base])
  if(!building)add(schools[base],schools[base],'Press B and choose Training to build this facility.')
  else if(school?.paused)add(base,'Paused','Resume training in the building menu.')
  else if(school&&teamSoldiers().filter(u=>u.source===school.id).length>=capacity(school))
   add(base,'Full','Upgrade the training building to increase troop capacity.')
  const next=Object.values(specialties).filter(r=>r.base===base&&r.age>age).sort((a,b)=>a.age-b.age)[0]
  if(next)target=next.age
 }else if(context==='construction'){
  const locked=[...$('actions').querySelectorAll('button[data-kind]:disabled:not([hidden])')]
  const required=locked.map(btn=>+btn.dataset.required).filter(n=>n>keep.lv).sort()[0]
  if(required)keepLevel(required)
  const missing=new Set()
  for(const btn of locked)for(const row of resourceAdvice(s,costs[btn.dataset.kind])){
   if(!missing.has(row.art)){missing.add(row.art);rows.push({...row,title:row.art})}
  }
 }else if(context==='forge'){
  const level=forgeLevel(s)
  if(keep.lv<2&&!level)keepLevel(2)
  else if(!level)add('Blacksmith','Blacksmith','Press B and build a Blacksmith under Economy.')
  else if(level<4){
   const smith=s.build.find(b=>b.kind==='Blacksmith'&&b.lv===level&&b.hp)
   add('Blacksmith','Blacksmith · Lv '+level+' → '+(level+1),'Upgrade the Blacksmith to unlock the next equipment tier.',level)
   action=()=>{const b=s.build.find(o=>o.id===smith.id);if(b)inspect(b)};label='View forge upgrades'
  }
  if(level&&$('recipes').querySelector('button:disabled .short'))
   add('Ogre','Forge materials','Defeat ogres for iron and leather. Raid captains and bosses also drop essence.')
 }else if(context==='weather'){
  if(weatherFor(s).food<2&&s.protectedDay!==s.day)rows.push(...resourceAdvice(s,[0,0,0,4]))
 }else if(context==='talents'){
  if(!p.points&&spentTalents(p)<talentCap)add('TalentPoint','Hero talents','Earn points at team levels 2, 5 and 8 or defeat a raid captain before dawn.')
  if(spentTalents(p)&&dist(p,keep)>3)add('Keep','Return to keep','Return to the keep to refund points.',keep.lv)
 }else if(context==='trade'){
  if(!teamSoldiers().length)add('Barracks','No soldiers','Build a Barracks and wait for a guard to finish training.')
 }else if(context==='hero'){
  if(dist(p,keep)>3)add('Keep','Return to keep','Move within 3 tiles of the keep to change class or relic.',keep.lv)
  if(s.heroLevel<maxHeroLevel)add('Chest','Team level '+s.heroLevel,'Earn shared XP from kills, camp caches and deliveries.')
 }else if(context==='village'){
  if(villagers(s).length>=villagerLimit(s))add('Warehouse','Expand storage for more beds','Each Warehouse level adds two beds.')
  else add('Keep','Villagers','The keep welcomes one free villager every 20 seconds while beds are available.')
 }
 if(target!=null&&target>age){
  rows.unshift(...ageRows(s,p,target))
  label='Open research · U';action=guildView
 }
 return {rows,action,label}
}
function openGuideLink(context,action){
 const id=focus,mine=$('unlockHelp')?.dataset.mine,school=$('armyPanel')?.dataset.school
 panel.close()
 action()
 if(!panel.open)return
 const back=document.createElement('button')
 back.className='guideBack'
 back.textContent='← Back'
 back.onclick=()=>{
  panel.close()
  if(context==='upgrade'){
   const b=s.build.find(o=>o.id===id)
   if(b)inspect(b)
  }else if(context==='mine'){
   const m=s.mines.find(o=>o.id===+mine)
   if(m)mineMenu(m)
  }else if(context==='army')militaryView(s.build.find(o=>o.id===+school))
  else if(context==='construction')constructionMenu()
  else if(context==='forge')inventoryView()
  else if(context==='hero')heroView()
  else if(context==='village')economyView()
  else if(context==='weather')weatherView()
  else if(context==='talents')talentView()
  else if(context==='trade')tradeMenu()
 }
 panel.querySelector('section').prepend(back)
}
function refreshGuidance(){
 const root=$('unlockHelp')
 if(!root||!panel.open)return
 const context=root.dataset.context
 const {rows,action,label}=guideContent(context)
 const key=JSON.stringify([rows,label,context==='forge'?s.build.filter(b=>b.kind==='Blacksmith').map(b=>b.id):null])
 if(root.dataset.key===key)return
 root.dataset.key=key
 root.hidden=!rows.length
 root.replaceChildren()
 for(const row of rows){
  const item=document.createElement('div'),copy=document.createElement('div')
  item.className=row.suggested?'guideRow recommended':'guideRow'
  const title=document.createElement('b'),body=document.createElement('small')
  title.textContent=row.title;body.textContent=row.body
  copy.append(title,body)
  if(row.progress){
   const bar=document.createElement('progress')
   bar.max=row.progress[1];bar.value=row.progress[0];bar.setAttribute('aria-label',row.title)
   copy.append(bar)
  }
  const image=icon(row.art,row.lv||1)
  image.setAttribute('aria-hidden','true')
  item.append(image,copy);root.append(item)
 }
 if(action){
  const button=document.createElement('button')
  button.textContent=label
  button.onclick=()=>openGuideLink(context,action)
  root.append(button)
 }
}
function studyHint(state,hero,i,reason=studyLock(state,hero,i)){
 if(!reason||state.studies.includes(i)||state.research?.index===i)return ''
 const item=studies[i]
 if(i%2&&!state.studies.includes(i-1))return 'Finish '+studies[i-1].name
 if(!studyGoalMet(state,item))return {
  banners:'Defeat a raid captain before dawn.',
  caches:'Clear an enemy camp and hold E at the chest.',
  deliveries:'Press V and escort a wagon to the keep.'
 }[item.goal]
 if(state.research)return 'Wait for the current project to finish.'
 if(!hero.hp||dist(hero,state.build[0])>3)return 'Move within 3 tiles of the keep to start research.'
 const short=item.cost.map((n,k)=>Math.max(0,n-state.bag[k]))
 return short.some(Boolean)?'Missing · '+price(short):''
}
