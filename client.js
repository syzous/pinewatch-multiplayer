// A room always belongs to the server. Preview modes never read or change the solo slot.
const soloKey='pinewatch.solo.v9'
let lastSave=null,saveIssue='',restored=false,paused=false,saveEnabled=false
function openMatch(){
 const params=new URLSearchParams(location.search)
 const siegeDay=Number(params.get('day'))
 const warTrial=params.get('war')==='1'&&!room&&!tutorialMode
 const adventureTrial=params.get('adventures')==='1'&&!room&&!tutorialMode
 const practice=params.get('beacon')==='1'&&!room
 const caravan=params.get('caravan')==='1'&&!room&&!practice
 const invasion=params.get('invasion')==='1'&&!room
 const village=params.get('village')==='1'&&!room
 const trialSite=!room&&Number(params.get('ruin'))
 const explore=(params.get('explore')==='1'||!!trialSite)&&!room
 const heroPractice=params.get('hero')==='1'&&!room
 const empireTrial=params.get('empire')==='1'&&!room
 const smithTrial=params.get('smith')==='1'&&!room
 const keepTrial=params.get('keep')==='1'&&!room
 const fortress=params.get('fortress')==='1'&&!room
 const seasons=params.get('weather')==='1'&&!room
 const surgeTrial=params.get('surge')==='1'&&!room
 const trial=surgeTrial||params.get('trophy')==='1'&&!room
 const hunt=trial||params.get('hunt')==='1'&&!room
 const bossPractice=params.get('boss')==='1'&&!room
 saveEnabled=!warTrial&&!adventureTrial&&!tutorialMode&&!empireTrial&&!smithTrial&&!keepTrial&&!hunt&&!bossPractice&&!seasons&&!fortress&&!explore&&!heroPractice&&!village&&!invasion&&params.get('guild')!=='1'&&!room&&!nightStart&&!siegeStart&&!practice&&!caravan
 if(saveEnabled){
  try{
   lastSave=localStorage.getItem(soloKey)
   if(lastSave){
    const saved=match(Math.random,lastSave)
    restored=paused=true
    return saved
   }
  }catch{
   saveIssue='Save unavailable. This run will not overwrite it.'
   saveEnabled=false
  }
 }
 const fresh=survivalMode?survivalMatch():match(Math.random,null,false,params.get('size')??(siegeStart&&siegeDay>=37?257:87),0,null,saveEnabled||adventureTrial||warTrial,saveEnabled||!!room)
 fresh.join(1)
 if(tutorialMode)return fresh
 if(warTrial){
  for(const c of fresh.s.camps)if(warCamp(c)){c.warGold=8;c.warFood=6}
  if(params.has('growth')){
   fresh.configure(fresh.s.players[0],{day:1,night:0,daySeconds:15,nightSeconds:10,left:15,waves:0,patrols:0,boss:0})
  }else fresh.configure(fresh.s.players[0],{day:11,night:0,left:30,waves:1,patrols:0,boss:0})
  fresh.s.started=false
  fresh.s.warTrial=true
  if(params.has('capital')){
   const city=fresh.s.camps.find(c=>c.faction===params.get('capital'))||fresh.s.camps.find(c=>c.peace&&c.town)
   if(city){
    if(!params.has('growth'))fresh.stageCapital(city)
    const entry={x:city.x,y:city.y+1}
    Object.assign(fresh.s.players[0],{x:entry.x,y:entry.y})
    fresh.survey()
   }
  }
 }else if(adventureTrial){
  fresh.configure(fresh.s.players[0],{day:3,night:0,waves:0,patrols:0,boss:0})
  fresh.s.started=false
  fresh.s.adventureTrial=true
 }else if(empireTrial){
  const state=fresh.s,hero=state.players[0],keep=state.build[0]
  state.empireTrial=true
  state.studies=[0,1,2,3,4,5]
  state.bag=[14000,9000,4500,200,200]
  for(const x1 of [-3,3]){
   fresh.input(1,{a:'Warehouse',x1,y1:1})
  }
  for(const b of state.build.filter(o=>o===keep||o.kind==='Warehouse')){
   while(b.lv<7){
    const level=b.lv
    fresh.input(1,{a:'Upgrade',target:b.id,level})
    if(b.lv===level)break
   }
  }
  fresh.configure(hero,{level:10,day:12,night:0,patrols:0})
  hero.rankLevel=50;hero.shards=80
  if(heroPractice)fresh.configure(hero,{Sword:3,Bow:2,Shield:2,Armor:3,points:6})
  hero.hoard=[0,1,2].map((slot,i)=>({slot,id:-500-i,house:i%2,grade:i+3,plus:0,revision:0,rolls:[[0,4],[1,3],[2,1],[3,6],[4,1]].slice(0,i+4)}))
  state.started=false
  const habitat=state.lairs[Number(params.get('habitat'))-1]
  if(habitat){
   state.habitatTrial=true;habitat.found=true
   hero.x=habitat.x;hero.y=habitat.y+2.35;hero.auto=false;hero.gun=true
   fresh.input(1,{start:true});fresh.step()
  }
 }else if(smithTrial){
  const state=fresh.s
  state.studies=[0,1,2,3];state.bag=[600,300,60,15,35]
  fresh.input(1,{a:'Upgrade',target:state.build[0].id})
  fresh.input(1,{a:'Blacksmith',x1:3,y1:1})
  const smith=state.build.find(b=>b.kind==='Blacksmith')
  for(let i=0;i<3;i++)fresh.input(1,{a:'Upgrade',target:smith.id})
  state.smithTrial=true;state.started=false
  state.materials=[300,300,90]
 }else if(keepTrial){
  const state=fresh.s
  state.studies=[0,1,2,3];state.bag=[650,365,65,40,80]
  fresh.input(1,{a:'Warehouse',x1:-3,y1:1})
  const warehouse=state.build.find(b=>b.kind==='Warehouse')
  if(warehouse)for(let i=0;i<3;i++)fresh.input(1,{a:'Upgrade',target:warehouse.id})
  state.keepTrial=true
  for(const b of state.build)if(b.y===4&&Math.abs(b.x)<=1)b.hp-=100
  for(const camp of state.camps)camp.next=1800
  state.started=true
 }else if(hunt){
  const state=fresh.s
  Object.assign(state,{tick:16799,day:6,raid:{start:16800,side:0},started:true,nextCaravan:19000})
  for(const camp of state.camps)camp.next=19000
  fresh.step()
  state.units=state.units.filter(u=>!u.enemy||u.beast)
  state.units.filter(u=>u.beast).forEach((u,i)=>Object.assign(u,{x:(i-1)*3,y:6,lane:null,cast:null}))
  if(trial){
   state.trial=true
   state.trophies=[0,1,2]
   state.players[0].gun=true
   if(surgeTrial){
    state.players[0].energy=[3,3,3]
    for(const b of state.build)if(b.y===4&&Math.abs(b.x)<=2)b.hp-=120
   }
   state.units.filter(u=>u.beast).forEach((u,i)=>Object.assign(u,{x:(i-1)*1.4,hp:340,max:340}))
  }
  state.hunt=true;state.started=false
  fresh.survey()
 }else if(bossPractice){
  const state=fresh.s
  for(const camp of state.camps)camp.next=3300
  Object.assign(state,{tick:2159,started:true})
  fresh.step()
  const king=state.units.find(u=>u.kind==='King')
  Object.assign(king,{x:0,y:6,hp:Math.floor(king.max/2)})
  fresh.survey()
  state.started=false
  state.bossPractice=true
 }else if(seasons){
  fresh.s.bag=[120,60,6,24,12]
  fresh.input(1,{a:'Farm',x1:3,y1:1})
  fresh.s.weatherPractice=7
  fresh.s.started=false
  fresh.survey()
 }else if(fortress){
  const state=fresh.s
  state.bag=[280,160,20,8,16]
  state.nodes=state.nodes.filter(n=>n.y!==6||Math.abs(n.x)>2)
  for(const [a,x1,y1] of [['Workshop',-3,2],['Watchtower',3,2],['Tower',5,2],['Snare',0,6],['Snare',-2,6]]){
   fresh.input(1,{a,x1,y1})
  }
  for(const x of [-1,0,1]){
   const wall=state.build.find(b=>b.x===x&&b.y===4)
   fresh.input(1,{a:'Reinforce',target:wall.id})
   wall.hp-=180
  }
  state.started=false
  state.players[0].msg='South gate drill · Move to start';state.players[0].until=80
  fresh.survey()
 }else if(trialSite&&fresh.s.sanctuaries.length){
  const o=fresh.s.sanctuaries.find(o=>o.type===trialSite-1)||fresh.s.sanctuaries[0]
  fresh.configure(fresh.s.players[0],{waves:0,patrols:0,boss:0})
  fresh.s.started=false
  o.found=true
  Object.assign(fresh.s.players[0],{x:o.x,y:o.y+1.2})
  fresh.survey()
 }else if(explore){
  const target=fresh.s.treasures[0]
  Object.assign(fresh.s.players[0],{x:target.x,y:target.y+3})
  fresh.s.nodes=fresh.s.nodes.filter(n=>dist(n,fresh.s.players[0])>1)
  fresh.survey()
 }else if(heroPractice){
  fresh.s.heroLevel=6
  const hero=fresh.s.players[0]
  hero.max=160;hero.hp=110
  fresh.s.bag=[150,80,12,10,15]
 }else if(village){
  fresh.s.bag=[245,135,7,16,20]
  for(const [a,x1,y1] of [['Warehouse',0,-3],['Farm',-3,0],['Sawmill',3,0],['Market',0,3]])fresh.input(1,{a,x1,y1})
  fresh.s.started=false
 }else if(invasion){
  const state=fresh.s
  state.bag=[260,130,16,12,28]
  for(const x1 of [-3,3])for(const y1 of [-2,2])fresh.input(1,{a:'Tower',x1,y1})
  Object.assign(state,{tick:13199,day:5,raid:{start:13800,side:0},nextCaravan:15600})
  for(const camp of state.camps)camp.next=15000
  fresh.step()
  state.started=false
 }else if(params.get('guild')==='1'&&!room){
  Object.assign(fresh.s,{bag:[220,140,18,12,12],banners:1,caches:1,deliveries:1})
 }else if(caravan){
  fresh.arriveCaravan()
 }else if(practice){
  fresh.s.practice=true
  fresh.s.bag=[220,110,8,6,12]
  for(const x1 of [-3,3])fresh.input(1,{a:'Tower',x1,y1:1})
  fresh.s.started=false
 }else if(siegeStart&&Number.isInteger(siegeDay)&&siegeDay>=1&&siegeDay<=9999){
  const state=fresh.s,hero=state.players[0]
  const veteranTrial=siegeDay>=37
  state.studies=veteranTrial?[0,1,2,3,4,5]:[0,1,2,3]
  state.bag=[5000,5000,1000,500,500]
  if(veteranTrial){
   state.policy=0
   state.relicsWon=['warlord']
   const upgradeTo=(b,level)=>{
    for(let i=b.lv;i<level;i++){
     state.bag=[5000,5000,1000,500,500]
     fresh.input(1,{a:'Upgrade',target:b.id})
    }
   }
   for(const b of state.build){
    upgradeTo(b,b.kind==='Keep'?10:4)
    if(b.kind==='Gate'||b.kind==='Wall')fresh.input(1,{a:'Reinforce',target:b.id})
   }
   const {x,y}=hero
   hero.x=hero.y=0
   const halls=['Chapel',...Array(4).fill('Legion Hall'),...Array(12).fill('Hawkeye Lodge')]
   for(const dy of [-2,2,-3,3,-1,1])for(const dx of [-2,2,-3,3,-1,1]){
    if(!halls.length)break
    const before=state.build.length
    fresh.input(1,{a:halls[0],x1:dx,y1:dy})
    if(state.build.length===before)continue
    halls.shift()
    upgradeTo(state.build.at(-1),7)
   }
   Object.assign(hero,{x,y,rankLevel:50})
   fresh.configure(hero,{level:10,blade:6,Bow:3,Armor:3,Shield:3,Archers:4,Guards:4,Healers:4})
   fresh.stageGarrison()
   hero.until=0
   state.bag=[3520,2157,351,1440,129]
  }else{
   for(const b of state.build){
    if(b.kind==='Keep'||b.kind==='Tower'){
     for(let i=0;i<3;i++)fresh.input(1,{a:'Upgrade',target:b.id})
    }else if(b.kind==='Gate'||b.kind==='Wall')fresh.input(1,{a:'Reinforce',target:b.id})
   }
   fresh.configure(hero,{level:10,blade:4,Bow:3,Armor:3,Shield:3,troops:2,count:6,Archers:3,Guards:3})
   // Stage four detachments inside the gates. Never change a campaign or room.
   const ranks=Math.min(7,Math.max(0,Math.floor((siegeDay-10)/2)))
   if(ranks){
    const {x,y}=hero
    for(const [dx,dy] of [[0,-3],[3,0],[0,3],[-3,0]]){
     hero.x=dx;hero.y=dy
     fresh.configure(hero,{troops:1,count:ranks})
     fresh.configure(hero,{troops:2,count:Math.ceil(ranks/3)})
     fresh.configure(hero,{troops:3,count:1})
    }
    Object.assign(hero,{x,y})
   }
   if(siegeDay>=20){
    state.relicsWon=['warlord']
    const {x,y}=hero
    hero.x=hero.y=0
    const sites=[]
    for(const dy of [-2,2,-3,3,-1,1])for(const dx of [-2,2,-3,3,-1,1])sites.push([dx,dy])
    for(const [kind,a] of [['Guard','Veteran Hall'],['Archer','Hawkeye Lodge'],['Healer','Chapel']]){
     const troops=state.units.filter(u=>u.owner===1&&u.kind===kind)
     while(troops.length&&sites.length){
      const [x1,y1]=sites.shift(),before=state.build.length
      fresh.input(1,{a,x1,y1})
      if(state.build.length===before)continue
      const hall=state.build.at(-1)
      for(const u of troops.splice(0,4)){
       u.source=hall.id;u.lv=hall.lv
       if(hall.plan){u.company=hall.plan;u.veteran=true}
      }
      for(let i=0;i<2;i++)fresh.input(1,{a:'Upgrade',target:hall.id})
     }
    }
    Object.assign(hero,{x,y})
   }
   state.bag=[100,40,12,20,ranks?100:40]
  }
  fresh.configure(hero,{day:siegeDay,night:1})
  state.started=false;state.siegeTrial=true
  if(veteranTrial)state.trialArmy=state.units.filter(u=>u.owner===1&&!u.enemy&&!u.period).length
 }else if(nightStart||siegeStart){
  Object.assign(fresh.s,nightStart?{tick:1799,night:true,left:60}:{tick:1200,left:30})
  for(const camp of fresh.s.camps)camp.next=fresh.s.tick+1200
 }
 // Practice presets use real build commands before the clock starts.
 // These are finished structures, not recent player placements.
 if(!saveEnabled&&!room)for(const b of fresh.s.build)delete b.placedAt
 return fresh
}
function saveSolo(remove=false){
 if(!saveEnabled||(!s.started&&!remove))return
 try{
  if(localStorage.getItem(soloKey)!==lastSave){
   saveEnabled=false
   saveIssue='Another tab changed the save. Reload to use that save.'
   return
  }
  if(remove||s.over){
   localStorage.removeItem(soloKey)
   lastSave=null;saveEnabled=false
  }else{
   const next=game.save()
   localStorage.setItem(soloKey,next)
   lastSave=next
  }
 }catch{
  saveIssue='Could not save. Check browser storage before leaving.'
  saveEnabled=false
 }
}
function soloTick(){
 if(document.hidden)return
 if(coach)return coach.tick()
 if(paused||s.over||!s.started)return
 game.step()
 poseTick=s.tick;poseAt=performance.now()
 if(s.over||s.tick%100===0||s.beacon?.wonAt===s.tick)saveSolo()
}
function resumeSolo(){
 if(panel.open)panel.close()
 paused=false
}
function pauseSolo(){
 if(room||s.over||coach)return
 if(paused)return resumeSolo()
 cancel();clear();paused=true
 saveSolo()
 pauseMenu()
}
function sizePicker(){
 return '<label>Map size <select id="worldSize" style="font:inherit;padding:6px;border-radius:8px">'+worldSizes.map((n,i)=>
  '<option value="'+n+'" '+(n===s.width?'selected':'')+'>'+['Small','Medium','Large','Huge'][i]+' · '+n+' × '+n+'</option>').join('')+'</select></label>'
}
function pauseMenu(){
 const status=saveIssue||(!saveEnabled?'Practice session · No autosave':lastSave?'Saved on this browser':'Autosave starts when you play')
 show(restored?'Continue your defense':'Game paused',`<div class=runCard><div><b>Day ${s.day} · ${s.night?'Night':'Daylight'}</b>
 <div>${s.build[0].hp} / ${s.build[0].max} keep HP · ${s.kills} kills</div><small>${s.beacon?.wonAt?'Endless mode':beaconActive(s)?'Beacon · '+beaconSeconds()+'s left':objectiveCount()+' of 3 objectives complete'}</small></div></div>
 <p id=saveStatus></p><div class=choices><button class=primary id=resume>Resume · P</button><button id=newRun>New run</button></div>`)
 panel.querySelector('.runCard').prepend(icon('Keep',s.build[0].lv))
 $('saveStatus').textContent=status
 $('resume').onclick=resumeSolo
 if(saveEnabled)addTutorialButton($('resume').parentNode)
 $('newRun').onclick=()=>{
  show('Start over?',`<p>Starting a new run ends this defense${saveEnabled?' and replaces your solo save':''}.</p>${sizePicker()}<div class=choices><button id=back>Go back</button><button id=confirmRun>Start new run</button></div>`)
  $('back').onclick=pauseMenu
  $('confirmRun').onclick=()=>{
   const url=new URL(location.href)
   url.searchParams.set('size',$('worldSize').value)
   saveSolo(true);location.href=url.href
  }
 }
}
function objectiveCount(){
 return beaconGoals.filter(([key,n])=>s[key]>=n).length
}
function beaconSeconds(){
 return Math.max(0,Math.ceil((s.beacon.start+beaconDuration-s.tick)/20))
}
function siteStatus(j,o){
 if(o.done)return '✓'
 if(o.blocked)return 'Open a gate'
 if(o.fighting)return 'Clear ambush'
 if(o.guards)return '⚔ '+o.guards
 if(j.index===4)return !o.rescued?'Rescue':o.escort?'Escort to keep':'Waiting for hero'
 return Math.floor(100*o.progress/siteGoal(j.index))+'%'
}
function journeyProgress(j){
 if(j.index>=3){
  const open=j.sites.filter(o=>!o.done)
  const next=open.find(o=>o.assigned===id)||open.find(o=>o.escort===id)||
   open.sort((a,b)=>Number(!!a.assigned)-Number(!!b.assigned)||dist(a,p)-dist(b,p))[0]
  return next?next.label+' · '+bearing(next)+' · '+siteStatus(j,next)+' · '+Math.ceil((j.end-s.tick)/20)+'s':'✓'
 }
 const site=j.sites[j.step],time=Math.ceil((j.end-s.tick)/20)+'s'
 const progress=j.index===0?j.step+'/3'+(j.held?' · '+Math.floor(100*j.held/40)+'%':''):
  j.index===1?Math.floor(j.held/20)+'/25s · '+j.waves+'/3':j.guardian?'⚔':''
 return [progress,bearing(site),time].filter(Boolean).join(' · ')
}
function updateJourneys(){
 const root=$('journeyBoard')
 if(!root)return
 const j=s.journey,g=s.guild,near=!!p.hp&&dist(p,s.build[0])<=3
 const day=s.day,canStart=!j&&(s.adventureTrial||g?.day!==day)
 const damaged=s.build.some(b=>b.hp<b.max&&['Wall','Gate'].includes(b.kind))
 const key=JSON.stringify([day,g,j?.id,j?.sites.map(o=>[o.assigned,o.done]),partyCount(s),near,damaged,s.rules?.boss,p.hp>0])
 if(root.dataset.key!==key){
  root.dataset.key=key
  root.innerHTML='<header><b>Frontier expeditions</b><span>◆ '+(g?.seals||0)+' Seals · '+(g?.wins||0)+' wins</span></header>'
  const line=text=>{
   const el=document.createElement('p')
   el.textContent=text;root.append(el);return el
  }
  const option=([kind,title,hint],label,disabled,click)=>{
   const button=document.createElement('button')
   button.innerHTML='<span><b>'+title+'</b><small>'+hint+'</small></span><strong>'+label+'</strong>'
   button.prepend(kind==='Wagon'?wagonIcon(contracts[0]):icon(kind));button.disabled=disabled;button.onclick=click;root.append(button)
  }
  if(s.adventureTrial)line('Practice session · No autosave')
  if(j){
   line(journeys[j.index][1]+' · '+journeys[j.index][2])
   line('').id='journeyLive'
   if(j.index>=3){
    if(j.index===3)line(partyCount(s)>=j.sites.length?'Simultaneous hold required':'One signal at a time')
    line('Pick a marker to guide your hero. Anyone can help.')
    for(const o of j.sites){
     const btn=document.createElement('button')
     btn.innerHTML='<b>'+o.label+'</b><span id="route'+o.label+'"></span><strong>'+(o.done?'✓':o.assigned===id?'Release':o.assigned?'P'+o.assigned:'Volunteer')+'</strong>'
     btn.disabled=!!(o.done||o.assigned&&o.assigned!==id)
     btn.onclick=()=>send('Volunteer',{target:j.id,label:o.label})
     root.append(btn)
    }
   }
  }else if(canStart){
   line('Choose one shared expedition per day. Find the markers on M. You have 150 seconds.')
   if(s.rules?.waves!==0)line('Raids continue.')
   for(const index of [3,4,5,0,1,2]){
    if(!journeyAllowed(s,index))continue
    const job=journeys[index]
    const locked=index===2&&s.rules?.boss===0
    option(job,locked?'Bosses disabled':'+'+(job[3]+(s.build[0].lv>=12?1:0))+' ◆',locked||!p.hp,()=>{resumeSolo();send('Journey',{day,index})})
   }
  }else line(g.result+' · +'+g.earned+' ◆ · New expedition at dawn')
  if(g){
   line(near?'Spend shared seals for this match.':'Return within 3 tiles of the keep to spend seals.')
   charters.forEach((item,index)=>{
    const rank=charterRank(s,index),cost=rank+1,once=index===3
    const disabled=!near||cost>g.seals||rank>=3||once&&(!damaged||g.repaired===day)
    const label=once?(g.repaired===day?'Used today':!damaged?'Full':'1 ◆'):rank===3?'✓ 3/3':rank+'/3 · '+cost+' ◆'
    option(item,label,disabled,()=>send('Charter',{index,rank,wins:g.wins}))
   })
  }
 }
 if(j)$('journeyLive').textContent=journeyProgress(j)+' · M'
 if(j?.index>=3)for(const site of j.sites){
  const el=$('route'+site.label)
  const status=[bearing(site),siteStatus(j,site),site.escort?'P'+site.escort:''].filter(Boolean).join(' · ')
  if(el.textContent!==uiText(status))el.textContent=status
 }
}
function campaignView(){
 if(room&&s.caches==null)return
 const victory=s.beacon?.wonAt
 show(victory?'Pinewatch stands':journeyOpen(s)&&!tutorialMode?'Frontier expeditions':'The Last Beacon',`<div id=journal>
 <div class=runCard><div><b id=mission></b><div id=brief></div></div></div>
 <div id=objectives></div><div id=beaconHint></div>
 <button class=primary id=light></button></div>`)
 if(journeyOpen(s)&&!tutorialMode){
  const board=document.createElement('article');board.id='journeyBoard'
  $('journal').before(board)
  if(s.adventureTrial)$('journal').hidden=true
 }
 panel.querySelector('.runCard').prepend(icon('Keep',victory?2:1))
 for(const [key,n,kind,name,desc] of beaconGoals){
  const row=document.createElement('div')
  row.innerHTML='<div><b>'+name+'</b><small>'+desc+'</small></div><strong id=goal-'+key+'></strong>'
  row.prepend(icon(kind))
  $('objectives').append(row)
 }
 $('light').onclick=()=>{
  if(!s.beacon&&beaconReady(s)){
   panel.close();send('Beacon')
  }else resumeSolo()
 }
 updateCampaign()
}
function updateCampaign(){
 const win=s.beacon?.wonAt,active=beaconActive(s),ready=beaconReady(s)
 const title=win?'Beacon lit':active?'Defend the keep':'The Last Beacon'
 const summary=win?'Endless mode':active?'Wave '+s.beacon.wave+'/4 · '+beaconSeconds()+'s':ready?'Ready to light':objectiveCount()+'/3 objectives'
 $('campaignTitle').textContent=title
 $('campaignState').textContent=summary+' · J'
 $('campaign').classList.toggle('ready',!!(active||ready))
 $('campaign').classList.toggle('siege',active)
 if(journeyOpen(s)&&!tutorialMode&&!active){
  if(s.journey){
   $('campaignTitle').textContent=journeys[s.journey.index][1]
   $('campaignState').textContent=journeyProgress(s.journey)+' · J'
  }else if(s.adventureTrial||s.guild?.day!==s.day){
   $('campaignTitle').textContent='Frontier expeditions'
   $('campaignState').textContent='Choose a mission · J'
  }else if(s.guild.silenceUntil>s.tick)$('campaignState').textContent='Artillery silenced · '+Math.ceil((s.guild.silenceUntil-s.tick)/20)+'s · J'
  else $('campaignState').textContent=s.guild.result+' · '+s.guild.seals+' ◆ · J'
  $('campaign').classList.add('ready')
 }
 if(!$('journal'))return
 if(panel.open)updateJourneys()
 $('mission').textContent=win?'Campaign complete':active?summary:s.practice?'Finale practice':'Light the beacon'
 $('brief').textContent=win?'Day '+(s.beacon.wonDay??(Math.floor(win/3000)+1))+' · '+s.beacon.kills+' kills · '+s.beacon.health+' keep HP':active?'Hold the keep until the light drives the attackers back.':'Survive four waves from all sides for 60 seconds. Regular raids continue.'
 $('objectives').hidden=!!s.practice
 for(const [key,n] of beaconGoals){
  const el=$('goal-'+key)
  el.textContent=s[key]>=n?'✓':s[key]+' / '+n
  el.parentNode.classList.toggle('complete',s[key]>=n)
 }
 const close=p?.hp&&dist(p,s.build[0])<=3
 $('beaconHint').textContent=win?'Your fortress, soldiers and talents carry on into endless play.':active?'Keep health · '+s.build[0].hp+' / '+s.build[0].max:!ready?'Complete all three objectives as a team to unlock the finale.':!close?'Move within 3 tiles of the keep to light the beacon.':room?'Lighting the beacon starts the finale for everyone.':s.practice?'Practice does not affect your solo save.':'Prepare your defenses before lighting the beacon.'
 $('light').textContent=win?'Continue endless play':active?'Return to defense':ready?'Light the beacon':'Return to the frontier'
 $('light').disabled=!!(ready&&!s.beacon&&!close)
}
let seenVictory=false
function tradeMenu(){
 if(s.deliveries==null)return
 show('Caravan roads','<div id=jobs></div><div id=contractStatus></div><aside id=unlockHelp data-context=trade hidden></aside><div class=choices><button id=showRoute>Open map · M</button><button id=escort>Bring my squad</button></div>')
 $('showRoute').onclick=()=>{panel.close();mapView()}
 $('escort').onclick=()=>{panel.close();send('Follow',{ids:teamSoldiers().map(u=>u.id),x1:0,y1:0})}
 updateTrade()
}
function updateTrade(){
 $('trade').hidden=!s.cart
 if(s.deliveries==null)return
 const cart=s.cart,job=cart&&contracts[cart.job],remaining=cart&&Math.ceil((cart.deadline-s.tick)/20)
 $('tradeName').textContent=cart?cart.status+' · '+remaining+'s':'Caravans · '+s.deliveries+' delivered'
 $('tradeDetail').textContent=(cart?bearing(cart):'No sightings')+' · V'
 $('trade').classList.toggle('active',!!cart)
 if($('trade').dataset.job!==String(cart?.job??0)){
  $('trade').dataset.job=String(cart?.job??0)
  $('trade').firstChild.replaceWith(wagonIcon(job||contracts[0]))
 }
 $('wagonHP').hidden=!cart
 if(cart)$('wagonHP').value=cart.hp
 const jobs=$('jobs')
 if(!jobs)return
 const key=cart?'active'+cart.id:'list'
 if(jobs.dataset.key!==key){
  jobs.dataset.key=key;jobs.replaceChildren()
  if(cart){
   const row=document.createElement('div')
   row.className='runCard'
   row.innerHTML='<div><b>'+job.name+'</b><small>'+cargoLabel(job)+'</small><i>'+(cart.side||'Outer')+' frontier</i></div>'
   row.prepend(wagonIcon(job))
   jobs.append(row)
  }else jobs.textContent='No caravans in sight · '+s.deliveries+' delivered'
 }
 $('escort').disabled=!teamSoldiers().length||!p.hp
 $('contractStatus').textContent=cart?cart.status+' · '+remaining+'s left · '+cart.hp+' / '+cart.max+' HP. Stay within 3 tiles. Hold R nearby to repair for free.':'Caravans occasionally arrive at the far edge of the wilderness. Watch for a gold route on the map. You have 120 seconds from the sighting to escort the wagon home.'
}
function jobStatus(b){
 const k=b.kind==='Farm'?4:0
 const seconds=Math.max(0,Math.ceil(((b.harvest||b.gatherAt)-s.tick)/20/workSpeed(b)))
 if(b.kind==='Outpost')return 'Next scan in '+seconds+'s'
 return s.bag[k]>=storageLimit(s,k)?'Storage full':'+'+output(b,s)+' '+goods[k]+' in '+seconds+'s'
}
function selectVillagers(){
 selected=new Set(villagers(s).filter(u=>!miningWorker(s,u)).map(u=>u.id))
}
function villagerStatus(u){
 if(u.job){
  const j=u.job
  if(u.marching&&j.state!=='Travelling')return 'Returning · '+j.state
  return trades[j.k]+' · Lv '+(tradeRank(u)+1)+' · '+j.state+(j.progress?' '+Math.floor(j.progress*100/workerGatherTime(s,u))+'%':'')+' · +'+j.total+' '+goods[j.k]
 }
 if(u.fix){
  const site=s.build.find(b=>b.id===u.fix)
  return (u.marching?'Travelling':'Repairing')+(site?' · '+site.kind+' '+site.hp+'/'+site.max:'')
 }
 if(u.routine&&!u.marching)return u.routine
 if(!u.marching&&s.build.some(b=>b.kind==='Mine'&&u.workSite===b.id))return 'Mining'
 if(u.follow)return 'Following'
 if(u.hold)return 'Holding'
 if(u.marching||u.path?.length)return 'Moving'
 const site=s.build.find(b=>(b.harvest||b.gatherAt)&&dist(u,b)<=workRadius)
 return site?'Helping '+site.kind:'Idle'
}
const priorityTips={
 Balanced:'Gather what storage lacks most.',
 Construction:'Favor wood and gold. Nearby workers speed up the first production cycle.',
 Military:'Favor food, gold and silver for troops.',
 Expansion:'Staff claimed mines first, then gather silver and gold.',
 Emergency:'Bring automatic gatherers home to repair and shelter.'
}
function updateWorkforce(workers){
 const priority=$('villagePriority')
 priority.disabled=!p.hp
 if(priority.value!==(s.priority||''))priority.value=s.priority||''
 const hint=uiText(priorityTips[s.priority]||'Choose a priority to automate idle villagers.')
 if($('priorityHint').textContent!==hint)$('priorityHint').textContent=hint
 const list=$('assignments'),key=workers.map(u=>u.id).join(',')
 if(list.dataset.key!==key){
  list.dataset.key=key
  list.replaceChildren()
  for(const u of workers){
   const row=document.createElement('label')
   row.innerHTML='<span><b>Villager '+u.id+'</b><small></small></span><select aria-label="Job for villager '+u.id+'"><option value="-2">Automatic</option><option value="-1">Local duties</option>'+
    goods.map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('')+'</select>'
   const select=row.querySelector('select')
   select.onchange=()=>send('Assign',{ids:[u.id],resource:Number(select.value)})
   list.append(row)
  }
 }
 workers.forEach((u,i)=>{
  const row=list.children[i],select=row.querySelector('select')
  const status=row.querySelector('small'),text=villagerStatus(u)
  if(status.textContent!==uiText(text))status.textContent=text
  const choice=u.managed?-2:u.job?.k??-1
  if(+select.value!==choice)select.value=choice
  select.disabled=!p.hp
 })
 const recall=$('recallWorkers')
 recall.disabled=!p.hp||!s.recallWorkers&&!workers.some(u=>u.job||u.managed)
 recall.textContent=s.recallWorkers?'Resume daytime gathering':'Recall gatherers'
 $('shiftRule').textContent='Gatherers search explored areas and return '+recallLead(s)+'s before night. Local duties allow repairs and production help. '+uiText('Every four harvests in a profession reduce work time by 10%, up to 30%.')
}
const cargoPrice=o=>price([0,...o.cargo])
function cartMenu(w){
 const squad=teamSoldiers().filter(u=>!selected.size||selected.has(u.id))
 options('Supply cart',cargoPrice(w)+' · '+w.status+' · '+w.hp+' HP',[
  ['Guard','Escort cart',squad.length+' soldiers',()=>send('EscortCart',{target:w.id,ids:squad.map(u=>u.id)})]
 ])
 $('actions').firstChild.disabled=!squad.length
}
function kingdomMenu(){
 show('Kingdom overview · Tab','<button id=keepUpgrades>Keep upgrades</button><div id=kingdom></div><button id=openVillage>Village economy · L</button>')
 $('keepUpgrades').onclick=()=>{panel.close();inspect(s.build[0])}
 $('openVillage').onclick=()=>{panel.close();economyView()}
 updateKingdom()
}
function updateKingdom(){
 const root=$('kingdom')
 if(!root||!panel.open)return
 const ledger=s.ledger,bucket=Math.floor(s.tick/100)
 const key=[Math.floor(s.tick/10),...s.bag].join(',')
 if(root.dataset.key===key)return
 root.dataset.key=key
 const recent=ledger.buckets.filter(b=>b.at>bucket-12)
 const totals=(field,i)=>recent.reduce((n,b)=>n+b[field][i],0)
 const resources=goods.map((name,i)=>{
  const earned=totals('income',i),spent=totals('spent',i),net=earned-spent
  const amounts=ledger.history.map(h=>h.bag[i]),max=Math.max(1,...amounts)
  const chart=amounts.map(n=>'<i style="height:'+Math.max(1,Math.round(n/max*24))+'px" title="'+n+'"></i>').join('')
  return '<tr><td>'+name+'</td><td>'+s.bag[i]+' / '+storageLimit(s,i)+'</td><td>'+earned+'</td><td>'+spent+'</td><td class="'+(net<0?'loss':'gain')+'">'+(net>0?'+':'')+net+'</td><td><span class=trend>'+chart+'</span></td></tr>'
 }).join('')
 const workers=villagers(s),mines=s.build.filter(b=>b.kind==='Mine')
 const available=s.build.filter(b=>!upgradeLock(s,b)&&upgradeCost(b).every((n,i)=>n<=s.bag[i]))
 const coords=o=>' ('+Math.round(o.x)+', '+Math.round(o.y)+')'
 const lines=mines.map(m=>'<div>'+mineTypes[m.ore][0]+coords(m)+' · '+m.miners+'/'+mineTypes[m.ore][1]+' miners · '+(m.miners?price([0,...mineYield(m,m.miners,s)])+' / 30s':'Idle')+(m.stock?.some(Boolean)?' · Waiting · '+price([0,...m.stock]):'')+'</div>')
 const carts=s.freight.map(w=>'<div>'+cargoPrice(w)+' · '+w.status+' · '+bearing(w)+' · '+w.hp+' HP · '+s.units.filter(u=>u.convoy===w.id).length+' escorts</div>')
 const drops=s.crates.map(o=>'<div class=loss>Recover cargo · '+cargoPrice(o)+coords(o)+' · '+Math.ceil((o.until-s.tick)/20)+'s</div>')
 root.innerHTML='<b>Team resources · Last minute</b><table><tr><th></th><th>Stored</th><th>Income</th><th>Spent</th><th>Net</th><th>History</th></tr>'+resources+'</table><small>Stock history · Every 30s for five minutes</small>'+
  '<section>'+workers.length+' / '+villagerLimit(s)+' villagers · '+workers.filter(u=>villagerStatus(u)==='Idle').length+' idle · '+teamSoldiers().length+' soldiers · '+s.strength+'%<br>'+available.length+' affordable upgrades · '+s.camps.filter(o=>o.faction&&revealed(s,o)).length+' known kingdoms · K</section>'+
  '<b>Mining sites</b>'+(lines.join('')||'<small>Claim mines from the Bronze Age.</small>')+
  '<section><b>Supply routes · M</b><div>'+ledger.delivered+' delivered · '+ledger.lost+' lost · '+s.paths.length+' road tiles</div>'+carts.join('')+drops.join('')+'</section>'+
  '<small>Click a cart to assign escorts. Click dropped cargo within two tiles to recover it. Build roads with B for faster deliveries.</small>'
}
function drawRoads(c,x,y,z){
 if(!s.paths.length)return
 const cells=new Set(s.paths.map(o=>cell(o.x,o.y)))
 c.save();c.lineCap='round'
 for(const [width,color] of [[.83,'#885433'],[.72,'#dca666'],[.52,'#eac183']]){
  c.beginPath()
  for(const o of s.paths){
   const a=x+o.x*z,b=y+o.y*z
   c.moveTo(a,b);c.lineTo(a+.01,b)
   for(const [dx,dy] of [[1,0],[0,1]])if(cells.has(cell(o.x+dx,o.y+dy))){
    c.moveTo(a,b);c.lineTo(a+dx*z,b+dy*z)
   }
  }
  c.strokeStyle=color;c.lineWidth=Math.max(1,width*z);c.stroke()
 }
 if(z>15)for(const o of s.paths){
  const a=x+o.x*z,b=y+o.y*z
  for(let i=0;i<4;i++){
   const angle=i*2.4+o.x*7+o.y*3
   oval(c,a+Math.cos(angle)*z*.25,b+Math.sin(angle)*z*.25,z*.045,z*.025,i%2?'#c98f55':'#ffe1a2',angle)
  }
 }
 c.restore()
}
function arrivalText(count=villagers(s).length){
 if(count>=villagerLimit(s))return uiText('Beds full · Build or upgrade a warehouse for 2 more beds')
 const seconds=Math.ceil(Math.max(0,(s.nextVillager??s.tick+villagerTicks)-s.tick)/20)
 return uiText('Keep · Next villager arrives free in')+' '+seconds+'s'
}
function economyView(){
 if(!s.mobileVillage)return
 show('Village economy',`<div id=economy>
  <div id=stores></div><aside id=unlockHelp data-context=village hidden></aside>
  <div id=ledger>
   <article><h3>Workforce</h3><div id=census></div>
    <label id=priorityRow>Village priority<select id=villagePriority>
     <option value="" disabled>Choose priority</option>
     ${Object.keys(villagePriorities).map(key=>'<option value="'+key+'">'+key+'</option>').join('')}
    </select></label><small id=priorityHint></small>
    <div id=assignments></div>
    <button id=recallWorkers></button>
    <div id=arrival translate=no></div>
    <button id=selectWorkers>Select villagers</button><details><summary>Worker guide</summary><small id=shiftRule></small>
    <small>Select villagers and right-click to move. Right-click a resource to gather its type. Each local villager within 2 tiles adds 25% speed, up to 50%. Right-click a damaged building for free repairs every 2s per villager.</small></details>
   </article>
   <article><h3>Market</h3><div id=marketStatus></div><button id=planMarket>Build market · ${price('Market')}</button><div id=deals></div>
    <h3>Storage</h3><button id=planStore>Build warehouse · ${price('Warehouse')}</button>
    <details><summary>Storage limits</summary><small>Each warehouse level adds two beds and storage for 100 wood, 60 gold and 30 of each other resource. Loot can exceed capacity.</small></details>
   </article>
  </div><div id=workplaces></div><button id=overviewBtn>Kingdom overview · Tab</button></div>`)
 goods.forEach((name,k)=>{
  const tile=document.createElement('div')
  tile.innerHTML='<b>'+name+'</b><span></span><progress></progress>'
  tile.prepend(icon(name));$('stores').append(tile)
 })
 exchanges.forEach((deal,index)=>{
  const btn=document.createElement('button')
  btn.innerHTML='<span>'+deal.cost+' '+goods[deal.from]+' → '+deal.amount+' '+goods[deal.to]+'</span><strong></strong>'
  btn.onclick=()=>send('Exchange',{index})
  $('deals').append(btn)
 })
 $('villagePriority').onchange=e=>send('VillagePriority',{priority:e.target.value})
 $('recallWorkers').onclick=()=>send('RecallWorkers',{recall:!s.recallWorkers})
 $('selectWorkers').onclick=()=>{panel.close();selectVillagers()}
 $('planMarket').onclick=()=>{panel.close();cancel();place='Market'}
 $('planStore').onclick=()=>{panel.close();cancel();place='Warehouse'}
 $('overviewBtn').onclick=()=>{panel.close();kingdomMenu()}
 updateEconomy()
}
function updateEconomy(){
 const button=$('economyBtn')
 button.hidden=!s.mobileVillage
 if(button.hidden)return
 const workers=villagers(s),jobs=s.build.filter(b=>b.harvest||b.gatherAt)
 const idle=workers.filter(u=>villagerStatus(u)==='Idle').length
 button.lastChild.textContent='Village · L · '+(idle?idle+' idle':workers.length+' villagers')
 const open=panel.open&&$('economy')
 goods.forEach((name,k)=>{
  const limit=storageLimit(s,k),n=s.bag[k],label=n+' / '+limit,full=n>=limit
  const counter=$('bag').children[k]
  const title=name+' · '+label+' · L for economy'+(k===2?'\n'+'Mine silver or defeat bosses. Spend it on upgrades, research, promotions (Q), abilities (H) and enchanted gear (I).':'')
  if(counter.title!==uiText(title))counter.title=title
  counter.classList.toggle('full',full)
  if(!open)return
  const tile=$('stores').children[k]
  tile.classList.toggle('full',full)
  tile.querySelector('span').textContent=label
  const bar=tile.querySelector('progress')
  bar.max=limit;bar.value=n
 })
 if(!open)return
 const beds=villagerLimit(s)
 $('census').textContent=workers.length+' / '+beds+' beds · '+idle+' idle · '+workers.filter(u=>u.fix).length+' repairing'
 updateWorkforce(workers)
 $('selectWorkers').disabled=!workers.length
 $('arrival').textContent=arrivalText(workers.length)
 const list=$('workplaces'),key=jobs.map(b=>b.id).join(',')
 if(list.dataset.key!==key){
  list.dataset.key=key;list.replaceChildren()
  if(!jobs.length)list.textContent='Build a farm, sawmill or outpost with B.'
  for(const b of jobs){
   const row=document.createElement('div')
   row.innerHTML='<div><b></b><small></small></div><strong></strong>'
   row.prepend(icon(b.kind));list.append(row)
  }
 }
 jobs.forEach((b,i)=>{
  const row=list.children[i]
  row.querySelector('b').textContent=(b.plan||b.kind)+' Lv '+b.lv+' · ('+b.x+', '+b.y+')'
  row.querySelector('small').textContent=jobStatus(b)
  row.querySelector('strong').textContent=b.helpers?'+'+b.helpers*25+'% speed':'Normal'
 })
 const market=hasMarket(s)
 $('planMarket').hidden=market
 $('planMarket').disabled=!affordable('Market')
 $('planStore').disabled=!affordable('Warehouse')
 $('deals').hidden=!market
 $('marketStatus').textContent=!market?'Build a Market to unlock trading.':s.tradeAt>s.tick?'Next trade in '+Math.ceil((s.tradeAt-s.tick)/20)+'s':'Open · One team trade every 20s'
 exchanges.forEach((deal,i)=>{
  const btn=$('deals').children[i],reason=tradeLock(s,deal)
  btn.disabled=!!reason||!p.hp
  btn.lastChild.textContent=reason||'Trade'
 })
}
function guildView(){
 if(!s.studies)return
 show('Guild Hall','<aside id=unlockHelp data-context=hall hidden></aside><div id=hallInfo></div><div id=hall></div><div id=recallInfo></div>')
 for(const [branch,name] of ['Masons','Growers','Pathfinders'].entries()){
  const col=document.createElement('article')
  col.innerHTML='<h3>'+name+'</h3>'
  for(let i=branch*2;i<branch*2+2;i++){
   const study=studies[i],button=document.createElement('button')
   button.id='study'+i
   const cost=study.cost.map((v,k)=>v?v+' '+goods[k]:'').filter(Boolean).join(' · ')
   button.innerHTML='<b>'+study.name+'</b><small>'+study.effect+'</small><em>'+cost+'</em><strong></strong>'
   button.prepend(icon(study.icon))
   button.onclick=()=>{send('Research',{index:i});updateGuild()}
   col.append(button)
  }
  $('hall').append(col)
 }
 updateGuild()
}
function updateGuild(){
 const guild=$('guild'),recall=$('recall')
 guild.hidden=!s.studies
 if(!s.studies){recall.hidden=true;return}
 const count=s.studies.length,r=s.research,remaining=end=>Math.ceil((end-s.tick)/20)+'s'
 $('guildTitle').textContent=r?studies[r.index].name+' · '+remaining(r.end):(s.build[0].lv>=8?royalEra(s.build[0].lv):ages[ageOf(s)]+' Age')+' · U'
 $('guildState').textContent=r?'Researching · U':count+' / 6 complete'
 $('guildBar').hidden=!r
 if(r)$('guildBar').value=1-(r.end-s.tick)/studyTime(r.index)
 recall.hidden=count<3
 recall.disabled=!p.hp||!!p.recalling||p.recallAt>s.tick||dist(p,s.build[0])<=3
 recall.textContent=p.recalling?'Returning · '+remaining(p.recalling):p.recallAt>s.tick?'Recall · '+remaining(p.recallAt):'Recall · X'
 if(!$('hall')||!panel.open)return
 $('hallInfo').textContent=(r?studies[r.index].name+' finishes in '+remaining(r.end):dist(p,s.build[0])>3?'Move within 3 tiles of the keep to start research.':'Choose a project using shared supplies.')+' · '+ages[ageOf(s)]+' Age · Building level cap · '+ageCaps[ageOf(s)]
 $('recallInfo').textContent=(count<3?'Recall · '+count+'/3 projects completed to unlock':'Recall unlocked · X')+' — Stand still for 3s to return home with followers within 3 tiles. Damage interrupts recall. Recharges in 90s.'
 const suggested=ageOf(s)<3?ageAdvice(s,p,ageOf(s)+1).choices:[]
 studies.forEach((study,i)=>{
  const button=$('study'+i),reason=studyLock(s,p,i),active=r?.index===i
  button.disabled=!!reason
  button.className=!reason?'available':active?'working':s.studies.includes(i)?'done':''
  const recommended=suggested.includes(i)
  button.classList.toggle('recommended',recommended)
  const title=button.querySelector('b'),name=(recommended?'★ ':'')+study.name
  if(title.textContent!==uiText(name))title.textContent=name
  const tip=studyHint(s,p,i,reason)
  button.querySelector('strong').textContent=active?'Researching · '+remaining(r.end):tip||reason||'Research · '+(coach?1:studyTime(i)/20)+'s'
 })
}
function weatherView(){
 show('Season forecast','<div id=forecast></div><div id=weatherGuide></div><aside id=unlockHelp data-context=weather hidden></aside><button id=protect></button><div id=tryWeather></div>')
 $('protect').onclick=()=>send('ProtectCrops')
 if(s.weatherPractice!=null)for(const [i,w] of calendar.entries()){
  const btn=document.createElement('button')
  btn.textContent=w.icon+' '+w.name
  btn.onclick=()=>{s.weatherPractice=i;delete s.protectedDay;game.survey();updateWeather()}
  $('tryWeather').append(btn)
 }
 updateWeather()
}
function updateWeather(){
 const current=weatherFor(s)
 $('weather').textContent=current.icon+' '+current.season+' · '+current.name+' · N'
 if(!panel.open||!$('forecast'))return
 const days=Array.from({length:4},(_,i)=>{
  const w=weatherFor(s,i)
  const yieldNow=i?w.food+(s.studies.includes(3)?1:0):output({kind:'Farm',lv:1},s)
  return '<div><small>'+(i?'Day '+(s.day+i):'Today')+' · '+w.season+'</small><i>'+w.icon+'</i><b>'+w.name+'</b><span>'+yieldNow+' food</span><span>'+(9-w.loss)+' sight</span></div>'
 }).join('')
 if($('forecast').dataset.days!==days){$('forecast').dataset.days=days;$('forecast').innerHTML=days}
 $('weatherGuide').textContent='Seasons change every two days. Food is per level 1 farm harvest. Sight is the hero radius in tiles. Watchtowers keep full sight. Rain adds 3 water at dawn if space allows.'
 const protectedNow=s.protectedDay===s.day
 $('protect').disabled=!p.hp||protectedNow||current.food>=2||s.bag[3]<4
 $('protect').textContent=protectedNow?'All farms protected until dawn':current.food>=2?'No crop protection needed':s.bag[3]<4?'Need 4 water to protect farms':'Restore normal farm yields until dawn · 4 Water'
}
function drawWeather(c,w,h,ms){
 const climate=weatherFor(s),storm=climate.name==='Blizzard',rain=climate.name==='Rain'
 if(hasEvent(s,'moon')&&s.night){
  c.save();c.fillStyle='#ae174535';c.fillRect(0,0,w,h);c.restore()
 }
 if(hasEvent(s,'meteor')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  c.save()
  for(let i=0;i<5;i++){
   const t=(ms/3800+i*.218)%1
   const x=w*((i*.73+.26)%1)-t*380,y=t*(h+100)-50
   stroke(c,[[x,y],[x+22,y-36]],'#ffe8b477',2)
   oval(c,x,y,3,3,'#fff6cb')
  }
  c.restore()
 }
 if(!climate.tint)return
 c.save();c.fillStyle=climate.tint;c.fillRect(0,0,w,h)
 const t=matchMedia('(prefers-reduced-motion: reduce)').matches?0:ms/1000
 if(climate.name==='Mist'||storm){
  for(let i=0;i<6;i++){
   const x=(i*417+t*17)%(w+600)-300,y=h*(i+.5)/6
   const g=c.createRadialGradient(x,y,0,x,y,320)
   g.addColorStop(0,'#e6f5ff44');g.addColorStop(1,'#e6f5ff00')
   c.fillStyle=g;c.fillRect(x-320,y-320,640,640)
  }
 }
 if(rain||climate.season==='Winter'||climate.name==='Harvest'){
  const leaf=climate.name==='Harvest'
  const count=Math.min(550,Math.round(w*h/(leaf?34000:storm?2200:rain?3400:6500)))
  c.beginPath()
  for(let i=0;i<count;i++){
   const drift=rain?180:storm?235:30
   const speed=(rain?610:storm?155:leaf?38:66)*(.7+i%11*.06)
   const x=(i*137.51+t*drift+Math.sin(t+i)*12+w)%(w+30)-15
   const y=(i*79.83+t*speed)%(h+30)-15
   c.moveTo(x,y)
   if(rain)c.lineTo(x+4,y+14)
   else if(leaf)c.ellipse(x,y,4,1.8,t*2+i,0,Math.PI*2)
   else c.arc(x,y,1+i%3*.55,0,Math.PI*2)
  }
  if(rain){c.strokeStyle='#d8f4ff99';c.lineWidth=1.4;c.stroke()}
  else{c.fillStyle=leaf?'#ffab40cc':'#f5feffcc';c.fill()}
 }
 c.restore()
}
function setupCampaign(){
 $('time').onclick=weatherView
 $('economyBtn').prepend(icon('Warehouse'))
 $('economyBtn').onclick=economyView
 $('guild').innerHTML='<span><span id=guildTitle></span><small id=guildState></small><progress id=guildBar max="1" hidden></progress></span>'
 $('guild').prepend(icon('Keep',2))
 $('guild').onclick=guildView
 $('recall').onclick=()=>send('Recall')
 $('recall').title='Stand still for 3s to return to the keep with nearby followers'
 $('trade').prepend(wagonIcon(contracts[0]))
 $('trade').onclick=tradeMenu
 $('campaign').prepend(icon('Keep',2))
 $('campaign').onclick=campaignView
 $('pause').hidden=!!room
 $('pause').onclick=pauseSolo
 panel.addEventListener('close',()=>{
  if(!panel.open){paused=false;restored=false}
 })
 if(!room){
  addEventListener('pagehide',()=>saveSolo())
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden)saveSolo()
  })
 }
 if(s.empireTrial&&!s.habitatTrial&&params.get('hero')!=='1')inspect(s.build[0])
 else if(s.smithTrial)inventoryView()
 else if(s.weatherPractice!=null)weatherView()
 else if(s.trial||params.get('hero')==='1'&&!room)heroView()
 else if(params.get('village')==='1'&&!room)economyView()
 else if(restored){seenVictory=!!s.beacon?.wonAt;pauseMenu()}
 else if(params.get('guild')==='1'&&!room)guildView()
 else if(s.practice||s.adventureTrial)campaignView()
}
function campaignHud(){
 $('campaign').hidden=!!room&&s.caches==null
 if($('campaign').hidden)return
 if(!s.beacon?.wonAt)seenVictory=false
 if(s.beacon?.wonAt&&!seenVictory&&!s.over){
  seenVictory=true
  if(!room){
   clear();paused=true
   campaignView()
  }
 }
 updateCampaign()
}

const $=id=>document.getElementById(id),world=$('world'),panel=$('panel'),keys={}
const params=new URLSearchParams(location.search)
const room=/^[A-Z0-9]{5}$/.test(params.get('room')||'')?params.get('room'):null
const nameKey='pinewatch.displayName'
let savedName=''
try{savedName=playerName(localStorage.getItem(nameKey))}catch{}
const nightStart=params.get('night')==='1'&&!room
const siegeStart=params.get('siege')==='1'&&!room
const tutorialMode=!room&&params.get('tutorial')==='1'
// Reuse the live controls so keyboard shortcuts and network updates stay in sync.
// Guided lessons keep their original visible targets.
if(!tutorialMode){
 const left=document.createElement('div'),settings=document.createElement('div')
 left.id='commandDock';left.className='float'
 left.innerHTML='<button id=commandToggle aria-expanded=false aria-controls=commandList>☰ <span>Kingdom</span><span id=offerDot hidden>●</span></button><div id=commandList hidden><b>Management</b><div id=management></div><b>Exploration</b></div>'
 settings.id='settingsDock'
 settings.innerHTML='<button id=settingsToggle aria-expanded=false aria-controls=settingsList>⚙ <span>Settings</span></button><div id=settingsList hidden></div>'
 document.body.append(left)
 $('team').append(settings)
 $('settingsList').append($('sound'),$('language'),$('help'),$('dev'))
 const gallery=document.createElement('button')
 gallery.textContent=uiText('Animation gallery')+' ↗'
 gallery.style.gridColumn='1 / -1'
 gallery.onclick=()=>window.open('gallery.html','_blank','noopener')
 $('settingsList').append(gallery)
 $('management').append($('economyBtn'),$('guild'),$('diplomacy'))
 $('commandList').append($('quest'))
 left.append($('campaign'),$('trade'),$('council'),$('danger'))
 const menus=[[$('commandToggle'),$('commandList')],[$('settingsToggle'),$('settingsList')]]
 function toggleMenu(active){
  for(const [button,list] of menus){
   list.hidden=button!==active
   button.setAttribute('aria-expanded',String(!list.hidden))
  }
 }
 for(const [button,list] of menus)button.onclick=()=>toggleMenu(list.hidden?button:null)
 document.addEventListener('click',e=>{
  if(!menus.some(([button])=>button.contains(e.target)))toggleMenu(null)
 })
 world.addEventListener('pointerdown',()=>toggleMenu(null))
 document.addEventListener('keydown',e=>{
  if(menus.every(([,list])=>list.hidden))return
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation()}
  if(!['Tab','Shift','Enter',' '].includes(e.key))toggleMenu(null)
  if(e.key==='Tab'&&e.target.closest?.('#commandDock,#settingsDock'))e.stopPropagation()
 },true)
 document.body.classList.add('playHud')
}
const survivalMode=tutorialMode&&params.get('survival')==='1'
let coach
let personalCode
let game=openMatch(),s=game.s,id=1,token,seq=0,place='',mouse={},fire=false,p=s.players[0],camX,camY,zoom=1
const online=location.pathname=='/index.html'&&location.search.includes('server=1')
if(!room&&savedName)p.displayName=savedName
let socket,dirty=false
if(room&&online){
 // The server keeps a dropped hero for 30 seconds; the key in this tab's session reclaims it.
 const keyName='pinewatch.key.'+room
 let mirror,stopped=false,retries=0,viaEvents=!window.WebSocket
 // Keep a live resume key even when browser storage is unavailable.
 let resumeKey='',pick='ask'
 try{resumeKey=sessionStorage.getItem(keyName)||''}catch{}
 if(!resumeKey)try{resumeKey=localStorage.getItem(keyName)||''}catch{}
 const banner=document.createElement('div')
 banner.style.cssText='position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:9;padding:4px 12px;border-radius:8px;background:#000c;color:#fff;font:13px/1.5 system-ui,sans-serif;pointer-events:none'
 banner.hidden=true
 document.body.append(banner)
 const message=text=>{
  let data=JSON.parse(text)
  if(data.heroes){
   stopped=true;banner.hidden=true
   chooseReturningHero(data,value=>{pick=value;resumeKey='';stopped=false;connect()})
  }
  else if(data.saveError){stopped=true;banner.hidden=true;show('Party','Could not load the saved room.')}
  else if(data.full){stopped=true;banner.hidden=true;show('Room full','16 defenders are already playing. <a href="/">Return home</a>')}
  else if(data.replaced){stopped=true;token=null;resetPrediction();socket?.close();socket=null;banner.hidden=true;show('Playing elsewhere','This hero is now controlled from another tab or window. <a href="/">Return home</a>')}
  else if(data.key){
   if(data.recovery)personalCode=data.recovery
   const resumeKeyBefore=resumeKey
   token=resumeKey=data.key;id=data.id;seq=Math.max(seq,data.seq||0);retries=0
   mirror=null;resetPrediction();banner.hidden=true
   try{sessionStorage.setItem(keyName,token)}catch{}
   try{localStorage.setItem(keyName,token);localStorage.setItem('pinewatch.lastRoom',room)}catch{}
   if(savedName&&(pick==='new'||(pick==='ask'&&!resumeKeyBefore)))send('Rename',{name:savedName})
   pick='ask'
  }
  else if(data.s||mirror){
   mirror=data.s||patch(mirror,data.p)
   receive(mirror)
  }
 }
 const lost=()=>{banner.hidden=true;show('Disconnected','<button onclick="location.reload()">Reconnect</button>')}
 // Retries take about 15 seconds in all, well inside the server's grace period.
 const retry=()=>{
  token=null
  if(stopped)return
  releaseControls();resetPrediction()
  if(retries>=5)return lost()
  banner.textContent='Connection lost · reconnecting…';banner.hidden=false
  setTimeout(connect,500*2**retries++)
 }
 const connect=()=>{
  const query='?room='+encodeURIComponent(room)+'&pick='+pick+'&size='+mapWidth(params.get('size'))+(resumeKey?'&key='+encodeURIComponent(resumeKey):'')
  // Server-sent events plus POST remain the fallback where WebSockets are blocked.
  if(viaEvents){
   const events=new EventSource('/events'+query)
   events.onmessage=e=>{message(e.data);if(stopped)events.close()}
   events.onerror=()=>{events.close();retry()}
   return
  }
  let opened=false
  socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws'+query)
  socket.onopen=()=>opened=true
  socket.onmessage=e=>message(e.data)
  const current=socket
  socket.onclose=()=>{if(socket!==current)return;socket=null;if(stopped)return;if(opened||retries)retry();else{viaEvents=true;connect()}}
 }
 connect()
 setInterval(predict,50)
}else setInterval(soloTick,50)
// Your own hero moves locally at once. Each server state reports the last input it applied,
// so the client restarts from the server position and replays the inputs still in flight.
let guess=null,trail=[],shift={x:0,y:0}
function resetPrediction(){
 guess=null;trail=[];shift={x:0,y:0}
 sentAt.clear();roundTrip=null
 playback.length=0;at=frame=arrived=undefined;jitter=0
 ahead=aheadOf=null;blend=0;poses.clear()
}
const wallSets=new WeakMap()
function walls(state){
 let set=wallSets.get(state)
 if(!set){
  set=closedWater(state)
  for(const b of state.build)if(b.kind==='Wall')set.add(cell(b.x,b.y))
  for(const c of state.camps||[])if(c.hp)
   for(const b of ramparts(state,c))if(closedRampart(c,b))set.add(cell(b.x,b.y))
  wallSets.set(state,set)
 }
 return set
}
function heroSpeed(me,state){
 return .116*(me.chilled>state.tick?.55:1)*(1+.08*(me.talents?.[0]||0)+(me.relic===0?.12:0))*(state.studies.includes(4)&&Math.hypot(me.x,me.y)>8?1.15:1)
}
function step(o,x,y,v,blocked){
 const len=Math.hypot(x,y)
 if(!len)return
 const ok=(a,b)=>Math.max(Math.abs(a),Math.abs(b))<edge+.49&&!blocked.has(cell(a,b))
 if(ok(o.x+x*v/len,o.y))o.x+=x*v/len
 if(ok(o.x,o.y+y*v/len))o.y+=y*v/len
}
function predict(){
 if(!token||paused)return
 const state=playback.at(-1),me=state?.players.find(o=>o.id===id)
 const x=+!!keys.d-!!keys.a,y=+!!keys.s-!!keys.w
 const sent=x||y||dirty?send(undefined,{},true):null
 if(!me||!me.hp||me.approach||me.recalling||me.dash?.end>=state.tick||state.over){guess=null;trail=[];shift={x:0,y:0};return}
 if(!guess)guess={x:me.x,y:me.y,px:me.x,py:me.y}
 guess.px=guess.x;guess.py=guess.y;guess.at=performance.now()
 // Continue sending inputs even when prediction pauses. Replay only a
 // bounded tail after a stall so an old backlog cannot launch the hero.
 if(!sent)return
 const horizon=predictionWindow(roundTrip,jitter)
 if(performance.now()-arrived>horizon)return
 step(guess,x,y,heroSpeed(me,state),walls(state))
 trail.push({seq:sent.seq,x,y})
 if(trail.length>Math.ceil(horizon/50)+3)trail.shift()
}
// Network panel: backtick or ?net=1. Round trip runs from sending an input to the first state that applied it.
const sentAt=new Map()
let roundTrip=null,frames=0,fps=0
function measure(state){
 const ack=state.players.find(o=>o.id===id)?.ack
 if(ack==null||!sentAt.has(ack))return
 const sample=performance.now()-sentAt.get(ack)
 roundTrip=roundTrip==null?sample:roundTrip+(sample-roundTrip)*.2
 for(const k of sentAt.keys())if(k<=ack)sentAt.delete(k)
}
const net=document.createElement('div')
net.style.cssText='position:fixed;bottom:150px;left:50%;transform:translateX(-50%);z-index:9;max-width:calc(100vw - 24px);padding:4px 10px;border-radius:8px;background:#000c;color:#fff;font:11px/1.5 ui-monospace,monospace;text-align:center;pointer-events:none'
net.hidden=params.get('net')!=='1'
document.body.append(net)
setInterval(()=>{
 fps=frames*2;frames=0
 if(net.hidden)return
 const link=!room||!online?'Solo':socket?.readyState===1?'WebSocket':token?'Fallback (SSE + POST)':'Connecting'
 const buffer=playback.length&&at!=null?Math.max(0,(playback.at(-1).tick-at)*50):0
 net.textContent=[link,'round trip '+(roundTrip==null?'–':Math.round(roundTrip)+' ms'),'buffer '+Math.round(buffer)+' ms','jitter '+Math.round(jitter*50)+' ms',fps+' fps','prediction '+(guess?'on':'off')].join(' · ')
},500)
function reconcile(state){
 measure(state)
 const me=guess&&state.players.find(o=>o.id===id)
 if(!me)return
 // The server clears held input after a timeout, leaving no sequence to replay.
 if(me.ack==null){
  guess=null;trail=[];shift={x:0,y:0}
  return
 }
 trail=trail.filter(e=>e.seq>me.ack)
 const fixed={x:me.x,y:me.y},v=heroSpeed(me,state),blocked=walls(state)
 for(const e of trail)step(fixed,e.x,e.y,v,blocked)
 const dx=fixed.x-guess.x,dy=fixed.y-guess.y
 const teleport=!me.hp||me.approach||me.recalling||me.dash?.end>=state.tick||state.over
 const smoothing=predictionCorrection(dx,dy,jitter,teleport)
 if(!smoothing){guess=null;trail=[];shift={x:0,y:0};return}
 if(Math.hypot(dx,dy)>.01)shift.ms=smoothing
 guess.x+=dx;guess.y+=dy;guess.px+=dx;guess.py+=dy
 shift.x-=dx;shift.y-=dy
}
// Online states play back on the server's tick timeline, slightly delayed,
// so uneven or bunched network delivery still renders at a steady pace.
const playback=[]
let arrived,jitter=0,at,frame,ahead=null,aheadOf=null,blend=0
function receive(state){
 setWorldSize(state.width)
 const last=playback.at(-1),now=performance.now()
 if(last&&state.tick<last.tick)resetPrediction()
 if(last&&state.tick>last.tick&&now-arrived<3000){
  const late=(now-arrived)/50-(state.tick-last.tick),sample=Math.min(5,Math.abs(late))
  // Rise fast and settle slowly, so one network stall widens the buffer before the next.
  jitter+=(sample-jitter)*(sample>jitter?.3:.02)
 }
 arrived=now
 if(last?.tick===state.tick&&playback.length)playback[playback.length-1]=state
 else playback.push(state)
 if(playback.length>60)playback.splice(0,playback.length-60)
 reconcile(state)
}
function present(){
 if(!playback.length)return false
 const now=performance.now(),newest=playback.at(-1).tick,target=Math.min(10,3+2*jitter),behind=newest-at
 // Drift playback speed a few percent to hold the buffer near its target; far behind, play at double speed.
 if(at==null||behind>40||at>newest+2)at=newest-target
 else at=Math.min(newest,at+Math.min(250,now-frame)/50*(behind>10?2:1+Math.max(-.3,Math.min(.3,(behind-target)*.1))))
 frame=now
 while(playback.length>1&&playback[1].tick<=at)playback.shift()
 const [current,next]=playback
 if(s!==current){
  s=current
  if(!s.over&&panel.dataset.end){panel.close();delete panel.dataset.end}
 }
 if(aheadOf!==next){
  aheadOf=next
  ahead=new Map(next?[...next.players,...next.units,...(next.wildlife||[]),...next.cart?[next.cart]:[]].map(o=>[o.kind+'-'+o.id,o]):[])
 }
 blend=next?Math.max(0,Math.min(1,(at-current.tick)/(next.tick-current.tick))):0
 return true
}
function send(a,extra={},now=false){
 if(paused||room&&online&&!token)return
 // Online, plain key state rides on the next prediction tick so each tick maps to one input.
 if(!a&&!now&&token){dirty=true;return}
 dirty=false
 let d={x:+!!keys.d-!!keys.a,y:+!!keys.s-!!keys.w,e:keys.e,r:keys.r,fire:fire||keys[' '],x1:mouse.x,y1:mouse.y,a,ids:a?[...selected]:undefined,...extra,seq:++seq,reset:a=='Restart'}
 if(token){sentAt.set(d.seq,performance.now());if(sentAt.size>200)sentAt.delete(sentAt.keys().next().value)}
 if(socket?.readyState===1)socket.send(JSON.stringify(d))
 else if(token)fetch('/input',{method:'POST',headers:{'X-Player':token},body:JSON.stringify(d)}).catch(()=>{})
 else if(coach)coach.input(d)
 else if(!room||!online)game.input(id,d)
 return d
}
setInterval(()=>{if(token)send()},250)
function clear(){
 for(let k in keys)delete keys[k]
 fire=false
 send(undefined,{},true)
}
function show(title,body){
 clear();panel.querySelector('section').innerHTML='<h2>'+title+'</h2>'+body;panel.showModal();panel.scrollTop=0
}
$('close').onclick=()=>panel.close()
$('help').onclick=()=>show('Pinewatch 68','O · Diplomacy<p>Q · Army roster. Train specialists at the Barracks, Lodge or Chapel. Wounded troops move slower and heal near the keep.<p>Tab · Kingdom overview. Teal carts take ore to the nearest reachable warehouse or keep. Click a cart to assign escorts. Recover lost cargo within 90 seconds.<p>Click buildings to compare upgrades. Research two projects per age with U. Level limits are 2, 3, 5 and 7. Claim mines from the Bronze Age. Select villagers and right-click a claimed mine. Level 5 towers can choose one permanent specialization.<p>Choose map size with P → New run or when creating a room. Follow dirt roads to crossings. Stand on a riverbank and hold E to fish or use Auto to fill water. Build wooden bridges with B for 30 wood. Enemies can break your bridges.<p>Press U for technology ages and Q for formations. Guarded camps grow at dawn. Seek purple vaults near the four outer edges, clear three rounds and break the entrance for relics.<p>Press K for world events, boss tactics and team votes every fifth day. Press I for equipment. Build a Blacksmith at Keep level 2 and upgrade it to unlock better gear.<p>Press B to browse building groups. Upgrade the Keep to unlock six special buildings. Idle villagers repair buildings within 12 tiles for free. Hold stops automatic repairs.<p>Three bursts charge a trophy power. Press Y to use it within five tiles. Each trophy stores its own charge.<p>Defeat Wild Hunt beasts to earn team trophies. Press H at the Keep and equip one to power up every fifth hit.<p>Night 2 introduces acid Spitters, night 4 adds wall-breaking Rams and night 6 brings Frost Moths. Leave the colored circles before impact.<p>At half health the Bear King calls down rocks. Leave the red circles, then attack for double damage during recovery.<p>Press <b>N</b> to check the forecast and protect crops in drought or winter.<p>Press <b>B</b> for watchtowers, workshops and snares. Click a wall or gate to reinforce it. Workshops automatically repair nearby buildings while keeping 20 wood in reserve.<p>Explore four outer regions with your team. Press <b>M</b> for the chart. Find a hidden chest in each region and hold <b>E</b> beside it. Heroes and outposts reveal nine tiles around them.<p>Press <b>H</b> near the keep to choose a class or equip a relic. Use <b>Z</b> for your class ability. Stormcaller chains lightning between three enemies. Open Hero talents to invest points or refund them at the keep. Team XP comes from kills, caches and caravans.<p>Press <b>L</b> to manage villagers, storage and trade. Choose a resource per villager in the workforce list, or select villagers and right-click a resource. Manual orders cancel gathering. Right-click near production to boost speed or on a damaged building to repair it. Build a Market for trade. Build warehouses for more beds.<p>Press <b>U</b> near the keep to research team upgrades. Complete three projects to unlock <b>X</b> for Recall.<p>Press <b>V</b> for caravan sightings, <b>J</b> for the campaign and <b>P</b> to pause solo play. Normal solo games autosave in this browser. Protect the keep through endless nights. Move to begin. The first night starts after 90 seconds.<p><b>Banner raids</b> · Scouts mark the attack route 30 seconds before night. Press M for the enemy lineup. Every fifth night brings two fronts. From night 9, defeat the captain in the first 28 seconds to halve reinforcements. Check M for their approach. Press <b>G</b> to send the team’s soldiers to the threatened section. Defeat the captain before dawn and spend your talent point with <b>H</b>.</p><p><b>WASD</b> Move through buildings and gates. Scroll to zoom. Heal beside the keep.</p><p><b>Click or Space</b> F switches between melee and ranged class attacks. <b>T</b> Toggle automatic attacks and idle gathering. Stand within 1.5 tiles of resources with no enemies within 6 tiles. Chests still require E.</p><p>Click a hen within 2 tiles to collect eggs. Click rabbits or deer to hunt for food. Wildlife is ignored by automatic attacks.<p>Stand still and hold <b>E</b> for '+gatherTime(s)/20+'s beside a resource or <b>R</b> beside a damaged building. Hero and villager repairs are free.</p><p><b>B</b> Build within five tiles of your hero or an outpost. Drag to lay walls. Outposts require your hero nearby. They gather and heal within four tiles. Right-click to cancel. <b>Q</b> Everyone can command all soldiers. Follow uses the hero who gave the order. Hold stops movement and attacks. Auto defend resumes local patrol. Drag to select and right-click to move. Click buildings to upgrade. Barracks train guards every 30s and lodges train archers every 35s. Troops eat every 30s. Click the troop meter for supplies. Enemy patrols intensify 4, 8 and 12 tiles from walls and gates.</p>Press <b>M</b> for expeditions and team pings. <b>C</b> dashes in your movement direction. Avoid the Bear King’s red circle. Defeated heroes return in 8 seconds. Losing the keep ends the run.')
function updateParty(){
 const roster=$('roster')
 if(!roster||!panel.open)return
 const names=s.players.map(o=>'P'+o.id+' · '+(o.displayName||uiText('Player')+' '+o.id)+(o.id===id?uiText(' (you)'):'')+' · '+uiText(heroClasses[o.profession].name)+(o.teamRole?' · '+uiText(o.teamRole):'')+(o.offline?' · '+uiText('Offline'):''))
 const key=JSON.stringify([names,trackedPlayer])
 if(roster.dataset.key===key)return
 roster.dataset.key=key
 roster.replaceChildren(...names.map((name,i)=>{
  const o=s.players[i],active=!o.offline&&o.id!==id
  const row=document.createElement(active?'button':'span')
  row.textContent=name+(active?' · '+uiText(o.id===trackedPlayer?'Stop tracking':'Track player'):'')
  if(active)row.onclick=()=>toggleTrack(o.id)
  return row
 }))
}
function chooseReturningHero(data,choose){
 const vi=document.documentElement.lang==='vi'
 show((vi?'Chọn anh hùng':'Choose your hero')+' · '+room,
  '<p>'+(vi?'Ngày ':'Day ')+data.day+' · '+(vi?'Chọn nhân vật bạn đã chơi lần trước.':'Pick the hero you played last time.')+'</p><div id="returnHeroes" translate=no></div>')
 const grid=$('returnHeroes')
 let chosen=false
 panel.addEventListener('close',()=>{if(!chosen)location.href='/index.html?server=1'},{once:true})
 function option(value,title,disabled,profession){
  const b=document.createElement('button')
  b.disabled=disabled
  if(profession!=null){
   const portrait=document.createElement('canvas')
   portrait.width=portrait.height=64
   const draw=()=>{if(b.isConnected&&!heroSprite(portrait.getContext('2d'),profession,0,0,0,64,64))setTimeout(draw,250)}
   b.append(portrait);requestAnimationFrame(draw)
  }
  b.append(document.createTextNode(title))
  b.onclick=()=>{chosen=true;panel.close();choose(value)}
  grid.append(b)
 }
 for(const h of data.heroes){
  const name='P'+h.id+(h.displayName?' · '+h.displayName:'')+' · '+uiText(heroClasses[h.profession].name)
  option(h.id,name+(h.busy?(vi?' · Đang chơi':' · Playing'):''),h.busy,h.profession)
 }
 if(data.canJoin)option('new',vi?'+ Tạo anh hùng mới':'+ New hero')
}
function setupSaves(){
 const box=$('savedRooms')
 const label=(vi,en)=>document.documentElement.lang==='vi'?vi:en
 const status=box.querySelector('small'),list=box.querySelector('.backupList')
 const input=box.querySelector('input'),secret=box.querySelector('input[type=password]')
 input.value=room||''
 const button=(parent,text,fn)=>{
  const b=document.createElement('button')
  b.type='button';b.textContent=text;parent.append(b)
  b.onclick=async()=>{
   b.disabled=true;status.textContent=''
   try{await fn()}catch{status.textContent=label('Kiểm tra mã phòng, mã cá nhân và tệp lưu trên máy chủ này.','Check the room, personal code and save file on this server.')}
   finally{b.disabled=false}
  }
 }
 const request=async(action,name,file='',body)=>{
  const code=secret.value.trim().replace(/-/g,'').toLowerCase()
  const headers=code?{'X-Recovery':code}:{'X-Player':name===room?token:localStorage.getItem('pinewatch.key.'+name)}
  const r=await fetch('/saves/'+action+'?'+new URLSearchParams({room:name,file}),{method:'POST',headers,body})
  if(!r.ok)throw Error()
  return action==='export'?r.blob():r.json()
 }
 function enter(name,key){
  sessionStorage.setItem('pinewatch.key.'+name,key)
  location.href='/index.html?server=1&room='+name
 }
 const name=()=>input.value.trim().toUpperCase()
 const controls=box.querySelector('nav')
 button(controls,label('Lịch sử của chủ phòng','Host history'),async()=>{
  const n=name()
  list.replaceChildren()
  const rows=await request('history',n)
  if(!rows.length)status.textContent=label('Chưa có bản sao.','No backups yet.')
  for(const row of rows){
   const item=document.createElement('div')
   item.textContent=n+' · '+label('Ngày ','Day ')+row.day+' · '+new Date(row.time).toLocaleString()
   list.append(item)
   button(item,label('Mở phòng mới','Restore to new room'),async()=>{
    const fork=await request('restore',n,row.file)
    enter(fork.room,fork.key)
   })
   button(item,label('Tải về','Download'),async()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(await request('export',n,row.file))
    a.download=row.file.replace('.json','.pinewatch');a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   })
  }
 })
 button(box,label('Nhập vào phòng mới','Import to new room'),async()=>{
  const file=box.querySelector('input[type=file]').files[0]
  if(!file||!secret.value.trim())throw Error()
  const fork=await request('import',name(),'',file)
  enter(fork.room,fork.key)
 })
 const known=box.querySelector('aside')
 try{
  for(const k of Object.keys(localStorage).filter(k=>/^pinewatch\.key\.[A-Z0-9]{5}$/.test(k))){
   const n=k.slice(-5)
   box.addEventListener('toggle',async()=>{
    try{
     const info=await request('summary',n)
     const title=n+' · '+label('Ngày ','Day ')+info.day+' · '+info.size+(info.host?label(' · Chủ phòng',' · Host'):'')
     button(known,title,()=>{input.value=n;secret.value='';list.replaceChildren()})
    }catch{}
   },{once:true})
  }
 }catch{}
 button(known,label('Vào lại','Rejoin'),async()=>{
  const n=name()
  if(/^[A-Z0-9]{5}$/.test(n))location.href='/index.html?server=1&room='+n
 })
 if(room&&id===1){
  const field=box.querySelector('output')
  button(field,label('Mã chủ phòng để nhập tệp','Show host import code'),()=>{
   field.textContent=personalCode?.match(/.{4}/g).join('-')||label('Chưa kết nối','Not connected')
  })
 }
}
$('party').onclick=()=>{
 show('Party · '+(room?'<span translate=no>'+room+'</span>':'Solo'),`<div id="partyMenu">${worldBrief()}
 <form id="rename"><label for="nickname">Your display name</label>
 <div><input id="nickname" placeholder="Player name" autocomplete="off" maxlength="32"><button>Save name</button></div>
 <small id="nameStatus" role="status">Up to 16 characters · visible to your party</small></form>
 <div id="roster" translate=no></div>
 ${online?`<details id="savedRooms" translate=no><summary>${document.documentElement.lang==='vi'?'Phòng đã lưu':'Saved rooms'}</summary>
 <output></output><small role=status></small>
 <aside></aside>
 <input maxlength=5 placeholder="${document.documentElement.lang==='vi'?'Mã phòng':'Room code'}">
 <nav></nav><div class="backupList"></div>
 <small>${document.documentElement.lang==='vi'?'Nhập tệp trên máy chủ cũ bằng mã phòng ban đầu và mã riêng của chủ phòng.':'Import on the original server using the original room and host recovery codes.'}</small>
 <input type=password autocomplete=off placeholder="${document.documentElement.lang==='vi'?'Mã chủ phòng để nhập tệp':'Host import code'}">
 <input type=file accept=".pinewatch"></details>`:''}
 ${online?(room?'<button id="saveRoom">Save room now</button><small id="roomSaved" role="status">Autosaves every 30 seconds. Rejoin with this room code.</small><button id="copyInvite">Copy invite link</button><small id="inviteStatus"></small>':'<button id="lastRoom" hidden></button><p>Start a fresh match for up to 16 players.</p>')+
 sizePicker()+'<button id="create">Create room</button><form id="joinRoom"><input id="code" aria-label="Room code" maxlength="5" placeholder="Room code" required pattern="[A-Za-z0-9]{5}"><button id="join">Join room</button></form>':'<p>Open the game on the Node.js server to play online.</p>'}</div>`)
 $('nickname').value=p?.displayName||savedName
 $('rename').onsubmit=e=>{
  e.preventDefault()
  const value=playerName($('nickname').value)
  if(!value){$('nameStatus').textContent='Enter a name first.';return}
  savedName=value
  try{localStorage.setItem(nameKey,value)}catch{}
  $('nickname').value=value
  send('Rename',{name:value})
  const name=document.createElement('span');name.translate=false;name.textContent=value
  $('nameStatus').replaceChildren('Name saved · ',name)
  updateParty()
 }
 updateParty()
 if(!online)return
 setupSaves()
 if(room&&id!==1)$('saveRoom').hidden=true
 function enter(code){if(/^[A-Z0-9]{5}$/.test(code))location.href='/index.html?server=1&room='+code+'&size='+$('worldSize').value}
 $('create').onclick=()=>enter(crypto.getRandomValues(new Uint32Array(1))[0].toString(36).padStart(5,'0').slice(-5).toUpperCase())
 $('joinRoom').onsubmit=e=>{e.preventDefault();enter($('code').value.toUpperCase())}
 if(!room)try{
  const last=localStorage.getItem('pinewatch.lastRoom')
  if(/^[A-Z0-9]{5}$/.test(last)){
   const button=$('lastRoom')
   button.hidden=false;button.textContent=uiText('Rejoin room')+' · '+last
   button.onclick=()=>enter(last)
  }
 }catch{}
 if(room)$('saveRoom').onclick=async e=>{
  const button=e.currentTarget,status=$('roomSaved')
  button.disabled=true
  status.textContent=uiText('Saving…')
  try{
   const response=await fetch('/save-room',{method:'POST',headers:{'X-Player':token}})
   if(response.status===204)status.textContent=uiText('Room saved')+' · '+room+' · '+new Date().toLocaleTimeString()
   else if(response.status===409)status.textContent=uiText('Start a match before saving.')
   else throw Error()
  }catch{status.textContent=uiText('Save failed. Try again in a few seconds.')}
  finally{button.disabled=false}
 }
 if(room)$('copyInvite').onclick=async()=>{
  const link=location.origin+'/index.html?server=1&room='+room+'&size='+s.width
  try{await navigator.clipboard.writeText(link);$('inviteStatus').textContent='Link copied'}
  catch{$('inviteStatus').textContent=link}
 }
}
let selected=new Set(),wallStart,drag,hover,tx,ty,T,targets=[],marker,focus
const teamSoldiers=()=>s.units.filter(isSoldier)
const price=a=>(Array.isArray(a)?a:costs[a]).map((v,i)=>v?v+' '+goods[i]:'').filter(Boolean).join(' · ')
const affordable=a=>costs[a].every((v,i)=>v<=s.bag[i])
function options(title,desc,items){
 show(title,desc+'<div id=actions></div>')
 for(let [a,label,desc,run,stayOpen] of items){
  if(title=='Construction')$('actions').className='catalog'
  let b=document.createElement('button')
  if(a==='Outpost')b.className='outpost'
  if(defenseKinds.includes(a))b.className='fortification'
  if(a==='TalentPoint'||a in sprites||Object.hasOwn(civicFrames,a))b.append(icon(a))
  let v=document.createElement('div');v.innerHTML=label+'<small>'+desc+'</small>';b.append(v)
  b.onclick=()=>{if(!stayOpen)panel.close();run()};$('actions').append(b)
 }
}
const buildingGroups={
 Supplies:['Farm','Well','Sawmill','Warehouse','Windmill','Orchard','Timber Yard'],
 Defense:['War Bastion','Wall','Gate','Tower','Frost','Snare','Twin Tower','High Tower','Ember Tower','Ballista'],
 Training:['Barracks','Lodge','Chapel','Veteran Hall','Hawkeye Lodge','Tavern','Stable','Legion Hall'],
 Support:['Astral Spire','Workshop','Infirmary','Academy'],
 Economy:['Royal Mint','Market','Blacksmith','Trading Port','Refinery'],
 Expansion:['Road','Bridge','Outpost','Watchtower','Signal Beacon','Citadel']
}
function catalogSections(filter,level,allowed,lock){
 const sections=new Map(),later=new Map()
 for(const [group,kinds] of Object.entries(buildingGroups)){
  if(filter!=='All'&&group!==filter)continue
  for(const kind of kinds){
   if(!allowed(kind))continue
   const required=plans.get(kind)?.[1]||1
   const locked=required>level||lock(kind)
   const list=locked?later:sections,key=locked?(required>level?required:Infinity):group
   if(!list.has(key))list.set(key,[])
   list.get(key).push(kind)
  }
 }
 const tier=k=>plans.get(k)?.[1]||1
 for(const kinds of sections.values())kinds.sort((a,b)=>tier(a)-tier(b))
 for(const lv of [...later.keys()].sort((a,b)=>a-b))sections.set(lv===Infinity?'Boss rewards':'Keep Lv '+lv,later.get(lv))
 return sections
}
function constructionMenu(){
 const descriptions={Road:'Drag to build · Carts move 60% faster',Bridge:'Span a river between clear banks · Enemies can break it',Outpost:'Gathers resources, heals allies and extends building range',Tower:'Automatic defense',Wall:'Drag to build a line',Gate:'Friendly passage',Watchtower:'Scout and extend tower range',Snare:'Slow and damage ground units',Workshop:'Auto-repair nearby structures',Barracks:'Guard · 30s · Cap 2',Lodge:'Archer · 35s · Cap 2',Chapel:'Healer · 40s · Cap 2',Warehouse:'Storage and 2 beds',Market:'Unlocks team trading',Sawmill:'+4 wood every 20s',Farm:'+'+output({kind:'Farm',lv:1},s)+' food every 20s',Frost:'Slows nearby enemies'}
 show('Construction · Keep Lv '+s.build[0].lv,'<nav id="buildGroups"></nav><div id="actions" class="catalog"></div><aside id=unlockHelp data-context=construction hidden></aside>')
 const nav=$('buildGroups'),grid=$('actions')
 let filter='All',readyOnly=false
 function render(){
  nav.dataset.policy=String(s.policy)
  nav.dataset.level=s.build[0].lv
  nav.dataset.relics=JSON.stringify(s.relicsWon)
  for(const tab of nav.children)tab.setAttribute('aria-pressed',tab.dataset.group?tab.dataset.group===filter:readyOnly)
  grid.replaceChildren();delete grid.dataset.stock
  const sections=catalogSections(filter,s.build[0].lv,k=>(!landmarks.includes(k)||landmarks[s.policy]===k)&&(!coach?.catalog||coach.catalog(k)),k=>!landmarks.includes(k)&&blueprintLock(s,k))
  for(const [name,kinds] of sections){
   const title=document.createElement('h3')
   title.textContent=!Object.hasOwn(buildingGroups,name)?'🔒 '+name:name
   grid.append(title)
   for(const kind of kinds){
    const [base,required,,desc]=plans.get(kind)||[kind,1,null,descriptions[kind]]
    const btn=document.createElement('button')
    btn.dataset.kind=kind;btn.dataset.required=required
    const label=document.createElement('div')
    label.innerHTML='<b>'+kind+'</b><small>'+desc+'</small><span class="cost"></span><em></em>'
    btn.append(icon(base,1,null,kind),label)
    btn.onclick=()=>{panel.close();cancel();place=kind}
    grid.append(btn)
   }
  }
  grid.insertAdjacentHTML('beforeend','<p hidden>No buildings available here</p>')
  updateConstruction()
 }
 nav.refreshCatalog=render
 for(const name of ['All',...Object.keys(buildingGroups)]){
  if(coach?.catalog&&name!=='All')continue
  const tab=document.createElement('button')
  tab.dataset.group=name;tab.textContent=name
  tab.onclick=()=>{filter=name;render();panel.scrollTop=0}
  nav.append(tab)
 }
 if(!coach?.catalog){
  const ready=document.createElement('button')
  ready.textContent='✓ Ready now'
  ready.onclick=()=>{readyOnly=!readyOnly;grid.dataset.ready=String(readyOnly);updateConstruction();panel.scrollTop=0}
  nav.append(ready)
 }
 render()
 panel.scrollTop=0
}
// Keep positions stable when teammates spend resources. Refresh only on stock or unlock changes.
function updateConstruction(){
 const nav=$('buildGroups')
 if(!panel.open||!nav)return
 if(nav.dataset.policy!==undefined&&nav.dataset.policy!==String(s.policy))return nav.refreshCatalog()
 if(+nav.dataset.level!==s.build[0].lv||nav.dataset.relics!==String(JSON.stringify(s.relicsWon)))return nav.refreshCatalog()
 const grid=$('actions'),ready=grid.dataset.ready==='true'
 const key=s.bag.join(',')+'|'+ready+'|'+s.build.length
 if(grid.dataset.stock===key)return
 grid.dataset.stock=key
 if(!coach?.catalog)nav.lastElementChild.setAttribute('aria-pressed',ready)
 let heading,visible=0
 for(const btn of grid.children){
  if(btn.tagName==='H3'){heading=btn;heading.hidden=true;continue}
  if(btn.tagName==='P'){btn.hidden=visible>0;continue}
  const kind=btn.dataset.kind,required=+btn.dataset.required,cost=costs[kind]
  const requirement=blueprintLock(s,kind)
  const locked=!!requirement||s.build[0].lv<required,short=!affordable(kind)
  btn.disabled=locked||short
  btn.hidden=ready&&btn.disabled
  if(!btn.hidden){heading.hidden=false;visible++}
  const text=cost.map((v,i)=>v?'<span class="'+(v>s.bag[i]?'short':'')+'">'+v+' '+goods[i]+'</span>':'').filter(Boolean).join(' · ')
  const line=btn.querySelector('.cost')
  if(line.dataset.cost!==text){line.dataset.cost=text;line.innerHTML=text}
  const msg=requirement||(locked?'Requires Keep Lv '+required:short?'Missing · '+price(cost.map((n,i)=>Math.max(0,n-s.bag[i]))):'')
  const note=btn.querySelector('em')
  if(note.dataset.msg!==msg){note.dataset.msg=msg;note.textContent=msg;btn.title=msg}
 }
}
function militaryView(building){
 const first=teamSoldiers().find(g=>selected.has(g.id))||teamSoldiers()[0]
 show(building?'Specialist training':'Army roster','<aside id=unlockHelp data-context=army hidden></aside><div id=armyPanel><div id=armyList></div><div id=armyDetail></div></div>')
 const root=$('armyPanel')
 if(building)root.dataset.school=building.id
 else if(first)root.dataset.soldier=first.id
 refreshArmy()
}
function refreshArmy(){
 const root=$('armyPanel')
 if(!panel.open||!root)return
 const troops=teamSoldiers(),list=$('armyList'),detail=$('armyDetail')
 const school=s.build.find(b=>b.id===+root.dataset.school)
 if(root.dataset.school&&!school){panel.close();return}
 const g=school?null:troops.find(u=>u.id===+root.dataset.soldier)||troops[0]
 const key=JSON.stringify([s.bag.slice(0,3),ageOf(s),g?.reviveAt>s.tick?Math.ceil((g.reviveAt-s.tick)/20):0,school?.order,school?.paused,school?.lv,g?.id,
  troops.map(u=>[u.id,u.hp,u.max,u.specialty,u.xp,u.kit,u.kills,u.source]),s.build.filter(b=>b.period).map(b=>b.id)])
 if(root.dataset.key===key)return
 root.dataset.key=key
 list.hidden=!!school
 const scroll=list.scrollTop
 list.replaceChildren();detail.replaceChildren()
 const portrait=u=>regimentPortrait(u)||icon(u.kind)
 function action(parent,label,run,locked=false){
  const btn=document.createElement('button')
  btn.innerHTML=label;btn.disabled=locked
  btn.onclick=()=>{run();refreshArmy()}
  parent.append(btn)
  return btn
 }
 if(school){
  const full=troops.filter(u=>u.source===school.id).length>=capacity(school)
  detail.innerHTML='<b>'+(school.plan||school.kind)+' · Lv '+school.lv+'</b><p>Pay once for the next recruit. Basic training resumes afterward.</p><strong>'+
   (school.order?'Next recruit · '+school.order:school.paused?'Paused':full?'Full':'Choose a specialist')+'</strong>'
 }else{
  if(!g){detail.textContent='No soldiers';return}
  for(const u of troops){
   const btn=action(list,'<span><b translate=no>'+soldierName(u)+'</b><small>'+soldierRole(u)+' · '+u.hp+' HP</small></span>',()=>root.dataset.soldier=u.id)
   btn.prepend(portrait(u));btn.classList.toggle('on',u===g)
  }
  list.scrollTop=scroll
  const rank=rankOf(g),threshold=[3,9,18][rank]
  detail.innerHTML='<b>'+soldierRole(g)+' · '+ranks[rank]+'</b><p>'+g.hp+' / '+g.max+' HP · '+(g.xp||0)+(threshold?' / '+threshold:'')+' XP · '+(g.kills||0)+' kills</p>'+
    (wounded(g)?'<p class=injury>Wounded · Return to the keep for healing</p>':'')+
    (g.specialty?'<p>'+specialties[g.specialty].desc+'</p>':g.company?'<p>'+g.company+' · '+companies[g.company].desc+'</p>':'')+
    (g.specialty==='Priest'?'<small id=revival></small>':'')
  if($('revival'))$('revival').textContent=g.reviveAt>s.tick?Math.ceil((g.reviveAt-s.tick)/20)+'s cooldown':'Ready'
  action(detail,'Select soldier',()=>{selected=new Set([g.id]);panel.close()})
  if(rank<3)action(detail,'Promote · '+ranks[rank+1]+' · '+promotionCost(g)+' Silver',()=>send('Promote',{target:g.id,rank}),!ageOf(s)||s.bag[2]<promotionCost(g))
  if(g.kit)detail.insertAdjacentHTML('beforeend','<p>'+g.kit+' ✓</p>')
  else{
   detail.insertAdjacentHTML('beforeend','<small>Permanent kit · Regular rank required</small>')
   for(const [kit,bonus] of [['Vigor','+25% Max HP'],['Force','+20% damage and healing']])
    action(detail,kit+' · '+bonus+' · 5 Silver',()=>send('Kit',{target:g.id,kit}),!rank||s.bag[2]<5)
  }
  if(g.specialty)return
  detail.insertAdjacentHTML('beforeend','<h3>Specialist training</h3>')
 }
 for(const [name,role] of Object.entries(specialties)){
  if(school?schools[role.base]!==school.kind:role.base!==g.kind)continue
  const b=school||s.build.find(o=>o.kind===schools[role.base]&&o.period)
  const reason=specialistLock(s,b,role)
  const locked=!!reason||!!school&&(!!school.order||school.paused||troops.filter(u=>u.source===school.id).length>=capacity(school))
  const btn=action(detail,'<span><b>'+name+' · '+role.hp+' HP</b><small>'+role.desc+'</small><em>'+price(role.cost)+'</em>'+
   (reason?'<small>'+(b?reason:'Requires '+schools[role.base])+'</small>':'')+'</span>',
   ()=>send('Drill',{target:b.id,specialty:name,soldier:g?.id}),locked)
  btn.className='drill';btn.prepend(specialistPortrait(name))
 }
}
function menu(k){
 if(k=='Build')constructionMenu()
 if(k=='Squad'){
  if(!selected.size)selected=new Set(teamSoldiers().map(o=>o.id))
  const trainee=teamSoldiers().find(g=>selected.has(g.id)&&rankOf(g)<3),rank=trainee&&rankOf(trainee)
  options('Squad · '+selected.size+' selected','<details><summary>Squad controls</summary>Right-click an enemy to attack with selected soldiers or your hero.<br>Drag to select, right-click to move. Formations order selected soldiers to follow. Nearby kills grant XP. Ranks at 3, 9 and 18 XP add 15% power each.</details>',[
   ['Guard','Army roster','Specialist training',()=>militaryView()],
   ['Villager','Select villagers','Move, boost or repair',selectVillagers],
   ['Guard','Select soldiers',teamSoldiers().length+' soldiers',()=>selected=new Set(teamSoldiers().map(o=>o.id))],
   ['Hero','Follow me','Escort the hero',()=>send('Follow',{x1:0,y1:0})],
   ...formations.map((shape,i)=>['Guard',shape+(p.formation===shape?' ✓':''),['Wide front','Point first','Single file'][i],()=>{
    send('Formation',{shape})
    send('Follow',{ids:teamSoldiers().filter(g=>selected.has(g.id)).map(g=>g.id),x1:0,y1:0})
   }]),
   ...(trainee&&ageOf(s)?[['','Promote · '+soldierRole(trainee)+' #'+trainee.id,ranks[rankOf(trainee)]+' → '+ranks[rankOf(trainee)+1]+' · '+promotionCost(trainee)+' Silver',()=>send('Promote',{target:trainee.id,rank})]]:[]),
   ['','Hold','Stay still · No attacks',()=>send('Hold',{x1:0,y1:0})],
   ['','Auto defend','Resume near this post',()=>send('Defend',{x1:0,y1:0})],
   ['','Clear selection','Esc',()=>selected.clear()]])
  const grid=$('actions'),buttons=[...grid.children]
  grid.className='squadActions'
  function group(label,items){
   const heading=document.createElement('h3')
   heading.textContent=label
   grid.append(heading,...items)
  }
  group('Unit selection',[buttons[2],buttons[1],buttons.at(-1)])
  group('Orders',[buttons[3],...buttons.slice(-3,-1)])
  group('Formations',buttons.slice(4,7))
  const patterns=[[3,4,5],[0,7,8],[1,4,7]]
  formations.forEach((shape,i)=>{
   const button=buttons[4+i],diagram=document.createElement('span')
   diagram.className='formationDiagram'
   diagram.setAttribute('aria-hidden','true')
   for(const n of patterns[i]){
    const dot=document.createElement('i')
    dot.style.gridArea=(1+Math.floor(n/3))+' / '+(1+n%3)
    diagram.append(dot)
   }
   button.querySelector('canvas')?.remove()
   button.prepend(diagram)
   button.dataset.shape=shape
   button.classList.toggle('current',p.formation===shape)
  })
  group('Training',[buttons[0],...buttons.slice(7,-3)])
  if(buttons.length===11)buttons[7].classList.add('promotion')

 }
 if(k=='Hero')heroView()
}
function inventoryView(){
 show('Blacksmith · Inventory',`<div id="forge">
  <button id=openVault>Heirlooms</button><div id="setPreview"></div><div id="stock"></div><div id="forgeStatus"></div><aside id=unlockHelp data-context=forge hidden></aside>
  <nav><button id="heroGear">Hero equipment</button><button id="armyGear">Troop groups</button></nav>
  <div id="recipes"></div><small id="forgeTip"></small>
 </div>`)
 $('openVault').onclick=vaultView
 for(const k of ['heroGear','armyGear'])$(k).onclick=()=>{$('forge').dataset.tab=k;updateForge()}
 $('forge').dataset.tab='heroGear'
 updateForge()
}
function updateForge(){
 const root=$('forge')
 if(!root||!panel.open)return
 $('openVault').textContent='Heirlooms · '+(p.hoard?.length||0)+'/18 · '+(p.shards||0)+' ◆'
 const level=forgeLevel(s),stock=s.materials||[0,0,0],army=root.dataset.tab==='armyGear'
 const signature=JSON.stringify([army,stock,s.bag[2],level,p.runes,ageOf(s),p.profession,p.inventory,p.equipped,s.armory,!!p.hp,s.build[0].lv])
 if(root.dataset.signature===signature)return
 root.dataset.signature=signature
 const preview=$('setPreview')
 preview.replaceChildren()
 preview.hidden=army
 if(!army){
  const job=heroClasses[p.profession],info=document.createElement('div')
  info.innerHTML='<b>'+job.name+' · '+job.outfit+' set</b><small>'+job.attire+'</small><small>Appearance follows your class. Forged bonuses carry over when you switch.</small>'
  preview.append(heroPortrait(p.profession),info)
 }
 $('stock').innerHTML=forgeMaterials.map((name,i)=>'<span>'+name+' <b>'+stock[i]+'</b></span>').join('')
 $('forgeStatus').textContent=level?'Blacksmith Lv '+level+' · Can forge through '+grades[level]+' · Shared materials':s.build[0].lv<2?'Upgrade the Keep to level 2, then build a Blacksmith under Economy.':'Press B and build a Blacksmith under Economy to craft gear.'
 $('heroGear').classList.toggle('on',!army);$('armyGear').classList.toggle('on',army)
 $('forgeTip').textContent=(army?'Upgrades apply to all current and future troops in the group.':'New gear equips automatically. Press F to switch between melee and ranged attacks.')+' Defeat captains, beasts and the Bear King for essence.'
 const grid=$('recipes')
 grid.replaceChildren()
 for(const i of army?[4,5,6]:[0,1,2,3]){
  const rank=gearRank(s,p,i),tier=rank+1,name=i<2?weaponKit(p)[i]:gearNames[i],active=army?rank:worn(p,i)
  const row=document.createElement('article')
  row.style.setProperty('--tier',gradeColors[active])
  row.innerHTML='<div class="gearIcon">'+(army?'':svg(i<2?weaponKit(p)[6+i]:name))+'</div><div><b>'+name+'</b><strong>'+grades[active]+'</strong><small>'+(active?gearBonus(i,active):rank?'In inventory':'No bonus')+'</small></div>'
  if(army)row.firstChild.append(icon(troopKinds[i-4]))
  const next=document.createElement('button')
  next.dataset.item=gearNames[i]
  if(rank===4){next.disabled=true;next.textContent='Maximum tier'}
  else{
   const cost=forgeCost(i,tier),silver=smithSilver(tier)
   next.disabled=!p.hp||silver>s.bag[2]||tier>level||cost.some((n,k)=>n>stock[k])
   const price=cost.map((n,k)=>n?'<span class="'+(n>stock[k]?'short':'')+'">'+n+' '+forgeMaterials[k]+'</span>':'').filter(Boolean).join(' · ')
   next.innerHTML='<b style="color:'+gradeColors[tier]+'">'+(tier>level?'Needs forge Lv '+tier+' · ':'Forge ')+grades[tier]+'</b><small>'+gearBonus(i,tier)+'</small><small>'+price+(silver?' · <span class="'+(s.bag[2]<silver?'short':'')+'">'+silver+' Silver</span>':'')+'</small>'
   next.onclick=()=>{send('Forge',{index:i,tier});updateForge()}
  }
  row.append(next)
  if(!army&&rank){
   const equip=document.createElement('button')
   equip.className='wear'
   equip.textContent=active?'Unequip':'Equip '+grades[rank]
   equip.onclick=()=>{send('Equip',{index:i,tier:active?0:rank});updateForge()}
   row.children[1].append(equip)
   if(i<2&&ageOf(s)>=2){
    const rune=document.createElement('button')
    rune.className='wear'
    if(i===1)rune.id='frostLesson'
    rune.textContent=(i?'Frost rune':'Flame rune')+(p.runes?.[i]?' ✓':' · 10 Silver')
    rune.title=i?'Slows targets for 1.5s':'Burns targets for 3s'
    rune.disabled=!!p.runes?.[i]||!level||s.bag[2]<10
    rune.onclick=()=>{send('Enchant',{index:i});updateForge()}
    row.children[1].append(rune)
   }
  }
  grid.append(row)
 }
}
function classWarning(job){
 const delay=classDelay(s,p,job)
 return delay?' · Duplicate class · +'+delay+'s cooldown':''
}
function classDescription(i,rank){
 const node=p.profession===i&&activeNode(p,s,0)
 return baseDescription(i,rank)+(node?' · '+nodeLabel(node):'')
}
function baseDescription(i,rank){
 const e=heroRank(p,s)>=10?1:0,v=heroCopy,g=pulseGrowth({profession:i,rankLevel:p.rankLevel},s)
 const radius=n=>n+' '+v('tiles','ô')
 const pulse=(amount,n,count)=>amount+' / '+v('second','giây')+' · '+radius(n)+(count?' · '+v('up to ','tối đa ')+count+' '+v('targets','mục tiêu'):'')
 switch(i){
  case 0:return v('Protect allies and buildings','Bảo vệ đồng minh và công trình')+' · −50% '+v('damage taken','sát thương nhận')+' · '+radius(4+rank+e)
  case 1:return heroClasses[i].desc+(rank?' +'+5*rank+' damage.':'')
  case 2:return v('Heal heroes, troops and villagers','Hồi máu anh hùng, lính và dân làng')+' · '+pulse(8+rank*3+e*4+g+' HP',4)
  case 3:return v('Chain lightning','Sét lan')+' · '+pulse(18+rank*4+g,5,3+e)+' · '+v('jump','lan')+' '+radius(3)
  case 4:return v('Cleave','Chém lan')+' · '+pulse(20+rank*5+e*8,3,8)
  case 5:return activeNode(p,s,0)==='finish'&&i===p.profession?v('Faster attacks, bonus damage','Đánh nhanh, thêm sát thương')+' +'+(18+6*rank+10*e):v('Faster attacks. Bonus below 50% enemy HP','Đánh nhanh. Thêm sát thương khi địch dưới 50% máu')+' · +'+(18+6*rank+10*e)
  case 6:return v('Heal the most wounded','Hồi máu mục tiêu yếu nhất')+' · '+pulse(35+8*rank+g+' HP',6,1+e)
  case 7:return v('Spirit strikes','Linh thú tấn công')+' · '+pulse(24+rank*4+g,7,2+e)
  case 8:return v('Repair structures','Sửa công trình')+' · '+pulse(25+6*rank+g+' HP',5,3+e)
 }
}
function heroView(initial='profile'){
 if(!s.heroLevel)return
 const v=heroCopy
 options('Hero · H',`<div id=heroSheet>
  <div id=heroIdentity><div id=heroFace></div><div><div id=heroSummary></div><progress id=heroXP></progress><div id=heroRule></div></div></div>
  <nav id=heroTabs></nav>
  <article class=empire id=profile></article>
  <article class=empire id=career></article>
  <div id=equipment><div class=heroLabel>Hero equipment <button id=openForge>Inventory · I</button></div><div id=loadout></div>
  <div class=heroLabel>Heirlooms</div><div id=wornLoot></div></div>
  <div class=heroLabel>Class <span id=classTiming></span></div><div id=classes></div>
  <div class=heroLabel>Hunt trophies <span>Every fifth hit · 3 bursts charge Y · 5 tile radius</span></div><div id=trophies></div>
  <div class=heroLabel>Relics <span>Equip one at a time</span></div><div id=relics></div>
  <aside id=unlockHelp data-context=hero hidden></aside>
  <div class=heroLabel>Upgrades <span>Resource costs use team supplies</span></div>
 </div>`,[['TalentPoint','Hero talents',p.points+' unspent · '+s.banners+' captured',talentView],['',heroPower(p,s)+' → '+(heroPower(p,s)+8)+' Base damage',price(heroTraining(s,p,'Blade').cost),()=>send('Blade'),true],['',p.max+' → '+(p.max+40)+' Max HP',price(heroTraining(s,p,'Vitality').cost),()=>send('Vitality'),true],...(ageOf(s)>=2?[['','Ability duration +2s','15 Silver',()=>send('Empower'),true]]:[])])
 const returnToGear=()=>{
  const back=document.createElement('button')
  back.textContent='← '+v('Equipment','Trang bị')
  back.onclick=()=>heroView('equipment')
  panel.querySelector('h2').after(back)
 }
 $('openForge').onclick=$('loadout').onclick=()=>{inventoryView();returnToGear()}
 $('wornLoot').onclick=e=>{if(e.target.closest('button')){vaultView();returnToGear()}}
 const tabs=$('heroTabs'),sections=[
  ['profile',v('Overview','Tổng quan')],['classes','Class'],['career',v('Skill tree','Cây kỹ năng')],
  ['equipment',v('Equipment','Trang bị')],['actions','Upgrades'],['relics','Relics'],['trophies','Hunt trophies']]
 function selectTab(selected){
  sections.forEach(([key],i)=>{
   const node=$(key),visible=tutorialMode||selected===key
   node.style.display=visible?'':'none'
   if(['classes','relics','trophies','actions'].includes(key))(key==='actions'?$('heroSheet').lastElementChild:node.previousElementSibling).style.display=visible?'':'none'
   tabs.children[i].setAttribute('aria-pressed',String(selected===key))
  })
  panel.scrollTop=0
 }
 tabs.style.display=tutorialMode?'none':'grid'
 for(const [key,label] of sections){
  const btn=document.createElement('button')
  btn.textContent=label;btn.onclick=()=>selectTab(key);tabs.append(btn)
 }
 selectTab(typeof initial==='string'?initial:'profile')
 trophies.forEach((item,index)=>{
  const button=document.createElement('button'),art=document.createElement('canvas')
  art.width=100;art.height=78
  const ctx=art.getContext('2d')
  ctx.translate(50,55);ctx.scale(48,48)
  paintWhenReady(frontierFigures,ctx,()=>beastArt(ctx,{beast:item.beast},0,false))
  button.innerHTML='<b style="color:'+item.color+'">'+item.name+'</b><small>'+item.desc+'</small><em>Y · '+item.power+'</em><small>'+item.effect+'</small><strong></strong>'
  button.prepend(art)
  button.onclick=()=>{send('Trophy',{index});updateHero()}
  $('trophies').append(button)
 })
 for(const [container,items,action] of [['classes',heroClasses,'Profession'],['relics',relics,'Relic']]){
  items.forEach((item,index)=>{
   const button=document.createElement('button')
   if(tutorialMode&&action==='Profession'&&index>=4)button.style.display='none'
   button.innerHTML='<b>'+item.name+'</b>'+(item.skill?'<em>'+item.skill+'</em>':'')+'<small>'+item.desc+'</small><strong></strong>'
   if(action==='Profession'){
    button.style.setProperty('--classColor',item.color)
    button.title=item.attire
    const set=document.createElement('span')
    set.textContent=item.outfit+' set'
    button.querySelector('b').after(set)
    button.prepend(heroPortrait(index))
   }else button.prepend(relicIcon(index))
   button.onclick=()=>{send(action,{index});updateHero()}
   $(container).append(button)
  })
 }
 updateHero()
}
$('surge').onclick=()=>send('Surge')
function updateHero(){
 updatePowers()
 const power=trophies[p.trophy],energy=p.energy?.[p.trophy]||0
 const btn=$('surge')
 btn.hidden=!power
 if(power){
  btn.disabled=!p.hp||energy<surgeCost
  btn.style.color=power.color
  btn.textContent=power.power+' · '+(energy===surgeCost?'Y · Ready':energy+'/3 bursts')
  btn.title=power.effect+' Range 5 tiles. Press Y.'
 }
 const skill=$('Skill')
 skill.hidden=!s.heroLevel
 if(skill.hidden)return
 const active=skillActive(p,s.tick),job=heroClasses[p.profession]
 const wait=Math.max(0,Math.ceil(((p.skillAt||0)-s.tick)/20))
 const cd=abilityCooldown(p,s)
 skill.disabled=!p.hp||!!wait
 skill.classList.toggle('casting',active)
 skill.style.color=job.color
 skill.querySelector('span').textContent=job.skill
 skill.querySelector('kbd').textContent=active?Math.ceil((p.skillEnd-s.tick)/20)+'s active':wait?wait+'s':'Z'
 const kingdomSkill=kingdomPowers[s.policy]
 skill.title=uiText(classDescription(p.profession,mastery(p))+' · '+abilitySeconds(p,s)+'s active · '+cd+'s cooldown'+(kingdomSkill?' · '+kingdomSkill.join(' · '):''))
 const level=heroRank(p,s),xp=level===50?'MAX':(p.rankXP||0)+'/'+rankGoal(level)
 const title=uiText(heroTitle(p,s)+' '+level),experience=uiText(xp+' XP')
 if($('hudHero').textContent!==title)$('hudHero').textContent=title
 if($('hudXP').textContent!==experience)$('hudXP').textContent=experience
 const badge=$('hudTrophy'),trophy=trophies[p.trophy]
 badge.hidden=!trophy
 if(trophy){
  const text=uiText(trophy.name+' · '+(p.burstAt!=null&&s.tick-p.burstAt<8?'Burst!':(p.charge||0)+'/5'))
  if(badge.textContent!==text){badge.style.color=trophy.color;badge.textContent=text}
 }
 if(!panel.open||!$('heroSheet'))return
 updateCareer()
 updateProfile()
 const treeTab=$('heroTabs').children[2],free=pathPoints(p,s)
 const treeLabel=heroCopy('Skill tree','Cây kỹ năng')+(free>0?' · '+free:'')
 if(treeTab.textContent!==treeLabel)treeTab.textContent=treeLabel
 const face=$('heroFace')
 if(face.dataset.job!==String(p.profession)){
  face.dataset.job=p.profession
  face.replaceChildren(heroPortrait(p.profession))
  face.style.setProperty('--tint',job.color)
 }
 const slots=$('wornLoot'),slotKey=JSON.stringify([lootSlots(p,s),p.wearing,p.hoard])
 if(slots.dataset.key!==slotKey){
  slots.dataset.key=slotKey
  slots.innerHTML=heirloomSlots.map((name,i)=>{
   const item=p.hoard?.find(o=>o.slot===i&&equippedLoot(p,o))
   return '<button '+(i>=lootSlots(p,s)?'disabled':'')+'><b>'+name+'</b><small>'+
    (item?housesOfOld[item.house]+' · '+lootGrades[item.grade]+' +'+item.plus:i>=lootSlots(p,s)?'🔒 Lv 30':heroCopy('Empty · Equip','Trống · Trang bị'))+'</small></button>'
  }).join('')
 }
 const close=p.hp&&dist(p,s.build[0])<=3
 trophies.forEach((item,i)=>{
  const btn=$('trophies').children[i],owned=s.trophies?.includes(i),active=p.trophy===i
  btn.disabled=!owned||!close||active
  btn.classList.toggle('equipped',active)
  btn.querySelector('strong').textContent=active?'✓ Equipped':!owned?'Defeat '+item.beast+' · Night '+(2*i+2):close?'Equip':'Return to Keep'
 })
 $('classTiming').textContent='Z · '+abilitySeconds(p,s)+'s active · Mastery '+mastery(p)+'/3'+classWarning(p.profession)+(kingdomSkill?' · '+kingdomSkill.join(' · '):'')
 $('heroSummary').textContent='Team level '+s.heroLevel+' · '+heroTitle(p,s)+' '+level+' · '+xp+' XP · '+p.hp+'/'+p.max+' HP · '+boosted(heroPower(p,s),boon(s,'valor'))+' damage · '+cd+'s cooldown'
 const loadout=$('loadout'),kit=weaponKit(p)
 const loadKey=[p.profession,+!!p.gun,...(p.equipped||[])].join('/')
 if(loadout&&loadout.dataset.key!==loadKey){
  loadout.dataset.key=loadKey
  loadout.innerHTML=[0,1,2,3].map(i=>{
   const rank=worn(p,i),name=i<2?kit[i]:gearNames[i]
   return '<button class="'+(i===+!!p.gun?'equipped':'')+'">'+svg(i<2?kit[6+i]:name)+
    '<strong>'+name+'</strong><small style="color:'+gradeColors[rank]+'">'+grades[rank]+'</small>'+
    '<small>'+(rank?gearBonus(i,rank):'No bonus')+'</small></button>'
  }).join('')
 }
 const actions=$('actions')?.children
 if(actions?.length>=3){
  const damage=heroPower(p,s)
  const preview=(button,label)=>{
   const text=button.querySelector('div').firstChild,value=uiText(label)
   if(text.nodeValue!==value)text.nodeValue=value
  }
  preview(actions[1],damage+' → '+(damage+8)+' Base damage')
  preview(actions[2],p.max+' → '+(p.max+40)+' Max HP')
  if(actions[3]){
   actions[3].disabled=!p.hp||s.bag[2]<15||!!p.empowered
   if(p.empowered)actions[3].querySelector('small').textContent=uiText('✓ Complete')
  }
  for(const [i,k] of ['Blade','Vitality'].entries()){
   const {rank,limit,cost}=heroTraining(s,p,k),btn=actions[i+1]
   btn.disabled=!p.hp||rank>=limit||cost.some((n,j)=>n>s.bag[j])
   const reason=rank>=8?'MAX':rank>=limit?'Hero Lv '+rank*7+' · Keep Lv '+rank*2:price(cost)
   const hint=uiText(rank+'/8 · '+reason)
   if(btn.querySelector('small').textContent!==hint)btn.querySelector('small').textContent=hint
   if(rank>=8)preview(btn,(i?p.max+' Max HP':damage+' Base damage')+' · MAX')
  }
 }
 $('heroXP').max=rankGoal(level);$('heroXP').value=level===50?rankGoal(level):p.rankXP||0
 $('heroRule').textContent=!close?'Move within 3 tiles of the keep to change class or relic.':wait?'Change class or relic when your ability recharges in '+wait+'s.':heroCopy('Earn XP from kills, caches and deliveries.','Nhận kinh nghiệm khi hạ địch, mở rương và giao hàng.')
 for(const [container,items,chosen] of [['classes',heroClasses,p.profession],['relics',relics,p.relic]]){
  items.forEach((item,i)=>{
   const bossLocked=item.boss&&!s.relicsWon?.includes(item.boss)
   if(container==='classes')$(container).children[i].querySelector('small').textContent=classDescription(i,mastery(p))+' · '+heroCopy('Per 5 levels','Mỗi 5 cấp')+' '+growthText(i,1)+classWarning(i)
   const btn=$(container).children[i],keepLocked=item.keep>s.build[0].lv
   const locked=keepLocked||bossLocked||item.level>(container==='classes'?level:s.heroLevel)
   btn.style.order=chosen===i?-1:locked?100+(item.keep||item.level||0):0
   btn.classList.toggle('locked',!!locked)
   btn.classList.toggle('equipped',chosen===i)
   btn.disabled=!!(locked||!close||wait||chosen===i)
   btn.querySelector('strong').textContent=chosen===i?'✓ Equipped':locked&&item.keep?'Keep Lv '+item.keep+' · Hero Lv '+item.level:bossLocked?'Defeat '+bosses[item.boss][0]:locked?'Unlock at Lv '+item.level:container==='classes'?'Choose':'Equip'
  })
 }
}
function talentView(){
 show('Hero talents',`<div id=talentStatus></div><aside id=unlockHelp data-context=talents hidden></aside>
 <details><summary>How to earn points</summary><p>Earn one point at team levels 2, 5 and 8 and for each banner captured before dawn. Choose up to 12 ranks per match. Mastery follows your class.</p></details>
 <div id=actions class=talents></div>
 <div class=choices><button id=returnHero>Hero sheet</button><button id=refund>Refund all</button></div><small id=refundRule></small>`)
 for(const [i,talent] of talents.entries()){
  const button=document.createElement('button')
  button.append(icon(talent.icon,p.profession+1))
  const info=document.createElement('div')
  info.innerHTML='<b></b><small></small>'
  button.append(info)
  button.onclick=()=>{send('Talent',{talent:i});updateTalents()}
  $('actions').append(button)
 }
 $('returnHero').onclick=()=>{panel.close();heroView('career')}
 $('refund').onclick=()=>{send('ResetTalents');updateTalents()}
 updateTalents()
}
function updateTalents(){
 const actions=$('actions')
 if(!actions?.classList.contains('talents'))return
 const job=heroClasses[p.profession],spent=spentTalents(p)
 $('talentStatus').textContent=job.name+' · '+p.points+' available · '+spent+'/'+talentCap+' spent · '+abilitySeconds(p,s)+'s ability · '+abilityCooldown(p,s)+'s cooldown'
 Array.from(actions.children).forEach((button,i)=>{
  const rank=p.talents[i]
  button.style.setProperty('--rank',rank)
  button.disabled=!p.points||rank>=3||!p.hp
  button.querySelector('b').textContent=talents[i].name+' · '+rank+'/3'
  button.querySelector('small').textContent=(i===3?job.mastery:talents[i].desc)+' per rank'
 })
 const lock=!p.hp||dist(p,s.build[0])>3?'Return to the keep to refund points.':p.skillAt>s.tick?'Wait for your ability to recharge.':''
 $('refund').disabled=!spent||!!lock
 $('refundRule').textContent=lock||'Free refund at the keep. Your team supplies and equipment stay unchanged.'
}
function rally(flank=false,front=''){
 if(!raidVisible(s)||!p?.hp)return
 cancel();place='';selected.clear()
 send('Rally',{flank,front})
 const lane=front==='push'?{side:s.raid.push.sides[0]}:front&&s.raid[front]||flank&&s.raid.flank||s.raid
 marker={...rallyPoint(lane),end:performance.now()+1500}
}
$('raid').prepend(icon('Ogre'))
$('raid').onclick=mapView
$('reward').onclick=talentView
const settlementName=c=>['','Camp','Village','Citadel','Castle'][c.level||1]
function warReport(){
 if(s.day<10||s.rules?.waves===0)return ''
 const orders=s.raid.orders||[]
 const list=orders.map(o=>{
  const wagon=s.units.find(u=>u.id===o.cart)
  const status=o.cancelled?'Cancelled':s.raid.leader?'Deployed':wagon?.readyAt?'Staged':'En route'
  return '<div>'+(s.raid.counter?.source===o.source?'★ ':'')+(courts[o.house||wagon?.house]?.name||'')+' · '+raidRoles[o.role]+' · '+status+' · +'+10*o.rank+'% HP</div>'
 })
 return '<article><b>War supplies</b><small>Destroy red wagons before dusk to cancel reinforcements and earn 4 silver. Select soldiers and right-click a wagon or scout.</small>'+list.join('')+'</article>'
}
function territoryReport(){
 const known=s.camps.filter(c=>c.faction&&revealed(s,c))
 const action=(a,id,label,reason='')=>'<button data-realm="'+a+'" data-site="'+id+'" '+(reason||!p.hp?'disabled':'')+'>'+label+(reason?' · '+reason:'')+'</button>'
 const lines=known.map(c=>{
  const faction=courts[c.faction],trust=c.trust||0
  const siege=!peaceful(c)&&c.defenders&&s.day%4===0&&!s.night&&s.rules?.waves!==0
  const trading=c.traded===s.day?'Traded today':s.bag[2]<8?'Need '+(8-s.bag[2])+' Silver':''
  const treaty=trust<2?'Trade on two different days':s.bag[1]<25?'Need '+(25-s.bag[1])+' Gold':''
  const war=s.units.some(u=>u.war===c.id&&revealed(s,u))
  return '<div class="realm'+(c.allied?' friendly':'')+'"><strong style="color:'+faction.color+'">'+faction.name+'</strong> · '+settlementName(c)+
   ' ('+c.x+', '+c.y+')<small>'+c.defenders+' defenders · '+(c.holdings||0)+' occupied mines'+
   (c.allied?' · Allied · +5 silver each dawn':war?' · Under siege':!c.defenders?' · Exposed':siege?' · Siege tonight':'')+'</small>'+
   (c.peace?'<button data-open-diplomacy>Diplomacy · O</button>':c.defenders?action('RealmTrade',c.id,c.allied?'8 silver → 30 wood + 15 food':'8 silver → 20 wood + 10 food',trading)+
    (c.allied?'':action('Alliance',c.id,'Alliance · 25 gold · '+Math.min(2,trust)+'/2',treaty)):'')+'</div>'
 })
 const villages=(s.provinces||[]).filter(o=>surveyed(s.chart,o)).map(o=>{
  const occupied=s.build.find(b=>b.x===o.x&&b.y===o.y)
  return '<div class=realm>('+o.x+', '+o.y+') '+(occupied?.village?'Village · +6 food each dawn':
   action('Resettle',o.id,'Found village · 20 wood + 10 gold',occupied?'Tile occupied':s.bag[0]<20||s.bag[1]<10?'Need more supplies':''))+'</div>'
 })
 return '<article><b>Living kingdoms</b><small>Trade once per day. Two trades unlock a permanent alliance. Allies stop attacking and send 5 silver each dawn.</small>'+
  '<div class=realmGrid>'+(lines.join('')||'<small>Explore to locate enemy settlements.</small>')+villages.join('')+'</div>'+
  '<small>Every third day rival armies march on other capitals. Destroy a hostile capital to found a village here.</small></article>'
}
function wagonLabel(o){
 return [courts[o.house]?.name,'War wagon',raidRoles[o.load]].filter(Boolean).join(' · ')
}
function enemyName(o){
 if(o.role==='supply')return wagonLabel(o)
 if(o.role==='forager')return raidRoles.forager
 if(o.species!=null)return wildKinds[o.species][0]+' · '+wildKinds[o.species][1]
 const court=courts[courtKey(o)]
 if(court){
  const role=o.aid?'Allied':o.war?'Warband':o.bastion?'Watchpost':o.conquest?'Expedition':o.relief?'Reinforcements':relation(o)
  return court.name+' · '+role+(o.kind==='Camp'?' · '+o.defenders+' defenders':' · '+court.folk)
 }
 if(o.boss)return bosses[o.boss][0]
 if(o.ambush)return 'Flanking raider'
 if(o.wolf)return 'Wolf'
 if(o.intercept)return 'Supply raider'
 if(o.bandit)return 'Bandit · '+o.loot+' stolen gold'
 if(o.mirror)return 'Shadow of hero '+o.mirror
 if(o.shade)return 'Risen shade'
 if(o.faction)return factions[o.faction][0]+' · '+(raidRoles[o.role]||o.kind)
}
const counterHints={
 archers:'Shield flank · Guard your archers with melee troops.',
 healers:'Wounding raiders · Protect healers and rotate wounded troops.',
 crowd:'Cluster bombardment · Split troops before impact.',
 towers:'Tower assault · Intercept brutes and gunners.',
 farms:'Farm raid · Post guards near exposed farms.',
 absent:'Keep rush · Recall a defender before dusk.'
}
function counterHint(s){
 const r=s.raid,c=r?.counter
 if(!c)return ''
 if(c.stopped||r.cleared)return uiText('Counterattack disrupted')
 return uiText(counterHints[c.plan])+(s.night||!r.orders?'':' '+uiText('Stop the marked wagon before dusk.'))
}
function updateRaid(){
 const wave=nextHorde(s)
 const waveHint=wave&&wave.seconds<=10?uiText('Horde')+' · '+wave.seconds+'s · '+wave.sides.map(i=>uiText(raidSides[i].name)).join(' + '):''
 const active=raidVisible(s)||!!waveHint,r=s.raid
 const scout=r.scout&&s.units.find(u=>u.id===r.scout&&u.hp)
 const scoutWarning=scout?'Enemy scout · '+raidSides[r.scoutSide].name+' · '+(scout.reportAt?Math.max(0,Math.ceil((scout.reportAt-s.tick)/20))+'s':'Intercept before the report'):''
 const leader=s.units.find(u=>u.captain&&revealed(s,u))
 $('raid').hidden=!active&&!scout
 $('reward').hidden=!p.points||!p.hp
 $('reward').textContent='✦ '+p.points+' talent '+(p.points===1?'point':'points')+' · Spend'
 const side=raidSides[r.side].name,flank=r.flank&&raidSides[r.flank.side].name
 const seconds=Math.max(0,Math.ceil((r.start-s.tick)/20))
 const leaderType=warLeaders[r.command],omen=warNights[r.omen]
 const name=leaderType?.[0]||r.pattern||'Vanguard'
 const reserveSeconds=Math.max(0,Math.ceil((r.start+reserveDelay-s.tick)/20))
 const backup=r.reserves?(flank||side)+' +'+reserveSize(r)+' in '+reserveSeconds+'s':''
 const warning=r.ambush&&!r.ambush.sent?'Flank attack'+' · '+raidSides[r.ambush.side].name+' · '+Math.max(0,Math.ceil((r.ambush.at-s.tick)/20))+'s':''
 const siegeAlert=r.push?uiText('Siege · 5× HP')+' · '+r.push.sides.map(i=>uiText(raidSides[i].name)).join(' + ')+' · '+Math.max(0,Math.ceil((r.push.at-s.tick)/20))+'s':''
 const fronts=raidLanes(r).map(lane=>raidSides[lane.side].name).join(' + ')
 const survivors=r.cleared&&active?s.units.filter(u=>u.escort===r.leader).length:0
 const captured=survivors?survivors+' raiders left':'Banner captured'
 const wagons=r.orders&&!r.leader?s.units.filter(o=>o.role==='supply'&&o.hp):[]
 const intercept=wagons.length?'Intercept war wagons before dusk · M · '+wagons.length:''
 if($('rally')){
  $('rally').hidden=!active
  $('flank').hidden=!active||!flank
  $('flank').disabled=$('rally').disabled=!p.hp||!teamSoldiers().length
  for(const front of ['third','ambush']){
   const lane=r[front],button=$(front)
   button.hidden=!active||!lane
   button.disabled=$('rally').disabled
   if(lane)button.textContent='Rally '+raidSides[lane.side].name+' · '+lane.count
  }
  $('raidTitle').textContent=r.cleared?captured:active?name+' · '+(leader?leader.hp+' HP':r.leader?'?':seconds+'s'):'Night watch'
  $('raidInfo').textContent=r.cleared?'Spend talent points with H. Surviving enemies can still attack.':active?
   ['Captain'+(r.count?' + '+r.count+' escorts':'')+(flank?' · '+flank+' flank +'+r.flank.count:''),
    r.third?'Third front'+' · '+raidSides[r.third.side].name+' +'+r.third.count:'',
    warning,
    r.reserves&&s.day>=10&&!r.cleared&&!s.practice?'Defeat the captain to stop siege support':'',
    r.faction?factions[r.faction].slice(0,2).join(' · '):'',
    intercept,
    ...wagons.map(o=>(o.sourceCamp===r.counter?.source?'★ ':'')+wagonLabel(o)+' · '+bearing(o)),
    r.force?.length?'Hostile formations · '+r.force.map(k=>raidRoles[k]).join(', '):'',
    s.day>=20?uiText('Mortars target active training halls. Intercept them outside the gates.'):r.force?.includes('artillery')?'Siege gunners target towers and training halls. Leave the circle or kill the gunner.':'',
    counterHint(s),
    r.intel?'Scout reported · '+raidRoles[r.intel]:r.intercepted?'Scout intercepted':'',
    r.beasts?.length?'Incoming · '+r.beasts.join(', '):'',
    r.roles?.includes('shield')?'Shields halve shots. Use melee or frost.':'',
    r.roles?.includes('mender')?'Menders heal nearby raiders.':'',
    r.roles?.includes('breaker')?'Brutes break walls quickly.':''].filter(Boolean).join('\n'):
   scoutWarning||'Raid forecast 30s before nightfall. Capture hostile mines or defeat their garrisons to weaken future raids.'
  if(leaderType&&omen&&active){
   const plan=[omen[0],omen[1]]
   if(!r.cleared)plan.push(leaderType[0],leaderType[1],'Defeat the commander for 12 silver and a brief retreat.','G · Guards in front, archers behind')
   $('raidInfo').textContent=plan.map(uiText).join('\n')+'\n'+$('raidInfo').textContent
  }
  if(active&&backup)$('raidInfo').textContent+='\nReinforcements · '+backup+(r.cleared?' · Force halved':' · Defeat the captain first to halve them.')
  if(waveHint)$('raidInfo').textContent=waveHint+'\n'+$('raidInfo').textContent
  if(siegeAlert)$('raidInfo').textContent=siegeAlert+'\n'+uiText('Eliminate artillery first. Spread out before impact.')+'\n'+$('raidInfo').textContent
  $('rally').textContent=siegeAlert?uiText('Defend siege fronts')+' · G':'Rally '+side+' · G'
  $('flank').textContent='Rally '+flank+' flank'
 }
 if(scout&&!active)$('raid').lastChild.textContent=scoutWarning
 if(!active)return
 if(siegeAlert||waveHint){
  $('raid').lastChild.textContent=siegeAlert?siegeAlert+' · G':waveHint
  return
 }
 const status=r.cleared?captured:leader?(leaderType?.[0]||'Captain')+' · '+bearing(leader):r.leader?name:name+' · '+seconds+'s'
 $('raid').lastChild.innerHTML=status+(leader?'<progress max="'+leader.max+'" value="'+leader.hp+'"></progress>':'')+'<small>'+(omen?omen[0]+' · ':'')+(intercept||(warning||backup||fronts)+' · M to scout')+'</small>'
}
function buildingValues(b){
 const rows={'Max HP':b.max}
 if(civicKinds.includes(b.kind))rows[{'War Bastion':'Damage per target','Royal Mint':'Silver per farm','Astral Spire':'Cooldown reduction (s)',Stable:'Riders',Tavern:'Mercenaries',Academy:'Research bonus (%)','Trading Port':'Gold per voyage','Signal Beacon':'Sight',Citadel:'Damage',Well:'Water per harvest',Windmill:'Extra food per farm',Infirmary:'Healing per patient',Refinery:'Silver per batch',Ballista:'Damage'}[b.kind]]=serviceValue(b,s)
 if(b.kind==='Tower'){
  rows['Base damage']=towerDamage(b)
  rows.Range=towerRange(s,b)
  rows['Shot interval']=towerDelay(b)/20+'s'
  if(b.lv>=5)rows.Specialization=b.pathType||'Choose'
 }
 if(b.kind==='Frost')rows['Pulse damage']=7*b.lv
 if(b.kind==='Watchtower')rows.Sight=watchSight(b)
 if(b.kind==='Snare')rows.Damage=snareDamage(b)
 if(b.kind==='Workshop')rows['Repair interval']=workshopDelay(b)/20+'s'
 if(b.kind==='Outpost')rows['Gather interval']=postInterval(b.lv)/20+'s'
 if(b.harvest)rows['Per harvest']=output(b,s)
 if(b.kind==='Blacksmith')rows['Forge tier']=grades[b.lv]
 if(b.kind==='Warehouse'){
  rows.Beds=b.lv*2
  storageBonus.forEach((n,i)=>rows[goods[i]]=n*b.lv)
 }
 if(b.kind==='Keep')rows['Evolution']=royalStages[b.lv-1][0]
 if(b.kind==='Keep')rows['Building plans']=[...plans.values()].filter(v=>v[1]<=b.lv&&(!landmarks.includes(v[0])||landmarks[s.policy]===v[0])).length
 if(b.period){
  rows['Troop limit']=capacity(b)
  rows['Training time']=boosted(trainPeriod(b),-boon(s,'volunteers'))/20+'s'
  rows['Troop power']=Math.round(troopPower({...b,veteran:['Veteran Hall','Hawkeye Lodge'].includes(b.plan)})*100)+'%'
 }
 if(b.kind==='Mine')mineYield(b,undefined,s).forEach((n,i)=>{if(n)rows[goods[i+1]+' / 30s · Full crew']=n})
 return rows
}
function upgradeBill(cost,stock){
 const missing=cost.map((v,i)=>Math.max(0,v-stock[i]))
 return missing.some(Boolean)?'Missing · '+price(missing):price(cost)
}
function upgradePanel(b){
 const root=$('upgradePreview'),level=b.lv
 if(!root)return
 if(root.dataset.level&&(+root.dataset.level!==level||root.dataset.path!==(b.pathType||'-'))){
  panel.close();inspect(b);return true
 }
 const lock=upgradeLock(s,b),cost=upgradeCost(b)
 if(!cost.length){if(root.textContent!==uiText(lock))root.textContent=lock;return}
 const next={...b,lv:level+1,max:b.max+upgradeHealth},before=buildingValues(b),after=buildingValues(next)
 const key=JSON.stringify([before,after,lock,s.policy,s.bag,warehouseLevels(s),!!p.hp])
 if(root.dataset.key===key)return
 root.dataset.key=key;root.dataset.level=level;root.dataset.path=b.pathType||'-'
 const rows=Object.entries(after).filter(([k,v])=>before[k]!==v).map(([k,v])=>
  '<tr><td>'+k+'</td><td>'+(before[k]??'—')+'</td><td>'+v+'</td></tr>').join('')
 const short=cost.map((n,i)=>Math.max(0,n-s.bag[i]))
 const needStore=cost.some((n,i)=>n>s.bag[i]&&n>storageLimit(s,i))
 root.innerHTML='<header><b>Upgrade preview</b><span>Lv '+level+' → '+next.lv+'</span></header>'+
  '<table><thead><tr><th>Attribute</th><th>Current</th><th>Next level</th></tr></thead>'+rows+'</table>'+
  (b.kind==='Keep'?'<small>✦ '+royalStages[level][1]+'</small>':'')+
  '<div class="bill'+(short.some(Boolean)?' missing':'')+'">'+upgradeBill(cost,s.bag)+'</div>'+
  (needStore?'<small>Additional Warehouse levels needed · '+extraStorage(s,cost)+'</small>':'')+'<button></button>'
 root.querySelector('header').prepend(buildingIcon(next))
 const button=root.querySelector('button')
 button.textContent=lock||'Upgrade to Lv '+next.lv
 button.disabled=!!lock||short.some(Boolean)||!p.hp
 button.onclick=()=>send('Upgrade',{target:b.id,level})
}
function mineMenu(m){
 const [name,slots]=mineTypes[m.ore],lock=claimLock(s,p,m)
 options(name+(m.faction?' · '+courts[m.faction].name:''),price([0,...mineYield(m,undefined,s)])+' / 30s · '+slots+' miners<br>Clear enemies and stand within 3 tiles to claim.<aside id=unlockHelp data-context=mine data-mine="'+m.id+'" hidden></aside>',[
  ['','<span id=claimStatus>'+(lock||'Claim mine')+'</span>','Bronze Age · U',()=>send('ClaimMine',{target:m.id})]
 ])
 $('actions').firstChild.disabled=!!lock
}
function groupMenu(b){
 const group=upgradeGroup(s,b).slice(0,200),cost=upgradeCost(b)
 const limit=cost.reduce((n,v,k)=>v?Math.min(n,Math.floor(s.bag[k]/v)):n,group.length)
 const choices=[]
 for(const n of new Set([Math.min(5,limit),limit,group.length])){
  if(n<2)continue
  const ids=group.slice(0,n).map(o=>o.id)
  const bill=cost.map(v=>v*n)
  choices.push(['',n+' × '+(b.plan||b.kind)+' · Lv '+b.lv+' → '+(b.lv+1),upgradeBill(bill,s.bag),
   ()=>send('UpgradeGroup',{target:b.id,level:b.lv,ids})])
 }
 options('Group upgrade','Same type and level, nearest first'+' · '+group.length+'<br>'+'Affordable'+' · '+limit,choices)
 if(limit<group.length)$('actions').lastChild.disabled=true
}
function demolitionMenu(b){
 const refund=demolitionRefund(s,b)
 const troops=s.units.filter(u=>u.source===b.id).length
 options('Remove building',(b.plan||b.kind)+' · Lv '+b.lv+'<br>'+'Refund'+' · '+(price(refund)||'0')+
  '<br>'+'Full base cost for 15s if undamaged and level 1, then half. Storage limits apply.'+
  (troops?'<br>'+uiText('Troops dismissed')+' · '+troops:''),[
   ['','Cancel','',()=>inspect(b)],
   ['','Confirm removal',price(refund),()=>send('Demolish',{target:b.id,level:b.lv,refund})]
  ])
}
function inspect(b){
 focus=b.id
 const level=b.lv
 let choices=[['','Repair','Free repair · +'+repairPower(s)+' HP',()=>send('Repair',{target:b.id})]]
 if(b.kind==='Blacksmith'){
  choices.unshift(['','Open inventory · I','Craft and equip gear',inventoryView])
 }
 if(b.period){
  choices.unshift([b.kind==='Chapel'?'Healer':b.kind==='Lodge'?'Archer':'Guard','Specialist training',b.order?'Next recruit · '+b.order:'Choose a specialist',()=>militaryView(b)])
  choices.push(['',b.paused?'Resume training':'Pause training','Keep current recruits',()=>send('Training',{target:b.id})])
 }
 if(b.harvest||b.kind==='Market'||b.kind==='Outpost'||b.kind==='Warehouse'||b.kind==='Keep')choices.push([b.kind==='Market'?'Market':'Warehouse',b.kind==='Market'?'Trade · L':'Village economy · L','Villagers, storage and trade',economyView])
 if(['Wall','Gate'].includes(b.kind)&&!b.reinforced)choices.push(['Wall','Reinforce',price('Reinforce')+'<br>+240 HP · 25% less damage',()=>send('Reinforce',{target:b.id})])
 const order=(a,extra={})=>send(a,{target:b.id,level,...extra})
 if(hireRoles[b.kind]){
  const count=s.units.filter(o=>o.source===b.id).length
  choices.push([b.kind,b.paused?'Resume training':'Pause training','Auto · 20s · '+price(frontierCost[b.kind]),()=>order('Maintenance',{paused:!b.paused})])
  if(count<civicValue(b))choices.unshift([b.kind,'Hire · '+hireRoles[b.kind],price(frontierCost[b.kind]),()=>order('HireTroop')])
 }
 if(b.kind==='Tavern'&&!s.build.some(o=>o.bounty))choices.push(['Tavern','Camp bounty','Clear one enemy camp for 15 silver',()=>order('Bounty')])
 if(b.kind==='Academy')for(const drill of ['March','Force']){
  if(!b[drill])choices.unshift(['Academy',(drill==='March'?'March speed':'Army damage')+' +'+civicValue(b)+'%',price(drillCost),()=>order('ArmyResearch',{drill})])
 }
 if(b.kind==='Trading Port'&&!b.arrival)choices.unshift(['Trading Port','Ship goods',price(cargoCost)+' → '+serviceValue(b,s)+' Gold',()=>order('Ship')])
 if(b.kind==='Refinery')choices.unshift(['Silver','Refine silver','12 Gold · 2 Water → '+civicValue(b)+' Silver',()=>send('Refine',{target:b.id,level})])
 if(b.kind==='Infirmary')choices.push(['Water',b.paused?'Resume healing':'Pause healing','1 Water',()=>send('Maintenance',{target:b.id,paused:!b.paused})])
 if(b.kind==='Workshop')choices.push(['Workshop',b.paused?'Resume repairs':'Pause repairs','Keep '+woodReserve+' wood in reserve',()=>send('Maintenance',{target:b.id,paused:!b.paused})])
 if(b.kind=='Wall')choices.push(['Gate','Convert to gate',price('Gate'),()=>send('Gate',{x1:b.x,y1:b.y})])
 if(b.kind==='Keep'&&s.studies)choices.push(['Keep','Guild Hall · U','Team research',guildView])
 if(b.kind==='Keep'&&s.caches!=null)choices.push(['Keep','The Last Beacon','Campaign objectives',campaignView])
 if(b.kind=='Keep')choices.push(['Hero','Hero upgrades','Health and attack',()=>menu('Hero')])
 if(b.period)choices.push([b.kind=='Chapel'?'Healer':b.kind=='Lodge'?'Archer':'Guard','Select soldiers','From this building',()=>selected=new Set(teamSoldiers().filter(u=>u.source==b.id).map(u=>u.id))])
 if(b.kind==='Tower'&&level>=5&&!b.pathType){
  for(const [pathType,desc] of Object.entries(towerPaths))
   choices.push(['',pathType,desc,()=>send('Specialize',{target:b.id,pathType})])
 }
 if(b.kind==='Mine'){
  choices.push(['Villager','Select villagers','Right-click the mine to assign miners',selectVillagers])
 }
 if(!upgradeLock(s,b)&&upgradeGroup(s,b).length>1)
  choices.unshift(['','Group upgrade','Same type and level, nearest first',()=>groupMenu(b)])
 if(b.builder===p.id)choices.push(['','Remove building','Review refund',()=>demolitionMenu(b)])
 options((b.ore!=null?mineTypes[b.ore][0]:b.plan||b.kind)+' · Lv '+b.lv,'<div id=inspect><div id=stats></div></div><div id=upgradePreview></div><aside id=unlockHelp data-context=upgrade hidden></aside>',choices)
 if(b.kind==='Keep')$('upgradePreview').insertAdjacentHTML('beforebegin','<article class=empire id=royalPanel></article>')
 $('inspect').prepend(buildingIcon(b));stats(b)
}
function stats(b){
 if(!$('stats'))return
 if(!b){panel.close();return}
 if(upgradePanel(b))return
 const portrait=$('inspect').querySelector('canvas')
 if(portrait&&portrait.dataset.path!==String(s.policy)){
  const next=buildingIcon(b)
  next.dataset.path=String(s.policy)
  portrait.replaceWith(next)
 }
 royalPanel(b)
 let text=b.hp+' / '+b.max+' HP'
 if(b.kind==='Mine'){
  text+='<br>'+b.miners+' / '+mineTypes[b.ore][1]+' miners · '+(b.miners?price([0,...mineYield(b,b.miners,s)])+' / 30s · '+Math.ceil((b.extractAt-s.tick)/20)+'s':'Right-click the mine to assign miners')
 }
 if(b.pathType)text+='<br>'+b.pathType+' · '+towerPaths[b.pathType]
 else if(b.kind==='Tower'&&b.lv>=5)text+='<br>Permanent specialization · Choose below'
 if(b.kind==='Blacksmith')text+='<br>Craft through '+grades[b.lv]+(b.lv<4?' · Next tier '+grades[b.lv+1]:'')
 if(hireRoles[b.kind])text+='<br>'+(b.paused?'Paused':'Auto · '+Math.max(0,Math.ceil(((b.recruitAt??s.tick+400)-s.tick)/20))+'s')+' · '+hireRoles[b.kind]+' · '+s.units.filter(o=>o.source===b.id).length+' / '+civicValue(b)
 if(b.bounty)text+='<br>'+(s.cleared>=b.bounty?'Make room for 15 silver':'Clear one enemy camp for 15 silver')
 if(b.arrival)text+='<br>+'+b.cargo+' Gold · '+(b.arrival>s.tick?Math.ceil((b.arrival-s.tick)/20)+'s':'Gold storage full')
 if(b.Force)text+='<br>Army damage +'+civicValue(b)+'%'
 if(b.March)text+='<br>March speed +'+civicValue(b)+'%'
 if(b.plan)text+='<br>'+plans.get(b.plan)[3]
 if(b.kind==='Royal Mint'){
  const farms=Math.min(4,s.build.filter(o=>o.kind==='Farm'&&o.hp&&dist(o,b)<=5).length)
  text+='<br>'+farms+'/4 · +'+farms*civicValue(b)+' Silver / 20s'
  if(s.bag[2]>=storageLimit(s,2))text+='<br>Silver storage full'
 }
 if(b.kind==='Keep'){
  if(s.empireTrial)text+='<br>Practice session · No autosave · H · I'
  for(const level of [2,3,4,5]){
   const names=[...plans].filter(([,v])=>v[1]===level).map(([name])=>name)
   text+='<br><b>'+(b.lv>=level?'✓ ':'')+'Keep Lv '+level+'</b> · '+names.join(', ')
  }
  const nextHero=heroClasses.find(job=>job.keep>b.lv)
  if(nextHero)text+='<br>H · '+nextHero.name+' · Keep Lv '+nextHero.keep+' · Hero Lv '+nextHero.level
  text+='<br>Idle villagers repair buildings within 12 tiles for free.'
 }
 if(b.kind==='Outpost'){
  const nodes=s.nodes.filter(n=>dist(n,b)<=postRadius)
  text+='<br>Build within 5 tiles · Heal 4 HP/s within 4 tiles'
  text+='<br>'+nodes.filter(n=>n.ready<=s.tick&&harvestAmount(s,n)>0).length+' of '+nodes.length+' resources ready'
 }
 if(b.reinforced)text+='<br>Reinforced · 25% less incoming damage'
 if(b.kind==='Tower')text+='<br>Triple damage against siege and winged troops. Lv 3 volleys break hordes. Lv 4 gains 3 range from day 30.'
 if(b.kind==='Tower')text+='<br>'+towerDamage(b)+' damage per shot<br>Range · '+towerRange(s,b)+' tiles'+(s.build.some(o=>o.kind==='Watchtower'&&o.hp&&dist(o,b)<=4)?' · Watchtower bonus':'')
 if(b.kind==='Watchtower')text+='<br>Reveals '+watchSight(b)+' tiles · Towers within 4 tiles gain +2 range'
 if(b.kind==='Workshop'){
  const wait=Math.ceil((b.serviceAt-s.tick)/20)
  const status=b.paused?'Paused':s.bag[0]<=woodReserve?'Wood reserve reached':wait>0?'Ready in '+wait+'s':'Ready'
  text+='<br>'+repairPower(s)+' HP per wood every '+workshopDelay(b)/20+'s · Range 5<br>Repairs the most damaged nearby structure first · '+status
 }
 if(b.kind==='Snare')text+='<br>'+snareDamage(b)+' damage · 3s slow · 8s recharge<br>Ground enemies only · '+(b.readyAt>s.tick?'Rearming in '+Math.ceil((b.readyAt-s.tick)/20)+'s':'Ready')
 if(b.kind=='Frost')text+='<br>Area slow · '+7*b.lv+' damage per pulse'
 if(b.harvest||b.gatherAt)text+='<br>'+jobStatus(b)+' · '+(b.helpers?b.helpers+' nearby · +'+b.helpers*25+'% speed':'Normal speed')
 const fixing=villagers(s).filter(u=>u.fix===b.id).length
 if(fixing)text+='<br>'+fixing+' repairing · '+repairPower(s)+' HP · Free repair'
 if(b.kind==='Keep'||b.kind==='Warehouse')text+='<br>'+arrivalText()
 if(b.kind==='Warehouse')text+='<br>Provides '+(2*b.lv)+' beds · Upgrade adds 2 beds and storage'
 if(b.period){
  let count=s.units.filter(u=>u.source==b.id).length
  const bill=recruitCost(s,b)
  const waiting=bill&&(s.bag[1]<bill[1]+recruitReserve(s)||s.bag[4]<bill[4])
  const status=b.paused?'Paused':count>=capacity(b)?'Full':waiting?'Waiting for supplies':'Next in '+Math.max(0,Math.ceil((b.next-s.tick)/20))+'s'
  text+='<br>'+(companies[b.plan]?.name||(b.kind=='Chapel'?'Healers':b.kind=='Lodge'?'Archers':'Guards'))+' '+count+'/'+capacity(b)+' · '+status
  if(bill)text+='<br>Recruitment cost · '+price(bill)+' · Gold reserve · '+recruitReserve(s)
  if(b.order)text+='<br>Next recruit · '+b.order
  text+='<br>'+b.period/20+'s per recruit · +'+(b.lv-1+(['Veteran Hall','Hawkeye Lodge'].includes(b.plan)?1:0))*25+'% troop power'
 }
 $('stats').innerHTML=text
}
$('supply').prepend(icon('Food'))
$('supply').onclick=()=>{
 show('Army supplies','<div id=provisions></div><div id=mealGap hidden></div><details><summary>Food and strength</summary><p>Every 30 seconds each guard, archer and healer eats <b>1 food</b>. All players share the supply. Heroes do not eat.</p><p>Short meals weaken the army over time. Health, movement, damage and healing can fall to <b>60%</b>. Full meals restore '+(s.studies?.includes(2)?4:2)+' strength per second.</p><p>Gather berries or build farms. A level 1 farm currently produces '+output({kind:'Farm',lv:1},s)*3+' food per minute. Pause recruitment at training buildings to slow demand.</p></details><button id=planFarm>Build a farm · '+price('Farm')+'</button>')
 const supply=$('provisions')
 const policy=document.createElement('p')
 policy.innerHTML='From day 10, basic recruits cost gold and food. Prepaid specialists are exempt.<br>'+Object.entries(enlistment).map(([kind,bill])=>kind+' · '+price(bill)).join('<br>')
 const reserve=document.createElement('button')
 reserve.id='reserveGold'
 reserve.onclick=()=>send('RecruitReserve',{enabled:!s.recruitReserve})
 const recruitment=document.createElement('details')
 recruitment.innerHTML='<summary>Recruitment costs</summary>'
 recruitment.append(policy)
 supply.nextElementSibling.after($('planFarm'),reserve)
 reserve.after(recruitment)
 $('planFarm').onclick=()=>{panel.close();cancel();place='Farm'}
 updateSupply()
}
function updateSupply(){
 const count=s.units.filter(u=>!u.enemy&&!isVillager(u)&&u.hp).length
 const seconds=Math.ceil((mealTicks-s.tick%mealTicks)/20)
 const demand=mealCost(s,count),short=s.bag[4]<demand
 const trend=s.rationTarget<s.strength?' ↓':s.rationTarget>s.strength?' ↑':''
 $('strength').textContent='Troop strength '+s.strength+'%'+trend
 $('readiness').value=s.strength
 $('meal').textContent=count?(short?'Short '+(demand-s.bag[4]):demand)+' food · Meal in '+seconds+'s':'No troops to feed'
 $('supply').classList.toggle('low',short||s.strength<100||s.rationTarget<100)
 $('bag').children[4].classList.toggle('low',short)
 $('danger').textContent=gatheringDay(s)&&dist(p,{x:0,y:0})<=12?'Safe gathering until nightfall':[regions[regionAt(p)]?.name,p.danger?dangerNames[p.danger]+' · Patrols of '+p.danger:''].filter(Boolean).join(' · ')
 if($('planFarm'))$('planFarm').disabled=!affordable('Farm')
 if($('provisions')){
  $('mealGap').hidden=!short
  $('mealGap').textContent=$('meal').textContent
  const reserve=$('reserveGold')
  reserve.hidden=s.build[0].lv>=maxLevel(s.build[0])||tutorialMode
  reserve.textContent=s.recruitReserve?'Release recruitment reserve · '+recruitReserve(s)+' Gold':'Protect keep upgrade gold from recruitment · '+(upgradeCost(s.build[0])[1]||0)+' Gold'
  const income=s.build.filter(b=>b.kind==='Farm').reduce((v,b)=>v+baseOutput(b,s)*(1+boon(s,'harvest')/100)*3*workSpeed(b),0).toFixed(1)
  $('provisions').innerHTML='<b>'+count+' troops · '+s.strength+'% strength'+trend+'</b><br>'+s.bag[4]+' food stored · '+demand+' needed in '+seconds+'s<br>Per minute · Farms +'+income+' · Troops −'+demand*2
 }
}
const symbols={
 Skill:'M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9Z M12 9L12 15M9 12L15 12',
 Sword:'M5 20L18 7L20 3L16 5L3 18M3 13L11 21',
 Bow:'M4 4Q22 2 20 20L4 4M4 20L19 5M13 5H19V11',
 Armor:'M8 3L3 6L2 11L6 12V21H18V12L22 11L21 6L16 3Q12 11 8 3ZM6 15H18',
 Shield:'M12 2L21 6V11Q20 18 12 22Q4 18 3 11V6ZM12 3V21M4 10H20',
 Dagger:'M4 20L9 15M6 12L12 18M8 14L15 5L21 3L19 9L10 16',
 Staff:'M4 21L16 9M12 5L14 10L19 12M15 5L19 2L22 5L19 8Z',
 Leaf:'M3 21L16 8M6 18Q1 6 21 3Q22 21 6 18Z',
 Bolt:'M14 2L4 14H11L9 22L20 9H13Z',
 Axe:'M4 21L18 3M10 5Q16 11 22 11L17 18Q17 12 7 9Z',
 Mace:'M4 21L14 11M11 8L14 3L20 4L21 10L16 13Z',
 Flame:'M12 22Q1 19 7 9L10 12Q14 7 11 2Q30 18 12 22Z',
 Wrench:'M4 21L2 18L12 8Q10 1 17 2L15 6L18 9L22 6Q23 13 16 12Z',
 Cog:'M3 12A9 9 0 1 0 21 12A9 9 0 1 0 3 12M9 12A3 3 0 1 0 15 12A3 3 0 1 0 9 12M12 3V9M12 15V21M3 12H9M15 12H21',
 Gather:'M4 20L17 5M7 4Q18 2 21 15',
 Repair:'M4 21L15 9M9 5L13 1L22 10L18 14Z',
 Build:'M2 11L12 3L22 11M5 9V21H19V9M10 21V14H14V21',
 Squad:'M3 19Q7 10 12 19M12 19Q17 10 21 19M4 8A3 3 0 1 0 10 8A3 3 0 1 0 4 8M14 8A3 3 0 1 0 20 8A3 3 0 1 0 14 8',
 Dash:'M3 5L10 12L3 19M12 5L19 12L12 19',
 Auto:'M3 12A9 9 0 1 0 21 12A9 9 0 1 0 3 12M9 12A3 3 0 1 0 15 12A3 3 0 1 0 9 12'
}
const svg=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+symbols[k]+'"/></svg>'
for(let [k,key] of Object.entries({Sword:'F',Gather:'E',Repair:'R',Build:'B',Squad:'Q',Dash:'C',Skill:'Z',Auto:'T'})){
 let b=document.createElement('button');b.id=k;b.innerHTML=svg(k)+'<span>'+k+'</span><kbd>'+key+'</kbd>';$('bar').append(b)
 if(['Gather','Repair'].includes(k)){
  let code=key.toLowerCase()
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys[code]=true;send()}
  b.onlostpointercapture=()=>{keys[code]=false;send()}
 }else b.onclick=()=>k=='Sword'?send('Switch'):k=='Auto'||k=='Dash'||k=='Skill'?send(k):menu(k)
}
for(const [i,id] of ['Technique','Ultimate'].entries()){
 const button=document.createElement('button')
 button.id=id;button.hidden=true;button.innerHTML=svg(i?'Skill':'Dash')+'<span></span><kbd></kbd>'
 button.onclick=()=>send(id);$('bar').append(button)
}
$('Auto').title='Auto attack and gather nearby resources while idle (T)'
$('Sword').title='F switches between melee and ranged class attacks'
function updateHealthBar(key,unit){
 const label=$(key+'Health'),bar=$(key+'HealthBar'),text=unit.hp+' / '+unit.max
 if(label.textContent===text)return
 label.textContent=text
 bar.max=unit.max;bar.value=unit.hp
}
$('life').onkeydown=e=>{
 if(e.key!=='Enter'&&e.key!==' ')return
 e.preventDefault();e.stopPropagation()
 if(!e.repeat)$('life').click()
}
$('life').onclick=()=>menu('Hero');$('life').style.cursor='pointer';$('life').title='Upgrade hero'
for(let g of goods){let span=document.createElement('span')
 let label=document.createElement('small');label.textContent=g;span.append(icon(g),label,document.createTextNode('0'));$('bag').append(span)}
function openDiplomacy(){
 if(panel.open||s.over)return
 show('Diplomacy','<div id="embassy"></div>')
 updateDiplomacy()
}
$('diplomacy').onclick=openDiplomacy
function envoyPortrait(canvas,key){
 const g=canvas.getContext('2d')
 g.save();g.translate(64,118);g.scale(101,101)
 paintWhenReady(armyFigures,g,()=>courtCitizen(g,key,0,false,false,false,true))
 g.restore()
}
let lastEnvoys='',envoyUntil=0
function updateDiplomacy(){
 const known=s.camps.filter(c=>c.faction&&revealed(s,c))
 const hidden=s.contacts||s.camps.filter(c=>c.faction&&!revealed(s,c))
 const offers=[...known,...hidden].filter(c=>c.offer&&c.defenders)
 const proposal=offers.some(c=>c.offer.type==='Alliance')
 const inbox=offers.map(c=>c.offer.id).join(',')
 if(inbox!==lastEnvoys){
  if(offers.some(c=>!lastEnvoys.split(',').includes(String(c.offer.id))))envoyUntil=performance.now()+5000
  lastEnvoys=inbox
 }
 const badge=$('envoyBadge')
 const status=proposal?'Alliance offered':offers.length?'Trade offers · '+offers.length:''
 if(badge.textContent!==uiText(status))badge.textContent=status
 badge.hidden=!status
 $('diplomacy').classList.toggle('proposal',proposal)
 const root=$('embassy')
 if(!panel.open||!root)return
 const aid=s.units.filter(u=>u.aid&&u.hp)
 const key=JSON.stringify([s.day,!!p.hp,s.bag[1],s.bag[2],known.map(c=>[c.id,c.faction,c.offer?.id,c.trust,c.traded,c.allied,c.defenders,!!(c.alarm?.until>s.tick),c.visitDay,c.warGold,c.warFood,c.drill,c.report,c.holdings,c.level,c.stage,c.stores,c.tech,c.crew?.length,c.rival,c.coalitionTarget,c.truceUntil,c.shortage,c.town?.length,c.town?.filter(b=>b.occupied).length,c.project?.finish,c.town?.some(b=>b.disabled&&b.kind==='Farm')]),hidden.map(c=>c.id),aid.map(u=>[u.id,u.arrived])])
 if(root.dataset.key===key)return
 root.dataset.key=key
 // Keep rulers in the same slots while trading or accepting a proposal.
 const cards=[...known,...hidden].sort((a,b)=>Number(!!peaceful(b))-Number(!!peaceful(a))||a.id-b.id)
 root.innerHTML='<div class="envoyNote">Gold · '+s.bag[1]+' &nbsp; Silver · '+s.bag[2]+'<small>Offers refresh at dawn. Payments use shared supplies.</small></div>'
 for(const c of cards){
  const card=document.createElement('article'),{name,color,folk,gift,sigil}=courts[c.faction]
  const found=known.includes(c),trust=Math.min(2,c.trust||0)
  card.style.setProperty('--crest',color)
  card.innerHTML='<header><canvas width="128" height="128"></canvas><div><b>'+name+'</b><small>'+relation(c)+(found?' · ('+c.x+', '+c.y+')':'')+'</small></div><i>'+sigil+'</i></header>'+
   '<progress aria-label="Trust" max="2" value="'+trust+'"></progress><small>Trust · '+trust+' / 2</small>'
  const info=text=>{const el=document.createElement('small');el.textContent=text;card.append(el)}
  function action(type,label,k,cost){
   const btn=document.createElement('button')
   btn.dataset.realmTarget=c.id
   btn.textContent=label
   btn.disabled=!p.hp||s.bag[k]<cost
   btn.onclick=()=>send(type,{target:c.id,offer:c.offer?.id})
   card.append(btn)
   if(s.bag[k]<cost)info('Need '+(cost-s.bag[k])+' more '+goods[k])
  }
  info(folk+' · '+gift)
  if(found&&c.town){
   info(uiText('Keep')+' · '+uiText('Lv')+' '+(c.level||1)+' · '+c.town.length+' '+uiText('District buildings'))
   const troops=s.units.filter(u=>u.hp&&(u.origin===c.id||u.camp===c.id||u.aid===c.id)&&!u.bastion).length
   info(uiText(courtTraits[c.faction])+' · '+uiText(ages[c.tech||0]))
   info(uiText('Population')+' '+(c.town.filter(b=>!b.disabled&&b.kind!=='Gate').length+(c.crew?.length||0))+' · '+uiText('Visible troops')+' '+troops+' · '+uiText('Mines')+' '+(c.holdings||0))
   info(uiText('Garrison')+' · '+c.defenders+' / '+Math.max(c.defenders,garrisonLimit(c)))
   if(c.alarm?.until>s.tick)info('Under attack · Guards responding')
   if(c.stores)info([['Wood','wood'],['Gold','gold'],['Food','food']].map(([name,k])=>uiText(name)+' '+c.stores[k]).join(' · '))
   const rival=known.find(o=>o.id===(c.coalitionTarget||c.rival))
   if(rival&&!peaceful(c))info(uiText(c.coalitionTarget?'Coalition against':'Rival')+' · '+uiText(courts[rival.faction].name))
   if(c.town.some(b=>b.occupied))info('Each captured building delivers 2 supplies at dawn.')
   if(c.truceUntil)info(uiText('Truce ends on day')+' '+c.truceUntil)
   if(warCamp(c))action('Truce','Two-day truce · 12 silver',2,12)
   if(!c.defenders)info('Construction paused · No guards')
   else if(c.town.some(b=>b.disabled&&b.kind==='Farm'))info('Construction paused · Farm occupied')
   else if(c.shortage)info('Needs 3 wood and 1 food')
   else if(c.project)info(uiText('Under construction')+' · '+uiText(c.project.kind))
   if(c.stage>=3)info(uiText('Fortified sides')+' · '+Math.min(4,c.stage-2)+'/4')
  }
  if(found&&warCamp(c)&&c.warGold!=null)info('War stores · '+c.warGold+' Gold · '+c.warFood+' Food · '+(c.holdings||0)+' mines')
  if(found&&warCamp(c)&&c.stage>=3)info('Attack a gate to open a breach. Gates have less health than walls.')
  if(found&&warCamp(c)&&c.town)info('Occupy for 4s to stop food at farms, gold at markets or recruitment at barracks.')
  if(found&&warCamp(c)&&c.drill)info('Military training · '+c.drill+'/3 · +'+(c.drill*10)+'% HP')
  if(found&&warCamp(c)&&c.report?.expires>=s.day)info('Scout reported · '+raidRoles[c.report.role]+' · Day '+c.report.expires)
  if(found&&peaceful(c))info(c.visitDay===s.day?'Visited today':c.trust?'Visit within 3 tiles once per day.':'Trade to unlock visits.')
  if(!found&&!c.peace)info('Explore to establish contact.')
  else if(!c.defenders&&!c.allied)info('Exposed')
  else{
   if(c.allied){
    const squad=aid.filter(u=>u.aid===c.id)
    info('Allied · +5 silver each dawn')
    info('At the gate · '+squad.filter(u=>u.arrived).length+' · On the way · '+squad.filter(u=>!u.arrived).length)
   }else if(c.offer){
    if(c.offer.type==='Alliance'){
     info('Alliance offered · +5 silver each dawn')
     action('AcceptOffer','Accept alliance · 15 gold',1,15)
    }else{
     info('Trade offered')
     action('AcceptOffer','5 silver → 20 wood + 10 food',2,5)
    }
   }else if(trust>=2)action('Alliance','Alliance · 25 gold',1,25)
   if(!c.offer&&c.defenders){
    if(c.traded===s.day)info('Traded today')
    else action('RealmTrade',c.allied?'8 silver → 30 wood + 15 food':'8 silver → 20 wood + 10 food',2,8)
   }
   if(!c.allied&&trust<2)info(c.peace?'Peaceful borders. Reach 2 trust for an alliance offer.':'Trading does not stop attacks. Reach 2 trust to sign a treaty.')
  }
  root.append(card)
  envoyPortrait(card.querySelector('canvas'),c.faction)
 }
 const footer=document.createElement('div')
 footer.className='envoyNote'
 footer.textContent='Allies share vision, send 5 silver each dawn and march a guard and an archer to your gate.'
 root.append(footer)
}
function worldBrief(){
 const world=realms[s.realm]
 if(!world)return ''
 return '<article class="worldBrief"><b>'+world[0]+' · K</b><div>'+world[1]+'</div></article>'
}
function comboGuide(){
 return '<details class="worldBrief"><summary>Combos · '+combos.filter(([a,b])=>boon(s,a)&&boon(s,b)).length+' / '+combos.length+'</summary>'+
 combos.map(([a,b,name,effect])=>'<p><b>'+(boon(s,a)&&boon(s,b)?'✓ ':'')+name+'</b> · '+[a,b].map(k=>(boon(s,k)?'✓ ':'')+blessings[k][0]).join(' + ')+'<br>'+effect+'</p>').join('')+'</details>'
}
function councilView(){
 if(s.over||panel.open)return
 show('Fortress council',`<div id=councilBody>
  <nav id=councilNav>
   <button aria-controls=councilVotes>Blessings <span id=voteTimer></span></button>
   <button aria-controls=councilEvents>Events <span id=eventMark></span></button>
   <button aria-controls=councilScout>Scout report</button>
   <button aria-controls=councilRealms>Kingdoms</button>
  </nav>
  <div id=councilPages>
   <div id=councilVotes hidden></div><div id=councilEvents hidden></div>
   <div id=councilScout hidden></div><div id=councilRealms hidden></div>
  </div></div>`)
 const tabs=$('councilNav').querySelectorAll('button')
 for(const tab of tabs)tab.onclick=()=>{
  for(const other of tabs){
   other.setAttribute('aria-pressed',String(other===tab))
   $(other.getAttribute('aria-controls')).hidden=other!==tab
  }
  $('councilPages').scrollTop=0
 }
 updateCouncil()
 tabs[s.ballot?0:s.worldEvent&&!s.worldEvent.done?1:2].click()
}
$('council').onclick=councilView
function eventStatus(e){
 if(!e)return ''
 if(e.done)return 'Resolved'
 if(e.springs){
  const sites=e.springs.map((o,i)=>'AB'[i]+' '+(o.charge===100?'✓':o.charge?o.charge+'%':bearing(o)))
  if(e.deadline)sites.push(Math.max(0,Math.ceil((e.deadline-s.tick)/20))+'s')
  return sites.join(' · ')
 }
 const w=e.wagon
 if(w)return (w.arrived?'At the keep':bearing(w))+' · '+(w.escort>=5?'Escort bonus ready':'Escort '+Math.floor(w.escort)+'/5')
 const seconds=Math.max(0,Math.ceil((e.next-s.tick)/20))
 if(e.key==='quake')return (e.round+1)+'/3 · '+seconds+'s'
 if(e.key==='legend'||e.key==='invasion'){
  if(e.key==='legend')return e.spawned?bosses[s.lastLegend]?.[0]||'Legendary hunt':seconds+'s'
  if(e.spawned)return 'Enemies left · '+s.units.filter(u=>u.encounter===e.id&&u.hp).length
  return raidSides[e.side].name+(e.key==='invasion'?' + '+raidSides[(e.side+2)%4].name:'')+' · '+seconds+'s'
 }
 return ''
}
function eventDetails(e){
 if(!e.wagon||e.done)return ''
 const bonus=e.key==='merchant'?'Bonus · 10 iron, 10 leather and 5 essence':'Bonus · One extra villager and bed'
 return '<small>Stay within 3 tiles for 5 tiles of travel before accepting the offer. Find the wagon on M.</small><strong>'+bonus+'</strong>'
}
const visitorColor=w=>w.visitor==='merchant'?'#b77829':'#677ac0'
function updateCouncil(){
 const v=s.ballot,e=s.worldEvent,button=$('council')
 const time=v?Math.ceil((v.end-s.tick)/20):0
 const event=e&&worldEvents[e.key]
 const status=eventStatus(e)
 const label=v?(v.votes[id]!=null?'Vote recorded':'Choose a blessing')+' · '+time+'s':event?event[0]+(status?' · '+status:''):'Fortress council'
 const text='✦  '+(!v&&!event&&realms[s.realm]?realms[s.realm][0]:label)+'  ·  K'
 if(button.textContent!==uiText(text))button.textContent=text
 button.classList.toggle('voting',!!v)
 button.classList.toggle('eventLive',!!event&&!e.done)
 if($('offerDot'))$('offerDot').hidden=$('envoyBadge').hidden
 const root=$('councilBody')
 if(!root||!panel.open)return
 const faction=raidVisible(s)&&factions[s.raid.faction]
 const king=s.units.find(u=>u.kind==='King'&&revealed(s,u))
 const boss=king?.boss||(e?.key!=='legend'&&s.rules?.boss!==0&&bossFor(s.day,s))
 const prize={warlord:'Hawkeye Lodge · B',dragon:'Ember Tower · B',shadow:'Veil of dusk · H'}
 const price=e&&event[2]&&({merchant:[1,25],refugees:[4,12],fire:[3,5]})[e.key]
 const available=price&&p.hp&&s.bag[price[0]]>=price[1]
 const war=warReport(),territory=territoryReport(),report=war+territory
 const key=JSON.stringify([s.realm,report,v,e?.id,e?.done,available,s.day,faction,boss,king?.mod,s.blessings,s.relicsWon])
 if(root.dataset.key===key){
  if($('eventStatus'))$('eventStatus').textContent=status
  if(v)$('voteTimer').textContent=time+'s'
  return
 }
 root.dataset.key=key
 const counts=v&&countVotes(v)
 const next=5-s.day%5
 const votes=$('councilVotes'),pages=$('councilPages'),scroll=pages.scrollTop
 const expanded=[...votes.querySelectorAll('details[open]')].map(d=>d.className)
 $('voteTimer').textContent=v?time+'s':''
 $('eventMark').textContent=event&&!e.done?'●':''
 votes.innerHTML=(v?
  '<b>Choose one team blessing</b><div id=ballot></div><details><summary>Voting rules</summary><small>Most votes wins when everyone votes or time runs out. Ties go to the leftmost tied card. Change your pick until voting ends.</small></details>':
  '<b>Next vote · Day '+(s.day+next)+'</b><small>One shared choice every five days. Bonuses last until the end of this match.</small>')+
  comboGuide()+
  '<article><b>Team bonuses</b><div class=perks>'+Object.entries(s.blessings||{}).map(([k,n])=>'<span>'+blessings[k][1]+' +'+n+'%</span>').join('')+'</div><small>'+((s.relicsWon||[]).map(k=>bosses[k][0]+(prize[k]?' → '+prize[k]:'')).join(' · ')||'Defeat bosses for permanent bonuses this match.')+'</small></article>'
 for(const d of votes.querySelectorAll('details'))d.open=expanded.includes(d.className)
 $('councilEvents').innerHTML=
  (event?'<article><b>'+event[0]+(e.done?' · Resolved':' · Day '+s.day)+'</b><div id=eventStatus>'+status+'</div><div>'+event[1]+'</div>'+eventDetails(e)+(price&&!e.done?'<button id=resolveEvent '+(available?'':'disabled')+'>'+event[2]+'</button>':'')+'</article>':'<article>No active event</article>')+worldBrief()
 $('councilScout').innerHTML=
  '<article><b>Night '+s.day+' · Scout report</b><div>'+(faction?'<strong style="color:'+faction[2]+'">'+faction[0]+'</strong> · '+faction[1]:s.rules?.waves===0?'Raids disabled.':'Watch the map in the last 30 seconds of daylight.')+'</div>'+
  (nextHorde(s)?'<div><strong>Horde</strong> · Multiple fronts every 11s. Use level 3 towers against packed ranks.</div>'+
    (s.day>=30?'<div>Breakers rush towers and walls. Slow them with Legion spears.</div>':''):'')+
  (s.raid?.counter?'<div><strong>'+counterHint(s)+'</strong></div>':'')+
  (boss?'<div><strong style="color:'+bosses[boss][2]+'">'+(king?.mod?king.mod+' ':'')+bosses[boss][0]+'</strong> · '+bosses[boss][1]+'</div><small>First defeat unlocks '+blessings[crownGifts[boss]][0]+' (+5%). '+(prize[boss]||'')+'</small>':'')+'</article>'+war
 $('councilRealms').innerHTML=territory
 if(v)v.cards.forEach((card,i)=>{
  const [name,desc,spriteName]=card.key?blessings[card.key]:[goods[card.supply],'Team supplies',goods[card.supply]]
  const btn=document.createElement('button')
  btn.style.setProperty('--grade',['#b8dfd5','#82caff','#d9a1ff','#ffc266','#ff91af'][card.rank])
  btn.setAttribute('aria-pressed',v.votes[id]===i)
  btn.innerHTML='<small>'+rarities[card.rank]+'</small><b>'+name+'</b><span>'+desc+' +'+card.value+(card.key?'%':'')+'</span><strong>'+(v.votes[id]===i?'✓ Your pick':'Vote')+' · '+counts[i]+'</strong>'
  const pair=combos.find(([a,b])=>a===card.key||b===card.key)
  if(pair){
   const [a,b,title,effect]=pair,other=a===card.key?b:a
   btn.querySelector('strong').insertAdjacentHTML('beforebegin','<div class="comboHint">'+
    (boon(s,other)?(boon(s,card.key)?'✓ ':'Activates · ')+title:'Pairs with · '+blessings[other][0])+'<br>'+effect+'</div>')
  }
  btn.prepend(icon(spriteName))
  btn.onclick=()=>send('Vote',{target:v.id,choice:i})
  $('ballot').append(btn)
 })
 pages.scrollTop=scroll
 for(const btn of root.querySelectorAll('[data-open-diplomacy]'))btn.onclick=()=>{panel.close();openDiplomacy()}
 for(const btn of root.querySelectorAll('[data-realm]'))btn.onclick=()=>send(btn.dataset.realm,{target:Number(btn.dataset.site)})
 if($('resolveEvent'))$('resolveEvent').onclick=()=>send('Event',{target:e.id})
}
function devMenu(){
 if(panel.open||s.over||room&&s.devHost!==id)return
 const fields=devFields(s,p)
 const group=(title,keys)=>'<fieldset><legend>'+title+'</legend>'+keys.map(key=>{
  const [label,value,min,max]=fields[key]
  const control=Array.isArray(min)?
   '<select name="'+key+'">'+min.map((text,i)=>'<option value="'+i+'" '+(value===i?'selected':'')+'>'+text+'</option>').join('')+'</select>':
   '<input required name="'+key+'" type="number" min="'+min+'" max="'+max+'" value="'+value+'">'
  return '<label>'+label+control+'</label>'
 }).join('')+'</fieldset>'
 show('Developer controls',`<form id="devForm">
  <small>${room?'Host controls · The room keeps running. Only changed values apply.':'Simulation paused · Changes are saved with this run.'}</small>
  <div class="devQuick"><button type="button" id="dawn">Next dawn</button><button type="button" id="dusk">Start night</button><button type="button" id="fill">Fill stores</button></div>
  ${group('World events',['scenario'])}
  <div id="scenarioInfo" hidden></div>
  ${group('Calendar',['day','night','left','daySeconds','nightSeconds','limit','climate'])}
  <small>Developer grants can exceed storage capacity.</small>
  ${group('Shared supplies',[...goods,'gather','regrow'])}
  ${group('Heroes & fortress',['level','blade','points','health','keep','repairs'])}
  ${group('Equipment & materials',[...forgeMaterials,...gearNames])}
  ${group('Army & enemies',['strength','troops','count','damage','enemyDamage','waves','patrols','boss','escortCount'])}
  <footer><span id="devNote" role="status"></span><button type="reset">Reset edits</button><button class="primary">Apply</button></footer>
 </form>`)
 if(!room)paused=true
 panel.scrollTop=0
 const form=$('devForm'),f=form.elements
 const duration=()=>Number(+f.night.value?f.nightSeconds.value:f.daySeconds.value)
 const resetTime=()=>{f.left.value=duration()}
 f.night.onchange=resetTime
 f.daySeconds.onchange=f.nightSeconds.onchange=()=>{if(+f.left.value>duration())resetTime()}
 $('dawn').onclick=()=>{f.day.value=+f.day.value+1;f.night.value=0;resetTime()}
 $('dusk').onclick=()=>{f.night.value=1;resetTime()}
 $('fill').onclick=()=>{goods.forEach((k,i)=>f[k].value=Math.max(+f[k].value,storageLimit(s,i)))}
 const preview=$('scenarioInfo')
 f.scenario.onchange=()=>{
  const k=eventKeys[+f.scenario.value-1]
  preview.hidden=!k
  preview.replaceChildren()
  if(!k)return
  const art=icon(({merchant:'Market',refugees:'Villager',legend:'King',quake:'Wall',invasion:'Ogre',wolves:'Imp',moon:'King',meteor:'Chest',fire:'Flare',bandits:'Imp',fallen:'Guard',springs:'Water'})[k])
  const info=document.createElement('div')
  info.textContent=worldEvents[k][1]
  const warning=document.createElement('small')
  warning.textContent='Apply replaces the current event in this run. Existing enemies stay until defeated.'
  info.append(warning)
  preview.append(art,info)
 }
 form.onreset=()=>{$('devNote').textContent='';preview.hidden=true}
 form.onsubmit=e=>{
  e.preventDefault()
  const scenario=eventKeys[+f.scenario.value-1]
  if(scenario==='legend'&&(!+f.boss.value||s.units.some(u=>u.hp&&u.kind==='King'))||
     scenario==='invasion'&&!+f.waves.value)return $('devNote').textContent='Check boss and wave settings'
  if(+f.left.value>duration())return $('devNote').textContent='Time exceeds phase length.'
  if(+f.limit.value&&+f.limit.value<+f.day.value)return $('devNote').textContent='Final day precedes current day.'
  const changes={}
  for(const [key,field] of Object.entries(fields)){
   const value=+f[key].value
   if(value!==field[1])changes[key]=value
  }
  if('night' in changes||'day' in changes)changes.left=+f.left.value
  if(room)send('Dev',{changes})
  else{game.configure(p,changes);saveSolo()}
  panel.close()
 }
}
$('dev').onclick=devMenu
onkeydown=e=>{
 if(e.target.closest?.('.lessonNav'))return
 if(e.key==='Tab'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&(!panel.open||$('kingdom'))&&!s.over){
  e.preventDefault()
  if(!e.repeat){if(panel.open)panel.close();else kingdomMenu()}
  return
 }
 if(e.key.toLowerCase()==='k'&&!e.metaKey&&!e.ctrlKey&&!e.repeat&&e.target.tagName!=='INPUT'){
  if(panel.open&&$('councilBody'))panel.close()
  else councilView()
  return
 }
 if(e.key==='F2'){
  if(coach)return
  e.preventDefault()
  if(!e.repeat){if(panel.open&&$('devForm'))panel.close();else devMenu()}
  return
 }
 if(panel.open&&$('devForm'))return
 if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return
 if(e.key==='`'&&!e.repeat){net.hidden=!net.hidden;return}
 if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&e.target.tagName!=='INPUT'){
  if(e.key.toLowerCase()==='o'&&!s.over&&(!panel.open||$('embassy'))){
   if(panel.open)panel.close();else openDiplomacy()
   return
  }
  if(e.key.toLowerCase()==='i'&&!s.over&&(!panel.open||$('forge'))){
   if(panel.open)panel.close();else inventoryView()
   return
  }
  if(e.key.toLowerCase()==='p'&&!room&&(!panel.open||paused)){pauseSolo();return}
  if(e.key.toLowerCase()==='n'&&!s.over&&(!panel.open||$('forecast'))){
   if(panel.open)panel.close();else weatherView()
   return
  }
  if(e.key.toLowerCase()==='h'&&panel.open&&$('heroSheet')){panel.close();return}
  if(e.key.toLowerCase()==='l'&&!s.over&&(!panel.open||$('economy'))){
   if(panel.open)panel.close();else economyView()
   return
  }
  if(e.key.toLowerCase()==='u'&&!s.over&&panel.open&&$('unlockHelp')&&!$('hall')){
   openGuideLink($('unlockHelp').dataset.context,guildView)
   return
  }
  if(e.key.toLowerCase()==='u'&&!s.over&&(!panel.open||$('hall'))){
   if(panel.open&&panel.querySelector('.guideBack'))panel.querySelector('.guideBack').click()
   else if(panel.open)panel.close()
   else guildView()
   return
  }
  if(e.key.toLowerCase()==='v'&&!s.over&&(!panel.open||$('jobs'))){
   if(panel.open)panel.close();else tradeMenu()
   return
  }
  if(e.key.toLowerCase()==='j'&&!s.over&&(!panel.open||$('journal'))){
   if(panel.open)panel.close();else campaignView()
   return
  }
 }
 if(e.key.toLowerCase()==='m'&&$('jobs')&&panel.open&&!e.repeat&&!e.metaKey&&!e.ctrlKey){panel.close();mapView();return}
 if(e.key.toLowerCase()=='m'&&!e.repeat&&!e.metaKey&&!e.ctrlKey){if(panel.open&&$('overview'))panel.close();else if(!panel.open)mapView();return}
 if(e.key.toLowerCase()==='g'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&raidVisible(s)&&(!panel.open||$('overview'))){
  if(panel.open)panel.close()
  rally(false,s.raid.push?'push':'');return
 }
 if(coach&&panel.open&&!e.ctrlKey&&!e.metaKey&&/^[wasd]$/i.test(e.key)&&!e.target.matches('input,textarea,select'))panel.close()
 if(panel.open||e.repeat||e.ctrlKey||e.metaKey)return
 let k=e.key.toLowerCase()
 if(k==='5'&&room)requestHelp()
 else if(k==='enter'&&!place){
  const o=s.sanctuaries?.find(o=>o.found&&!o.cleared&&dist(p,o)<2.1)
  if(o)send('Unseal',{index:o.type})
  else send('Challenge')
 }
 else if(k=='Escape'){place='';selected.clear();cancel()}
 else if(k=='x'&&!$('recall').hidden&&!$('recall').disabled)send('Recall')
 else if(k=='y')send('Surge')
 else if(k=='z')send('Skill')
 else if(!tutorialMode&&(k==='1'||k==='2'))send(k==='1'?'Technique':'Ultimate')
 else if(k=='c')send('Dash')
 else if(k=='b'||k=='q'||k=='h')menu({b:'Build',q:'Squad',h:'Hero'}[k])
 else if(k=='t'||k=='f')send(k=='t'?'Auto':'Switch')
 else if('wasder '.includes(k)){e.preventDefault();keys[k]=true;send(k==' '?'Strike':undefined)}
}
onkeyup=e=>{
 const k=e.key.toLowerCase()
 if(!keys[k])return
 keys[k]=false
 send(undefined,{},!keys.w&&!keys.a&&!keys.s&&!keys.d)
}
world.onwheel=e=>zoom=Math.min(1.65,Math.max(.62,zoom-Math.sign(e.deltaY)*.1))
function pointer(e){
 tx=e.clientX;ty=e.clientY;locate()
}
function locate(){
 mouse={x:Math.round((tx-camX)/T),y:Math.round((ty-camY)/T)}
 hover=coach?.objectAt(mouse)||targets.findLast(v=>v.o!==p&&Math.abs(tx-v.x)<v.w*T*.45&&ty>v.y-(v.h*.86-.16)*T&&ty<v.y+.29*T)?.o
}
function cancel(){wallStart=null;drag=null;$('selection').style.display='none'}
function releaseControls(){cancel();clear()}
onblur=releaseControls
document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseControls()})
world.onpointermove=e=>{
 pointer(e)
 if(drag)Object.assign($('selection').style,{display:'block',left:Math.min(tx,drag.x)+'px',top:Math.min(ty,drag.y)+'px',width:Math.abs(tx-drag.x)+'px',height:Math.abs(ty-drag.y)+'px'})
}
world.onpointerleave=()=>{if(!drag&&!wallStart)tx=undefined}
world.oncontextmenu=e=>{
 e.preventDefault();pointer(e)
 if(place){place='';cancel();return}
 if(hover?.enemy||hover?.kind==='Camp'){
  if(peaceful(hover)&&!hover.roaming||hover.vault!=null)return
  const ids=teamSoldiers().filter(u=>selected.has(u.id)).map(u=>u.id)
  send('Assault',{target:hover.id,ids})
  marker={x:hover.x,y:hover.y,end:performance.now()+750}
  return
 }
 if(!selected.size){
  if(hover&&s.nodes.includes(hover))send('Harvest',{x1:hover.x,y1:hover.y})
  else if(hover&&s.build.includes(hover)&&hover.hp<hover.max)send('Repair',{target:hover.id})
  return
 }
 if(selected.size){
  const workers=villagers(s).filter(u=>selected.has(u.id))
  const site=hover&&s.build.includes(hover)&&workers.length?hover:null
  if(hover?.k!=null&&workers.length){
   send('Assign',{resource:hover.k,nodeX:hover.x,nodeY:hover.y,ids:workers.map(u=>u.id)})
   const ids=teamSoldiers().filter(u=>selected.has(u.id)).map(u=>u.id)
   if(ids.length)send('Move',{ids})
  }else send('Move',site?{x1:site.x,y1:site.y,target:site.id}:{})
  marker={x:site?.x??mouse.x,y:site?.y??mouse.y,end:performance.now()+750}
 }
}
world.onpointerdown=e=>{
 if(e.button)return
 pointer(e)
 if(place==='Wall'||place==='Road'){
  wallStart={...mouse};world.setPointerCapture(e.pointerId);return
 }
 if(place){if(!p||placementError(s,p,place,mouse))return;send(place);if(!e.shiftKey||landmarks.includes(place))place='';return}
 drag={x:tx,y:ty};world.setPointerCapture(e.pointerId)
}
world.onpointerup=e=>{
 if(e.button)return
 if(wallStart){
  pointer(e)
  const start=wallStart
  cancel()
  if(!p||wallPlan(s,p,start,mouse,place).error)return
  send(place,{x1:start.x,y1:start.y,x2:mouse.x,y2:mouse.y})
  if(!e.shiftKey)place=''
  return
 }
 if(!drag)return
 pointer(e)
 let a=drag;cancel()
 if(Math.hypot(tx-a.x,ty-a.y)>6){
  if(!e.shiftKey)selected.clear()
  for(let {x,y,o} of targets)if((isSoldier(o)||isVillager(o)&&!miningWorker(s,o))&&(x-tx)*(x-a.x)<=0&&(y-.2*T-ty)*(y-.2*T-a.y)<=0)selected.add(o.id)
 }else if(hover?.animal)send('Forage',{target:hover.id})
 else if(hover?.kind==='Deposit')mineMenu(hover)
 else if(hover?.kind==='Freight')cartMenu(hover)
 else if(hover?.kind==='Cargo')send('RecoverCargo',{target:hover.id})
 else if(hover?.visitor)councilView()
 else if(hover?.roaming){selected.clear();send('Strike',{target:hover.id,x1:hover.x,y1:hover.y})}
 else if(hover&&(peaceful(hover)||hover.aid))openDiplomacy()
 else if(hover?.kind==='Wagon')tradeMenu()
 else if(hover?.looted){
  const site=hover
  options(regions[site.region].name+' village','Restore this site as an outpost to reveal the area, gather resources and heal allies. Stand within three tiles.<p></p>',[
   ['Outpost','Restore village','20 Wood · 10 Gold',()=>send('RestoreVillage',{target:site.id})]
  ])
 }
 else if(hover&&s.build.some(b=>b.id===hover.id&&b.kind===hover.kind))inspect(hover)
 else if(hover&&(isSoldier(hover)||isVillager(hover))){if(!e.shiftKey)selected.clear();selected.add(hover.id)}
 else{selected.clear();send('Strike',hover?.enemy?{x1:hover.x,y1:hover.y}:{})}
}
world.onpointercancel=cancel
const poses=new Map()
function pose(o,ms){
 let key=o.kind+'-'+o.id
 let v=poses.get(key)
 const local=room&&online&&o.kind==='Hero'&&o.id===id
 const mine=local&&guess
 // When prediction pauses for a dash, never rewind to delayed world playback.
 if(local&&!mine)o=playback.at(-1)?.players.find(hero=>hero.id===id)||o
 if(!v||!mine&&dist(v,o)>(room&&online?6:2)){
  v={stride:0,x:o.x,y:o.y,fromX:o.x,fromY:o.y,toX:o.x,toY:o.y,at:ms}
  poses.set(key,v)
 }
 const ox=v.x,oy=v.y
 if(mine){
  const decay=Math.exp(-Math.max(0,ms-(v.shown??ms))/(shift.ms||120)),k=Math.min(1,(performance.now()-guess.at)/50)
  shift.x*=decay;shift.y*=decay;v.shown=ms
  v.x=guess.px+(guess.x-guess.px)*k+shift.x
  v.y=guess.py+(guess.y-guess.py)*k+shift.y
 }else if(room&&online){
  const n=!local&&ahead?.get(key),k=n&&dist(n,o)<=2?blend:0
  const x=o.x+((n?.x??o.x)-o.x)*k,y=o.y+((n?.y??o.y)-o.y)*k
  // Interpolated motion is followed exactly; a larger gap from a stall closes over about 100 ms.
  const f=Math.hypot(x-ox,y-oy)>.5?1-Math.exp(-Math.max(0,ms-(v.shown??ms))/100):1
  v.shown=ms
  v.x=ox+(x-ox)*f
  v.y=oy+(y-oy)*f
 }else{
  if(v.toX!==o.x||v.toY!==o.y){
   v.fromX=v.toX;v.fromY=v.toY;v.toX=o.x;v.toY=o.y;v.at=Math.min(ms,poseAt??ms)
  }
  let alpha=Math.min(1,(ms-v.at)/50)
  v.x=v.fromX+(v.toX-v.fromX)*alpha
  v.y=v.fromY+(v.toY-v.fromY)*alpha
 }
 let delta=Math.hypot(v.x-ox,v.y-oy)
 // Advance one four-frame walk cycle per .8 tiles. Discard teleport distance.
 const hero=o.kind==='Hero',enemy=o.enemy&&o.kind!=='Camp'
 const animated=hero||enemy
 // Ignore subpixel prediction drift. Keep the same cadence at 30 and 120 Hz.
 const elapsed=Math.max(1,ms-(v.sampleAt??ms))
 if(animated)v.sampleAt=ms
 if(delta>(animated?Math.min(.012,elapsed*(hero?.00032:.00013)):.0001)){
  // Heavy runners take longer strides. Limit catch-up after network stalls.
  if(enemy){
   const length=o.kind==='King'?1.36:o.kind==='Ogre'?1.03:o.kind==='Slime'?.55:.75
   const travel=Math.min(delta,.45,elapsed*.007)
   v.stride+=4*travel/length
   if(o.battery||o.role==='artillery')v.roll=((v.roll||0)+travel/.213)%(2*Math.PI)
  }else v.stride+=Math.min(delta,hero?.45:.16)*5
  v.moved=ms
  // Ignore tiny sideways corrections during a vertical run.
  const dx=v.x-ox
  if(Math.abs(dx)>delta*(enemy?.2:.12)){
   v.turn=Math.sign(v.turn)===Math.sign(dx)?v.turn+dx:dx
   if(Math.abs(v.turn)>(animated?.065:.035))v.face=Math.sign(dx)
  }else if(animated)v.turn=0
 }
 if(animated){
  // Let feet settle over the last few frames after releasing movement.
  v.gait=v.moved==null?0:Math.max(0,Math.min(1,(130-(ms-v.moved))/80))
  if(!v.gait){v.stride=0;v.turn=0}
 }
 if(o.attack!=null&&o.attack!==v.attack){
  v.attack=o.attack
  if(Number.isFinite(o.angle)){
   const horizontal=Math.cos(o.angle)
   if(!animated||Math.abs(horizontal)>=.08)v.face=Math.sign(horizontal)||1
  }
  v.turn=0
 }
 return v
}
// One small, smoothed mask serves both the camera and the two map views.
const mist=document.createElement('canvas')
function setWorldSize(width){
 if(mist.width===width+2)return
 edge=(width-1)/2;mapSpan=width+3;terrainSpan=mapSpan+4
 mist.width=mist.height=width+2
}
setWorldSize(s.width)
let mistState,charted=0
function fog(c,x,y,z){
 if(!s.chart)return
 if(mistState!==s.sight){
  mistState=s.sight
  const ctx=mist.getContext('2d'),data=ctx.createImageData(mist.width,mist.height)
  let count=0
  for(let j=0;j<mist.height;j++)for(let i=0;i<mist.width;i++){
   const pt={x:i-edge-1,y:j-edge-1},k=4*(i+j*mist.width)
   const inside=i&&j&&i<mist.width-1&&j<mist.width-1
   const seen=inside&&surveyed(s.chart,pt)
   if(seen)count++
   data.data[k]=11;data.data[k+1]=33;data.data[k+2]=47
   data.data[k+3]=seen?(surveyed(s.sight,pt)?0:112):248
  }
  ctx.putImageData(data,0,0)
  charted=Math.floor(100*count/(2*edge+1)**2)
 }
 const d=mist.width*z
 c.save()
 c.fillStyle='#0b212f'
 const left=x-d/2,top=y-d/2
 c.fillRect(left-d,top-d,3*d,d)
 c.fillRect(left-d,top+d,3*d,d)
 c.fillRect(left-d,top,d,d)
 c.fillRect(left+d,top,d,d)
 c.drawImage(mist,left,top,d,d)
 c.restore()
}
function visibleLoot(includeRuins=false){
 return (s.treasures||[]).filter(o=>!o.restored&&(includeRuins||!o.looted)&&revealed(s,o))
}
function rangeRing(c,o,r,color){
 c.save()
 oval(c,camX+o.x*T,camY+o.y*T,r*T,r*T,color+'16')
 c.setLineDash([7,5]);c.strokeStyle=color;c.lineWidth=1.6;c.stroke()
 c.restore()
}
// Track visible HP only. Never infer a death from a unit leaving sight.
const battleReadout={tick:-1,health:new Map(),labels:[],impacts:new Map()}
function recordBattle(view,items,tick){
 if(view.tick===tick)return
 if(tick<view.tick||tick-view.tick>8){
  view.health.clear();view.labels.length=0;view.impacts.clear()
 }
 view.tick=tick
 view.labels=view.labels.filter(label=>tick-label.start<17)
 for(const [key,start] of view.impacts)if(tick-start>=5)view.impacts.delete(key)
 const current=new Map()
 for(const {o} of items){
  if(!o.hp||!o.max||o.id==null||o.roaming)continue
  const key=o.kind+':'+o.id,old=view.health.get(key)
  current.set(key,{hp:o.hp,max:o.max})
  if(!old||old.max!==o.max||old.hp===o.hp)continue
  const delta=o.hp-old.hp
  if(delta<0)view.impacts.set(key,tick)
  const priority=o.kind==='Hero'||o.kind==='Keep'||o.boss||o.captain
  if(!priority&&Math.abs(delta)<6)continue
  const group=priority?key:o.enemy?'foes':'allies'
  const label=view.labels.find(l=>l.group===group&&l.delta*delta>0&&tick-l.start<8&&Math.hypot(l.x-o.x,l.y-o.y)<2)
  if(label)label.delta+=delta
  else if(priority||view.labels.length<9){
   if(view.labels.length>=14)view.labels.shift()
   view.labels.push({group,start:tick,x:o.x,y:o.y,delta,priority:!!priority})
  }
 }
 view.health=current
}
function drawBattleReadout(c,view,T,tick){
 const drawn=[]
 c.save();c.font='bold 13px sans-serif';c.textAlign='center';c.lineWidth=3;c.lineJoin='round'
 for(const priority of [true,false])for(const l of view.labels){
  if(l.priority!==priority)continue
  const age=tick-l.start,x=camX+l.x*T
  let y=camY+(l.y-1.35)*T-(reduceNature.matches?0:age*1.35)
  const collides=()=>drawn.some(p=>Math.abs(p.x-x)<56&&Math.abs(p.y-y)<17)
  if(collides())y-=18
  if(collides())continue
  drawn.push({x,y})
  c.globalAlpha=Math.min(1,(17-age)/6)
  c.fillStyle=l.delta>0?'#92ffbd':l.group==='foes'?'#ffe49b':'#ff947e'
  c.strokeStyle='#172331'
  const text=(l.delta>0?'+':'')+Math.round(l.delta)
  c.strokeText(text,x,y);c.fillText(text,x,y)
 }
 c.restore()
}
function buildReveal(c,x,y,T,w,h,progress){
 const left=x-w*T*.48,right=x+w*T*.48,base=y+.1*T,top=base-h*T*progress
 c.save()
 for(const pos of [left,right]){
  stroke(c,[[pos,base],[pos,top-5]],'#573825',5)
  stroke(c,[[pos-1,base],[pos-1,top-5]],'#d89557',2)
 }
 stroke(c,[[left,base],[right,top],[left,top],[right,base]],'#9e673e',3)
 stroke(c,[[left-4,top],[right+4,top]],'#ffe1a1',4)
 c.restore()
}
let poseTick,poseAt,subTick=0
function draw(ms){
 // A failed frame must not stop all future rendering.
 requestAnimationFrame(draw)
 frames++
 if(room&&online&&(!token||!present()))return
 if(poseTick!==s.tick){poseTick=s.tick;poseAt=ms}
 subTick=room&&online&&at!=null?Math.max(0,at-s.tick):Math.min(1,(ms-poseAt)/50)
 p=s.players.find(p=>p.id==id)
 if(!p)return
 let w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,2)
 if(world.width!=Math.floor(w*dpr)||world.height!=Math.floor(h*dpr)){world.width=w*dpr;world.height=h*dpr}
 let c=world.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0)
 T=Math.min(w/22,h/15.7)*zoom
 let center=pose(p,ms)
 camX=w/2-center.x*T;camY=h/2+.94*T-center.y*T
 const clock=clockAt(s)
 moonlight=nightLevel(clock.phase,clock.daylight,clock.night)
 $('dev').hidden=!!room&&s.devHost!==id
 c.fillStyle=moonlight>.5?'#08162f':'#1b5551';c.fillRect(0,0,w,h)
 prepareLandscape(s)
 if(moonlight<1)drawMeadow(c,terrain,T,w,h)
 targets=[]
 for(let o of [...(s.mines||[]),...s.nodes,...s.build,...s.camps,...s.chests,...visibleLoot(true),...(s.wildlife||[]),...s.units,...s.players]){
  if(o.offline||o.ready>s.tick||o.hp===0||!revealed(s,o))continue
  if(o.k!=null&&s.sanctuaries?.some(site=>site.run&&dist(o,site)<4))continue
  let v=o===p?center:o.animal||o.kind=='Hero'||o.aid||o.enemy||(o.owner&&!o.period||isVillager(o))?pose(o,ms):o
  let x=camX+v.x*T,y=camY+v.y*T
  if(x< -2*T||x>w+2*T||y< -T||y>h+3*T)continue
  let [width,height]=o.role==='supply'?[1.8,1.6]:o.kind==='Camp'&&o.faction?[2.8,2.35]:o.specialty?[['Catapult','Cavalry'].includes(o.specialty)?1.45:1,1.46]:o.ore!=null?[1.6,1.55]:o.region!=null?[2,1.6]:size(o.kind||goods[o.k])
  if(o.motion?.kind==='flight')height+=1.65
  targets.push({o,x,y,w:width,h:height,motion:v,moving:v.gait!=null?v.gait>0:ms-v.moved<72})
 }
 for(const o of [...s.freight,...s.crates]){
  const v=o.kind==='Freight'?pose(o,ms):o
  targets.push({o,x:camX+v.x*T,y:camY+v.y*T,w:1.6,h:1.35})
 }
 const encounter=s.worldEvent?.done?null:s.worldEvent,visitor=encounter?.wagon
 if(visitor)targets.push({o:visitor,x:camX+visitor.x*T,y:camY+visitor.y*T,w:1.75,h:1.45})
 if(s.cart){
  const v=pose(s.cart,ms)
  targets.push({o:s.cart,x:camX+v.x*T,y:camY+v.y*T,w:1.75,h:1.45})
 }
 // Keep players and troops visible while crossing roofs and gates.
 const layer=o=>o.kind=='Hero'?2:o.animal||o.kind==='Wagon'||o.kind==='Freight'||o.kind==='Cargo'?1:(o.owner&&!o.period||isVillager(o))||o.enemy&&o.kind!='Camp'?1:0
 recordBattle(battleReadout,targets,s.tick)
 targets.sort((a,b)=>layer(a.o)-layer(b.o)||a.y-b.y)
 drawRoads(c,camX,camY,T)
 darkGround(c,targets,T,ms,w,h,moonlight)
 if(s.night&&s.raid.omen!=null){
  // Keep the tint below actors, aim markers and health bars.
  const sky=c.createLinearGradient(0,0,0,h)
  sky.addColorStop(0,['#be253d52','#c2d9ec54','#71d99d38','#795cee35','#ffb54233'][s.raid.omen])
  sky.addColorStop(.72,'#121b3500')
  c.fillStyle=sky;c.fillRect(0,0,w,h)
 }
 meadowLife(c,camX,camY,T,w,h,ms,moonlight,weatherFor(s))
 frontierShade(c,T,w,h)
 drawWaterLife(c,s,camX,camY,T,w,h,ms)
 for(const site of s.lairs||[])if(site.found){
  const x=camX+site.x*T,y=camY+site.y*T
  if(x< -4*T||x>w+4*T||y< -3*T||y>h+5*T)continue
  drawHabitat(c,site,x,y,T,reduceNature.matches?(site.active?s.tick:0):s.tick+subTick,s.night)
 }
 fog(c,camX,camY,T)
 for(const city of s.camps)if(city.town&&revealed(s,city)){
  const x=camX+city.x*T,y=camY+city.y*T
  if(x>-9*T&&x<w+9*T&&y>-9*T&&y<h+9*T)
   kingdomStreets(c,city,x,y,T,s.tick+subTick,s.night,p)
 }
 for(const o of s.sanctuaries||[])if(o.found&&dist(o,p)<24)drawRuin(c,o,camX,camY,T,s.tick+subTick)
 for(const site of s.shrines||[])if(site.found)shrineArt(c,camX+site.x*T,camY+site.y*T,T,site,ms)
 for(const u of s.units){
  if(u.lord&&(u.motion||u.ice)&&revealed(s,u))lordActionArt(c,u,camX,camY,T)
  if(!(u.cast||u.wind||u.rockfall)||!revealed(s,u))continue
  if(u.cast)castEffect(c,u,camX,camY,T,s.tick+subTick,w,h)
  if(u.wind>s.tick)spellGround(c,camX+u.x*T,camY+u.y*T,2.7*T,'#ff5937',1-(u.wind-s.tick-subTick)/30)
  if(u.rockfall)for(const m of u.marks){
   const color=u.spell==='spider'?'#d792ff':u.spell==='dragon'?'#ff9a33':'#ff5141'
   const progress=1-(u.rockfall-s.tick-subTick)/40
   if(!(u.battery&&(u.captain||u.siege)))spellGround(c,camX+m.x*T,camY+m.y*T,1.6*T,color,progress)
  }
 }
 if(s.journey?.index>=3){
  const j=s.journey
  for(const o of j.sites){
   if(o.done)continue
   const x=camX+o.x*T,y=camY+o.y*T
   const color=o.assigned===id?'#84fadd':'#ffd879'
   rangeRing(c,o,o.rescued?4:2,color)
   if(j.index===4)villagerArt(c,x-.45*T,y-.9*T,.9*T,T,o.escort&&o.rescued&&!o.fighting?ms/130:0)
   else civicArt(c,j.index===3?'Signal Beacon':'Ballista',x-.7*T,y-1.35*T,1.4*T,1.55*T,o,ms)
   c.save();c.textAlign='center';c.lineWidth=4;c.font='bold 14px sans-serif'
   c.strokeStyle='#15303c';c.fillStyle=color
   const text=uiText(o.label+' · '+siteStatus(j,o))
   c.strokeText(text,x,y-1.5*T);c.fillText(text,x,y-1.5*T);c.restore()
  }
 }else if(s.journey){
  const j=s.journey,site=j.sites[j.step],radius=[2,4,6][j.index]
  rangeRing(c,site,radius,'#ffdc73')
  const x=camX+site.x*T,y=camY+site.y*T
  c.save();c.translate(x,y)
  oval(c,0,0,.4*T,.12*T,'#33234666')
  c.translate(0,-T*(.65+.08*Math.sin(ms*.004)));c.rotate(Math.PI/4)
  for(const [size,color] of [[.42,'#4b2b39'],[.35,'#ffce56'],[.23,'#11656a'],[.1,'#ffefb0']]){
   c.fillStyle=color;c.fillRect(-T*size/2,-T*size/2,T*size,T*size)
  }
  c.restore()
 }
 encounter?.springs?.forEach((site,i)=>{
  const x=camX+site.x*T,y=camY+site.y*T
  rangeRing(c,site,2,site.charge===100?'#93ffb8':'#85efff')
  sprite(c,'Water',x-T,y-T,2*T,2*T)
  springMark(c,site,i,x,y-T,14,true)
 })
 if(visitor&&!visitor.arrived)rangeRing(c,visitor,3,'#ffe498')
 for(const m of encounter?.marks||[]){
  spellGround(c,camX+m.x*T,camY+m.y*T,2*T,'#ff7545',1-(encounter.next-s.tick)/100)
  const x=camX+m.x*T,y=camY+m.y*T
  stroke(c,[[x-T,y-T*.3],[x,y+T*.2],[x-T*.2,y+T*.5],[x+T,y+T]],'#6d3024',4)
 }
 if(s.cart){
  rangeRing(c,s.cart,3,'#ffda78')
  c.save();c.setLineDash([T*.14,T*.17])
  stroke(c,[s.cart,...s.cart.route].map(n=>[camX+n.x*T,camY+n.y*T]),'#ffdf87cc',3)
  c.restore()
 }
 for(const hero of s.players)if(!hero.offline&&skillActive(hero,s.tick)){
  const color=heroClasses[hero.profession].color
  const shown=hero===p?center:poses.get('Hero-'+hero.id)||hero
  const x=camX+shown.x*T,y=camY+shown.y*T
  const radius=T*abilityRange(hero),margin=Math.max(radius,4*T)
  if(x < -margin||x>w+margin||y < -margin||y>h+margin)continue
  const castAge=s.tick-hero.kingdomCastAt+subTick
  if(castAge>=0&&castAge<20)kingdomBurst(c,s.policy,x,y,T,castAge/20)
  // Preserve the true reach without applying the same particle animation to every hero.
  spellGround(c,x,y,radius,color,.46,0,true)
 }
 if(p.energy?.[p.trophy]===surgeCost&&$('surge').matches(':hover'))spellGround(c,camX+p.x*T,camY+p.y*T,T*surgeRadius,trophies[p.trophy].color,.15)
 for(const hero of s.players){
  const wave=hero.surge
  if(!wave||s.tick-wave.start>=14)continue
  const progress=(s.tick-wave.start+1)/15
  c.save();c.globalAlpha=1-progress
  spellGround(c,camX+wave.x*T,camY+wave.y*T,T*surgeRadius*Math.sqrt(progress),trophies[wave.index].color,1-progress)
  c.restore()
 }
 for(const u of villagers(s))if(selected.has(u.id))rangeRing(c,u,workRadius,'#9effcf')
 if(tx!=null)locate();else hover=null
 if(place){
  rangeRing(c,p,5,'#ffe19a')
  if(place==='Outpost'){
   if(tx!=null)rangeRing(c,mouse,postRadius,'#73f5e0')
  }else for(const b of s.build)if(['Outpost','Citadel'].includes(b.kind))rangeRing(c,b,b.kind==='Citadel'?8:5,'#73f5e0')
 }else if(hover?.kind==='Outpost')rangeRing(c,hover,postRadius,'#73f5e0')
 const viewKind=place||hover?.kind,centerSite=place?(tx!=null?mouse:null):hover
 if(centerSite&&viewKind==='Signal Beacon')rangeRing(c,centerSite,civicValue({kind:viewKind,lv:place?1:hover.lv}),'#85eaff')
 if(centerSite&&civicRange[viewKind]){
  rangeRing(c,centerSite,civicRange[viewKind],'#85eaff')
  if(viewKind==='Ballista')rangeRing(c,centerSite,3,'#ff9064')
 }
 if(centerSite&&defenseKinds.includes(viewKind)){
  rangeRing(c,centerSite,defenseRadius[viewKind],viewKind==='Snare'?'#efacff':viewKind==='Watchtower'?'#85eaff':'#92ffb9')
  if(viewKind==='Watchtower')for(const b of s.build)if(b.kind==='Tower'&&dist(b,centerSite)<=4)rangeRing(c,b,7,'#85eaff')
 }
 if(place&&plans.get(place)?.[0]==='Tower'&&tx!=null)rangeRing(c,mouse,towerRange(s,{...mouse,plan:place}),'#85eaff')
 if(!place&&hover?.specialty)rangeRing(c,hover,specialties[hover.specialty].reach,'#85eaff')
 if(!place&&hover?.kind==='Tower')rangeRing(c,hover,towerRange(s,hover),'#85eaff')
 const leader=s.units.find(o=>o.captain&&revealed(s,o))
 if(leader){
  c.save()
  oval(c,camX+leader.x*T,camY+leader.y*T,4*T,4*T,'#e5224819')
  c.setLineDash([8,6]);c.lineWidth=2;c.strokeStyle='#ff866e';c.stroke();c.restore()
 }
 const wallCells=new Set(s.build.filter(o=>o.kind==='Wall'||o.kind==='Gate').map(o=>cell(o.x,o.y)))
 const survey=place==='Outpost'&&tx!=null?mouse:!place&&hover?.kind==='Outpost'?hover:null
 for(let v of targets){
  let {x,y,o}=v
  if(survey&&o.k!=null&&dist(o,survey)<=postRadius){
   oval(c,x,y,T*.53,T*.21,'#0b514caa')
   c.strokeStyle='#8cffe3';c.lineWidth=2;c.stroke()
  }
  if((isSoldier(o)||isVillager(o))&&selected.has(o.id)||o===hover&&!place){
   oval(c,x,y+.09*T,T*.47,T*.18,'#fff2aa88')
   c.strokeStyle='#fff7af';c.lineWidth=2;c.stroke()
  }
  if(o.region!=null){
   c.save();c.globalAlpha=.83
   sprite(c,'Lodge',x-T*.94,y-T*1.26,T*1.27,T*1.27)
   sprite(c,'Sawmill',x-.06*T,y-1.06*T,T*1.1,T*1.1)
   c.restore()
   if(!o.looted)sprite(c,'Chest',x-.48*T,y-.65*T,T*.96,T*.96)
   continue
  }
  if(o.animal){
   drawWildlife(c,o,x,y,T,ms,v.motion,v.moving)
   continue
  }
  if(o.kind==='Cargo'){
   sprite(c,'Chest',x-T*.5,y-T*.82,T,T)
   continue
  }
  if(o.role==='supply'){
   if(courts[o.house])courtHall(c,o,x,y,T,ms)
   else wagonArt(c,x,y,T,{color:'#b73936'},o.travel)
   c.save();c.textAlign='center';c.font='bold 13px sans-serif';c.lineWidth=4;c.strokeStyle='#341c24';c.fillStyle='#ffde8b'
   const label=uiText((s.raid.counter?.source===o.sourceCamp?'★ ':'⚔ ')+raidRoles[o.load])
   c.strokeText(label,x,y-1.55*T);c.fillText(label,x,y-1.55*T);c.restore()
   stroke(c,[[x-.63*T,y-1.31*T],[x+.63*T,y-1.31*T]],'#391720',7)
   stroke(c,[[x-.6*T,y-1.31*T],[x+(.6-(1-o.hp/o.max)*1.2)*T,y-1.31*T]],'#ff7867',4)
   continue
  }
  if(o.kind==='Wagon'||o.kind==='Freight'){
   if(o.visitor){
    wagonArt(c,x,y,T,{color:visitorColor(o)},o.travel)
    c.save();c.textAlign='center';c.font='bold 14px sans-serif';c.lineWidth=4;c.strokeStyle='#192d36';c.fillStyle='#ffe2a0'
    const name=uiText(worldEvents[o.visitor][0]+' · K')
    c.strokeText(name,x,y-1.35*T);c.fillText(name,x,y-1.35*T);c.restore()
    continue
   }
   wagonArt(c,x,y,T,o.kind==='Freight'?{color:'#228d84'}:contracts[o.job],o.travel)
   const h=y-1.3*T
   stroke(c,[[x-T*.6,h],[x+T*.6,h]],'#2a2b24',7)
   stroke(c,[[x-T*.6,h],[x+T*(1.2*o.hp/o.max-.6),h]],'#ffdc78',4)
   continue
  }
  if(o.recalling){
   c.save()
   const progress=1-(o.recalling-s.tick)/60
   c.translate(x,y);c.scale(T,T*.48);c.rotate(ms/480)
   c.strokeStyle='#9cfff0';c.lineWidth=.04
   c.setLineDash([.26,.12]);c.beginPath();c.arc(0,0,1.3-progress*.5,0,Math.PI*2);c.stroke()
   c.setLineDash([]);c.strokeStyle='#ffe799';c.lineWidth=.09
   c.beginPath();c.arc(0,0,.72,0,Math.PI*2*progress);c.stroke()
   c.restore()
  }
  if(o.captain){
   const leader=warLeaders[o.command]
   banner(c,x+T*.42,y,T*1.32,ms,leader?.[2])
   if(leader){
    c.save();c.font='bold 13px sans-serif';c.textAlign='center'
    c.strokeStyle='#102433';c.lineWidth=4;c.fillStyle=leader[2]
    const name=uiText(leader[0])
    c.strokeText(name,x,y-1.98*T);c.fillText(name,x,y-1.98*T);c.restore()
   }
  }
  if(o.escort&&leader&&dist(leader,o)<=4){
   oval(c,x,y+.07*T,T*.45,T*.17,'#ff4a462e');c.lineWidth=2;c.strokeStyle='#ffa477';c.stroke()
  }
  if(o.kind==='Snare'&&o.readyAt>s.tick){c.save();c.globalAlpha=.48}
  if(o.vault!=null){
   c.save();c.translate(x,y);c.scale(T,T)
   for(let i=0;i<3;i++){
    c.fillStyle=['#282137','#554564','#897794'][i]
    c.fillRect(-1+i*.08,-.12-i*.12,2-i*.16,.15)
   }
   c.beginPath();c.arc(0,-.57,.79,Math.PI,2*Math.PI);c.lineTo(.79,-.35);c.lineTo(-.79,-.35);c.fill()
   c.lineWidth=.12;c.strokeStyle='#382c4a';c.stroke()
   c.beginPath();c.arc(0,-.55,.5,Math.PI,2*Math.PI);c.lineTo(.5,-.3);c.lineTo(-.5,-.3)
   c.fillStyle='#1a1631';c.fill();c.strokeStyle='#bd9aff';c.lineWidth=.055;c.stroke()
   c.fillStyle='#a5fffa';c.font='bold .47px serif';c.textAlign='center'
   c.fillText('✦',0,-.5+.05*Math.sin(ms/300));c.restore()
  }else{
   if(o.arrival>s.tick&&o.kind==='Trading Port'){
    const dock=riverDock(s,o)
    if(dock){
     const {rows,index}=dock
     const at=index+(index<rows.length/2?1:-1)*8*Math.sin(Math.PI*(o.arrival-s.tick)/600)
     const i=Math.floor(at),a=rows[i],b=rows[i+1]
     if(a&&b)merchantShip(c,x+(a.x+(b.x-a.x)*(at-i)-o.x)*T,y+(a.y+(b.y-a.y)*(at-i)-o.y)*T,T)
    }
   }
   if(o.hamlet&&o.faction){
    const {piece}=realmArchitecture(c,o.faction,s.tick,s.night)
    c.save();c.translate(x,y);c.scale(T,T)
    piece('Lodge',-.85,0,.73);piece('Warehouse',.85,0,.73);piece('Tower',0,0)
    c.restore()
   }else if((o.kind==='Camp'||o.bastion)&&o.faction)courtHall(c,o,x,y,T,ms)
   else if(o.ore!=null)mineArt(c,o,x,y,T)
   else{
    const age=s.tick+subTick-o.placedAt
    const building=age>=0&&age<20&&!reduceNature.matches
    const impact=s.tick+subTick-battleReadout.impacts.get(o.kind+':'+o.id)
    const recoil=impact>=0&&impact<5&&!reduceNature.matches&&(o.enemy||isSoldier(o)||o===p)
    if(building){
     c.save();c.beginPath();c.rect(x-v.w*T,y-v.h*T*(.22+.045*age),v.w*T*2,v.h*T*2);c.clip()
    }
    const kick=recoil?Math.sin(impact*Math.PI/5)*T*.055:0
    drawItem(c,o,x-(v.motion.face||o.face||1)*kick,y-kick*.35,o.captain?T*1.26:T,ms,v.moving,v.motion,o.kind==='Wall'&&wallCells.has(cell(o.x,o.y-1)))
    if(building){c.restore();buildReveal(c,x,y,T,v.w,v.h,.32+.045*age)}
   }
  }
  if(o.ward){
   c.save()
   c.translate(x,y-.86*T)
   const tint=o.ward.first?'#ffdc84':'#81ecff'
   const glow=c.createRadialGradient(0,0,.35*T,0,0,1.3*T)
   glow.addColorStop(0,tint+'00');glow.addColorStop(.78,tint+'55');glow.addColorStop(1,tint+'00')
   oval(c,0,0,1.3*T,1.3*T,glow)
   c.rotate(ms/1300);c.shadowBlur=8;c.shadowColor=tint
   for(let i=0;i<6;i++){
    c.rotate(Math.PI/3)
    if(!o.ward.first||i%2===0)oval(c,0,-T,.11*T,.055*T,tint)
   }
   c.restore()
  }
  if(isSoldier(o)&&o.assault&&selected.has(o.id)){
   stroke(c,[[x,y],[camX+o.post.x*T,camY+o.post.y*T]],'#ffbb7666',2)
  }
  if(isSoldier(o)&&(o===hover||selected.has(o.id))){
   const label=uiText('Lv '+(o.lv||1))+'★'.repeat(rankOf(o))
   c.save();c.font='bold 11px sans-serif';c.textAlign='center'
   const width=c.measureText(label).width+9,top=y-T*(o.specialty?1.55:1.26)-9
   c.fillStyle='#112931ee';c.beginPath();c.roundRect(x-width/2,top-10,width,15,6);c.fill()
   c.fillStyle='#ffde80';c.fillText(label,x,top+1);c.restore()
  }
  if(o.kind==='Snare'&&o.readyAt>s.tick)c.restore()
  if(!o.enemy&&o.hp<o.max*.72&&s.build.includes(o))battleDamage(c,o,x,y,T,reduceNature.matches?0:ms)
  if(o.reinforced&&(o===hover||place||o.hp<o.max*.72))fortBadge(c,x,y,T)
  if(o.k===3||o.kind==='Keep'||o.kind==='Sawmill'||o.kind==='Blacksmith')settlementLife(c,o,x,y,T,ms,s.townSeed)
  nightDetail(c,v,T,ms,moonlight)
  if(isVillager(o)&&o.fix&&selected.has(o.id)){
   const site=s.build.find(b=>b.id===o.fix)
   if(site&&dist(site,o)<=workRadius)stroke(c,[[x,y-.3*T],[camX+site.x*T,camY+site.y*T]],'#83ffcd',2)
  }
  if(o.frozenUntil>s.tick){
   oval(c,x,y-.34*T,.48*T,.63*T,'#72eaff66')
   c.lineWidth=2;c.strokeStyle='#c1faff';c.stroke()
   c.fillStyle='#efffff';c.font='bold 17px sans-serif';c.fillText('❄',x-7,y-.8*T)
  }
  if(o.banner||o.faction&&(o.bastion||o.conquest||o.relief||o.war)){
   const top=y-v.h*T*.86
   stroke(c,[[x,top],[x,top-.52*T]],'#492e25',3)
   c.fillStyle=courts[o.banner||o.faction].color;c.beginPath();c.moveTo(x,top-.52*T)
   c.lineTo(x+.46*T,top-.38*T);c.lineTo(x,top-.24*T);c.fill()
  }
  if(o.role)raidInsignia(c,o,x,y,T,ms)
  if(o.village||o.restoredVillage){
   sprite(c,'Farm',x-.95*T,y-.65*T,.82*T,.7*T)
   sprite(c,'Lodge',x+.2*T,y-.95*T,.92*T,.98*T)
  }
  if(o.kind==='Keep'&&s.beacon)drawBeacon(c,x,y,T,ms,s.beacon.wonAt)
  if(o.kind==='Camp'&&o.faction){
   const color=o.allied?'#8dffe1':o.peace?(o.trust?'#c3f39a':'#ffe396'):'#ffab95'
   const label=uiText(relation(o)+' · '+courts[o.faction].name)
   c.save();c.font='bold 12px sans-serif';c.textAlign='center'
   const width=Math.min(192,c.measureText(label).width+16)
   const top=y-T*(2.23+.075*(o.level||1))-14
   c.fillStyle=peaceful(o)?'#112f35ec':'#482831ed'
   c.beginPath();c.roundRect(x-width/2,top-11,width,20,9);c.fill()
   c.fillStyle=color;c.fillText(label,x,top+3,width-12);c.restore()
   if(o.project){
    const b=o.project,px=x+(b.x-o.x)*T,py=y+(b.y-o.y-2)*T
    c.save();c.font='bold 12px sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#243338';c.fillStyle='#ffe696'
    const text=uiText(b.kind)+' · '+Math.max(0,Math.ceil((b.finish-s.tick)/20))+'s'
    c.strokeText(text,px,py);c.fillText(text,px,py);c.restore()
   }
  }else if(o.hold||o.kind=='Camp'){
   const label=uiText(o.hold?'HOLD':o.vault!=null?(o.crownRank?'♛ Crown vault ':'Vault ')+o.room+'/3 · '+(o.defenders?o.defenders+' left':o.room===3?'Exposed':'Approach'):(peaceful(o)?relation(o)+' · ':'')+(o.faction?factions[o.faction][0]+' · ':'')+settlementName(o)+' · '+(o.defenders?o.defenders+' defenders':'Exposed'))
   c.save();c.font='bold 12px sans-serif';c.textAlign='center'
   const top=y-T*v.h-8,width=c.measureText(label).width+14
   c.fillStyle=o.hold||peaceful(o)?'#16373c':'#572e42';c.beginPath();c.roundRect(x-width/2,top-12,width,19,7);c.fill()
   c.fillStyle=o.faction?factions[o.faction][2]:'#ffdf9d';c.fillText(label,x,top+2);c.restore()
  }
  if(isVillager(o)&&o.job&&(o.job.progress||selected.has(o.id)||o===hover)){
   const top=y-T*1.12
   c.save();c.textAlign='center';c.font='bold 12px sans-serif'
   const text=uiText(trades[o.job.k]+' · Lv '+(tradeRank(o)+1)),width=c.measureText(text).width+16
   c.fillStyle='#12333e';c.beginPath();c.roundRect(x-width/2,top-14,width,20,7);c.fill()
   c.fillStyle='#ffe496';c.fillText(text,x,top)
   if(o.job.progress)stroke(c,[[x-width/2,top+5],[x-width/2+width*o.job.progress/workerGatherTime(s,o),top+5]],'#9eefbe',3)
   c.restore()
  }
  if(o===p&&p.gather){
   const top=y-T*1.2
   stroke(c,[[x-31,top],[x+31,top]],'#133a40',8)
   stroke(c,[[x-31,top],[x-31+62*p.gather.ticks/gatherTime(s),top]],'#ffe18d',5)
  }
  if(o.kind==='Hero'&&o.levelAt>s.tick-44){
   c.save();c.font='bold 15px Georgia';c.fillStyle='#ffe083';c.textAlign='center'
   c.shadowColor='#10252a';c.shadowBlur=4
   c.fillText(uiText('Level')+' '+heroRank(o,s)+'  ✦',x,y-1.55*T-(s.tick-o.levelAt)*.5);c.restore()
  }
  if(o.kind=='Hero'&&(room||o.displayName||s.players.length>1)){
   c.font='bold 13px sans-serif';c.textAlign='center';c.fillStyle=moonlight>.5?'#ecfaff':'#163b3f';const label=(o.displayName||'P'+o.id)+(o===p?uiText(' · You'):'')
   c.save();c.lineWidth=3;c.strokeStyle='#0e232f';c.fillStyle=o===p?'#ffdb83':'#e3fbff'
   c.strokeText(label,x,y-T-8,142);c.fillText(label,x,y-T-8,142);c.restore()
  }
 }
 for(let {o,x,y} of targets){
  if((o===hover||selected.has(o.id))&&(o.helpers||isVillager(o)&&o.fix)){
   const label=uiText(isVillager(o)?(o.autoFix?'Auto repair':o.marching?'Moving':'Repairing'):'+'+o.helpers*25+'% speed')
   c.save();c.font='bold 12px sans-serif';c.textAlign='center'
   const width=c.measureText(label).width+14,top=y-T*size(o.kind)[1]-6
   c.fillStyle='#103d38';c.beginPath();c.roundRect(x-width/2,top-12,width,19,7);c.fill()
   c.fillStyle='#9bffd8';c.fillText(label,x,top+2);c.restore()
  }
  if(o.kind==='Snare'&&o.readyAt>s.tick){
   const elapsed=s.tick-o.triggered
   if(elapsed<14){
    const radius=T*defenseRadius.Snare*elapsed/14
    spellGround(c,x,y,radius,'#ba72ef',elapsed/14)
   }
   c.save();c.font='bold 13px sans-serif';c.textAlign='center'
   oval(c,x,y,14,12,'#282038');c.fillStyle='#ffe0ff';c.fillText(Math.ceil((o.readyAt-s.tick)/20)+'s',x,y+4);c.restore()
  }
  if(o.pulse&&s.tick-o.pulse<12)spellGround(c,x,y,(s.tick-o.pulse)*T/3,'#84f6ff',.4)
  if(o.slow>s.tick)oval(c,x,y,T*.45,T*.18,'#81efffaa')
  if(o.kind=='Chest'||o.yieldAt>s.tick-30&&o.yieldAt){
   c.font='bold 14px sans-serif';c.fillStyle=moonlight>.5?'#ecfaff':'#163b3e';c.textAlign='center'
   c.fillText(uiText(o.kind==='Mine'?(price([0,...o.lastOre])||'Storage full'):o.kind=='Chest'?(o.region!=null?(o.looted?'Click to restore':'✦ E · Treasure'):'E · Loot'):o.kind==='Outpost'?'+'+(o.lastYield??yields[o.lastGood])+' '+goods[o.lastGood]:'+'+(o.lastYield??output(o,s))+(o.kind==='Farm'?' food':' wood')),x,y-T*(o.kind=='Chest'&&o.region==null?1:1.5)-(o.helpers||o.repaired>s.tick-40?28:0))
  }
 }
 for(const {o,x,y} of targets){
  const m=o.motion
  if(m?.kind==='boulder')airborneStone(c,m,x,y,T,s.tick+subTick)
 }
 if(s.players.length>1)for(const hero of s.players){
  if(hero.hp||hero.offline||!(hero.back>s.tick))continue
  const x=camX+hero.x*T,y=camY+hero.y*T
  const progress=rescueProgress(hero)
  c.save()
  oval(c,x,y,17,17,'#482133')
  c.fillStyle='#ffac92'
  c.fillRect(x-9,y-3,18,6);c.fillRect(x-3,y-9,6,18)
  c.beginPath();c.arc(x,y,19,-Math.PI/2,Math.PI*(progress/50-.5))
  c.strokeStyle='#87ffce';c.lineWidth=4;c.stroke()
  c.font='bold 13px sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#241729'
  const caption='P'+hero.id+' · '+Math.ceil((hero.back-s.tick)/20)+'s'+(progress?' · '+progress+'%':'')
  c.strokeText(caption,x,y-26);c.fillStyle='#fff2c9';c.fillText(caption,x,y-26)
  c.restore()
 }
 for(const o of s.teamOrders||[])teamMark(c,o,camX+o.x*T,camY+o.y*T,9,'world')
 for(let ping of s.pings){
  c.save()
  c.font='bold 14px sans-serif';c.textAlign='center';c.fillStyle=ping.help?'#ffbd93':'#fff39e'
  c.strokeStyle='#102e34';c.lineWidth=4
  const label='P'+ping.id+(ping.help?' · '+uiText('Help!'):'')
  c.strokeText(label,camX+ping.x*T,camY+ping.y*T-34)
  c.fillText(label,camX+ping.x*T,camY+ping.y*T-34)
  c.restore()
  oval(c,camX+ping.x*T,camY+ping.y*T,T*(.5+.18*Math.sin(ms*.01)),T*.48,ping.help?'#ff704788':'#ffed7e55')
  c.strokeStyle='#fff39e';c.lineWidth=3;c.stroke()
 }
 for(let f of s.fx){
  if(!surveyed(s.sight,f))continue
  let x=camX+f.x*T,y=camY+(f.y-.3)*T
  c.save();c.globalAlpha=f.t/4
  if(f.fallen){
   const age=1-(f.t-subTick)/9
   c.globalAlpha=1-age
   for(let j=0;j<5;j++){
    const a=j*2*Math.PI/5,r=T*(reduceNature.matches?.2:.12+.36*age)
    oval(c,x+r*Math.cos(a),y+r*Math.sin(a)-(reduceNature.matches?0:age*T*.12),T*.065,T*.05,f.red?'#ffd595':'#91efef')
   }
  }else if(f.style||f.heal)combatEffect(c,f,x,y,camX+f.X*T,camY+(f.Y-.3)*T,T,subTick)
  else if(f.slash){
   let angle=Math.atan2(f.Y-f.y,f.X-f.x)
   c.beginPath();c.arc(x,y,T*.85,angle-1,angle+1);c.strokeStyle='#fff9ce';c.lineWidth=5;c.stroke()
  }else stroke(c,[[x,y],[camX+f.X*T,camY+(f.Y-.3)*T]],f.heal?'#6cffae':f.red?'#ff513a':'#fff5b1',3)
  c.restore()
 }
 drawBattleReadout(c,battleReadout,T,s.tick+subTick)
 swallows(c,camX,camY,T,ms,moonlight)
 drawWeather(c,w,h,ms)
 const warnings=[]
 for(const king of s.units)if(king.rockfall){
  c.save()
  for(const mark of king.marks){
   const x=camX+mark.x*T,y=camY+mark.y*T
   const progress=Math.min(1,Math.max(0,1-(king.rockfall-s.tick-subTick)/40))
   if(king.role==='artillery'||king.battery){
    const sx=camX+king.x*T,sy=camY+(king.y-.65)*T
    c.save()
    c.setLineDash([6,6])
    stroke(c,[[sx,sy],[x,y]],'#ffba698f',2)
    c.setLineDash([])
    // Anchor the gun warning inside the viewport even when the camera is zoomed in.
    const dx=sx-w/2,dy=sy-h/2
    const scale=Math.min(1,Math.max(1,w/2-76)/(Math.abs(dx)||1),Math.max(1,h/2-145)/(Math.abs(dy)||1))
    const ax=w/2+dx*scale,ay=h/2+dy*scale
    c.translate(ax,ay)
    c.rotate(Math.atan2(dy,dx))
    stroke(c,[[-5,-6],[3,0],[-5,6]],'#401c1b',7)
    stroke(c,[[-5,-6],[3,0],[-5,6]],'#ffcf78',3)
    c.rotate(-Math.atan2(dy,dx))
    if(mark===king.marks[0]){
     const group=warnings.find(v=>Math.abs(v.x-ax)<180&&Math.abs(v.y-ay)<23)
     if(group){group.count++;group.impact=Math.min(group.impact,king.rockfall)}
     else warnings.push({x:ax,y:ay,count:1,impact:king.rockfall})
    }
    c.restore()
    if(king.battery&&(king.captain||king.siege))batteryTarget(c,x,y,T,progress)
    const flight=Math.max(0,(progress-.4)/.6)
    if(flight){
     c.save()
     combatEffect(c,{style:'boulder',red:true,t:6-4*flight},camX+king.x*T,camY+(king.y-.65)*T,x,y,T)
     c.restore()
    }
   }else if(king.spell==='spider'){
    c.save();c.translate(x,y);c.scale(T,T)
    c.globalAlpha=.32+.58*progress
    enemyImpact(c,'web',0,reduceNature.matches?.6:progress)
    c.restore()
   }else if(progress>.65&&!reduceNature.matches){
    const fall=(progress-.65)/.35
    c.save()
    c.translate(x,y-6*T*(1-fall*fall))
    c.rotate(fall*2)
    c.scale(T*.44,T*.44)
    if(king.spell==='dragon'){
     for(let i=0;i<3;i++){
      c.rotate(2.094)
      oval(c,0,-.55,.46,1.3,'#ff682aab')
      oval(c,0,-.29,.24,.8,'#ffdc57')
     }
     oval(c,0,0,.53,.53,'#fff0af')
     c.restore()
     continue
    }
    c.shadowColor='#ff6735';c.shadowBlur=15
    c.beginPath();c.moveTo(-1,.2);c.lineTo(-.6,-.8);c.lineTo(.45,-1)
    c.lineTo(1,-.1);c.lineTo(.6,.85);c.lineTo(-.5,.9);c.closePath()
    c.fillStyle='#482f42';c.fill();c.strokeStyle='#ffae60';c.lineWidth=.08;c.stroke()
    c.beginPath();c.moveTo(-.6,-.8);c.lineTo(.4,-.95);c.lineTo(.18,-.2);c.lineTo(-.9,.1)
    c.fillStyle='#b67763';c.fill()
    c.restore()
   }
  }
  c.restore()
 }
 if(warnings.length){
  c.save();c.font='bold 12px sans-serif';c.textAlign='center'
  c.strokeStyle='#411e25';c.lineWidth=4;c.fillStyle='#ffe3ac'
  for(const {x,y,count,impact} of warnings){
   const text=uiText('Siege gunner')+(count>1?' ×'+count:'')+' · '+Math.ceil((impact-s.tick)/20)+'s'
   const left=c.measureText(text).width/2+5,center=Math.max(left,Math.min(w-left,x))
   c.strokeText(text,center,y-14);c.fillText(text,center,y-14)
  }
  c.restore()
 }
 if(marker?.end>ms){oval(c,camX+marker.x*T,camY+marker.y*T,T*.42,T*.23,'#ffea7788');c.strokeStyle='white';c.stroke()}
 let buildHint=''
 if(place&&tx!=null){
  const line=(place==='Wall'||place==='Road')?wallPlan(s,p,wallStart||mouse,mouse,place):null
  const error=line?line.error:placementError(s,p,place,mouse)
  const tiles=line?.tiles.length?line.tiles:[mouse]
  if(line)for(const tile of tiles)wallCells.add(cell(tile.x,tile.y))
  for(const tile of tiles){
   const x=camX+tile.x*T,y=camY+tile.y*T
   c.save();c.globalAlpha=.72;c.fillStyle=error?'#dd6550':'#c0ef98';c.fillRect(x-T/2,y-T/2,T,T)
   if(place==='Bridge'){
    const span=bridgeSite(s,tile.x,tile.y)
    if(span)drawBridge(c,span,camX,camY,T)
   }else if(place==='Road')oval(c,x,y,T*.43,T*.37,'#dbab69')
   else drawItem(c,{kind:plans.get(place)?.[0]||place,plan:place,lv:1},x,y,T,ms,false,{},place==='Wall'&&wallCells.has(cell(tile.x,tile.y-1)))
   c.globalAlpha=1;c.strokeStyle=error?'#ff7868':'#aaff84';c.lineWidth=2
   c.strokeRect(x-T/2,y-T/2,T,T)
   if(tile.error&&tiles.length>1){
    for(const d of [-1,1])stroke(c,[[x-T*.22,y+d*T*.22],[x+T*.22,y-d*T*.22]],'#ffbea2',4)
   }
   c.restore()
  }
  if(error)buildHint=error
  else if(place==='Bridge')buildHint='Wooden bridge · 30 Wood · 160 HP'
  else if(line)buildHint='Place '+place+' · '+tiles.length+' × '+costs[place][0]+' = '+line.wood+' Wood · '+(wallStart?'Release to build':'Drag for a line')+' · Shift to repeat'
  else if(place==='Watchtower')buildHint='Watchtower · 12 sight · '+s.build.filter(b=>b.kind==='Tower'&&dist(b,mouse)<=4).length+' towers gain +2 range'
  else if(place==='Workshop')buildHint='Workshop · Auto-repair within 5 tiles · 1 wood every 5s · Keeps 20 wood'
  else if(place==='Snare')buildHint='Snare · Triggers within 0.9 tiles · Slows nearby ground enemies for 3s'
  else if(place==='Outpost'){
   const nearby=s.nodes.filter(n=>revealed(s,n)&&dist(n,mouse)<=postRadius)
   buildHint='Outpost · '+(nearby.length?nearby.filter(n=>n.ready<=s.tick&&harvestAmount(s,n)>0).length+' of '+nearby.length+' resources ready':'No resources in range')+' · Heals allies within 4 tiles'
  }
 }
 let tip=$('tip')
 if(hover&&!drag&&!place&&!panel.open){
  let o=hover
  tip.innerHTML=o.visitor?worldEvents[o.visitor][0]+'<small>'+eventStatus(s.worldEvent)+' · K</small>':isSoldier(o)?'<span translate=no>'+soldierName(o)+'</span> · '+soldierRole(o)+'<small>'+ranks[rankOf(o)]+' · '+(o.xp||0)+' XP · '+o.hp+' / '+o.max+' HP · Lv '+o.lv+(o.woundedUntil>s.tick?' · Healers blocked · '+((o.woundedUntil-s.tick)/20).toFixed(1)+'s':wounded(o)?' · Wounded':'')+' · Q</small>':o.cargo?cargoPrice(o)+'<small>'+(o.kind==='Freight'?o.status+' · Escort cart':'Recover cargo')+'</small>':o.ore!=null?mineTypes[o.ore][0]+(o.faction?' · '+factions[o.faction][0]:'')+'<small>'+(o.kind==='Mine'?'Click to manage':claimLock(s,p,o)||'Claim mine')+'</small>':o.vault!=null?regions[o.vault].name+' vault<small>Approach within 4 tiles. Clear three chambers, destroy the entrance and hold E for relics.</small>':o.animal?wildlifeTip(o):o.region!=null?regions[o.region].name+' village<small>'+(o.looted?'Click to restore · 20 Wood · 10 Gold':'Hold E nearby to claim treasure')+'</small>':isVillager(o)?'Villager '+o.id+' · '+o.hp+' HP<small>'+villagerStatus(o)+' · L for jobs</small>':o.kind==='Wagon'?contracts[o.job].name+'<small>'+o.hp+' HP · Hold R to repair</small>':(o.beast||(o.captain&&warLeaders[o.command]?.[0])||enemyName(o)||o.plan|| (o.captain?'Banner captain':o.role?raidRoles[o.role]:o.kind=='King'?'Bear King':o.plan||o.kind||goods[o.k]))+'<small>'+(o.kind=='Camp'&&o.defenders?'Defeat all '+o.defenders+' defenders first':o.kind=='Chest'?'Hold E nearby to loot':o.k!=null?(villagers(s).some(u=>selected.has(u.id))?'Right-click to gather '+goods[o.k]:harvestAmount(s,o)?'Hold E for '+gatherTime(s)/20+'s · +'+harvestAmount(s,o):goods[o.k]+' storage full'):o.hp+' / '+o.max+' HP'+(s.build.includes(o)?(o.helpers?' · +'+o.helpers*25+'% speed':' · Click to manage'):isSoldier(o)?' · '+ranks[rankOf(o)]+' · '+(o.xp||0)+' XP · Lv '+o.lv+' · '+s.strength+'% strength':''))+'</small>'
  Object.assign(tip.style,{display:'block',left:Math.min(w-255,tx+16)+'px',top:Math.min(h-85,ty+14)+'px'})
 }else tip.style.display='none'
 world.style.cursor=hover?'pointer':'crosshair'
 if(ms-last>90){last=ms;hud(buildHint);if(panel.open)refreshGuidance()}
}
let last=-100
function hud(buildHint){
 soundtrack.update(s,p)
 let home=s.build[0]
 if(!s.over){campaignHud();updateDiplomacy();updateCouncil();updateTrade();updateGuild();updateEconomy();updateKingdom();updateVault();refreshArmy();updateConstruction()}
 const pickups=(p.pickups||[]).filter(o=>o.end>s.tick)
 const salvage=s.salvage?.until>s.tick?s.salvage:null
 const key=pickups.map(o=>o.end).join('-')+'|'+(salvage?.items.join(',')||'')
 if($('loot').dataset.key!==key){
  const loot=$('loot');loot.dataset.key=key;loot.replaceChildren()
  if(salvage){
   const drops=document.createElement('span')
   drops.textContent=salvage.items.map((n,i)=>n?'+'+n+' '+forgeMaterials[i]:'').filter(Boolean).join(' · ')+' · I'
   loot.append(drops)
  }
  goods.forEach((name,i)=>{
   let count=pickups.reduce((sum,o)=>sum+o.items[i],0)
   if(!count)return
   let item=document.createElement('span')
   item.append(icon(name),'+'+count+' '+name)
   loot.append(item)
  })
 }
 if(poses.size>400){let live=new Set([...s.units,...s.players,...(s.wildlife||[])].map(o=>o.kind+"-"+o.id));for(let key of poses.keys())if(!live.has(key))poses.delete(key)}
 if(panel.open)stats(s.build.find(b=>b.id==focus))
 if(s.over&&!panel.open||s.over&&!panel.dataset.end){
  panel.close();panel.dataset.end='1';show(s.completed?'Survival goal reached':'The keep has fallen','Day '+s.day+' · '+s.kills+' enemies defeated<br>'+s.build.filter(b=>b.kind==='Outpost').length+' outposts · '+s.cleared+' camps cleared · '+s.crowns+' kings defeated<p><button id=reset>New match</button></p>')
  $('reset').onclick=()=>token?send('Restart'):location.reload()
 }
 for(let i of selected)if(!s.units.some(u=>u.id==i))selected.delete(i)
 updateWeather()
 $('clockFace').innerHTML='<i>'+(s.night?'☾':'☀')+'</i>'+(s.night?'Night ':'Day ')+s.day+(s.rules?.limit?'/'+s.rules.limit:'')+' · '+Math.floor(s.left/60)+':'+String(s.left%60).padStart(2,'0')
 s.bag.forEach((v,i)=>$('bag').children[i].lastChild.nodeValue=v)
 updateSupply();updateRaid();updateTalents()
 $('party').textContent='Party '+s.players.length+'/'+partySize
 updateParty()
 updateHealthBar('hero',p)
 updateHealthBar('keep',s.over&&!s.completed?{hp:0,max:1500}:home)
 updateHero()
 $('Auto').classList.toggle('on',!!p.auto)
 updateForge()
 const mode=Number(!!p.gun),kit=weaponKit(p),weapon=kit[mode]
 const sword=$('Sword'),style=mode?'Ranged':'Melee'
 if(sword.dataset.weapon!==weapon||sword.querySelector('span').textContent!==uiText(weapon)){
  sword.dataset.weapon=weapon;sword.dataset.style=style
  sword.innerHTML=svg(kit[6+mode])+'<span>'+uiText(weapon)+'</span><kbd>F · '+uiText(style)+'</kbd>'
  sword.title=uiText(style+' · '+weapon+' → '+kit[1-mode])
 }
 $('hint').textContent=p.approach?p.work:buildHint?buildHint:place?'Place '+place+(landmarks.includes(place)?'':' · Shift for multiple')+' · Esc to cancel':p.gather?p.work:p.until>s.tick&&p.msg!='Protect the keep'?p.msg:selected.size?selected.size+' selected · Right-click to move · Q for orders':!s.started?'WASD to move · Drag to select troops · Click a building to manage':p.until>s.tick?p.msg:p.work|| (s.night?'Defend the keep!':s.nodes.some(n=>n.ready<=s.tick&&dist(n,p)<1.5&&harvestAmount(s,n)>0)?'Hold E to gather':'Click to attack · F to switch · B to build')
 $('Dash').querySelector('kbd').textContent=p.cool>s.tick?Math.ceil((p.cool-s.tick)/20)+'s':'C'
 $('Dash').disabled=p.cool>s.tick
 const notification=lastEnvoys&&performance.now()<envoyUntil&&!s.over?'Diplomacy · O · '+$('envoyBadge').textContent:''
 const notice=s.until>s.tick?s.event:notification
 $('notice').style.display=notice?'flex':'none'
 $('notice').textContent=notice||''
 if(!place&&p.hp&&!p.gather&&onShore(s,p))$('hint').textContent='Hold E to fish · Auto fills water · B to build a bridge'
 if(!place&&villagers(s).some(u=>selected.has(u.id))&&p.hp)$('hint').textContent='Right-click a resource to gather, a damaged building to repair, or ground to move · L for jobs'
 if(s.warTrial&&!s.started&&s.rules?.waves===0)$('hint').textContent=uiText('Kingdom growth · Move to start · 25s per day')
 else if(s.warTrial&&!s.started)$('hint').textContent='Practice session · No autosave · Intercept war wagons before dusk · M'
 if(room&&!s.started&&realms[s.realm])$('hint').textContent=realms[s.realm].join(' · ')+' · K'
 if(!place&&s.cart&&!s.started)$('hint').textContent='Move to begin · M to find the wagon · Follow the gold route'
 if(!place&&hover?.animal&&p.hp&&!(p.until>s.tick&&p.msg!=='Protect the keep'))$('hint').textContent=hover.kind==='Hen'?'Click nearby hens for eggs · 2 food':'Click to hunt · '+animalFood[hover.kind]+' food · Range '+animalRange(p,hover)
 if(s.siegeTrial&&!s.started)$('hint').textContent=(s.trialArmy?s.trialArmy+' × '+uiText('Lv 7')+' · ':'')+uiText('Night {day} practice · Move to start · G during siege warnings').replace('{day}',s.day)
 if(!place&&nightStart&&!s.started)$('hint').textContent='Night preview · Move to start the first wave'
 const boss=s.units.find(o=>o.kind==='Guardian'&&!o.roaming&&revealed(s,o)&&dist(p,o)<12)||s.units.find(o=>o.kind=='King'&&revealed(s,o))
 if(s.keepTrial&&!place&&s.tick<180)$('hint').textContent='Click the Keep to upgrade · B for building groups · Watch the south gate'
 if(s.hunt&&!s.started)$('hint').textContent='Wild Hunt · Move to begin · Dodge the colored circles'
 if(p.chilled>s.tick&&!place)$('hint').textContent='Chilled · Movement −45% · '+((p.chilled-s.tick)/20).toFixed(1)+'s'
 if(s.bossPractice&&!s.started)$('hint').textContent='Bear King practice · Move to begin · C to dash'
 const goal=boss||visibleLoot().sort((a,b)=>dist(p,a)-dist(p,b))[0]||s.chests.find(o=>revealed(s,o))||s.camps.filter(o=>!peaceful(o)&&revealed(s,o)).sort((a,b)=>dist(p,a)-dist(p,b))[0]
 let k=goal?.boss?'King':goal?.kind||'Keep'
 if($('quest').dataset.kind!==k){
  $('quest').dataset.kind=k
  $('quest').replaceChildren(icon(k),document.createElement('span'))
 }
 const action=boss?.eggUntil?'egg':boss?.motion?.kind
 const signature=bossSpecials[boss?.cast?.signature]
 const langIndex=document.documentElement.lang==='vi'?2:0
 const phase=boss&&(signature?signature[langIndex]:action?lordMoves[action][0]:boss.lord&&lordSkillNames[boss.cast?.spell]?lordSkillNames[boss.cast.spell]:boss.cast?.spell==='barrage'?(boss.cast.tactic==='intercept'?'Intercept · Change direction!':boss.cast.tactic==='disrupt'?'Tower strike · 4s shutdown':boss.cast.repeat?'Second strike · Move troops now':'Spread troops · Leave marked ground'):boss.cast?.step?(boss.cast.step===3?'Final strike!':'Follow-up strike!'):boss.cast?'Dodge the spell!':boss.rockfall?(boss.spell==='spider'?'Webs · Move!':boss.spell==='dragon'?'Fire · Move!':'Rockfall · Move!'):boss.exposedUntil>s.tick?'Exposed · 2× damage':boss.wind?'Slam · Dash!':(boss.legendary?'Legendary · ':'')+(boss.mod?boss.mod+' ':'')+bosses[boss.boss||'bear'][0])
 const deadline=boss&&(boss.eggUntil||boss.motion?.end||boss.cast?.end||boss.rockfall||boss.wind||boss.exposedUntil)
 const ward=boss?.ward
 const tactic=signature?signature[langIndex+1]:action?lordMoves[action][1]:boss?.cast?.repeat?'Troop healing blocked for 3s · Hero healing works':ward?(ward.first?(ward.first===p.id?'Ally must strike':'Strike now to break shield')+' · '+Math.max(0,(ward.until-s.tick)/20).toFixed(1)+'s':'Shield −60% · Two heroes must hit within 5s'):
  boss?.vulnerable>s.tick?'Double damage'+' · '+((boss.vulnerable-s.tick)/20).toFixed(1)+'s':
  boss?.cast?.step?({rimehart:'Sidestep the ice lane',caldera:'Move sideways past the fists',vesper:'Spread out and change direction',jadeback:'Move inward or outward'})[boss.boss]:
  boss?.siegeTier?'Army limit '+volleyRate(boss.siegeTier)+'% HP/s · Heroes bypass armor':
  boss?.party>1?'Heroes'+' ×'+boss.party+' · '+'Team strength'+' +'+boss.power+'% HP':''
 const timer=deadline>s.tick?' '+((deadline-s.tick)/20).toFixed(1)+'s':''
 $('quest').lastChild.innerHTML=goal?(goal.region!=null?'✦ '+regions[goal.region].name:goal===boss?phase+timer+(tactic?'<br><small>'+tactic+'</small>':'')+'<br><progress max="'+boss.max+'" value="'+boss.hp+'"></progress>':k=='Chest'?'Recover the cache':goal.vault!=null?'Explore the vault':'Raid a camp')+'<small>'+bearing(goal)+' · M for map</small>':'Explore the frontier<small>'+charted+'% charted · M</small>'
 if(!place&&goal&&goal.kind=='Chest'&&dist(p,goal)<1.6)$('hint').textContent=goal.region!=null?'Hold E to claim treasure · +30 XP':'Hold E to loot the team cache'
 const altar=s.shrines?.find(o=>o.found&&!o.active&&!o.cleared&&dist(o,p)<3)
 const animal=s.units.find(o=>o.roaming&&revealed(s,o)&&dist(o,p)<6)
 if(p.hp&&!place&&s.rules?.boss!==0){
  if(animal)$('hint').textContent=bosses[animal.boss][0]+' · '+(!p.gun&&dist(p,animal)>=1.35?'Move closer or press F for a ranged attack':'Click the animal or press Space to attack')
  else if(altar)$('hint').textContent=bosses[altar.boss][0]+' · Enter to challenge · +80 Gold · +30 Silver'
 }
 if(!selected.size&&!place&&hover&&p.hp&&!p.work){
  if(s.nodes.includes(hover))$('hint').textContent=dist(p,hover)<1.5?'Right-click to gather · E':'Right-click to move and gather'
  else if(s.build.includes(hover)&&hover.hp<hover.max)$('hint').textContent=dist(p,hover)<=2?'Right-click to repair · R':'Right-click to move and repair'
 }
 if(!tutorialMode&&!place&&p.hp){
  const clue=ruinHint()
  $('hint').classList.toggle('trialHint',!!clue)
  if(clue)$('hint').textContent=clue
 }
 const fallen=p.hp&&fallenNear(s,p,2)
 const repairLabel=$('Repair').querySelector('span')
 const repairAction=uiText(fallen?'Rescue':'Repair')
 if(repairLabel.textContent!==repairAction)repairLabel.textContent=repairAction
 if(fallen)$('hint').textContent='P'+fallen.id+' · '+(p.rescue?'Rescuing · '+rescueProgress(fallen)+'%':'Stand still and hold R for 2s')
 const down=!p.hp&&!s.over&&p.back>s.tick
 document.body.classList.toggle('heroDown',down)
 if(down){
  const progress=rescueProgress(p)
  $('hint').textContent='✚ '+uiText('Reviving in')+' '+Math.ceil((p.back-s.tick)/20)+'s'+(progress?' · '+uiText('Rescuing')+' '+progress+'%':'')
 }
 partyCompass()
 paintMap($('mini'))
 if(panel.open&&$('overview')){
  paintMap($('overview'),true)
  const active=s.worldEvent,mapEvent=$('mapEvent')
  if(mapEvent){
   mapEvent.hidden=!active
   if(active)mapEvent.textContent=[worldEvents[active.key][0],eventStatus(active),'K'].filter(Boolean).join(' · ')
  }
  if($('expedition'))$('expedition').textContent=s.journey?'◆ '+journeys[s.journey.index][1]+' · '+journeyProgress(s.journey):charted+'% charted · '+(s.treasures||[]).filter(o=>o.looted).length+'/4 treasures · '+s.vaults+'/4 vaults beyond 30 tiles'
  $('score').textContent=s.banners+' banners · '+s.build.filter(b=>b.kind==='Outpost').length+' outposts · '+s.cleared+' camps cleared · '+s.kills+' kills · '+s.crowns+' kings defeated'
 }
}
function ruinName(i){
 return heroCopy(['The silent orrery','The drowned bell','The ember crown'][i],['Thiên cầu câm lặng','Chuông dưới đáy hồ','Vương miện tro tàn'][i])
}
function ruinPrize(i){
 return heroCopy(['+12 silver','Repair every building by 5%','+3 shards per hero'][i],['+12 bạc','Sửa 5% máu mọi công trình','+3 mảnh mỗi anh hùng'][i])+' · '+heroCopy('each dawn','mỗi bình minh')
}
function ruinClue(r){
 return ruinName(r.type)+' · '+uiText(raidSides[r.side].name)+' · ~'+r.range+' '+heroCopy('tiles from Keep','ô từ thành chính')
}
function ruinJournal(){
 const v=heroCopy
 const rows=(s.sanctuaries||[]).filter(o=>o.found).map(o=>'<b>'+ruinName(o.type)+'</b><small>'+(o.cleared?'✓ '+ruinPrize(o.type):uiText(bearing(o)))+'</small>')
 for(const r of s.rumors||[])if(!s.sanctuaries.some(o=>o.found&&o.type===r.type))rows.push('<small>◇ '+ruinClue(r)+'</small>')
 return '<b>'+v('Lost sanctuaries','Thánh địa thất lạc')+' · '+(s.sanctuaries||[]).filter(o=>o.cleared).length+'/3</b>'+
  '<small>'+v('Regional treasure holds clues. Follow whispers into the mist. Enter at the altar to risk a trial. Leave the boundary to retreat.','Rương vùng đất chứa manh mối. Lần theo tiếng vọng. Nhấn Enter tại tế đàn để thử thách. Ra khỏi vòng để rút lui.')+'</small>'+
  rows.join('')+'<small>'+v('Each victory grants 90 XP to the team. Survivors inside receive a mythical item and 12 shards, or 36 shards if full.','Mỗi chiến thắng cho đội 90 KN. Người sống trong vòng nhận 1 gia bảo thần thoại và 12 mảnh, hoặc 36 mảnh nếu đầy túi.')+'</small>'
}
function ruinHint(){
 const v=heroCopy,o=s.sanctuaries?.find(o=>o.found&&dist(p,o)<7.1&&(!o.cleared||o.won>s.tick))
 if(!o){
  if(p.clueUntil>s.tick&&s.rumors?.length)return ruinClue(s.rumors.at(-1))+' · M'
  if(p.whisper!=null)return v('A whisper in the mist','Tiếng vọng trong sương')+'  '+['→','↘','↓','↙','←','↖','↑','↗'][p.whisper]
  return ''
 }
 const r=o.run
 if(o.cleared)return '✓ '+ruinName(o.type)+' · '+ruinPrize(o.type)
 if(o.failed>s.tick)return v('Trial failed · Retry in ','Thất bại · Thử lại sau ')+Math.ceil((o.failed-s.tick)/20)+'s'
 if(!r){
  if(dist(p,o)>=2.1)return ruinName(o.type)+' · '+v('Approach the altar','Đến gần tế đàn')+' · '+uiText(bearing(o))
  return ruinName(o.type)+' · '+ruinPrize(o.type)+' · '+v('Enter · Lethal trial','Enter · Có thể tử trận')
 }
 const goal=[
  v('Step on symbols','Giẫm lên ký hiệu')+' '+r.order.map((i,n)=>n<r.step?'✓':['☀','☾','✦','◆'][i]).join(' → '),
  v('Everyone shelter on green','Cả đội vào ô xanh')+' · '+(Math.max(0,r.next-s.tick)/20).toFixed(1)+'s',
  v('Touch green · Evade red echoes','Chạm ô xanh · Né bóng đỏ')
 ][o.type]
 return goal+' · '+r.step+'/4 · '+Math.ceil((r.end-s.tick)/20)+'s'
}
function bearing(o){
 let d=Math.round(dist(o,p))
 if(d<2)return 'Nearby'
 return d+' tiles '+['east','SE','south','SW','west','NW','north','NE'][(8+Math.round(Math.atan2(o.y-p.y,o.x-p.x)*4/Math.PI))%8]
}
function kingdomLocations(){
 return s.camps.filter(o=>o.faction&&revealed(s,o)).sort((a,b)=>a.id-b.id)
}
let trackedPlayer=null,acceptedCall=null
const playerTint=n=>n===id?'#ffda78':n===trackedPlayer?'#9aff88':'#86efff'
function toggleTrack(n){
 trackedPlayer=trackedPlayer===n?null:n
 panel.close()
}
function requestHelp(){
 if(p.hp&&room)send('Ping',{help:true,x1:Math.round(p.x),y1:Math.round(p.y)})
}
const signalColors=['#ff8c7a','#85cfff','#a7ed82','#ffd17c']
function springMark(c,site,i,x,y,r,detail){
 const active=site.charge===100,color=active?'#93ffb8':'#85efff'
 c.save();c.translate(x,y)
 oval(c,0,0,r,r,'#092937')
 c.strokeStyle=color;c.lineWidth=2
 c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()
 if(detail){
  if(site.charge){
   c.strokeStyle='#ffdb72';c.lineWidth=4
   c.beginPath();c.arc(0,0,r+3,-Math.PI/2,Math.PI*(site.charge/50-.5));c.stroke()
  }
  c.fillStyle=color;c.font='bold 13px sans-serif';c.textAlign='center'
  c.fillText('AB'[i]+(active?'✓':''),0,5)
 }
 c.restore()
}
function teamMark(c,o,x,y,scale,detail){
 const color=signalColors[teamSignals.indexOf(o.signal)]||'#ffe196'
 c.save();c.translate(x,y)
 c.strokeStyle='#11282e';c.lineWidth=3
 c.fillStyle=color
 c.beginPath();c.moveTo(0,scale);c.lineTo(-scale,0);c.lineTo(0,-scale);c.lineTo(scale,0);c.closePath();c.fill();c.stroke()
 if(detail){
  c.textAlign='center';c.font='bold 12px sans-serif';c.lineWidth=4
  const caption='P'+o.id+' · '+uiText(o.signal)
  const cx=detail==='map'?Math.max(65-x,Math.min(c.canvas.width-65-x,0)):0
  const cy=y<32?26:-17
  c.strokeText(caption,cx,cy);c.fillText(caption,cx,cy)
 }
 c.restore()
}
function updateOrders(){
 const list=$('teamOrders')
 if(!list)return
 const role=$('teamRole')
 if(role.value!==(p.teamRole||teamRoles[0]))role.value=p.teamRole||teamRoles[0]
 const orders=s.teamOrders||[]
 const key=JSON.stringify(orders)
 if(list.dataset.key!==key){
  list.dataset.key=key
  list.replaceChildren(...orders.map(o=>{
   const row=document.createElement('button')
   const mine=o.id===id,joined=o.responders.includes(id)
   row.style.borderLeft='4px solid '+signalColors[teamSignals.indexOf(o.signal)]
   const who=o.responders.map(n=>'P'+n).join(', ')
   const label=document.createElement('span')
   label.textContent='P'+o.id+' · '+uiText(o.signal)+(who?' · ✓ '+who:'')
   const status=document.createElement('span')
   const action=document.createElement('strong')
   action.textContent=uiText(mine?'Cancel order':joined?'Leave order':'On my way')
   row.append(label,status,action)
   row.onclick=()=>send(mine?'CancelOrder':'AnswerOrder',{serial:o.serial,join:!joined})
   return row
  }))
 }
 orders.forEach((o,i)=>{
  const text=uiText(bearing(o))+' · '+Math.ceil((o.end-s.tick)/20)+'s'
  const el=list.children[i].children[1]
  if(el.textContent!==text)el.textContent=text
 })
 const report=$('shiftReport')
 report.hidden=!s.lastShift
 if(s.lastShift&&report.dataset.day!==String(s.lastShift.day)){
  report.dataset.day=s.lastShift.day
  report.querySelector('summary').textContent=uiText('Hero contributions')+' · '+uiText('Day')+' '+s.lastShift.day+(s.lastShift.defenseSilver?' · +10 '+uiText('Silver'):'')
  const table=report.querySelector('table')
  table.innerHTML='<tr><th></th><th>Eliminations</th><th>Gathered</th><th>HP repaired</th><th>Rescues</th></tr>'
  for(const r of s.lastShift.rows){
   const row=table.insertRow()
   for(const v of ['P'+r.id,r.kills||0,r.resources||0,r.repairs||0,r.rescues||0])row.insertCell().textContent=v
  }
 }
}
function rescueProgress(hero){
 let ticks=0
 for(const u of s.players)if(u.rescue?.id===hero.id)ticks=Math.max(ticks,u.rescue.ticks)
 return Math.floor(ticks*100/rescueTicks)
}
function partyCompass(){
 const fallen=p.hp&&fallenNear(s,p)
 const member=s.players.find(o=>o.id===trackedPlayer&&!o.offline)
 if(!member)trackedPlayer=null
 const call=s.pings.find(o=>o.help&&o.id!==id&&acceptedCall!==o.id+":"+o.end&&s.players.some(u=>u.id===o.id&&!u.offline))
 const orders=s.teamOrders||[]
 const order=orders.find(o=>o.responders.includes(id))||(!member&&orders.find(o=>o.id!==id))
 const hud=$('partyGuide')
 hud.hidden=!fallen&&!member&&!call&&!order
 if(hud.hidden)return
 const target=fallen||call||order||member
 const angle=Math.atan2(target.y-p.y,target.x-p.x)
 const arrow=dist(target,p)<2?'◎':'→↘↓↙←↖↑↗'[(8+Math.round(angle*4/Math.PI))%8]
 if(fallen){
  const text='✚ P'+fallen.id+' · '+uiText('Rescue')+' '+arrow+' '+uiText(bearing(fallen))+' · '+Math.ceil((fallen.back-s.tick)/20)+'s'
  if(hud.textContent!==text)hud.textContent=text
  hud.classList.add('urgent')
  hud.onclick=()=>{mapView();$('mapNav').querySelector('[data-page=mapTeam]')?.click()}
  return
 }
 if(!call&&order){
  const joined=order.responders.includes(id)
  const text=(joined?'✓ ':'')+'P'+order.id+' · '+uiText(order.signal)+' '+arrow+' '+uiText(bearing(order))+' · M'
  if(hud.textContent!==text)hud.textContent=text
  hud.classList.toggle('urgent',!joined)
  hud.onclick=()=>{mapView();$('mapNav').querySelector('[data-page=mapTeam]')?.click()}
  return
 }
 const msg=(call?uiText('Help!')+' ':'')+'P'+target.id+' '+arrow+' '+uiText(bearing(target))+' · '+(call?uiText('Track player'):'×')
 if(hud.textContent!==msg)hud.textContent=msg
 hud.classList.toggle('urgent',!!call)
 hud.onclick=()=>{
  if(call)acceptedCall=call.id+":"+call.end
  trackedPlayer=call?call.id:null
 }
}
function drawPartyMap(c,big,pos,w){
 if(!room&&s.players.length<2)return
 const list=$('mapPlayers')
 const online=s.players.filter(o=>!o.offline)
 if(big&&list){
  updateOrders()
  const key=JSON.stringify(s.players.map(o=>[o.id,!!o.offline,o.displayName,trackedPlayer]))
  if(list.dataset.key!==key){
   list.dataset.key=key
   list.replaceChildren(...s.players.map(o=>{
    const row=document.createElement('button')
    row.disabled=o.offline||o.id===id
    row.style.color=playerTint(o.id)
    row.onclick=()=>toggleTrack(o.id)
    row.translate=false
    return row
   }))
  }
  s.players.forEach((o,i)=>{
   const label='P'+o.id+' '+(o.displayName||uiText(heroClasses[o.profession].name))+(o.teamRole?' · '+uiText(o.teamRole):'')+' · '+
    (o.offline?uiText('Offline'):o.id===id?uiText('You'):(o.id===trackedPlayer?'✓ ':'')+uiText(bearing(o))+' · '+Math.ceil(100*o.hp/o.max)+'%')
   const row=list.children[i]
   if(row.textContent!==label)row.textContent=label
  })
 }
 const target=online.find(o=>o.id===trackedPlayer)
 c.save()
 if(target){
  c.setLineDash(big?[6,4]:[2,2])
  stroke(c,[[pos(p.x),pos(p.y)],[pos(target.x),pos(target.y)]],'#bcff91',big?2:1)
  c.setLineDash([])
 }
 const labels=[]
 c.textAlign='center';c.textBaseline='middle';c.font='bold 11px sans-serif'
 for(const o of online.sort((a,b)=>Number(a.id===trackedPlayer)-Number(b.id===trackedPlayer))){
  const x=pos(o.x),y=pos(o.y),color=playerTint(o.id)
  if(!o.hp&&o.back>s.tick){
   oval(c,x,y,big?9:5,big?9:5,'#af3147')
   const d=big?6:3
   c.fillStyle='#fff';c.fillRect(x-d,y-1,2*d,2);c.fillRect(x-1,y-d,2,2*d)
   if(!big)continue
  }
  const r=big?5:o===target?4:3
  if(o.hp){oval(c,x,y,r,r,color);c.strokeStyle='#102e34';c.lineWidth=1.5;c.stroke()}
  if(!big)continue
  // Offset overlapping labels while keeping a leader to the exact tile.
  let a=x,b=y
  for(let j=0;j<64;j++){
   const angle=j*2.4,d=20+10*Math.sqrt(j)
   a=Math.min(w-16,Math.max(16,x+Math.cos(angle)*d))
   b=Math.min(w-11,Math.max(11,y+Math.sin(angle)*d))
   if(!labels.some(q=>Math.abs(a-q.a)<32&&Math.abs(b-q.b)<21))break
  }
  labels.push({a,b,color,n:o.id})
  stroke(c,[[x,y],[a,b]],color,1.5)
 }
 for(const {a,b,color,n} of labels){
  c.fillStyle='#0b3037';c.beginPath();c.roundRect(a-15,b-9,30,18,7);c.fill()
  c.strokeStyle=color;c.stroke();c.fillStyle=color;c.fillText('P'+n,a,b+1)
 }
 c.restore()
}
function paintMap(el,big=false){
 const c=el.getContext('2d'),w=el.width,z=w/mapSpan
 c.fillStyle='#295e53';c.fillRect(0,0,w,w)
 prepareLandscape(s)
 c.drawImage(moonlight>.5?moonTerrain:terrain,-2*z,-2*z,z*terrainSpan,z*terrainSpan)
 for(const b of [...landscape(s).bridges,...s.crossings])drawBridge(c,b,w/2,w/2,z,true)
 drawRoads(c,w/2,w/2,z)
 fog(c,w/2,w/2,z)
 if(big)for(const [i,d] of raidSides.entries()){
  const region=regions[i]
  c.save();c.textAlign='center';c.font='bold 13px Georgia'
  c.fillStyle=region.color;c.shadowBlur=5;c.shadowColor='#051729'
  c.fillText(uiText(region.name),w/2+d.x*z*24,w/2+d.y*z*28+4);c.restore()
 }
 if(raidVisible(s))for(const lane of (s.raid.push?.sides.map(side=>({side}))||raidLanes(s.raid))){
  const side=raidSides[lane.side],center={x:0,y:0}
  c.save();c.translate(w/2+center.x*z,w/2+center.y*z);c.rotate(Math.atan2(side.y,side.x))
  const gate=side.x?7:4,limit=gate+8
  const gradient=c.createLinearGradient(gate*z,0,limit*z,0)
  gradient.addColorStop(0,'#ff633366');gradient.addColorStop(1,lane===s.raid?'#b31446bd':'#ec7b17cc')
  c.fillStyle=gradient;c.fillRect(gate*z,-2*z,(limit-gate)*z,4*z)
  for(let n=gate+3;n<limit;n+=4){
   stroke(c,[[(n+1)*z,-1.15*z],[n*z,0],[(n+1)*z,1.15*z]],'#ffebaf',big?4:1.5)
  }
  c.restore()
 }
 const pos=n=>w/2+n*z
 if(big){
  c.save()
  for(const city of s.camps){
   if(!city.faction||!revealed(s,city))continue
   const color=city.allied?'#6afad1':courts[city.faction].color
   const x=pos(city.x),y=pos(city.y),radius=(3+city.level)*z
   oval(c,x,y,radius,radius,color+'30')
   c.strokeStyle=color;c.lineWidth=1.5;c.stroke()
   c.setLineDash([4,4])
   const column=s.units.find(u=>u.war===city.id&&revealed(s,u))
   if(column)stroke(c,[[pos(column.x),pos(column.y)],[x,y]],'#ff8972',2)
   for(const mine of s.mines||[])if(mine.domain===city.id&&revealed(s,mine)){
    stroke(c,[[x,y],[pos(mine.x),pos(mine.y)]],color,2)
   }
   c.setLineDash([])
  }
  c.restore()
 }
 for(let o of [...(s.mines||[]),...s.nodes,...s.build,...s.units,...s.players,...s.camps,...s.chests,...visibleLoot(true)]){
  if(o.offline||o.ready>s.tick||!revealed(s,o))continue
  const x=pos(o.x),y=pos(o.y),special=['King','Camp','Chest'].includes(o.kind)
  if(o.kind==='Camp'&&o.faction){
   oval(c,x,y,big?14:4,big?14:4,o.allied?'#6afad1':o.peace?'#ffd580':'#f67f61')
   if(big)courtHall(c,o,x,y+8,10,0)
  }else if(peaceful(o)||o.aid){
   oval(c,x,y,big?4:2,big?4:2,o.peace?'#f5d38d':'#6afad1')
  }else if(o.ore!=null){
   const r=big?10:3
   oval(c,x,y,r,r,o.kind==='Mine'?'#0f7a64':'#432839')
   c.strokeStyle=o.faction?factions[o.faction][2]:o.ore===4?'#de92ff':o.ore%2?'#cff4ff':'#ffce46';c.lineWidth=2;c.stroke()
   if(big)mineArt(c,o,x,y+6,14)
  }else if(o.vault!=null){
   oval(c,x,y,big?11:4,big?11:4,'#582893');c.strokeStyle='#d8baff';c.lineWidth=2;c.stroke()
   if(big){c.save();c.textAlign='center';c.fillStyle='#fff';c.font='16px serif';c.fillText('✦',x,y+5);c.restore()}
  }else if(o.region!=null){
   oval(c,x,y,big?15:4,big?15:4,'#47362a');c.strokeStyle='#ffe479';c.lineWidth=2;c.stroke()
   if(big)sprite(c,o.looted?'Lodge':'Chest',x-14,y-14,28,28)
  }else if(big&&defenseKinds.includes(o.kind)){
   sprite(c,o.kind,x-10,y-10,20,20)
  }else if(o.kind==='Outpost'){
   oval(c,x,y,big?15:4,big?15:4,'#16464d');c.strokeStyle='#78ffe5';c.lineWidth=2;c.stroke()
   if(big)sprite(c,'Outpost',x-14,y-14,28,28)
  }else if(big&&(special||o.kind=='Keep'||o.kind=='Hero'||o.k!=null)){
   let d=special||o.kind=='Keep'?42:o.kind=='Hero'?25:13
   if(o==p)oval(c,x,y,14,14,'#fff')
   if(o.kind!=='Hero'||!heroSprite(c,o.profession,0,x-d/2,y-d/2,d,d))
    sprite(c,o.kind||goods[o.k],x-d/2,y-d/2,d,d)
  }else{
   let n=(special?8:o.kind=='Hero'?5:o.enemy?4:o.kind?3:1)*(big?2:1)
   c.fillStyle=o.kind=='Chest'?'#ffdf55':o.enemy?'#ff6959':o==p?'white':o.kind=='Hero'||(o.owner&&!o.period||isVillager(o))?'#75ecdd':o.kind?'#f7c672':'#73a465'
   if(special){c.fillStyle='#412738';c.fillRect(x-n/2-1,y-n/2-1,n+2,n+2);c.fillStyle=o.enemy?'#ff6959':'#ffdf55'}
   c.fillRect(x-n/2,y-n/2,n,n)
  }
 }
 if(s.journey?.index>=3){
  c.save();c.textAlign='center';c.textBaseline='middle';c.font=big?'bold 15px sans-serif':'bold 10px sans-serif'
  for(const o of s.journey.sites){
   const x=pos(o.x),y=pos(o.y),r=big?12:7
   oval(c,x,y,r,r,o.done?'#97b4ab':o.assigned===id?'#71fff1':'#ffdc79')
   c.fillStyle='#112b32';c.fillText(o.done?'✓':o.label,x,y)
  }
  c.restore()
 }else if(s.journey){
  const j=s.journey,o=j.sites[j.step],r=big?9:5
  c.save();c.translate(pos(o.x),pos(o.y));c.rotate(Math.PI/4)
  c.fillStyle='#ffdb60';c.strokeStyle='#452236';c.lineWidth=2
  c.fillRect(-r,-r,r*2,r*2);c.strokeRect(-r,-r,r*2,r*2);c.restore()
 }
 if(s.raid.orders&&!s.raid.leader)for(const o of s.units)if(o.hp&&o.role==='supply'){
  const x=pos(o.x),y=pos(o.y)
  c.save()
  if(big){
   c.setLineDash([4,4]);stroke(c,[[x,y],[pos(o.dest.x),pos(o.dest.y)]],'#ffcd93',2);c.setLineDash([])
   wagonArt(c,x,y,19,{color:'#b73936'},o.travel)
  }else{
   oval(c,x,y,5,5,'#a52931');c.strokeStyle='#ffe698';c.lineWidth=2;c.stroke()
  }
  if(s.raid.counter?.source===o.sourceCamp){
   c.font='bold '+(big?22:13)+'px sans-serif';c.textAlign='center'
   c.strokeStyle='#432122';c.lineWidth=3;c.fillStyle='#ffdc6e'
   c.strokeText('★',x,y-(big?19:6));c.fillText('★',x,y-(big?19:6))
  }
  c.restore()
 }
 if(s.raid.scout){
  const scout=s.units.find(u=>u.id===s.raid.scout&&u.hp)
  if(scout){
   const x=pos(scout.x),y=pos(scout.y)
   oval(c,x,y,big?10:5,big?10:5,'#98283c');c.strokeStyle='#ffe273';c.lineWidth=2;c.stroke()
   if(big){c.fillStyle='#fff';c.textAlign='center';c.fillText('!',x,y+4)}
  }
 }
 if(raidVisible(s)){
  const leader=s.units.find(o=>o.captain&&revealed(s,o))
  if(leader&&!s.raid.cleared){
   const x=pos(leader.x),y=pos(leader.y)
   oval(c,x,y,big?15:4,big?15:4,'#902246');c.strokeStyle='#ffe1ac';c.lineWidth=big?3:1.5;c.stroke()
   if(big)sprite(c,'Ogre',x-13,y-13,26,26)
  }
  for(const lane of raidLanes(s.raid)){
   const dest=rallyPoint(lane)
   oval(c,pos(dest.x),pos(dest.y),big?7:2,big?7:2,lane===s.raid?'#86ffe1':'#ffba62');c.strokeStyle='#134749';c.stroke()
  }
 }
 for(const o of [...s.freight,...s.crates]){
  const x=pos(o.x),y=pos(o.y)
  if(big&&o.route?.length)stroke(c,[o,...o.route].map(n=>[pos(n.x),pos(n.y)]),'#85f1cc',2)
  oval(c,x,y,big?12:4,big?12:4,o.kind==='Cargo'||o.status==='Under attack'?'#ed6847':'#268175')
  if(big&&o.kind==='Freight')wagonArt(c,x,y+6,13,{color:'#228d84'})
  else if(big)sprite(c,'Chest',x-9,y-9,18,18)
 }
 for(const o of s.sanctuaries||[])if(o.found){
  const x=pos(o.x),y=pos(o.y),r=big?10:5
  oval(c,x,y,r,r,'#191934')
  c.fillStyle=o.cleared?'#99efb7':'#ffdf84';c.textAlign='center';c.font='bold '+r*1.5+'px Georgia'
  c.fillText(o.cleared?'✓':'◆',x,y+r*.5)
 }
 for(const site of s.lairs||[])if(site.found&&!site.cleared)shrineArt(c,pos(site.x),pos(site.y),big?16:6,site,0)
 for(const site of s.shrines||[])if(site.found&&!site.cleared)shrineArt(c,pos(site.x),pos(site.y),big?12:5,site,0)
 const encounter=s.worldEvent?.done?null:s.worldEvent,visitor=encounter?.wagon
 if(visitor){
  const x=pos(visitor.x),y=pos(visitor.y)
  if(big)stroke(c,[visitor,...visitor.route].map(o=>[pos(o.x),pos(o.y)]),'#ffefae',2)
  oval(c,x,y,big?14:4,big?14:4,'#ffe093')
  if(big)wagonArt(c,x,y+7,16,{color:visitorColor(visitor)},visitor.travel)
 }
 for(const start of eventApproaches(encounter)){
  const x=pos(start.x),y=pos(start.y),color='#ff795e'
  c.save();c.setLineDash([4,4])
  stroke(c,[[x,y],[pos(start.x*.45),pos(start.y*.45)]],color,2);c.restore()
  oval(c,x,y,big?13:4,big?13:4,color)
  if(big)sprite(c,'Ogre',x-12,y-12,24,24)
 }
 for(const m of encounter?.marks||[])oval(c,pos(m.x),pos(m.y),2*z,2*z,'#ff5338aa')
 for(const u of s.units)if(u.encounter&&u.hp&&revealed(s,u)){
  oval(c,pos(u.x),pos(u.y),big?10:4,big?10:4,u.legendary?'#ffd362':'#ff604d')
  if(big)sprite(c,u.kind,pos(u.x)-10,pos(u.y)-10,20,20)
 }
 if(s.cart){
  const x=pos(s.cart.x),y=pos(s.cart.y)
  c.save();c.setLineDash([z,z*.45])
  stroke(c,[s.cart,...s.cart.route].map(n=>[pos(n.x),pos(n.y)]),'#ffdf70',big?4:2)
  c.restore()
  oval(c,x,y,big?19:5,big?19:5,'#193c36');c.strokeStyle='#ffdf70';c.lineWidth=2;c.stroke()
  if(big)wagonArt(c,x,y+8,20,contracts[s.cart.job])
 }
 if(marker?.end>performance.now()){
  oval(c,pos(marker.x),pos(marker.y),z,z,'#fff8a566')
  c.strokeStyle='#fff7b6';c.lineWidth=2;c.stroke()
 }
 if(big){
  const list=kingdomLocations(),root=$('kingdomList')
  const rows=list.map((o,i)=>{
   const x=pos(o.x),y=pos(o.y),tone=o.allied?'#6afad1':o.peace?'#ffd580':'#ff9277'
   c.save()
   const a=Math.max(11,Math.min(w-11,x)),b=y<30?y+20:y-20
   oval(c,a,b,10,10,'#152f36');c.strokeStyle=tone;c.lineWidth=2;c.stroke()
   c.textAlign='center';c.font='bold 13px sans-serif';c.fillStyle=tone;c.fillText(i+1,a,b+4)
   c.restore()
   return '<div style="color:'+tone+'">'+(i+1)+' · '+uiText(courts[o.faction].name)+' · '+uiText(relation(o))+'<small>'+uiText(bearing(o))+'</small></div>'
  }).join('')
  if(root&&root.dataset.rows!==rows){root.innerHTML=rows;root.dataset.rows=rows}
 }
 for(let ping of s.pings){
  let r=Math.max(big?9:4,z*(1.4+.35*Math.sin(s.tick*.4)))
  oval(c,pos(ping.x),pos(ping.y),r,r,ping.help?'#ff6745bb':'#ffef8277');c.lineWidth=2;c.strokeStyle='#fff';c.stroke()
  if(big){
   c.save();c.textAlign='center';c.font='bold 12px sans-serif';c.fillStyle='#fff';c.strokeStyle='#102e34';c.lineWidth=4
   const label=(ping.help?uiText('Help!')+' ':'⚑ ')+'P'+ping.id
   const x=Math.max(42,Math.min(w-42,pos(ping.x))),y=pos(ping.y)<35?pos(ping.y)+26:pos(ping.y)-18
   c.strokeText(label,x,y);c.fillText(label,x,y);c.restore()
  }
 }
 for(const u of s.units)if((u.battery||u.role==='artillery')&&u.rockfall&&u.marks?.length){
  c.save()
  const x=pos(u.x),y=pos(u.y),m=u.marks[0]
  stroke(c,[[x,y],[pos(m.x),pos(m.y)]],'#ff7847',big?3:2)
  oval(c,x,y,big?8:4,big?8:4,'#ed4529');c.strokeStyle='#fff3b3';c.lineWidth=2;c.stroke()
  c.restore()
 }
 drawPartyMap(c,big,pos,w)
 encounter?.springs?.forEach((site,i)=>springMark(c,site,i,pos(site.x),pos(site.y),big?13:4,big))
 for(const o of s.teamOrders||[])teamMark(c,o,pos(o.x),pos(o.y),big?8:4,big?'map':'')
}
function mapView(){
 show((surroundings[s.setting]||'Frontier map')+' · '+s.width+' × '+s.width,`<div id=score></div><div id=strategy>
  <canvas width=552 height=552 id=overview></canvas>
  <aside>
   <nav id=mapNav><button data-page=battle>Defense</button>${room?'<button data-page=mapTeam>Team</button>':''}<button data-page=realms>Kingdoms</button><button data-page=guide>Guide</button></nav>
   <div id=mapPages>
   <div id=mapTeam hidden>${room?`<b>Team orders</b>
   <div id=orderModes>${teamSignals.map((name,i)=>'<button type=button aria-pressed=false style="--signal:'+signalColors[i]+'">'+name+'</button>').join('')}</div>
   <small>Choose an order, then click the map. Lasts 45 seconds.</small>
   <div id=teamOrders></div>
   <label id=roleLabel>My role<select id=teamRole>${teamRoles.map(name=>'<option value="'+name+'">'+name+'</option>').join('')}</select></label>
   <div id=mapPlayers></div><button id=callHelp>Call for help · 5</button>
   <details><summary>Fallen Heroes</summary><small>Stand within 2 tiles and hold R for 2s. Moving or taking damage interrupts rescue. Heroes return at half health or respawn at the keep after 8s.</small><small>At night, hit the same enemy with a teammate within 4s and 10 tiles of the keep. Earn 10 silver at dawn once per night.</small></details>
   <details id=shiftReport hidden><summary></summary><table></table></details>`:''}</div>
   <div id=realms hidden><b>Living kingdoms</b><div id=kingdomList></div><small>Explore to reveal capitals on the map.</small><button id=mapDiplomacy>Diplomacy · O</button></div>
   <div id=battle><b id=raidTitle></b><button id=rally hidden></button><button id=flank hidden></button><button id=third hidden></button><button id=ambush hidden></button><b id=mapEvent hidden></b><div id=raidInfo></div>
  ${partyCount(s)>1?'<small>Night 3 onward · Split up to defend exposed gates. Watch for a six-second flank warning.</small>':''}
   </div><div id=guide hidden>
  ${ruinJournal()}
  ${s.rules?.boss===0?'':'<small>Explore to discover ancient shrines.</small>'}
  <details id=lordGuide><summary>Wild Lords</summary></details>
  <details id=wildGuide><summary>Regional enemies</summary></details>
  Teal marks allies. Red dashed lines show warbands approaching a capital.
  <b>Map orders</b>Click to ping for 7s. Right-click to move ${selected.size?selected.size+' selected troops':'all team troops'}. Teal rings mark outposts.
  <b id=expedition></b>Hold E for treasure and 30 XP. Click the village afterward to restore an outpost. Dim ground is explored.
  <small>Hold E on the bank to fish. Auto fills water. Build bridges with B for 30 wood.</small>
  <small>+1 yield · North silver, east gold, south water, west wood.</small>
  <small>Press K for boss tactics and council votes. Dodge marked areas with C and strike exposed bosses for double damage.</small></div></div></aside>
 </div>`)
 let mode=-1
 function selectMode(index){
  mode=index
  $('overview').style.cursor=index<0?'':'crosshair'
  $('orderModes')?.querySelectorAll('button').forEach((button,i)=>button.setAttribute('aria-pressed',String(i===mode)))
 }
 if(room){
  $('orderModes').querySelectorAll('button').forEach((button,i)=>button.onclick=()=>selectMode(i===mode?-1:i))
  $('teamRole').onchange=e=>send('TeamRole',{role:e.target.value})
  updateOrders()
 }
 const tabs=$('mapNav').querySelectorAll('button')
 for(const tab of tabs)tab.onclick=()=>{
  selectMode(-1)
  for(const other of tabs){
   other.setAttribute('aria-pressed',String(other===tab))
   $(other.dataset.page).hidden=other!==tab
  }
  $('mapPages').scrollTop=0
 }
 tabs[0].click()
 if($('callHelp'))$('callHelp').onclick=()=>{requestHelp();panel.close()}
 $('mapDiplomacy').onclick=()=>{panel.close();openDiplomacy()}
 const lords=$('lordGuide')
 lords.hidden=s.rules?.boss===0
 lords.open=false
 lords.insertAdjacentHTML('beforeend','<p>Click a Wild Lord or press Space in range to attack.</p>')
 wildLords.forEach((key,index)=>{
  const site=s.lairs?.find(o=>o.index===index&&o.found)
  const [name,hint,tint]=bosses[key],row=document.createElement('div')
  const portrait=document.createElement('canvas')
  portrait.width=portrait.height=112
  const ctx=portrait.getContext('2d')
  ctx.translate(56,94);ctx.scale(82,82)
  paintWhenReady(familyFigures,ctx,()=>drawFigure(ctx,familyFigures,index*4,1))
  const status=site?.cleared?'✓ Defeated':site?bearing(site):'?'
  row.innerHTML='<span><strong style="color:'+tint+'">'+name+'</strong> · '+status+'<br>'+habitats[index]+'<br>'+hint+'<br>✦ '+blessings[crownGifts[key]][0]+(site?.cleared?' ✓':' +'+Math.min(5,Math.max(0,blessingCap(crownGifts[key])-boon(s,crownGifts[key])))+'%')+'</span>'
  if(site){
   const details=document.createElement('small')
   details.textContent=lordGuideMoves[key].map(kind=>lordMoves[kind].map(text=>uiText(text)).join(' · ')).join(' / ')+
    ' ✦ '+uiText(lordGear[key][0])+' · '+uiText('Craft at the keep for 12 shards')
   row.firstChild.append(document.createElement('br'),details)
  }
  row.prepend(portrait);lords.append(row)
 })
 lords.insertAdjacentHTML('beforeend','<p>+300 XP · Within 12 tiles: mythical heirloom and 12 shards. Full pack: 36 shards instead.</p>')
 const guide=$('wildGuide')
 raidSides.forEach((side,i)=>{
  const site=s.shrines?.find(o=>(o.side??o.index)===i&&o.found)
  {
   const title=document.createElement('b')
   title.textContent=side.name+' · '+regions[i].name+(site?' · '+bosses[site.boss][0]+(site.cleared?' · Defeated':''):'')
   guide.append(title)
  }
  for(const species of [2*i,2*i+1,8+i]){
   const [name,hint]=wildKinds[species]
   const row=document.createElement('div'),image=document.createElement('canvas')
   image.width=image.height=100
   const ctx=image.getContext('2d')
   ctx.translate(50,84);ctx.scale(60,60)
   paintWhenReady(frontierFigures,ctx,()=>wildernessArt(ctx,{species},0,false))
   const text=document.createElement('span')
   text.innerHTML='<strong>'+name+'</strong><br>'+hint
   row.append(image,text);guide.append(row)
  }
 })
 $('rally').onclick=()=>{panel.close();rally(false,s.raid.push?'push':'')}
 $('flank').onclick=()=>{panel.close();rally(true)}
 for(const front of ['third','ambush'])$(front).onclick=()=>{panel.close();rally(false,front)}
 updateRaid()
 function mapOrder(e){
  e.preventDefault()
  const r=e.target.getBoundingClientRect(),coord=n=>Math.max(-edge,Math.min(edge,Math.round((n-.5)*mapSpan)))
  const x1=coord((e.clientX-r.left)/r.width),y1=coord((e.clientY-r.top)/r.height)
  if(mode>=0){
   if(e.type==='click')send('TeamOrder',{signal:teamSignals[mode],x1,y1})
   selectMode(-1)
   return
  }
  if(e.type==='click')send('Ping',{x1,y1})
  else{
   const ids=selected.size?[...selected]:teamSoldiers().map(o=>o.id)
   if(!ids.length||!p.hp)return
   send('Move',{x1,y1,ids})
   marker={x:x1,y:y1,end:performance.now()+1500}
  }
 }
 $('overview').onclick=$('overview').oncontextmenu=mapOrder
}
$('quest').onclick=$('map').onclick=mapView
setupCampaign()
setupLessons()
if(!tutorialMode&&(saveEnabled||room||params.get('caravan')==='1'))startFieldGuide()
requestAnimationFrame(draw)

// Locally rendered music and material-specific effects share the existing mixer.
function createSoundtrack(){
 let ctx,music,effects,noise,last=null
 const prefs={music:32,effects:55,muted:false}
 const key='pinewatch.audio'
 try{
  const stored=JSON.parse(localStorage.getItem(key))
  for(const k of ['music','effects'])if(Number.isFinite(stored?.[k]))prefs[k]=Math.max(0,Math.min(100,stored[k]))
  prefs.muted=stored?.muted===true
 }catch{}
 const apply=()=>{
  $('sound').textContent=prefs.muted?'♩×':'♫'
  $('sound').title=prefs.muted?'Sound settings · Muted':'Music and sound effects'
  if(!ctx)return
  for(const [name,bus] of [['music',music],['effects',effects]]){
   bus.gain.setTargetAtTime(prefs.muted?0:prefs[name]/100,ctx.currentTime,.025)
  }
 }
 function unlock(){
  if(!window.AudioContext||document.hidden)return
  if(!ctx){
   ctx=new AudioContext()
   const limiter=ctx.createDynamicsCompressor()
   limiter.connect(ctx.destination)
   music=ctx.createGain();effects=ctx.createGain()
   music.connect(limiter);effects.connect(limiter)
   noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
   const samples=noise.getChannelData(0)
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
   apply()
   loadTrack('meadow')
   loadTrack('nightfall')
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }
 for(const name of ['pointerdown','keydown'])addEventListener(name,unlock,true)
 document.addEventListener('visibilitychange',()=>{
  if(!ctx)return
  if(document.hidden)ctx.suspend().catch(()=>{})
  else unlock()
 })
 const tracks=new Map()
 async function loadTrack(name){
  try{
   const response=await fetch(name+'.mp3')
   if(!response.ok)throw Error('Missing '+name)
   const buffer=await ctx.decodeAudioData(await response.arrayBuffer())
   const source=ctx.createBufferSource(),gain=ctx.createGain()
   source.buffer=buffer;source.loop=true;gain.gain.value=0
   source.connect(gain);gain.connect(music)
   tracks.set(name,{source,gain})
   source.start()
   mixScore()
  }catch(error){console.warn('Music unavailable',error)}
 }
 let theme=''
 function mixScore(){
  if(!ctx)return
  theme=paused||s.over?'':s.night?'nightfall':'meadow'
  for(const [name,{gain}] of tracks){
   gain.gain.setTargetAtTime(name===theme?.78:0,ctx.currentTime,theme?.65:.09)
  }
  const label=$('trackName')
  if(label)label.textContent=theme?(tracks.has(theme)?(theme==='meadow'?'Meadow Road · Day':'Nightfall · Night'):'Loading music…'):'Music paused'
 }
 const cooldown=new Map()
 function cue(kind,volume=1){
  if(!kind||!ctx||ctx.state!=='running'||prefs.muted||!prefs.effects||document.hidden)return
  const now=ctx.currentTime
  if(now<(cooldown.get(kind)||0))return
  cooldown.set(kind,now+(kind==='repair'?.52:kind==='heal'?.65:.115))
  const pitch=.9+Math.random()*.2
  function layer(delay,duration,level,start,end,attack=.003,texture='noise',q=.8){
   const t=now+delay,env=ctx.createGain(),air=texture==='noise'
   const source=air?ctx.createBufferSource():ctx.createOscillator()
   let freq
   if(air){
    source.buffer=noise
    const filter=ctx.createBiquadFilter()
    filter.type='bandpass';filter.Q.value=q
    source.connect(filter);filter.connect(env);freq=filter.frequency
   }else{
    source.type=texture;source.connect(env);freq=source.frequency
   }
   freq.setValueAtTime(start*pitch,t)
   freq.exponentialRampToValueAtTime(end*pitch,t+duration)
   env.gain.setValueAtTime(0,t)
   env.gain.linearRampToValueAtTime(level*volume,t+attack)
   env.gain.exponentialRampToValueAtTime(.0001,t+duration)
   env.connect(effects)
   source.start(t,air?Math.random()*.25:0);source.stop(t+duration)
  }
  function thump(at,hz,force){
   layer(at,.23,force,hz,hz*.44,.002,'sine')
   layer(at,.14,force*.85,950,180)
  }
  function wood(at,force){
   thump(at,185,force)
   layer(at,.095,force*1.4,2450,680,.001)
   layer(at+.01,.13,force*.42,390,280,.002,'triangle')
   layer(at+.025,.2,force*.88,530,240,.006,'noise',3)
  }
  function spray(n,length,low,high,force){
   for(let i=0;i<n;i++){
    const hz=low+Math.random()*(high-low)
    layer(Math.random()*length,.045+Math.random()*.1,force,hz,hz*.65,.002,'noise',2)
   }
  }
  switch(kind){
   case 'stormBolt':case 'lightning':layer(0,.14,.16,1720,120,.002,'noise',2);layer(.025,.21,.09,880,170,.004,'triangle');break
   case 'click':layer(0,.065,.22,1150,470);break
   case 'Wood':case 'build':case 'repair':
    wood(0,.35);if(kind!=='repair')wood(.15,.24);break
   case 'upgrade':wood(0,.3);wood(.16,.3);thump(.37,115,.48);spray(9,.45,420,2400,.19);break
   case 'Gold':case 'Silver':
    thump(0,240,.18);spray(7,.2,2500,6800,.32)
    layer(.04,.15,.075,1870,1800,.001,'triangle');break
   case 'Food':layer(0,.35,.24,3500,970,.08);spray(12,.18,900,4800,.18);break
   case 'Water':case 'splash':
    layer(0,.48,.47,1600,330,.044);spray(10,.22,500,3800,.22)
    for(let i=0;i<5;i++)layer(i*.04,.08,.095,220+Math.random()*370,990,.004,'sine')
    break
   case 'heal':layer(0,.65,.28,450,1800,.18);layer(.06,.56,.19,1200,2700,.21);break
   case 'shot':layer(0,.16,.9,3300,310);thump(.008,147,.48);layer(.05,.57,.65,560,160);break
   case 'sunwave':case 'thorn':case 'radiance':case 'soulFire':case 'soulBolt':layer(0,.28,.22,510,1270,.02,'triangle');break
   case 'axeThrow':case 'knifeThrow':case 'cogThrow':case 'longbow':case 'arrow':
    layer(0,.1,.24,280,95,.001,'triangle');layer(0,.095,.34,2550,640)
    layer(.025,.25,.22,4200,830,.045);thump(.16,175,.12);break
   case 'dash':layer(0,.38,.48,1450,230,.09);break
   case 'cut':case 'thrust':case 'claw':
    layer(0,.24,.46,600,3700,.055);layer(.045,.23,.38,2350,320,.024)
    thump(.1,kind==='thrust'?200:143,.21)
    if(kind==='cut')layer(.1,.14,.29,5100,1900,.001,'noise',2)
    break
   case 'freeze':case 'frostWave':spray(14,.29,2100,7800,.27);layer(0,.62,.46,640,4900,.11);break
   case 'smash':thump(0,108,.56);layer(.01,.58,.78,440,110);spray(9,.21,360,1400,.26);break
   case 'hurt':thump(0,140,.36);layer(0,.22,.44,790,190);break
  }
 }
 function update(state,hero){
  if(!ctx||!hero||document.hidden)return
  if(theme!==(paused||state.over?'':state.night?'nightfall':'meadow'))mixScore()
  if(paused)return
  const now={tick:state.tick,forged:hero.forged,night:state.night,dash:hero.dash?.end,hurt:hero.hurt,pickup:hero.pickups?.at(-1)?.end,
   buildings:new Map(state.build.map(b=>[b.id,{lv:b.lv,kind:b.kind,repaired:b.repaired}]))}
  const prev=last;last=now
  if(!prev||now.tick<prev.tick||now.tick-prev.tick>12)return
  if(now.forged&&now.forged!==prev.forged)cue('upgrade')
  if(now.pickup&&now.pickup!==prev.pickup){
   const items=hero.pickups.at(-1).items
   cue(goods[items.findIndex(n=>n>0)]||'Gold')
  }
  for(const k of ['dash','hurt'])if(now[k]&&now[k]!==prev[k])cue(k)
  for(const [id,b] of now.buildings){
   const old=prev.buildings.get(id)
   if(!old||old.kind!==b.kind)cue('build')
   else if(old.lv<b.lv)cue('upgrade')
   else if(b.repaired&&old.repaired!==b.repaired)cue('repair')
  }
  for(const f of state.fx){
   const range=Math.hypot(hero.x-f.x,hero.y-f.y)
   if(f.t<=7-(now.tick-prev.tick)||range>10)continue
   cue(f.heal?'heal':f.style,1/(1+range*.19))
  }
 }
 $('sound').onclick=()=>{
  show('Sound settings','<div id="audioControls"><small id="trackName"></small><label>Music <input type="range" min="0" max="100" id="musicVolume"><output></output></label><label>Effects <input type="range" min="0" max="100" id="effectsVolume"><output></output></label><button id="muteAll"></button><button id="previewAudio">Test sound</button></div>')
  mixScore()
  const save=()=>{
   apply()
   $('muteAll').textContent=prefs.muted?'Unmute':'Mute all'
   try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}
  }
  for(const name of ['music','effects']){
   const slider=$(name+'Volume')
   slider.value=prefs[name];slider.nextElementSibling.textContent=slider.value+'%'
   slider.oninput=()=>{prefs[name]=+slider.value;slider.nextElementSibling.textContent=slider.value+'%';save()}
   if(name==='effects')slider.onchange=()=>cue('Wood')
  }
  $('muteAll').onclick=()=>{prefs.muted=!prefs.muted;save()}
  $('previewAudio').onclick=()=>cue('upgrade')
  save()
 }
 document.addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('#audioControls'))cue('click')},true)
 apply()
 return {update}
}
const soundtrack=createSoundtrack()
