const heroStarts=[
 [0,2],[-2,0],[2,0],[0,-2],[-3,2],[3,2],[-3,-2],[3,-2],
 [-5,2],[5,2],[-5,-2],[5,-2],[-2,3],[2,3],[-2,-3],[2,-3]
]
const teamRoles=['Flexible','Commander','Explorer','Engineer','Quartermaster']
const teamSignals=['Attack here','Defend here','Gather here','Build here']
const partySize=heroStarts.length
const playerName=value=>typeof value==='string'?Array.from(value.normalize('NFC').replace(/[\p{Cc}\p{Cf}<>]/gu,'').replace(/\s+/g,' ').trim()).slice(0,16).join(''):''
const goods=['Wood','Gold','Silver','Water','Food']
const villagePriorities={
 Balanced:[1,1,1,1,1],Construction:[3,1.6,1,1,1],Military:[1,2,1.6,1,3],
 Expansion:[1.5,2,3,1,1],Emergency:null
}
const yields=[9,5,3,5,5]
const stride=512
let edge=43,mapSpan=2*edge+4,terrainSpan=mapSpan+4
const regions=[
 {name:'Frostpine',color:'#bbdfea',k:2,loot:[0,10,12,0,0]},
 {name:'Amber Hills',color:'#edb254',k:1,loot:[0,45,2,0,0]},
 {name:'Reedwater',color:'#49bfa9',k:3,loot:[0,0,0,18,8]},
 {name:'Elderwood',color:'#6a9980',k:0,loot:[50,0,0,0,6]}
]
function regionAt({x,y}){
 if(Math.max(Math.abs(x),Math.abs(y))<19)return -1
 return Math.abs(x)>Math.abs(y)?(x>0?1:3):(y>0?2:0)
}
// Each pair follows the same compass order as the terrain and resource bonuses.
const wildKinds=[
 ['Glacier lynx','Ice trail · Step sideways.','#80eaff',4,22,16],
 ['Snow owl','Freezing rain · Leave the frost before it slows you.','#aed5ff',5,26,10],
 ['Ember scarab','Fire cross · Dodge diagonally.','#ff864c',4,28,18],
 ['Amber tortoise','Stone shockwave · Stay inside the hollow center or retreat.','#ffc45a',2.8,28,23],
 ['Bog toad','Poison pool · Three pulses. Keep moving.','#badd54',4.5,22,7],
 ['Marsh leech','Life drain · Dodge to deny healing.','#ff7597',3.6,22,16],
 ['Briar stag','Thorn volley · Move between the three trails.','#ffb479',4,26,15],
 ['Grove spirit','Healing bloom · Restores nearby enemies. Focus the caster.','#59f5ad',4,30,0],
 ["Rime bat","Twin frost bolts · Dodge sideways.","#98faff",5,23,14],
 ["Sun scorpion","Burning sting · Two pulses.","#ffad49",4,25,13],
 ["Tide crab","Pincer ring · Stay in the center.","#55efff",4,27,21],
 ["Thorn moth","Leeching petals · Dodge to prevent healing.","#e693ff",5,28,17]
]
// Indexed like wildKinds. Grove spirits use the existing heal effect.
const wildImpacts=['iceRake','hail','fireBurst','quake','venom','leech','briars',null,'twinIce','sting','pincer','petalDrain']
const guardianImpacts={aurora:'hail',sun:'fireBurst',tide:'tidal',bloom:'petalDrain',forge:'quake',storm:'lightning',eclipse:'voidCut',wyrm:'voidSpiral',nova:'starBurst'}
function wildSpell(f,target,t){
 const n=f.species,[,,,reach,delay]=wildKinds[n]
 const angle=Math.atan2(target.y-f.y,target.x-f.x)
 const marks=[]
 const spot=(x,y,radius,inner=0)=>marks.push({x,y,radius,inner})
 if(n===0||n===6){
  for(const offset of n===0?[0]:[-.55,0,.55]){
   for(let r=.6;r<=reach+.5;r+=.65)spot(f.x+Math.cos(angle+offset)*r,f.y+Math.sin(angle+offset)*r,n===0?.56:.43)
  }
 }else if(n===2){
  spot(target.x,target.y,.64)
  for(const d of [-1.48,-.74,.74,1.48]){
   spot(target.x+d,target.y,.56);spot(target.x,target.y+d,.56)
  }
 }else if(n===3)spot(f.x,f.y,3,1.05)
 else if(n===8){
  for(const r of [0,1.5])spot(target.x+r*Math.cos(angle),target.y+r*Math.sin(angle),.93)
 }else if(n===10)spot(target.x,target.y,2.45,.65)
 else if(n===11){
  for(const d of [-1,1])spot(target.x+d*.75,target.y,1.15)
 }else if(n===7)spot(f.x,f.y,4)
 else spot(target.x,target.y,n===1?1.65:n===4?1.35:1)
 f.angle=angle
 f.cast={start:t,end:t+delay,marks}
}
const nodeYield=n=>yields[n.k]+(regions[regionAt(n)]?.k===n.k?1:0)
const chartDimensions=new Map([43,64,90,128].map(edge=>{
 const chartWords=Math.ceil((2*edge+1)/32)
 return [(2*edge+1)*chartWords,{edge,chartWords}]
}))
function surveyed(rows,o){
 if(!rows)return true
 const {edge,chartWords}=chartDimensions.get(rows.length)
 const x=Math.round(o.x)+edge,y=Math.round(o.y)+edge
 return !!(rows[chartWords*y+(x>>5)]&(1<<(x&31)))
}
const animalFood={Rabbit:4,Deer:8,Hen:2}
const animalRange=(p,a)=>a.kind==='Hen'?2:p.gun?6:1.5
const peaceful=o=>o.allied||o.peace||o.roaming
const relation=c=>c.allied?'Allied':!c.peace?'Hostile':c.trust?'Friendly':'Neutral'
// Envoys can negotiate without exposing their capital or its street plan.
const kingdomContact=({id,faction,peace,trust,traded,offer,allied,defenders})=>peace?
 {id,faction,peace,trust,traded,offer,allied,defenders}:{id,faction}
const revealed=(s,o)=>o.kind==='Camp'&&s.warTrial&&o.faction?true:
 o.animal?!(o.back>s.tick)&&surveyed(s.sight,o):
 o.kind==='King'||o.kind==='Guardian'||o.captain?surveyed(s.sight,o):
 o.enemy&&o.kind!=='Camp'?!!o.encounter||o.role==='scout'||o.role==='supply'||(o.role==='artillery'||o.battery)&&!!o.rockfall||surveyed(s.sight,o):
 o.kind==='Deposit'||o.k!=null||o.kind==='Camp'||o.kind==='Chest'?surveyed(s.chart,o):true
const gatherTicks=16,regrowTicks=2000,mealTicks=600
const trainingSeconds={Barracks:30,Lodge:35,Chapel:40}
// Paid replacements start only once the frontier economy has had nine days.
const enlistment={Barracks:[0,2,0,0,3],Lodge:[0,3,0,0,3],Chapel:[0,5,0,0,4]}
const recruitReserve=s=>s.recruitReserve?upgradeCost(s.build[0])[1]||0:0
const recruitCost=(s,b)=>s.day>=10&&!b.order?enlistment[b.kind]:null
const trainPeriod=b=>Math.max(8,trainingSeconds[b.kind]-5*(b.lv-1))*20
const capacity=b=>b.lv+1+(b.plan==="Legion Hall"?2:0)
const ages=['Frontier','Bronze','Iron','Imperial']
const ageOf=s=>Math.floor(s.studies.length/2)
const schools={Guard:'Barracks',Archer:'Lodge',Healer:'Chapel'}
const specialties={
 Knight:{base:'Guard',age:2,cost:[0,24,5],hp:180,damage:24,reach:1.4,delay:15,speed:.85,desc:'Blocks 30% of damage and protects nearby troops.'},
 Spearman:{base:'Guard',age:1,cost:[0,12,2],hp:105,damage:21,reach:2.5,delay:14,desc:'Long thrusts slow charging enemies.'},
 Cavalry:{base:'Guard',age:2,cost:[0,30,6],hp:145,damage:23,reach:1.6,delay:14,speed:1.55,desc:'Fast interception. Double damage after riding 4 tiles.'},
 Engineer:{base:'Guard',age:1,cost:[12,10,2],hp:90,damage:12,reach:1.3,delay:16,desc:'Repairs structures within 4 tiles while keeping 20 wood in reserve.'},
 Catapult:{base:'Guard',age:3,cost:[50,30,10],hp:125,damage:50,reach:9,delay:65,speed:.55,desc:'Prioritizes structures. Triple siege damage and splash. Cannot hit flyers.'},
 Crossbowman:{base:'Archer',age:1,cost:[0,16,3],hp:82,damage:31,reach:6,delay:25,desc:'Bolts pierce shields and armor.'},
 Mage:{base:'Healer',age:2,cost:[0,25,6],hp:75,damage:26,reach:5,delay:32,desc:'Arc lightning damages groups within 2 tiles.'},
 Priest:{base:'Healer',age:2,cost:[0,24,6],hp:90,heal:28,reach:5,delay:28,desc:'Revives a nearby fallen soldier at half health once every 45 seconds.'}
}
const soldierName=g=>['An','Bình','Chi','Dũng','Giang','Hà','Hùng','Khánh','Lan','Minh','Nam','Phúc','Quân','Sơn','Thảo','Vân'][g.id%16]+' #'+g.id
const companies={
 'Veteran Hall':{name:'Sunblade',desc:'Sunblades cleave a second nearby enemy for half damage.'},
 'Legion Hall':{name:'Legionary',desc:'Spears slow breakers for 1.5s. Reach 2, two extra slots.'},
 'Hawkeye Lodge':{name:'Hawkeye',desc:'Range 7. Double damage against winged raiders.'}
}
const soldierRole=g=>g.specialty||companies[g.company]?.name||g.kind
const wounded=g=>g.hp>0&&g.hp*4<=g.max
function specialistLock(s,b,role){
 if(!role||!b?.hp||b.kind!==schools[role.base]||!b.period)return 'Training building required'
 if(ageOf(s)<role.age)return 'Requires '+ages[role.age]+' Age · U'
 const shortage=role.cost.findIndex((n,i)=>n>s.bag[i])
 return shortage<0?'':'Need '+(role.cost[shortage]-s.bag[shortage])+' more '+goods[shortage]
}
const ranks=['Recruit','Regular','Veteran','Elite']
const rankOf=g=>[3,9,18].filter(n=>g.xp>=n).length
const formationDepth=g=>g.specialty==='Knight'?0:g.specialty==='Catapult'?4:g.kind==='Guard'?1:g.kind==='Archer'?2:3
const formations=['Line','Wedge','Column']
function formationSlot(p,i,n,edge){
 const row=Math.floor(i/5),width=Math.min(5,n-row*5)
 const column=p.formation==='Column',wedge=p.formation==='Wedge'
 const side=column?0:wedge?(i%2?1:-1)*Math.ceil((i%5)/2):i%5-Math.floor(width/2)
 const depth=column?i+1:1+row*(wedge?3:1)+(wedge?Math.abs(side):0)
 const dx=p.heading?.x??(p.face||1),dy=p.heading?.y??0
 const clamp=v=>Math.max(-edge,Math.min(edge,Math.round(v)))
 return {x:clamp(p.x-dx*depth-dy*side),y:clamp(p.y-dy*depth+dx*side)}
}
const promotionCost=g=>[3,6,10][rankOf(g)]
const troopPower=g=>1+.15*rankOf(g)+(g.veteran?.25:0)+.25*((g.lv||1)-1)
// Shared by the simulation and the council panel. Each draft offers unique effects.
const realms={
 "winter": ["Eternal Winter","Food +12. Farms yield 25% less. Wells yield 50% more."],
 "lava": ["Volcanic Lands","Silver +8. Mines yield 35% more. Earthquakes every fourth day."],
 "forest": ["Ancient Forest","Wood +30. Sawmills yield 30% more. Beasts deal 25% more damage."],
 "desert": ["Forgotten Desert","Water −10. Wells yield half. Ports earn double gold."],
 "isles": ["Shattered Islands","Island keep. Wood +40. Ports earn 50% more. Towers deal 15% less damage."],
 "curse": ["Cursed Kingdom","Gold +30. Fallen soldiers rise as hostile shades."],
 "dragon": ["Dragon Territory","Gold +20. Every fourth night pay 15 gold automatically or face a dragon."]
}
const combos=[
 ["bows","fireTips","Inferno Legion","Every third archer hit burns its target for 3s."],
 ["grain","water","Irrigation","Each farm harvest adds 3 food."],
 ["goldOre","silverOre","Royal mint","Each staffed mine produces 2 extra silver."],
 ["gates","rampart","Living walls","Walls and gates recover 8 HP every 5s."],
 ["marching","lance","Swift riders","Cavalry charge after 2 tiles instead of 4."],
 ["grace","medicine","Triage","Infirmaries treat six patients per pulse."],
 ["steel","pikes","Shield wall","Guards take 15% less damage."],
 ["valor","giant","Dragon heart","Hero strikes against bosses restore 3 HP."]
]
const blessings={
 "grain": ["Breadbasket","Farm output","Farm"],
 "timber": ["Foresters","Sawmill output","Sawmill"],
 "water": ["Deep springs","Well output","Well"],
 "goldOre": ["Golden empire","Gold mine output","Gold"],
 "silverOre": ["Moon veins","Silver mine output","Silver"],
 "tradeWind": ["Trade winds","Port gold","Trading Port"],
 "stores": ["Deep cellars","Storage capacity","Warehouse"],
 "regrow": ["Renewal","Faster node regrowth","Wood"],
 "learning": ["Scholar guild","Team and hero XP","Academy"],
 "marching": ["Forced march","Soldier speed","Stable"],
 "labor": ["Trail runners","Villager speed","Villager"],
 "medicine": ["Field medicine","Infirmary healing","Infirmary"],
 "bolt": ["Heavy bolts","Ballista damage","Ballista"],
 "fort": ["Border watch","Citadel damage","Citadel"],
 "bows": ["Rain of arrows","Archer damage","Archer"],
 "fireTips": ["Flaming arrows","Archer damage at night","Archer"],
 "pikes": ["Iron line","Guard damage","Guard"],
 "lance": ["Thunder charge","Cavalry charge damage","Stable"],
 "siegecraft": ["Sappers","Damage to enemy structures","Workshop"],
 "giant": ["Giant slayer","Damage to bosses","Hero"],
 "finish": ["Last strike","Damage against targets below 30% HP","Guard"],
 "daylight": ["Sun guard","Daytime damage","Hero"],
 "midnight": ["Night watch","Nighttime damage","Watchtower"],
 "gates": ["Iron hinges","Less gate damage taken","Gate"],
 "rampart": ["Thick stone","Less wall damage taken","Wall"],
 "keepWard": ["Royal guard","Less keep damage taken","Keep"],
 "defiance": ["Last stand","Less damage taken below 35% HP","Hero"],
 "hunter": ["Pack hunters","Damage against beasts","Guard"],
 "fury": ["Battle fury","Hero damage below half HP","Hero"],
 "sniper": ["Eagle eye","Ranged hero damage","Archer"],
 "duel": ["Sword school","Melee hero damage","Hero"],
 "volunteers": ["Fresh recruits","Faster automatic training","Barracks"],
 harvest:['Green fields','Farm and sawmill output','Farm'],
 steel:['Veteran drill','Soldier damage','Guard'],
 volley:['High ground','Tower damage','Tower'],
 valor:['Lionheart','Hero damage','Hero'],
 shelter:['Stone oath','Less damage to buildings','Wall'],
 armor:['Chain mail','Less damage to heroes and troops','Gate'],
 mend:['Master builders','Repair power','Workshop'],
 swift:['Quick hands','Gathering speed','Wood'],
 grace:['Healing springs','Healer power','Healer']
}
const rarities=['Common','Rare','Epic','Legendary','Mythic']
const blessingCap=k=>['armor','shelter','gates','rampart','keepWard','defiance','regrow','volunteers'].includes(k)?35:60
const boon=(s,k)=>s.blessings?.[k]||0
const boosted=(n,percent)=>Math.round(n*(100+percent)/100)
const worldEvents={
 quake:['Earthquake','Three tremors hit marked areas. Leave the circles or dash on impact. Repair damaged buildings with R.'],
 invasion:['Two-front invasion','Defend opposite approaches. Eliminate the marked raiders for 30 silver and 60 XP.'],
 legend:['Legendary hunt','A legendary boss approaches. Defeat it for 80 gold and 30 silver.'],
 moon:['Blood moon','Enemies deal 15% more damage. Kills give double gold and crafting materials.'],
 meteor:['Meteor shower','Gather gold or silver for 3 extra iron and 1 essence per harvest.'],
 merchant:['Wandering merchant','Exchange 25 team gold for 15 iron, 15 leather and 5 essence.','Trade · 25 gold'],
 refugees:['Refugees at the gate','Spend 12 team food to take in two villagers. They arrive with their own beds.','Welcome · 12 food'],
 wolves:['Wolf migration','A fast pack approaches the east gate. Each wolf drops 3 food.'],
 fire:['Wildfire','A fire threatens one building every 15 seconds. Spend 5 water to put it out for the day.','Extinguish · 5 water'],
 bandits:['Bandit raid','Raiders take up to 30 gold. Defeat the marked thieves to recover it.'],
 fallen:['Fallen army','Fallen soldiers return as shades. Keep healers near the front.'],
 springs:['Twin Springs','Find A and B on M. Stay within 2 tiles of each for 5 seconds. Activate both within 30 seconds for 25 silver, 30 water and 30 food. Retry until dawn.']
}
const eventKeys=Object.keys(worldEvents)
const eventApproaches=e=>{
 if(!e||e.done||e.spawned||e.key!=='invasion')return []
 const d=raidSides[e.side]
 return [20,-20].map(r=>({x:d.x*r,y:d.y*r}))
}
const hasEvent=(s,key)=>s.worldEvent?.key===key&&!s.worldEvent.done
// Court identities apply to permanent kingdoms and their troops only.
// Night raids keep the independent combat faction rules.
const courts={
 goblin:{name:'Copperfox League',folk:'Fox merchants',color:'#75c799',fur:'#d86d31',sigil:'◆',gift:'Receive 4 silver'},
 orc:{name:'Stonebrook Hold',folk:'Badger builders',color:'#e0b26b',fur:'#72655e',sigil:'⚒',gift:'Receive 20 wood'},
 undead:{name:'Moonfeather Court',folk:'Owl scouts',color:'#bb9ef8',fur:'#8f7595',sigil:'☾',gift:'Reveal nearby terrain'},
 demon:{name:'Emberleaf Vale',folk:'Red panda cooks',color:'#fc8b69',fur:'#b34429',sigil:'✦',gift:'Receive 10 food'},
 ice:{name:'Snowbell Haven',folk:'Hare healers',color:'#86dbf3',fur:'#e4e6df',sigil:'❄',gift:'Restore 50 HP to nearby heroes'}
}
const courtTraits={goblin:'Merchants',orc:'Fortifiers',undead:'Scholars',demon:'Conquerors',ice:'Healers'}
const treatyActive=(c,day)=>c.truceUntil>day
const citySide=(c,side)=>c.stage>=3+((side+c.id)%4)
// Geometry is shared by combat, prediction and rendering. Only damage travels over the wire.
function rampartAt(state,c,x,y){
 if(!(c.stage>=3)||Math.max(Math.abs(x),Math.abs(y))!==6)return
 if(!(x===6&&citySide(c,0)||y===6&&citySide(c,1)||x===-6&&citySide(c,2)||y===-6&&citySide(c,3)))return
 const X=c.x+x,Y=c.y+y
 if(Math.max(Math.abs(X),Math.abs(Y))>(state.width-1)/2)return
 const water=landscape(state).water
 for(let i=0;i<=5;i++){
  if(Math.abs(x)===6&&water.has(cell(X-i*Math.sign(x),Y)))return
  if(Math.abs(y)===6&&water.has(cell(X,Y-i*Math.sign(y))))return
 }
 if(x&&y&&c.town?.some(b=>b.kind!=='Gate'&&Math.hypot(b.x-X,b.y-Y)<1.1))return
 const kind=!x||!y?'Gate':c.stage>=7&&Math.abs(x)===6&&Math.abs(y)===6?'Tower':'Wall'
 const max=(kind==='Gate'?100:kind==='Tower'?220:160)+(c.tech||0)*25+(c.faction==='orc'?60:0)
 const key=cell(x,y),damage=c.damageMap?.[key]||0
 return {x:X,y:Y,kind,key,max,hp:damage<0?0:Math.max(0,max-damage)}
}
const closedRampart=(c,part)=>part?.hp>0&&(part.kind!=='Gate'||(!peaceful(c)&&c.defenders>0))
const garrisonLimit=c=>Math.min(14,5+(c.tech||0)+Math.floor((c.stage||0)/2)+Math.min(2,c.holdings||0))
function ramparts(state,c){
 const parts=[]
 if(c.stage>=3)for(const d of [-6,6])for(let i=-6;i<=6;i++){
  const a=rampartAt(state,c,d,i),b=Math.abs(i)<6&&rampartAt(state,c,i,d)
  if(a)parts.push(a)
  if(b)parts.push(b)
 }
 return parts
}
const courtKey=o=>o.aid?o.banner:(o.kind==='Camp'||o.camp||o.origin)?o.faction:null
const houses=['goblin','orc','undead','demon','ice']
const factions={
 goblin:['Goblin clans','Quick, fragile escorts. Slow them with frost.','#bce867'],
 undead:['Hollow legion','Marked escorts rise once at half health. Hold the line.','#c5a2ff'],
 orc:['Iron tusks','Heavy escorts deal extra damage to walls. Reinforce the approach.','#f8b16d'],
 elf:['Dusk elves','Archers shoot from range. Rush them or build towers.','#7ce9cb'],
 demon:['Ember host','Their hits ignite buildings for 3 seconds. Repair after the flames fade.','#ff7655'],
 burrow:['Deep miners','Diggers tunnel under the perimeter. Watchtowers force them up.','#ffd65f'],
 wing:['Sky brood','Flyers cross walls. Keep archers and towers near the keep.','#92dfff'],
 ice:['Ice Clan','Frost attacks slow heroes and troops.','#8eeeff']
}
const wildLords=['rimehart','caldera','vesper','jadeback']
const habitats=['Frost meadow · Elk herd and arctic fox','Volcanic jungle · Gorilla troop and tamarin','Moon grove · Phoenix brood and hummingbird','Jade marsh · Tortoises and pond frog']
// Shuffle locations independently of boss identity, rewards and combat rolls.
function worldOrder(seed,salt,count){
 let state=(seed^salt)>>>0
 const order=Array.from({length:count},(_,i)=>i)
 for(let i=count-1;i>0;i--){
  state=(Math.imul(state,1664525)+1013904223)>>>0
  const j=Math.floor(state/4294967296*(i+1))
  ;[order[i],order[j]]=[order[j],order[i]]
 }
 return order
}
const lordMoves={
 "charge": [
  "Antler charge",
  "Lure it into a tree or rock"
 ],
 "herd": [
  "Stampede",
  "Slip between the elk"
 ],
 "boulder": [
  "Boulder toss",
  "Run away from the landing spot"
 ],
 "throw": [
  "Soldier toss",
  "Split up before the landing"
 ],
 "club": [
  "Uprooted tree",
  "Dash behind the ape"
 ],
 "flight": [
  "Phoenix dive",
  "Shoot in flight and dodge the dive"
 ],
 "egg": [
  "Rebirth egg",
  "Break the egg before it hatches"
 ],
 "roll": [
  "Ricochet shell",
  "Shots reflect! Wait for exhaustion"
 ],
 "jet": [
  "Water cannon",
  "Dash through the rotating jet"
 ],
 "retreat": [
  "Retreat",
  "Chase it back to its family"
 ]
}
const lordGuideMoves={rimehart:['charge','herd'],caldera:['boulder','throw','club'],vesper:['flight','egg'],jadeback:['roll','jet']}
// Name, equipment slot, set, permanent affix, magnitude.
const lordGear={rimehart:['Winterthorn',1,2,3,12],caldera:['Caldera Heart',0,0,0,15],vesper:['Dawnfeather',1,0,2,4],jadeback:['Jade Carapace',0,1,1,9]}
const lordSpells={rimehart:['antlers','glacier','hooves'],caldera:['fault','crater','rift'],vesper:['plumes','spiral','wings'],jadeback:['shell','lotus','tide']}
const lordFinish={rimehart:'iceRush',caldera:'quake',vesper:'afterglow',jadeback:'drain'}
const lordSkillNames={
 antlers:'Frozen Antlers',
 glacier:'Glacier Fork',
 hooves:'Frost Hoofprints',
 iceRush:'Glacial Rush',
 fault:'Twin Fists',
 crater:'Volcanic Crater',
 rift:'Lava Rift',
 quake:'Seismic Punch',
 plumes:'Phoenix Plumes',
 spiral:'Ember Spiral',
 wings:'Burning Wings',
 afterglow:'Ember Echo',
 shell:'Jade Shell',
 lotus:'Marsh Lotus',
 tide:'Twin Tides',
 drain:'Siphoning Tide',
}
const bosses={
 rimehart:['Rimehart','Slip between the ice antlers. Hits slow you.','#74ecff'],
 caldera:['Caldera Ape','Slams knock you back. Dodge sideways.','#ff8449'],
 vesper:['Vesper Phoenix','Feathers reignite. Keep moving after rebirth.','#e394ff'],
 jadeback:['Jadeback','Dodge draining tides. Attack when the shell opens.','#95ef84'],
 bear:['Bear King','Dodge the slam and rockfall. Strike during recovery.','#e2a350'],
 warlord:['Goblin Warlord','Summons fast goblins. Clear them with frost.','#a7d84e'],
 spider:['Spider Queen','Webs slow anyone caught in marked circles. Dash away.','#cc85ef'],
 lich:['Necromancer','Raises fallen raiders as shades. Focus the summoner.','#75edc1'],
 dragon:['Cinder Dragon','Flies over walls and scorches marked buildings.','#ff8046'],
 titan:['Mountain Titan','Cracks clusters of walls. Repair between slams.','#8cb9d1'],
 shadow:['Shadow Emperor','Summons hostile copies of nearby heroes.','#aa84ff'],
 devourer:['World Devourer','Calls minions, then webs, then fire as its health falls.','#fe5d92'],
 aurora:["Aurora Matriarch","Sidestep the ice beam, then leave the frost ring.","#91faff"],
 sun:["Sun Pharaoh","Dodge the solar cross, then the burning core.","#ffb341"],
 tide:["Tide Oracle","Stand in the eye, then evade the twin tides.","#4fead8"],
 bloom:["Briar Empress","Blood petals and thorn volleys heal her on hit.","#ff8bc7"],
 forge:["Forge Colossus","Escape the hammer blast and parallel fire lanes.","#ff8040"],
 storm:["Storm Roc","Spread out for lightning, then dodge the beam.","#86dfff"],
 eclipse:["Eclipse Knight","Dodge the fan, then hide in the eye.","#bf95ff"],
 wyrm:["Void Serpent","Escape the void ring and draining petals.","#ef779d"],
 nova:["Starbreaker","Alternates lightning, solar crosses and a starburst.","#ffdf79"]
}
const bossPatterns={"aurora":["beam","ring"],"sun":["cross","core"],"tide":["eye","rails"],"bloom":["flower","fan"],"forge":["core","rails"],"storm":["storm","beam"],"eclipse":["fan","eye"],"wyrm":["ring","flower"],"nova":["storm","cross","flower"]}
// Each cast locks its origin and aim once. Renderers and the server sample the
// same moving hitboxes. Nothing deals damage during the anticipation phase.
const bossSpecials={
 bear:['Barrel rush','Step off the rolling path.','Gấu lăn','Tránh đường lăn của gấu.'],
 warlord:['Pike wall','Slip through the gap between the marching spears.','Đội giáo','Luồn vào khe hở giữa các mũi giáo.'],
 spider:['Silk reel','Escape the closing pincers or get pulled in.','Kéo tơ','Thoát khỏi hai gọng kìm để tránh bị kéo lại.'],
 lich:['Soul harvest','Dodge the returning souls to deny healing.','Gặt hồn','Né các linh hồn bay về để ngăn hồi máu.'],
 dragon:['Furnace breath','Cross behind the sweeping flame.','Hơi thở dung nham','Vòng ra sau ngọn lửa đang quét.'],
 titan:['Avalanche','Move between the staggered rolling rocks.','Đá lở','Luồn giữa các tảng đá lăn lệch nhịp.'],
 shadow:['Shadow ambush','The clone strikes from behind. Move sideways.','Ảnh sát','Bóng đen đánh từ sau lưng. Né sang bên.'],
 devourer:['Maw of night','Run out of the jaws before they snap shut.','Hàm bóng đêm','Thoát khỏi hàm răng trước khi nó khép lại.'],
 aurora:['Frost shuttle','Dodge the ice lance on both legs of its flight.','Thoi băng','Né mũi băng cả lượt đi và lượt về.'],
 sun:['Solar blades','Move with the rotating blades or stay inside the hub.','Lưỡi thái dương','Đi theo chiều xoay hoặc đứng sát tâm.'],
 tide:['Breaker','Dash through the wave to avoid being swept away.','Sóng cuốn','Lướt xuyên sóng để tránh bị đẩy lùi.'],
 bloom:['Briar snare','Two vines weave together and steal health.','Gai hút máu','Tránh hai dây gai đan chéo hút máu.'],
 forge:['Flying anvil','Move after the hammer rises. Only the landing hurts.','Búa trời','Rời chỗ khi búa bay lên. Búa chỉ gây sát thương lúc đáp.'],
 storm:['Thunder relay','Electricity jumps between the three storm rods.','Cột lôi','Sét lần lượt truyền giữa ba cột.'],
 eclipse:['Dueling moons','Two crescents cross, then trade sides.','Song nguyệt','Hai trăng khuyết giao nhau rồi đổi chỗ.'],
 wyrm:['Sand breach','Watch the fins. Sidestep the erupting jaws.','Địa long','Quan sát vây rồi tránh hàm rồng trồi lên.'],
 nova:['Star implosion','Weave out between the collapsing stars.','Sao sụp đổ','Lách ra giữa những ngôi sao đang co lại.'],
 rimehart:['Icebound hunt','Three spectral stags converge on the marked trail.','Bầy hươu băng','Ba bóng hươu hội tụ trên đường săn.'],
 caldera:['Stone skip','The stone bounces twice. Move during the jumps.','Đá nảy','Đá nảy hai lần. Di chuyển khi đá ở trên không.'],
 vesper:['Phoenix pinion','Feathers spiral outward. Follow the opening.','Vũ điệu lửa','Lông lửa xoáy ra ngoài. Đi theo khoảng trống.'],
 jadeback:['Shell ricochet','The shell banks twice. Avoid its return path.','Mai bật ngược','Mai rùa bật hai lần. Tránh đường quay về.']
}
function signatureCast(f,target,spell,start,end){
 const a=f.angle=Math.atan2(target.y-f.y,target.x-f.x)
 return {spell,start,end,signature:f.boss,x:f.x,y:f.y,a,d:Math.max(.8,Math.min(9,dist(f,target))),
  marks:[{x:target.x,y:target.y,radius:1,inner:0}],struck:[]}
}
function signatureFrame(m,t){
 const q=Math.max(0,Math.min(1,(t-m.start)/(m.end-m.start))),p=Math.max(0,(q-.42)/.58)
 const d=m.d,L=d+1,c=Math.cos(m.a),s=Math.sin(m.a),pi=Math.PI,parts=[]
 function part(x,y,r,angle=0,lift=0,live=true){
  parts.push({x:m.x+x*c-y*s,y:m.y+x*s+y*c,r,angle:m.a+angle,lift,live:q>=.42&&live})
 }
 function ray(a,start,end,r){
  for(let x=start;x<=end;x+=r*1.4)part(x*Math.cos(a),x*Math.sin(a),r,a)
 }
 const sides=[-1,1]
 switch(m.signature){
  case 'bear':part(L*p,0,.98,0,.45*Math.sin(p*pi));break
  case 'warlord':for(const i of [-2,0,1])part(L*p,i*1.3,.68);break
  case 'spider':for(const i of sides)part(d+1.15*(1-p),i*2.6*(1-p),.68,i*pi/2);break
  case 'lich':for(const i of [-1,0,1])part((d+1.4)*(1-p),i*1.5*Math.sin((1-p)*pi*.7),.62,pi);break
  case 'dragon':ray(1.32*p-.66,.5,L,.49);break
  case 'titan':for(const i of [-1,0,1])part(L*Math.max(0,p*1.45-(i+1)*.21),i*1.6,.79);break
  case 'shadow':part(d+2.4-4.8*p,0,.68,pi);break
  case 'devourer':for(const i of sides)for(let j=-2;j<=2;j++)part(d+j*.7,i*(.24+2.3*(1-p*p)),.56,i*pi/2);break
  case 'aurora':part(L*Math.sin(p*pi),0,.64,p>.5?pi:0);break
  case 'sun':for(const i of [0,pi])ray(i+(p-.5)*pi,1.2,L,.44);break
  case 'tide':for(let j=-3;j<=3;j++)part(L*p-.12*j*j,j*.88,.59);break
  case 'bloom':for(const i of sides)part(d*p,i*1.35*Math.sin(2*pi*p),.71);break
  case 'forge':{
   const rise=Math.min(1,p*2),drop=Math.max(0,(p-.66)/.34)
   part(d*Math.sin(rise*pi/2),0,1.55,rise*2*pi,3.1*(rise-drop*drop),p>=.98)
   break
  }
  case 'storm':{
   const poles=[[d,-1.65],[d,1.65],[d+2.1,0]]
   const j=Math.min(2,Math.floor(p*3)),[x,y]=poles[j],[X,Y]=poles[(j+1)%3]
   for(const [px,py] of poles)part(px,py,.25,0,0,false)
   for(let i=0;i<=6;i++)part(x+(X-x)*i/6,y+(Y-y)*i/6,.56)
   break
  }
  case 'eclipse':for(const i of sides)part(d+i*2.6*Math.cos(pi*p),i*1.2*Math.sin(2*pi*p),.7,i*pi*p);break
  case 'wyrm':part(d*Math.min(1,p*1.35),Math.sin(p*pi*2)*1.2*(1-p),p<.73?.42:1.35,0,0,p>=.73);break
  case 'nova':for(let i=0;i<6;i++){
   const a=i*pi/3+p*1.1,r=3.3*(1-p)
   part(d+r*Math.cos(a),r*Math.sin(a),.56,a)
  }break
  case 'rimehart':for(const i of [-1,0,1])part(L*p,2*i*(1-p),.65);break
  case 'caldera':part(d*p,0,1,0,2*Math.abs(Math.sin(2*pi*p)),p>.4&&Math.abs(Math.sin(2*pi*p))<.4);break
  case 'vesper':for(let i=0;i<4;i++){
   const a=i*pi/2+2*pi*(p-d/L)
   part(L*p*Math.cos(a),L*p*Math.sin(a),.61,a)
  }break
  case 'jadeback':part(d*Math.sin(pi*p),1.6*Math.sin(2*pi*p),.86);break
 }
 return parts
}
const signatureStyle=key=>guardianImpacts[key]||(wildLords.includes(key)?key:
 ({spider:'web',dragon:'fireBurst',lich:'leech',shadow:'voidCut',devourer:'voidSpiral',warlord:'pincer'})[key]||'quake')
// Shared by live attacks and the animation gallery.
function patternMarks(f,target,targets,spell){
 const marks=[],{x,y}=target
 const spot=(x,y,radius,inner=0)=>marks.push({x,y,radius,inner})
 const a=f.angle=Math.atan2(y-f.y,x-f.x)
 const ray=(angle,offset=0)=>{
  for(let r=.5;r<=10;r+=.85)spot(f.x+r*Math.cos(angle)-offset*Math.sin(angle),f.y+r*Math.sin(angle)+offset*Math.cos(angle),.77)
 }
 switch(spell){
  case 'antlers':ray(a);ray(a-.35);ray(a+.35);break
  case 'fault':spot(x,y,2);spot(2*f.x-x,2*f.y-y,2);break
  case 'plumes':
   for(let i=-2;i<=2;i++)spot(x+2*i*Math.sin(a),y-2*i*Math.cos(a),1.24)
   break
  case 'shell':spot(f.x,f.y,3);spot(f.x,f.y,9,5);break
  case 'glacier':
   ray(a-.24);ray(a+.24);spot(x,y,1.1);break
  case 'hooves':
   for(let i=-3;i<=3;i++)spot(x+i*1.45*Math.cos(a),y+i*1.45*Math.sin(a),i%2?1.25:.86)
   break
  case 'crater':
   spot(x,y,1.6);spot(x,y,5,3.25);break
  case 'rift':
   for(let i=-5;i<=5;i++){
    const bend=.85*Math.sin(i*1.45)
    spot(x+i*Math.sin(a)+bend*Math.cos(a),y-i*Math.cos(a)+bend*Math.sin(a),1.08)
   }
   break
  case 'spiral':
   for(let i=0;i<12;i++)spot(x+.4*i*Math.cos(a+i*.65),y+.4*i*Math.sin(a+i*.65),.98)
   break
  case 'wings':
   for(let i=-4;i<=4;i++){
    const sweep=Math.abs(i)*.68
    spot(x+sweep*Math.cos(a)+i*Math.sin(a),y+sweep*Math.sin(a)-i*Math.cos(a),1.03)
   }
   break
  case 'lotus':
   spot(f.x,f.y,1.6)
   for(let i=0;i<6;i++)spot(f.x+3.5*Math.cos(a+i*Math.PI/3),f.y+3.5*Math.sin(a+i*Math.PI/3),1.3)
   break
  case 'tide':
   spot(f.x,f.y,3.4,1.4);spot(f.x,f.y,7.8,5.2);break
  case 'beam':ray(a);break
  case 'rails':for(const d of [-2,0,2])ray(a,d);break
  case 'fan':for(const d of [-.54,0,.54])ray(a+d);break
  case 'core':spot(x,y,2.65);break
  case 'eye':spot(x,y,4,.95);break
  case 'ring':spot(f.x,f.y,dist(f,target)+1.4,Math.max(0,dist(f,target)-1.4));break
  case 'cross':
   for(let i=-4;i<=4;i++){spot(x+i,y,.86);if(i)spot(x,y+i,.86)}
   break
  case 'storm':
   spot(x,y,1.65)
   for(const u of targets)if(u!==target&&u.hp&&dist(f,u)<9&&marks.length<7)spot(u.x,u.y,1.65)
   break
  case 'flower':
   spot(x,y,1.35)
   for(let i=0;i<6;i++)spot(x+3*Math.cos(i*Math.PI/3),y+3*Math.sin(i*Math.PI/3),1.18)
 }
 return marks
}
const trialLayouts=[
 [[0,-2.6],[2.6,0],[0,2.6],[-2.6,0]],
 [[-1.8,-1.8],[1.8,-1.8],[1.8,1.8],[-1.8,1.8]],
 [[-1,-3],[3,-1],[.5,2.8],[-2.9,.35]]
]
const ruinPads=o=>trialLayouts[o.type].map(([x,y])=>({x:o.x+x,y:o.y+y}))
const shrineBosses=["aurora","sun","tide","bloom"]
const crownGifts={rimehart:"armor",caldera:"steel",vesper:"valor",jadeback:"shelter",bear:'armor',warlord:'steel',spider:'swift',lich:'grace',dragon:'volley',titan:'shelter',shadow:'valor',devourer:'harvest',"aurora":"swift","sun":"steel","tide":"grace","bloom":"harvest","forge":"armor","storm":"volley","eclipse":"shelter","wyrm":"valor","nova":"steel"}
const milestones={5:'bear',10:'warlord',15:'spider',20:'lich',30:'dragon',50:'titan',75:'shadow',100:'devourer',25:'forge',40:'storm',60:'eclipse',90:'wyrm',125:'nova'}
const endlessBosses=Object.keys(bosses).filter(key=>!shrineBosses.includes(key)&&!wildLords.includes(key))
// Night bosses gain a fixed calendar tier independent of buildings or army size.
const siegeTier=day=>Math.max(0,Math.log2(day/10))
const volleyRate=tier=>Math.max(4.5,12-Math.floor(tier*2))
// Only standard castle-only campaigns get a building grace period.
const gatheringDay=s=>s.keepOnly&&!s.practice&&s.day===1&&!s.night
const settling=s=>s.keepOnly&&!s.practice&&s.day<=3
const bossFor=(day,state)=>state&&settling(state)?null:milestones[day]||(day>100&&day%5===0?endlessBosses[(day/5-21)%endlessBosses.length]:day%2?'bear':null)
const bossMods=['Haste','Armored','Fury']
const countVotes=vote=>vote.cards.map((_,i)=>Object.values(vote.votes).filter(v=>v===i).length)

const studies=[
 {name:'Stonework',icon:'ResearchStone',cost:[30,10],effect:'Repair 45 HP per action instead of 30.'},
 {name:'Night watch',icon:'ResearchWatch',cost:[50,25,5],goal:'banners',need:'Capture a raid banner',effect:'Each dawn restores 60 HP to every wall and gate.'},
 {name:'Hot meals',icon:'ResearchMeal',cost:[15,10,0,2],effect:'Fed troops regain 4 strength per second instead of 2.'},
 {name:'Irrigation',icon:'ResearchWater',cost:[30,20,3,6],goal:'caches',need:'Loot a camp cache',effect:'Each farm produces 1 extra food per harvest.'},
 {name:'Trail boots',icon:'TalentSpeed',cost:[20,15],effect:'Heroes and troops move 15% faster beyond 8 tiles from the keep.'},
 {name:'Coachworks',icon:'ResearchCoach',cost:[40,20,4],goal:'deliveries',need:'Deliver a caravan',effect:'Escorted wagons move at 1.2 tiles per second instead of 0.9.'}
]
const studyTime=i=>i%2?800:400
const journeys=[
 ['Chest','Waystone trail','Visit three marked sites in order. Stay inside each ring for two seconds.',1],
 ['Tower','Frontier watch','Hold the ring for 25 seconds. Clear all three ambushes.',2],
 ['King','Guardian hunt','Approach the marker and defeat its guardian. Dodge the spell patterns.',3],
 ['Signal Beacon','Signal relay','Stand within 2 tiles for 5s. Cover all signals together. Smaller parties can lock them one by one.',2],
 ['Villager','Refugee road','Find both villagers. Stay within 4 tiles as they walk to the keep. Clear ambushes on the way.',3],
 ['Ballista','Break the siege','Defeat each crew and stand within 2 tiles for 3s. Silence enemy artillery for 90s.',3]
]
const charters=[
 ['Keep','Master builders','+10 HP per repair'],
 ['Wagon','Fast convoys','+15% cart and caravan speed'],
 ['Hero','Pathfinders','+1 hero vision radius'],
 ['Wall','Emergency repairs','Restore 150 HP to each damaged wall and gate']
]
const charterRank=(s,i)=>s.guild?.ranks[i]||0
const journeyOpen=s=>s.day>=(s.realm?3:10)&&!s.practice&&!s.over
const journeyAllowed=(s,index)=>journeyOpen(s)&&(index>=3||s.day>=10)
const siteGoal=index=>index===3?100:60
const repairPower=s=>boosted(s.studies?.includes(0)?45:30,boon(s,'mend'))+10*charterRank(s,0)
const storageBase=[160,100,40,40,40],storageBonus=[100,60,30,30,30]
const warehouseLevels=s=>s.build.reduce((n,b)=>n+(b.kind==='Warehouse'&&b.hp?b.lv:0),0)
const storageLimit=(s,k,levels=warehouseLevels(s))=>boosted(storageBase[k]+levels*(storageBonus[k]+(s.build[0]?.lv>=9?20:0)),boon(s,"stores"))
const harvestAmount=(s,n,levels)=>Math.max(0,Math.min(n.remaining??nodeYield(n),storageLimit(s,n.k,levels)-s.bag[n.k]))
function takeHarvest(s,n,levels){
 const amount=harvestAmount(s,n,levels)
 if(!amount)return 0
 const left=(n.remaining??nodeYield(n))-amount
 if(left>0)n.remaining=left
 else{
  delete n.remaining
  if(hasEvent(s,'meteor')&&(n.k===1||n.k===2)){
   s.materials??=[0,0,0]
   s.materials[0]+=3;s.materials[2]++
  }
  n.ready=s.tick+boosted(s.rules?.regrow?20*s.rules.regrow:regrowTicks,-boon(s,'regrow'))
 }
 return amount
}
const villagerLimit=s=>2+2*warehouseLevels(s)+(s.extraBeds||0)
const isSoldier=u=>!!u.owner&&!u.period&&!u.enemy
const miningWorker=(s,u)=>isVillager(u)&&
 (u.workSite!=null&&s.build.some(b=>b.id===u.workSite&&b.kind==='Mine'&&b.hp)||[1,2].includes(u.job?.k))
const isVillager=u=>u.kind==='Villager'
const villagers=s=>s.units.filter(u=>isVillager(u)&&u.hp)
const hasMarket=s=>s.build.some(b=>b.kind==='Market'&&b.hp)
const recallLead=s=>Math.min(20,Math.floor((s.rules?.daySeconds??90)/4))
const trades=['Woodcutter','Gold miner','Silver miner','Water carrier','Forager']
const tradeRank=u=>Math.min(3,Math.floor((u?.experience?.[u.job?.k]||0)/4))
const workerGatherTime=(s,u)=>Math.max(1,Math.ceil(2*gatherTime(s)*(1-.1*tradeRank(u))))
const workRadius=2
const workSpeed=b=>1+(b.helpers||0)*.25
const villagerTicks=20*20
const exchanges=[
 {from:0,cost:20,to:1,amount:5},{from:1,cost:10,to:0,amount:20},
 {from:1,cost:8,to:3,amount:4},{from:1,cost:10,to:4,amount:5},
 {from:1,cost:15,to:2,amount:3}
]
function tradeLock(s,deal){
 if(!hasMarket(s))return 'Build a market'
 if(s.tradeAt>s.tick)return 'Ready in '+Math.ceil((s.tradeAt-s.tick)/20)+'s'
 if(s.bag[deal.from]<deal.cost)return 'Need '+goods[deal.from]
 if(s.bag[deal.to]+deal.amount>storageLimit(s,deal.to))return 'Storage full'
 return ''
}
const calendar=[
 {season:'Spring',name:'Clear',icon:'☀',food:2,loss:0},
 {season:'Spring',name:'Rain',icon:'☂',food:3,loss:1,tint:'#24568630'},
 {season:'Summer',name:'Sunny',icon:'☀',food:2,loss:0,tint:'#ffdb5620'},
 {season:'Summer',name:'Drought',icon:'☼',food:1,loss:0,tint:'#ed943641'},
 {season:'Autumn',name:'Harvest',icon:'❧',food:3,loss:0,tint:'#ed90272c'},
 {season:'Autumn',name:'Mist',icon:'☁',food:2,loss:3,tint:'#dde5f030'},
 {season:'Winter',name:'Snow',icon:'❄',food:1,loss:1,tint:'#c4e9ff42'},
 {season:'Winter',name:'Blizzard',icon:'❄',food:1,loss:4,tint:'#adceff58'}
]
const weatherFor=(s,offset=0)=>s.rules?.climate?calendar[s.rules.climate-1]:calendar[((s.weatherPractice??(s.day-1))+offset)%calendar.length]
// Bank fractional production. A small bonus should not double a one-food harvest.
function production(b,s){const bonus=b.kind==='Farm'?Math.max(0,...s.build.filter(m=>m.kind==='Windmill'&&m.hp&&dist(m,b)<=4).map(civicValue)):0
 const farm=b.kind==='Farm',extra=farm&&s.blessings?.grain&&s.blessings.water?3:0
 const regional=farm&&s.realm==='winter'?-25:!farm&&s.realm==='forest'?30:0
 return extra*100+(baseOutput(b,s)+bonus)*(100+regional+boon(s,farm?'grain':'timber')+boon(s,'harvest')+10*ageOf(s)+(b.kind==='Farm'?(s.policy===3?-15:s.policy===4?35:0):0))+(b.remainder||0)}
function output(b,s){return Math.floor(production(b,s)/100)}
function baseOutput(b,s){
 if(b.kind!=='Farm')return (b.plan==='Timber Yard'?8:4)*b.lv
 const base=weatherFor(s).food
 return (b.plan==="Orchard"?2:0)+(s.protectedDay===s.day?Math.max(2,base):base)*b.lv+(s.studies?.includes(3)?1:0)
}
// Imperial logistics is an alternate prerequisite, not a free study.
const imperialLogistics=s=>s.build[0].lv>=5&&warehouseLevels(s)>=3
const studyGoalMet=(s,item)=>!item.goal||s[item.goal]||imperialLogistics(s)
const extraStorage=(s,cost)=>Math.max(0,...cost.map((n,k)=>n>s.bag[k]?Math.ceil((n-storageLimit(s,k))/(storageBonus[k]+(s.build[0]?.lv>=9?20:0))):0))
function studyLock(s,p,i){
 if(s.studies.includes(i))return 'Complete'
 if(s.research?.index===i)return 'In progress'
 const item=studies[i]
 if(i%2&&!s.studies.includes(i-1))return 'Finish '+studies[i-1].name
 if(!studyGoalMet(s,item))return item.need
 if(s.research)return 'Hall busy'
 if(!p.hp||dist(p,s.build[0])>3)return 'Return to keep'
 const shortage=item.cost.findIndex((v,k)=>v>s.bag[k])
 return shortage<0?'':'Need '+(item.cost[shortage]-s.bag[shortage])+' more '+goods[shortage]
}
const dangerNames=['Sheltered','Exposed','Dangerous','Overrun']
function townTowers(seed){
 const east=seed&1?1:-1,north=seed&2?1:-1
 const offset=seed&4?2:1
 return [[-4,east],[4,seed&8?east:-east],[north*offset,-3],[-north*offset,3]]
}
// Shuffle complete five-night cycles independently without consuming world RNG.
const warLeaders=[
 ['Iron General','Shield guards and breakers hit fortifications harder.','#77caff'],
 ['Shadow Assassin','Hunters chase nearby heroes. Lead them toward towers.','#d39aff'],
 ['Plague Lord','Raiders block troop healing for 3s and delay farms on hit.','#b3eb69'],
 ['Beastmaster','Two rams lead the charge. Kill the commander to slow them.','#ffab64'],
 ['War Engineer','Shield guards cover a gunner. Break the escort first.','#ffd460']
]
const warNights=[
 ['Blood Moon','Raiders move 20% faster.'],
 ['Heavy fog','Hero sight drops by 3 tiles. Towers keep full vision.'],
 ['Undead invasion','The first six fallen soldiers return as shades.'],
 ['Royal siege','Each supplied enemy kingdom sends an extra shield guard.'],
 ['Treasure invasion','Hunt the commander for 50 bonus gold.']
]
function warDraw(seed,day,salt){
 const n=day-10,deck=[0,1,2,3,4]
 let hash=(seed^salt^Math.imul(1+Math.floor(n/5),2654435761))>>>0
 for(let i=4;i>0;i--){
  hash=(Math.imul(1664525,hash)+1013904223)>>>0
  const j=hash%(i+1)
  ;[deck[i],deck[j]]=[deck[j],deck[i]]
 }
 return deck[n%5]
}
const raidSides=[
 {name:'North',x:0,y:-1},{name:'East',x:1,y:0},
 {name:'South',x:0,y:1},{name:'West',x:-1,y:0}
]
const heroSupport={0:'bastion',2:'bloom',6:'grace',8:'weld'}
const techniques={1:'longbow',3:'lightning',4:'cut',5:'knifeThrow',7:'soulBolt'}
const finishers={1:'arrowRain',3:'thunderfall',4:'quake',5:'deathMark',7:'soulFire'}
const heroClasses=[
 {name:'Warden',mastery:'+1 tile of protection',outfit:'Suncrest',attire:'Gilded plate, crimson cape and sun shield',skill:'Sanctuary',color:'#ffce79',desc:'Halve incoming damage to allies and buildings within 4 tiles.'},
 {name:'Ranger',mastery:'+5 damage during Quickdraw',outfit:'Greenwood',attire:'Leaf hood, leather jerkin and recurved bow',skill:'Quickdraw',color:'#8ecaff',desc:'Cut attack delays roughly in half and gain 2 tiles of ranged reach.'},
 {name:'Druid',mastery:'+3 HP per Bloom pulse',outfit:'Wildbloom',attire:'Antler crown, layered leaves and emerald staff',skill:'Bloom',color:'#7df5c0',desc:'Restore 8 HP each second to heroes, troops and villagers within 4 tiles.'},
 {name:'Stormcaller',mastery:'+4 damage per lightning strike',outfit:'Starfall',attire:'Star hat, indigo robes and lightning staff',skill:'Chain Storm',color:'#cfadff',desc:'Every second, lightning hits up to 3 foes for 18 damage each. First target within 5 tiles, jumps within 3.'},
 {name:'Warrior',keep:2,level:5,mastery:'+5 cleave damage',outfit:'Emberhide',attire:'Tiger fur and battle axe',skill:'Whirlwind',color:'#ff884e',desc:'Cleave enemies within 3 tiles every second.'},
 {name:'Assassin',keep:3,level:5,mastery:'+6 damage against wounded enemies',outfit:'Nightshade',attire:'Violet scarf and twin blades',skill:'Execute',color:'#e89fff',desc:'Strike twice as fast and deal extra damage to wounded foes.'},
 {name:'Cleric',keep:4,level:5,mastery:'+8 healing per pulse',outfit:'Dawnlight',attire:'Ivory robes and sun mace',skill:'Grace',color:'#fff09a',desc:'Restore health to the most injured nearby ally every second.'},
 {name:'Summoner',keep:5,level:5,mastery:'+4 spirit damage',outfit:'Soulweaver',attire:'Raven feathers and soul flame',skill:'Spirit pack',color:'#4cf7db',desc:'Two spirits seek nearby targets every second.'},
 {name:'Engineer',keep:6,level:5,mastery:'+6 repair per pulse',outfit:'Brassworks',attire:'Brass goggles and field tools',skill:'Field workshop',color:'#ffcf6e',desc:'Repair nearby buildings every second.'}
]
const surgeRadius=5
const surgeCost=3
const trophies=[
 {beast:'Spitter',name:'Acid Fang',power:'Acid Rain',effect:'Deal 55 damage to nearby enemies.',desc:'Splash 20 damage on up to 3 other foes within 3 tiles.',color:'#cbef70'},
 {beast:'Ram',name:'Iron Horn',power:'Rampart',effect:'Repair nearby walls and gates by 100 HP.',desc:'Deal 40 extra damage to your target.',color:'#ffb477'},
 {beast:'Frost Moth',name:'Frost Wing',power:'Deep Freeze',effect:'Interrupt and freeze nearby enemies for 3s. Kings resist.',desc:'Slow foes within 3 tiles of the target by 58% for 3s.',color:'#91eaff'}
]
const relics=[
 {name:'Wind boots',level:2,desc:'+12% movement speed'},
 {name:'Amber fang',level:4,desc:'+5 attack damage'},
 {name:'Moonstone',level:6,desc:'Reduce ability cooldown by 5s'},
 {name:'Veil of dusk',level:1,boss:'shadow',desc:'Restore 5 HP on each direct hit'}
]
const maxHeroLevel=10
// The six guild studies remain the technology track. Later eras belong to the Keep.
const royalStages=[
 ['Village','Basic defense'],['Settlement','Blacksmith'],['Township','Advanced building plans'],
 ['Fortified town','Expanded defenses'],['Castle','Imperial logistics'],
 ['Stronghold','Soldiers near the Keep deal 10% more damage'],
 ['Citadel','Vote for a kingdom specialization'],
 ['Royal Palace','Royal Age · Class abilities last one extra second'],
 ['Capital','Each warehouse level stores 20 more of every resource'],
 ['Imperial City','Towers gain one tile of range'],
 ['Grand Capital','Ancient Age · Forge masterworks from shards'],
 ['Royal Metropolis','Earn one additional seal per expedition'],
 ['Ancient Citadel','Walls and gates take 15% less damage'],
 ['Celestial Fortress','Celestial Age · Ultimates recharge 15 seconds faster'],
 ['Eternal Empire','Royal decree · Restore your army and fortress every 120 seconds']
]
const royalEra=lv=>lv>=14?'Celestial Age':lv>=11?'Ancient Age':lv>=8?'Royal Age':'Imperial Age'
// Indices 3 and 4 remain readable for kingdoms founded before V67.
const landmarks=['War Bastion','Royal Mint','Astral Spire']
const kingdomPowers=[
 ['War Cry','Heroes and soldiers within 5 tiles deal 20% more damage for 5s.'],
 ['Emergency Works','Repair up to 3 damaged buildings within 5 tiles for 75 HP each.'],
 ['Starfall','Strike up to 5 enemies within 5 tiles for 40 damage and slow them for 3s.']
]
const policies=[
 ['Guard','Military Empire','Soldiers deal 25% more damage. Meals cost 25% more food.'],
 ['Gold','Merchant Republic','Extra gold per kill. Soldiers deal 10% less damage.'],
 ['Frost','Arcane Kingdom','Class cooldowns drop by 4 seconds. Towers deal 10% less damage.'],
 ['Wall','Fortress Kingdom','Buildings take 25% less damage. Farms produce 15% less.'],
 ['Farm','Nature Kingdom','Farms produce 35% more. Towers deal 10% less damage.']
]
const mealCost=(s,n)=>s.policy===0?Math.ceil(n*1.25):n
const policyVotes=(s,index)=>s.players.filter(p=>!p.offline&&p.policyVote===index).length
const heroRank=(p,s)=>Math.max(p.rankLevel||1,s.heroLevel)
function heroTraining(s,p,key){
 const rank=key==='Blade'?p.blade-1:p.vitality??Math.max(0,Math.floor((p.max-120-8*(s.heroLevel-1))/40))
 const limit=Math.min(8,1+Math.floor(heroRank(p,s)/7),1+Math.floor(s.build[0].lv/2))
 const cost=costs[key].map(n=>n*(1+rank*rank))
 cost[2]+=rank*5
 return {rank,limit,cost}
}
const techniquePower=level=>level>=50?2:level>=40?1.5+(level-40)*.05:1+Math.max(0,level-15)*.02
const rankGoal=level=>55+5*level
const paths=[
 ['Paladin','Divine Guardian','Shield pulse','Radiant bastion','Repair nearby defenses and heal allies.'],
 ['Marksman','Celestial Hunter','Split shot','Arrow tempest','Strike several enemies within eight tiles.'],
 ['Grove Keeper','Spirit of Spring','Healing rain','Rebirth','Heal the party nearby. Rebirth also revives fallen heroes.'],
 ['Archmage','Thunder Emperor','Static field','Thunderfall','Shock nearby foes and slow them.'],
 ['Berserker','Dragon Slayer','Axe sweep','Earthshatter','Crush enemies around you.'],
 ['Shadowblade','Phantom Lord','Blade dance','Death mark','Strike nearby enemies and slow survivors.'],
 ['High Priest','Seraph','Benediction','Salvation','Heal allies. Salvation revives nearby heroes.'],
 ['Beastmaster','Spirit King','Spirit swarm','Great hunt','Send spirits after distant enemies.'],
 ['Artificer','Master Inventor','Rebuild','Grand restoration','Heal allies and restore structures.']
]
const heroTitle=(p,s)=>heroRank(p,s)>=50?paths[p.profession][1]:heroRank(p,s)>=10?paths[p.profession][0]:heroClasses[p.profession].name
const branches=[
 ['Sword','Offense','+3 attack per rank. Rank 4 adds a critical hit every fourth strike.'],
 ['Shield','Resolve','Take 4% less damage per rank. Rank 4 heals 6 HP on each strike.'],
 ['Frost','Focus','Reduce class cooldown by one second per rank. Rank 4 extends class skills by two seconds.']
]
const branch=(p,i)=>p.paths?.[i]||0
const specialtyBonus=(p,i)=>p.focusPath===i
// Derived attributes follow the current class without stacking on swaps or restores.
// Each class keeps a separate choice for Z, technique and ultimate. A tier
// requires the preceding node, but players can cross between disciplines.
const disciplines=[
 [['Citadel','Thành lũy','wide','mend','fortify'],['Vanguard','Tiên phong','ward','guard','reach']],
 [['Sniper','Thiện xạ','scope','pierce','power'],['Skirmisher','Du kích','haste','scatter','snare']],
 [['Canopy','Tán rừng','wide','reach','guard'],['Lifebloom','Mầm sống','pulse','purify','mend']],
 [['Thunderhead','Mây giông','chain','scatter','reach'],['Tempest','Bão tố','pulse','power','cycle']],
 [['Ravager','Cuồng nộ','wide','snare','scatter'],['Blood oath','Huyết thệ','leech','drain','power']],
 [['Executioner','Đao phủ','finish','pierce','drain'],['Veil','Màn đêm','ward','cycle','reach']],
 [['Mercy','Từ bi','patient','purify','reach'],['Aegis','Hộ mệnh','pulse','guard','mend']],
 [['Pack leader','Thủ lĩnh bầy','pack','scatter','snare'],['Soulbinder','Kết hồn','leech','drain','cycle']],
 [['Siege smith','Thợ máy','wide','fortify','cycle'],['Restorer','Kiến thiết','patient','mend','guard']]
]
const disciplineLevels=[5,15,25]
const skillNode=(p,tier)=>disciplines[p.profession]?.[p.disciplines?.[p.profession]?.[tier]]?.[tier+2]
const activeNode=(p,s,tier)=>heroRank(p,s)>=disciplineLevels[tier]?skillNode(p,tier):undefined
const classStep=(p,s)=>Math.floor(heroRank(p,s)/5)
const fork=(p,i)=>branch(p,i)>=2?p.forks?.[i]:undefined
const heroGuard=(p,s)=>Math.min(50,branch(p,1)*4+lootStat(p,1)+(specialtyBonus(p,1)?10:0)+
 (fork(p,1)===0?6:0)+(p.profession===0?classStep(p,s):0))
const heroCrit=(p,s)=>Math.min(100,lootStat(p,3)+(p.profession===5?2*classStep(p,s):0))
const heroRegen=(p,s)=>heroRank(p,s)>=5?2+(fork(p,1)===1?6:0):0
const weaponGrowth=(p,s)=>(fork(p,0)===Number(!!p.gun)?8:0)+
 ((p.profession===1&&p.gun||p.profession===4&&!p.gun)?2*classStep(p,s):0)
const pulseGrowth=(p,s)=>[0,0,1,2,0,0,3,2,3][p.profession]*classStep(p,s)
function specialStats(p,s,ultimate){
 const job=p.profession,level=heroRank(p,s),support=[0,2,6,8].includes(job)
 const node=activeNode(p,s,ultimate?2:1)
 const power=techniquePower(level)*(fork(p,2)===0?1.2:1)*(node==='power'||node==='mend'?1.25:1)
 const radius=(ultimate||job===1||job===7?8:5)+(node==="reach"?2:0)
 const cooldown=(node==='cycle'?.75:1)*(ultimate?(s.build[0].lv>=14?45:60):15)*(specialtyBonus(p,2) ? .8 : 1)
 return {support,radius,node,cooldown,targets:(ultimate?15:5)+(node==="scatter"?5:0),
  amount:Math.round(power*(support?(ultimate?125:40):heroPower(p,s)*(ultimate?2.5:1)))}
}
const pathPoints=(p,s)=>Math.floor(heroRank(p,s)/5)-(p.paths||[]).reduce((n,k)=>n+k,0)
const heirloomSlots=['Pendant','Signet','Crown']
const housesOfOld=['Sunfire','Moonveil','Stormglass']
const lootGrades=['Common','Uncommon','Rare','Epic','Legendary','Mythical']
const lootColors=['#d9e0e5','#8ce4a6','#70cbff','#cd9aff','#ffc460','#ff928f']
const affixes=['Attack','Damage reduction','Healing per strike','Critical chance','Skill duration']
const equippedLoot=(p,item)=>p.wearing?.[item.slot]===item.id
function heirloomStats(p){
 const stats=[0,0,0,0,0],sets=[0,0,0]
 for(const item of p.hoard||[])if(equippedLoot(p,item)){
  item.rolls.forEach(([i,value])=>stats[i]+=value)
  if(item.origin){
   const [,,,index,value]=lordGear[item.origin]
   stats[index]+=value
  }
  stats[0]+=item.plus
  if(item.gem!=null)stats[item.gem]+=2
  sets[item.house]++
 }
 if(sets[0]>=2)stats[0]+=12
 if(sets[1]>=2)stats[1]+=8
 if(sets[2]>=2)stats[3]+=15
 return stats
}
const lootStat=(p,i)=>p.lootStats?.[i]||0
const lootCost=item=>2+Math.floor(item.plus/3)
const lootSlots=(p,s)=>heroRank(p,s)>=30?3:2

const xpGoal=level=>30+(level-1)*15
const forgeMaterials=['Iron','Leather','Essence']
const grades=['Unforged','Common','Rare','Epic','Legendary']
const gradeColors=['#aac3c3','#fff4cf','#7dd7ff','#e1a3ff','#ffbd59']
const gearNames=['Sword','Bow','Armor','Shield','Guards','Archers','Healers']
const troopKinds=['Guard','Archer','Healer']
const gearBonus=(i,n)=>i===0?'+'+6*n+' melee damage':i===1?'+'+4*n+' ranged damage':
 i===2?5*n+'% less damage':i===3?'Block '+n+' damage per hit':
 '+'+10*n+'% HP and '+(i===6?'healing':'damage')
function forgeCost(i,tier){
 const base=[[4,1],[1,4],[3,3],[4,2],[6,4],[4,6],[5,5]][i]
 return [base[0]*tier,base[1]*tier,[0,0,1,3,6][tier]]
}
const forgeLevel=s=>Math.min(4,Math.max(0,...s.build.filter(b=>b.kind==='Blacksmith'&&b.hp).map(b=>b.lv)))
const gearRank=(s,p,i)=>i<4?p.inventory?.[i]||0:s.armory?.[i-4]||0
const worn=(p,i)=>p.equipped?.[i]||0
// The legacy gun flag selects reach, never the character's sprite.
const heroWeapons=[
 ['Sword','Sun shield','cut','sunwave','cut','cut','Sword','Shield'],
 ['Dagger','Bow','thrust','longbow','dagger','arrow','Dagger','Bow'],
 ['Oak staff','Thorns','thrust','thorn','oak','oak','Staff','Leaf'],
 ['Storm staff','Lightning','lightning','stormBolt','storm','storm','Staff','Bolt'],
 ['Battle axe','Axe throw','cut','axeThrow',null,null,'Axe','Axe'],
 ['Twin blades','Knife throw','claw','knifeThrow',null,null,'Dagger','Dagger'],
 ['Sun mace','Radiance','thrust','radiance',null,null,'Mace','Skill'],
 ['Soul flame','Spirit bolt','soulFire','soulBolt',null,null,'Flame','Flame'],
 ['Wrench','Cog throw','thrust','cogThrow',null,null,'Wrench','Cog']
]
const weaponKit=p=>heroWeapons[p.profession]||heroWeapons[0]
const heroStyle=p=>weaponKit(p)[2+Number(!!p.gun)]
const attackStyle=a=>a.specialty==='Mage'?'lightning':a.specialty==='Catapult'?'boulder':a.specialty==='Knight'||!a.specialty&&a.company==='Veteran Hall'?'cut':a.kind==='Hero'?heroStyle(a):a.kind==='Guard'?'thrust':a.kind==='Archer'||a.kind==='Tower'||a.faction==='elf'?'arrow':a.kind==='Ogre'||a.kind==='King'?'smash':a.kind==='Slime'?'splash':'claw'
const unitBonus=(s,g)=>1+.1*(s.armory?.[troopKinds.indexOf(g.kind)]||0)
function lootFor(b){
 if(b.kind==='King'||b.kind==='Guardian')return [8,8,4]
 if(b.captain)return [5,3,2]
 if(b.beast)return [3,3,1]
 if(b.kind==='Ogre'||b.role)return [2,1,0]
 return b.kind==='Imp'?[1,0,0]:[0,1,0]
}
const heroPower=(p,s)=>weaponGrowth(p,s)+(specialtyBonus(p,0)?8:0)+lootStat(p,0)+branch(p,0)*3+(heroRank(p,s)-1)+(heroRank(p,s)>=5?2:0)+(p.gun?4*worn(p,1):6*worn(p,0))+(p.gun?11:24)+8*p.blade+(p.relic===1?5:0)+(p.profession===1&&skillActive(p,s.tick)?5*mastery(p):0)
const skillActive=(p,t)=>p.hp>0&&p.skillEnd>t
const talents=[
 {name:'Swiftfoot',icon:'TalentSpeed',desc:'+8% movement speed'},
 {name:'Ironhide',icon:'TalentArmor',desc:'Take 10% less damage'},
 {name:'Second Wind',icon:'TalentHeal',desc:'Heal 4 HP per personal kill'},
 {name:'Class mastery',icon:'TalentMastery'},
 {name:'Endurance',icon:'TalentDuration',desc:'+1 second of ability duration'},
 {name:'Focus',icon:'TalentCooldown',desc:'Reduce cooldown by 1 second'}
]
const mastery=p=>p.talents[3]||0
const abilitySeconds=(p,s)=>6+(fork(p,2)===1?2:0)+(s?.build[0]?.lv>=8?1:0)+lootStat(p,4)+(branch(p,2)>=4?2:0)+(p.empowered?2:0)+(p.talents[4]||0)
const rescueTicks=40
function fallenNear(s,p,radius=Infinity){
 let target
 for(const o of s.players){
  if(o===p||o.hp||o.offline||!(o.back>s.tick))continue
  const d=dist(o,p)
  if(d<=radius&&(!target||d<radius)){target=o;radius=d}
 }
 return target
}
const partyCount=s=>Math.max(1,s.players.reduce((n,p)=>n+!p.offline,0))
const classDelay=(s,p,job=p.profession)=>Math.min(6,2*s.players.filter(q=>q.id!==p.id&&!q.offline&&q.profession===job).length)
const abilityCooldown=(p,s)=>Math.max(4,(p.relic===2?15:20)-(p.talents[5]||0)+(s?classDelay(s,p):0)-branch(p,2)-(s?.policy===2?4:0))
const abilityRange=p=>(skillNode(p,0)==="wide"?2:0)+[4+mastery(p)+(p.rankLevel>=10?1:0),p.gun?8:1.35,4,5,3,2,6,7,5][p.profession]
const talentCap=12,talentLevels=[2,5,8]
const spentTalents=p=>p.talents.reduce((sum,n)=>sum+n,0)
function grantTalent(p){
 if(p.points+spentTalents(p)>=talentCap)return false
 p.points++
 return true
}
// Preserve the opening nights. Later raids gain coordinated attacks instead
// of unbounded health and one-hit damage against fixed-level defenders.
function threatLevel(day){
 if(day<=8)return day
 return 8+Math.round(12*(day-8)/(day+8))
}
// Bring regular enemies up to siege strength without stacking the storm wave multiplier.
const veteranRamp=day=>Math.min(.4,Math.max(0,day-11)*.045)+Math.min(.25,Math.max(0,day-20)/120)
const invasionTier=day=>Math.max(0,Math.min(85,day-15))/850+1.7*Math.max(0,Math.log2(day/100))
const extraRanks=day=>Math.min(6,Math.floor(invasionTier(day)))
function veteranEnemy(u,tier){
 if(!u.hp||!u.enemy||u.boss||u.kind==='King'||u.kind==='Guardian'||u.practiceTarget)return
 const level=peaceful(u)?0:u.horde?Math.min(1.25,tier):tier
 if((u.invasionTier||0)===level)return
 const heavy=u.captain||u.siege||u.beast||u.role==='breaker'||u.role==='shield'
 const army=heavy||u.escort||u.encounter||u.role==='artillery'||u.nightRaid
 const roaming=u.species!=null||u.raider||u.intercept
 const weight=heavy?2.6:army?1.65:roaming ? .38 : .7
 // Keep the original maximum for restores and changes of allegiance.
 u.baseLife??=u.max
 const max=Math.round(u.baseLife*(1+level*weight))
 u.hp=Math.max(1,Math.round(u.hp*max/u.max))
 u.max=max
 u.invasionTier=level
}
function veteranDamage(u,target,damage){
 if(!u.invasionTier||peaceful(u))return damage
 const factor=target.kind==='Hero' ? .055 : isSoldier(target) ? .27 : target.kind==='Keep' ? .09 : .15
 return Math.round(damage*(1+Math.min(8,u.invasionTier)*factor))
}
// Front-load the first approaches without multiplying the bonus per hero.
const openingBonus=s=>settling(s)||s.practice||s.day>=5?0:s.day<=2?2:1
const escortCount=(s,pressure,major)=>Math.min(14,2*partyCount(s)+Math.floor(threatLevel(s.day)/3)+pressure+(major?2:0)+openingBonus(s))
const reserveDelay=28*20
const reserveSize=r=>r.cleared?Math.floor(r.reserves/2):r.reserves
const raidLanes=r=>[r,r.flank,r.third,r.ambush].filter(Boolean)
// UI and combat share the same calendar, including after a developer day jump.
const hordeStart=40,hordeGap=220
function nextHorde(s){
 if(s.day<20||s.practice||s.guidedDefense||s.rules?.waves===0||s.rules?.patrols===0||!s.raid)return
 const {phase,daylight,night}=clockAt(s),elapsed=phase-daylight
 const wave=Math.max(0,Math.ceil((elapsed-hordeStart)/hordeGap)),at=hordeStart+wave*hordeGap
 if(night-at<260)return
 const tier=Math.min(6,Math.floor(Math.log2(s.day/20)*2.4)),party=partyCount(s)
 const fronts=Math.min(4,2+Math.floor(tier/2)+(party>3?1:0))
 const sides=[0,2,1,3].slice(0,fronts).map(offset=>(s.raid.side+wave+offset)%4)
 const strength=Math.min(1,(s.day-19)/18)
 const size=Math.max(6,Math.round(17+40*strength+4*tier+2*(party-1))-(s.raid.cleared?12:0)-(s.crownDay===s.day?10:0))
 return {tier,sides,size,seconds:Math.ceil((at-elapsed)/20)}
}
const raidVisible=s=>s.rules?.waves!==0&&s.raid&&s.tick>=s.raid.start-600&&(!!s.raid.push||!s.raid.cleared||
 !!s.raid.reserves||(s.raid.major||s.raid.flank||s.raid.sent)&&s.units.some(u=>u.hp&&u.escort===s.raid.leader))
const warCamp=c=>c.vault==null&&c.hp>0&&c.defenders>0&&!peaceful(c)
const siegeLifeMultiplier=5
const warScale=n=>1+.7*(n-1)
// Replace the lead ranks of a paid siege column, without adding extra units.
const counterPlans={
 archers:['shield','shield','raider','raider','mender'],
 healers:['shield','raider','raider','artillery','shield'],
 crowd:['shield','artillery','artillery','breaker','mender'],
 towers:['shield','breaker','artillery','breaker','shield'],
 farms:['forager','shield','forager','breaker','mender'],
 absent:['breaker','breaker','shield','raider','breaker']
}
const raidRoles={supply:'War wagon',forager:'Farm raider',scout:'Enemy scout',artillery:'Siege gunner',shield:'Shield guard',mender:'Spirit mender',breaker:'Siege brute',raider:'Flanking raider'}
function raidPoint(raid,depth){
 const {x,y}=raidSides[raid.side],offset=raid.offset||0
 return {x:x*depth+y*offset,y:y*depth+x*offset}
}
function rallyPoint(raid){
 return raidPoint(raid,raidSides[raid.side].x?6:3)
}
const contracts=[
 {name:'Harvest wagon',goods:[0,0,0,4,8],color:'#3da97e'},
 {name:'Timber wagon',goods:[32,0,3,0,0],color:'#d16b32'},
 {name:'Royal courier',goods:[0,18,6,0,0],color:'#8265ca'}
]
const cargoLabel=job=>job.goods.map((v,i)=>v?v+' '+goods[i]:'').filter(Boolean).join(' · ')
const postRadius=4
const postInterval=level=>Math.max(200,360-20*(level-1))
const defenseKinds=['Watchtower','Workshop','Snare']
const watchSight=b=>Math.min(16,10+2*b.lv)
const workshopDelay=b=>Math.max(40,110-10*b.lv)
const woodReserve=20
const towerRange=(s,b,watch=s.build)=>(s.day>=30&&b.lv>=4?3:0)+(s.build[0]?.lv>=10?1:0)+(b.pathType==='Marksman'?3:0)+(b.lv>=3?1:0)+(b.plan==="High Tower"?2:0)+(watch.some(o=>o.kind==='Watchtower'&&o.hp&&dist(o,b)<=4)?7:5)
const defenseRadius={Watchtower:4,Workshop:5,Snare:1.6}
const snareDamage=b=>24+12*b.lv
const costs={Road:[2],Bridge:[30],Watchtower:[35,15],Workshop:[45,20,3],Snare:[12,4],Reinforce:[10,4,1],Market:[30,15],Warehouse:[40,15],Outpost:[45,20],Farm:[25,5,0,3],Sawmill:[30,10],Chapel:[35,15,0,0,4],Frost:[30,15,4],Tower:[25,10],Barracks:[40,15],Wall:[8],Gate:[16,5],Lodge:[40,20],Blade:[0,10,3],Vitality:[0,5,0,4,2]}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const cell=(x,y)=>Math.round(x)+Math.round(y)*stride
// Static water is derived from the room seed. Only constructed spans need syncing.
const surroundings=['Riverlands','Pine forest','Mineral hills','Green valley','Island keep']
const worldSizes=[87,129,181,257]
const mapWidth=value=>worldSizes.includes(Number(value))?Number(value):87
const waterCache=new Map()
function landscape(s){
 const key=s.waterSeed+':'+s.width+':'+s.setting
 if(waterCache.has(key))return waterCache.get(key)
 const water=new Set(),spans=new Map(),bridges=[],rivers=[],lakes=[]
 const land={water,spans,bridges,rivers,lakes}
 if(waterCache.size>=16)waterCache.delete(waterCache.keys().next().value)
 waterCache.set(key,land)
 if(!s.waterSeed)return land
 let seed=s.waterSeed
 const roll=()=> (seed=seed*16807%2147483647)/2147483647
 const limit=(s.width-1)/2
 const vertical=roll()<.5,side=roll()<.5?1:-1
 const point=(u,v)=>vertical?{x:u,y:v}:{x:v,y:u}
 const add=(u,v)=>{
  const {x,y}=point(u,v)
  if(Math.max(Math.abs(x),Math.abs(y))<=limit)water.add(cell(x,y))
 }
 const island=s.setting===4
 const count=roll()<.5?1:2
 for(let j=0;j<count;j++){
  const sign=j?-side:side,phase=roll()*6.28
  const base=(island?27:s.setting===0?22:24)+Math.floor(roll()*2)+(limit-43)*.33
  const mid=island?0:Math.round(roll()*8)-4
  const river={vertical,sign,rows:[],mid}
  rivers.push(river)
  const crossings=[mid]
  for(const d of [-1,1]){
   crossings.push(d*Math.round(limit*(.57+.18*roll())))
   if(limit>60)crossings.push(d*Math.round(limit*.34))
  }
  for(let v=-limit;v<=limit;v++){
   const center=sign*Math.round(base+3*Math.sin(v*.13+phase)+1.5*Math.sin(v*.24+phase))
   const half=Math.sin(v*.17+phase)>.55?2:1
   const span={...point(center,v),vertical,half}
   river.rows.push(span)
   for(let u=center-half;u<=center+half;u++){
    add(u,v)
    const p=point(u,v)
    spans.set(cell(p.x,p.y),span)
   }
   if(crossings.includes(v))bridges.push({...span,stone:v===mid})
  }
  // A winding tributary leads out to each lake, away from the main roads.
  for(const dir of (count===1?[-1,1]:[roll()<.5?1:-1])){
   const v=dir*Math.round(limit*(.37+roll()*.06))
   const row=river.rows[v+limit],start=vertical?row.x:row.y
   const end=sign*Math.round(limit*.78),cy=v+dir*2
   for(let u=start;u!==end;u+=sign){
    const y=v+dir*Math.round(2*(u-start)/(end-start)+1.3*Math.sin(Math.PI*(u-start)/(end-start)))
    add(u,y);add(u,y+dir)
   }
   lakes.push(point(end,cy))
   for(let x=-4;x<=4;x++)for(let y=-3;y<=3;y++)
    if(x*x/16+y*y/9<=1)add(end+x,cy+y)
  }
 }
 if(island){
  for(const d of raidSides){
   for(let i=-19;i<=19;i++){
    const b={x:d.x*18+d.y*i,y:d.y*18+d.x*i,vertical:!!d.x,half:1}
    if(i===0)bridges.push({...b,moat:true})
    for(const k of deckTiles(b)){
     water.add(k)
     if(Math.abs(i)<16)spans.set(k,b)
    }
   }
  }
 }
 // Fill small pockets cut off at tributary junctions. All dry ground must
 // be reachable before any buildings or player bridges exist.
 const pitch=s.width+2,center=(limit+1)*(pitch+1)
 const tiles=new Uint8Array(pitch*pitch)
 for(let y=1;y<=s.width;y++)tiles.fill(1,y*pitch+1,y*pitch+1+s.width)
 const index=k=>center+k+Math.round(k/stride)*(pitch-stride)
 for(const k of water)tiles[index(k)]=0
 for(const b of bridges)for(const k of deckTiles(b))tiles[index(k)]=1
 floodGrid(tiles,new Int32Array(s.width*s.width),center,[1,-1,pitch,-pitch])
 for(let y=-limit;y<=limit;y++)for(let x=-limit;x<=limit;x++){
  if(tiles[center+x+y*pitch]!==2)water.add(cell(x,y))
 }
 return land
}
// The padded border is blocked (0). Mark open cells (1) on enqueue (2)
// so the queue needs at most one entry per playable tile.
function floodGrid(cells,queue,start,directions){
 let end=0
 if(cells[start]){cells[start]=2;queue[end++]=start}
 for(let i=0;i<end;i++){
  const k=queue[i]
  for(const step of directions){
   const n=k+step
   if(cells[n]===1){cells[n]=2;queue[end++]=n}
  }
 }
}
function deckTiles(b){
 return Array.from({length:2*b.half+1},(_,i)=>cell(b.x+(b.vertical?i-b.half:0),b.y+(b.vertical?0:i-b.half)))
}
function closedWater(s){
 const land=landscape(s),blocked=new Set(land.water)
 for(const b of [...land.bridges,...s.crossings])for(const k of deckTiles(b))blocked.delete(k)
 return blocked
}
function onShore(s,o){
 const water=landscape(s).water,k=cell(o.x,o.y)
 return !water.has(k)&&(water.has(k-1)||water.has(k+1)||water.has(k-stride)||water.has(k+stride))
}
function bridgeSite(s,x,y){
 const land=landscape(s),b=land.spans.get(cell(x,y))
 if(!b||[...land.bridges,...s.crossings].some(o=>dist(o,b)<3))return
 for(const sign of [-1,1]){
  const gap=(b.half+1)*sign
  const key=cell(b.x+(b.vertical?gap:0),b.y+(b.vertical?0:gap))
  if(land.water.has(key)||s.build.some(o=>cell(o.x,o.y)===key))return
 }
 return b
}
const upgradeHealth=120
const ageCaps=[2,3,5,7]
const upgradePrices=[[25,10,0],[45,20,3],[75,35,8],[120,55,15],[180,90,25],[260,140,40]]
const upgradeWeights={Wall:.3,Gate:.6,Farm:.8,Sawmill:.8,Barracks:1.2,Lodge:1.2,Chapel:1.2,Blacksmith:1.4,Keep:2.5}
const maxLevel=b=>b.kind==='Keep'?15:b.kind==='Blacksmith'?4:7
function upgradeCost(b){
 if(b.kind==='Keep'&&b.lv>=7&&b.lv<15){
  const n=b.lv-7
  return [720+80*n,380+40*n,115+15*n]
 }
 if(b.lv>=maxLevel(b))return []
 const bill=upgradePrices[b.lv-1].map(n=>Math.round(n*(upgradeWeights[b.kind]||1)))
 if(b.kind==='Keep'||b.kind==='Tower'&&b.lv<=2&&!b.plan)return bill
 const supply=['Barracks','Lodge','Chapel'].includes(b.kind)?4:
  ['Farm','Sawmill','Frost','Outpost','Windmill','Refinery','Infirmary'].includes(b.kind)?3:2
 const share=Math.ceil(bill[1]*.35)
 bill[0]-=share;bill[1]-=share
 if(supply===2)bill[2]+=Math.ceil(share/3)
 else bill.push(supply===3?Math.min(20,share):0,supply===4?Math.min(20,share):0)
 return bill
}
function upgradeGroup(s,b){
 return s.build.filter(o=>o.hp&&o.kind===b.kind&&o.plan===b.plan&&o.lv===b.lv&&!upgradeLock(s,o))
  .sort((a,c)=>dist(a,b)-dist(c,b)||a.id-c.id)
}
function demolitionRefund(s,b){
 const rate=b.lv===1&&b.hp===b.max&&s.tick-b.placedAt<300?1:.5
 const levels=warehouseLevels(s)-(b.kind==='Warehouse'?b.lv:0)
 return costs[b.plan||b.kind].map((n,k)=>Math.max(0,Math.min(Math.floor(n*rate),storageLimit(s,k,levels)-s.bag[k])))
}
const towerPaths={
 Fire:'Splash damage and burning',Ice:'Slows nearby targets',Lightning:'Chains to two more targets',
 Marksman:'Long range and critical hits',Cannon:'Heavy splash and armor piercing'
}
const towerPriority=f=>f.role==='artillery'||f.role==='breaker'||f.faction==='wing'||f.siege
const towerDamage=b=>14*b.lv*(b.pathType==='Cannon'?2:1)
const towerDelay=b=>(b.pathType==='Cannon'?2:1)*Math.max(12,19-b.lv)
const smithSilver=tier=>[0,0,0,5,12][tier]
function upgradeLock(s,b){
 if(b.lv>=maxLevel(b))return 'Maximum level'
 if(b.kind==='Keep'&&b.lv>=7){
  if(ageOf(s)<3)return 'Requires Imperial Age · U'
  if(s.policy==null)return 'Choose a kingdom specialization'
  return ''
 }
 if(b.lv>=ageCaps[ageOf(s)])return 'Requires '+ages[ageCaps.findIndex(cap=>cap>b.lv)]+' Age · U'
 if(b.kind==='Tower'&&b.lv>=5&&!b.pathType)return 'Choose a specialization'
 return ''
}
const mineTypes=[
 ['Small gold mine',1,12,0],['Small silver mine',1,0,6],
 ['Large gold mine',3,30,0],['Large silver mine',3,0,16],['Ancient mine',5,40,20]
]
const mineYield=(b,count=mineTypes[b.ore][1],s={})=>{
 const [,slots,gold,silver]=mineTypes[b.ore]
 return [gold,silver].map((n,i)=>boosted(Math.floor(n*(4+b.lv-1)*Math.min(slots,count)/(4*slots)),boon(s,i?'silverOre':'goldOre')+(s.realm==='lava'?35:0))+
  (i&&count&&s.blessings?.goldOre&&s.blessings.silverOre?2:0))
}
function claimLock(s,p,m){
 if(!ageOf(s))return 'Requires Bronze Age · U'
 if(dist(p,m)>3)return 'Move within 3 tiles'
 if(m.guarded||s.units.some(u=>u.enemy&&u.hp&&(u.mineGuard===m.id||!peaceful(u)&&dist(u,m)<5)))return 'Clear nearby enemies'
 return ''
}
const frontierKinds=['Stable','Academy','Trading Port','Signal Beacon','Tavern','Citadel']
const hireRoles={Stable:'Cavalry',Tavern:'Crossbowman'}
const frontierCost={Stable:[0,24,4,0,8],Tavern:[0,20,5]}
const drillCost=[0,35,12,0,8]
const cargoCost=[10,0,0,0,6]
function riverDock(s,b){
 for(const {rows} of landscape(s).rivers){
  const index=rows.findIndex(o=>dist(o,b)<=o.half+1)
  if(index>=0)return {rows,index}
 }
}
const civicKinds=[...landmarks,...frontierKinds,'Well','Windmill','Infirmary','Refinery','Ballista']
const civicRange={'War Bastion':8,'Royal Mint':5,'Astral Spire':6,Citadel:8,Windmill:4,Infirmary:5,Ballista:9}
function serviceValue(b,s){
 const key={Infirmary:'medicine',Ballista:'bolt',Citadel:'fort',Well:'water','Trading Port':'tradeWind'}[b.kind]
 const region=b.kind==='Well'?(s.realm==='desert'?-50:s.realm==='winter'?50:0):b.kind==='Trading Port'?(s.realm==='desert'?100:s.realm==='isles'?50:0):0
 if(landmarks.includes(b.kind))return civicValue(b)
 return boosted(civicValue(b),region+boon(s,key))
}
const civicValue=b=>({'War Bastion':38+12*b.lv,'Royal Mint':2+b.lv,'Astral Spire':1+b.lv*.5,Stable:b.lv+1,Tavern:b.lv+1,Academy:8+2*b.lv,'Signal Beacon':13+2*b.lv,'Trading Port':16+4*b.lv,Citadel:24+8*b.lv,Well:3+b.lv,Windmill:1+b.lv,Infirmary:12+6*b.lv,Refinery:3+b.lv,Ballista:55+20*b.lv})[b.kind]
const plans=new Map([
 ['War Bastion',['War Bastion',7,[110,55,20,0,15],'Fires at up to 4 enemies within 8 tiles every 3s.']],
 ['Royal Mint',['Royal Mint',7,[95,65,16,10],'Earn silver every 20s for each farm within 5 tiles, up to 4 farms.']],
 ['Astral Spire',['Astral Spire',7,[80,55,30,25],'Every 8s, shorten the remaining Z cooldown of heroes within 6 tiles.']],
 ['Stable',['Stable',3,[55,22,4,0,10],'Trains cavalry automatically every 20s. Ride 4 tiles for double damage.']],
 ['Academy',['Academy',4,[55,30,8,0,6],'Research army damage or march speed. Only the strongest of each applies while standing.']],
 ['Trading Port',['Trading Port',2,[40,14,3],'Build on a riverbank. Ship wood and food for gold in 30s.']],
 ['Signal Beacon',['Signal Beacon',2,[32,10,4],'Reveals distant enemies through fog and bad weather.']],
 ['Tavern',['Tavern',2,[34,12,0,4,6],'Trains crossbowmen automatically every 20s. Offers camp bounties.']],
 ['Citadel',['Citadel',5,[110,60,18,0,15],'Build 12+ tiles from home. Fires every 2s, heals soldiers and extends construction.']],
 ['Well',['Well',1,[22,6],'Draws water every 20 seconds.']],
 ['Windmill',['Windmill',2,[45,12,0,6],'Boosts farms within 4 tiles. Only the best mill applies.']],
 ['Infirmary',['Infirmary',2,[38,18,3,8,4],'Uses 1 water every 5s to heal up to three nearby soldiers or heroes.']],
 ['Refinery',['Refinery',3,[50,24,0,10],'Convert 12 gold and 2 water into silver on demand.']],
 ['Ballista',['Ballista',4,[65,25,12],'Fires every 4s at heavy enemies between 3 and 9 tiles. Prioritizes siege gunners.']],
 ['Hawkeye Lodge',['Lodge',2,[60,27,5,0,6],companies['Hawkeye Lodge'].desc+' · +25% HP and damage','warlord']],
 ['Ember Tower',['Tower',3,[85,50,8],'Deals half damage to nearby enemies on impact','dragon']],
 ['Blacksmith',['Blacksmith',2,[45,25,3],'Forge equipment and upgrade troop groups · I']],
 ['Orchard',['Farm',2,[45,20,0,5],'Farm with +2 food per harvest']],
 ['Twin Tower',['Tower',2,[38,20,6],'Fires at two enemies at once']],
 ['Veteran Hall',['Barracks',2,[50,22,4,0,6],companies['Veteran Hall'].desc+' · +25% HP and damage']],
 ['Timber Yard',['Sawmill',3,[50,25,5,8],'Produces 8 wood per level every 20s']],
 ['High Tower',['Tower',3,[45,28,9],'Range 7, or 9 with a Watchtower']],
 ['Legion Hall',['Barracks',3,[60,30,7,0,8],companies['Legion Hall'].desc]]
])
for(const [name,[,,cost]] of plans)costs[name]=cost
function blueprintLock(s,a){
 const path=landmarks.indexOf(a)
 if(path!==-1){
  if(s.policy!==path)return 'Requires '+policies[path][1]
  if(s.build.some(b=>b.kind===a&&b.hp))return 'Already built · One per kingdom'
 }
 const key=plans.get(a)?.[4]
 return key&&!s.relicsWon?.includes(key)?'Defeat '+bosses[key][0]:''
}
function placementError(s,p,a,{x,y}){
 const edge=(s.width-1)/2
 if(s.lairs?.some(o=>!o.cleared&&o.x===x&&o.y===y))return 'Wildlife habitat'
 if(s.sanctuaries?.some(o=>!o.cleared&&Math.abs(o.x-x)<=3&&Math.abs(o.y-y)<=3))return 'Ancient shrine'
 if(s.shrines?.some(o=>!o.cleared&&o.x===x&&o.y===y))return 'Ancient shrine'
 const lock=blueprintLock(s,a)
 if(lock)return lock
 if(plans.has(a)&&s.build[0].lv<plans.get(a)[1])return 'Requires Keep Lv '+plans.get(a)[1]
 if(!Number.isInteger(x)||!Number.isInteger(y)||Math.max(Math.abs(x),Math.abs(y))>edge-1)return 'Outside build area'
 if(dist(p,{x,y})>5){
  if(a==='Outpost')return 'Build within 5 tiles of your hero'
  if(!s.build.some(b=>b.hp&&dist(b,{x,y})<=(b.kind==='Citadel'?8:b.kind==='Outpost'?5:-1)))return 'Build within 5 tiles of your hero or an outpost'
 }
 if(a==='Trading Port'&&!riverDock(s,{x,y}))return 'Choose a riverbank'
 if(a==='Citadel'&&Math.hypot(x,y)<12)return 'Build at least 12 tiles from the keep'
 if(a==='Bridge'){
  if(!bridgeSite(s,x,y))return 'Pick open river water with clear banks'
  return s.bag[0]<costs.Bridge[0]?'Need 30 wood':''
 }
 if(landscape(s).water.has(cell(x,y)))return 'Water · Build a bridge instead'
 const here=o=>cell(o.x,o.y)===cell(x,y)
 const old=s.build.find(here)
 if(old&&!(a==='Gate'&&old.kind==='Wall'))return 'Already built here'
 if(x===0&&y===2)return 'Reserved for respawning'
 if(Math.abs(x)<2&&Math.abs(y)<2)return 'Too close to the keep'
 if(s.mines?.some(here))return 'Reserved for resources'
 if(s.cart&&here(s.cart))return 'Caravan on tile'
 if(s.treasures?.some(o=>!o.restored&&here(o)))return 'Abandoned village'
 if(s.chests.some(here)||s.camps.some(c=>here(c)||c.project&&here(c.project)||c.town?.some(here)))return 'Chest or camp here'
 if(s.units.some(u=>u.enemy&&!peaceful(u)&&u.hp&&here(u)))return 'Enemy on tile'
 const cost=costs[a],i=cost.findIndex((v,i)=>v>s.bag[i])
 return i<0?'':'Need '+(cost[i]-s.bag[i])+' more '+goods[i]
}
// The preview and server resolve the same axis, gaps and total price.
function wallPlan(s,p,start,end,kind='Wall'){
 const edge=(s.width-1)/2
 const tiles=[]
 if(![start.x,start.y,end.x,end.y].every(n=>Number.isInteger(n)&&Math.abs(n)<edge))
  return {tiles,error:'Outside build area'}
 const dx=end.x-start.x,dy=end.y-start.y,horizontal=Math.abs(dx)>=Math.abs(dy)
 let error=''
 for(let i=0;i<=Math.max(Math.abs(dx),Math.abs(dy));i++){
  const x=start.x+(horizontal?i*Math.sign(dx):0),y=start.y+(horizontal?0:i*Math.sign(dy))
  if(kind==='Road'?s.paths.some(o=>o.x===x&&o.y===y):s.build.some(b=>b.x===x&&b.y===y&&(b.kind==='Wall'||b.kind==='Gate')))continue
  const tile={x,y}
  tile.error=placementError(s,p,kind,tile)
  error ||= tile.error
  tiles.push(tile)
 }
 const wood=tiles.length*costs[kind][0]
 if(!tiles.length)error='Already built here'
 if(!error&&wood>s.bag[0])error='Need '+(wood-s.bag[0])+' more Wood'
 return {tiles,wood,error}
}
const beaconGoals=[
 ['caches',3,'Chest','Recover camp caches','Defeat a camp and hold E at its chest.'],
 ['banners',2,'Ogre','Capture raid banners','Defeat the banner captain before dawn.'],
 ['crowns',1,'King','Claim the crown','Defeat a night boss.']
]
const beaconReady=s=>s.practice||beaconGoals.every(([k,n])=>s[k]>=n)
const beaconActive=s=>!!s.beacon&&!s.beacon.wonAt
const beaconDuration=1200
const surgeTimes=[0,300,600,800]
// The calendar can jump independently of the monotonic combat and network tick.
function clockAt(s){
 const daylight=(s.rules?.daySeconds??90)*20,night=(s.rules?.nightSeconds??60)*20
 const cycle=daylight+night,elapsed=s.tick-(s.origin??0)
 return {daylight,night,cycle,phase:elapsed%cycle,day:1+Math.floor(elapsed/cycle)}
}
const gatherTime=s=>Math.max(1,Math.round((s.rules?.gather??gatherTicks)/(1+boon(s,'swift')/100)))
function devFields(s,p){
 const clock=clockAt(s)
 return {
  scenario:['World event',0,['Keep schedule',...eventKeys.map(k=>worldEvents[k][0])]],
  day:['Current day',s.day,1,9999],
  night:['Phase',+s.night,['Daylight','Night']],
  left:['Seconds left',s.left,1,3600],
  daySeconds:['Daylight (s)',clock.daylight/20,5,3600],
  nightSeconds:['Night (s)',clock.night/20,5,3600],
  limit:['Final day · 0 endless',s.rules?.limit??0,0,9999],
  climate:['Weather',s.rules?.climate??0,['Seasonal',...calendar.map(w=>w.name)]],
  ...Object.fromEntries(goods.map((name,i)=>[name,[name,s.bag[i],0,Number.MAX_SAFE_INTEGER]])),
  gather:['Gather (50 ms ticks)',s.rules?.gather??gatherTicks,1,200],
  regrow:['Regrowth (s)',s.rules?.regrow??100,1,3600],
  ...Object.fromEntries(forgeMaterials.map((name,i)=>[name,[name,s.materials?.[i]??0,0,Number.MAX_SAFE_INTEGER]])),
  ...Object.fromEntries(gearNames.map((name,i)=>[name,[name,gearRank(s,p,i),grades]])),
  level:['Team level',s.heroLevel,1,maxHeroLevel],
  blade:['Your attack level',p.blade,1,999],
  points:['Your talent points',p.points,0,talentCap-spentTalents(p)],
  health:['Your HP (%)',Math.ceil(100*p.hp/p.max),p.hp?1:0,100],
  keep:['Keep HP (%)',Math.ceil(100*s.build[0].hp/s.build[0].max),1,100],
  strength:['Army strength (%)',s.strength,60,100],
  repairs:['Restore buildings',0,['Unchanged','Full health']],
  troops:['Reinforcements',0,['None','Guard','Archer','Healer','Villager']],
  count:['Units to add',1,1,20],
  damage:['Allied damage (%)',s.rules?.damage??100,0,1000],
  enemyDamage:['Enemy damage (%)',s.rules?.enemyDamage??100,0,1000],
  waves:['Night raids',s.rules?.waves??1,['Off','On']],
  patrols:['Random spawns',s.rules?.patrols??1,['Off','On']],
  boss:['Boss encounters',s.rules?.boss??1,['Off','On']],
  escortCount:['Main escorts · 0 auto',s.rules?.escortCount??0,0,20]
 }
}
function match(random=Math.random,checkpoint=null,allowDev=false,size=87,routePhase=0,network=null,chronicles=false,keepOnly=chronicles){
 const saved=checkpoint?JSON.parse(checkpoint):null
 const width=mapWidth(saved?saved.state?.width:size),edge=(width-1)/2,chartWords=Math.ceil(width/32)
 // A one-cell border lets the flood fill skip bounds checks. Zero means
 // blocked, except for the keep. Only allocate the grid if a raider needs it.
 const pitch=width+2,center=(edge+1)*(pitch+1)
 const routeIndex=k=>center+k+Math.round(k/stride)*(pitch-stride)
 const directions=[1,-1,pitch,-pitch]
 if(network)Object.assign(network,{routeMs:0,rebuilds:0,pending:false})
 let routeJob,routeDirty=true
 let routeGrid,penalties,exposureGrid,exposureQueue,routeQueued,routeQueue
 let pathSeen,pathParent,pathQueue,pathStamp=1
 // Dirty flags survive skipped network publications. They never enter saves.
 const dirty=new Set(['nodes','sight','chart','bag','studies'])
 function harvestNode(node,levels){
  const amount=takeHarvest(s,node,levels)
  if(amount)dirty.add('nodes')
  return amount
 }
 let flooded=new Set()
 let blocks=new Map(), routes,exterior,seq=0
 const s={width,crossings:[],heroLevel:1,xp:0,mobileVillage:true,studies:[],deliveries:0,tradeDay:0,camps:[],chests:[],cleared:0,crowns:0,pings:[],tick:0,day:1,night:false,left:90,bag:[100,40,12,20,24],strength:100,rationTarget:100,players:[],nodes:[],build:[],units:[],fx:[],kills:0,banners:0,caches:0}
 function make(kind,x,y,hp){
  if(['Imp','Ogre','Slime','King','Flare'].includes(kind)&&flooded.has(cell(x,y))){
   const dry=freeSpot(x,y,new Set())
   if(dry)({x,y}=dry)
  }
  return {kind,x,y,hp,max:hp,id:++seq,lv:1,cd:0}
 }
 function build(kind,x,y,hp){
  let b=make(kind,x,y,hp)
  if(kind==='Wall'||kind==='Gate')exterior=null
  blocks.set(cell(x,y),b);s.build.push(b);routeDirty=true
  return b
 }
 function coverResource(b){
  const index=s.nodes.findIndex(n=>n.x===b.x&&n.y===b.y)
  if(index>=0){b.coveredNode=s.nodes.splice(index,1)[0];dirty.add('nodes')}
 }
 function buildWalls(tiles,builder){
  for(const {x,y} of tiles)coverResource(Object.assign(build('Wall',x,y,240),{builder,placedAt:s.tick}))
  // Move allies once, after the entire new line is impassable.
  const allies=[...s.players,...s.units.filter(u=>!u.enemy)]
  const taken=new Set(allies.map(u=>cell(u.x,u.y)))
  for(const u of allies){
   const key=cell(u.x,u.y)
   if(blocks.get(key)?.kind!=='Wall')continue
   const spot=freeSpot(Math.round(u.x),Math.round(u.y),taken)||{x:0,y:2}
   Object.assign(u,spot)
   taken.add(cell(spot.x,spot.y))
   if(u.post&&cell(u.post.x,u.post.y)===key)u.post=spot
  }
 }
 let home
 function newFortress(){
  home=build('Keep',0,0,1500)
  if(keepOnly){s.keepOnly=true;s.priority='Balanced'}
  else for(let x=-7;x<=7;x++)for(let y=-4;y<=4;y++){
   if(Math.abs(x)==7||Math.abs(y)==4)build(x*y?'Wall':'Gate',x,y,x*y?240:720)
  }
  const roll=random()
  s.townSeed=Math.floor(roll*1000000)
  s.setting=s.townSeed%surroundings.length
  if(chronicles){
   s.realm=pick(Object.keys(realms))
   const [resource,delta,setting]={winter:[4,12],lava:[2,8,2],forest:[0,30,1],desert:[3,-10],isles:[0,40,4],curse:[1,30],dragon:[1,20]}[s.realm]
   s.bag[resource]+=delta
   if(setting!=null)s.setting=setting
  }
  s.waterSeed=1+s.townSeed
  flooded=closedWater(s)
  if(!keepOnly)for(const [x,y] of townTowers(s.townSeed))build('Tower',x,y,400).starter=true
  // A nearby spring and berry bush give each map a route to the first farm.
  const side=roll<.5?-1:1
  s.nodes.push({x:side*10,y:2,k:3,ready:0},{x:-side*10,y:-2,k:4,ready:0})
  // Leave the central build plots and the main roads clear.
  if(keepOnly)for(const [x,y,k] of [[-6,3,0],[-7,2,0],[6,-3,0],[7,-2,1],[-5,-4,2],[5,4,4],[-6,-3,3]]){
   if(!flooded.has(cell(x,y)))s.nodes.push({x,y,k,ready:0})
  }
  for(let i=0;i<260;i++){
   let x=Math.round(random()*42)-21,y=Math.round(random()*42)-21
   if(Math.abs(x)<=8&&Math.abs(y)<=5||s.nodes.some(n=>Math.abs(n.x-x)<=1&&Math.abs(n.y-y)<=1))continue
   s.nodes.push({x,y,k:i%2?0:1+i/2%4,ready:0})
  }
  expedition();planRaid()
 }
 // Camps launch raiders until the squad clears them. Each drops a shared cache.
 // Keep the entire six-tile city perimeter clear of the starting fortress.
 function capitalSite(x,y){
  const gap=Math.max(22,Math.round(edge*.42))
  const occupied=[...s.camps,...s.chests,...(s.provinces||[]),...(s.treasures||[]),...(s.mines||[]),...s.build]
  for(let r=0;r<=edge;r++)for(let i=-r;i<=r;i++)for(const j of (r===0?[0]:[-r,r])){
   for(const [a,b] of [[x+i,y+j],[x+j,y+i]]){
    if(Math.max(Math.abs(a),Math.abs(b))>edge-7||Math.hypot(a,b)<gap)continue
    const pos={x:a,y:b}
    if(occupied.some(o=>dist(o,pos)<(o.kind==='Camp'?16:7)))continue
    if([-1,0,1].some(dx=>[-1,0,1].some(dy=>!pass(a+dx,b+dy))))continue
    return pos
   }
  }
 }
 function capitalStart(i){
  // Rotate five spaced directions and vary their depth for each new map.
  const seed=s.townSeed||0
  const angle=(seed*.61803398875+i/5)*2*Math.PI
  const r=Math.max(25,edge*(.50+.31*((seed*(i+13)*.41421356)%1)))
  return capitalSite(Math.round(Math.cos(angle)*r),Math.round(Math.sin(angle)*r))
 }
 function expedition(){
  dirty.add('nodes')
  for(let i=0;i<3;i++){
   const pos=capitalStart(i)
   if(!pos)continue
   s.nodes=s.nodes.filter(n=>dist(n,pos)>2.3)
   let camp={...make('Camp',pos.x,pos.y,150+30*threatLevel(s.day)),enemy:true,next:s.tick+1200,dispatchDay:s.day,defenders:0}
   s.camps.push(camp)
   const taken=new Set([cell(pos.x,pos.y)])
   for(let [dx,dy,k] of [[-2,0,'Imp'],[2,0,'Imp'],[0,2,'Imp'],[0,-2,'Ogre']]){
    let spot=freeSpot(pos.x+dx,pos.y+dy,taken)
    if(!spot)continue
    taken.add(cell(spot.x,spot.y))
    camp.defenders++
    s.units.push({...make(k,spot.x,spot.y,(k=='Ogre'?112:48)+threatLevel(s.day)*6),enemy:true,camp:camp.id,post:spot})
   }
  }
 }
 function planRaid(){
  const previous=s.raid?.side
  const side=previous==null?Math.floor(random()*4):(previous+1+Math.floor(random()*3))%4
  const {daylight,phase}=clockAt(s)
  s.raid={side,previous,start:s.tick+daylight-phase}
 }
 // Each hostile realm funds its own expeditions. Unspent stores survive dawn.
 function provisionWar(){
  if(s.day<10||s.rules?.waves===0)return
  for(const c of s.camps){
   if(!warCamp(c)||c.supplyDay===s.day)continue
   c.supplyDay=s.day
   const mines=s.mines.filter(m=>m.domain===c.id).length
   if(!c.town?.some(b=>b.disabled&&b.kind==='Market'))c.warGold=Math.min(30,(c.warGold||0)+2+(c.level||1)+mines*4)
   if(!c.town?.some(b=>b.disabled&&b.kind==='Farm'))c.warFood=Math.min(18,(c.warFood||0)+2+(c.level||1))
  }
 }
 function recon(){
  const r=s.raid
  if(r.scout||r.pattern)return
  const camps=s.camps.filter(c=>warCamp(c)&&c.warGold>=2&&c.warFood>=1)
  if(!camps.length)return
  const c=camps[s.day%camps.length]
  const side=Math.abs(c.x)>Math.abs(c.y)?(c.x>0?1:3):(c.y>0?2:0)
  const point=raidPoint({side},15),pos=arrivalSpot(point.x,point.y)
  if(!pos)return
  c.warGold-=2;c.warFood--
  const scout={...make('Imp',pos.x,pos.y,110),role:'scout',house:c.faction,enemy:true,sourceCamp:c.id,scoutDay:s.day}
  s.units.push(scout);r.scout=scout.id;r.scoutSide=side
  announce('Enemy scout · '+raidSides[side].name+' · Intercept before the report')
 }
 function observe(f,t,guards){
  if(f.scoutDay!==s.day||s.raid.pattern||!s.camps.some(c=>c.id===f.sourceCamp&&warCamp(c))){f.hp=0;return}
  if(dist(f,home)>10){
   const goal=acrossWater(f,home)?riverStep(f):home
   move(f,goal.x-f.x,goal.y-f.y,.055);return
  }
  f.reportAt??=t+120
  if(t<f.reportAt)return
  // Only a living scout can report what was visible within its radius.
  const nearby=o=>o.hp&&dist(f,o)<12
  const troops=guards.filter(u=>isSoldier(u)&&nearby(u))
  const ranged=troops.filter(u=>u.kind==='Archer').length
  const towers=s.build.filter(b=>nearby(b)&&b.kind==='Tower').length
  const farms=s.build.filter(b=>nearby(b)&&b.kind==='Farm')
  const medics=troops.filter(u=>u.kind==='Healer'&&u.specialty!=='Mage')
  const exposed=farms.find(b=>!troops.some(u=>dist(u,b)<4))
  const cluster=troops.length>=5&&troops.some(u=>{
   let count=0
   for(const v of troops)if(dist(u,v)<3&&++count>=5)return true
   return false
  })
  const plan=medics.length>=2?'healers':ranged>=3&&ranged*2>=troops.length?'archers':
   cluster?'crowd':farms.length>=2&&exposed?'farms':towers>=2?'towers':
   !s.players.some(p=>!p.offline&&nearby(p))&&nearby(home)?'absent':null
  const intel={healers:'raider',archers:'shield',crowd:'artillery',farms:'forager',towers:'breaker',absent:'breaker'}[plan]
  if(intel){
   const source=s.camps.find(c=>c.id===f.sourceCamp)
   source.report={role:intel,expires:s.day+2}
   if(intel==='forager')source.report.farm=exposed.id
   s.raid.counter={plan,source:source.id,farm:source.report.farm}
   s.raid.intel=intel
   announce('Scout reported · '+raidRoles[intel])
  }
  f.hp=0
 }
 // Each paid order has one cart. Its position and destination survive a save,
 // while its temporary walking route stays out of network snapshots.
 const convoyRoutes=new WeakMap()
 function muster(r){
  const force=[]
  r.orders=[]
  for(const c of s.camps){
   if(!warCamp(c)||!(c.warGold>=4&&c.warFood>=3))continue
   const report=c.report?.expires>=s.day?c.report:null
   const doctrine={orc:'breaker',ice:'mender',goblin:'shield',undead:'artillery',demon:'breaker'}
   const tactic=report?.role||(s.realm&&doctrine[c.faction])||((s.day+c.id)%2?'breaker':'shield')
   const siege=tactic==='artillery'||(!report&&c.level>=3&&c.warGold>=7)
   const role=siege&&c.warGold>=7?'artillery':tactic==='artillery'?'mender':tactic
   const price=role==='artillery'?7:4
   c.warGold-=price;c.warFood-=3
   // Profitable kingdoms can fund permanent training, once per day.
   if(c.warGold>=6&&c.warFood>=4&&(c.drill||0)<3&&c.drillDay!==s.day){
    c.warGold-=6;c.warFood-=4;c.drill=(c.drill||0)+1;c.drillDay=s.day
   }
   const order={source:c.id,house:c.faction,role,rank:c.drill||0,farm:report?.farm}
   force.push(role);r.orders.push(order)
   // Instant night starts have no preparation phase.
   if(s.night)continue
   const side=Math.abs(c.x)>Math.abs(c.y)?(c.x>0?1:3):(c.y>0?2:0)
   const offset=Math.sign(raidSides[side].x?c.y:c.x)*3||5
   const rally=raidPoint({side,offset},12)
   const dest=arrivalSpot(rally.x,rally.y)
   const start=freeSpot(c.x,c.y,new Set([cell(c.x,c.y)]))
   if(!dest||!start){order.failed=true;continue}
   const wagon={...make('Imp',start.x,start.y,115+8*threatLevel(s.day)+22*order.rank),
    role:'supply',enemy:true,sourceCamp:c.id,house:c.faction,load:role,dest,travel:0,dispatch:s.day}
   // The forecast covers only the last 30 seconds of transport. Distant
   // capitals stage supplies on the same walkable road before it starts.
   const road=pathTo(wagon,dest)
   if(road.length>22){
    Object.assign(wagon,road[road.length-23])
    convoyRoutes.set(wagon,road.slice(-22))
   }else if(road.length)convoyRoutes.set(wagon,road)
   order.cart=wagon.id
   s.units.push(wagon)
  }
  if(!s.night&&force.length)announce('Intercept war wagons before dusk · M')
  return force
 }
 function advanceWagon(f,t){
  if(f.dispatch!==s.day||s.raid.leader||s.rules?.waves===0){f.hp=0;return}
  if(f.readyAt||f.retry>t)return
  if(dist(f,f.dest)<.12){f.readyAt=t;return}
  let route=convoyRoutes.get(f)
  if(!route?.length||!pass(route[0].x,route[0].y)||blocks.has(cell(route[0].x,route[0].y))){
   route=pathTo(f,f.dest)
   if(!route.length){f.retry=t+60;return}
   convoyRoutes.set(f,route)
  }
  const n=route[0],d=dist(f,n),speed=f.slow>t?.02:.045
  move(f,n.x-f.x,n.y-f.y,Math.min(speed,d))
  f.travel+=d-dist(f,n)
  if(dist(f,n)<.001)route.shift()
 }
 function checkOrders(r,dusk){
  if(!r.orders?.length||r.leader)return
  let lost=0
  for(const order of r.orders){
   if(order.cancelled)continue
   const cart=order.cart&&s.units.find(u=>u.id===order.cart)
   const friendly=!s.camps.some(c=>c.id===order.source&&warCamp(c))
   if(order.failed||friendly||order.cart&&(!cart?.hp||dusk&&!cart.readyAt)){
    order.cancelled=true;lost++
    if(r.counter?.source===order.source)r.counter.stopped=true
   }
   if(cart&&(dusk||order.cancelled))cart.hp=0
  }
  if(!lost)return
  r.force=r.orders.filter(o=>!o.cancelled).map(o=>o.role)
  r.pressure=Math.min(4,r.force.length)
  sizeRaid()
  announce('Hostile formations cancelled · '+lost)
 }
 // Commit the forecast once. Construction after the warning can counter the attack.
 function scoutRaid(){
  const r=s.raid
  if(r.pattern||r.leader)return
  const major=s.day%5===0
  if(s.day>=10&&!s.practice&&!s.guidedDefense&&!s.rules?.escortCount&&s.rules?.waves!==0){
   r.command=warDraw(s.townSeed,s.day,0x51a)
   r.omen=warDraw(s.townSeed,s.day,0xf019)
  }
  if(s.day>=2){
   const pool=Object.keys(factions).slice(0,Math.min(7,Math.ceil(s.day/2)))
   r.faction=pick(pool.length>1?pool.filter(k=>k!==s.lastFaction):pool)
   s.lastFaction=r.faction
  }
  provisionWar()
  r.force=s.day>=10?muster(r):[]
  if(r.counter&&!r.orders?.some(o=>o.source===r.counter.source))r.counter.stopped=true
  const pressure=Math.min(4,r.force.length)
  const lanes=[]
  for(let side=0;side<4;side++){
   const d=raidSides[side],depth=d.x?7:4,width=d.x?2:5
   for(let offset=-width;offset<=width;offset++){
    let score=side===r.previous?30:0
    for(const b of s.build){
     const forward=d.x*b.x+d.y*b.y,lateral=Math.abs(d.y*b.x+d.x*b.y-offset)
     if(forward<depth-3)continue
     if(!lateral&&forward>=depth&&b.kind!=='Snare')score+=b.hp
     if(['Tower','Frost','Watchtower'].includes(b.kind)&&lateral<4)score+=(4-lateral)*45*b.lv
    }
    lanes.push({side,offset,score:score+random()*5})
   }
  }
  lanes.sort((a,b)=>a.score-b.score)
  const main=s.day===1?{side:r.side,offset:0}:lanes[0]
  const pattern=major?'Grand invasion':s.day===1?'Vanguard':['Shield march','Spirit march','Siege column'][(s.day-2)%3]
  const roles=major?['breaker','shield','mender']:pattern==='Shield march'?['shield']:pattern==='Spirit march'?['shield','mender']:pattern==='Siege column'?['breaker','shield']:[]
  // Remember the scouted alternatives so a roster change never rerolls a lane.
  r.options=[]
  for(const lane of lanes)if(lane.side!==main.side&&!r.options.some(o=>o.side===lane.side))
   r.options.push({side:lane.side,offset:lane.offset})
  Object.assign(r,{side:main.side,offset:main.offset,pattern,pressure,roles,major})
  r.beasts=trophies.map(t=>t.beast).slice(0,Math.floor(s.day/2))
  sizeRaid()
 }
 function sizeRaid(){
  const r=s.raid,n=partyCount(s),{pressure,major}=r
  if(!r.options)return
  if(r.sent==null&&s.day>=9&&clockAt(s).night>=reserveDelay+400){
   r.reserves=Math.min(12,2+Math.floor(threatLevel(s.day)/4)+Math.floor(n/2)+Math.floor(pressure/2)+(major?1:0))
  }
  // Spend the late-game budget in two waves, with a bounded number of
  // simultaneous units. Party changes affect only troops not yet dispatched.
  if(s.day>=10&&!s.rules?.escortCount){
   const base=7+Math.min(8,Math.floor((s.day-10)/4))+(major?3:0)
   const ranks=extraRanks(s.day)
   const budget=Math.round((base+6*ranks)*warScale(n))+2*(r.force?.length||0)
   if(r.reserves!=null)r.reserves=Math.min(36,Math.ceil(budget*.36))
   if(r.leader)return
   r.budget=budget
   const total=Math.min(54,budget-(r.reserves||0))
   delete r.flank;delete r.third
   const fronts=n>=5||major&&n>=3||ranks>=4?3:n>=2||major||ranks>=2?2:1
   const count=Math.floor(total/fronts)
   r.count=total-count*(fronts-1)
   if(fronts>=2)r.flank={...r.options[0],count}
   if(fronts===3)r.third={...r.options[1],count}
   return
  }
  if(r.leader)return
  if(settling(s)&&!s.rules?.escortCount){
   r.count=Math.min(14,n+s.day-1)
   delete r.flank;delete r.third
   return
  }
  r.count=s.rules?.escortCount||escortCount(s,pressure,major)
  delete r.flank;delete r.third
  if(major||n>=2&&s.day>=3){
   // Split ordinary assaults across two sides, keeping early raids manageable.
   const count=major?2+n+Math.floor(pressure/2):Math.max(2,Math.floor(r.count*.4))
   if(!major&&!s.rules?.escortCount)r.count=Math.max(2,r.count-count+1)
   r.flank={...r.options[0],count}
   if(major&&n>=5){
    r.third={...r.options[1],count:Math.floor(count/2)}
    r.flank.count-=r.third.count
   }
  }
 }
 function checkAmbush(r,t){
  const n=partyCount(s),elapsed=t-r.start
  if(s.day<3||!r.leader||!r.options||r.ambush?.sent)return
  if(n<2||r.cleared){delete r.ambush;return}
  if(r.ambush){
   if(t<r.ambush.at)return
   const a=r.ambush
   a.sent=true
   a.count=Math.min(a.count,n+1)
   sendEscorts(a,a.count)
   announce('Flank attack'+' · '+raidSides[a.side].name)
   return
  }
  if(elapsed<160||elapsed>400||t%20||s.left<=10)return
  const heroes=s.players.filter(p=>!p.offline&&p.hp)
  const guards=s.units.filter(u=>u.hp&&isSoldier(u))
  // Exploit expeditions and heroes concentrating on a single approach.
  const lanes=raidLanes(r)
  const distracted=heroes.filter(p=>dist(p,home)>12||lanes.some(l=>dist(p,rallyPoint(l))<3))
  if(distracted.length<Math.ceil(n*.6))return
  const options=r.options.filter(o=>!lanes.some(l=>l.side===o.side))
  let choice,best=Infinity
  for(const lane of options){
   const gate=rallyPoint(lane)
   if(nearest(gate,heroes,5))continue
   const score=guards.filter(g=>dist(g,gate)<5).length
   if(score<best){best=score;choice=lane}
  }
  if(!choice)return
  r.ambush={...choice,count:Math.min(5,n+1),at:t+120}
  announce('Flank attack in 6s'+' · '+raidSides[choice.side].name)
 }
 // Solo siege crews deploy outside the gate. A nearby hero lets the
 // garrison focus fire without the usual volley limit.
 function siegePressure(finale=false){
  return partyCount(s)===1&&!s.practice&&!s.guidedDefense?finale?10:Math.min(10,Math.max(0,s.day-10)):0
 }
 function commandGuard(r,start){
  if(r.command==null)return
  const roles=[['shield','breaker'],['hunter','hunter'],['forager','mender'],['ram','ram'],['shield','artillery']][r.command]
  const farms=s.build.filter(b=>b.kind==='Farm'&&b.hp).sort((a,b)=>dist(start,a)-dist(start,b))
  const royals=r.omen===3?r.orders.filter(o=>!o.cancelled&&!o.failed):[]
  const d=raidSides[r.side]
  for(const [i,role] of [...roles,...royals.map(()=>'shield')].entries()){
   if(!hostileRoom(180))break
   const offset=(i%2?1:-1)*(2+Math.floor(i/2))
   const x=start.x+d.y*offset,y=start.y+d.x*offset
   if(Math.max(Math.abs(x),Math.abs(y))>edge)continue
   const u=make(role==='hunter'?'Imp':'Ogre',x,y,180+12*threatLevel(s.day))
   Object.assign(u,{enemy:true,escort:r.leader,lane:rallyPoint(r)})
   if(role==='ram')u.beast='Ram'
   else if(role==='hunter')u.pursuer=true
   else u.role=role
   if(role==='forager')u.farm=farms[0]?.id
   if(i>=2){u.house=royals[i-2].house;u.sponsor=royals[i-2].source}
   s.units.push(u)
  }
 }
 function launchRaid(){
  scoutRaid()
  const r=s.raid,{name}=raidSides[r.side]
  checkOrders(r,true)
  const baseHp=190+35*threatLevel(s.day)+95*(partyCount(s)-1)+25*r.pressure
  const hp=settling(s)?Math.round(baseHp*(.25+.2*s.day)):baseHp
  const start=raidPoint(r,edge)
  const captain={...make('Ogre',start.x,start.y,hp),enemy:true,captain:true,lane:s.day>1?rallyPoint(r):null}
  const pressure=siegePressure()
  if(pressure)captain.battery=pressure
  s.units.push(captain)
  r.leader=captain.id
  if(r.command!=null){
   captain.command=r.command
   commandGuard(r,start)
  }
  const lanes=raidLanes(r)
  for(const [i,lane] of lanes.entries()){
   const paid=r.orders?.filter(o=>!o.cancelled)||r.force||[]
   sendEscorts(lane,lane.count,paid.filter((_,j)=>j%lanes.length===i))
  }
  for(const [i,beast] of (r.beasts||[]).entries()){
   const d=raidSides[r.side],offset=[-2,2,0][i]
   const unit=make(beast==='Ram'?'Ogre':'Imp',start.x+d.y*offset,start.y+d.x*offset,[55,150,65][i]+5*threatLevel(s.day))
   s.units.push({...unit,beast,enemy:true,lane:rallyPoint(r)})
  }
  announce(name+' · '+r.pattern+(r.flank?' + '+raidSides[r.flank.side].name+' flank':' · Defeat the captain'))
 }
 function sendEscorts(lane,count,formation=[]){
  const r=s.raid,d=raidSides[lane.side],ambush=lane===r.ambush,origin=raidPoint(lane,ambush?18:edge)
  for(let i=0;i<count;i++){
   const offset=(1+Math.floor(i/2))*(i%2?1:-1)
   const ranks=extraRanks(s.day)
   const specialist=ranks>=2&&i%8===3?'artillery':ranks>=3&&i%8===5?'mender':ranks>=4&&i%8===7?'breaker':null
   const order=formation[i]
   const role=ambush?'raider':order?.role||order||specialist||r.roles[i%4]
   const kind=role==='breaker'||role==='artillery'?'Ogre':role?'Imp':i%2?'Imp':'Slime'
   const health=role==='breaker'?145:role==='shield'?95:role==='artillery'?110:role==='mender'?55:50
   const faction=!ambush&&!specialist&&!formation[i]&&i%2===0?r.faction:undefined
   const hp=health+8*threatLevel(s.day)
   const spot=arrivalSpot(origin.x+d.y*offset,origin.y+d.x*offset)
   if(!spot)continue
   const escort=make(kind,spot.x,spot.y,Math.round(hp*(['goblin','wing','burrow','undead'].includes(faction)?.7:1)))
   if(order?.source){
    escort.sponsor=order.source
    escort.house=order.house
    escort.drill=order.rank
    escort.hp=escort.max=boosted(escort.max,10*order.rank)
    if(role==='forager')escort.farm=order.farm
   }
   s.units.push({...escort,enemy:true,faction,escort:r.leader,role,ambush:ambush||undefined,lane:s.day>1?rallyPoint(lane):null,flank:lane!==r})
  }
 }
 function pick(list){return list[Math.floor(random()*list.length)]}
 // Give the first expeditions a predictable introduction. Later encounters
 // draw without replacement from the eligible events in this match.
 function chooseEvent(){
  const intro={2:'merchant',3:'quake',4:'refugees',6:'invasion',7:'springs',9:'legend'}
  const allowed=k=>k!==s.lastEvent&&
   (k!=='invasion'||s.rules?.waves!==0&&!beaconActive(s))&&
   (k!=='legend'||s.rules?.boss!==0&&!beaconActive(s)&&!milestones[s.day]&&s.day%5!==0&&!s.units.some(u=>u.kind==='King'&&u.hp))
  if(intro[s.day]&&allowed(intro[s.day]))return intro[s.day]
  if(!s.eventDeck?.some(allowed))s.eventDeck=Object.keys(worldEvents)
  const key=pick(s.eventDeck.filter(allowed))
  s.eventDeck.splice(s.eventDeck.indexOf(key),1)
  return key
 }
 function prepareEvent(e){
  const side=Math.floor(random()*4)
  e.side=side
  if(e.key==='springs'){
   const taken=new Set([...s.nodes,...s.mines,...s.camps,...s.build].map(o=>cell(o.x,o.y)))
   e.springs=[]
   for(const radius of [18,13,9]){
    for(const offset of [0,2,1,3]){
     const d=raidSides[(side+offset)%4]
     const spot=freeSpot(d.x*radius,d.y*radius,taken)
     if(!spot||s.camps.some(c=>dist(c,spot)<10)||e.springs.some(o=>dist(o,spot)<10))continue
     if(!pathTo({...spot,kind:'Hero'},home,null,2).length)continue
     e.springs.push({...spot,charge:0})
     if(e.springs.length===2)return
    }
   }
   // A sealed fortress must never produce an impossible objective.
   delete e.springs
   e.key=s.lastEvent='meteor'
   return
  }
  if(e.key==='merchant'||e.key==='refugees'){
   for(let i=0;i<4;i++){
    const d=raidSides[(side+i)%4],pos=freeSpot(d.x*19,d.y*19,new Set())
    if(!pos)continue
    const route=pathTo(pos,home)
    if(!route.length)continue
    e.side=(side+i)%4
    e.wagon={...make('Wagon',pos.x,pos.y,100),visitor:e.key,route,travel:0,escort:0}
    break
   }
  }
  if(e.key==='quake'){
   e.round=0;e.next=s.tick+100
   markQuake(e)
  }
  if(e.key==='invasion'||e.key==='legend')e.next=s.tick+200
 }
 function markQuake(e){
  const target=pick(s.build.filter(b=>b.hp&&b!==home))||home
  const hero=pick(s.players.filter(p=>p.hp))||home
  e.marks=[target,hero].map(({x,y})=>({x,y}))
 }
 function advanceEvent(t){
  const e=s.worldEvent
  if(!e||e.done)return
  if(e.springs){
   if(e.deadline&&t>e.deadline){
    for(const site of e.springs)site.charge=0
    delete e.deadline
    announce('Springs faded · Try again')
   }
   for(const site of e.springs){
    if(site.charge===100)continue
    const near=s.players.some(p=>p.hp>0&&!p.offline&&dist(p,site)<=2)
    site.charge=near?site.charge+1:0
    if(site.charge===100&&!e.deadline)e.deadline=t+600
   }
   if(e.springs.every(site=>site.charge===100)){
    e.done=true
    transact(2,25);transact(3,30);transact(4,30)
    announce('Springs restored · +25 silver · +30 water · +30 food')
   }
   return
  }
  const w=e.wagon
  if(w&&!w.arrived){
   if(dist(w,home)<=2){w.arrived=true;w.route=[];return}
   if(!w.route.length||!pass(w.route[0].x,w.route[0].y)){
    if(w.retry>t)return
    w.route=pathTo(w,home);w.retry=t+20
    if(!w.route.length)return
   }
   const n=w.route[0],step=Math.min(.046,dist(w,n))
   if(nearest(w,s.players,3.01))w.escort+=step
   move(w,n.x-w.x,n.y-w.y,step)
   w.travel+=step
   if(dist(w,n)<.001)w.route.shift()
  }
  if(e.key==='quake'){
   if(!e.marks&&t>=e.next-100)markQuake(e)
   if(t<e.next)return
   for(const o of [...s.players,...s.build]){
    if(o!==home&&o.hp&&e.marks.some(m=>dist(m,o)<=2))hit({enemy:true},o,o.kind==='Hero'?18:32,0,false)
   }
   delete e.marks
   e.done=++e.round===3;e.next=t+300
   if(e.done)announce('Earthquake over')
  }
  if(!['invasion','legend'].includes(e.key))return
  if(e.spawned){
   if(!s.units.some(u=>u.encounter===e.id&&u.hp)){
    e.done=true
    if(e.key==='invasion'){transact(2,30);awardXP(60);announce('Invasion repelled · +30 silver · +60 XP')}
   }
   return
  }
  if(t<e.next)return
  const d=raidSides[e.side]
  if(e.key==='legend'){
   if(s.units.some(u=>u.kind==='King'&&u.hp))return
   const boss=pick(['warlord','spider','lich'].filter(k=>k!==s.lastLegend))
   s.lastLegend=boss
   const spot=arrivalSpot(d.x*22,d.y*22)
   if(!spot)return
   spawnBoss('King',spot.x,spot.y,550+65*threatLevel(s.day),{boss,mod:pick(bossMods),legendary:true,encounter:e.id,roar:t+100,powerAt:t+100})
  }else{
   for(const sign of [-1,1])for(let i=0;i<3+partyCount(s)+extraRanks(s.day)&&hostileRoom(200);i++){
    const off=2*i-4
    const spot=arrivalSpot(sign*d.x*20+d.y*off,sign*d.y*20+d.x*off)
    if(!spot)continue
    const u=make(i?'Imp':'Ogre',spot.x,spot.y,(i?42:125)+5*threatLevel(s.day))
    s.units.push({...u,enemy:true,encounter:e.id,faction:sign===1?'orc':'goblin'})
   }
   if(!s.units.some(u=>u.encounter===e.id))return
  }
  e.spawned=true
  announce(worldEvents[e.key][0]+' · M for map')
 }
 function startDay(skipEvent=false){
  if(s.calendarDay===s.day)return
  for(const c of s.camps){
   if(c.truceUntil&&!treatyActive(c,s.day)){
    delete c.truceUntil;delete c.peace;delete c.offer
    for(const u of s.units)if(u.origin===c.id||u.camp===c.id)delete u.peace
    announce(courts[c.faction].name+' · Truce ended')
   }
  }
  if(s.ballot)settleVote()
  if(s.calendarDay!=null&&s.calendarDay<s.day)royalIncome()
  s.calendarDay=s.day
  if(s.day>=6&&s.day%6===0){
   const contenders=s.camps.filter(o=>o.faction&&o.hp&&o.defenders&&!peaceful(o)).sort((a,b)=>(b.holdings||0)-(a.holdings||0)||b.level-a.level||a.id-b.id)
   for(const c of s.camps)delete c.coalitionTarget
   if(contenders.length>=3){
    const [leader,...others]=contenders
    for(const o of others)if(o.faction!==leader.faction)o.coalitionTarget=leader.id
   }
  }else if(s.day%6===3){
   const bloc=s.camps.filter(o=>o.coalitionTarget)
   for(const c of bloc){
    const former=bloc.find(o=>o!==c&&o.faction!==c.faction)
    if(former&&c.faction==='demon'&&!peaceful(c))c.betrayal=former.id
    delete c.coalitionTarget
   }
  }
  provisionWar()
  delete s.worldEvent
  if(s.day%5===0){
   const pool=Object.keys(blessings).filter(k=>boon(s,k)<blessingCap(k))
   const cards=[]
   // Offer one path into a combo, favouring pairs the kingdom has already started.
   const partners=combos.flatMap(([a,b])=>boon(s,a)&&!boon(s,b)?[b]:boon(s,b)&&!boon(s,a)?[a]:[])
   const starters=combos.flatMap(([a,b])=>!boon(s,a)&&!boon(s,b)?[a,b]:[])
   const featured=partners.length&&random()<.7?partners:starters
   while(cards.length<3&&pool.length){
    const key=pick(!cards.length&&featured.length?featured:pool),roll=random()
    pool.splice(pool.indexOf(key),1)
    const rank=roll<.45?0:roll<.75?1:roll<.92?2:roll<.985?3:4
    cards.push({key,rank,value:Math.min([6,9,12,16,20][rank],blessingCap(key)-boon(s,key))})
   }
   // Once permanent bonuses are full, offer supplies instead.
   for(let i=0;cards.length<3;i++)cards.push({supply:i,rank:2,value:[100,80,40][i]})
   s.ballot={id:++seq,cards,votes:{},end:s.tick+Math.min(1200,clockAt(s).daylight)}
   announce('Council vote · Press K to choose a blessing')
  }
  if(!skipEvent&&s.realm==='lava'&&s.day%4===0)beginEvent('quake')
  else if(!skipEvent&&(s.day===2||s.day===4||s.day===7||s.day%3===0))beginEvent(chooseEvent())
 }
 function beginEvent(key){
  s.lastEvent=key
  s.worldEvent={key,id:++seq,next:s.tick+300}
  prepareEvent(s.worldEvent)
  if(key==='wolves'||key==='bandits'){
   const count=3+Math.min(3,s.players.length)+extraRanks(s.day)
   const loot=key==='bandits'?Math.min(30,s.bag[1]):0
   transact(1,-loot)
   for(let i=0;i<count;i++){
    const spot=arrivalSpot(key==='wolves'?18:-18,i-2)
    if(!spot)continue
    const u=make('Imp',spot.x,spot.y,40+4*threatLevel(s.day))
    s.units.push({...u,enemy:true,wolf:key==='wolves',bandit:key==='bandits',loot:Math.floor(loot/count)+(i<loot%count?1:0)})
   }
  }
  announce(worldEvents[s.worldEvent.key][0]+' · Press K for details')
 }
 function finishIfReady(){
  if(!s.ballot)return
  const active=s.players.filter(u=>!u.offline)
  if(active.length&&active.every(u=>s.ballot.votes[u.id]!=null))settleVote()
 }
 function settleVote(){
  const vote=s.ballot,counts=countVotes(vote)
  const card=vote.cards[counts.indexOf(Math.max(...counts))]
  delete s.ballot
  if(card.supply!=null){
   transact(card.supply,card.value)
   announce('Council supplies · +'+card.value+' '+goods[card.supply])
  }else{
   s.blessings??={}
   s.blessings[card.key]=Math.min(blessingCap(card.key),boon(s,card.key)+card.value)
   announce('Council chose '+blessings[card.key][0]+' · +'+card.value+'%')
  }
  s.lastChoice=card
 }
 function councilAction(p,data){
  if(data.a==='Vote'){
   const v=s.ballot
   if(!v||v.id!==data.target||!Number.isInteger(data.choice)||!v.cards[data.choice])return
   v.votes[p.id]=data.choice
   finishIfReady()
   return
  }
  const e=s.worldEvent
  if(!e||e.id!==data.target||e.done||!p.hp)return
  const bonus=e.wagon?.escort>=5
  if(e.key==='merchant'&&pay(p,[0,25])){
   s.materials??=[0,0,0]
   const crate=bonus?[25,25,10]:[15,15,5]
   crate.forEach((n,i)=>s.materials[i]+=n)
  }else if(e.key==='refugees'&&pay(p,[0,0,0,0,12])){
   s.extraBeds=(s.extraBeds||0)+2
   spawnVillager(0);spawnVillager(1)
   if(bonus){s.extraBeds++;spawnVillager(2)}
  }else if(e.key==='fire'&&pay(p,[0,0,0,5])){
   for(const b of s.build)delete b.burning
  }else return
  e.done=true
  announce(worldEvents[e.key][0]+' · Resolved')
 }
 // Friendly recruits must not consume hostile spawn slots.
 function hostileRoom(limit){
  if(s.units.length<limit)return true
  let count=0
  for(const u of s.units)if(u.hp&&u.enemy&&++count>=limit)return false
  return true
 }
 function raiseShade(o){
  if(!hostileRoom(200))return
  s.units.push({...make('Imp',o.x,o.y,35+3*threatLevel(s.day)),shade:true,enemy:true})
 }
 function bossPower(f,t,guards){
  const key=f.boss
  if(!key||key==='bear'||t<f.powerAt||!nearest(f,[...s.build,...s.players,...guards],9))return
  const stage=f.hp>f.max*.66?1:f.hp>f.max*.33?2:3
  const skill=key==='devourer'?['warlord','spider','dragon'][stage-1]:key
  if(['lich','warlord','shadow'].includes(skill))f.spellImpact=t
  f.powerAt=t+200
  if(skill==='warlord'||skill==='shadow'){
   const copies=skill==='shadow'?s.players.filter(p=>p.hp).slice(0,4):[null,null,null]
   for(const [i,hero] of copies.entries()){
    if(!hostileRoom(200))break
    const u=make('Imp',f.x+i-1,f.y,55+4*threatLevel(s.day))
    s.units.push({...u,enemy:true,mirror:hero?.id,faction:'goblin'})
   }
  }else if(skill==='lich'){
   for(const corpse of (f.graves||[]).splice(0,4))raiseShade(corpse)
  }else{
   const sites=s.build.filter(b=>b.hp&&dist(b,f)<=8).sort((a,b)=>dist(a,f)-dist(b,f))
   const targets=skill==='spider'?[...s.players,...guards].filter(u=>u.hp&&dist(u,f)<=9):sites
   f.marks=targets.slice(0,skill==='titan'?4:3).map(({x,y})=>({x,y}))
   if(f.marks.length){
    f.rockfall=t+40;f.spell=skill
    f.angle=Math.atan2(f.marks[0].y-f.y,f.marks[0].x-f.x)
   }
  }
 }
 function announce(msg){s.event=msg;s.until=s.tick+72}
 // Keep the unrounded health fraction between consecutive strength changes.
 const healthFractions=new WeakMap()
 // Checkpoints are local to a solo game. Rebuild lookup tables and release held keys.
 function save(){
  const fractions=s.units.filter(u=>healthFractions.has(u)).map(u=>[u.id,healthFractions.get(u)])
  return JSON.stringify({version:27,seq,state:s,fractions,peakPlayers},(key,value)=>key==='input'?undefined:value)
 }
 if(checkpoint){
  const data=saved,state=data?.state
  if(![9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27].includes(data?.version)||!Number.isSafeInteger(data.seq)||!state?.started||state.over||state.practice||
     !Array.isArray(state.players)||!state.players.length||
     (network?state.players.length>partySize||new Set(state.players.map(p=>p.id)).size!==state.players.length||
       state.players.some(p=>!Number.isInteger(p.id)||p.id<1||p.id>partySize):
       state.players.length!==1||state.players[0].id!==1)||state.build?.[0]?.kind!=='Keep'||
     !state.build[0].hp||!state.raid||!Number.isSafeInteger(state.tick)||
     !['units','nodes','chests','camps','bag','pings','fx'].every(k=>Array.isArray(state[k])))throw Error('Invalid solo save')
  // V32 kept the surface return coordinates on the hero during expeditions.
  delete state.ruins
  delete state.players[0].depth
  Object.assign(s,state);seq=data.seq;home=s.build[0]
  for(const hero of s.players)delete hero.rescue
  delete s.teamOrders // A restored match needs fresh live assignments.
  flooded=closedWater(s)
  if(data.version<27){
   if(data.version<26&&s.chart){
    const old=s.chart
    s.chart=Array((2*edge+1)*chartWords).fill(0)
    for(let y=-29;y<=29;y++)for(let x=-29;x<=29;x++)
     if(old[(y+29)*2+((x+29)>>5)]&(1<<((x+29)&31)))
      s.chart[(y+edge)*chartWords+((x+edge)>>5)]|=1<<((x+edge)&31)
   }
   for(const u of s.units){
    delete u.goal;delete u.unreachable
    if(u.job)for(const key of ['target','preferred']){
     const old=u.job[key]
     if(Number.isInteger(old)){
      const previous=data.version<26?64:128,y=Math.round(old/previous)
      u.job[key]=cell(old-y*previous,y)
     }
    }
   }
  }
  if(data.version<14){
   s.heroLevel=1;s.xp=0
   Object.assign(s.players[0],{profession:0,relic:-1})
  }
  const hero=s.players[0]
  hero.talents=talents.map((_,i)=>hero.talents?.[i]||0)
  if(!s.heroTraining){
   for(const lv of talentLevels)if(s.heroLevel>=lv)grantTalent(hero)
   s.heroTraining=true
  }
  for(const player of s.players){
   Object.assign(player,{input:{},gather:null,harvest:null,work:'',swing:false})
   if(network){
    player.offline=true;player.repair=null;player.skillEnd=0
    delete player.approach;delete player.swingTarget
   }
  }
  if(network&&!allowDev)delete s.devHost
  for(const b of s.build)blocks.set(cell(b.x,b.y),b)
  // Preserve the regiment when an older save still has the training hall.
  for(const u of s.units)if(isSoldier(u)&&!u.company&&u.source){
   const plan=s.build.find(b=>b.id===u.source)?.plan
   if(companies[plan])u.company=plan
   else if(u.veteran)u.company=u.kind==='Archer'?'Hawkeye Lodge':'Veteran Hall'
  }
  if(!state.mobileVillage){
   for(const b of s.build)delete b.workers
   for(let i=0;i<(state.villagers??2);i++)spawnVillager(i)
   delete s.villagers
   s.settled=true
  }
  const health=new Map(data.fractions)
  for(const u of s.units)if(health.has(u.id))healthFractions.set(u,health.get(u.id))
  s.rationTarget=Math.max(60,s.rationTarget)
  if(s.strength<60){
   s.strength=60
   for(const g of s.units.filter(isSoldier))adjustTroop(g)
  }
 }else {s.heroTraining=true;newFortress()}
 // Store the next arrival so refreshing cannot reroll it. Older saves may have a delivery in progress.
 function scheduleCaravan(skip){
  const {cycle,phase,daylight}=clockAt(s)
  s.nextCaravan=s.tick-phase+skip*cycle+Math.floor(daylight*(600+random()*501)/1800)
 }
 if(s.nextCaravan==null)scheduleCaravan(s.tradeDay||s.cart?2:clockAt(s).phase>=clockAt(s).daylight/3?1:0)
 function expandWorld(){
  s.chart=Array((edge*2+1)*chartWords).fill(0)
  s.treasures=[]
  for(const [i,d] of raidSides.entries()){
   const offset=Math.floor(random()*29)-14,depth=24+Math.floor(random()*4)
   s.treasures.push({id:++seq,kind:'Chest',region:i,x:d.x*depth+d.y*offset,y:d.y*depth+d.x*offset})
   for(let j=0;j<15;j++){
    const across=Math.floor(random()*53)-26,far=22+Math.floor(random()*7)
    const x=d.x*far+d.y*across,y=d.y*far+d.x*across
    if(s.nodes.some(n=>Math.abs(n.x-x)<=1&&Math.abs(n.y-y)<=1))continue
    s.nodes.push({x,y,k:j%3?regions[regionAt({x,y})].k:4,ready:0})
   }
  }
  s.nodes=s.nodes.filter(n=>!s.treasures.some(o=>dist(n,o)<2))
 }
 function survey(){
  const sight=Array(s.chart.length).fill(0)
  const loss=weatherFor(s).loss
  function reveal(o,r){
   if(o.kind!=='Watchtower'&&o.kind!=='Signal Beacon'&&o!==home)r=Math.max(2,r-loss)
   const cx=Math.round(o.x),cy=Math.round(o.y)
   for(let y=Math.max(-edge,cy-r);y<=Math.min(edge,cy+r);y++){
    const reach=Math.floor(Math.sqrt(r*r-(y-cy)**2))
    for(let x=Math.max(-edge,cx-reach);x<=Math.min(edge,cx+reach);x++){
     const slot=(y+edge)*chartWords+((x+edge)>>5)
     sight[slot]|=1<<((x+edge)&31)
    }
   }
  }
  reveal(home,11)
  for(const c of s.camps)if(c.scoutingUntil>s.tick)reveal(c,19)
  for(const hero of s.players)if(hero.hp&&!hero.offline)reveal(hero,(s.night&&s.raid?.omen===1?6:9)+(ageOf(s)>=2?2:0)+charterRank(s,2))
  for(const u of s.units)if((!u.enemy||u.allied)&&u.hp)reveal(u,5)
  const watch=s.day>=30?s.build.filter(b=>b.kind==='Watchtower'):null
  for(const b of s.build)if(b.hp&&b!==home)reveal(b,b.kind==='Signal Beacon'?civicValue(b):b.kind==='Citadel'?10:b.kind==='Watchtower'?watchSight(b):b.kind==='Outpost'?9:b.kind==='Tower'&&s.day>=30&&b.lv>=4?towerRange(s,b,watch):['Tower','Frost'].includes(b.kind)?6:2)
  let visibilityChanged=!s.sight,explored=false
  for(let i=0;i<sight.length;i++){
   if(!visibilityChanged&&s.sight[i]!==sight[i])visibilityChanged=true
   const bits=s.chart[i]|sight[i]
   if(bits!==s.chart[i]){s.chart[i]=bits;explored=true}
  }
  if(explored){dirty.add('chart');dirty.add('nodes')}
  if(visibilityChanged)dirty.add('sight')
  s.sight=sight
 }
 // Wildlife has its own deterministic movement, independent of combat rolls.
 function populateWildlife(){
  s.wildlife=[]
  const add=(kind,x,y)=>{
   const id=-(s.wildlife.length+1)
   s.wildlife.push({id,kind,animal:true,x,y,denX:x,denY:y,face:id%2?1:-1,next:-id*3})
  }
  add('Hen',-3,2);add('Hen',3,-2)
  for(const d of raidSides){
   for(const [depth,offset,kind] of [[d.x?9:6,2,'Rabbit'],[d.x?10:7,-3,'Deer'],[15,5,'Rabbit'],[17,-6,'Deer'],[23,9,'Rabbit'],[24,-8,'Deer']]){
    add(kind,d.x*depth+d.y*offset,d.y*depth+d.x*offset)
   }
  }
 }
 function animalTile(a,x,y){
  return Math.max(Math.abs(x),Math.abs(y))<=edge&&!flooded.has(cell(x,y))&&Math.abs(x-a.denX)<=4&&Math.abs(y-a.denY)<=4&&!blocks.has(cell(x,y))&&
   (a.kind!=='Hen'||Math.abs(x)<6.5&&Math.abs(y)<3.5)
 }
 function wildlifeStep(t){
  for(const a of s.wildlife){
   if(a.back>t)continue
   if(a.back||blocks.has(cell(a.x,a.y))){
    const spot=freeSpot(a.denX,a.denY,new Set())
    if(!spot||!animalTile(a,spot.x,spot.y)){a.back=t+100;continue}
    Object.assign(a,spot);delete a.back
    a.next=t;a.walkUntil=0
   }
   const hen=a.kind==='Hen'
   // Outer herds shift their grazing grounds along the edge of each region.
   if(!hen&&t%200===0&&Math.max(Math.abs(a.denX),Math.abs(a.denY))>=30){
    const axis=Math.abs(a.denX)>Math.abs(a.denY)?'denY':'denX'
    const position=axis==='denY'?a.y:a.x
    const direction=weatherFor(s).season==='Winter'?-1:1
    a[axis]=Math.round(25*Math.sin(t/5000+a.id)*direction)
    a[axis]=Math.max(Math.ceil(position-3),Math.min(Math.floor(position+3),a[axis]))
   }
   if(t>=a.next){
    const danger=hen?null:nearest(a,[...s.players,...s.units.filter(u=>u.enemy)],2.5)
    const phase=t*.047+a.id*2.39
    const angle=danger?Math.atan2(a.y-danger.y,a.x-danger.x):
     Math.hypot(a.x-a.denX,a.y-a.denY)>2.5?Math.atan2(a.denY-a.y,a.denX-a.x):phase
    const speed=danger?.084:hen?.029:a.kind==='Rabbit'?.048:.034
    a.dx=Math.cos(angle)*speed;a.dy=Math.sin(angle)*speed
    a.face=Math.sign(a.dx)||1
    a.walkUntil=t+(danger?23:14+Math.floor(19*Math.abs(Math.sin(phase))))
    a.next=a.walkUntil+(danger?8:18+Math.floor(46*Math.abs(Math.cos(phase))))
   }
   if(t<a.walkUntil){
    if(animalTile(a,a.x+a.dx,a.y+a.dy)){a.x+=a.dx;a.y+=a.dy}
    else{a.walkUntil=t;a.next=t+12}
   }
  }
 }
 function forage(p,target){
  const a=s.wildlife.find(u=>u.id===target)
  if(!a||a.back>s.tick||!surveyed(s.sight,a))return
  const hen=a.kind==='Hen',range=animalRange(p,a)
  if(dist(a,p)>range)return note(p,'Move within '+range+' tiles')
  if(a.eggAt>s.tick)return note(p,'No eggs ready')
  if(!hen&&p.cd>0)return note(p,'Recovering · Try again')
  const steps=Math.ceil(dist(a,p)*4)
  for(let i=1;i<steps;i++){
   const b=blocks.get(cell(p.x+(a.x-p.x)*i/steps,p.y+(a.y-p.y)*i/steps))
   if(b?.kind==='Wall')return note(p,'Wall in the way')
  }
  const amount=Math.min(animalFood[a.kind],storageLimit(s,4)-s.bag[4])
  if(amount<=0)return note(p,'Food storage full')
  if(hen)a.eggAt=s.tick+1200
  else{
   a.back=s.tick+2400
   p.attack=s.tick;p.cd=p.gun?9:6;p.angle=Math.atan2(a.y-p.y,a.x-p.x)
   s.fx.push({x:p.x,y:p.y,X:a.x,Y:a.y,t:7,style:heroStyle(p)})
  }
  collect(p,[0,0,0,0,amount])
  note(p,(hen?'Eggs':a.kind)+' · +'+amount+' food')
 }
 if(!s.wildlife)populateWildlife()
 if(!s.chart)expandWorld()
 if(!s.frontier){
  s.frontier=true;s.vaults=0
  // Integer tiles less than two units apart are exactly the 3x3 neighborhood.
  // Mark it once per resource instead of scanning every prior node per roll.
  const occupied=new Uint8Array(pitch*pitch)
  function markResource({x,y}){
   const k=center+x+y*pitch
   for(let row=k-pitch;row<=k+pitch;row+=pitch)occupied.fill(1,row-1,row+2)
  }
  for(const node of s.nodes)markResource(node)
  for(const [i,d] of raidSides.entries()){
   const point=(r,l)=>({x:d.x*r+d.y*l,y:d.y*r+d.x*l})
   const site=point(edge-6,Math.floor(random()*45)-22)
   s.camps.push({...make('Camp',site.x,site.y,240),enemy:true,vault:i,room:0,defenders:0})
   for(let j=0;j<42+Math.floor((edge*edge-1849)/28);j++){
    const n=point(31+Math.floor(random()*(edge-31)),Math.floor(random()*(2*edge-1))-edge+1)
    if(dist(n,site)<=4||occupied[center+n.x+n.y*pitch])continue
    markResource(n)
    s.nodes.push({...n,k:j%4?regions[i].k:4,ready:0})
   }
   for(const l of [-25,-10,10,25]){
    const {x,y}=point(34,l)
    s.wildlife.push({id:-1-s.wildlife.length,kind:l<0?'Deer':'Rabbit',animal:true,x,y,denX:x,denY:y,face:1,next:s.tick+20})
   }
  }
 }
 if(!checkpoint){
  const {water}=landscape(s)
  function dry(o,radius){
   const valid=(x,y)=>{
    if(Math.max(Math.abs(x),Math.abs(y))>edge-radius)return false
    for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++)
     if(water.has(cell(x+i,y+j)))return false
    return true
   }
   if(valid(o.x,o.y))return
   for(let r=1;r<=edge;r++)for(const d of raidSides){
    const x=o.x+r*d.x,y=o.y+r*d.y
    if(valid(x,y)){Object.assign(o,{x,y});return}
   }
  }
  for(const o of s.treasures)dry(o,1)
  for(const o of s.camps)if(o.vault!=null)dry(o,3)
  // Resource clusters distinguish woodland, hill and valley starts.
  if(s.setting>=1&&s.setting<=3){
   for(const n of s.nodes){
    if(Math.max(Math.abs(n.x),Math.abs(n.y))>18||n.k===3||n.k===4)continue
    const band=Math.sin(n.x*.52+s.setting)+Math.cos(n.y*.53)
    if(band>0)n.k=s.setting===1?0:s.setting===2?(band>1?2:1):4
   }
  }
  s.roads=[...s.treasures,...s.camps.filter(o=>o.vault!=null)].map(({x,y})=>({x,y}))
  s.nodes=s.nodes.filter(n=>!water.has(cell(n.x,n.y))&&!s.treasures.some(o=>dist(n,o)<2)&&!s.camps.some(o=>o.vault!=null&&dist(n,o)<3))
  for(const a of s.wildlife){dry(a,0);a.denX=a.x;a.denY=a.y}
 }
 // Sample dry, spaced sites without removing existing gathering nodes or consuming raid RNG.
 if(!s.mines){
  s.mines=[]
  let seed=(s.townSeed||731)>>>0
  const roll=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const water=landscape(s).water
  const occupied=new Set([...s.nodes,...s.build,...s.chests].map(o=>cell(o.x,o.y)))
  for(const ore of [4,3,2,1,0]){
   const count=Math.round([7,5,4,3,2][ore]*width/87)
   for(let i=0;i<count;i++)for(let tries=0;tries<500;tries++){
    const reach=ore<2&&i<2?19:edge-3
    const x=Math.floor(roll()*(reach*2+1))-reach,y=Math.floor(roll()*(reach*2+1))-reach
    const pos={x,y}
    if(Math.max(Math.abs(x),Math.abs(y))<(ore===4?edge*.7:ore>=2?edge*.48:12))continue
    if(occupied.has(cell(x,y))||[-1,0,1].some(dx=>[-1,0,1].some(dy=>water.has(cell(x+dx,y+dy)))))continue
    if([...s.camps,...s.treasures,...s.mines].some(o=>dist(o,pos)<6))continue
    s.mines.push({...pos,kind:'Deposit',ore,id:++seq,guarded:ore>=2})
    break
   }
  }
 }
 // Old runs keep their surviving settlements. Never repopulate a cleared kingdom on load.
 if(!s.kingdoms){
  s.kingdoms=true
  const capitals=s.camps.filter(c=>c.vault==null)
  const occupied=new Set([...s.nodes,...s.mines,...s.camps,...s.treasures,...s.chests].map(o=>cell(o.x,o.y)))
  for(let i=3;i<5;i++){
   const pos=capitalStart(i)
   if(!pos)continue
   s.nodes=s.nodes.filter(n=>dist(n,pos)>2.3)
   foundCity(pos)
  }
  function foundCity(pos){
   const c={...make('Camp',pos.x,pos.y,200),defenders:0,enemy:true,next:s.tick+3000}
   s.camps.push(c);capitals.push(c)
   for(const dx of [-1,1]){
    const post=freeSpot(c.x+dx,c.y,occupied)
    if(!post)continue
    occupied.add(cell(post.x,post.y))
    s.units.push({...make('Imp',post.x,post.y,65),enemy:true,camp:c.id,post})
    c.defenders++
   }
  }
  capitals.forEach((c,i)=>{
   c.max=c.hp=Math.max(850,c.max)
   for(const g of s.units)if(g.camp===c.id){
    g.max=g.hp=Math.max(220,g.max*2)
   }
   c.faction=houses[(i+(s.townSeed||0))%houses.length]
   c.level??=1;c.growthDay??=s.day
   for(const g of s.units)if(g.camp===c.id)g.faction=c.faction
  })
 }
 // Cart routes use the same passability and gate rules as villagers.
 s.paths??=[]
 s.freight??=[]
 s.crates??=[]
 s.ledger??={buckets:[],history:[],delivered:0,lost:0}
 const paved=new Set(s.paths.map(o=>cell(o.x,o.y)))
 const roadSpeed=n=>(paved.has(cell(n.x,n.y))?1.6:1)*(1+.15*charterRank(s,1))
 function transact(k,amount){
  if(!amount)return
  const buckets=s.ledger.buckets,at=Math.floor(s.tick/100)
  if(buckets.at(-1)?.at!==at){
   buckets.push({at,income:goods.map(()=>0),spent:goods.map(()=>0)})
   if(buckets.length>13)buckets.shift()
  }
  buckets.at(-1)[amount>0?'income':'spent'][k]+=Math.abs(amount)
  dirty.add('bag')
  s.bag[k]+=amount
 }
 function unload(cart){
  cart.cargo.forEach((n,i)=>{
   const amount=Math.max(0,Math.min(n,storageLimit(s,i+1)-s.bag[i+1]))
   transact(i+1,amount)
   cart.cargo[i]-=amount
  })
  return !cart.cargo.some(Boolean)
 }
 function dispatch(b){
  if(!b.stock?.some(Boolean)||s.freight.some(w=>w.source===b.id))return
  s.freight.push({...make('Freight',b.x,b.y,165),source:b.id,cargo:b.stock,route:[],travel:0,status:'Loading'})
  b.stock=[0,0]
 }
 // Integer travel times preserve the 1.6x road bonus. A bucket queue avoids sorting the frontier.
 function fastestRoute(w,stops){
  if(!paved.size)return pathTo(w,stops)
  const start={x:Math.round(w.x),y:Math.round(w.y)}
  const times=new Map([[cell(start.x,start.y),0]]),queue=[[start]]
  for(let time=0;time<queue.length;time++){
   if(!queue[time])continue
   for(let pos of queue[time]){
    const key=cell(pos.x,pos.y)
    if(times.get(key)!==time)continue
    if(stops.has(key)){
     const route=[]
     for(;pos.prev;pos=pos.prev)route.push({x:pos.x,y:pos.y})
     return route.reverse()
    }
    for(const [x,y] of [[pos.x+1,pos.y],[pos.x-1,pos.y],[pos.x,pos.y+1],[pos.x,pos.y-1]]){
     if(!pass(x,y))continue
     const k=cell(x,y),arrival=time+(paved.has(k)?5:8)
     if((times.get(k)??Infinity)<=arrival)continue
     times.set(k,arrival)
     queue[arrival]??=[]
     queue[arrival].push({x,y,prev:pos})
    }
   }
  }
  return null
 }
 function freightStep(t){
  if(t%600===0){
   s.ledger.history.push({tick:t,bag:s.bag.slice()})
   if(s.ledger.history.length>10)s.ledger.history.shift()
  }
  s.crates=s.crates.filter(o=>o.until>t)
  if(!s.freight.length)return
  const depots=s.build.filter(b=>b.hp&&(b===home||b.kind==='Warehouse'))
  const stops=new Set(depots.map(o=>cell(o.x,o.y)))
  const network=[s.paths.length,s.crossings.length,...depots.map(b=>b.id)].join(',')
  for(const w of s.freight){
   if(!w.hp)continue
   if(w.network!==network){w.network=network;w.route=[];w.retry=0}
   if(nearest(w,depots,1.05)){
    if(unload(w)){w.delivered=true;s.ledger.delivered++}
    else w.status='Storage full'
    continue
   }
   if(w.retry>t)continue
   if(!w.route.length||!depots.some(o=>o.id===w.destination)||!pass(w.route[0].x,w.route[0].y)){
    w.route=fastestRoute(w,stops)||[]
    const last=w.route.at(-1)
    if(!last){w.status='Route blocked';w.retry=t+40;continue}
    w.destination=depots.find(o=>o.x===last.x&&o.y===last.y).id
   }
   const n=w.route[0],speed=roadSpeed(n),step=Math.min(dist(w,n),(s.studies.includes(5) ? .12 : .09)*speed)
   move(w,n.x-w.x,n.y-w.y,step)
   w.travel+=step
   if(dist(w,n)<.001)w.route.shift()
   if(!w.checked&&w.travel>=4){
    w.checked=true
    if(s.day>=2&&dist(w,home)>7&&s.rules?.patrols!==0&&random()<.33&&hostileRoom(175)){
     for(const dx of [-2,2]){
      const pos=arrivalSpot(Math.round(w.x)+dx,Math.round(w.y)+1)
      if(pos)s.units.push({...make('Imp',pos.x,pos.y,45+4*threatLevel(s.day)),enemy:true,intercept:w.id,bandit:true,loot:0})
     }
     announce('Supply ambush · M')
    }
   }
   w.status=s.units.some(u=>u.hp&&u.intercept===w.id)?'Under attack':speed>1?'Road bonus':'On the move'
  }
  s.freight=s.freight.filter(w=>!w.delivered)
 }
 function wrecks(t){
  for(const w of s.freight)if(!w.hp){
   s.ledger.lost++
   s.crates.push({kind:'Cargo',id:++seq,x:w.x,y:w.y,cargo:w.cargo,until:t+1800})
   announce('Supply cart lost · Recover cargo · M')
  }
  s.freight=s.freight.filter(w=>w.hp)
  for(const u of s.units)if(u.convoy&&!s.freight.some(w=>w.id===u.convoy)){
   delete u.convoy;u.post={x:u.x,y:u.y};u.path=[]
  }
  for(const b of s.build)if(b.kind==='Mine'&&b.hp)dispatch(b)
 }
 // Distant rulers can offer trade before their territory is explored.
 if(!s.diplomacy){
  s.diplomacy=true
  const capitals=s.camps.filter(c=>c.faction&&!peaceful(c)&&!c.trust&&c.defenders)
  for(const [i,c] of capitals.slice(-2).entries()){
   c.peace=true
   c.trust=i===0?1:0
   for(const u of s.units)if(u.origin===c.id||u.camp===c.id)u.peace=true
   offerTerms(c)
  }
 }
 // Keep the street plan on the capital so occupation, saves and conquest share it.
 // Stable placement independent of the simulation RNG and of camera visibility.
 function settle(c){
  if(c.town||!c.faction||c.vault!=null)return
  c.town=[]
  c.founded=s.day||1
  for(const kind of ['Farm','Lodge']){
   const plot=cityPlot(c,kind)
   if(plot)c.town.push(plot)
  }
 }
 function stageCapital(c){
  settle(c)
  for(const kind of ['Market','Barracks','Warehouse','Chapel','Lodge','Farm']){
   const plot=cityPlot(c,kind)
   if(plot)c.town.push(plot)
  }
  Object.assign(c,{level:3,stage:7,tech:3})
 }
 function cityPlot(c,kind){
  const reserved=[...s.build,...s.mines,...s.chests,...s.treasures,...s.camps,...s.camps.flatMap(k=>k.town||[]),...s.camps.map(k=>k.project).filter(Boolean)]
  const water=landscape(s).water
  const seed=(s.townSeed||0)+c.id*37+c.x*71+c.y*131
  const style=houses.indexOf(c.faction)
  // Terraces, twin avenues, diagonal cloisters, staggered courts, outer ring.
  const plan=[
   [[-4,2],[4,2],[0,3],[-3,-2],[3,-2],[0,-4]],
   [[-3,4],[-3,1],[3,1],[3,-3],[-3,-3],[3,4]],
   [[4,3],[-4,3],[-2,-2],[4,-3],[-4,-3],[2,-2]],
   [[-4,-1],[2,3],[-3,3],[3,-2],[-2,-4],[4,1]],
   [[-4,0],[0,4],[4,0],[-3,-3],[3,3],[0,-4]]
  ][style]
  const [ax,ay]=plan[c.town.length%plan.length]
  const plots=[]
  for(let x=-4;x<=4;x++)for(let y=-4;y<=4;y++){
   const radius=Math.hypot(x,y)
   if(radius<2.7||radius>5.7)continue
   const pos={x:c.x+x,y:c.y+y}
   if(reserved.some(r=>dist(r,pos)<2)||s.nodes.some(n=>dist(n,pos)<1))continue
   let clear=true
   for(let i=1;i<=14;i++){
    const a=Math.round(c.x+x*i/14),b=Math.round(c.y+y*i/14)
    if(!pass(a,b)||water.has(cell(a,b))){clear=false;break}
   }
   if(!clear)continue
   const jitter=Math.sin(seed+x*113+y*617+c.town.length*29)*43758
   const shape=Math.hypot(x-(seed&1?ax:-ax),y-(seed&2?ay:-ay))
   const score=shape*.9+jitter-Math.floor(jitter)
   plots.push({...pos,score})
  }
  const best=plots.sort((a,b)=>a.score-b.score)[0]
  if(best)return {kind,x:best.x,y:best.y}
 }
 // Workers follow a timed round trip. Deposits, harvest and spending are authoritative.
 function civicWork(c,day,t){
  c.stores??={wood:12,food:8,gold:4}
  c.tech??=0
  const stock=c.stores
  if(!c.defenders){delete c.crew;return}
  const works=k=>c.town.some(b=>b.kind===k&&!b.disabled)
  if(c.workDay!==day||!c.crew){
   for(const mine of s.mines)if(mine.hamlet?.owner===c.id&&
    (mine.domain!==c.id||!s.units.some(u=>u.hp&&u.hamlet&&u.origin===c.id&&u.border===mine.id)))delete mine.hamlet
   c.workDay=day
   c.crew=[]
   for(const type of ['wood','food','gold']){
    const field=type==='wood'?nearest(c,s.nodes.filter(n=>n.k===0&&(n.ready||0)<=t&&dist(c,n)<10),10):
     type==='food'?c.town.find(b=>b.kind==='Farm'&&!b.disabled):c.town.find(b=>b.kind==='Market'&&!b.disabled)
    if(!field&&type!=='wood')continue
    const home=field||c.town.find(b=>b.kind==='Lodge')||c
    const route=pathTo(c,home)
    if(!route.length&&dist(c,home)>1)continue
    const span=Math.max(80,route.length*12+30)
    c.crew.push({type,x:home.x,y:home.y,route,span,start:t,local:!field})
   }
   const research=c.faction==='undead'?2:3
   if(c.tech<3&&day>=research*(1+c.tech)&&stock.gold>=research&&stock.food>=3){
    stock.gold-=research;stock.food-=3;c.tech++
   }
   if(day>=9&&day%3===0&&stock.wood>=6&&stock.food>=4&&hostileRoom(180)){
    const mine=s.mines.find(m=>m.domain===c.id&&!m.hamlet)
    if(mine){
     const pos=freeSpot(mine.x+2,mine.y,new Set([...s.build,...s.units,...s.nodes,...s.mines,...s.camps].map(o=>cell(o.x,o.y))))
     if(pos){
      mine.hamlet={...pos,owner:c.id}
      stock.wood-=6;stock.food-=4
      realmUnit(c,'Tower',pos,{bastion:true,border:mine.id,hamlet:true,hp:220,max:220,peace:c.peace})
     }
    }
   }
   for(const m of s.mines)if(m.domain===c.id&&m.hamlet?.owner===c.id&&s.units.some(u=>u.hp&&u.hamlet&&u.border===m.id)){
    stock.gold=Math.min(40,stock.gold+3);stock.food=Math.min(40,stock.food+2)
   }
  }
  for(const w of c.crew){
   if(w.rest||t<w.start+w.span)continue
   if(!w.checked){
    w.checked=true
    if(w.type==='wood'&&!w.local){
     const n=s.nodes.find(n=>n.k===0&&n.x===w.x&&n.y===w.y&&(n.ready||0)<=t)
     if(n){n.ready=t+regrowTicks;dirty.add('nodes');w.carry=10}
    }else if(w.type==='wood')w.carry=2
    else if(w.type==='food'&&works('Farm'))w.carry=c.faction==='ice'?4:2
    else if(w.type==='gold'&&works('Market'))w.carry=c.faction==='goblin'?4:2
   }
   if(t<w.start+w.span*2)continue
   stock[w.type]=Math.min(40,stock[w.type]+(w.carry||0))
   w.start=t;delete w.checked;delete w.carry
   if(w.type==='wood'&&!w.local)w.rest=true
  }
 }
 function develop(c,day,phase,daylight){
  if(!c.faction||!c.defenders){delete c.project;return}
  // Existing saved cities retain their original lots and fortifications.
  c.founded??=day-8
  const age=day-c.founded
  if(c.buildDay===day&&!c.project)return
  if(c.town.some(b=>b.disabled&&b.kind==='Farm')){
   c.buildDay=day
   if(c.project)delete c.project
   return
  }
  let secondShift=false
  if(c.project&&(c.project.finish<=s.tick||c.buildDay<day)){
   secondShift=age>=2&&c.buildDay===day&&!c.project.secondShift&&phase<daylight/2
   const {kind,x,y}=c.project
   delete c.project
   if(!s.build.some(b=>b.x===x&&b.y===y))c.town.push({kind,x,y})
  }
  if((c.buildDay===day&&!secondShift)||c.project)return
  c.buildDay=day
  c.stage=Math.max(c.stage||0,Math.min(10,age))
  const early=[['Market','Warehouse','Barracks'],['Barracks','Warehouse','Market'],['Chapel','Market','Barracks'],['Market','Barracks','Warehouse'],['Chapel','Barracks','Market']][houses.indexOf(c.faction)]
  const queue=[...early,'Market','Barracks','Warehouse','Chapel']
  const specialty=['Market','Barracks','Chapel','Farm','Chapel'][houses.indexOf(c.faction)]
  const expansion=[c.holdings?'Warehouse':'Lodge',specialty,'Lodge',c.allied?'Market':'Warehouse',specialty]
  const kind=queue.find(k=>!c.town.some(b=>b.kind===k))||expansion[c.town.length-6]
  if(!kind)return
  const lot=cityPlot(c,kind)
  if(!lot)return
  if(c.stores.wood<3||c.stores.food<1){c.shortage=true;return}
  delete c.shortage
  c.stores.wood-=3;c.stores.food--
  const duration=Math.round(daylight*Math.max(.16,.32+(c.id%5)*.04-.03*c.tech))
  const start=secondShift?s.tick:s.tick-phase
  c.project={...lot,start,finish:start+duration,secondShift}
 }
 for(const c of s.camps)settle(c)
 function townWatch(c,t){
  settle(c)
  if(!c.defenders||peaceful(c)){
   for(const b of c.town)delete b.since
   return
  }
  for(const b of c.town){
   if(b.disabled||!['Farm','Market','Barracks'].includes(b.kind))continue
   const occupying=s.players.some(p=>p.hp&&!p.offline&&dist(p,b)<1.25)
   if(!occupying){delete b.since;continue}
   b.since??=t
   if(t-b.since<80)continue
   b.disabled=true;b.occupied=true;delete b.since
   if(b.kind==='Farm')c.warFood=0
   if(c.stores){
    const resource=b.kind==='Farm'?'food':b.kind==='Market'?'gold':'wood'
    const index={food:4,gold:1,wood:0}[resource]
    const loot=Math.min(6,c.stores[resource],Math.max(0,storageLimit(s,index)-s.bag[index]))
    c.stores[resource]-=loot;transact(index,loot)
   }
   if(b.kind==='Market')c.warGold=0
   announce(courts[c.faction].name+' · '+b.kind+' · Disabled')
  }
 }
 function offerTerms(c){
  delete c.offer
  if(!c.peace||c.allied||!c.defenders)return
  const alliance=c.trust>=2
  if(!alliance&&c.traded===s.day)return
  c.offer={id:++seq,type:alliance?'Alliance':'RealmTrade',day:s.day}
 }
 function sendAid(c){
  if(!c.allied||c.aidDay===s.day||c.retryAid>s.tick)return
  const squad=s.units.filter(u=>u.aid===c.id&&u.hp)
  if(squad.length>=2)return
  const gates=s.build.filter(b=>b.kind==='Gate'&&b.hp).sort((a,b)=>dist(c,a)-dist(c,b))
  let gate,route
  for(gate of gates.length?gates:[home]){
   route=pathTo(c,gate)
   if(route.length)break
  }
  if(!route.length){c.retryAid=s.tick+200;return}
  c.aidDay=s.day
  for(const kind of ['Guard','Archer']){
   if(squad.some(u=>u.kind===kind))continue
   const u=make(kind,c.x,c.y,kind==='Guard'?145:105)
   const post={x:gate.x,y:gate.y}
   if(kind==='Archer'){post.x-=Math.sign(post.x);post.y-=Math.sign(post.y)}
   s.units.push({...u,aid:c.id,banner:c.faction,depart:s.tick+(kind==='Archer'?13:0),post,path:route.slice(),marching:true})
  }
  announce(courts[c.faction].name+' · Reinforcements dispatched')
 }
 s.provinces??=[]
 // Treaties belong to a capital, never to unrelated wave units of the same faction.
 function business(p,a,id,offer){
  if(a==='Resettle'){
   const site=s.provinces.find(o=>o.id===id)
   if(!site||!surveyed(s.chart,site)||blocks.has(cell(site.x,site.y))||s.camps.some(c=>dist(c,site)<1))return
   if(!pay(p,[20,10]))return
   const b=build('Outpost',site.x,site.y,600)
   b.gatherAt=s.tick+postInterval(1);b.village=id
   site.post=b.id
   return announce('Village founded · +6 food each dawn')
  }
  const c=s.camps.find(o=>o.id===id&&o.faction&&o.hp&&o.defenders&&(o.peace||revealed(s,o)))
  if(!c)return
  const invited=a==='AcceptOffer'
  if(invited){
   if(!c.offer||c.offer.id!==offer||c.offer.day!==s.day)return
   a=c.offer.type
  }
  if(a==='Truce'){
   if(peaceful(c)||c.treatyDay===s.day||!pay(p,[0,0,12]))return
   c.treatyDay=s.day;c.truceUntil=s.day+2;c.peace=true
   for(const u of s.units)if(u.origin===id||u.camp===id)u.peace=true
   offerTerms(c)
   return announce(courts[c.faction].name+' · Truce')
  }
  if(a==='RealmTrade'){
   if(c.traded===s.day||!pay(p,[0,0,invited?5:8]))return
   c.traded=s.day;c.trust=(c.trust||0)+1
   transact(0,c.allied?30:20);transact(4,c.allied?15:10)
   offerTerms(c)
   return announce(c.offer?'Alliance offered · O':'Trade completed')
  }
  if(c.allied||!(c.trust>=2)||!pay(p,[0,invited?15:25]))return
  delete c.truceUntil;c.allied=true;delete c.offer;delete c.peace
  for(const u of s.units){
   if(u.assault===id||u.assault&&s.units.some(b=>b.bastion&&b.origin===id&&b.id===u.assault)){
    delete u.assault;u.path=[];u.post={x:u.x,y:u.y}
   }
   if(u.origin!==id&&u.camp!==id)continue
   u.allied=true;delete u.peace
   if(!u.bastion&&!u.camp&&!u.mineGuard){
    u.camp=id;c.defenders++;u.post={x:c.x,y:c.y}
    u.x=c.x;u.y=c.y
    delete u.conquest;delete u.relief;delete u.war;delete u.trail
   }
  }
  announce('Alliance signed · +5 silver each dawn')
  sendAid(c)
 }
 function royalIncome(){
  for(const c of s.camps){
   for(const lot of c.town||[])if(lot.occupied){
    const k=lot.kind==='Farm'?4:lot.kind==='Market'?1:0
    transact(k,Math.min(2,Math.max(0,storageLimit(s,k)-s.bag[k])))
   }
   if(c.allied&&c.hp)transact(2,5)
   if(c.peace)offerTerms(c)
  }
  for(const b of s.build)if(b.hp&&(b.village||b.restoredVillage))transact(4,6)
 }
 function sendWarband(c,day){
  if((!c.betrayal&&day%(c.faction==='demon'&&day>3?2:3))||c.warDay===day||!c.defenders||!hostileRoom(174))return
  c.warDay=day
  if(s.units.some(u=>u.origin===c.id&&u.war))return
  const rivals=s.camps.filter(o=>o.faction&&o.faction!==c.faction&&!peaceful(o)&&o.defenders)
  const leader=rivals.find(o=>o.id===c.coalitionTarget)
  const rival=leader||rivals.find(o=>o.id===c.betrayal)||nearest(c,rivals,Infinity)
  delete c.betrayal
  if(!rival)return
  c.rival=rival.id
  const trail=pathTo(c,rival)
  if(!trail.length)return
  for(let i=0;i<2+Math.min(2,c.holdings);i++)
   realmUnit(c,i?'Imp':'Ogre',c,{war:rival.id,trail:trail.slice()})
 }
 function warStep(f){
  const c=s.camps.find(o=>o.id===f.origin&&o.hp)
  const site=s.camps.find(o=>o.id===f.war&&o.hp)
  if(!c||!site||peaceful(site)||site.faction===c.faction){
   if(!c){f.hp=0;return}
   f.relief=true;f.post={x:c.x,y:c.y};f.trail=pathTo(f,c)
   delete f.war;return
  }
  f.cd--
  const rival=nearest(f,s.units.filter(u=>u.hp&&(u.camp===site.id||
   u.origin===site.id&&(u.war||u.bastion))),dist(f,site)<1.4?8:4)
  if(rival){
   if(dist(f,rival)<=1.2)hit(f,rival,f.kind==='Ogre'?26:15,18)
   else move(f,rival.x-f.x,rival.y-f.y,.085)
   return
  }
  if(dist(f,site)<1.4&&!site.defenders){
   // A captured capital changes banners, preserving its buildings and mines.
   site.faction=c.faction;site.trust=0;site.overlord=c.id
   delete site.peace;delete site.offer
   for(const o of [...s.units,...s.mines])if(o.origin===site.id||o.domain===site.id){o.faction=c.faction;delete o.peace}
   f.camp=site.id;f.origin=site.id;f.post={x:site.x,y:site.y};site.defenders++
   delete f.war;delete f.trail
   if(revealed(s,site))announce(courts[c.faction].name+' · Capital captured')
   return
  }
  const n=f.trail[0]||site
  if(!pass(n.x,n.y)){f.trail=pathTo(f,site);if(!f.trail.length)f.war=-1;return}
  if(dist(f,n)<.12)f.trail.shift()
  else move(f,n.x-f.x,n.y-f.y,.09)
 }
 function welcomeVisitors(c){
  if(!c.defenders||(!c.allied&&!c.trust)||c.visitDay===s.day)return
  const guests=s.players.filter(p=>p.hp&&dist(c,p)<=3)
  if(!guests.length)return
  const key=c.faction
  if(key==='ice'){
   if(!guests.some(p=>p.hp<p.max))return
   for(const p of guests)p.hp=Math.min(p.max,p.hp+50)
  }else if(key==='undead')c.scoutingUntil=s.tick+200
  else if(key==='goblin')transact(2,4)
  else if(key==='orc')transact(0,20)
  else if(key==='demon')transact(4,10)
  c.visitDay=s.day;c.welcomeAt=s.tick
  for(const p of guests)s.fx.push({x:c.x,y:c.y,X:p.x,Y:p.y,t:14,heal:true})
  announce(courts[key].name+' · '+courts[key].gift)
 }
 // Allocate sentries once per watch. Leave a reserve around the inner keep.
 function postWatch(c,t){
  if(!c.defenders||!(c.stage>=3))return
  const guards=s.units.filter(u=>u.hp&&u.camp===c.id)
  const gates=raidSides.map(d=>rampartAt(s,c,6*d.x,6*d.y)).filter(g=>g?.hp)
  const alarm=c.alarm?.until>t?c.alarm:null
  if(!alarm)delete c.alarm
  const reserve=guards.length>=5?2:0
  const count=Math.min(guards.length-reserve,alarm?5:0)
  if(alarm)guards.sort((a,b)=>dist(a,alarm)-dist(b,alarm))
  let patrol=0
  guards.forEach((u,i)=>{
   delete u.watch
   if(i>=guards.length-reserve){
    u.watch={x:c.x+(i===guards.length-1?1:-1),y:c.y,reserve:true}
    return
   }
   const alert=i<count
   if(!alert&&!gates.length)return
   const dest=alert?alarm:gates[(patrol++ + Math.floor(t/600))%gates.length]
   if(!dest)return
   const dx=dest.x-c.x,dy=dest.y-c.y
   const inset=u.kind==='Archer'?2:1
   const lane=alert?[0,1,-1,2,-2][i]:[0,1,-1,2,-2][Math.floor((i-count)/gates.length)%5]
   const x=dest.x-(Math.abs(dx)===6?Math.sign(dx)*inset:0)+(Math.abs(dx)<6?lane:0)
   const y=dest.y-(Math.abs(dy)===6?Math.sign(dy)*inset:0)+(Math.abs(dy)<6?lane:0)
   for(let offset=0;offset<3;offset++){
    const a=x-Math.sign(dx)*offset,b=y-Math.sign(dy)*offset
    if(Math.max(Math.abs(a-c.x),Math.abs(b-c.y))<6&&pass(a,b)){
     u.watch={x:a,y:b,alert}
     break
    }
   }
  })
 }
 function allyStep(u,foes){
  u.cd--
  const target=nearest(u,foes.filter(f=>f.kind!=='Camp'&&(!u.peace||f.war===u.camp)),u.bastion||u.kind==='Archer'?5:4)
  if(target&&(u.bastion||u.kind==='Archer'||dist(u,target)<1.3)){hit(u,target,u.kind==='Archer'?12:18,20);return}
  if(u.bastion)return
  const capital=u.camp&&s.camps.find(c=>c.id===u.camp)
  let dest=target||u.post
  if(capital&&!target){
   // Walk the perimeter by day and stand watch at night. Leave visitors room.
   const visitor=nearest(u,s.players,1.25)
   const phase=(u.id%8)*Math.PI/4+(s.night?0:Math.floor(s.tick/90)*Math.PI/4)
   const point={x:capital.x+2.6*Math.cos(phase),y:capital.y+2.2*Math.sin(phase)}
   dest=u.watch||(pass(Math.round(point.x),Math.round(point.y))?point:u.post)
   if(visitor){
    const angle=dist(u,visitor)<.05?phase:Math.atan2(u.y-visitor.y,u.x-visitor.x)
    dest={x:u.x+Math.cos(angle),y:u.y+Math.sin(angle)}
   }
  }
  if(dest&&dist(u,dest)>.15)move(u,dest.x-u.x,dest.y-u.y,target?.075:.043)
 }
 function realmUnit(c,kind,pos,extra={}){
  const hp=(kind==='Ogre'?100:42)+(c.tech||0)*12+c.level*9+6*(c.holdings||0)
  const u={...make(kind,pos.x,pos.y,hp),enemy:true,allied:c.allied,faction:c.faction,origin:c.id,...extra}
  s.units.push(u)
  return u
 }
 function expand(c,day){
  if(c.dispatchDay===day||day<2||!c.defenders||!hostileRoom(170))return
  c.dispatchDay=day
  if(c.level>=2&&!c.bastionBuilt){
   const post=freeSpot(c.x+(c.x>0?-2:2),c.y-1,new Set([...s.nodes,...s.mines,...s.camps].map(o=>cell(o.x,o.y))))
   if(post){
    realmUnit(c,'Tower',post,{bastion:true,hp:180,max:180})
    c.bastionBuilt=true
   }
  }
  // A second fortified post extends the settlement to a held mine.
  if(c.holdings>=2&&!c.borderPost&&c.level>=3){
   const mine=s.mines.find(m=>m.domain===c.id)
   const pos=freeSpot(mine.x+1,mine.y,new Set([...s.nodes,...s.mines,...s.camps,...s.units].map(o=>cell(o.x,o.y))))
   if(pos){
    const tower=realmUnit(c,'Tower',pos,{bastion:true,hp:140,max:140,border:mine.id})
    c.borderPost=tower.id
   }
  }
  if(c.level===3&&day>=7&&c.holdings){
   c.level=4;c.max+=160;c.hp+=160
  }
  if(c.holdings>=3||s.units.some(u=>u.origin===c.id&&u.conquest))return
  const reach=Math.min(edge*1.5,10+day*(c.faction==='goblin'?5:3))
  const mines=day>=4?s.mines.concat(s.build.filter(b=>b.kind==='Mine')):s.mines
  const choices=mines.filter(m=>m.domain!==c.id&&dist(c,m)<=reach)
  const score=m=>dist(m,c)-(m.kind==='Mine'?10:m.domain?Math.min(10,day):0)-m.ore*1.5
  const site=choices.sort((a,b)=>score(a)-score(b))[0]
  if(!site)return
  const path=pathTo(c,site)
  if(!path.length)return
  for(let i=0;i<(c.faction==='goblin'?3:2);i++)
   realmUnit(c,i===0?'Ogre':'Imp',c,{conquest:site.id,trail:path.slice()})
 }
 function recruitGuard(c,day){
  if(day<4||!c.defenders||c.recruitDay===day||c.defenders>=garrisonLimit(c))return
  const hall=c.town.find(b=>b.kind==='Barracks'&&!b.disabled)
  if(!hall||c.stores.food<2||!hostileRoom(180))return
  const taken=new Set([...s.units,...s.camps,...c.town].map(o=>cell(o.x,o.y)))
  const post=freeSpot(Math.round((hall.x+c.x)/2),Math.round((hall.y+c.y)/2),taken)
  if(!post||dist(c,post)>5)return
  c.stores.food-=2;c.recruitDay=day;c.defenders++
  const archers=s.units.filter(u=>u.hp&&u.camp===c.id&&u.kind==='Archer').length
  const kind=archers<Math.floor(c.defenders/(c.faction==='undead'?2:3))?'Archer':c.defenders%3===0?'Ogre':'Imp'
  realmUnit(c,kind,post,{camp:c.id,post,peace:c.peace})
 }
 function kingdomTurn(c,t,day){
  c.holdings=s.mines.filter(m=>m.domain===c.id).length
  if(peaceful(c))welcomeVisitors(c)
  if(c.allied){sendAid(c);return}
  if(c.peace){c.dispatchDay=day;return}
  sendWarband(c,day)
  expand(c,day)
  if(!c.defenders||!hostileRoom(180))return
  const bastion=s.units.find(u=>u.origin===c.id&&u.bastion&&u.hp)
  if(bastion&&c.reliefDay!==day&&c.defenders<=2&&nearest(c,s.players,7)){
   c.reliefDay=day
   const source=s.mines.find(m=>m.domain===c.id)||bastion
   const post={x:c.x+1,y:c.y}
   const trail=pathTo(source,post)
   if(trail.length)realmUnit(c,'Ogre',source,{relief:true,trail,post})
  }
  if(s.night&&day%4===0&&c.siegeDay!==day&&s.rules?.waves!==0){
   c.siegeDay=day
   for(let i=0;i<1+Math.min(2,c.holdings)+Math.floor(extraRanks(day)/2);i++)
    realmUnit(c,c.faction==='orc'||c.level===4?'Ogre':'Imp',c,{siege:true})
  }
  if(c.next<=t&&!c.town.some(b=>b.disabled&&b.kind==='Barracks')){
   realmUnit(c,c.level>=3&&c.holdings?'Ogre':'Imp',c)
   c.next=t+Math.max(460,1050-130*(c.level-1)-55*c.holdings-(bastion?90:0))
  }
 }
 function territoryAI(f,speed,allies){
  const c=s.camps.find(o=>o.id===f.origin&&o.hp)
  if(!c){delete f.conquest;delete f.relief;delete f.trail;return false}
  if(f.border&&!s.mines.some(m=>m.id===f.border&&m.domain===c.id)){f.hp=0;if(!f.hamlet)delete c.borderPost;return true}
  const site=f.conquest&&(s.mines.find(m=>m.id===f.conquest)||s.build.find(b=>b.kind==='Mine'&&b.id===f.conquest&&b.hp))
  if(f.conquest&&!site){
   // A player mine destroyed in battle becomes a guarded deposit with a fresh ID.
   const rubble=s.mines.find(m=>dist(m,f)<2)
   if(rubble){f.conquest=rubble.id;f.trail=[];return true}
   delete f.conquest;delete f.trail;return false
  }
  const rival=u=>u.hp&&u.enemy&&u!==f&&(u.mineGuard&&u.mineGuard===site?.id&&u.origin!==f.origin||u.origin&&u.origin!==f.origin&&(u.conquest||u.bastion))
  const target=nearest(f,[...allies,...s.units.filter(rival),...s.build.filter(b=>b.kind==='Mine')],f.bastion?5:2.4)
  if(target){
   if(f.bastion||dist(f,target)<=1.2)hit(f,target,f.bastion?14:f.kind==='Ogre'?20:10,22)
   else move(f,target.x-f.x,target.y-f.y,.065*speed)
   return true
  }
  if(f.bastion)return true
  const next=f.trail[0]
  if(next){
   const key=cell(next.x,next.y),block=obstacleAt(key)
   if(block)hit(f,block,15,20)
   else if(flooded.has(key)){delete f.conquest;delete f.relief;delete f.trail;return false}
   else if(dist(f,next)<.12)f.trail.shift()
   else move(f,next.x-f.x,next.y-f.y,.078*speed)
   return true
  }
  if(f.relief){
   if(c.defenders){f.camp=c.id;c.defenders++}
   delete f.relief;delete f.trail
   return !!f.camp
  }
  if(dist(f,site)>1.2){move(f,site.x-f.x,site.y-f.y,.065*speed);return true}
  if(site.kind==='Mine'||site.guarded)return true
  const defender=s.units.find(u=>u.hp&&u.mineGuard===site.id&&u.origin!==f.origin)
  if(defender){move(f,defender.x-f.x,defender.y-f.y,.065*speed);return true}
  if(site.domain!==c.id){
   delete site.hamlet
   site.domain=c.id;site.faction=c.faction
   if(surveyed(s.chart,site))announce(courts[c.faction].name+' · '+mineTypes[site.ore][0]+' · Occupied')
  }
  f.mineGuard=site.id;f.post={x:site.x,y:site.y}
  delete f.conquest;delete f.trail
  return true
 }
 // Independent seed keeps patrol and resource rolls stable across save migrations.
 if(!s.shrines){
  s.shrines=[]
  let seed=(s.townSeed||731)>>>0
  const roll=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
  const occupied=new Set(s.nodes.map(o=>cell(o.x,o.y)))
  const landmarks=[...s.camps,...s.mines,...s.treasures]
  for(const [index,side] of worldOrder(seed,0xa45c,4).entries()){
   const d=raidSides[side]
   for(let attempt=0;attempt<100;attempt++){
    const r=24+roll(Math.min(edge-3,43)-24),l=roll(35)-17
    const x=d.x*r+d.y*l,y=d.y*r+d.x*l
    if(!pass(x,y)||blocks.has(cell(x,y))||occupied.has(cell(x,y))||nearest({x,y},landmarks,4))continue
    if(!pathTo({x,y},home).length)continue
    s.shrines.push({index,side,x,y,boss:shrineBosses[index]})
    break
   }
  }
 }
 // Separate deterministic stream so migrating old saves never rerolls the world.
 if(!s.lairs){
  s.lairs=[]
  let seed=(s.townSeed||731)>>>0
  const far=()=>Math.floor(edge*.62+((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*(edge*.38-5))
  const landmarks=[...s.shrines,...s.mines,...s.camps,...s.treasures,...s.build]
  const occupied=new Set(s.nodes.map(o=>cell(o.x,o.y)))
  // Score the whole clearing, including the approach to each vault and bridge.
  const routes=(s.roads||[]).map((end,i)=>{
   const d=raidSides[i%4],depth=i<4?19:edge-5
   return [{x:d.x*depth,y:d.y*depth},end]
  })
  for(const b of s.crossings)routes.push([b.vertical?{x:0,y:b.y}:{x:b.x,y:0},b])
  function clearanceScore(x,y){
   let score=0
   for(const [a,b] of routes){
    const dx=b.x-a.x,dy=b.y-a.y
    const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)))
    score+=Math.max(0,6-Math.hypot(x-a.x-t*dx,y-a.y-t*dy))*3
   }
   for(let i=x-3;i<=x+3;i++)for(let j=y-4;j<=y+2;j++){
    const k=cell(i,j)
    if(flooded.has(k)||paved.has(k)||blocks.has(k))score+=3
    if(occupied.has(k))score+=Math.abs(i-x)<3&&j>=y-2?4:1
   }
   return score
  }
  const corners=worldOrder(seed,0xc5db,4)
  wildLords.forEach((boss,index)=>{
   const corner=corners[index]
   let best,score=Infinity
   for(let attempt=0;attempt<180;attempt++){
    const x=far()*(corner%2?1:-1),y=far()*(corner<2?-1:1)
    if(!pass(x,y)||occupied.has(cell(x,y))||nearest({x,y},landmarks,5))continue
    const penalty=clearanceScore(x,y)
    if(penalty>=score||!pathTo({x,y},home).length)continue
    best={index,x,y,boss,lord:true}
    score=penalty
    if(!score)break
   }
   if(best)s.lairs.push(best)
  })
 }
 // Grow uneven stands of harvestable resources on existing terrain. Leave the
 // family's paths and southern approach open, including on older saves.
 if(!s.habitatGrowth){
  const taken=new Set([...s.nodes,...s.chests,...s.crossings].map(o=>cell(o.x,o.y)))
  const landmarks=[...s.camps,...s.mines,...s.shrines,...s.treasures]
  const stands=[
   [[-3,-2,0,0,2],[1,-3,2,0],[4,1,4]],
   [[2,-2,0,0,4],[-2,-3,1,0],[-4,1,4,0]],
   [[-1,-3,0,4,0],[3,-1,4,0],[-4,2,3]],
   [[3,-2,3,0],[-3,-2,3,4,0],[4,2,4]]
  ]
  for(const site of s.lairs){
   let seed=(s.townSeed||731)^cell(site.x,site.y)
   const offset=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)%3)-1
   const flip=offset()<0?-1:1
   for(const [dx,dy,...kinds] of stands[site.index]){
    for(const k of kinds)for(let attempt=0;attempt<9;attempt++){
     const x=site.x+flip*(dx+offset()),y=site.y+dy+offset(),key=cell(x,y)
     if(Math.abs(x-site.x)<3&&y>site.y-2)continue
     if(!pass(x,y)||taken.has(key)||blocks.has(key)||paved.has(key)||nearest({x,y},landmarks,2.5))continue
     s.nodes.push({x,y,k,ready:0})
     taken.add(key)
     break
    }
   }
  }
  s.habitatGrowth=true
 }
 // Reserve future ramparts before players assign jobs to gathering nodes.
 if(!checkpoint){
  const towns=s.camps.filter(c=>c.faction&&c.town)
  const taken=new Set([...s.nodes,...s.build,...s.crossings,...s.chests,...s.treasures,...s.mines,
   ...s.shrines,...s.lairs,...s.camps,...towns.flatMap(c=>c.town)].map(o=>cell(o.x,o.y)))
  const boundary=new Set()
  for(const c of towns)for(let x=-6;x<=6;x++)for(let y=-6;y<=6;y++){
   const key=cell(c.x+x,c.y+y)
   if(Math.abs(x)===6||Math.abs(y)===6)boundary.add(key)
   taken.add(key)
  }
  for(const n of s.nodes)if(boundary.has(cell(n.x,n.y))){
   const pos=freeSpot(n.x,n.y,taken)
   if(pos){Object.assign(n,pos);taken.add(cell(pos.x,pos.y))}
  }
 }
 // Hidden trials use a private random stream. Reserve walkable arenas away
 // from capitals and roads without changing the seed used for combat.
 if(!s.sanctuaries){
  s.sanctuaries=[]
  let seed=(s.townSeed||731)^0xaf439
  const roll=n=>Math.floor(((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*n)
  const sites=[...s.mines,...s.treasures,...s.chests,...s.lairs,...s.shrines,...s.build]
  for(const [type,side] of worldOrder(seed,793,4).slice(0,3).entries()){
   for(let attempt=0;attempt<640;attempt++){
    const sector=attempt<200?side:roll(4),d=raidSides[sector]
    const range=Math.min(edge-5,30+type*40)
    const r=19+roll(range-18),l=roll(2*r-9)-r+5
    const x=r*d.x+l*d.y,y=r*d.y+l*d.x,pos={x,y}
    if(nearest(pos,sites,6)||nearest(pos,s.camps,11)||nearest(pos,s.sanctuaries,14))continue
    let dry=true
    for(let i=-3;i<=3&&dry;i++)for(let j=-3;j<=3;j++)if(!pass(x+i,y+j)||blocks.has(cell(x+i,y+j))){dry=false;break}
    if(!dry||!pathTo(pos,home).length)continue
    s.sanctuaries.push({type,side:sector,x,y,seed:roll(1e9)})
    break
   }
  }
 }
 function startRuin(site){
  const order=worldOrder(site.seed,1+(site.attempts||0),4)
  site.attempts=(site.attempts||0)+1
  site.run={order,step:0,start:s.tick,next:s.tick+70,end:s.tick+440,marks:[],inside:[]}
  delete site.failed
 }
 function ruinTick(site,t){
  if(site.cleared)return
  if(!site.run&&t%5)return
  const heroes=s.players.filter(u=>u.hp&&!u.offline&&dist(u,site)<=14)
  if(!heroes.length&&!site.run)return
  if(!site.found&&heroes.some(u=>dist(u,site)<=7))site.found=true
  const run=site.run
  if(!run)return
  const party=heroes.filter(u=>dist(u,site)<=4.6)
  const burn=(u,pct)=>hit({kind:'Trap',enemy:true,x:site.x,y:site.y},u,Math.ceil(u.max*pct),0,false)
  function fail(){
   delete site.run;site.failed=t+100
  }
  if(!party.length)return fail()
  if(t>=run.end){
   for(const u of party)burn(u,.8)
   return fail()
  }
  const pads=ruinPads(site)
  if(site.type===1){
   // Every survivor must shelter. A single miss hurts and resets the chain.
   if(t<run.next)return
   const exposed=party.filter(u=>dist(u,pads[run.order[run.step]])>1.05)
   for(const u of exposed)burn(u,.55)
   run.step=exposed.length?0:run.step+1
   run.next=t+Math.max(55,68-Math.floor(s.day/5))
  }else{
   if(site.type===2){
    run.marks=run.marks.filter(m=>m.at+7>t)
    for(const m of run.marks)if(m.at===t)for(const u of party)if(dist(u,m)<1.22)burn(u,.46)
    if((t-run.start)%17===0)for(const {x,y} of party)run.marks.push({x,y,at:t+20})
   }
   const on=pads.map((pad,i)=>party.some(u=>u.hp&&dist(u,pad)<.84)?i:-1).filter(i=>i>=0)
   for(const i of on){
    if(run.inside.includes(i))continue
    if(i===run.order[run.step]){run.step++;break}
    if(site.type===0){
     for(const u of party)if(dist(u,pads[i])<.84)burn(u,.5)
     run.step=0;break
    }
   }
   run.inside=on
  }
  if(run.step<4)return
  site.cleared=true;delete site.run
  awardXP(90)
  for(const u of party)if(u.hp){
   u.shards=(u.shards||0)+12
   if((u.hoard?.length||0)<18)dropLoot(u,5)
   else u.shards+=24
  }
  site.won=t+150
 }
 survey()
 function publicView(previous){
  const view={...s,lairs:s.lairs.filter(o=>o.found),shrines:s.shrines.filter(o=>o.found),provinces:s.provinces.filter(o=>surveyed(s.chart,o))}
  // Only the room publisher supplies its last immutable wire snapshot.
  // Raw publicView() remains exact for tests and independent consumers.
  if(previous){
   for(const k of ['sight','chart','bag','studies'])if(!dirty.has(k))view[k]=previous[k]
  }
  view.sanctuaries=s.sanctuaries.filter(o=>o.found)
  view.nodes=previous&&!dirty.has('nodes')?previous.nodes:s.nodes.filter(o=>revealed(s,o))
  if(network&&arguments.length)dirty.clear()
  for(const key of ['mines','camps','units','chests','treasures','wildlife'])view[key]=s[key].filter(o=>revealed(s,o))
  if(s.worldEvent?.key==='legend'){
   const {side,...event}=s.worldEvent
   view.worldEvent=event
  }
  view.contacts=s.camps.filter(c=>c.faction&&!revealed(s,c)).map(kingdomContact)
  view.units=view.units.map(u=>{if(!u.trail)return u;const {trail,...visible}=u;return visible})
  // Shared fog: use the nearest living teammate, never a single camera.
  // Membership, pickups and every combat entity still publish every tick.
  if(previous&&s.tick%4&&view.wildlife.length){
   const prior=new Map(previous.wildlife.map(a=>[a.id,a]))
   view.wildlife=view.wildlife.map(a=>{
    const old=prior.get(a.id)
    if(!old||!revealed(s,old)||nearest(a,s.players,12)||dist(a,old)>1)return a
    return old
   })
  }
  view.fx=s.fx.filter(f=>surveyed(s.sight,f))
  return view
 }
 function supportExperience(g){
  if(g.supportAt>s.tick)return
  const old=rankOf(g)
  g.xp=Math.min(18,(g.xp||0)+1)
  g.supportAt=s.tick+200
  if(rankOf(g)>old)adjustTroop(g)
 }
 function deployRecruit(b,pos){
   const kind=b.kind==='Chapel'?'Healer':b.kind==='Lodge'?'Archer':'Guard'
   const g={...make(kind,pos.x,pos.y,kind==='Archer'?70:100),owner:b.owner,source:b.id,lv:b.lv,veteran:b.plan==='Veteran Hall'||b.plan==='Hawkeye Lodge'}
   if(companies[b.plan])g.company=b.plan
   if(b.order){g.specialty=b.order;delete b.order}
   adjustTroop(g);s.units.push(g)
 }
 // Fill the practice garrison from its real schools, including their normal
 // capacity, equipment and replacement rules. This is never an input command.
 function stageGarrison(){
  s.units=s.units.filter(u=>!isSoldier(u))
  const taken=new Set([...s.units,...s.players].map(u=>cell(u.x,u.y)))
  for(const b of s.build.filter(b=>b.period)){
   for(let i=0;i<capacity(b);i++){
    let pos=freeSpot(b.x,b.y,taken)
    for(const [x,y] of [[0,-5],[7,0],[0,5],[-7,0]]){
     if(pos)break
     pos=freeSpot(x,y,taken)
    }
    if(!pos)continue
    taken.add(cell(pos.x,pos.y))
    deployRecruit(b,pos)
   }
  }
 }
 function adjustTroop(g){
  const base=(specialties[g.specialty]?.hp??(g.kind==='Archer'?70:100))*(g.kit==='Vigor'?1.25:1)
  const max=Math.round(base*troopPower(g)*(ageOf(s)===3?1.2:1)*unitBonus(s,g)*s.strength/100)
  // Carry injuries through changes in both training level and ration strength.
  if(max!==g.max){
   const last=healthFractions.get(g)
   const ratio=last?.hp===g.hp?last.ratio:g.hp/g.max
   g.hp=g.hp?Math.max(1,Math.round(ratio*max)):0
   healthFractions.set(g,{hp:g.hp,ratio})
   g.max=max
  }
 }
 function rations(t){
  if(t%20)return
  const troops=s.units.filter(u=>!u.enemy&&u.hp&&!isVillager(u))
  if(!troops.length)return
  if(t%mealTicks===0){
   const demand=mealCost(s,troops.length)
   const food=Math.min(s.bag[4],demand)
   transact(4,-food)
   s.rationTarget=60+Math.round(40*food/demand)
  }
  const change=Math.max(-1,Math.min(s.studies.includes(2)?4:2,s.rationTarget-s.strength))
  if(change){
   s.strength+=change
   for(const g of troops)adjustTroop(g)
  }
 }
 function trainSpecialist(b,p,automatic=false){
  const cost=frontierCost[b.kind]
  if(s.units.filter(g=>g.hp&&g.source===b.id).length>=civicValue(b))return automatic?false:note(p,'Training unavailable')
  if(automatic&&cost.some((n,i)=>n+(i===1?recruitReserve(s):0)>s.bag[i]))return false
  const pos=freeSpot(b.x,b.y,new Set([...s.units,...s.players].map(u=>cell(u.x,u.y))))
  if(!pos)return automatic?false:note(p,'No free space')
  if(!pay(p,cost))return false
  const specialty=hireRoles[b.kind],role=specialties[specialty]
  const g={...make(role.base,pos.x,pos.y,role.hp),owner:p.id,source:b.id,lv:b.lv,specialty}
  adjustTroop(g);s.units.push(g);b.recruitAt=s.tick+400
  if(!automatic)note(p,specialty)
  return true
 }
 function spawnVillager(index){
  const taken=new Set([...s.units,...s.players].map(o=>cell(o.x,o.y)))
  const pos=freeSpot(index%2?2:-2,-1,taken)||{x:0,y:0}
  const u={...make('Villager',pos.x,pos.y,65),post:pos,managed:s.priority?true:undefined}
  s.units.push(u)
  const vacancy=s.workerVacancies?.shift()
  if(!vacancy)return
  if(vacancy.k!=null){
   u.managed=false
   u.job={k:vacancy.k,preferred:vacancy.preferred,state:'Searching',progress:0,total:0}
   return
  }
  const site=s.build.find(b=>b.hp&&b.id===vacancy.site)
  if(!site||site.kind==='Mine'&&villagers(s).filter(v=>v.workSite===site.id).length>=mineTypes[site.ore][1])return
  const route=pathTo(u,site,new Set(villagers(s).filter(v=>v!==u&&v.post).map(v=>cell(v.post.x,v.post.y))))
  if(!route)return
  Object.assign(u,{manualPost:true,managed:false,path:route,marching:!!route.length,post:route.at(-1)||pos})
  if(vacancy.repair){if(site.hp<site.max)u.fix=site.id}
  else u.workSite=site.id
 }
 // Bosses scale with the calendar and connected heroes, never player upgrades.
 function spawnBoss(kind,x,y,base,traits){
  const power=Math.min(30,Math.max(0,s.day-9))
  const tier=siegeTier(s.day)
  // Lords already have a separate health curve. Shrines and expeditions
  // share the siege volley protection but have smaller solo health pools.
  if(tier&&!traits.lord)base=Math.round(base*(1+(kind==='King'?1.1:.85)*tier))
  const boss={...make(kind,x,y,base),...traits,enemy:true,base,power}
  if(tier||traits.lord)boss.siegeTier=traits.lord?Math.max(3,siegeTier(s.day)):tier
  scaleBoss(boss)
  s.units.push(boss)
  return boss
 }
 function scaleBoss(b){
  const n=partyCount(s)
  if(!b.base||!b.hp||b.party===n)return
  // Carry the unrounded health share across repeated reconnects.
  if(b.hp!==b.scaledHP)b.share=b.hp/b.max
  b.party=n
  b.max=Math.round(b.base*(1+.5*(n-1))*(1+(n>1?b.power:0)/100))
  b.hp=b.scaledHP=Math.max(1,Math.round(b.max*b.share))
 }
 function wardEligible(b){
  let live=0
  for(const p of s.players)if(!p.offline&&p.hp&&(b.kind!=='Guardian'||dist(p,b)<12)&&++live>=2)return true
  return false
 }
 function updateWard(b){
  if(!b.hp||!b.base||b.wardDone||!b.ward&&b.hp>b.max/2)return
  if(!wardEligible(b)){
   delete b.ward
   return
  }
  b.ward??={}
  if(b.ward.until<=s.tick||b.ward.first&&!s.players.some(p=>p.id===b.ward.first&&p.hp&&!p.offline))b.ward={}
 }
 function rosterChanged(){
  sizeRaid()
  if(partyCount(s)<2&&s.raid.ambush&&!s.raid.ambush.sent)delete s.raid.ambush
  for(const u of s.units)if(u.boss&&u.base){scaleBoss(u);updateWard(u)}
 }
 function dropOrder(id){
  if(!s.teamOrders)return
  s.teamOrders=s.teamOrders.filter(o=>o.id!==id)
  for(const o of s.teamOrders)o.responders=o.responders.filter(n=>n!==id)
 }
 function coordinate(p,data){
  if(data.a==='TeamRole'){
   if(teamRoles.includes(data.role))p.teamRole=data.role
   return
  }
  if(data.a==='TeamOrder'){
   const {x1:x,y1:y,signal}=data
   if(!p.hp||!teamSignals.includes(signal)||!Number.isInteger(x)||!Number.isInteger(y)||Math.max(Math.abs(x),Math.abs(y))>edge)return
   s.teamOrders=(s.teamOrders||[]).filter(o=>o.id!==p.id)
   s.orderSerial=(s.orderSerial||0)+1
   s.teamOrders.push({id:p.id,serial:s.orderSerial,signal,x,y,end:s.tick+900,responders:[]})
   return
  }
  const order=s.teamOrders?.find(o=>o.serial===data.serial&&o.end>s.tick)
  if(!order)return
  if(data.a==='CancelOrder'){
   if(order.id===p.id)s.teamOrders=s.teamOrders.filter(o=>o!==order)
   return
  }
  if(order.id===p.id||typeof data.join!=='boolean')return
  for(const o of s.teamOrders)if(data.join||o===order)o.responders=o.responders.filter(n=>n!==p.id)
  if(data.join)order.responders.push(p.id)
 }
 function creditHero(p,key,amount){
  if(!amount||s.players.length<2)return
  p.contribution??={kills:0,resources:0,repairs:0}
  p.contribution[key]=(p.contribution[key]||0)+amount
 }
 function clearRescues(id){
  for(const hero of s.players)if(hero.id===id||hero.rescue?.id===id)delete hero.rescue
 }
 function reviveHero(p,o,hp){
  o.hp=hp
  delete o.back
  clearRescues(o.id)
  o.protectedUntil=s.tick+30
  creditHero(p,'rescues',1)
  note(o,'Rescued · Protected for 1.5s')
 }
 function progressRescues(t){
  for(const p of s.players){
   const i=p.input
   const target=p.hp&&!p.offline&&i.r&&!i.x&&!i.y&&!i.fire&&!i.e&&
    !(p.dash?.end>=t||p.glide?.end>t||p.hurt>=t-1)&&fallenNear(s,p,2)
   if(!target){delete p.rescue;continue}
   if(p.rescue?.id!==target.id)p.rescue={id:target.id,ticks:0}
   if(++p.rescue.ticks<rescueTicks)continue
   reviveHero(p,target,Math.ceil(target.max/2))
   s.fx.push({x:p.x,y:p.y,X:target.x,Y:target.y,t:10,heal:true})
   note(p,'Rescue complete')
  }
 }
 function connection(id,online){
  const p=s.players.find(p=>p.id===id)
  if(!p||online===!p.offline)return
  if(online)delete p.offline
  else{
   clearRescues(id)
   dropOrder(id)
   delete p.approach;p.offline=true;p.input={};p.harvest=null;p.gather=null;p.repair=null;p.skillEnd=0
  }
  finishIfReady()
  rosterChanged()
 }
 // Grant starter guards only when the party reaches a new peak.
 let peakPlayers=Math.max(s.players.length,saved?.peakPlayers||0)
 function join(id){
  const [x,y]=heroStarts[id-1]
  let p=make('Hero',x,y,120+8*(s.heroLevel-1))
  let occupied=new Set([...s.units,...s.players].map(u=>cell(u.x,u.y)))
  let start=freeSpot(p.x,p.y,occupied)||{x:0,y:2}
  Object.assign(p,start,{id,rankLevel:s.heroLevel,profession:0,relic:-1,input:{},blade:1,auto:true,points:Math.min(talentCap,s.banners+talentLevels.filter(lv=>s.heroLevel>=lv).length),talents:talents.map(()=>0),msg:'Protect the keep',until:s.tick+60})
  if(s.keepOnly&&s.build.length===1&&s.day===1){
   p.msg='B · Build a tower or barracks before nightfall'
   p.until=s.tick+200
  }
  s.players.push(p)
  if(allowDev)s.devHost??=id
  for(let b of s.build)if(b.period&&!b.owner)b.owner=id
  occupied.add(cell(p.x,p.y))
  if(!s.keepOnly&&s.players.length>peakPlayers)for(let j of [-1,1]){
   let slot=freeSpot(p.x+j,p.y,occupied)
   if(slot){
    occupied.add(cell(slot.x,slot.y))
    const g={...make('Guard',slot.x,slot.y,100),owner:id}
    adjustTroop(g);s.units.push(g)
   }
  }
  peakPlayers=Math.max(peakPlayers,s.players.length)
  rosterChanged()
  if(!s.settled){
   s.settled=true
   if(!s.keepOnly){spawnVillager(0);spawnVillager(1)}
  }
  survey()
 }
 function leave(id){
  clearRescues(id)
  dropOrder(id)
  s.players=s.players.filter(p=>p.id!=id)
  if(s.ballot){
   delete s.ballot.votes[id]
   finishIfReady()
  }
  if(s.devHost===id)s.devHost=s.players[0]?.id
  for(const u of s.units){
   if(u.owner===id)u.owner=s.players[0]?.id??id
   if(u.guide===id){
    delete u.guide
    if(u.follow){u.follow=false;u.post={x:u.x,y:u.y};u.path=[]}
   }
  }
  for(const b of s.build){
   if(b.owner===id)b.owner=s.players[0]?.id
   if(b.builder===id)b.builder=s.players[0]?.id
  }
  rosterChanged()
  if(s.players.length)survey()
 }
 function nearest(p,list,range){
  let target
  for(let b of list)if(!b.offline&&(b.hp===undefined||b.hp>0)&&dist(b,p)<range){target=b;range=dist(b,p)}
  return target
 }
 function note(p,msg){p.msg=msg;p.until=s.tick+40}
 // Personal XP keeps growing after the shared team track reaches ten.
 function gainRank(p,amount){
  if(!p||p.offline||heroRank(p,s)>=50)return
  p.rankLevel=heroRank(p,s)
  p.rankXP=(p.rankXP||0)+amount
  while(p.rankLevel<50&&p.rankXP>=rankGoal(p.rankLevel)){
   p.rankXP-=rankGoal(p.rankLevel)
   p.rankLevel++;p.levelAt=s.tick
   if(p.rankLevel===50)p.rankXP=0
   note(p,heroTitle(p,s)+' · Lv '+p.rankLevel+' · +1 attack'+(p.rankLevel%5===0?' · +1 Skill points':'')+' · H')
  }
 }
 function choosePolicy(){
  if(s.policy!=null||!s.policyEnd)return
  const votes=landmarks.map((_,i)=>policyVotes(s,i)),best=Math.max(...votes)
  if(best<=partyCount(s)/2&&s.policyEnd>s.tick)return
  delete s.policyEnd
  if(best&&votes.filter(v=>v===best).length===1){
   s.policy=votes.indexOf(best)
   announce(policies[s.policy][1]+' · '+landmarks[s.policy]+' · B')
  }else announce('Tied vote · Vote again at the Keep')
  for(const hero of s.players)delete hero.policyVote
 }
 // Only the direction and progress are public until a scout charts the site.
 function crownHunt(p){
  if(home.lv<8||dist(p,home)>3||s.crownHunt||s.crownDay===s.day||s.practice)return
  const seed=Math.floor(random()*4)
  const reserved=[...s.build,...s.camps,...s.chests,...s.mines,...s.treasures,...s.lairs,...s.shrines]
  exterior??=exposedTiles()
  for(let i=0;i<80;i++){
   const side=(seed+i)%4,offset=Math.round((random()-.5)*edge)
   const pos=raidPoint({side,offset},Math.round(edge*(.66+random()*.23)))
   if(exterior[routeIndex(cell(pos.x,pos.y))]!==2||reserved.some(o=>dist(o,pos)<7))continue
   if(i<40&&surveyed(s.chart,pos))continue
   if(!pathTo(p,pos,null,2)?.length)continue
   const rank=Math.min(10,home.lv-7+(s.crownWins||0))
   const vault={...make('Camp',pos.x,pos.y,900+rank*180),enemy:true,vault:side,crownRank:rank,room:0,defenders:0}
   s.camps.push(vault)
   s.crownHunt={side,room:0,rank}
   return announce('Crown vault · '+raidSides[side].name)
  }
  note(p,'Open the gates to reach the frontier')
 }
 function royalCommand(p,a,d){
  if(dist(p,home)>3)return note(p,'Return to keep')
  if(a==='Policy'){
   if(home.lv<7||s.policy!=null||!Number.isInteger(d.index)||!landmarks[d.index])return
   s.policyEnd??=s.tick+600
   p.policyVote=d.index
   choosePolicy()
  }else if(a==='Decree'){
   if(home.lv<15||s.decreeAt>s.tick)return
   s.decreeAt=s.tick+2400
   for(const o of [...s.build,...s.players,...s.units.filter(isSoldier)])if(o.hp)o.hp=Math.min(o.max,o.hp+Math.ceil(o.max*.4))
   announce('Royal decree · 40% health restored')
  }else if(a==='FocusPath'){
   if(heroRank(p,s)>=20&&Number.isInteger(d.index)&&branches[d.index])p.focusPath=d.index
  }else if(a==='Discipline'){
   const {index,choice,profession}=d
   if(profession!==p.profession||!Number.isInteger(index)||index<0||index>=3||
      ![0,1].includes(choice)||heroRank(p,s)<disciplineLevels[index]||
      (index>0&&!skillNode(p,index-1))||skillActive(p,s.tick))return
   p.disciplines??={}
   const route=p.disciplines[profession]??=[]
   route[index]=choice
  }else if(a==='Fork'){
   if(Number.isInteger(d.index)&&branches[d.index]&&branch(p,d.index)>=2&&[0,1].includes(d.choice)){
    p.forks??=[null,null,null]
    p.forks[d.index]=d.choice
   }
  }else if(a==='Branch'){
   if(!Number.isInteger(d.index)||!branches[d.index]||d.rank!==branch(p,d.index)||d.rank>=5||pathPoints(p,s)<=0)return
   p.paths??=[0,0,0];p.paths[d.index]++
  }
 }
 function kingdomCast(p){
  if(!kingdomPowers[s.policy])return
  const inRange=o=>o.hp>0&&!o.offline&&dist(p,o)<=5
  if(s.policy===0){
   // Refresh the rally instead of stacking damage across simultaneous casts.
   for(const u of s.players)if(inRange(u))u.rallyUntil=s.tick+100
   for(const u of s.units)if(isSoldier(u)&&inRange(u))u.rallyUntil=s.tick+100
  }else if(s.policy===1){
   const damaged=s.build.filter(b=>inRange(b)&&b.hp<b.max)
   damaged.sort((a,b)=>a.hp/a.max-b.hp/b.max)
   for(const b of damaged.slice(0,3)){
    creditHero(p,'repairs',mend(b,s.tick,false,75))
    s.fx.push({x:p.x,y:p.y,X:b.x,Y:b.y,t:10,heal:true})
   }
  }else{
   const targets=s.units.filter(u=>u.enemy&&!peaceful(u)&&inRange(u)&&!(u.dash?.end>=s.tick))
   targets.sort((a,b)=>dist(p,a)-dist(p,b))
   for(const u of targets.slice(0,5)){
    const before=u.hp
    hit(p,u,40,0,false)
    if(u.hp<before)u.slow=Math.max(u.slow||0,s.tick+60)
    s.fx.push({x:u.x,y:u.y-2,X:u.x,Y:u.y,t:8,style:'lightning'})
   }
  }
  p.kingdomCastAt=s.tick
 }
 function special(p,ultimate){
  const level=heroRank(p,s),key=ultimate?'ultimateAt':'techniqueAt'
  if(level<(ultimate?25:15)||p[key]>s.tick)return
  const {radius,amount,cooldown,targets:limit,support,node}=specialStats(p,s,ultimate),job=p.profession
  const allies=[...s.players,...s.units.filter(u=>!u.enemy)]
  if(support){
   if(job===0||job===8)allies.push(...s.build)
   for(const u of allies){
    if(dist(p,u)>radius||u.offline)continue
    if(!u.hp&&(job===2||job===6)&&ultimate&&u.kind==='Hero')reviveHero(p,u,1)
    if(!u.hp)continue
    const building=s.build.includes(u)
    if(node==='guard'&&!building)u.protectedUntil=Math.max(u.protectedUntil||0,s.tick+30)
    if(node==='purify')delete u.woundedUntil
    u.hp=Math.min(u.max,u.hp+amount*(node==='fortify'&&building?2:1))
    s.fx.push({x:p.x,y:p.y,X:u.x,Y:u.y,t:9,heal:true,style:heroSupport[job]})
   }
  }else{
   const targets=s.units.filter(u=>u.enemy&&u.hp&&!peaceful(u)&&dist(p,u)<=radius)
    .sort((a,b)=>dist(a,p)-dist(b,p)).slice(0,limit)
   if(!targets.length)return note(p,'No enemies in range')
   for(const u of targets){
    if(job===3||job===5)u.slow=s.tick+(ultimate?100:50)
    if(node==='snare')u.slow=Math.max(u.slow||0,s.tick+60)
    const before=u.hp
    hit(p,u,node==='pierce'&&u===targets[0]?amount*2:amount,0,false)
    if(node==='drain'&&u.hp<before)p.hp=Math.min(p.max,p.hp+5)
    s.fx.push({x:p.x,y:p.y,X:u.x,Y:u.y,t:7,style:(ultimate?finishers:techniques)[job]})
   }
  }
  p.castAt=s.tick;p.castTier=ultimate?2:1
  p[key]=s.tick+Math.round(20*cooldown)
  note(p,paths[job][ultimate?3:2])
 }
 function rollAffixes(count){
  const pool=[0,1,2,3,4]
  return Array.from({length:count},()=>{
   const i=pool.splice(Math.floor(random()*pool.length),1)[0]
   return [i,1+Math.floor(random()*[6,4,3,8,2][i])]
  })
 }
 function dropLoot(p,floor=0){
  if(!p||p.offline)return
  p.hoard??=[]
  if(p.hoard.length>=18){p.shards=(p.shards||0)+3;return note(p,'Pack full · +3 shards')}
  const grade=Math.max(floor,Math.floor(random()**2*6))
  const item={id:++seq,slot:Math.floor(random()*lootSlots(p,s)),house:Math.floor(random()*3),grade,
   rolls:rollAffixes(Math.min(5,grade+1)),plus:0,revision:0}
  p.hoard.push(item)
  note(p,lootGrades[grade]+' · '+heirloomSlots[item.slot]+' · I')
 }
 function manageLoot(p,d){
  if(dist(p,home)>3)return note(p,'Return to keep')
  if(d.op==='wildCraft'){
   if(!wildLords.includes(d.boss)||!p.wildTrophies?.includes(d.boss)||!(p.shards>=12)||p.shards!==d.shards||(p.hoard?.length||0)>=18)return
   const [name,slot,house]=lordGear[d.boss]
   p.shards-=12
   p.wildTrophies.splice(p.wildTrophies.indexOf(d.boss),1)
   p.hoard??=[]
   p.hoard.push({id:++seq,slot,house,origin:d.boss,grade:5,rolls:rollAffixes(5),plus:0,revision:0})
   return note(p,name)
  }
  if(d.op==='craft'){
   if(home.lv<11||!(p.shards>=12)||(p.hoard?.length||0)>=18||p.shards!==d.shards)return
   p.shards-=12;return dropLoot(p,4)
  }
  const item=p.hoard?.find(o=>o.id===d.target&&o.revision===d.revision)
  if(!item)return
  const worn=equippedLoot(p,item)
  const spend=n=>{if(!(p.shards>=n))return false;p.shards-=n;return true}
  switch(d.op){
   case 'wear':
    if(item.slot>=lootSlots(p,s))return
    p.wearing??=[];p.wearing[item.slot]=worn?null:item.id;break
   case 'enhance':
    if(item.plus>=15||!spend(lootCost(item)))return
    item.plus++;break
   case 'reroll':
    if(!spend(3))return
    item.rolls=rollAffixes(item.rolls.length);break
   case 'socket':
    if(![0,1,2].includes(d.gem)||item.gem===d.gem||!spend(4))return
    item.gem=d.gem;break
   case 'salvage':
    if(worn)return
    p.shards=(p.shards||0)+item.grade+1+item.plus
    p.hoard.splice(p.hoard.indexOf(item),1);break
   case 'gift':{
    const other=s.players.find(o=>o.id===d.to&&!o.offline&&o!==p&&o.hp&&dist(o,home)<=3)
    if(worn||!other||other.hoard?.length>=18)return
    other.hoard??=[];other.hoard.push(item);p.hoard.splice(p.hoard.indexOf(item),1)
    note(other,'Gift received · I');break
   }
   default:return
  }
  item.revision++
  p.lootStats=heirloomStats(p)
  p.mythic=p.hoard.some(o=>o.grade===5&&equippedLoot(p,o))
 }
 function awardXP(amount,actor){
  amount=boosted(amount,boon(s,'learning'))
  for(const hero of s.players)gainRank(hero,amount+(hero===actor?Math.ceil(amount*.5):0))
  if(s.heroLevel>=maxHeroLevel)return
  s.xp+=amount
  while(s.heroLevel<maxHeroLevel&&s.xp>=xpGoal(s.heroLevel)){
   s.xp-=xpGoal(s.heroLevel)
   s.heroLevel++
   if(s.heroLevel===maxHeroLevel)s.xp=0
   const unlock=relics.find(r=>r.level===s.heroLevel)
   for(const p of s.players){
    p.rankLevel=heroRank(p,s)
    p.max+=8
    if(p.hp)p.hp+=8
    p.levelAt=s.tick
    const point=talentLevels.includes(s.heroLevel)&&grantTalent(p)
    note(p,'Level '+s.heroLevel+(point?' · +1 talent':'')+(unlock?' · '+unlock.name+' unlocked · H':' · +8 HP · +1 attack'))
   }
  }
 }
 function collect(p,items){
  items.forEach((v,k)=>transact(k,v))
  p.pickups=(p.pickups||[]).filter(o=>o.end>s.tick)
  p.pickups.push({items,end:s.tick+40})
 }
 function pay(p,c){
  let i=c.findIndex((v,i)=>v>s.bag[i])
  if(i>=0){note(p,'Need '+(c[i]-s.bag[i])+' more '+goods[i]);return false}
  c.forEach((v,i)=>transact(i,-v));return true
 }
 function configure(p,changes){
  if(!changes||typeof changes!=='object'||Array.isArray(changes))return
  const fields=devFields(s,p)
  for(const [key,value] of Object.entries(changes)){
   if(!Object.hasOwn(fields,key)||!Number.isInteger(value))return
   const [,,min,max]=fields[key]
   if(Array.isArray(min)?value<0||value>=min.length:value<min||value>max)return
  }
  const v=Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,changes[k]??f[1]]))
  const scenario=eventKeys[v.scenario-1]
  if(scenario==='legend'&&(!v.boss||s.units.some(u=>u.hp&&u.kind==='King'))||
     scenario==='invasion'&&!v.waves)return note(p,'Check boss and wave settings')
  const duration=v.night?v.nightSeconds:v.daySeconds
  if(v.limit&&v.limit<v.day||changes.left!=null&&v.left>duration)return note(p,'Check the final day and time remaining')
  const before=clockAt(s)
  if(!Object.keys(changes).length)return
  s.started=true
  s.rules??={}
  for(const k of ['daySeconds','nightSeconds','limit','climate','gather','regrow','damage','enemyDamage','waves','patrols','boss','escortCount'])s.rules[k]=v[k]
  dirty.add('bag')
  goods.forEach((key,i)=>s.bag[i]=v[key])
  if(changes.level!=null){
   const bonus=8*(v.level-s.heroLevel)
   s.heroLevel=v.level;s.xp=0
   for(const hero of s.players){
    hero.rankLevel=heroRank(hero,s)
    hero.max+=bonus
    if(hero.hp)hero.hp=Math.max(1,Math.min(hero.hp+bonus,hero.max))
    if(relics[hero.relic]?.level>v.level)hero.relic=-1
   }
  }
  p.blade=v.blade;p.points=v.points
  if(changes.health!=null)p.hp=Math.ceil(p.max*v.health/100)
  if(v.repairs)for(const b of s.build)b.hp=b.max
  if(changes.keep!=null)home.hp=Math.ceil(home.max*v.keep/100)
  if(forgeMaterials.some(k=>k in changes))s.materials=forgeMaterials.map(k=>v[k])
  gearNames.forEach((key,i)=>{
   if(!(key in changes))return
   if(i<4){
    p.inventory??=[0,0,0,0]
    p.equipped??=[0,0,0,0]
    p.inventory[i]=p.equipped[i]=v[key]
   }else{
    s.armory??=[0,0,0]
    s.armory[i-4]=v[key]
   }
  })
  if(changes.strength!=null)s.strength=s.rationTarget=v.strength
  if(changes.strength!=null||gearNames.slice(4).some(k=>k in changes)){
   for(const g of s.units.filter(isSoldier))adjustTroop(g)
  }
  if(v.troops){
   const kind=fields.troops[2][v.troops]
   const taken=new Set([...s.units,...s.players].map(u=>cell(u.x,u.y)))
   for(let i=0;i<v.count&&s.units.length<200;i++){
    const pos=freeSpot(Math.round(p.x),Math.round(p.y),taken)
    if(!pos)break
    taken.add(cell(pos.x,pos.y))
    const u=make(kind,pos.x,pos.y,kind==='Villager'?65:100)
    u.post=pos
    if(!isVillager(u)){u.owner=p.id;adjustTroop(u)}
    s.units.push(u)
   }
  }
  if(['day','night','left','daySeconds','nightSeconds'].some(k=>k in changes)){
   const enterForecast=v.day===s.day&&!s.night&&v.night&&s.raid.pattern
   const newPhase=v.day!==s.day||v.night!==+s.night
   const oldRemaining=(s.night?before.cycle:before.daylight)-before.phase
   let remaining=newPhase?duration*20:Math.min(duration*20,oldRemaining)
   if(changes.left!=null)remaining=v.left*20
   const {daylight,cycle}=clockAt(s)
   const phase=(v.night?cycle:daylight)-remaining
   s.origin=s.tick-((v.day-1)*cycle+phase)
   s.day=v.day;s.night=!!v.night;s.left=Math.ceil(remaining/20)
   if(newPhase){
    startDay(!!v.scenario)
    for(const u of s.units)delete u.captain
    if(enterForecast)s.raid.start=s.tick+daylight-phase
    else planRaid()
    if(s.night&&v.waves)launchRaid()
   }else s.raid.start=s.tick+daylight-phase
   if(!s.cart)scheduleCaravan(phase>=daylight?1:0)
  }
  // Preserve the scouted lane when the host changes only the escort count.
  if(!s.night&&changes.escortCount!=null&&s.raid.pattern){
   sizeRaid()
  }
  if(!s.night&&s.rules.waves&&s.left<=30&&!s.raid.pattern)scoutRaid()
  survey()
  if(v.scenario){
   if(s.calendarDay!==s.day)startDay(true)
   beginEvent(eventKeys[v.scenario-1])
  }else announce('Developer settings applied')
 }
 function input(id,data){
  let p=s.players.find(p=>p.id==id)
  if(!p||p.offline||!data||typeof data!='object'||s.over)return
  if(['TeamRole','TeamOrder','CancelOrder','AnswerOrder'].includes(data.a))return coordinate(p,data)
  if(data.a==='Vote'||data.a==='Event'){councilAction(p,data);return}
  if(data.a==='Dev'){if(allowDev&&id===s.devHost)configure(p,data.changes);return}
  if(data.a==='Rename'){
   const name=playerName(data.name)
   if(name)p.displayName=name
   return
  }
  p.input=data
  if(!p.hp)return
  if(data.x||data.y||data.a||data.fire||data.e||data.r){p.harvest=null;delete p.approach}
  if(data.x||data.y||data.a==='Dash'||(!data.e&&!p.harvest&&!p.gather?.automatic))p.gather=null
  if(data.start||data.a||data.x||data.y||data.e||data.r||data.fire)s.started=true
  let {a,x1:x,y1:y}=data
  if(!a)return
  if(a==='Discipline'||a==='FocusPath'||a==='Fork'||a==='Branch'||a==='Policy'||a==='Decree')return royalCommand(p,a,data)
  if(a==='CrownHunt')return crownHunt(p)
  if(a==='Heirloom')return manageLoot(p,data)
  if(a==='Technique'||a==='Ultimate')return special(p,a==='Ultimate')
  if(a==='Volunteer'){
   const j=s.journey
   if(!j||j.id!==data.target||j.index<3)return
   const site=j.sites.find(o=>o.label===data.label)
   if(!site||site.done||site.assigned&&site.assigned!==id)return
   const release=site.assigned===id
   for(const o of j.sites)if(o.assigned===id)delete o.assigned
   if(!release)site.assigned=id
   return
  }
  if(a==='Journey')return beginJourney(p,data)
  if(a==='Charter')return buyCharter(p,data)
  if(a==='Unseal'){
   const site=nearest(p,s.sanctuaries.filter(o=>o.found&&!o.cleared&&!o.run),2.1)
   if(site&&site.type===data.index&&!(site.failed>s.tick))startRuin(site)
   return
  }
  if(a==='Challenge'){
   const site=nearest(p,s.shrines.filter(o=>o.found&&!o.cleared&&!o.active),3)
   if(!site||s.rules?.boss===0)return
   site.active=true
   spawnBoss('Guardian',site.x,site.y,510+35*threatLevel(s.day),{legendary:true,boss:site.boss,shrine:site.index,powerAt:s.tick+20})
   announce(bosses[site.boss][0]+' · '+bosses[site.boss][1])
   return
  }
  if(['Truce','RealmTrade','Alliance','Resettle','AcceptOffer'].includes(a))return business(p,a,data.target,data.offer)
  if(a==='Formation'){
   if(formations.includes(data.shape)){p.formation=data.shape;note(p,data.shape+' formation')}
   return
  }
  if(a==='Forge'||a==='Equip'){
   const {index:i,tier}=data
   if(!Number.isInteger(i)||i<0||i>=gearNames.length||!Number.isInteger(tier)||tier<0||tier>4)return
   const rank=gearRank(s,p,i)
   if(a==='Equip'){
    if(i>=4||tier>rank)return
    p.equipped??=[0,0,0,0]
    p.equipped[i]=tier
    if(tier&&i<2)p.gun=i===1
    return
   }
   if(tier!==rank+1||tier>forgeLevel(s))return
   const cost=forgeCost(i,tier)
   if(cost.some((n,k)=>n>(s.materials?.[k]||0)))return note(p,'Gather more materials')
   if(!pay(p,[0,0,smithSilver(tier)]))return
   cost.forEach((n,k)=>s.materials[k]-=n)
   if(i<4){
    p.inventory??=[0,0,0,0]
    p.inventory[i]=tier
    p.equipped??=[0,0,0,0]
    p.equipped[i]=tier
    if(i<2)p.gun=i===1
   }else{
    s.armory??=[0,0,0]
    s.armory[i-4]=tier
    for(const g of s.units)if(!g.enemy&&g.kind===troopKinds[i-4])adjustTroop(g)
   }
   p.forged=(p.forged||0)+1
   note(p,grades[tier]+' '+(i<2?weaponKit(p)[i]:gearNames[i])+' equipped')
   return
  }
  if(a==='Surge'){
   const i=p.trophy,item=trophies[i]
   if(!item||!s.trophies?.includes(i)||!(p.energy?.[i]>=surgeCost))return
   const targets=(i===1?s.build:s.units).filter(o=>o.hp&&dist(o,p)<=surgeRadius&&
    (i===1?['Wall','Gate'].includes(o.kind)&&o.hp<o.max:o.enemy&&!peaceful(o)&&o.kind!=='Camp'&&(i!==2||o.kind!=='King'&&!(o.frozenUntil>s.tick))))
   if(!targets.length)return note(p,i===1?'No damaged walls or gates within 5 tiles':'No eligible enemies within 5 tiles')
   p.energy[i]=0
   p.surge={x:p.x,y:p.y,start:s.tick,index:i}
   for(const o of targets){
    if(i===0)hit(p,o,55,0,false)
    else if(i===1)o.hp=Math.min(o.max,o.hp+100)
    else{
     delete o.cast
     o.frozenUntil=s.tick+60
    }
    s.fx.push({x:o.x,y:o.y,X:o.x,Y:o.y,t:7,style:['splash','smash','freeze'][i]})
   }
   note(p,item.power+' · '+targets.length+' affected')
   return
  }
  if(a==='Trophy'){
   const i=data.index
   if(!Number.isInteger(i)||!trophies[i]||!s.trophies?.includes(i)||p.trophy===i)return
   if(dist(p,home)>3)return note(p,'Return to the keep to change trophies')
   p.trophy=i;p.charge=0
   note(p,trophies[i].name+' equipped · Every fifth hit')
   return
  }
  if(a==='Profession'||a==='Relic'){
   const i=data.index
   if(!Number.isInteger(i)||i<0)return
   if(dist(p,home)>3)return note(p,'Return to the keep to change equipment')
   if(p.skillAt>s.tick)return note(p,'Wait for your ability to recharge')
   if(a==='Profession'&&heroClasses[i]&&home.lv>=(heroClasses[i].keep||1)&&heroRank(p,s)>=(heroClasses[i].level||1)&&i!==p.profession){
    p.profession=i
    p.gun=[1,2,3,6,7].includes(i)
   }
   if(a==='Relic'&&relics[i]?.level<=s.heroLevel&&(!relics[i].boss||s.relicsWon?.includes(relics[i].boss)))p.relic=i
   return
  }
  if(a==='Skill'){
   if(p.skillAt>s.tick)return
   p.castAt=s.tick;p.castTier=0
   p.skillEnd=s.tick+20*abilitySeconds(p,s)
   p.skillAt=s.tick+20*abilityCooldown(p,s)
   if(activeNode(p,s,0)==='ward')p.protectedUntil=Math.max(p.protectedUntil||0,s.tick+30)
   if(p.profession===1)p.cd=0
   kingdomCast(p)
   const power=kingdomPowers[s.policy]
   note(p,heroClasses[p.profession].skill+' · '+abilitySeconds(p,s)+'s'+(power?' · '+power[0]:''))
   return
  }
  if(a==='RestoreVillage'){
   const site=s.treasures.find(o=>o.id===data.target&&o.looted&&!o.restored)
   if(!site||blocks.has(cell(site.x,site.y)))return
   if(dist(p,site)>3)return note(p,'Move within 3 tiles of the village')
   if(!pay(p,[20,10]))return
   const post=build('Outpost',site.x,site.y,600)
   post.gatherAt=s.tick+postInterval(1)
   post.restoredVillage=true
   site.restored=true
   announce(regions[site.region].name+' village restored · Outpost ready')
   return
  }
  if(a==='ProtectCrops'){
   if(weatherFor(s).food<2&&s.protectedDay!==s.day&&pay(p,[0,0,0,4])){
    s.protectedDay=s.day
    announce('Farms protected until dawn')
   }
   return
  }
  if(a==='Exchange'){
   const deal=Number.isInteger(data.index)&&exchanges[data.index]
   if(!deal)return
   const reason=tradeLock(s,deal)
   if(reason)return note(p,reason)
   transact(deal.from,-deal.cost)
   transact(deal.to,deal.amount)
   s.tradeAt=s.tick+400
   return
  }
  if(a==='Research'){
   const i=data.index
   if(!Number.isInteger(i)||i<0||i>=studies.length)return
   const reason=studyLock(s,p,i)
   if(reason)return note(p,reason)
   if(pay(p,studies[i].cost)){
    s.research={index:i,end:s.tick+studyTime(i)}
    announce('Guild Hall · Researching '+studies[i].name)
   }
   return
  }
  if(a==='Recall'){
   if(s.studies.length<3||p.recalling||p.recallAt>s.tick||dist(p,home)<=3||p.dash?.end>=s.tick)return
   p.repair=null
   p.recalling=s.tick+60
   return
  }
  if(a==='Beacon'){
   if(s.beacon)return
   if(!beaconReady(s))return note(p,'Complete the beacon objectives first')
   if(dist(p,home)>3)return note(p,'Return to the keep to light the beacon')
   s.beacon={start:s.tick,wave:0}
   return
  }
  if(a==='ResetTalents'){
   if(dist(p,home)>3||p.skillAt>s.tick||!spentTalents(p))return
   p.points+=spentTalents(p)
   p.talents.fill(0)
   note(p,'Talent points refunded')
   return
  }
  if(a==='Talent'){
   const i=data.talent
   if(!Number.isInteger(i)||i<0||i>=talents.length||!p.points||p.talents[i]>=3)return
   p.points--;p.talents[i]++
   note(p,talents[i].name+' · Rank '+p.talents[i])
   return
  }
  if(a==='Assault'){
   const site=s.units.find(u=>u.enemy&&u.id===data.target)||s.camps.find(c=>c.id===data.target)
   if(!site?.hp||site.vault!=null||!revealed(s,site)||peaceful(site)&&!(site.lord&&site.roaming&&s.rules?.boss!==0))return
   if(!Array.isArray(data.ids))return
   if(!data.ids.length){
    p.gather=p.repair=null;p.swing=false;delete p.swingTarget
    p.approach={attack:site.id}
    return
   }
   for(const u of s.units)if(isSoldier(u)&&data.ids.includes(u.id)){
    if(u.kind==='Healer'&&u.specialty!=='Mage'||u.specialty==='Catapult'&&(site.kind==='Flare'||site.faction==='wing'||site.boss==='dragon'))continue
    threats.delete(u);delete u.unreachable
    delete u.convoy
    u.assault=site.id;u.follow=u.hold=u.marching=false;u.path=[]
    u.post={x:site.x,y:site.y}
   }
   return note(p,'Assault ordered')
  }
  let split,rallyLine
  if(a==='Rally'){
   if(data.front==='push'&&s.raid.push)split=s.raid.push.sides.map(side=>rallyPoint({side}))
   if(!raidVisible(s))return
   const lane=data.front==='ambush'&&s.raid.ambush||data.front==='third'&&s.raid.third||data.flank&&s.raid.flank||s.raid
   const dest=rallyPoint(lane===s.raid&&siegePressure()?{side:lane.side}:lane)
   if(s.raid.command!=null){
    const fronts=split?s.raid.push.sides:[lane.side]
    const counts=[0,0,0]
    rallyLine=g=>{
     const row=g.kind==='Archer'?1:g.kind==='Healer'?2:0
     const i=counts[row]++,front=i%fronts.length
     const d=raidSides[fronts[front]],center=split?split[front]:dest
     const slot=Math.floor(i/fronts.length)%7,offset=Math.ceil(slot/2)*(slot%2?1:-1)
     if(row===1)g.volleyAt=s.tick+24
     return {x:center.x+d.y*offset-d.x*row,y:center.y+d.x*offset-d.y*row}
    }
   }
   a='Move';x=dest.x;y=dest.y
   const troops=s.units.filter(isSoldier)
   if(!troops.length)return note(p,'No soldiers to rally')
   data.ids=troops.map(g=>g.id)
   if(split)note(p,'Defending siege fronts')
   else note(p,'Rallying at the '+raidSides[lane.side].name.toLowerCase()+' approach')
  }
  if(a=='Ping'){
   if(Number.isInteger(x)&&Number.isInteger(y)&&Math.max(Math.abs(x),Math.abs(y))<=edge){
    s.pings=s.pings.filter(o=>o.id!=id)
    s.pings.push(data.help===true?{id,x:p.x,y:p.y,help:true,end:s.tick+140}:{id,x,y,end:s.tick+140})
   }
   return
  }
  if(a=='Dash'){
   if((p.cool||0)>s.tick)return
   let dx=Math.sign(Number(data.x)||0),dy=Math.sign(Number(data.y)||0)
   p.dash={x:dx||dy?dx:p.face||1,y:dy,end:s.tick+5}
   p.cool=s.tick+60
   return
  }
  if(a=='Auto'){p.auto=!p.auto;if(!p.auto)p.gather=null;return}
  if(a=='Switch'){p.gun=!p.gun;p.switchedAt=s.tick;p.cd=Math.max(p.cd,3);return}
  if(a==='Forage'){forage(p,data.target);return}
  if(a=='Strike'){p.swing=true;p.swingTarget=data.target;return}
  if(a==='VillagePriority'){
   if(typeof data.priority!=='string'||!Object.hasOwn(villagePriorities,data.priority)||s.priority===data.priority)return
   s.priority=data.priority
   for(const u of villagers(s)){
    if(u.managed==null&&!u.job&&!u.manualPost&&!u.workSite&&!u.follow&&!u.hold)u.managed=true
    if(u.job?.automatic&&!u.job.progress&&!(u.job.fleeUntil>s.tick)&&data.priority!=='Emergency')releaseGatherer(u)
   }
   return
  }
  if(a==='RecallWorkers'){
   if(typeof data.recall==='boolean')s.recallWorkers=data.recall
   return
  }
  if(a==='Assign'){
   const k=data.resource
   if(!Number.isInteger(k)||k< -2||k>=goods.length||!Array.isArray(data.ids))return
   const preferred=s.nodes.find(n=>n.k===k&&n.x===data.nodeX&&n.y===data.nodeY&&surveyed(s.chart,n))
   for(const u of villagers(s)){
    if(!data.ids.includes(u.id)||data.ids.length>1&&miningWorker(s,u)||u.job?.k===k&&!u.job.automatic&&!preferred)continue
    delete u.manualPost;delete u.routine;delete u.station
    delete u.fix;delete u.autoFix;delete u.returnPost;delete u.workSite;delete u.autoMine
    u.follow=false;u.hold=false;u.marching=false;u.path=[];u.post={x:u.x,y:u.y}
    if(k===-2)s.priority??='Balanced'
    u.managed=k===-2
    if(k<0)delete u.job
    else{
     u.job={k,state:'Searching',progress:0,total:0}
     if(preferred)u.job.preferred=cell(preferred.x,preferred.y)
    }
   }
   return
  }
  if(['Move','Follow','Hold','Defend'].includes(a)){
   if(!Array.isArray(data.ids)||!Number.isInteger(x)||!Number.isInteger(y)||Math.max(Math.abs(x),Math.abs(y))>edge)return
   let squad=s.units.filter(u=>(isSoldier(u)||isVillager(u))&&data.ids.includes(u.id)),spots=new Set()
   let slot=0
   for(let g of squad){
    if(data.ids.length>1&&miningWorker(s,g))continue
    delete g.volleyAt
    if(rallyLine)({x,y}=rallyLine(g))
    else if(split)({x,y}=split[slot++%split.length])
    if(isVillager(g)){
     const mine=a==='Move'&&s.build.find(b=>b.kind==='Mine'&&b.id===data.target&&b.x===x&&b.y===y)
     if(mine&&villagers(s).filter(u=>u!==g&&u.workSite===mine.id).length>=mineTypes[mine.ore][1]){
      note(p,'Mine fully staffed');continue
     }
    }
    threats.delete(g);delete g.convoy;delete g.assault
    g.guide=id
    g.hold=a=='Hold';g.follow=a=='Follow';g.path=[];g.marching=false
    g.post={x:g.x,y:g.y}
    if(isVillager(g)){
     g.managed=false;g.manualPost=true;delete g.routine;delete g.station
     delete g.job;delete g.autoFix;delete g.returnPost;delete g.workSite;delete g.autoMine
     delete g.fix
     const site=a==='Move'&&s.build.find(b=>b.id===data.target&&b.hp&&b.x===x&&b.y===y)
     if(site){
      const taken=new Set([...spots,...villagers(s).filter(u=>u!==g).map(u=>cell(u.x,u.y))])
      const route=pathTo(g,site,taken)
      if(!route){note(p,'No clear route to building');continue}
      g.path=route;g.post=route.at(-1)||g.post
      g.marching=!!route.length
      spots.add(cell(g.post.x,g.post.y))
      if(site.harvest||site.gatherAt||site.kind==='Mine')g.workSite=site.id
      if(site.hp<site.max){
       for(const other of villagers(s))if(other.autoFix&&other.fix===site.id)finishRepair(other)
       g.fix=site.id
      }
      continue
     }
    }
    if(a=='Move'){
     let goal=freeSpot(x,y,spots)
     if(goal){
      spots.add(cell(goal.x,goal.y));g.path=pathTo(g,goal)
      if(g.path.length){g.marching=true;g.post=goal}
      if(isVillager(g)){
       const job=s.build.find(b=>(b.harvest||b.gatherAt)&&dist(g.post,b)<=workRadius)
       if(job)g.workSite=job.id
      }
     }
     if(!g.path.length&&dist(g,{x,y})>1)note(p,'No clear route')
    }
   }
   return
  }
  if(a==='Bridge'){
   const error=placementError(s,p,a,{x,y})
   if(error)return note(p,error)
   if(pay(p,costs.Bridge)){
    s.crossings.push({...bridgeSite(s,x,y),hp:160,id:++seq})
    flooded=closedWater(s);routeDirty=true;exterior=null
    announce('Wooden bridge built')
   }
   return
  }
  if(a==='Wall'||a==='Road'){
   const end=data.x2===undefined&&data.y2===undefined?{x,y}:{x:data.x2,y:data.y2}
   const plan=wallPlan(s,p,{x,y},end,a)
   if(plan.error)return note(p,plan.error)
   if(!pay(p,[plan.wood]))return
   if(a==='Road'){
    for(const {x,y} of plan.tiles){s.paths.push({x,y});paved.add(cell(x,y))}
   }else buildWalls(plan.tiles,id)
   return
  }
  if(plans.has(a)||[...defenseKinds,'Tower','Barracks','Outpost','Gate','Lodge','Farm','Sawmill','Warehouse','Market','Chapel','Frost'].includes(a)){
   const error=placementError(s,p,a,{x,y})
   if(error)return note(p,error)
   let old=blocks.get(cell(x,y))
   if(a=='Gate'&&old?.kind=='Wall'){
    if(pay(p,costs.Gate)){old.kind='Gate';old.max+=480;old.hp+=480;routeDirty=true}
    return
   }

   if(pay(p,costs[a])){
    const plan=plans.has(a)?a:null
    if(plan)a=plans.get(plan)[0]
    let b=build(a,x,y,a==='Citadel'?1450:a=='Gate'?720:a=='Outpost'?600:400)
    b.builder=id;b.placedAt=s.tick
    if(plan)b.plan=plan
    if(civicKinds.includes(a))b.serviceAt=s.tick+(['Well','Royal Mint'].includes(a)?400:a==='Astral Spire'?160:1)
    if(a==='Workshop')b.serviceAt=s.tick+workshopDelay(b)
    coverResource(b)
    if(a==='Outpost')b.gatherAt=s.tick+postInterval(b.lv)
    if(a=='Farm'||a=='Sawmill'){
     b.harvest=s.tick+400
    }
    if(a=='Barracks'||a=='Lodge'||a=='Chapel'){
     b.owner=id;b.period=trainPeriod(b);b.next=s.tick+boosted(b.period,-boon(s,"volunteers"))
    }
    const cycle=b.harvest?'harvest':b.gatherAt?'gatherAt':b.period?'next':null
    if(cycle&&s.priority==='Construction'&&villagers(s).some(u=>u.managed&&!u.fix&&dist(b,u)<=workRadius)){
     b[cycle]-=Math.floor((b[cycle]-s.tick)/4)
    }
   }
   return
  }
  if(a==='Blade'||a==='Vitality'){
   const {rank,limit,cost}=heroTraining(s,p,a)
   if(rank>=limit)return note(p,'Training unavailable')
   if(!pay(p,cost))return
   if(a==='Blade')p.blade++
   else{p.vitality=rank+1;p.max+=40;p.hp+=40}
   return
  }
  if(a==='RecruitReserve'&&typeof data.enabled==='boolean'){
   s.recruitReserve=data.enabled
   return announce(data.enabled?'Recruitment gold reserve enabled':'Recruitment gold reserve disabled')
  }
  if(a==='Training'){
   const b=s.build.find(b=>b.id===data.target&&b.period)
   if(!b)return
   if(b.paused)b.next=s.tick+b.remaining
   else b.remaining=Math.max(0,b.next-s.tick)
   b.paused=!b.paused
   return
  }
  if(a==='Reinforce'){
   const b=s.build.find(o=>o.id===data.target&&o.hp&&['Wall','Gate'].includes(o.kind))
   if(!b||b.reinforced)return
   if(pay(p,costs.Reinforce)){
    b.reinforced=true;b.max+=240;b.hp+=240;routeDirty=true
    note(p,'Reinforced · +240 HP · 25% less damage')
   }
   return
  }
  if(['HireTroop','ArmyResearch','Ship','Bounty'].includes(a)){
   const b=s.build.find(o=>o.id===data.target&&o.hp&&o.lv===data.level)
   if(!b)return
   if(a==='HireTroop'&&hireRoles[b.kind])return trainSpecialist(b,p)
   if(a==='ArmyResearch'&&b.kind==='Academy'&&['Force','March'].includes(data.drill)&&!b[data.drill]&&pay(p,drillCost)){
    b[data.drill]=true;announce('Research complete')
   }
   if(a==='Ship'&&b.kind==='Trading Port'&&!b.arrival&&pay(p,cargoCost)){
    b.arrival=s.tick+600;b.cargo=serviceValue(b,s)
    note(p,'Ship dispatched')
   }
   if(a==='Bounty'&&b.kind==='Tavern'&&!s.build.some(o=>o.bounty)){
    b.bounty=(s.cleared||0)+1;announce('Clear one enemy camp for 15 silver')
   }
   return
  }
  if(a==='Refine'){
   const b=s.build.find(o=>o.id===data.target&&o.kind==='Refinery'&&o.hp)
   if(!b||b.lv!==data.level)return
   const amount=civicValue(b)
   if(!s.empireTrial&&s.bag[2]+amount>storageLimit(s,2))return note(p,'Silver storage full')
   if(pay(p,[0,12,0,2])){transact(2,amount);note(p,'+'+amount+' Silver')}
   return
  }
  if(a==='Maintenance'){
   const b=s.build.find(o=>o.id===data.target&&(['Workshop','Infirmary'].includes(o.kind)||hireRoles[o.kind]))
   if(b&&typeof data.paused==='boolean')b.paused=data.paused
   return
  }
  if(a==='Drill'){
   if(typeof data.specialty!=='string'||!Object.hasOwn(specialties,data.specialty))return
   const role=specialties[data.specialty],b=s.build.find(o=>o.id===data.target)
   const lock=specialistLock(s,b,role)
   if(lock)return note(p,lock)
   if(data.soldier!=null){
    const g=s.units.find(u=>u.id===data.soldier&&u.hp&&isSoldier(u))
    if(!g||g.kind!==role.base||g.specialty)return
    if(!pay(p,role.cost))return
    g.specialty=data.specialty;adjustTroop(g)
    return note(p,data.specialty+' · '+soldierName(g))
   }
   if(b.order||b.paused||s.units.filter(u=>u.source===b.id).length>=capacity(b))return note(p,'Training unavailable')
   if(!pay(p,role.cost))return
   b.order=data.specialty
   return note(p,'Next recruit · '+b.order)
  }
  if(a==='Kit'){
   const g=s.units.find(u=>u.id===data.target&&u.hp&&isSoldier(u))
   if(!g||g.kit||rankOf(g)<1||!['Vigor','Force'].includes(data.kit)||!pay(p,[0,0,5]))return
   g.kit=data.kit
   adjustTroop(g)
   return
  }
  if(a==='Promote'){
   const g=s.units.find(u=>u.id===data.target&&u.hp&&isSoldier(u))
   if(!g||rankOf(g)!==data.rank||rankOf(g)>=3||ageOf(s)<1)return
   if(!pay(p,[0,0,promotionCost(g)]))return
   g.xp=[3,9,18][rankOf(g)]
   adjustTroop(g)
   return note(p,ranks[rankOf(g)]+' · '+g.kind)
  }
  if(a==='Empower'){
   if(ageOf(s)<2||p.empowered||!pay(p,[0,0,15]))return
   p.empowered=true
   return note(p,'Ability duration +2s')
  }
  if(a==='Enchant'){
   const i=data.index
   if((i!==0&&i!==1)||!gearRank(s,p,i)||!forgeLevel(s)||ageOf(s)<2||p.runes?.[i])return
   if(!pay(p,[0,0,10]))return
   p.runes??=[false,false]
   p.runes[i]=true
   return note(p,i?'Frost rune':'Flame rune')
  }
  if(a==='RecoverCargo'){
   const crate=s.crates.find(o=>o.id===data.target)
   if(!crate||dist(p,crate)>2)return note(p,'Move within two tiles')
   if(unload(crate))s.crates.splice(s.crates.indexOf(crate),1)
   else note(p,'Storage full')
   return
  }
  if(a==='EscortCart'){
   const cart=s.freight.find(w=>w.id===data.target)
   if(!cart||!Array.isArray(data.ids))return
   for(const u of s.units)if(isSoldier(u)&&data.ids.includes(u.id)){
    delete u.assault;u.convoy=cart.id;u.hold=u.follow=u.marching=false;u.path=[]
   }
   return
  }
  if(a==='ClaimMine'){
   const m=s.mines.find(o=>o.id===data.target)
   if(!m||blocks.has(cell(m.x,m.y)))return
   const lock=claimLock(s,p,m)
   if(lock)return note(p,lock)
   s.mines.splice(s.mines.indexOf(m),1)
   Object.assign(build('Mine',m.x,m.y,360),{ore:m.ore,miners:0,extractAt:s.tick+600})
   return note(p,'Mine claimed')
  }
  if(a==='Specialize'){
   const b=s.build.find(o=>o.id===data.target&&o.kind==='Tower')
   if(!b||b.lv<5||b.pathType||typeof data.pathType!=='string'||!Object.hasOwn(towerPaths,data.pathType))return
   b.pathType=data.pathType
   return note(p,b.pathType+' · '+towerPaths[b.pathType])
  }
  if(a==='Harvest'){
   const node=s.nodes.find(n=>n.x===x&&n.y===y&&n.ready<=s.tick)
   if(!node)return note(p,'Move near a resource')
   if(dist(node,p)>=1.5)return approach(p,node,false)
   p.repair=null;p.harvest={x,y};return
  }
  if(a==='Demolish'){
   const b=s.build.find(o=>o.id===data.target)
   if(!b||b.builder!==id||b.kind==='Keep'||b.lv!==data.level||!b.hp||!Array.isArray(data.refund))return
   const refund=demolitionRefund(s,b)
   if(refund.length!==data.refund.length||refund.some((n,k)=>n<data.refund[k]))return note(p,'Refund changed. Check again.')
   s.build.splice(s.build.indexOf(b),1)
   blocks.delete(cell(b.x,b.y));routeDirty=true;exterior=null
   if(b.coveredNode){s.nodes.push(b.coveredNode);dirty.add('nodes')}
   s.units=s.units.filter(u=>u.source!==b.id)
   for(const u of villagers(s))if(u.workSite===b.id)delete u.workSite
   refund.forEach((n,k)=>transact(k,n))
   return note(p,'Building removed')
  }
  if(a==='Upgrade'||a==='UpgradeGroup'){
   let b=s.build.find(b=>b.id===data.target)
   if(!b)return note(p,'Select a building')
   const lock=upgradeLock(s,b)
   if(lock)return note(p,lock)
   if(data.level!=null&&data.level!==b.lv)return note(p,'Already upgraded · Check the new price')
   const batch=a==='UpgradeGroup'
   let group=[b]
   if(batch){
    if(!Array.isArray(data.ids)||!data.ids.length||data.ids.length>200||data.level!==b.lv)return
    group=upgradeGroup(s,b).slice(0,data.ids.length)
    if(group.length!==data.ids.length||group.some((o,i)=>o.id!==data.ids[i]))return note(p,'Selection changed. Check again.')
   }
   if(!pay(p,upgradeCost(b).map(n=>n*group.length)))return
   for(const b of group){
    b.lv++;b.max+=upgradeHealth;b.hp+=upgradeHealth;routeDirty=true
    if(b.kind==='Outpost')b.gatherAt=Math.min(b.gatherAt,s.tick+postInterval(b.lv))
    if(hireRoles[b.kind])for(const g of s.units)if(g.source===b.id){g.lv=b.lv;adjustTroop(g)}
    if(b.period){
     const remaining=b.paused?b.remaining:Math.max(0,b.next-s.tick)
     const nextPeriod=trainPeriod(b)
     b.remaining=Math.ceil(remaining*nextPeriod/b.period)
     b.period=nextPeriod;b.next=s.tick+b.remaining
     for(const g of s.units)if(g.source===b.id){g.lv=b.lv;adjustTroop(g)}
    }
   }
   note(p,group.length+' × '+b.kind+' · Lv '+b.lv)
  }
  if(a=='Repair'){
   let b=s.build.find(b=>b.id===data.target)
   if(!b||!b.hp||b.hp>=b.max)return note(p,'No damage nearby')
   if(dist(b,p)>2)return approach(p,b,true)
   if(b.hp<b.max)p.repair=b.id
  }
 }
 function pass(x,y){
  let b=blocks.get(cell(x,y))
  return Math.max(Math.abs(x),Math.abs(y))<=edge&&!flooded.has(cell(x,y))&&b?.kind!='Wall'
 }
 function freeSpot(x,y,taken){
  for(let r=0;r<=4;r++)for(let j=r;j>=-r;j--)for(let i=-r;i<=r;i++){
   if(pass(x+i,y+j)&&!blocks.has(cell(x+i,y+j))&&!taken.has(cell(x+i,y+j)))return {x:x+i,y:y+j}
  }
 }
 // Four-way grid search routes soldiers through gates and around new walls.
 // The visit stamps and parent indexes stay allocated, so a search costs
 // only the path it returns.
 function pathTo(g,target,workSpots=null,radius=0){
  pathSeen??=new Uint32Array(pitch*pitch)
  pathParent??=new Int32Array(pitch*pitch)
  pathQueue??=new Int32Array(pitch*pitch)
  if(++pathStamp===0xffffffff){pathSeen.fill(0);pathStamp=1}
  const stamp=pathStamp
  const avoidWalls=g.kind==='Hero'||isSoldier(g)
  const sx=Math.round(g.x),sy=Math.round(g.y),start=routeIndex(cell(sx,sy))
  pathSeen[start]=stamp;pathParent[start]=-1;pathQueue[0]=start
  let found=-1,end=1
  function reached(x,y){
   const key=cell(x,y)
   if(radius)return dist({x,y},target)<radius&&pass(x,y)
   if(target instanceof Set)return target.has(key)
   if(workSpots)return dist({x,y},target)<=workRadius&&!blocks.has(key)&&!workSpots.has(key)
   return key===cell(target.x,target.y)
  }
  for(let head=0;head<end;head++){
   const k=pathQueue[head],offset=k-center,y=Math.round(offset/pitch),x=offset-y*pitch
   if(reached(x,y)){found=k;break}
   for(const step of directions){
    const n=k+step
    if(pathSeen[n]===stamp)continue
    const at=n-center,ny=Math.round(at/pitch),nx=at-ny*pitch
    if(!pass(nx,ny)||g.role==='supply'&&blocks.has(cell(nx,ny)))continue
    if(avoidWalls){
     const wall=barrier(g,nx,ny)
     if(wall&&(g.kind==='Hero'||peaceful(wall.c)||g.kind==='Healer'||isVillager(g)))continue
    }
    pathSeen[n]=stamp;pathParent[n]=k;pathQueue[end++]=n
   }
  }
  if(found<0)return radius||workSpots||target instanceof Set?null:[]
  const path=[]
  for(let k=found;pathParent[k]!==-1;k=pathParent[k]){
   const offset=k-center,y=Math.round(offset/pitch)
   path.push({x:offset-y*pitch,y})
  }
  return path.reverse()
 }
 // Snares occupy a construction tile but do not obstruct a path.
 // Keep routes and live combat references out of snapshots and save files.
 // Remember only the most recent hero hit per target, outside the wire snapshot.
 const defenseHits=new WeakMap()
 const orderRoutes=new WeakMap(),threats=new WeakMap(),lastAlarm=new WeakMap()
 // One shell can hit several buildings. Dispatch a local detail once per attacker.
 function defendBuilding(attacker,site){
  if(lastAlarm.get(attacker)>s.tick||!attacker.hp)return
  lastAlarm.set(attacker,s.tick+40)
  const radius=site===home?12:8
  const nearby=s.units.filter(g=>{
   if(!isSoldier(g)||!g.hp||g.hold||g.marching||g.follow||g.convoy||g.assault||g.depart>s.tick)return false
   if(g.kind==='Healer'&&g.specialty!=='Mage')return false
   if(g.specialty==='Catapult'&&(attacker.kind==='Flare'||attacker.faction==='wing'||attacker.boss==='dragon'))return false
   const alert=threats.get(g)
   if(alert?.until>s.tick&&alert.attacker.hp&&alert.attacker!==attacker)return false
   return dist(g,site)<=radius&&dist(g.post||g,attacker)<=13
  })
  nearby.sort((a,b)=>dist(a,attacker)-dist(b,attacker))
  for(const g of nearby.slice(0,site===home?8:4))
   threats.set(g,{attacker,until:s.tick+160})
 }
 function approach(p,target,repair){
  p.gather=null;p.repair=null
  p.approach={x:target.x,y:target.y,repair:repair?target.id:null}
 }
 function engageLord(b,t,foes){
  const site=s.lairs.find(o=>o.index===b.shrine)
  site.active=true;site.alarmAt=t
  delete b.roaming;delete b.resting;delete b.grazing
  if(s.habitatTrial)b.physical=true
  b.powerAt=t+20
  foes.push(b)
  announce(bosses[b.boss][0]+' · '+bosses[b.boss][1])
 }
 function heroReach(p,t){
  if(!p.gun)return 1.35
  const quick=(p.profession===1||p.profession===5)&&skillActive(p,t)
  return (quick?8:6)+(quick&&skillNode(p,0)==="scope"?2:0)+(p.profession===1&&heroRank(p,s)>=10?1:0)
 }
 function assaultTarget(id,foes){
  return foes.find(o=>o.id===id&&o.hp)||s.camps.find(c=>c.id===id&&c.hp&&!peaceful(c))||
   s.units.find(o=>o.id===id&&o.lord&&o.roaming&&o.hp&&s.rules?.boss!==0)
 }
 function advanceOrder(p,speed,foes){

  const job=p.approach
  const site=job.attack&&assaultTarget(job.attack,foes)
  const target=job.attack?(site?.defenders?nearest(p,foes.filter(o=>o.camp===site.id),Infinity):site):job.repair?s.build.find(b=>b.id===job.repair&&b.hp&&b.hp<b.max):
   s.nodes.find(n=>n.x===job.x&&n.y===job.y&&n.ready<=s.tick)
  if(!target||!job.attack&&!job.repair&&!harvestAmount(s,target)){
   delete p.approach
   return note(p,target?goods[target.k]+' storage full':'Target unavailable')
  }
  const range=job.attack?heroReach(p,s.tick):job.repair?2.001:1.5
  if(dist(p,target)<range){
   if(job.attack){orderRoutes.delete(job);p.work='Attacking';return target}
   delete p.approach
   if(job.repair)p.repair=target.id
   else p.harvest={x:target.x,y:target.y}
   return
  }
  let path=orderRoutes.get(job)
  if(!path?.length||job.attack&&dist(path.at(-1),target)>=range||!pass(path[0].x,path[0].y)||dist(p,path[0])>1.7){
   path=pathTo(p,target,null,range)
   if(!path){delete p.approach;return note(p,'No route to target')}
   if(!path.length)path.push({x:Math.round(p.x),y:Math.round(p.y)})
   orderRoutes.set(job,path)
  }
  const n=path[0],d=dist(p,n),dx=n.x-p.x,dy=n.y-p.y
  if(dx)p.face=Math.sign(dx)
  if(d)p.heading={x:dx/d,y:dy/d}
  move(p,dx,dy,Math.min(speed,d))
  if(dist(p,n)<.001)path.shift()
  else if(dist(p,n)>=d)orderRoutes.delete(job)
  p.work=job.attack?'Moving into range':job.repair?'Moving to repair':'Moving to gather'
 }
 function obstacleAt(key){
  const b=blocks.get(key)
  return b?.kind==='Snare'?undefined:b
 }
 function barrier(u,x,y){
  for(const c of s.camps){
   if(!(c.stage>=3)||!c.hp)continue
   if(u.war?u.war!==c.id:u.enemy&&u.camp!==c.id)continue
   const dx=x-c.x,dy=y-c.y
   if(Math.max(Math.abs(dx),Math.abs(dy))!==6)continue
   const part=rampartAt(s,c,dx,dy)
   if(closedRampart(c,part)&&!(u.camp===c.id&&part.kind==='Gate'))return {c,part}
  }
 }
 function breach(u,{c,part},power,delay){
  if(u.cd>0)return
  const changed=c.alarm?.key!==part.key||c.alarm.until<=s.tick
  c.alarm={x:part.x,y:part.y,key:part.key,until:s.tick+140}
  if(changed)postWatch(c,s.tick)
  c.damageMap??={}
  c.damageMap[part.key]=power>=part.hp?-1:part.max-part.hp+power
  u.attack=s.tick;u.cd=delay;u.angle=Math.atan2(part.y-u.y,part.x-u.x)
  s.fx.push({x:u.x,y:u.y,X:part.x,Y:part.y,t:6,style:u.kind==='Hero'?heroStyle(u):'arrow'})
 }
 function wallTarget(p,range,i){
  let best,score=Infinity
  for(const c of s.camps){
   if(!c.hp||peaceful(c)||!(c.stage>=3)||dist(c,p)>range+9)continue
   for(const part of ramparts(s,c)){
    if(!closedRampart(c,part)||dist(p,part)>range)continue
    const d=Number.isFinite(i.x1)&&Number.isFinite(i.y1)?dist(part,{x:i.x1,y:i.y1}):Infinity
    const rank=d<.8?d:dist(p,part)+1
    if(rank<score){score=rank;best={c,part,aimed:d<.8}}
   }
  }
  return best
 }
 function move(p,x,y,v){
  let len=Math.hypot(x,y)
  if(!len)return
  function ok(a,b){
   if((p.kind==='Hero'||p.war||p.camp||isSoldier(p))&&cell(a,b)!==cell(p.x,p.y)){
    const block=barrier(p,Math.round(a),Math.round(b))
    if(block){
     if(p.camp!==block.c.id&&!peaceful(block.c)&&p.kind!=='Hero'&&p.kind!=='Healer'&&!isVillager(p))breach(p,block,p.specialty==='Catapult'?75:p.kind==='Ogre'?32:16,16)
     return false
    }
   }
   let t=obstacleAt(cell(a,b))
   return !flooded.has(cell(a,b))&&Math.max(Math.abs(a),Math.abs(b))<edge+.49&&(!t||!p.enemy&&t.kind!='Wall')
  }
  if(ok(p.x+x*v/len,p.y))p.x+=x*v/len
  if(ok(p.x,p.y+y*v/len))p.y+=y*v/len
 }
 function riverStep(f){
  // On first use there is no safe fallback. Later rebuilds use a second
  // grid, while movement still validates the live water and obstacles.
  if(!routes||(!network&&routeDirty))advanceRoutes(Infinity)
  const x=Math.round(f.x),y=Math.round(f.y),k=center+x+y*pitch
  let best=Infinity,dx=-1,dy=0
  // Preserve west, east, north, south tie breaking.
  for(const d of [-1,1,-pitch,pitch]){
   const n=k+d,cost=n===center?0:routes[n]||Infinity
   if(cost<best&&!flooded.has(cell(x+(Math.abs(d)===1?d:0),y+(Math.abs(d)===pitch?d/pitch:0)))){
    best=cost
    dx=Math.abs(d)===1?d:0
    dy=dx?0:d/pitch
   }
  }
  return {x:x+dx,y:y+dy}
 }
 function acrossWater(f,goal){
  const distance=dist(f,goal)
  for(let i=1;i<=Math.ceil(distance);i++){
   const t=i/Math.ceil(distance)
   if(flooded.has(cell(f.x+(goal.x-f.x)*t,f.y+(goal.y-f.y)*t)))return true
  }
  return false
 }
 function attackBridge(f){
  const b=s.crossings.find(b=>dist(f,b)<=b.half+1.3)
  if(!b)return false
  if(--f.cd>0)return true
  f.cd=20;f.attack=s.tick;f.angle=Math.atan2(b.y-f.y,b.x-f.x)
  b.hp=Math.max(0,b.hp-veteranDamage(f,b,20))
  if(b.hp)return true
  s.crossings.splice(s.crossings.indexOf(b),1)
  flooded=closedWater(s);routeDirty=true;exterior=null
  const tiles=new Set(deckTiles(b))
  for(const u of [...s.players,...s.units,...s.wildlife,...s.freight,...(s.cart?[s.cart]:[])]){
   if(!tiles.has(cell(u.x,u.y)))continue
   const sign=(b.vertical?u.x-b.x:u.y-b.y)<0?-1:1
   const d=sign*(b.half+1)
   const bank=freeSpot(b.x+(b.vertical?d:0),b.y+(b.vertical?0:d),new Set())
   if(bank)Object.assign(u,bank)
   if(u.path){u.path=[];u.marching=false}
   if(u===s.cart||u.kind==='Freight')u.route=[]
  }
  announce('Bridge lost · Find another crossing')
  return true
 }
 // Flood outward from the keep. Breaking a structure adds a traversal penalty.
 function blockCost(b){
  return b.kind==='Snare'?0:(b.hp||0)/36
 }
 function beginRoutes(){
  routeDirty=false
  const d=routeGrid??=new Float64Array(pitch*pitch)
  penalties??=new Float64Array(d.length)
  const queued=routeQueued??=new Uint8Array(d.length)
  const queue=routeQueue??=new Int32Array(d.length)
  penalties.fill(0)
  for(const [key,b] of blocks)penalties[routeIndex(key)]=blockCost(b)
  for(let y=1;y<=width;y++)d.fill(Infinity,y*pitch+1,y*pitch+1+width)
  for(const key of flooded)d[routeIndex(key)]=0
  d[center]=0
  // Most steps have unit cost. A FIFO avoids heap maintenance on open
  // ground. A cheaper detour around a wall can requeue a processed tile.
  // Each tile has at most one pending entry, so the padded queue never fills.
  queue[0]=center
  return {head:0,tail:1}
 }
 function advanceRoutes(budget){
  const started=network?.monitor?performance.now():0
  if(!routeJob)routeJob=beginRoutes()
  const queue=routeQueue,queued=routeQueued,d=routeGrid
  let {head,tail}=routeJob
  while(head!==tail&&budget>0){
   budget--
   const k=queue[head++]
   if(head===queue.length)head=0
   queued[k]=0
   const cost=d[k]+penalties[k]+1
   for(const step of directions){
    const n=k+step
    if(d[n]<=cost)continue
    d[n]=cost
    if(queued[n])continue
    queued[n]=1
    queue[tail++]=n
    if(tail===queue.length)tail=0
   }
  }
  if(head===tail){
   // A topology change during a job queues a fresh pass. Never restart a
   // partial search on each hit or a busy siege could starve it indefinitely.
   routeGrid=routes
   routes=d
   routeJob=null
   if(network)network.rebuilds++
  }else{
   routeJob.head=head;routeJob.tail=tail
  }
  if(network){
   network.pending=!!routeJob
   if(network.monitor)network.routeMs+=performance.now()-started
  }
 }
 // One second of army damage can arrive together. Regenerate continuously
 // so a synchronized volley cannot double dip across a clock boundary.
 function absorbVolley(b,damage,rate=volleyRate(b.siegeTier)/100){
  const elapsed=s.tick-(b.volleyTick??s.tick)
  const available=Math.min(rate,(b.volleyLeft??rate)+elapsed*rate/20)
  const mult=b.exposedUntil>s.tick||b.vulnerable>s.tick?2:1
  const dealt=Math.min(damage,Math.floor(available*b.max*mult))
  b.volleyTick=s.tick
  b.volleyLeft=available-dealt/(b.max*mult)
  return dealt
 }
 // Check the actual victim at impact, including splash aimed at a nearby unit.
 const keepSiegeRange=4.5
 function coverBetween(f,target){
  const steps=Math.ceil(dist(f,target)*4)
  for(let i=1;i<steps;i++){
   const b=obstacleAt(cell(f.x+(target.x-f.x)*i/steps,f.y+(target.y-f.y)*i/steps))
   if(b?.hp&&(b.kind==='Wall'||b.kind==='Gate'))return b
  }
 }
 function hit(a,b,damage,cd,direct=true){
  if(a.enemy&&!b.enemy&&gatheringDay(s)&&dist(b,home)<=12)return
  if(b===home&&a.enemy&&(a.battery||a.role==='artillery')&&
     (dist(a,home)>keepSiegeRange||coverBetween(a,home)))return
  if(b.practiceTarget&&!network&&a.kind!=='Hero')return
  if(b.protectedUntil>s.tick)return
  if(b.offline||peaceful(b)&&!a.enemy||peaceful(a)&&!b.enemy||(direct&&a.cd>0)||!b.hp||b.defenders>0||b.dash?.end>=s.tick)return
  if(direct&&a.kind==='Hero'&&b.enemy&&a.runes?.[+!!a.gun]&&worn(a,+!!a.gun)){
   if(a.gun)b.slow=Math.max(b.slow||0,s.tick+30)
   else b.ignited=s.tick+60
  }
  if(direct&&a.kind==='Hero'&&b.enemy){
   a.strikes=(a.strikes||0)+1
   if(branch(a,0)>=4&&a.strikes%4===0||heroCrit(a,s)&&random()*100<heroCrit(a,s))damage=Math.round(damage*1.6)
   if(a.mythic&&a.strikes%5===0){
    damage+=45;b.slow=Math.max(b.slow||0,s.tick+40)
    s.fx.push({x:a.x,y:a.y,X:b.x,Y:b.y,t:8,style:'lightning'})
   }
  }
  const charged=direct&&a.kind==='Hero'&&b.enemy&&b.kind!=='Camp'&&trophies[a.trophy]
  if(charged){
   a.charge=((a.charge||0)+1)%5
   if(!a.charge&&a.trophy===1)damage+=40
  }
  if(b.motion?.kind==='flight'&&s.tick>=b.motion.go&&s.tick<b.motion.go+40&&direct&&!a.gun&&!['Archer','Tower','Frost'].includes(a.kind)&&!['Mage','Crossbowman','Catapult'].includes(a.specialty)){
   a.cd=cd;return
  }
  if(b.motion?.kind==='roll'&&direct&&(a.gun||a.kind==='Archer'||a.kind==='Tower')){
   a.cd=cd
   hit(b,a,Math.min(32,Math.ceil(damage*.5)),0,false)
   s.fx.push({x:b.x,y:b.y,X:a.x,Y:a.y,t:7,style:'arrow',red:true})
   return
  }
  if(b.boss==='jadeback'&&!(b.exposedUntil>s.tick)){
   const head=!b.motion&&direct&&a.kind==='Hero'&&dist(a,b)<1.5&&Math.cos(Math.atan2(a.y-b.y,a.x-b.x)-(b.angle||0))>.7
   if(!head)damage=Math.ceil(damage*.35)
  }
  if(b.boss&&b.base){
   updateWard(b)
   if(b.ward&&a.kind==='Hero'&&!a.offline&&a.hp&&damage>0&&s.rules?.damage!==0){
    if(!b.ward.first)b.ward={first:a.id,until:s.tick+100}
    else if(b.ward.first!==a.id){
     delete b.ward;b.wardDone=true;b.vulnerable=s.tick+100
     announce('Shield broken · Double damage for 5s')
    }
   }
   if(b.ward)damage=Math.ceil(damage*.4)
  }
  if((b.kind==='King'||b.kind==='Guardian')&&(b.exposedUntil>s.tick||b.vulnerable>s.tick))damage*=2
  if(a.enemy){
   if(s.night&&!s.raid.cleared&&s.raid.leader&&a.escort===s.raid.leader){
    if(s.raid.command===0&&(b.kind==='Gate'||b.kind==='Wall')&&['breaker','shield'].includes(a.role))damage=boosted(damage,45)
    if(s.raid.command===2&&damage>0&&s.rules?.enemyDamage!==0){
     if(isSoldier(b))b.woundedUntil=Math.max(b.woundedUntil||0,s.tick+60)
     if(b.kind==='Farm')b.harvest=Math.max(b.harvest,s.tick+160)
    }
   }
   if(a.storm)damage=Math.round(damage*(b.kind==='Hero'?1.15:isSoldier(b)?1.65:1.32))
   if(a.hunterRank&&(b.kind==='Hero'||isSoldier(b)))damage=boosted(damage,22*a.hunterRank)
   damage=veteranDamage(a,b,damage)
   if(hasEvent(s,'moon')||a.mod==='Fury')damage=boosted(damage,15)
   if(a.faction==='ice'&&(b.kind==='Hero'||isSoldier(b)||isVillager(b)))b.chilled=s.tick+40
   if(!a.bastion&&a.faction==='goblin'&&b.kind==='Hero'&&!a.loot&&s.bag[1]>0){
    a.loot=Math.min(3,s.bag[1]);transact(1,-a.loot)
   }
   if(a.faction==='orc'&&['Gate','Wall'].includes(b.kind))damage=boosted(damage,40)
   if(a.faction==='demon'&&s.build.includes(b))b.burning=s.tick+60
   if(b.kind==='Hero')damage=boosted(damage,-heroGuard(b,s))
   if(s.policy===3&&s.build.includes(b))damage=boosted(damage,-25)
   if(home.lv>=13&&(b.kind==='Wall'||b.kind==='Gate'))damage=boosted(damage,-15)
   if(!b.enemy)damage=boosted(damage,-boon(s,s.build.includes(b)?'shelter':'armor'))
  }else{
   if(isSoldier(a)){
    if(home.lv>=6&&dist(a,home)<=7)damage=boosted(damage,10)
    if(s.policy===0||s.policy===1)damage=boosted(damage,s.policy===0?25:-10)
   }
   if(a.rallyUntil>s.tick&&(a.kind==='Hero'||isSoldier(a)))damage=boosted(damage,20)
   if(a.kind==='Tower'&&(s.policy===2||s.policy===4))damage=boosted(damage,-10)
   if(b.mod==='Armored'&&a.pathType!=='Cannon'&&a.specialty!=='Crossbowman')damage=boosted(damage,-15)
   if(a.kind==='Hero'||isSoldier(a)||a.kind==='Tower')damage=boosted(damage,boon(s,a.kind==='Hero'?'valor':a.kind==='Tower'?'volley':'steel'))
  }
  if(a.enemy&&a.beast&&s.realm==='forest')damage=boosted(damage,25)
  if(a.kind==='Tower'&&s.realm==='isles')damage=boosted(damage,-15)
  const perks=s.blessings
  if(perks&&a.enemy&&!b.enemy){
   let resist=b.kind==='Gate'?perks.gates:b.kind==='Wall'?perks.rampart:b.kind==='Keep'?perks.keepWard:0
   if(b.hp<.35*b.max)resist=(resist||0)+(perks.defiance||0)
   if(b.kind==='Guard'&&perks.steel&&perks.pikes)resist=(resist||0)+15
   if(resist)damage=boosted(damage,-resist)
  }else if(perks&&b.enemy&&!a.enemy){
   let bonus=boon(s,s.night?'midnight':'daylight')
   if(b.boss)bonus+=boon(s,'giant')
   if(b.hp<.3*b.max)bonus+=boon(s,'finish')
   if(b.beast)bonus+=boon(s,'hunter')
   if(b.kind==='Camp'||b.bastion)bonus+=boon(s,'siegecraft')
   if(a.kind==='Hero'){
    bonus+=boon(s,a.gun?'sniper':'duel')
    if(a.hp<a.max/2)bonus+=boon(s,'fury')
    if(a.hp&&direct&&b.boss&&perks.valor&&perks.giant)a.hp=Math.min(a.max,a.hp+3)
   }
   if(a.kind==='Archer')bonus+=boon(s,'bows')+(s.night?boon(s,'fireTips'):0)
   if(a.kind==='Guard')bonus+=boon(s,'pikes')
   damage=boosted(damage,bonus)
  }
  if(a.enemy&&isSoldier(b)){
   if(b.specialty==='Knight')damage=Math.ceil(damage*.7)
   else if(s.units.some(u=>u.specialty==='Knight'&&u.hp&&!u.hold&&dist(u,b)<=2))damage=Math.ceil(damage*.8)
  }
  if(a.enemy&&b===home&&settling(s))damage=Math.ceil(damage*[1,.35,.65,.85][s.day])
  if(a.enemy&&b.reinforced)damage=Math.ceil(damage*.75)
  if(b.role==='artillery'&&b.escort&&s.raid.command===4&&!s.raid.cleared&&b.escort===s.raid.leader&&
     s.units.some(u=>u.hp&&u.escort===b.escort&&u.role==='shield'&&dist(u,b)<3))damage=Math.ceil(damage*.55)
  if(b.role==='shield'&&a.specialty!=='Crossbowman'&&(a.kind==='Tower'||a.kind==='Archer'||a.kind==='Hero'&&a.gun))damage=Math.ceil(damage/2)
  if(a.enemy&&!b.enemy&&s.players.some(p=>p.profession===0&&skillActive(p,s.tick)&&dist(p,b)<=abilityRange(p)))damage=Math.ceil(damage/2)
  if(b.kind==='Hero')damage=Math.max(1,Math.round(damage*(1-.1*b.talents[1])*(1-.05*worn(b,2)))-worn(b,3))
  if(s.rules)damage=Math.round(damage*(a.enemy?s.rules.enemyDamage:s.rules.damage)/100)
  if(b.siegeTier&&!a.enemy&&a.kind!=='Hero'&&damage>0)damage=absorbVolley(b,damage)
  if(b.battery&&!a.enemy&&a.kind!=='Hero'&&damage>0&&!(isSoldier(a)&&a.post&&dist(a.post,b)<=6)&&!s.players.some(p=>p.hp&&!p.offline&&dist(p,b)<=6))
   damage=absorbVolley(b,damage,.05)
  b.hp=Math.max(s.guidedDefense&&b.kind==='Gate'?1:0,b.hp-damage)
  if(s.night&&s.defenseDay!==s.day&&s.players.length>1&&a.kind==='Hero'&&a.hp&&!a.offline&&
     b.enemy&&!b.practiceTarget&&damage>0&&dist(b,home)<=10){
   const last=defenseHits.get(b)
   if(last&&last.day===s.day&&last.id!==a.id&&s.tick-last.tick<=80){
    s.defenseDay=s.day
    announce('Joint defense · +10 silver at dawn')
   }else defenseHits.set(b,{id:a.id,tick:s.tick,day:s.day})
  }
  if(a.enemy&&damage>0&&b.lv&&s.build.includes(b))defendBuilding(a,b)
  if(a.enemy&&damage>0&&b.hp&&isSoldier(b)&&!b.hold&&!b.marching&&!b.assault){
   const old=threats.get(b)
   if(!old||old.until<=s.tick||!old.attacker.hp||old.attacker===a||dist(b,a)<dist(b,old.attacker))
    threats.set(b,{attacker:a,until:s.tick+160})
  }
  if(direct){
   if(a.kind==='Hero'&&damage>0)a.hp=Math.min(a.max,a.hp+(a.relic===3?5:0)+lootStat(a,2)+(branch(a,1)>=4?6:0))
   a.cd=cd;a.attack=s.tick;a.angle=Math.atan2(b.y-a.y,b.x-a.x)
   const style=attackStyle(a)
   s.fx.push({x:a.x,y:a.y,X:b.x,Y:b.y,t:7,style,red:a.enemy})
  }
  if(!b.hp&&b.lord&&b.boss==='vesper'&&!b.reborn&&!b.eggUntil){
   b.hp=Math.ceil(b.max*.045);b.eggUntil=s.tick+160
   delete b.cast;delete b.motion;delete b.ward
   b.exposedUntil=b.eggUntil
  }
  if(b.kind=='Hero'){b.hurt=s.tick;if(!b.hp){b.back=s.tick+160;b.skillEnd=0}}
  if(!b.hp){
   if(isSoldier(b)){
    const priest=nearest(b,s.units.filter(u=>u!==b&&u.specialty==='Priest'&&!u.hold&&!(u.reviveAt>s.tick)),5.01)
    if(priest){
     priest.reviveAt=s.tick+900;b.hp=Math.ceil(b.max/2)
     supportExperience(priest)
     s.fx.push({x:priest.x,y:priest.y,X:b.x,Y:b.y,t:16,heal:true})
     return
    }
   }
   if(isSoldier(b)){
    const risen=s.night&&s.raid.omen===2&&(s.raid.risen||0)<6
    if(risen)s.raid.risen=(s.raid.risen||0)+1
    if(risen||hasEvent(s,'fallen')||s.realm==='curse')raiseShade(b)
   }
   if(b.enemy&&!b.bastion&&b.kind!=='Camp'&&b.faction==='undead'&&!b.risen){
    b.risen=true;b.hp=Math.ceil(b.max/2);b.frozenUntil=s.tick+30
    return
   }
   if(isSoldier(b)||b.enemy&&!b.bastion&&b.kind!=='Camp'){
    s.fx.push({x:b.x,y:b.y,t:9,fallen:true,red:!!b.enemy})
   }
   if(b.mineGuard&&!s.units.some(u=>u.hp&&u.mineGuard===b.mineGuard)){
    const mine=s.mines.find(m=>m.id===b.mineGuard)
    if(mine){
     if(mine.domain&&!a.enemy)announce(mineTypes[mine.ore][0]+' · Liberated')
     delete mine.domain;delete mine.faction
    }
   }
   if(b.role==='supply'&&!a.enemy){
    transact(2,4);announce('War wagon destroyed · +4 Silver')
    checkOrders(s.raid,false)
    return
   }
   if(b.role==='scout'&&!a.enemy&&s.raid.scout===b.id&&!s.raid.pattern){s.raid.intercepted=true;transact(2,5);announce('Scout intercepted · +5 Silver')}
   if(b.camp){
    let camp=s.camps.find(c=>c.id==b.camp)
    if(camp&&--camp.defenders===0)announce(camp.room<3?'Return to the vault for the next chamber':'Destroy the exposed stronghold')
   }
   if(b.kind=='Camp'){
    if(b.vault!=null){
     s.vaults++
     if(b.crownRank&&s.crownHunt)s.crownHunt.open=true
     s.chests.push({kind:'Chest',relicCache:true,crownRank:b.crownRank,x:b.x,y:b.y,id:++seq})
     announce('Vault breached · Hold E to recover relics')
     return
    }
    for(const u of s.units)if(u.origin===b.id&&u.bastion)u.hp=0
    for(const m of s.mines)if(m.domain===b.id){
     delete m.domain;delete m.faction;delete m.hamlet
     for(const g of s.units)if(g.mineGuard===m.id)g.hp=0
    }
    if(b.faction&&!s.provinces.some(o=>o.x===b.x&&o.y===b.y))s.provinces.push({id:b.id,x:b.x,y:b.y})
    s.cleared++;s.chests.push({kind:'Chest',x:b.x,y:b.y,id:++seq})
    announce('Camp cleared · Hold E beside the chest')
   }else if(b.enemy){
    if(a.enemy)return
    if(!b.shade&&b.kind!=='King'&&b.kind!=='Guardian'){
     const lich=s.units.find(u=>u.boss==='lich'&&u.hp&&dist(u,b)<10)
     if(lich){
      lich.graves??=[]
      if(lich.graves.length<4)lich.graves.push({x:b.x,y:b.y})
     }
    }
    if(isSoldier(a))a.kills=(a.kills||0)+1
    for(const g of s.units)if(isSoldier(g)&&g.hp&&(g===a||dist(g,b)<=6)){
     const before=rankOf(g)
     g.xp=Math.min(18,(g.xp||0)+(g===a?2:1))
     if(rankOf(g)>before)adjustTroop(g)
    }
    const lootMultiplier=hasEvent(s,'moon')?2:1
    if(a.kind==='Hero')creditHero(a,'kills',1)
    s.kills++;transact(1,lootMultiplier+(s.policy===1?1:0)+(b.loot||0))
    if(b.wolf)transact(4,3)
    s.materials??=[0,0,0]
    const drops=lootFor(b).map(n=>n*lootMultiplier)
    drops.forEach((n,k)=>s.materials[k]+=n)
    if(s.salvage?.until>s.tick)drops.forEach((n,k)=>s.salvage.items[k]+=n)
    else s.salvage={items:drops}
    s.salvage.until=s.tick+35
    if(b.beast){
     const i=trophies.findIndex(t=>t.beast===b.beast)
     if(i>=0&&!s.trophies?.includes(i)){
      s.trophies??=[]
      s.trophies.push(i)
      announce(trophies[i].name+' unlocked · H to equip at the Keep')
     }
    }
    const major=b.kind==='King'||b.kind==='Guardian'
    awardXP(b.lord?300:major?40:b.captain?20:5,a)
    if(!b.lord&&(major||b.captain||b.beast))for(const hero of s.players){
     if(!hero.offline&&(major||dist(hero,b)<=12))dropLoot(hero,major?3:b.captain?2:0)
    }
    if(a.kind==='Hero')a.hp=Math.min(a.max,a.hp+4*a.talents[2])
    if(b.captain&&s.raid.leader===b.id&&!s.raid.cleared){
     s.raid.cleared=true;s.banners++
     if(b.command!=null){
      transact(2,12)
      if(s.raid.omen===4)transact(1,50)
      for(const u of s.units)if(u.hp&&u.escort===b.id){
       u.fallBack=s.tick+50
       if(u.beast)u.slow=Math.max(u.slow||0,s.tick+120)
       delete u.rockfall;delete u.marks;delete u.cast
      }
     }
     for(const hero of s.players){
      grantTalent(hero)
     }
     announce(b.command==null?'Banner captured · Hero talents available with H':s.raid.omen===4?'Commander defeated · +12 Silver · +50 Gold':'Commander defeated · +12 Silver · Raiders regrouping')
    }
    if(b.kind=='King'||b.kind==='Guardian'){
     if(b.kind==='Guardian'&&b.journeyId){finishJourney(true);return}
     if(b.kind==='Guardian'){
      const site=(b.lord?s.lairs:s.shrines).find(o=>o.index===b.shrine)
      site.active=false;site.cleared=true
      if(site.lord)site.peaceAt=s.tick
     }else s.crowns++
     if(b.lord){
      for(const hero of s.players)if(!hero.offline&&dist(hero,b)<=12){
       hero.wildTrophies??=[]
       hero.wildTrophies.push(b.boss)
       const full=hero.hoard?.length>=18
       hero.shards=(hero.shards||0)+(full?36:12)
       if(!full)dropLoot(hero,5)
       else note(hero,'Pack full · +36 shards')
      }
     }else{transact(1,b.legendary?80:40);transact(2,b.legendary?30:10)}
     const key=b.boss||'bear'
     s.relicsWon??=[]
     if(!s.relicsWon.includes(key)){
      s.relicsWon.push(key)
      const gift=crownGifts[key]
      s.blessings??={}
      s.blessings[gift]=Math.min(blessingCap(gift),boon(s,gift)+5)
     }
     if(b.lord)announce(bosses[key][0]+' · +300 XP · '+blessings[crownGifts[key]][0]+' · I')
     else announce(b.legendary?'Legendary victory · +80 gold · +30 silver':bosses[key][0]+' defeated · +40 gold and +10 silver')
    }
   }
   if(blocks.get(cell(b.x,b.y))===b){
    blocks.delete(cell(b.x,b.y));routeDirty=true
    if(b.kind==='Wall'||b.kind==='Gate')exterior=null
    if(b.kind==='Mine'){
     s.mines.push({kind:'Deposit',ore:b.ore,id:++seq,x:b.x,y:b.y,guarded:true})
     for(const u of villagers(s))if(u.workSite===b.id)delete u.workSite
     announce('Mine lost')
    }
    if(b.coveredNode){s.nodes.push(b.coveredNode);dirty.add('nodes')}
   }
  }
  if(charged&&!a.charge){
   const nearby=s.units.filter(u=>u.enemy&&!peaceful(u)&&u.hp&&dist(u,b)<=3)
   const burst=(o,style)=>s.fx.push({x:o.x,y:o.y,X:o.x,Y:o.y,t:7,style})
   if(a.trophy===0){
    burst(b,'splash')
    for(const u of nearby.filter(u=>u!==b).sort((u,v)=>dist(u,b)-dist(v,b)).slice(0,3)){
     // Secondary hits retain kill credit without charging another attack.
     hit(a,u,20,0,false)
     burst(u,'splash')
    }
   }else if(a.trophy===1)burst(b,'smash')
   else{
    for(const u of nearby)u.slow=Math.max(u.slow||0,s.tick+60)
    burst(b,'frostWave')
   }
   a.burstAt=s.tick
   a.energy??=[0,0,0]
   if(a.energy[a.trophy]<surgeCost&&++a.energy[a.trophy]===surgeCost)note(a,charged.power+' ready · Press Y')
  }
 }
 // Flood inward from outside the build limit. Enclosed courtyards stay safe
 // even when their centers are far from the nearest wall.
 function exposedTiles(){
  // Mark on enqueue so a tile enters the queue at most once. Reuse the
  // workspace after wall damage instead of allocating four pairs per tile.
  const cells=exposureGrid??=new Uint8Array(pitch*pitch)
  const queue=exposureQueue??=new Int32Array(width*width)
  for(let y=1;y<=width;y++)cells.fill(1,y*pitch+1,y*pitch+1+width)
  for(const key of flooded)cells[routeIndex(key)]=0
  for(const [key,b] of blocks)if(b.kind==='Wall'||b.kind==='Gate')cells[routeIndex(key)]=0
  floodGrid(cells,queue,pitch+1,directions)
  return cells
 }
 // Mark fixed ground, never track a unit once the warning starts.
 // Commit to the predicted position at wind-up. A direction change can dodge it.
 function bossCounter(f){
  const heroes=s.players.filter(p=>p.hp&&!p.offline&&dist(f,p)<=9)
  const priority=p=>(p.work==='Repairing'?2:0)+1-p.hp/p.max
  const hero=heroes.sort((a,b)=>priority(b)-priority(a)||dist(a,f)-dist(b,f))[0]
  const tower=s.build.filter(b=>b.hp&&(b.kind==='Tower'||b.kind==='Frost')&&dist(f,b)<=9)
   .sort((a,b)=>b.lv-a.lv||dist(a,f)-dist(b,f))[0]
  if(tower&&(!hero||priority(hero)<.5&&f.lastCounter!=='disrupt')){
   return {tactic:'disrupt',marks:[{x:tower.x,y:tower.y,radius:1.65,inner:0}]}
  }
  if(!hero)return
  const dx=Math.sign(+hero.input?.x||0),dy=Math.sign(+hero.input?.y||0)
  const lead=2.1/(Math.hypot(dx,dy)||1)
  return {tactic:'intercept',marks:[{x:hero.x+dx*lead,y:hero.y+dy*lead,radius:2,inner:0}]}
 }
 function siegeBarrage(f,t,guards){
  if(f.cast?.spell==='barrage'){
   if(t<f.cast.end)return true
   f.spellImpact=t
   let landed=false
   if(f.cast.tactic==='disrupt'){
    for(const b of s.build)if(b.hp&&(b.kind==='Tower'||b.kind==='Frost')&&dist(f.cast.marks[0],b)<1.65){
     hit(f,b,85,0,false)
     b.cd=Math.max(b.cd||0,80)
     landed=true
    }
   }
   for(const u of [...s.players,...guards]){
    if(!u.hp||u.offline||u.dash?.end>=t||!f.cast.marks.some(m=>dist(m,u)<m.radius))continue
    const damage=u.kind==='Hero'?(f.cast.tactic==='intercept'?54:40):Math.ceil(u.max*Math.min(.6,.3+.06*(f.siegeTier||0)))
    const before=u.hp
    hit(f,u,damage,0,false)
    if(u.hp<before)landed=true
    if(f.siegeTier>=3&&isSoldier(u)&&u.hp<before)u.woundedUntil=t+60
   }
   for(const m of f.cast.marks)s.fx.push({...m,X:m.x,Y:m.y,style:'smash',red:true,t:7})
   const counter=!landed&&!f.cast.repeat&&bossCounter(f)
   if(!f.cast.repeat&&(counter||f.siegeTier>=3&&landed)){
    if(counter)f.lastCounter=counter.tactic
    f.cast={...f.cast,...counter,repeat:true,start:t,end:t+32}
    f.angle=Math.atan2(f.cast.marks[0].y-f.y,f.cast.marks[0].x-f.x)
    return true
   }
   delete f.cast
   f.exposedUntil=t+24
   f.barrageAt=t+(f.hp<f.max*.5?82:110)
   return true
  }
  if(f.cast||f.wind||f.rockfall||f.exposedUntil>t||f.barrageAt>t)return false
  f.barrageAt=t+10
  // Bin troops once per scan, rather than testing every pair.
  const groups=new Map()
  for(const g of guards){
   if(!g.hp||!isSoldier(g)||dist(f,g)>12)continue
   const key=Math.floor(g.x/3)+','+Math.floor(g.y/3)
   const group=groups.get(key)||{x:0,y:0,n:0}
   group.x+=g.x;group.y+=g.y;group.n++
   groups.set(key,group)
  }
  const marks=[]
  for(const g of [...groups.values()].sort((a,b)=>b.n-a.n)){
   if(g.n<(f.siegeTier>=4?2:3)||marks.length>=Math.min(3,1+Math.floor(f.siegeTier||0)))break
   const m={x:g.x/g.n,y:g.y/g.n,radius:f.siegeTier>=4?2.5:2,inner:0}
   if(!marks.some(o=>dist(m,o)<3))marks.push(m)
  }
  // Keep signature spells on schedule when there is no massed army to suppress.
  const reserved=bossPatterns[f.boss]&&f.powerAt-t<=96
  const counter=!reserved&&(!marks.length||f.lastCounter==='formation')&&bossCounter(f)
  if(!counter&&!marks.length)return false
  f.lastCounter=counter?counter.tactic:'formation'
  f.cast={spell:'barrage',start:t,end:t+(counter?30:40),marks,...counter}
  f.angle=Math.atan2(f.cast.marks[0].y-f.y,f.cast.marks[0].x-f.x)
  return true
 }
 // All trajectories run on the server clock. Clients only draw the current pose.
 function wildMotion(f,t,guards){
  if(!f.motion&&!f.physical&&!f.eggUntil)return false
  const site=s.lairs.find(o=>o.index===f.shrine)
  const victims=[...s.players,...guards.filter(isSoldier)].filter(o=>o.hp&&!o.offline)
  let m=f.motion
  const finish=duration=>{
   if(m.kind==='roll')f.unfoldUntil=t+12
   delete f.motion
   f.exposedUntil=t+duration
   f.powerAt=t+duration+5
  }
  if(f.eggUntil){
   if(t>=f.eggUntil){
    delete f.eggUntil
    f.reborn=true;f.hp=Math.ceil(f.max*.32)
    f.physical=true;f.powerAt=t
    announce('Vesper Phoenix · Reborn')
   }
   return true
  }
  if(!m){
   if(!f.physical||f.cast||t<f.powerAt)return false
   const target=nearest(f,s.players,12)||nearest(f,victims,12)
   if(!target){
    if(dist(f,site)>.4)move(f,site.x-f.x,site.y-f.y,.14)
    return true
   }
   delete f.physical
   const round=f.round||0
   f.round=round+1
   const angry=f.hp<=f.max/2||!!f.reborn
   let kind={rimehart:round%2?'herd':'charge',caldera:['boulder','throw','club'][round%3],vesper:'flight',jadeback:round%2?'jet':'roll'}[f.boss]
   const soldier=kind==='throw'&&nearest(f,guards.filter(isSoldier),6)
   if(kind==='throw'&&!soldier)kind='club'
   const strongest=kind==='club'&&angry&&victims.filter(o=>dist(f,o)<10).sort((a,b)=>b.max-a.max)[0]
   const prey=strongest||target
   const a=f.angle=Math.atan2(prey.y-f.y,prey.x-f.x)
   const wind=kind==='boulder'?(angry?22:30):angry?14:21
   const duration={charge:24,herd:40,boulder:25,throw:30,club:46,flight:54,roll:54,jet:55}[kind]
   m=f.motion={kind,start:t,go:t+wind,end:t+wind+duration,a,x:f.x,y:f.y,X:prey.x,Y:prey.y,hits:[],angry}
   if(soldier){
    m.grab=soldier.id
    m.sx=soldier.x;m.sy=soldier.y
   }
   if(kind==='club'||kind==='boulder'){
    const tree=kind==='club'
    const resource=nearest(f,s.nodes.filter(o=>(tree?o.k===0:o.k===1||o.k===2)&&!(o.ready>t)),6)
    if(resource){
     resource.ready=t+600;dirty.add('nodes')
    }
   }
   return true
  }
  const age=Math.min(t,m.end)-m.go,dx=Math.cos(m.a),dy=Math.sin(m.a)
  if(age<0&&m.kind!=='throw')return true
  const strike=(pt,r,damage,tag=0)=>{
   for(const u of victims){
    const key=u.kind+'-'+u.id+'-'+tag
    if(dist(pt,u)>r||u.dash?.end>=t||m.hits.includes(key))continue
    m.hits.push(key);hit(f,u,damage,0,false)
    if(f.boss==='rimehart')u.chilled=t+40
   }
  }
  const open=(x,y)=>pass(x,y)&&!blocks.has(cell(x,y))&&dist({x,y},site)<9
  if(m.kind==='charge'||m.kind==='roll'){
   const elk=m.kind==='charge',speed=elk?.36:.29
   const x=f.x+speed*dx,y=f.y+speed*dy
   const obstacle=!open(x,y)||s.nodes.some(o=>!(o.ready>t)&&o.k<=2&&dist(o,{x,y})<.63)
   if(obstacle){
    if(elk){finish(70);return true}
    m.a+=Math.PI+.55;m.hits=[]
   }else{f.x=x;f.y=y}
   strike(f,1.18,elk?75:44)
   if(elk&&age%3===0)(f.ice??=[]).push({x:f.x,y:f.y,end:t+85})
  }else if(m.kind==='herd'){
   for(const d of [-2.8,0,2.8]){
    const r=age*.35-3
    strike({x:m.x+dx*r-dy*d,y:m.y+dy*r+dx*d},.87,62)
   }
  }else if(m.kind==='boulder'){
   if(t>=m.end)strike({x:m.X,y:m.Y},2.3,88)
  }else if(m.kind==='throw'){
   const g=guards.find(o=>o.id===m.grab&&o.hp)
   if(g){
    const q=Math.max(0,(age-10)/20)
    const pull=Math.max(0,-age/(m.go-m.start))
    const x=f.x+(m.sx-f.x)*pull+(m.X-f.x)*q,y=f.y+(m.sy-f.y)*pull+(m.Y-f.y)*q
    g.lift=1.8*(1-pull)*(1-q)+Math.sin(q*Math.PI)*1.4
    g.heldUntil=t+2
    if(open(x,y)){g.x=x;g.y=y}
    g.cd=3
    if(t>=m.end)strike(g,2,70)
   }
  }else if(m.kind==='club'){
   const prey=nearest(f,victims,12)
   if(prey&&age<33){
    m.a=f.angle=Math.atan2(prey.y-f.y,prey.x-f.x)
    const speed=m.angry?.205:.15
    if(dist(prey,f)>1&&open(f.x+speed*Math.cos(m.a),f.y+speed*Math.sin(m.a)))move(f,prey.x-f.x,prey.y-f.y,speed)
   }
   if(age>=34){
    const a=m.a+(age-40)*.22
    for(let r=.4;r<3.6;r+=.5)strike({x:f.x+r*Math.cos(a),y:f.y+r*Math.sin(a)},.8,82)
   }
  }else if(m.kind==='flight'){
   m.feathers??=[]
   if(age<32&&age%4===0){
    const a=m.a+age*.36
    for(const angle of [a,a+Math.PI])m.feathers.push({x:f.x,y:f.y,a:angle})
   }
   m.feathers=m.feathers.filter(b=>{
    b.x+=.21*Math.cos(b.a);b.y+=.21*Math.sin(b.a)
    strike(b,.63,27,1+Math.floor(age/14))
    return dist(b,site)<12
   })
   if(age===29){
    const goal=nearest(f,victims,9)
    if(goal&&open(goal.x,goal.y)){m.X=goal.x;m.Y=goal.y}
    else{m.X=site.x;m.Y=site.y}
   }
   if(age>39){
    const q=(age-39)/15
    f.x=m.x+(m.X-m.x)*q;f.y=m.y+(m.Y-m.y)*q
    if(t>=m.end)strike(f,1.9,78)
   }
  }else if(m.kind==='jet'){
   f.angle=m.a+age*.114
   for(let r=.5;r<=9;r+=.45)strike({x:f.x+r*Math.cos(f.angle),y:f.y+r*Math.sin(f.angle)},.62,65)
  }else if(m.kind==='retreat'){
   if(dist(f,site)>.35)move(f,site.x-f.x,site.y-f.y,.14)
  }
  if(t>=m.end){
   if(m.kind!=='retreat'&&f.hp<f.max*.35&&dist(f,site)>2){
    f.motion={kind:'retreat',start:t,go:t,end:t+55,a:0}
   }else finish(m.kind==='roll'?55:30)
  }
  return true
 }
 // Lock each follow-up once. Changing direction after the warning beats the lead.
 function lordFollowup(f,t,targets){
  const step=(f.cast.step||1)+1
  const enraged=f.hp<=f.max/2||f.reborn
  if(step>(enraged?3:2))return false
  const nearby=s.players.filter(p=>p.hp&&!p.offline&&dist(f,p)<11)
  const target=nearest(f,nearby,11)||nearest(f,targets,10)
  if(!target)return false
  const marks=[]
  const spot=(x,y,radius,inner=0)=>marks.push({x,y,radius,inner})
  function lead(p){
   const dx=Math.sign(+p.input?.x||0),dy=Math.sign(+p.input?.y||0)
   const ahead=(step===3?.65:1.1)/Math.max(1,Math.hypot(dx,dy))
   return {x:p.x+dx*ahead,y:p.y+dy*ahead}
  }
  const {x,y}=lead(target)
  const a=f.angle=Math.atan2(y-f.y,x-f.x)
  const dx=Math.cos(a),dy=Math.sin(a)
  switch(f.boss){
   case 'rimehart':
    // A narrow ice lane catches heroes who keep running straight.
    for(let r=.3;r<12;r+=.8)spot(f.x+r*dx,f.y+r*dy,.93)
    break
   case 'caldera':
    spot(x,y,1.55)
    for(const side of [-1,1])spot(x+side*2.45*dx,y+side*2.45*dy,1.28)
    break
   case 'vesper':
    for(const hero of nearby.length?nearby:[target]){
     const aim=lead(hero)
     spot(aim.x,aim.y,1.35)
    }
    break
   case 'jadeback':{
    const r=Math.hypot(x-f.x,y-f.y)
    spot(f.x,f.y,r+1.15,Math.max(0,r-1.15))
    break
   }
   default:return false
  }
  // The phoenix reignites the previous landing sites for one extra beat.
  if(f.boss==='vesper'){
   const fresh=marks.length
   for(const old of f.cast.marks){
    if(!old.ember&&!marks.some(m=>dist(old,m)<.75))marks.push({x:old.x,y:old.y,radius:1,inner:0,ember:true})
    if(marks.length>=fresh+8)break
   }
  }
  f.cast={spell:lordFinish[f.boss],step,start:t,end:t+(enraged?16:19),marks}
  return true
 }
 // Resolve moving attacks once per victim even on the return leg. Sampling
 // between ticks keeps fast blades from skipping a stationary hero.
 function signatureStep(f,t,targets,anchored){
  const m=f.cast
  if(t<m.start+.42*(m.end-m.start))return
  const parts=[]
  for(const offset of [.75,.5,.25,0])for(const part of signatureFrame(m,t-offset))if(part.live)parts.push(part)
  if(!parts.length)return
  for(const u of targets){
   if(!u.hp||u.offline||u.dash?.end>=t||dist(m,u)>13)continue
   if(!parts.some(part=>dist(part,u)<part.r))continue
   const id=(u.kind==='Hero'?'h':'u')+u.id
   if(m.struck.includes(id))continue
   const before=u.hp,pressure=Math.min(3,f.siegeTier||0)
   const base=f.lord?58:anchored?27:34+Math.min(24,Math.floor(s.day/5))
   const bonus=isSoldier(u)?Math.min(base,Math.round(u.max*.12*pressure)):0
   hit(f,u,base+bonus,0,false)
   if(u.hp>=before)continue
   m.struck.push(id)
   const key=m.signature,mobile=isSoldier(u)||u.kind==='Hero'
   if(mobile&&['aurora','rimehart','spider'].includes(key))u.chilled=t+45
   if(mobile&&['bear','tide','spider','caldera'].includes(key)){
    const dir=key==='spider'?-1:1
    for(let j=0;j<5;j++)move(u,dir*Math.cos(m.a),dir*Math.sin(m.a),.22)
   }
   if(mobile&&(key==='lich'||key==='bloom'))f.hp=Math.min(f.max,f.hp+Math.min(30,before-u.hp))
   if(!mobile&&key==='dragon')u.burning=t+80
   if(key==='forge'||key==='storm')u.cd=Math.max(u.cd||0,18)
   s.fx.push({x:f.x,y:f.y,X:u.x,Y:u.y,t:8,style:signatureStyle(key),red:true})
  }
 }
 function patternAttack(f,t,guards){
  const anchored=f.shrine!=null||!!f.journeyId
  if(f.exposedUntil>t)return true
  if(t<f.powerAt)return anchored
  const targets=[...s.players,...guards,...s.build]
  if(!f.cast){
   // Alternate hero pressure with a strike on the densest nearby squad.
   // Lock the aim at windup so moving the formation still dodges it.
   let target
   if(f.siegeTier>=1&&f.turn%2===1){
    const nearby=guards.filter(u=>u.hp&&isSoldier(u)&&dist(f,u)<8)
    let best=2
    for(const unit of nearby){
     let count=0
     for(const ally of nearby)if(dist(unit,ally)<2)count++
     if(count>best){best=count;target=unit}
     if(best>=8)break
    }
   }
   target??=nearest(f,s.players,9)||nearest(f,targets,8)
   if(!target){
    if(f.lord){
     const den=s.lairs.find(o=>o.index===f.shrine)
     if(dist(f,den)>.4)move(f,den.x-f.x,den.y-f.y,.14)
    }
    return anchored
   }
   const cycle=lordSpells[f.boss]||bossPatterns[f.boss],spell=cycle[(f.turn||0)%cycle.length]
   f.turn=(f.turn||0)+1
   const windup=f.lord?(f.hp<=f.max/2||f.reborn?23:28):(f.hp<f.max/2?29:38)
   const special=spell===cycle[f.lord?1:0]
   f.cast=special?signatureCast(f,target,spell,t,t+windup):
    {spell,start:t,end:t+windup,marks:patternMarks(f,target,targets,spell)}
  }
  if(f.cast.signature)signatureStep(f,t,targets,anchored)
  if(t<f.cast.end)return true
  if(!f.lord||f.cast.signature)f.spellImpact=t
  if(!f.cast.signature)for(const u of targets){
   if(!u.hp||u.dash?.end>=t||!f.cast.marks.some(m=>dist(m,u)>=m.inner&&dist(m,u)<m.radius))continue
   const before=u.hp
   const power=f.boss==='caldera'&&f.hp<f.max/2?90:58
   const impact=f.lord?(f.cast.step?Math.round(power*.55):power):anchored?27:34+Math.min(24,Math.floor(s.day/5))
   const pressure=Math.min(3,f.siegeTier||0)
   const bonus=isSoldier(u)?Math.min(impact,Math.round(u.max*.12*pressure)):anchored&&!f.lord&&u.kind==='Hero'?Math.round(5*pressure):0
   hit(f,u,impact+bonus,0,false)
   if(before===u.hp)continue
   if((f.boss==='aurora'||f.boss==='rimehart')&&u.kind==='Hero')u.chilled=t+45
   if(f.lord&&f.boss==='caldera'&&u.kind==='Hero'&&u.hp){
    const dx=u.x-f.x,dy=u.y-f.y
    for(let j=0;j<4;j++)move(u,dx,dy,.25)
   }
   if(f.cast.spell==='drain'&&u.kind==='Hero')f.hp=Math.min(f.max,f.hp+2*(before-u.hp))
   if(f.boss==='bloom'||f.cast.spell==='flower')f.hp=Math.min(f.max,f.hp+12)
   s.fx.push({x:f.x,y:f.y,X:u.x,Y:u.y,t:8,style:f.lord?f.boss:guardianImpacts[f.boss]||'lightning',red:true})
  }
  if(f.lord&&lordFollowup(f,t,targets))return true
  if(f.lord)f.physical=true
  delete f.cast
  f.exposedUntil=t+26
  f.powerAt=t+(f.lord?30:Math.max(28,(f.hp<f.max/2?37:54)-Math.floor(7*(f.siegeTier||0))))
  return true
 }
 function wildAttack(f,t,guards){
  const n=f.species,[,,,reach,,damage]=wildKinds[n]
  if(!f.cast){
   if(f.cd>0)return false
   const target=n===7?nearest(f,s.units.filter(u=>u!==f&&u.enemy&&!peaceful(u)&&!u.bastion&&u.hp<u.max),reach):
    nearest(f,[...s.players,...guards],reach)
   if(!target)return false
   wildSpell(f,target,t)
  }
  const cast=f.cast
  if(t<cast.end)return true
  // A target standing on overlapping segments only takes one hit per pulse.
  if(n===7){
   for(const u of s.units)if(u!==f&&u.enemy&&!peaceful(u)&&u.hp&&!u.bastion&&dist(f,u)<reach&&u.hp<u.max){
    u.hp=Math.min(u.max,u.hp+Math.round(20*(1+(f.invasionTier||0)*.5)))
    s.fx.push({x:f.x,y:f.y,X:u.x,Y:u.y,t:10,heal:true,style:'bloom'})
   }
  }else for(const u of [...s.players,...guards]){
   if(!u.hp||u.offline||u.dash?.end>=t||!cast.marks.some(m=>{
    const r=dist(m,u)
    return r>=m.inner&&r<m.radius
   }))continue
   const before=u.hp
   hit(f,u,damage,0,false)
   if(u.hp>=before)continue
   if((n===1||n===8)&&u.hp)u.chilled=t+48
   if(n===5||n===11)f.hp=Math.min(f.max,f.hp+before-u.hp)
   s.fx.push({x:f.x,y:f.y,X:u.x,Y:u.y,t:7,style:wildImpacts[n],red:true})
  }
  f.spellImpact=f.attack=t
  if((n===4||n===9)&&(cast.pulse||0)<(n===4?2:1)){
   cast.pulse=(cast.pulse||0)+1;cast.start=t;cast.end=t+14
  }else{
   delete f.cast;f.cd=n===7?110:58
  }
  return true
 }
 function wilderness(){
  exterior??=exposedTiles()
  const walls=s.build.filter(b=>b.kind==='Wall'||b.kind==='Gate')
  const clearance=o=>walls.reduce((d,b)=>Math.min(d,dist(o,b)),dist(o,home))
  for(const p of s.players){
   const outside=Math.max(Math.abs(p.x),Math.abs(p.y))>edge+.5||exterior[routeIndex(cell(p.x,p.y))]===2
   const d=!p.offline&&p.hp&&outside?clearance(p):0
   p.danger=d>=12?3:d>=8?2:d>=4?1:0
   if(!p.danger||s.sanctuaries.some(o=>o.run&&dist(p,o)<8)){p.exposure=0;continue}
   // Deeper regions develop tougher hunting parties on a fixed calendar.
   const rank=p.danger===3&&s.day>=4?Math.min(6,1+Math.floor(Math.log2(s.day/4))):0
   p.exposure=(p.exposure||0)+1
   if(p.exposure<[0,14,10,7][p.danger]+(rank?6:0))continue
   p.exposure=0
   const occupied=new Set([...s.units,...s.camps,...s.chests,...s.treasures].map(o=>cell(o.x,o.y)))
   const foes=s.units.filter(u=>u.enemy)
   const count=Math.min(p.danger+Math.floor(extraRanks(s.day)/3),160-foes.length,8-foes.filter(u=>dist(p,u)<9).length)
   for(let i=0;i<count;i++){
    for(let attempt=0;attempt<32;attempt++){
     const angle=random()*Math.PI*2,r=5+random()*2
     const x=Math.round(p.x+r*Math.cos(angle)),y=Math.round(p.y+r*Math.sin(angle))
     const k=cell(x,y)
     if(Math.abs(x)>edge||Math.abs(y)>edge||exterior[routeIndex(k)]!==2||blocks.has(k)||occupied.has(k))continue
     if(s.build.some(b=>dist(b,{x,y})<3)||clearance({x,y})<3||s.players.some(h=>dist(h,{x,y})<4))continue
     if(s.sanctuaries.some(o=>o.run&&dist(o,{x,y})<8))continue
     const region=regionAt({x,y})
     const species=region>=0&&i<2?p.patrolTurn&&i===0?8+region:region*2+(i+(p.patrolTurn||0))%2:undefined
     const kind=species!=null?([0,3,6].includes(species)?'Ogre':'Imp'):p.danger===3&&i===0?'Ogre':random()<.6?'Imp':'Slime'
     const hp=((kind==='Ogre'?115:50)+8*threatLevel(s.day))*(1+rank*(i===0?.8:.38))
     const hunter={...make(kind,x,y,Math.round(hp)),enemy:true,hunt:p.id,species}
     if(rank)hunter.hunterRank=rank
     s.units.push(hunter)
     occupied.add(k);break
    }
   }
   p.patrolTurn=1-(p.patrolTurn||0)
  }
 }
 function arriveCaravan(){
  if(s.cart||s.night||beaconActive(s)||s.practice)return false
  const options=[]
  const occupied=new Set([...s.units,...s.nodes,...s.camps,...s.chests,...s.treasures].map(o=>cell(o.x,o.y)))
  const walls=s.build.filter(b=>b.kind==='Wall'||b.kind==='Gate')
  for(const {x,y,name} of raidSides)for(const sign of [-1,1])for(let d=13;d<=19;d++){
   const tile={x:x*edge+y*sign*d,y:y*edge+x*sign*d,side:name}
   if(flooded.has(cell(tile.x,tile.y))||occupied.has(cell(tile.x,tile.y))||walls.some(b=>dist(tile,b)<12)||s.players.some(p=>dist(tile,p)<14))continue
   options.push(tile)
  }
  while(options.length){
   const [start]=options.splice(Math.floor(random()*options.length),1)
   const route=pathTo(start,home)
   if(!route.length||route.length>edge+35)continue
   const job=Math.floor(random()*contracts.length)
   s.cart={...make('Wagon',start.x,start.y,200),side:start.side,job,route,deadline:s.tick+2400+35*(edge-43),stage:0,status:'Meet the wagon',travel:0}
   s.tradeDay=s.day
   scheduleCaravan(2+Math.floor(random()*2))
   announce(contracts[job].name+' spotted on the '+start.side.toLowerCase()+' frontier · M for map')
   return true
  }
  return false
 }
 function ambush(cart){
  cart.stage++
  const horizontal=Math.abs(cart.x)>=Math.abs(cart.y)
  const taken=new Set([...s.units,...s.players,...s.camps,...s.chests,...s.treasures].map(u=>cell(u.x,u.y)))
  for(let i=0;i<Math.min(7,s.players.length+1+Math.floor(extraRanks(s.day)/3));i++){
   const d=(i%2?-1:1)*(4+Math.floor(i/2))
   const clamp=n=>Math.max(-edge,Math.min(edge,Math.round(n)))
   const spot=arrivalSpot(clamp(cart.x+(horizontal?0:d)),clamp(cart.y+(horizontal?d:0)),taken)
   if(!spot||dist(spot,cart)<2)continue
   taken.add(cell(spot.x,spot.y))
   const heavy=cart.stage===2&&i===0
   s.units.push({...make(heavy?'Ogre':'Imp',spot.x,spot.y,(heavy?105:44)+threatLevel(s.day)*5),enemy:true,raider:cart.id})
  }
  announce('Ambush '+cart.stage+'/2 · Protect the wagon')
 }
 function advanceCaravan(){
  const cart=s.cart
  if(!cart)return
  if(!cart.hp||s.tick>=cart.deadline){
   announce(cart.hp?'Caravan timed out':'Wagon destroyed · Cargo lost')
   delete s.cart;return
  }
  const escort=nearest(cart,s.players,3.01)
  if(!escort){cart.status=cart.stage?'Waiting for hero':'Meet the wagon';return}
  if(dist(cart,home)<=1.15){
   const job=contracts[cart.job]
   collect(escort,job.goods.slice())
   s.deliveries++;awardXP(25,escort)
   delete s.cart
   announce('Delivered · '+cargoLabel(job));return
  }
  if(!cart.route.length||cart.route.some(n=>!pass(n.x,n.y))){
   if(cart.retry>s.tick)return
   cart.route=pathTo(cart,home)
   if(!cart.route.length){cart.status='Build a gate';cart.retry=s.tick+10;return}
  }
  if(!cart.stage||cart.stage===1&&cart.travel>=(cart.side?17:6))ambush(cart)
  cart.status='On the move'
  const n=cart.route[0],step=Math.min((s.studies.includes(5) ? .06 : .045)*roadSpeed(n),dist(cart,n))
  move(cart,n.x-cart.x,n.y-cart.y,step)
  cart.travel+=step
  if(dist(cart,n)<.001)cart.route.shift()
 }
 // One shared contract per calendar day. Sites use the same walkable graph as workers.
 function beginJourney(p,{index,day}){
  if(!journeyAllowed(s,index)||!Number.isInteger(index)||!journeys[index]||day!==s.day||s.journey||(!s.adventureTrial&&s.guild?.day===day))return
  if(index===2&&s.rules?.boss===0)return note(p,'Bosses disabled')
  const sites=[],taken=new Set([...s.nodes,...s.camps,...s.shrines,...s.lairs,...s.mines,...s.treasures].map(o=>cell(o.x,o.y)))
  const count=index===0?3:index===3?Math.min(4,Math.max(2,Math.ceil(partyCount(s)/2))):index>=4?2:1
  const side=index>=3?Math.floor(random()*4):day%4
  for(let i=0;i<4&&sites.length<count;i++){
   const direction=(side+(count===2?[0,2,1,3][i]:i))%4
   for(let attempt=0;attempt<(index>=3?4:1);attempt++){
    const depth=index>=3?14+Math.floor(random()*9):16+(day+i*3)%9
    const target=raidPoint({side:direction,offset:(day*7+i*5+attempt*3)%15-7},depth)
    const pos=freeSpot(target.x,target.y,taken)
    if(!pos)continue
    const route=pathTo(home,pos)
    if(!route.length||index>=3&&route.length>45)continue
    sites.push(index>=3?{...pos,label:'ABCD'[sites.length],progress:0}:pos)
    break
   }
  }
  if(sites.length!==count)return note(p,'Open the gates to reach the frontier')
  s.guild??={ranks:[0,0,0],seals:0,wins:0}
  s.guild.day=day
  s.journey={id:++seq,index,sites,step:0,held:0,waves:0,end:s.tick+3000}
  if(index===5)for(const site of sites)adventureCrew(s.journey,site,true)
  announce(journeys[index][1]+' · M')
 }
 function buyCharter(p,{index,rank,wins}){
  const g=s.guild
  if(!g||!journeyOpen(s)||!Number.isInteger(index)||!charters[index]||wins!==g.wins||dist(p,home)>3)return
  if(index===3){
   const walls=s.build.filter(b=>b.hp&&b.hp<b.max&&(b.kind==='Wall'||b.kind==='Gate'))
   if(!walls.length||g.seals<1||g.repaired===s.day)return
   for(const b of walls)b.hp=Math.min(b.max,b.hp+150)
   g.seals--;g.repaired=s.day
  }else{
   if(g.ranks[index]!==rank||rank>=3||g.seals<rank+1)return
   g.seals-=rank+1;g.ranks[index]++
  }
  announce(charters[index][1]+' ✓')
 }
 function finishJourney(won){
  const j=s.journey,g=s.guild
  if(!j)return
  g.earned=won?journeys[j.index][3]+(home.lv>=12?1:0):0
  if(won){g.seals+=g.earned;g.wins++;for(const hero of s.players)gainRank(hero,50)}
  g.result=won?'Expedition complete':'Expedition expired'
  for(const u of s.units)if(u.journeyId===j.id)u.hp=0
  delete s.journey
  announce(g.result+' · +'+g.earned+' Seals · J')
 }
 // Escort routes are local caches. Rebuild them from the saved position on load.
 const escortRoutes=new WeakMap()
 function adventureCrew(j,site,siege){
  const taken=new Set([cell(site.x,site.y)])
  const count=(siege?2:1)+Math.ceil(partyCount(s)/3)
  for(let i=0;i<count;i++){
   const spot=freeSpot(Math.round(site.x),Math.round(site.y),taken)
   if(!spot||!hostileRoom(200))break
   taken.add(cell(spot.x,spot.y))
   const heavy=siege&&i===0
   s.units.push({...make(heavy?'Ogre':'Imp',spot.x,spot.y,(heavy?130:46)+4*threatLevel(s.day)),
    enemy:true,journeyId:j.id,crew:site.label,post:{x:spot.x,y:spot.y}})
  }
 }
 function escortRefugee(j,site,t){
  const escort=nearest(site,s.players,4.01)
  site.escort=escort?.id
  if(!escort||site.retry>t)return
  if(!site.rescued){
   if(dist(site,escort)>2){delete site.escort;return}
   site.rescued=true
   site.start=dist(site,home)
  }
  if(dist(site,home)<=2){site.done=true;return}
  let route=escortRoutes.get(site)
  if(!route?.length||!pass(route[0].x,route[0].y)){
   route=pathTo(site,home)
   if(!route.length){site.retry=t+40;site.blocked=true;return}
   delete site.blocked
   escortRoutes.set(site,route)
  }
  if(!site.ambushed&&dist(site,home)<site.start*.75){
   site.ambushed=true
   adventureCrew(j,site,false)
  }
  if(site.ambushed&&s.units.some(u=>u.hp&&u.journeyId===j.id&&u.crew===site.label&&dist(u,site)<4)){
   site.fighting=true;return
  }
  delete site.fighting
  const n=route[0],d=dist(site,n)
  move(site,n.x-site.x,n.y-site.y,Math.min(.085,d))
  if(dist(site,n)<.001)route.shift()
 }
 function advanceAdventure(j,t){
  for(const site of j.sites)if(site.assigned&&(site.done||!s.players.some(p=>p.id===site.assigned&&!p.offline)))delete site.assigned
  const relay=j.index===3
  const together=relay&&partyCount(s)>=j.sites.length
  for(const site of j.sites){
   if(site.done)continue
   if(j.index===4){escortRefugee(j,site,t);continue}
   const hero=nearest(site,s.players,2.01)
   site.escort=hero?.id
   site.guards=relay?0:s.units.reduce((n,u)=>n+Number(!!u.hp&&u.journeyId===j.id&&u.crew===site.label),0)
   if(!hero||site.guards){site.progress=0;continue}
   site.progress=Math.min(siteGoal(j.index),site.progress+1)
   if(!together&&site.progress===siteGoal(j.index))site.done=true
  }
  if(j.sites.every(o=>o.done||relay&&o.progress===100)){
   if(j.index===5)s.guild.silenceUntil=t+1800
   finishJourney(true)
  }
 }
 function advanceJourney(t){
  const j=s.journey,site=j.sites[j.step]
  if(t>=j.end)return finishJourney(false)
  if(j.index>=3)return advanceAdventure(j,t)
  const close=nearest(site,s.players,j.index===0?2.01:j.index===1?4.01:6.01)
  if(j.index===0){
   j.held=close?j.held+1:0
   if(j.held===40){
    j.held=0
    if(++j.step===j.sites.length)return finishJourney(true)
    announce('Waystone trail · '+j.step+'/3 · M')
   }
  }else if(j.index===1){
   if(close&&j.held<500){
    if(j.waves<3&&j.held===j.waves*200){
     const count=Math.min(12,2+partyCount(s)+j.waves+Math.floor(extraRanks(s.day)/2))
     const taken=new Set()
     for(let i=0;i<count;i++){
      const angle=i*2*Math.PI/count+j.waves
      const pos=freeSpot(site.x+Math.round(5*Math.cos(angle)),site.y+Math.round(5*Math.sin(angle)),taken)
      if(!pos)continue
      taken.add(cell(pos.x,pos.y))
      const heavy=i===0
      s.units.push({...make(heavy?'Ogre':'Imp',pos.x,pos.y,(heavy?125:50)+4*threatLevel(s.day)),enemy:true,journeyId:j.id,post:site})
     }
     j.waves++
    }
    j.held++
   }
   if(j.held>=500&&!s.units.some(u=>u.journeyId===j.id&&u.hp))finishJourney(true)
  }else if(close&&!j.guardian){
   const pool=Object.keys(bossPatterns)
   const boss=pool[s.guild.day%pool.length]
   spawnBoss('Guardian',site.x,site.y,550+30*threatLevel(s.day),{boss,journeyId:j.id,powerAt:t+25})
   j.guardian=s.units.at(-1).id
   announce(bosses[boss][0]+' · '+journeys[2][1])
  }
 }
 function beaconWave(){
  const wave=s.beacon.wave++
  const pressure=siegePressure(true)
  if(pressure)s.beacon.side??=s.raid.side
  const front=raidSides[s.beacon.side]
  // Attacks enter at the map edge, beyond the buildable area.
  for(const {x,y} of raidSides){
   const count=Math.min(5,partyCount(s)+(wave>0?1:0)+Math.floor(extraRanks(s.day)/2))
   for(let i=0;i<count;i++){
    const offset=[0,2,-2,4,-4][i]
    const battery=pressure&&i===0&&x===front.x&&y===front.y
    const kind=battery||i===0&&wave>=2?'Ogre':i===1&&wave===3?'Flare':'Imp'
    const hp=(kind==='Ogre'?150:60)+8*threatLevel(s.day)
    const unit={...make(kind,x*edge+y*offset,y*edge+x*offset,hp),enemy:true,siege:true}
    if(battery)unit.battery=pressure
    s.units.push(unit)
   }
  }
  announce('Beacon wave '+(wave+1)+' of 4 · '+(pressure?front.name+' gate under siege':'All gates under attack'))
 }
 function trailSpeed(u){
  return s.studies.includes(4)&&dist(u,home)>8?1.15:1
 }
 function recall(p,t){
  const i=p.input
  if(!p.hp||i.x||i.y||i.e||i.r||p.repair||i.fire||p.swing||p.dash?.end>=t||p.hurt>=p.recalling-60){
   delete p.recalling
   note(p,'Recall interrupted')
   return
  }
  if(t<p.recalling)return
  delete p.recalling
  p.recallAt=t+1800
  const group=[p,...s.units.filter(g=>isSoldier(g)&&(g.guide??g.owner)===p.id&&g.hp&&g.follow&&dist(g,p)<=3)]
  const taken=new Set([...s.units,...s.players].map(u=>cell(u.x,u.y)))
  for(const u of group){
   const spot=freeSpot(0,0,taken)
   const dest=spot&&dist(spot,home)<=3?spot:{x:0,y:0}
   taken.add(cell(dest.x,dest.y))
   Object.assign(u,dest)
   if(u!==p){u.post=dest;u.path=[];u.unreachable=null}
  }
  note(p,'Recalled · '+(group.length-1)+' troops returned')
 }
 function mend(site,t,paid=false,power=repairPower(s)){
  if(paid)transact(0,-1)
  const amount=Math.min(site.max-site.hp,power)
  site.hp+=amount
  site.healed=amount+(site.repaired===t?site.healed:0)
  site.repaired=t
  return amount
 }
 function finishRepair(u){
  delete u.fix
  if(!u.autoFix)return
  delete u.autoFix
  if(u.managed)u.resumeAt=s.tick+100
  u.post=u.returnPost;delete u.returnPost
  u.path=pathTo(u,u.post);u.marching=!!u.path.length
 }
 // Each job stores a tile key, not a node reference, so it survives JSON saves
 // and can be invalidated when a player harvests or covers the same tile.
 function releaseGatherer(u){
  delete u.job
  u.path=[];u.marching=false;u.post={x:u.x,y:u.y}
  delete u.station;delete u.routine
 }
 // Reconsider only between harvests. Count hands already committed to each
 // resource, including manual orders, so workers spread across shortages.
 function planWork(workers,t){
  const weights=villagePriorities[s.priority]
  const rest=s.night||s.left<=recallLead(s)||s.recallWorkers||!weights
  const counts=goods.map(()=>0),free=[]
  const mines=!rest&&s.priority==='Expansion'?s.build.filter(b=>b.kind==='Mine'&&b.hp&&dist(home,b)<=24):[]
  const threats=mines.length?s.units.filter(f=>f.enemy&&f.hp&&!peaceful(f)&&surveyed(s.sight,f)):[]
  const unsafe=point=>threats.some(f=>dist(f,point)<4)
  for(const u of workers){
   if(u.autoMine){
    const mine=mines.find(b=>b.id===u.workSite)
    if(mine&&!unsafe(mine)&&!unsafe(u))continue
    delete u.autoMine;delete u.workSite
    // Reuse the retreat route and danger cooldown of a field gatherer.
    u.job={automatic:true,k:2,state:'Returning',progress:0,total:0,fleeUntil:t+160}
   }
   const j=u.job
   if(j?.automatic){
    if(j.fleeUntil>t)continue
    const retry=j.target==null&&j.retry<=t
    if(rest?dist(u,home)<=3:j.state==='Storage full'||retry){
     if(j.retry)u.avoidJob={k:j.k,until:t+120}
     releaseGatherer(u)
    }
   }
   if(u.job)counts[u.job.k]++
   else if(!rest&&u.managed&&!u.fix&&!u.workSite&&!u.manualPost&&!u.hold&&!u.follow&&!u.marching&&!(u.resumeAt>t))free.push(u)
  }
  if(!free.length)return
  const levels=warehouseLevels(s),available=goods.map(()=>0)
  for(const n of s.nodes)if(n.ready<=t&&dist(n,home)<=12&&surveyed(s.chart,n))available[n.k]++
  for(const u of free){
   for(const b of mines){
    if(unsafe(b)||workers.filter(v=>v.workSite===b.id).length>=mineTypes[b.ore][1])continue
    const route=pathTo(u,b,new Set(workers.filter(v=>v!==u&&v.post).map(v=>cell(v.post.x,v.post.y))))
    if(!route||route.length>32||route.some(unsafe))continue
    u.workSite=b.id;u.autoMine=true;u.path=route;u.marching=!!route.length
    u.post=route.at(-1)||{x:u.x,y:u.y}
    delete u.routine;delete u.station
    break
   }
   if(u.autoMine)continue
   let best=0,k=-1
   for(let i=0;i<goods.length;i++){
    if(counts[i]>=available[i]||u.avoidJob?.k===i&&u.avoidJob.until>t)continue
    const score=weights[i]*(1-s.bag[i]/storageLimit(s,i,levels))/(1+counts[i])
    if(score>best){best=score;k=i}
   }
   if(k<0)continue
   counts[k]++
   delete u.routine;delete u.station
   u.job={automatic:true,k,state:'Searching',progress:0,total:0}
  }
 }
 function scheduleGatherers(workers,t){
  const assigned=workers.filter(u=>u.job)
  if(!assigned.length)return
  const nodes=new Map(s.nodes.map(n=>[cell(n.x,n.y),n]))
  const claimed=new Set(assigned.map(u=>u.job.target))
  const threats=s.units.filter(u=>u.enemy&&!peaceful(u)&&u.hp&&surveyed(s.sight,u))
  const unsafe=point=>threats.some(f=>dist(f,point)<3.5)
  const shelterSpots=new Set(workers.map(u=>cell(u.post?.x??u.x,u.post?.y??u.y)))
  const resting=s.recallWorkers?'Recalled':s.night||s.left<=recallLead(s)?'Sheltering':''
  const levels=warehouseLevels(s)
  for(const u of assigned){
   const job=u.job,k=job.k
   const rest=resting||(job.automatic&&s.priority==='Emergency'?'Sheltering':'')
   if(s.night&&t%20===0&&dist(u,home)<=3)u.hp=Math.min(u.max,u.hp+4)
   if(!rest&&unsafe(u))job.fleeUntil=t+160
   const reason=rest||(job.fleeUntil>t?'Danger nearby':s.bag[k]>=storageLimit(s,k,levels)?'Storage full':'')
   let node=nodes.get(job.target)
   if(node&&(node.k!==k||node.ready>t||unsafe(node)||!u.marching&&dist(u,node)>1)){
    claimed.delete(job.target)
    node=null
   }
   if(reason||!node){
    delete job.target
    job.progress=0
    if(!reason&&t>=(job.retry||0)){
     const candidates=new Set()
     let dangerous=false
     for(const [key,n] of nodes){
      if(n.k!==k||n.ready>t||job.automatic&&dist(n,home)>12||claimed.has(key)||!surveyed(s.chart,n))continue
      if(unsafe(n))dangerous=true
      else candidates.add(key)
     }
     let route=null
     if(candidates.has(job.preferred))route=pathTo(u,new Set([job.preferred]))
     delete job.preferred
     if(!route&&candidates.size)route=pathTo(u,candidates)
     if(route){
      const end=route.at(-1)||u
      job.target=cell(end.x,end.y)
      node=nodes.get(job.target)
      claimed.add(job.target)
      u.path=route;u.marching=!!route.length;u.post={x:node.x,y:node.y}
      delete job.retry
     }else{
      job.wait=candidates.size?'No route':dangerous?'Unsafe area':'No free node'
      job.retry=t+40
     }
    }
    if(reason||!node){
     const status=reason||job.wait
     if(job.state!==status||!u.marching&&dist(u,home)>workRadius&&t>=(job.returnAt||0)){
      const route=pathTo(u,home,shelterSpots)||pathTo(u,home,new Set())
      u.path=route||[];u.marching=!!route?.length
      u.post=u.path.at(-1)||{x:u.x,y:u.y}
      shelterSpots.add(cell(u.post.x,u.post.y))
      job.returnAt=t+40
     }
     job.state=status
     continue
    }
   }
   if(u.marching){job.state='Travelling';continue}
   job.state='Gathering'
   if(++job.progress<workerGatherTime(s,u))continue
   const amount=harvestNode(node,levels)
   transact(k,amount)
   if(amount>0){u.experience??=goods.map(()=>0);u.experience[k]++}
   job.total+=amount
   job.progress=0
   delete job.target
   job.state='Searching'
   if(job.automatic)releaseGatherer(u)
  }
 }
 // Local duty fills vacant production spots. Direct orders and repairs take priority.
 function localShifts(workers,t){
  const rest=s.night||s.left<=recallLead(s)||s.recallWorkers||s.priority==='Emergency'
  const sites=s.build.filter(b=>b.hp&&b.harvest&&dist(b,home)<=9)
  const taken=new Set(workers.map(u=>cell(u.post?.x??u.x,u.post?.y??u.y)))
  for(const u of workers){
   if(u.job||u.hold||u.follow||u.fix||u.workSite||u.manualPost||u.resumeAt>t)continue
   if(rest&&dist(u,home)<=3&&s.night)u.hp=Math.min(u.max,u.hp+4)
   const shift=rest?'Resting':s.left>clockAt(s).daylight/40?'Morning shift':'Afternoon shift'
   if(u.routine===shift&&(rest||sites.some(b=>b.id===u.station)))continue
   const available=sites.filter(b=>workers.filter(v=>v.station===b.id||v.workSite===b.id).length<2)
   const site=!rest&&available[0]
   if(!site&&!rest){
    delete u.routine;delete u.station
    continue
   }
   const route=pathTo(u,site||home,taken)
   if(!route)continue
   u.routine=shift;u.station=site?.id
   u.path=route;u.marching=!!route.length
   u.post=route.at(-1)||{x:u.x,y:u.y}
   taken.add(cell(u.post.x,u.post.y))
  }
 }
 function dispatchRepairs(workers){
  const free=workers.filter(u=>(!u.job&&!u.marching||u.job?.automatic&&!(u.job.fleeUntil>s.tick))&&!u.fix&&!u.hold&&!u.follow&&!u.manualPost&&
   !(u.workSite&&s.build.some(b=>b.id===u.workSite&&b.hp)))
  if(!free.length)return
  const claimed=new Set(workers.map(u=>u.fix))
  const damaged=s.build.filter(b=>b.hp>0&&b.hp<b.max&&!claimed.has(b.id))
  if(!damaged.length)return
  // Keep first, then critical structures. Dispatch a single nearby worker per site.
  const priority=b=>b===home?0:b.hp<=b.max*.35?1:2
  damaged.sort((a,b)=>priority(a)-priority(b)||a.hp/a.max-b.hp/b.max)
  for(const site of damaged){
   if(!free.length)break
   free.sort((a,b)=>dist(a,site)-dist(b,site))
   for(const [index,u] of free.entries()){
    if(dist(u,site)>12)break
    const route=pathTo(u,site,new Set())
    if(!route||route.length>20)continue
    // Rounding to a cell can put the worker just outside hammer range.
    if(!route.length&&dist(u,site)>workRadius)route.push({x:Math.round(u.x),y:Math.round(u.y)})
    if(u.job?.automatic)releaseGatherer(u)
    u.returnPost=u.post||{x:u.x,y:u.y}
    u.fix=site.id;u.autoFix=true
    u.path=route;u.marching=!!route.length;u.post=route.at(-1)||{x:u.x,y:u.y}
    free.splice(index,1)
    break
   }
  }
 }
 function maintain(t){
  for(const shop of s.build){
   if(shop.kind!=='Workshop'||!shop.hp||shop.paused||t<shop.serviceAt||s.bag[0]<=woodReserve)continue
   let target
   for(const b of s.build){
    if(!b.hp||b===shop||b.hp>=b.max||dist(b,shop)>defenseRadius.Workshop)continue
    if(!target||b.hp/b.max<target.hp/target.max)target=b
   }
   if(!target)continue
   mend(target,t,true)
   shop.serviceAt=t+workshopDelay(shop)
   s.fx.push({x:shop.x,y:shop.y,X:target.x,Y:target.y,t:9,heal:true})
  }
 }
 // The marker stays fixed. Moving out or killing the gunner cancels damage.
 function advanceBattery(f,t,speed){
  const side=f.siege?s.beacon.side:s.raid.side
  const gate=raidPoint({side},raidSides[side].x?7:4)
  const target=obstacleAt(cell(gate.x,gate.y))||coverBetween(f,home)||home
  // A breached gate is no longer a firing position. Advance and wind up anew.
  if(dist(f,target)>keepSiegeRange){
   delete f.rockfall;delete f.marks
   const goal=acrossWater(f,target)?riverStep(f):target
   const x=f.x,y=f.y
   move(f,goal.x-f.x,goal.y-f.y,speed*.1)
   if(x===f.x&&y===f.y){
    const step=riverStep(f)
    move(f,step.x-f.x,step.y-f.y,speed*.1)
   }
   return
  }
  if(!f.rockfall){
   f.marks=[{x:target.x,y:target.y}]
   f.rockfall=t+40
   f.angle=Math.atan2(target.y-f.y,target.x-f.x)
  }else if(t>=f.rockfall){
   if(!dist(target,f.marks[0]))hit(f,target,80+f.battery*(f.siege?10:32),0,false)
   delete f.rockfall;delete f.marks
  }
 }
 // Staggered siege groups approach from outside the original fortress.
 // Each warning belongs to the raid so reconnects and saves retain its timing.
 // Enclosed tiles and the strip immediately behind an unfinished wall are off limits.
 function arrivalSpot(x,y,taken){
  exterior??=exposedTiles()
  const horizontal=Math.abs(x)>=Math.abs(y),sign=Math.sign(horizontal?x:y)||1
  const lateral=horizontal?y:x
  let start=Math.abs(horizontal?x:y)
  for(const b of s.build){
   if(!b.hp||Math.abs((horizontal?b.y:b.x)-lateral)>(b.kind==='Wall'||b.kind==='Gate'?7:3))continue
   const depth=(horizontal?b.x:b.y)*sign
   if(depth>edge-3||depth>start+12&&!['Wall','Gate'].includes(b.kind))continue
   start=Math.max(start,depth+3)
  }
  for(let depth=start;depth<=edge;depth++){
   const X=horizontal?sign*depth:lateral,Y=horizontal?lateral:sign*depth,k=cell(X,Y)
   if(exterior[routeIndex(k)]===2&&!blocks.has(k)&&!taken?.has(k))return {x:X,y:Y}
  }
 }
 function horde(elapsed){
  if(elapsed<hordeStart||(elapsed-hordeStart)%hordeGap)return
  const plan=nextHorde(s)
  if(!plan)return
  const {tier,sides,size}=plan
  const active=s.units.filter(u=>u.enemy&&u.hp&&(u.nightRaid||u.escort||u.siege)).length
  const count=Math.min(190-active,size)
  const taken=new Set(s.units.map(u=>cell(u.x,u.y)))
  const ranks=['shield','breaker','shield','raider','breaker','raider','mender','artillery','raider','breaker']
  for(let i=0;i<count;i++){
   const side=sides[i%sides.length],row=Math.floor(i/sides.length)
   const role=ranks[row%ranks.length],heavy=role==='shield'||role==='breaker'
   const point=raidPoint({side,offset:row%9-4},16+Math.floor(row/9))
   const spot=arrivalSpot(point.x,point.y,taken)
   if(!spot)continue
   taken.add(cell(spot.x,spot.y))
   const hp=(700+Math.min(18,s.day-20)*75+230*tier)*(heavy?2:1)
   const counter=role==='breaker'?'towers':role==='raider'?(row%2?'archers':'healers'):undefined
   s.units.push({...make(heavy?'Ogre':'Imp',spot.x,spot.y,hp),enemy:true,nightRaid:true,horde:true,
    role,counter,front:side,lane:rallyPoint({side})})
  }
 }
 function nightSiege(elapsed,night,t){
  const r=s.raid
  if(s.day<10||s.practice||s.guidedDefense||s.rules?.waves===0||s.rules?.patrols===0||!r.leader){
   if(r.push)delete r.push
   return
  }
  const n=partyCount(s),rank=Math.min(4,Math.floor(Math.log2(s.day/10)))
  // Night 20 opens a second front even solo. Cutting supplies still removes
  // the extra flank and one attacker from every column.
  const deep=s.day>=20
  const gap=deep?380:440
  const frontCount=wave=>{
   if(n>=6||deep&&wave>0&&!r.cleared)return 3
   if(n>=2||(deep||wave>0)&&!r.cleared)return 2
   return 1
  }
  if(elapsed>=120&&(elapsed-120)%gap===0&&night-elapsed>=410){
   const wave=(elapsed-120)/gap
   const side=(r.side+2+wave*3)%4
   const sides=[side,(side+2)%4,(side+1)%4].slice(0,frontCount(wave))
   r.push={at:t+120,sides,wave}
  }
  if(!r.push)return
  const limit=frontCount(r.push.wave)
  if(r.push.sides.length>limit)r.push.sides.length=limit
  if(t<r.push.at)return
  const fronts=r.push.sides
  delete r.push
  const size=Math.min(12,(deep?8:5)+Math.floor((n-1)/fronts.length)-(r.cleared?1:0))
  const roles=['shield','breaker','artillery','mender','breaker','shield','artillery','breaker','shield','mender','breaker','shield']
  const plan=!r.cleared&&r.counter&&!r.counter.stopped?r.counter.plan:null
  const ranks=counterPlans[plan]
  const taken=new Set(s.units.filter(u=>u.hp).map(u=>cell(u.x,u.y)))
  let room=180-s.units.filter(u=>u.enemy&&u.hp&&!peaceful(u)).length
  for(const side of fronts){
   const lane=rallyPoint({side})
   for(let i=0;i<size&&room>0;i++){
    const role=ranks?.[i]||roles[i],heavy=role==='breaker'||role==='shield'
    const offset=[0,-1,1,-2,2][i%5]
    const spread=role==='raider'?(i%2?6:-6):offset
    const point=raidPoint({side,offset:spread},(raidSides[side].x?15:13)+(heavy?0:2)+Math.floor(i/5))
    const spot=arrivalSpot(point.x,point.y,taken)
    if(!spot||Math.max(Math.abs(spot.x),Math.abs(spot.y))<11)continue
    const hp=siegeLifeMultiplier*((heavy?225:140)+8*threatLevel(s.day)+rank*8)
    const unit=make(heavy?'Ogre':'Imp',spot.x,spot.y,hp)
    if(ranks?.[i]){
     unit.counter=plan
     if(role==='forager')unit.farm=r.counter.farm
    }
    s.units.push({...unit,role,enemy:true,nightRaid:true,storm:true,...(deep&&i===6?{siegeMortar:true}:{}),lane,front:side})
    taken.add(cell(spot.x,spot.y));room--
   }
  }
 }
 function bombard(f,t,guards){
  if(s.guild?.silenceUntil>t){delete f.rockfall;delete f.marks;return false}
  if(f.rockfall){
   if(t>=f.rockfall){
    const mark=f.marks[0]
    for(const o of [...s.players,...guards,...s.build]){
     if(o.hp&&dist(mark,o)<1.6)hit(f,o,o.period&&f.siegeMortar?155:o.period||o.kind==='Tower'?85:o.kind==='Hero'?20:34,0,false)
    }
    delete f.rockfall;delete f.marks
    f.reload=t+(f.storm?40:65)
   }
   return true
  }
  if(f.reload>t)return true
  let aim
  if(f.counter==='crowd'){
   const line=guards.filter(g=>g.hp&&isSoldier(g)&&dist(f,g)<8)
   let best=1
   for(const u of line.slice(0,24)){
    let count=0
    for(const v of line)if(dist(u,v)<1.6)count++
    if(count>best){best=count;aim=u}
   }
  }else if(f.counter==='towers')aim=nearest(f,s.build.filter(b=>b.kind==='Tower'),8)
  const line=f.storm&&nearest(f,guards.filter(isSoldier),8)
  const hall=f.siegeMortar&&nearest(f,s.build.filter(b=>b.period&&!b.paused),8)
  const target=aim||hall||line||nearest(f,s.build.filter(b=>b.period||b.kind==='Tower'),8)||nearest(f,guards,8)||nearest(f,s.build.filter(b=>b!==home),7)||
   (dist(f,home)<=keepSiegeRange&&(coverBetween(f,home)||home))
  if(!target)return false
  f.marks=[{x:target.x,y:target.y}];f.rockfall=t+40;f.attack=t
  f.angle=Math.atan2(target.y-f.y,target.x-f.x)
  return true
 }
 function step(){
  if(!s.started||s.over)return
  const t=++s.tick,{phase,daylight,cycle,day}=clockAt(s)
  if(s.rules?.limit&&day>s.rules.limit){s.completed=s.over=true;return}
  s.day=day;s.night=phase>=daylight;s.left=Math.ceil(((s.night?cycle:daylight)-phase)/20)
  for(const u of s.units)if(u.base&&u.boss)updateWard(u)
  if(t%10===0)for(const u of s.players){
   const nearby=nearest(u,s.sanctuaries.filter(o=>!o.found),16)
   if(!nearby||dist(u,nearby)<=7)delete u.whisper
   else u.whisper=(8+Math.round(Math.atan2(nearby.y-u.y,nearby.x-u.x)*4/Math.PI))%8
  }
  for(const site of s.sanctuaries)ruinTick(site,t)
  if(!phase)for(const site of s.sanctuaries)if(site.cleared){
   if(site.type===0)transact(2,12)
   if(site.type===1)for(const b of s.build)if(b.hp)b.hp=Math.min(b.max,b.hp+Math.ceil(b.max*.05))
   if(site.type===2)for(const u of s.players)u.shards=(u.shards||0)+3
  }
  if(t%10===0&&s.rules?.boss!==0)for(const site of [...s.shrines,...s.lairs]){
   if(site.found)continue
   for(const p of s.players){
    if(!p.hp||p.offline||dist(p,site)>(site.lord?20:14))continue
    if(dist(p,site)<(site.lord?9:6)){
     site.found=true
     announce((site.lord?'Wild Lords':'Ancient shrine')+' · '+bosses[site.boss][0])
     break
    }
    const omen=site.index+(site.lord?4:0)
    if(p.omen!==omen){
     p.omen=omen
     note(p,site.lord?'Animal tracks nearby':'A hidden shrine hums nearby')
    }
   }
  }
  // The adult stays in the world when combat starts. Its family is scenery.
  if(s.rules?.boss!==0)for(const site of s.lairs){
   if(!site.found||site.active||site.cleared)continue
   const animal=s.units.find(u=>u.roaming&&u.shrine===site.index)||
    spawnBoss('Guardian',site.x,site.y,Math.round(5200+1500*siegeTier(s.day)),
     {legendary:true,lord:true,boss:site.boss,shrine:site.index,roaming:true})
   animal.resting=s.night
   animal.grazing=!s.night&&((t+site.index*93)%400<65)
   const phase=t*(site.index===3?.009:.021),r=s.night?.14:.76
   animal.x=site.x+r*Math.sin(phase)
   animal.y=site.y+.12+r*.43*Math.cos(2*phase)
  }
  if(s.calendarDay!==day)startDay()
  advanceEvent(t)
  if(s.ballot&&t>=s.ballot.end)settleVote()
  if(hasEvent(s,'fire')&&t>=s.worldEvent.next){
   const sites=s.build.filter(b=>b.hp&&b!==home)
   if(sites.length)pick(sites).burning=t+100
   s.worldEvent.next=t+300
  }
  if(t%20===0)for(const b of [...s.build])if(b.burning>=t)hit({enemy:true},b,8,0,false)
  if(!phase){
   const climate=weatherFor(s)
   if(climate.name==='Rain')transact(3,Math.max(0,Math.min(3,storageLimit(s,3)-s.bag[3])))
   announce(climate.season+' · '+climate.name+' · N for forecast')
  }
  if(s.research&&t>=s.research.end){
   const i=s.research.index
   dirty.add('studies')
   s.studies.push(i)
   if(ageOf(s)===3)for(const g of s.units.filter(isSoldier))adjustTroop(g)
   delete s.research
   announce(studies[i].name+' complete'+(s.studies.length%2===0?' · '+ages[ageOf(s)]+' Age':'')+(s.studies.length===3?' · Recall unlocked · X':''))
  }
  if(!phase&&s.studies.includes(1)){
   for(const b of s.build)if(b.kind==='Wall'||b.kind==='Gate')b.hp=Math.min(b.max,b.hp+60)
  }
  if(s.teamOrders?.length)s.teamOrders=s.teamOrders.filter(o=>o.end>t)
  if(!phase&&(s.players.length>1||s.defenseDay===day-1)){
   const defenseSilver=s.defenseDay===day-1?10:0
   if(defenseSilver){
    transact(2,defenseSilver)
    delete s.defenseDay
    announce('Joint defense · +10 silver')
   }
   s.lastShift={day:day-1,defenseSilver,rows:s.players.map(u=>({id:u.id,...u.contribution}))}
   for(const u of s.players)delete u.contribution
  }
  s.pings=s.pings.filter(o=>o.end>t)
  if(day%4===0&&phase===daylight-600&&s.rules?.waves!==0&&s.camps.some(c=>c.faction&&!peaceful(c)&&c.defenders))announce('Kingdom siege at nightfall')
  if(!phase&&!s.camps.some(c=>c.vault==null)&&!s.chests.some(c=>!c.relicCache)){expedition();announce('New camps have appeared')}
  if(!phase){
   if(s.raid.leader&&!s.raid.cleared){
    const survivor=s.units.find(u=>u.id===s.raid.leader)
    if(survivor)delete survivor.captain
    announce('Dawn · The banner escaped')
   }
   planRaid()
  }
  if(s.day>=10&&s.rules?.waves!==0&&phase===daylight-1100){provisionWar();recon()}
  if(s.rules?.waves!==0&&phase>=daylight-600&&phase<=daylight&&!s.raid.pattern)scoutRaid()
  if(t%100===0&&s.blessings?.gates&&s.blessings.rampart)for(const b of s.build){
   if(b.hp&&['Gate','Wall'].includes(b.kind))b.hp=Math.min(b.max,b.hp+8)
  }
  if(s.realm==='dragon'&&day%4===0&&phase===daylight&&s.rules?.boss!==0){
   if(s.bag[1]>=15){transact(1,-15);announce('Dragon tribute · −15 Gold')}
   else{
    const approach=pick(raidSides)
    spawnBoss('King',approach.x*edge,approach.y*edge,430+threatLevel(day)*80,{boss:'dragon',roar:t+100,powerAt:t+100})
    announce('Dragon incoming')
   }
  }
  if(!s.night&&s.raid.orders&&t%5===0)checkOrders(s.raid,false)
  if(s.rules?.waves!==0&&phase===daylight)launchRaid()
  const raid=s.raid
  if(s.night&&s.rules?.waves!==0)checkAmbush(raid,t)
  if(s.night&&raid.reserves&&raid.leader&&s.rules?.waves!==0&&t-raid.start>=reserveDelay){
   const lane=raid.flank||raid
   raid.sent=reserveSize(raid)
   delete raid.reserves
   // A surviving captain coordinates siege support. Killing the captain
   // cancels this detachment without suppressing paid faction troops.
   const siege=day>=10&&!raid.cleared&&!s.practice
   sendEscorts(lane,raid.sent,siege?['shield','artillery','breaker']:[])
   announce(raidSides[lane.side].name+' · '+raid.sent+' reinforcements'+(raid.cleared?' · Banner captured, force halved':''))
  }
  if(s.policyEnd)choosePolicy()
  if(s.journey)advanceJourney(t)
  if(beaconActive(s)&&t-s.beacon.start>=surgeTimes[s.beacon.wave])beaconWave()
  const boss=s.worldEvent?.key==='legend'?null:bossFor(s.day,s)
  if(s.rules?.boss!==0&&phase===daylight+360&&boss&&!s.units.some(u=>u.kind==='King'&&u.hp)){
   const side=pick(raidSides)
   const mod=s.day>100&&s.day%5===0?pick(bossMods):undefined
   spawnBoss('King',side.x*edge,side.y*edge,430+threatLevel(s.day)*80,{boss,mod,roar:t+100,powerAt:t+100})
   announce(bosses[boss][0])
  }
  for(let camp of s.camps){
   if(camp.vault!=null){
    if(!camp.defenders&&camp.room<3&&nearest(camp,s.players,4)&&hostileRoom(175)){
     camp.room++
     if(camp.crownRank&&s.crownHunt)s.crownHunt.room=camp.room
     const count=camp.room+1+(camp.crownRank?Math.min(8,2+camp.crownRank+partyCount(s)):0)
     const taken=new Set([cell(camp.x,camp.y)])
     for(let j=0;j<count;j++){
      if(camp.crownRank){
       const d=raidSides[j%4],post=freeSpot(camp.x+2*d.x,camp.y+2*d.y,taken)
       if(!post)continue
       taken.add(cell(post.x,post.y))
       const kind=j%3===0?'Archer':j%3===1?'Imp':'Ogre'
       const life=(200+100*camp.crownRank)*camp.room
       s.units.push({...make(kind,post.x,post.y,kind==='Ogre'?life*2:life),enemy:true,camp:camp.id,post})
       camp.defenders++
       continue
      }
      const post={x:camp.x+[2,-2,0,0][j],y:camp.y+[0,0,2,-2][j]}
      const elite=j===3
      s.units.push({...make(elite?'Ogre':'Imp',post.x,post.y,elite?320:50+12*camp.room),enemy:true,camp:camp.id,post})
      camp.defenders++
     }
     announce(regions[camp.vault].name+' vault · Chamber '+camp.room+'/3')
    }
    continue
   }
   camp.faction??=houses[camp.id%houses.length]
   camp.level??=1
   camp.growthDay??=day
   if(!camp.town?.some(b=>b.disabled&&b.kind==='Barracks')&&day>camp.growthDay&&camp.level<3&&camp.defenders&&hostileRoom(180)){
    camp.level++;camp.growthDay=day;camp.hp+=75;camp.max+=75
    const post=freeSpot(camp.x+2,camp.y+(camp.level===2?2:-2),new Set())||{x:camp.x,y:camp.y}
    s.units.push({...make('Ogre',post.x,post.y,135),enemy:true,allied:camp.allied,peace:camp.peace,faction:camp.faction,camp:camp.id,post})
    camp.defenders++
   }
   if(!s.practice){
    townWatch(camp,t)
    if(t%20===0||camp.buildDay!==day){
     civicWork(camp,day,t)
     develop(camp,day,phase,daylight)
     recruitGuard(camp,day)
     postWatch(camp,t)
    }
   }
   if(t%20===0||camp.dispatchDay!==day)kingdomTurn(camp,t,day)
  }
  wildlifeStep(t)
  maintain(t)
  const workers=villagers(s)
  // One shared keep queue, independent of connected hero count.
  const beds=villagerLimit(s)
  if(!home.hp||workers.length>=beds)delete s.nextVillager
  else{
   s.nextVillager??=t-1+villagerTicks
   if(t>=s.nextVillager){
    spawnVillager(workers.length)
    workers.push(s.units.at(-1))
    if(workers.length<beds)s.nextVillager=t+villagerTicks
    else delete s.nextVillager
    announce('A villager has arrived at the keep')
   }
  }
  if(t%20===0&&!s.guidedDefense){
   dispatchRepairs(workers)
   if(s.priority&&!s.practice)planWork(workers,t)
  }
  scheduleGatherers(workers,t)
  if(t%20===0)localShifts(workers,t)
  for(const u of workers){
   if(!u.fix)continue
   const site=s.build.find(b=>b.id===u.fix&&b.hp&&b.hp<b.max)
   if(!site||u.autoFix&&!u.marching&&dist(u,site)>workRadius){finishRepair(u);continue}
   if(dist(u,site)<=workRadius&&t>=(u.fixAt||0)){
    mend(site,t);u.fixAt=t+40
    if(site.hp===site.max)finishRepair(u)
   }
  }
  for(const b of s.build)if(b.harvest||b.gatherAt){
   b.helpers=Math.min(2,workers.filter(u=>!u.job&&!u.fix&&(!u.workSite||u.workSite===b.id)&&dist(u,b)<=workRadius).length)
   const key=b.harvest?'harvest':'gatherAt'
   if(b[key]>=t)b[key]-=workSpeed(b)-1
  }
  const levels=warehouseLevels(s)
  for(const m of s.mines){
   if(!m.guarded||!nearest(m,s.players,8)&&(t%10||!s.units.some(u=>u.conquest===m.id&&dist(u,m)<4)))continue
   m.guarded=false
   for(let i=0;i<(m.ore===4?4:2);i++){
    const post={x:m.x+(i%2?1:-1),y:m.y+(i<2?0:1)}
    exterior??=exposedTiles()
    if(exterior[routeIndex(cell(post.x,post.y))]!==2||s.build.some(b=>dist(post,b)<3))continue
    s.units.push({...make(i%2?'Imp':'Ogre',post.x,post.y,i%2?60:140),enemy:true,mineGuard:m.id,post})
   }
  }
  for(const b of s.build)if(b.kind==='Mine'){
   b.miners=workers.filter(u=>u.workSite===b.id&&!u.marching&&dist(u,b)<=workRadius).length
   if(!b.miners){b.extractAt++;continue}
   if(t<b.extractAt)continue
   b.stock??=[0,0]
   const gains=mineYield(b,b.miners,s).map((n,i)=>Math.min(n,Math.max(0,3*mineYield(b,undefined,s)[i]-b.stock[i])))
   gains.forEach((n,i)=>b.stock[i]+=n)
   dispatch(b)
   b.lastOre=gains;b.extractAt=t+600;b.yieldAt=t
  }
  freightStep(t)
  const fits=n=>harvestAmount(s,n,levels)>0
  const posts=s.build.filter(b=>b.kind==='Outpost')
  for(const b of posts)if(t>=b.gatherAt){
   const node=nearest(b,s.nodes.filter(n=>n.ready<=t&&dist(n,b)<=postRadius&&fits(n)),Infinity)
   if(node){
    b.lastYield=harvestNode(node,levels);transact(node.k,b.lastYield)
    b.yieldAt=t;b.lastGood=node.k
   }
   b.gatherAt=t+postInterval(b.lv)
  }
  if(posts.length&&t%20===0){
   for(const u of [...s.players,...s.units]){
    if(!u.enemy&&u.hp&&u.hp<u.max&&posts.some(b=>dist(u,b)<=postRadius)){
     u.hp=Math.min(u.max,u.hp+4)
    }
   }
  }
  for(const b of s.build)if(b.harvest&&b.harvest<=t){
   const k=b.kind==='Farm'?4:0
   const amount=Math.min(output(b,s),storageLimit(s,k,levels)-s.bag[k])
   if(amount<=0)continue
   b.remainder=production(b,s)%100
   transact(k,amount)
   b.lastYield=amount
   b.harvest=t+400
   b.yieldAt=t
  }
  rations(t)
  if(s.rules?.patrols!==0&&t%20===0){
   if(!gatheringDay(s))wilderness()
   else for(const p of s.players){p.danger=0;p.exposure=0}
  }
  s.fx=s.fx.filter(f=>--f.t)
  // The assault replaces the first twelve seconds of scattered night spawns.
  const elapsed=phase-daylight
  if(s.night){nightSiege(elapsed,cycle-daylight,t);horde(elapsed)}
  const grace=settling(s)
  const interval=grace?[0,300,200,125][day]:Math.max(30,85-threatLevel(s.day)*5)
  const opening=s.day<=8
  const spawn=s.night
   ?elapsed>=240&&elapsed%interval===0&&((opening&&!grace)||cycle-phase>160)
   :grace?day>1&&phase%600===420:phase%320===100
  if(s.rules?.patrols!==0&&spawn){
   // Fractional batches alternate sizes so a second hero increases pressure
   // without doubling it. Leave the last eight seconds for cleanup.
   const extraHero=s.day>=10 ? .7 : Math.max(.65,1-.07*Math.max(0,s.day-8))
   const ranks=extraRanks(day)
   const size=s.night?1+ranks+Math.max(Math.min(.25,Math.max(0,day-15)/300),veteranRamp(day))+extraHero*(partyCount(s)-1):1+Math.floor(ranks/2)
   const batch=s.night?Math.floor(elapsed/interval):0
   // A second attacker follows the same lane every fourth opening patrol.
   // Replace scattered patrols with small breach teams on a calendar cadence.
   // One shared team per wave, independent of buildings and player count.
   const breach=s.night&&!s.practice&&day>=10&&ranks<2&&batch%(day>=25?6:8)===0
   const paired=s.night&&openingBonus(s)>0&&batch%4===0
   const count=Math.floor((batch+1)*size)-Math.floor(batch*size)
   const room=160-s.units.filter(u=>u.enemy).length
   for(let i=0;i<Math.min(count,room);i++){
    let axis=random()<.5,a=random()<.5?-13:13,b=Math.floor(random()*17)-8
    // Later reinforcements approach in squads, alternating attack lanes.
    if(s.night&&ranks>=2){
     axis=batch%2===0
     a=(batch%4<2?1:-1)*16
     b=(batch%3-1)*4+i-Math.floor(count/2)
    }
    const pos=arrivalSpot(axis?a:b,axis?b:a)
    if(!pos)continue
    let kind=random()<.18?'Ogre':random()<.5?'Slime':'Imp'
    if(grace&&day===1&&kind==='Ogre')kind='Imp'
    if(s.night&&!grace&&(opening?elapsed%400===0:i===0&&elapsed%400<interval))kind='Flare'
    const zone=axis?(a>0?1:3):(a>0?2:0)
    const species=!s.night&&i===0&&random()<.55?[zone*2,zone*2+1,8+zone][Math.floor(random()*3)]:undefined
    if(species!=null)kind=[0,3,6].includes(species)?'Ogre':'Imp'
    const role=s.night&&ranks>=2?(i===1?'shield':i===2&&batch%3===0?'artillery':i===3?'breaker':i===4?'mender':undefined):undefined
    if(role)kind=role==='artillery'||role==='breaker'?'Ogre':'Imp'
    s.units.push({...make(kind,pos.x,pos.y,(kind=='Ogre'?115:50)+8*threatLevel(s.day)),enemy:true,species,role,nightRaid:s.night&&ranks>0||undefined})
    if(breach&&i===0){
     const formation=day>=15?['shield','breaker']:['shield']
     for(const [j,role] of formation.entries()){
      if(count+j>=room)break
      const offset=b+(b>0?-1:1)*(j+1),x=axis?a:offset,y=axis?offset:a
      const flank=arrivalSpot(x,y)
      if(!flank)continue
      const heavy=role==='breaker'
      s.units.push({...make(heavy?'Ogre':'Imp',flank.x,flank.y,(heavy?145:95)+8*threatLevel(day)),enemy:true,nightRaid:true,role})
     }
    }
    if(paired&&i===0&&count<room){
     const offset=b+(b>0?-1:1),x=axis?a:offset,y=axis?offset:a
     const flank=arrivalSpot(x,y)
     if(flank)s.units.push({...make('Imp',flank.x,flank.y,50+8*day),enemy:true})
    }
   }
  }
  for(const b of s.build)if(b.period&&b.owner&&!b.paused){
   if(s.units.filter(u=>u.source===b.id).length>=capacity(b)){b.next=t+boosted(b.period,-boon(s,"volunteers"));continue}
   if(t<b.next)continue
   const pos=freeSpot(b.x,b.y,new Set([...s.units,...s.players].map(u=>cell(u.x,u.y))))
   if(!pos)continue
   const bill=recruitCost(s,b)
   if(bill){
    if(s.bag[1]<bill[1]+recruitReserve(s)||s.bag[4]<bill[4]){b.next=t+20;continue}
    bill.forEach((n,i)=>transact(i,-n))
   }
   deployRecruit(b,pos)
   b.next=t+boosted(b.period,-boon(s,"volunteers"))
  }
  if(t>=s.nextCaravan&&!s.cart&&!s.night&&!beaconActive(s)&&!s.practice){
   if(phase>daylight*2/3)scheduleCaravan(1)
   else if(!arriveCaravan())s.nextCaravan=t+200
  }
  advanceCaravan()
  const tier=invasionTier(day),regular=Math.max(tier,veteranRamp(day))
  for(const u of s.units)if(u.enemy&&(regular||u.invasionTier))veteranEnemy(u,u.storm||u.battery?tier:regular)
  for(const u of s.units)if(u.ice){
   u.ice=u.ice.filter(o=>o.end>t)
   if(!u.ice.length)delete u.ice
   else for(const hero of s.players)if(hero.hp&&!hero.offline&&u.ice.some(o=>dist(o,hero)<.67)){
    hero.chilled=Math.max(hero.chilled||0,t+8)
    const {x,y}=hero.input
    if(x||y)hero.glide={x:Math.sign(+x||0),y:Math.sign(+y||0),end:t+5}
   }
  }
  let foes=[...s.units.filter(u=>u.enemy&&!peaceful(u)),...s.camps.filter(c=>!peaceful(c)&&!c.defenders&&(c.vault==null||c.room===3))],guards=s.units.filter(u=>!u.enemy)
  let force=0,march=0
  const forts=[]
  for(const b of s.build){
   if(!b.hp||b.paused)continue
   if(hireRoles[b.kind]&&(b.recruitAt??=t+400)<=t){
    const owner=s.players.find(p=>p.id===b.builder&&!p.offline)||s.players.find(p=>!p.offline)
    if(!owner||!trainSpecialist(b,owner,true))b.recruitAt=t+40
   }
   if(b.kind==='Academy'){
    if(b.Force)force=Math.max(force,civicValue(b))
    if(b.March)march=Math.max(march,civicValue(b))
   }
   if(b.kind==='Citadel')forts.push(b)
   if(b.arrival<=t&&(s.empireTrial||s.bag[1]+b.cargo<=storageLimit(s,1,levels))){
    transact(1,b.cargo);announce('+'+b.cargo+' Gold');delete b.arrival;delete b.cargo
   }
   if(b.bounty<=s.cleared&&(s.empireTrial||s.bag[2]+15<=storageLimit(s,2,levels))){
    transact(2,15);delete b.bounty;announce('+15 Silver')
   }
   if(!(b.serviceAt<=t))continue
   if(b.kind==='War Bastion'){
    const targets=foes.filter(u=>u.hp&&u.kind!=='Camp'&&dist(b,u)<=8)
     .sort((a,c)=>dist(b,a)-dist(b,c)).slice(0,4)
    b.serviceAt=t+(targets.length?60:5)
    for(const u of targets){
     hit(b,u,civicValue(b),0,false)
     s.fx.push({x:b.x,y:b.y,X:u.x,Y:u.y,t:8,style:'arrow'})
    }
   }else if(b.kind==='Royal Mint'){
    b.serviceAt=t+400
    const farms=s.build.filter(o=>o.hp&&o.kind==='Farm'&&dist(o,b)<=5).length
    const income=Math.min(4,farms)*civicValue(b)
    const amount=Math.min(income,storageLimit(s,2,levels)-s.bag[2])
    if(amount>0){transact(2,amount);b.pulse=t}
   }else if(b.kind==='Astral Spire'){
    b.serviceAt=t+160
    for(const u of s.players)if(u.hp&&!u.offline&&u.skillAt>t&&dist(b,u)<=6){
     u.skillAt=Math.max(t,u.skillAt-civicValue(b)*20)
     s.fx.push({x:b.x,y:b.y,X:u.x,Y:u.y,t:10,style:'lightning'})
    }
   }else if(b.kind==='Citadel'){
    const target=nearest(b,foes.filter(u=>u.hp),8)
    b.serviceAt=t+(target?40:5)
    if(target){
     hit(b,target,serviceValue(b,s),0,false)
     s.fx.push({x:b.x,y:b.y,X:target.x,Y:target.y,t:7,style:'arrow'})
    }
   }
   if(b.kind==='Well'){
    const amount=Math.min(serviceValue(b,s),storageLimit(s,3,levels)-s.bag[3])
    if(amount>0){transact(3,amount);b.serviceAt=t+400;b.pulse=t}
   }else if(b.kind==='Infirmary'){
    b.serviceAt=t+10
    if(!s.bag[3])continue
    const patients=[...s.players,...guards.filter(isSoldier)].filter(u=>u.hp&&!u.offline&&u.hp<u.max&&!(u.woundedUntil>t)&&dist(u,b)<=5)
    if(!patients.length)continue
    transact(3,-1);b.serviceAt=t+100
    for(const u of patients.sort((a,b)=>a.hp/a.max-b.hp/b.max).slice(0,s.blessings?.grace&&s.blessings.medicine?6:3)){
     u.hp=Math.min(u.max,u.hp+serviceValue(b,s))
     s.fx.push({x:b.x,y:b.y,X:u.x,Y:u.y,t:10,heal:true})
    }
   }else if(b.kind==='Ballista'){
    b.serviceAt=t+5
    const heavy=foes.filter(u=>u.hp&&(u.boss||u.beast||u.captain||u.kind==='Ogre'||u.role==='artillery')&&dist(u,b)>=3&&dist(u,b)<=9)
    const target=heavy.find(u=>u.role==='artillery')||nearest(b,heavy,9.01)
    if(target){
     b.serviceAt=t+80
     b.angle=Math.atan2(target.y-b.y,target.x-b.x)
     hit(b,target,serviceValue(b,s),0,false)
     s.fx.push({x:b.x,y:b.y,X:target.x,Y:target.y,t:7,style:'arrow'})
    }
   }
  }
  for(let p of s.players){
   if(p.offline)continue
   // A wall can finish around a stationary visitor, including on save restore.
   const px=Math.round(p.x),py=Math.round(p.y)
   if(barrier(p,px,py)){
    const spot=freeSpot(px,py,new Set(s.camps.flatMap(c=>ramparts(s,c).filter(b=>closedRampart(c,b)).map(b=>cell(b.x,b.y)))))
    if(spot)Object.assign(p,spot)
   }
   if(p.recalling)recall(p,t)
   if(!p.hp){delete p.approach;p.repair=null;p.harvest=null;p.gather=null;if(t>=p.back){Object.assign(p,{hp:p.max,x:0,y:2});delete p.back}continue}
   let orderedTarget
   let i=p.input;p.cd--;p.work=''
   const walkSpeed=.116*(p.chilled>t?.55:1)*(1+.08*p.talents[0]+(p.relic===0 ? .12 : 0))*trailSpeed(p)
   if(p.approach&&(i.x||i.y||i.fire||i.e||i.r))delete p.approach
   if(p.dash?.end>=t)move(p,p.dash.x,p.dash.y,.42)
   else if(p.glide?.end>t&&!i.x&&!i.y)move(p,p.glide.x,p.glide.y,.016*(p.glide.end-t))
   else if(p.approach)orderedTarget=advanceOrder(p,walkSpeed,foes)
   else move(p,Math.sign(+i.x||0),Math.sign(+i.y||0),walkSpeed)
   if(t%60===0&&p.hp<p.max)p.hp+=Math.min(p.max-p.hp,heroRegen(p,s))
   const node=skillActive(p,t)?activeNode(p,s,0):undefined
   const pulse=skillActive(p,t)&&(p.skillEnd-t)%20===19
   if(pulse&&p.profession>=4){
    const role=p.profession,rank=mastery(p),evolved=heroRank(p,s)>=10?1:0
    const within=o=>o.hp&&dist(p,o)<=abilityRange(p)
    if(role===4||role===7){
     const group=foes.filter(o=>o.kind!=='Camp'&&within(o)).sort((a,b)=>dist(p,a)-dist(p,b))
     for(const o of group.slice(0,role===4?8:2+evolved+(node==="pack"?1:0))){
      const before=o.hp
      hit(p,o,pulseGrowth(p,s)+(role===4?20+rank*5+evolved*8:24+rank*4),0,false)
      if(node==='leech'&&o.hp<before)p.hp=Math.min(p.max,p.hp+2)
      s.fx.push({x:p.x,y:p.y,X:o.x,Y:o.y,t:7,style:role===4?'cut':'soulBolt'})
     }
    }
    if(role===6||role===8){
     const group=(role===8?s.build:[...s.players,...guards]).filter(o=>!o.offline&&within(o)&&o.hp<o.max)
     group.sort((a,b)=>a.hp/a.max-b.hp/b.max)
     for(const o of group.slice(0,(role===8?3:1)+evolved+(node==="patient"?1:0))){
      o.hp=Math.min(o.max,o.hp+(node==="pulse"?12:0)+pulseGrowth(p,s)+(role===8?25+6*rank:35+8*rank))
      s.fx.push({x:p.x,y:p.y,X:o.x,Y:o.y,t:9,heal:true,style:heroSupport[role]})
     }
    }
   }
   if(p.profession===3&&pulse){
    let from=p
    const struck=new Set()
    for(let jump=0;jump<(heroRank(p,s)>=10?4:3)+(node==="chain"?2:0);jump++){
     const target=nearest(from,foes.filter(u=>u.kind!=='Camp'&&!struck.has(u)),(jump?3:abilityRange(p))+.0001)
     if(!target)break
     struck.add(target)
     s.fx.push({x:from.x,y:from.y,X:target.x,Y:target.y,t:8,style:'lightning'})
     hit(p,target,18+(node==="pulse"?12:0)+pulseGrowth(p,s)+4*mastery(p),0,false)
     from=target
    }
   }
   if(p.profession===2&&pulse){
    for(const ally of [...s.players,...guards]){
     if(!ally.hp||ally.hp>=ally.max||dist(p,ally)>abilityRange(p))continue
     ally.hp=Math.min(ally.max,ally.hp+8+(node==="pulse"?12:0)+pulseGrowth(p,s)+3*mastery(p)+(heroRank(p,s)>=10?4:0))
     s.fx.push({x:p.x,y:p.y,X:ally.x,Y:ally.y,t:6,heal:true,style:heroSupport[2]})
    }
   }
   if(i.x||i.y||i.fire||i.e)p.repair=null
   if(i.x)p.face=Math.sign(i.x)
   if(i.x||i.y)p.heading=i.x?{x:p.face,y:0}:{x:0,y:Math.sign(i.y)}
   if(t%20==0&&dist(p,home)<3)p.hp=Math.min(p.max,p.hp+6)
   // Idle auto mode uses the normal harvest timer, never the chest interaction.
   const clicked=p.harvest&&s.nodes.find(n=>n.x===p.harvest.x&&n.y===p.harvest.y&&n.ready<=t&&dist(n,p)<1.5)
   if(p.harvest&&(!clicked||!fits(clicked)||i.x||i.y)){
    if(clicked&&!fits(clicked))note(p,goods[clicked.k]+' storage full')
    p.harvest=null
   }
   const safeGather=gatheringDay(s)&&dist(p,home)<=12
   const idle=p.auto&&!p.approach&&!p.harvest&&!i.e&&!i.x&&!i.y&&!i.fire&&!p.swing&&!i.r&&!p.repair&&!p.recalling&&
    !(p.dash?.end>=t)&&(safeGather||!nearest(p,foes,6.01))
   const nearby=idle||i.e?s.nodes.filter(n=>n.ready<=t&&Math.abs(n.x-p.x)<1.5&&dist(n,p)<1.5):[]
   const resource=p.harvest?clicked:nearest(p,nearby.filter(fits),1.5)
   const fishing=i.e&&!resource&&!i.x&&!i.y&&!(p.dash?.end>=t)&&onShore(s,p)
   const drinking=idle&&!resource&&onShore(s,p)&&s.bag[3]<storageLimit(s,3)
   if(!resource&&!i.e&&!drinking)p.gather=null
   if(i.e||resource||drinking){
    const treasure=i.e&&nearest(p,s.treasures.filter(o=>!o.looted),1.6)
    if(treasure){
     treasure.looted=true;p.gather=null
     const lead=s.sanctuaries.find(o=>!o.found&&!s.rumors?.some(r=>r.type===o.type))
     if(lead)p.clueUntil=s.tick+160
     if(lead)(s.rumors??=[]).push({type:lead.type,side:lead.side,range:Math.round(Math.max(Math.abs(lead.x),Math.abs(lead.y))/10)*10})
     const region=regions[treasure.region]
     collect(p,region.loot.slice());awardXP(30)
     announce(region.name+' treasure · +30 XP · '+s.treasures.filter(o=>o.looted).length+'/4 found')
     continue
    }
    let chest=i.e&&nearest(p,s.chests,1.6)
    if(chest){
     p.gather=null
     s.chests.splice(s.chests.indexOf(chest),1)
     if(chest.relicCache){
      awardXP(100);collect(p,[40,60,25,10,10])
      s.materials??=[0,0,0]
      s.materials=s.materials.map(n=>n+3)
      if(chest.crownRank){
       for(const hero of s.players)if(!hero.offline)dropLoot(hero,4)
       delete s.crownHunt
       s.crownDay=s.day;s.crownWins=(s.crownWins||0)+1
       announce('Crown vault cleared · Heirlooms recovered')
       continue
      }
      announce('Vault relics · +100 XP · +3 of each forge material')
      continue
     }
     s.caches++;awardXP(25,p);dropLoot(p)
     collect(p,[30,20,5,6,5])
     announce('Team cache recovered')
     continue
    }
    if(fishing||drinking){
     const k=fishing?4:3,cap=storageLimit(s,k)
     if(s.bag[k]>=cap){p.gather=null;p.work=goods[k]+' storage full';continue}
     const key=cell(p.x,p.y)
     if(p.gather?.key!==key||p.gather.k!==k)p.gather={key,k,ticks:0,automatic:!!drinking}
     p.work=fishing?'Fishing':'Filling water'
     if(++p.gather.ticks>=gatherTime(s)){
      collect(p,goods.map((_,i)=>i===k?Math.min(fishing?1:2,cap-s.bag[k]):0))
      p.gather=null
     }
     continue
    }
    const n=resource||nearest(p,nearby,1.5)
    if(!n||i.x||i.y||p.dash?.end>=t){
     p.gather=null
     if(n)p.work='Stand still to gather'
     else if(!p.pickups?.some(o=>o.end>t))note(p,'Move near a resource')
    }else if(!fits(n)){
     p.gather=null
     note(p,goods[n.k]+' storage full · Try another resource')
    }else{
     if(p.msg?.includes(' storage full'))p.until=0
     const key=cell(n.x,n.y)
     if(p.gather?.key!==key)p.gather={key,k:n.k,ticks:0}
     p.gather.automatic=idle
     p.gather.ticks++
     p.work=(idle?'Auto gathering ':'Gathering ')+goods[n.k]
     if(p.gather.ticks>=gatherTime(s)){
      p.harvest=null
      const amount=harvestNode(n,levels)
      creditHero(p,'resources',amount)
      collect(p,goods.map((_,k)=>k===n.k?amount:0))
      p.gather=null;p.work=''
     }
    }
   }else if(i.r&&fallenNear(s,p,2)){
    p.repair=null
    p.work='Rescuing'
   }else if(i.r||p.repair){
    let b=i.r&&s.cart?.hp&&s.cart.hp<s.cart.max&&dist(p,s.cart)<=2?s.cart:nearest(p,s.build.filter(b=>b.hp<b.max&&(!p.repair||b.id==p.repair)),2.01)
    if(!b)p.repair=null
    if(b){p.work='Repairing';if(t%8==0&&t-(p.hurt||-20)>10)creditHero(p,'repairs',mend(b,t))}
    else note(p,'No damage nearby')
   }else if(orderedTarget||i.fire||p.auto&&!p.approach?.attack||p.swing){
    const quick=(p.profession===1||p.profession===5)&&skillActive(p,t)
    const range=heroReach(p,t),manual=i.fire||p.swing
    let b=orderedTarget||nearest(p,foes,range)
    if(p.cd<=0){
     if(manual){
      const animals=s.rules?.boss===0?[]:s.units.filter(u=>u.roaming)
      const clicked=p.swingTarget!=null&&s.units.find(u=>u.lord&&u.id===p.swingTarget&&u.hp)
      delete p.swingTarget
      if(clicked){
       b=dist(p,clicked)<range?clicked:null
       if(!b)note(p,'Move closer or press F for a ranged attack')
      }else{
       const choices=animals.length?foes.concat(animals):foes
       b=nearest({x:i.x1,y:i.y1},choices.filter(f=>dist(p,f)<range),1.4)||nearest(p,choices,range)
      }
     }
     if(b?.roaming)engageLord(b,t,foes)
     p.swing=false
     const wall=(!b||manual)&&wallTarget(p,range,i)
     if(wall&&(!b||wall.aimed))breach(p,wall,heroPower(p,s),p.gun?9:6)
     else if(b)hit(p,b,heroPower(p,s)+(quick&&p.profession===5&&b.hp<b.max*(node==="finish"?.75:.5)?18+6*mastery(p)+(heroRank(p,s)>=10?10:0):0),quick?(p.gun?5:3)-(node==="haste"?1:0):(p.gun?9:6))
     else if(manual){
      p.cd=5;p.attack=t;p.angle=Math.atan2(i.y1-p.y,i.x1-p.x)||0
      s.fx.push({x:p.x,y:p.y,X:p.x+range*Math.cos(p.angle),Y:p.y+range*Math.sin(p.angle),t:7,style:heroStyle(p)})
     }
    }
   }
  }
  for(const b of s.build)if(b.kind==='Snare'&&b.hp&&!(b.readyAt>t)){
   const close=foes.filter(u=>u.hp&&u.kind!=='Camp'&&u.kind!=='Flare'&&u.faction!=='wing'&&u.boss!=='dragon'&&dist(b,u)<=defenseRadius.Snare)
   if(!close.some(u=>dist(b,u)<=.9))continue
   b.triggered=t;b.readyAt=t+160
   for(const u of close){
    u.slow=Math.max(u.slow||0,t+60)
    hit({...b,cd:0},u,snareDamage(b),1)
   }
  }
  for(let b of s.build)if(b.kind=='Frost'&&--b.cd<=0){
   let targets=foes.filter(u=>u.kind!='Camp'&&u.hp&&dist(b,u)<4)
   if(targets.length){
    b.cd=45;b.pulse=t
    for(let u of targets){u.slow=Math.max(u.slow||0,t+34);hit({...b,cd:0},u,7*b.lv,1)}
   }
  }
  for(const f of foes)if(f.hp&&f.ignited>=t&&t%20===0)hit({kind:'Tower'},f,12,0,false)
  const priorityTargets=foes.filter(towerPriority)
  for(let b of s.build)if(b.kind=='Tower'){
   if(--b.cd>0)continue
   const range=towerRange(s,b),priority=nearest(b,priorityTargets,range),f=priority||nearest(b,foes,range)
   if(f){
    const damage=towerDamage(b)*(priority?3:1),delay=towerDelay(b)
    const critical=b.pathType==='Marksman'&&random()<.3
    // Batteries punish tightly packed ranks. Only the supplemental horde
    // is vulnerable, so this cannot melt champions or regular bosses.
    const volley=f.horde&&b.lv>=3?(b.lv>=5 ? .48 : .30):0
    hit(b,f,(critical?damage*2:damage)+f.max*volley,delay)
    if(volley)for(const other of foes){
     if(other!==f&&other.horde&&dist(f,other)<=2)hit(b,other,other.max*volley/2,0,false)
    }
    if(b.pathType==='Fire'||b.pathType==='Ice'||b.pathType==='Cannon'){
     for(const other of foes)if(dist(other,f)<=1.8){
      if(b.pathType==='Ice')other.slow=Math.max(other.slow||0,t+40)
      else{
       if(b.pathType==='Fire')other.ignited=t+60
       if(other!==f)hit(b,other,damage/2,0,false)
      }
     }
    }
    if(b.pathType==='Lightning'){
     const struck=new Set([f])
     let from=f
     for(let i=0;i<2;i++){
      const next=nearest(from,foes.filter(o=>o.hp&&!struck.has(o)),3.01)
      if(!next)break
      hit(b,next,damage/2,0,false)
      s.fx.push({x:from.x,y:from.y,X:next.x,Y:next.y,t:7,style:'lightning'})
      struck.add(next);from=next
     }
    }
    if(b.plan==='Ember Tower'){
     for(const other of foes)if(other!==f&&other.hp&&dist(other,f)<=1.6)hit(b,other,7*b.lv,0,false)
     s.fx.push({x:f.x,y:f.y,X:f.x,Y:f.y,t:8,style:'smash'})
    }
    if(b.plan==='Twin Tower'){
     const second=nearest(b,foes.filter(o=>o!==f),range)
     if(second)hit({...b,cd:0},second,towerDamage(b)*(towerPriority(second)?3:1),delay)
    }
   }
  }
  const escorts=new Map()
  for(const g of guards)if(g.follow&&isSoldier(g)){
   const id=g.guide??g.owner
   if(!escorts.has(id))escorts.set(id,[])
   escorts.get(id).push(g)
  }
  // Resolve blocked and rounded slots in formation order, before moving anyone.
  const slots=new Map()
  for(const [guide,squad] of escorts){
   const hero=s.players.find(p=>p.id===guide)
   if(!hero?.hp||!hero.formation)continue
   const taken=new Set([cell(hero.x,hero.y)])
   squad.sort((a,b)=>formationDepth(a)-formationDepth(b))
   squad.forEach((unit,i)=>{
    const slot=formationSlot(hero,i,squad.length,edge)
    const point=freeSpot(slot.x,slot.y,taken)
    if(point){taken.add(cell(point.x,point.y));slots.set(unit,point)}
   })
  }
  for(let g of guards){
   if(g.heldUntil>t)continue
   if(g.heldUntil){delete g.lift;delete g.heldUntil}
   let p=s.players.find(p=>p.id===(g.guide??g.owner)),ranged=g.kind=='Archer'
   g.cd--
   if(isSoldier(g)&&g.hp<g.max&&t%20===0&&(dist(g,home)<=3||forts.some(b=>dist(g,b)<=3)))g.hp=Math.min(g.max,g.hp+5)
   if(g.chilled>t&&t%2)continue
   if(g.depart>t)continue
   if(g.aid&&!g.arrived&&dist(g,g.post)<1.5){
    g.arrived=true
    if(g.kind==='Guard')announce(courts[g.banner].name+' · Allied troops at the gate')
   }
   if(g.hold)continue
   g.post??={x:g.x,y:g.y}
   let anchor=g.convoy?s.freight.find(w=>w.id===g.convoy)||g.post:g.follow&&p?.hp?p:g.post
   if(anchor===p&&p.formation&&isSoldier(g)){
    anchor=slots.get(g)||p
   }
   const role=specialties[g.specialty],type=g.specialty
   const power=troopPower(g)*(1+force/100)*(ageOf(s)===3?1.2:1)*unitBonus(s,g)*s.strength/100*(g.kit==='Force'?1.2:1)
   const healer=g.kind==='Healer'&&type!=='Mage'
   const reach=role?.reach??(g.company==='Legion Hall'?2:g.company==='Hawkeye Lodge'?7:healer?4:ranged?5:1.3)
   const structure=o=>o.kind==='Camp'||o.bastion
   const siege=type==='Catapult'
   const candidates=g.aid?foes.filter(o=>o.kind!=='Camp'&&!o.bastion):isVillager(g)?[]:healer?[...s.players,...guards].filter(o=>o.hp>0&&o.hp<o.max&&!(o.woundedUntil>t)):
    siege?foes.filter(o=>o.kind!=='Flare'&&o.faction!=='wing'&&o.boss!=='dragon'):foes
   let inReach=nearest(g,candidates,reach)
   if(healer){
    for(const ally of candidates)if(dist(g,ally)<reach&&(!inReach||ally.hp/ally.max<inReach.hp/inReach.max))inReach=ally
   }else if(siege)inReach=nearest(g,candidates.filter(structure),reach)||inReach
   else if(type==='Cavalry')inReach=nearest(g,candidates.filter(o=>o.intercept||o.raider||o.role==='mender'),reach)||inReach
   // Siege orders stay active while the garrison protects the objective.
   const objective=g.assault&&assaultTarget(g.assault,foes)
   if(g.assault&&!objective){
    delete g.assault;g.post={x:g.x,y:g.y};g.path=[];anchor=g.post
   }
   const focus=objective&&!healer&&(objective.defenders?
    nearest(g,candidates.filter(o=>o.camp===objective.id),Infinity):objective)
   // A ranged ambush can originate beyond the normal six-tile patrol.
   const alert=threats.get(g)
   let response
   if(alert){
    const enemy=alert.attacker
    if(alert.until<=t||!enemy.hp||!candidates.includes(enemy)||healer||focus||dist(anchor,enemy)>13)threats.delete(g)
    else if(!g.marching){
     response=enemy
     if(dist(g,enemy)<reach)inReach=enemy
    }
   }
   if(focus){
    inReach=dist(g,focus)<reach?focus:null
    if(inReach?.roaming&&g.cd<=0)engageLord(inReach,t,foes)
   }
   if(type==='Engineer'&&!focus&&!response&&!g.marching&&g.cd<=0&&s.bag[0]>woodReserve){
    const site=nearest(g,s.build.filter(o=>o.hp&&o.hp<o.max),4.01)
    if(site){
     mend(site,t,true);g.cd=40;g.attack=t;g.angle=Math.atan2(site.y-g.y,site.x-g.x)
     s.fx.push({x:g.x,y:g.y,X:site.x,Y:site.y,t:8,heal:true})
     supportExperience(g)
    }
   }
   // Hold only the opening volley, and never wait under close attack.
   if(g.volleyAt&&t>=g.volleyAt)delete g.volleyAt
   if(inReach&&g.cd<=0&&(!g.volleyAt||response||dist(g,inReach)<2)){
    if(healer){
     inReach.hp=Math.min(inReach.max,inReach.hp+boosted((role?.heal??18)*power,boon(s,'grace')));g.cd=role?.delay??32
     g.attack=t;g.angle=Math.atan2(inReach.y-g.y,inReach.x-g.x)
     s.fx.push({x:g.x,y:g.y,X:inReach.x,Y:inReach.y,t:5,heal:true})
     supportExperience(g)
    }else{
     const base=Math.round((role?.damage??(ranged?14:19))*power)
     const charge=type==='Cavalry'&&g.ride>=(s.blessings?.marching&&s.blessings.lance?2:4)
     hit(g,inReach,base*(siege&&structure(inReach)?3:charge?2*(1+boon(s,'lance')/100):1),role?.delay??(ranged?16:10))
     if(ranged&&s.blessings?.bows&&s.blessings.fireTips){
      g.fireCount=((g.fireCount||0)+1)%3
      if(!g.fireCount)inReach.ignited=t+60
     }
     if(!type&&g.company==='Legion Hall'&&inReach.role==='breaker')inReach.slow=Math.max(inReach.slow||0,t+30)
     if(!type&&g.company==='Hawkeye Lodge'&&inReach.faction==='wing')hit(g,inReach,base,0,false)
     if(!type&&g.company==='Veteran Hall'){
      const second=nearest(g,candidates.filter(o=>o!==inReach&&!structure(o)&&dist(o,inReach)<1.6),1.6)
      if(second)hit(g,second,Math.round(base*.5),0,false)
     }
     if(type==='Cavalry')g.ride=0
     if(type==='Spearman')inReach.slow=Math.max(inReach.slow||0,t+20)
     if(siege||type==='Mage'){
      for(const other of candidates)if(other!==inReach&&other.hp&&dist(other,inReach)<=2)
       hit(g,other,Math.ceil(base*.6),0,false)
      s.fx.push({x:inReach.x,y:inReach.y,X:inReach.x,Y:inReach.y,t:9,style:siege?'smash':'splash'})
     }
    }
   }
   // Complete explicit moves, then intercept threats near the assigned post.
   if(!g.marching){
    const regroup=!response&&(g.follow||g.convoy)&&dist(g,anchor)>5
    if(inReach&&!regroup){g.path=[];continue}
    const target=focus||response||!regroup&&nearest(g,candidates.filter(o=>dist(o,anchor)<=6),6)
    const dest=target||anchor
    if(!target&&dist(g,anchor)<(anchor===p?1.25:g.follow?.1:.65)){g.path=[];continue}
    const key=cell(dest.x,dest.y)
    // A pursuit target steps to a new cell almost every tick. Keep the
    // current path until its end is no longer beside the target.
    const end=g.path?.at(-1)
    if(!end||dist(end,dest)>=(response||focus?reach:1.25)){
     if(g.unreachable===key&&g.retry>t)continue
     g.path=response||focus?pathTo(g,dest,null,reach):pathTo(g,dest);g.goal=key
     if(focus&&g.path?.length===0)g.path.push({x:Math.round(g.x),y:Math.round(g.y)})
     g.path??=[]
     if(!g.path.length||target&&!focus&&g.path.length>(response?30:9)){
      g.path=[];g.unreachable=key;g.retry=t+10;continue
     }
     g.unreachable=null
    }
   }
   if(g.path?.length){
    let n=g.path[0]
    const obstacle=barrier(g,n.x,n.y)
    if(!pass(n.x,n.y)||obstacle&&(peaceful(obstacle.c)||healer||isVillager(g))){
     g.path=pathTo(g,g.path.at(-1))
     if(!g.path.length)g.marching=false
     continue
    }
    const speed=isVillager(g) ? .105*(1+boon(s,'labor')/100) : .128*(1+(march+boon(s,'marching'))/100)*s.strength/100*trailSpeed(g)*(role?.speed||1)*(wounded(g) ? .8 : 1)
    const x0=g.x,y0=g.y
    if(!obstacle&&dist(g,n)<=speed){g.x=n.x;g.y=n.y;g.path.shift();if(!g.path.length)g.marching=false}
    else move(g,n.x-g.x,n.y-g.y,speed)
    if(type==='Cavalry')g.ride=Math.min(4,(g.ride||0)+Math.hypot(g.x-x0,g.y-y0))
   }
  }
  // Construction and bridge changes invalidate immediately. Refresh HP
  // costs on each room's own four-second schedule only if they changed.
  if(routes&&t%80===routePhase){
   for(const [key,b] of blocks)if(penalties[routeIndex(key)]!==blockCost(b)){
    routeDirty=true;break
   }
  }
  if(network&&routes&&(routeJob||routeDirty))advanceRoutes(16384)
  const attackBonus=Math.min(15,threatLevel(s.day))
  for(const u of s.units)if(!u.roaming&&peaceful(u)&&u.hp)allyStep(u,foes)
  const commander=foes.find(f=>f.captain)
  for(let f of foes){
   if(!f.hp||f.kind=='Camp'||f.frozenUntil>t&&!f.motion&&!f.eggUntil)continue
   if(f.fallBack>t){
    move(f,f.x,f.y,.065)
    continue
   }
   if(f.lord&&wildMotion(f,t,guards))continue
   if(!f.lord&&f.kind==='King'&&s.day>=10&&siegeBarrage(f,t,guards))continue
   if((f.lord||bossPatterns[f.boss])&&patternAttack(f,t,guards))continue
   if(f.journeyId&&f.post){
    const goal=dist(f,f.post)>9?f.post:nearest(f,s.players,8)||nearest(f,guards,6)||f.post
    f.cd--
    if(goal.hp&&dist(f,goal)<1.1)hit(f,goal,12+attackBonus,24)
    else move(f,goal.x-f.x,goal.y-f.y,Math.min(.07,dist(f,goal)))
    continue
   }
   if(f.role==='supply'){advanceWagon(f,t);continue}
   if(f.role==='scout'){observe(f,t,guards);continue}
   if(f.role==='artillery'&&bombard(f,t,guards))continue
   if(f.war){warStep(f);continue}
   if(f.species!=null&&wildAttack(f,t,guards))continue
   let speed=(f.slow>t?.42:1)*(f.storm?1.48:1)*(1+.045*Math.min(6,f.invasionTier||0))
   if(s.night&&s.raid.omen===0&&(f.nightRaid||f.captain||f.escort===s.raid.leader&&f.escort))speed*=1.2
   if(f.pursuer&&commander?.hp&&f.escort===commander.id){
    const hero=nearest(f,s.players,10)
    if(hero){
     const dx=hero.x-f.x,dy=hero.y-f.y,len=dist(f,hero)||.01
     const block=obstacleAt(cell(f.x+.55*dx/len,f.y+.55*dy/len))
     f.cd--
     if(block||len<1.2)hit(f,block||hero,18+attackBonus,18)
     else if(!acrossWater(f,hero))move(f,dx,dy,speed*.105)
     else {const step=riverStep(f);move(f,step.x-f.x,step.y-f.y,speed*.085)}
     continue
    }
   }
   // Keep the opening raid and final wave travel times close to the original.
   if((f.beast||f.captain||f.escort||f.siege||f.kind==='King')&&Math.max(Math.abs(f.x),Math.abs(f.y))>19)speed*=1.65
   if((f.captain||f.escort||f.siege||f.beast||f.kind==='King')&&Math.max(Math.abs(f.x),Math.abs(f.y))>30)speed*=edge/43
   if(f.faction==='goblin'||f.wolf||f.mod==='Haste')speed*=1.3
   if((f.bastion||f.conquest||f.relief)&&territoryAI(f,speed,[...s.players,...guards]))continue
   if(f.faction!=='wing'&&f.boss!=='dragon'&&f.faction!=='burrow'&&attackBridge(f))continue
   if(f.battery&&(f.siege||f.captain)){advanceBattery(f,t,speed);continue}
   if(f.faction==='elf'){
    const target=nearest(f,[...s.players,...guards,...s.build],4.2)
    if(target){f.cd--;hit(f,target,10+Math.floor(attackBonus/2),32);continue}
   }
   if(f.faction==='burrow'&&!f.surfaced){
    if(!flooded.has(cell(f.x,f.y))&&(dist(f,home)<3||nearest(f,s.build.filter(b=>b.kind==='Watchtower'),7)))f.surfaced=true
    else{
     const len=dist(f,home)
     f.x-=.055*speed*f.x/len;f.y-=.055*speed*f.y/len
     continue
    }
   }
   if(f.faction==='wing'||f.boss==='dragon'&&dist(f,home)>4){
    const goal=nearest(f,[...s.players,...guards],2)||home
    const len=dist(f,goal)
    if(len>1){
     f.x+=.061*speed*(goal.x-f.x)/len;f.y+=.061*speed*(goal.y-f.y)/len
     continue
    }
    if(f.faction==='wing'){f.cd--;hit(f,goal,8+Math.floor(attackBonus/2),24);continue}
   }
   if(f.beast){
    f.cd--
    const ram=f.beast==='Ram',ice=f.beast==='Frost Moth'
    if(f.cast){
     const mark=f.cast
     if(t>=mark.end){
      for(const o of [...s.players,...guards,...s.build]){
       if(!o.hp||dist(o,mark)>=mark.radius||o.dash?.end>=t)continue
       const before=o.hp
       hit({...f,cd:0},o,ram?(s.build.includes(o)?52:22):ice?8:13,1,false)
       if(ice&&o.hp>0&&o.hp<before&&!s.build.includes(o))o.chilled=t+50
      }
      f.spellImpact=f.attack=t;f.cd=ram?32:44
      s.fx.push({x:mark.x,y:mark.y,X:mark.x,Y:mark.y,t:7,style:ram?'quake':ice?'hail':'venom'})
      delete f.cast
     }
     continue
    }
    if(f.lane&&dist(f,f.lane)<.7)delete f.lane
    const reach=ram?1.35:ice?4:4.8
    const target=nearest(f,ram?s.build:[...s.players,...guards],reach)||nearest(f,ram?[...s.players,...guards]:s.build,reach)
    if(target){
     if(!(f.cd>0)){
      f.angle=Math.atan2(target.y-f.y,target.x-f.x)
      f.cast={x:target.x,y:target.y,start:t,end:t+(ram?22:18),radius:ice?1.55:1}
     }
    }else{
     let goal=f.lane||home
     if(acrossWater(f,goal))goal=riverStep(f)
     const obstacle=obstacleAt(cell(goal.x,goal.y))
     if(obstacle&&dist(f,goal)<1.2)hit(f,obstacle,20,20)
     else move(f,goal.x-f.x,goal.y-f.y,speed*(ram?.052:.06))
    }
    continue
   }
   if(f.kind=='King'&&!bossPatterns[f.boss]){
    if(f.exposedUntil>t)continue
    if(f.cast?.signature){
     signatureStep(f,t,f.boss==='dragon'?[...s.players,...guards,...s.build.filter(b=>b.kind!=='Keep')]:[...s.players,...guards],false)
     if(t>=f.cast.end){
      delete f.cast
      f.spellImpact=t;f.exposedUntil=t+26;f.roar=t+100
     }
     continue
    }
    if(!f.rockfall&&!f.wind)bossPower(f,t,guards)
    if(f.rockfall){
     if(t>=f.rockfall){
      f.spellImpact=t
      // One hit per target, even when several heroes stand together.
      for(const o of [...s.players,...guards,...s.build]){
       if(f.marks.some(m=>dist(m,o)<1.6)&&!(o.dash?.end>=t)){
        const before=o.hp
        const damage=f.spell==='titan'&&s.build.includes(o)?95:f.spell==='spider'?10:o.kind==='Hero'?32:24
        hit({...f,cd:0},o,damage,1,false)
        if(!(o.hp<before))continue
        if(f.spell==='spider'&&!s.build.includes(o))o.chilled=t+70
        if(f.spell==='dragon'&&s.build.includes(o))o.burning=t+80
        const style=f.spell==='spider'?'web':f.spell==='dragon'?'fireBurst':'quake'
        s.fx.push({x:o.x,y:o.y,X:o.x,Y:o.y,t:7,style,red:true})
       }
      }
      delete f.spell
      delete f.rockfall
      delete f.marks
      f.exposedUntil=t+41
      f.roar=t+80
     }
     continue
    }
    if(f.wind){
     if(t>=f.wind){
      f.spellImpact=t
      for(let o of [...s.players,...guards,...s.build])if(dist(f,o)<2.7)hit({...f,cd:0},o,o.kind=='Hero'?36:55,1)
      f.wind=0;f.roar=t+120
     if(f.enraged)f.rocksAt=t+55
     }
     continue
    }
    if(!f.enraged&&f.hp<=f.max/2){
     f.enraged=true
     f.rocksAt=t
     announce(bosses[f.boss||'bear'][0]+' enraged · Move out of the red circles')
    }
    if(f.rocksAt==null)f.rocksAt=t+62
    if(t>=f.rocksAt&&bossSpecials[f.boss]){
     const prey=nearest(f,s.players,9)||nearest(f,guards,9)
     if(prey){
      f.cast=signatureCast(f,prey,'signature',t,t+(f.enraged?36:46))
      f.rocksAt=t+200
      continue
     }
    }
    if(t>=f.roar&&nearest(f,[...s.players,...guards,...s.build],2.4)){
     f.wind=t+30;continue
    }
   }
   if(f.kind=='Flare'){
    let target=nearest(f,s.players,3)||home
    if(dist(f,target)<1)hit(f,target,8+attackBonus,20)
    else {
     if(acrossWater(f,target))target=riverStep(f)
     move(f,target.x-f.x,target.y-f.y,.07*speed)
    }
    f.cd--;continue
   }
   f.cd--
   if(f.camp||f.mineGuard){
    let base=f.mineGuard?s.mines.find(o=>o.id===f.mineGuard):s.camps.find(o=>o.id===f.camp)
    if(base){
     // Defenders intercept even long-range attackers but never join regular raids.
     let target=nearest(base,[...s.players,...guards,...s.build.filter(b=>b.kind=='Tower'||b.kind=='Frost')],6.5)
     if(f.camp){
      const attackers=s.units.filter(u=>u.hp&&u.war===f.camp)
      if(f.watch?.reserve){
       target=nearest(base,[...s.players,...guards,...attackers],3.5)
      }else if(f.watch?.alert&&base.alarm?.until>t){
       target=nearest(base.alarm,[...s.players,...guards,...attackers],6.5)||target
      }else if(f.watch){
       target=nearest(f,[...s.players,...guards,...attackers],5)||nearest(base,[...s.players,...guards,...attackers],3.5)
      }else target=nearest(f,attackers,5)||target
     }
     if(f.mineGuard)target=nearest(f,s.units.filter(u=>u.conquest===base.id&&u.origin!==f.origin),3)||target
     const street=!s.practice&&day>=2&&base.town?.[(f.id+Math.floor(t/160))%base.town.length]
     const bow=f.kind==='Archer'&&f.camp
     let dest=target||f.watch||(street&&t%160<90?street:f.post)
     if(target&&f.watch?.alert&&base.alarm?.until>t&&!bow&&
        Math.max(Math.abs(target.x-base.x),Math.abs(target.y-base.y))>6){
      // Meet attackers at the opening instead of walking through intact stone.
      const gap=base.alarm
      if(base.damageMap?.[gap.key]===-1||gap.x===base.x||gap.y===base.y){
       if(dist(f,gap)>1.1&&Math.max(Math.abs(f.x-base.x),Math.abs(f.y-base.y))<6)dest=gap
      }else dest=f.watch
     }
     let dx=dest.x-f.x,dy=dest.y-f.y,len=Math.hypot(dx,dy)
     if(target&&dist(f,target)<(bow?5.1:1.1))hit(f,target,(base.town?1.6:1)*(bow?12:f.kind=='Ogre'?17:8),bow?26:23)
     else if(len>.12){
      let obstacle=obstacleAt(cell(f.x+.55*dx/len,f.y+.55*dy/len))
      if(obstacle)hit(f,obstacle,12,20)
      else move(f,dx,dy,speed*(f.kind=='Imp'?.081:.057))
     }
     continue
    }
   }
   if(f.role==='mender'&&!(f.healAt>t)){
    const ally=nearest(f,foes.filter(u=>u!==f&&u.hp<u.max&&u.role!=='mender'&&!u.boss&&(f.escort?u.id===f.escort||u.escort===f.escort:u.nightRaid)),4.01)
    if(ally){
     ally.hp=Math.min(ally.max,ally.hp+Math.round(18*(1+(f.invasionTier||0))))
     f.healAt=t+50;f.attack=t;f.angle=Math.atan2(ally.y-f.y,ally.x-f.x)
     s.fx.push({x:f.x,y:f.y,X:ally.x,Y:ally.y,t:9,heal:true})
    }
   }
   if(f.siege||f.captain||f.role||f.flank||f.escort&&(f.lane||commander?.hp&&f.escort===commander.id)){
    const escort=!f.captain
    const boosted=commander?.hp&&f.escort===commander.id&&dist(f,commander)<=4
    if(f.lane&&dist(f,f.lane)<.65)delete f.lane
    const farm=f.farm&&s.build.find(b=>b.id===f.farm&&b.kind==='Farm'&&b.hp)
    const prey=f.role==='raider'&&f.counter&&nearest(f,guards.filter(g=>isSoldier(g)&&
     (f.counter==='healers'?g.kind==='Healer'&&g.specialty!=='Mage':g.kind==='Archer')),9)
    const tower=f.counter==='towers'&&f.role==='breaker'&&nearest(f,s.build.filter(b=>b.kind==='Tower'),9)
    const focused=f.role==='breaker'||prey||farm&&f.counter
    // Horde sappers commit to the breach while their escorts fight defenders.
    const breach=f.horde&&f.role==='breaker'&&day>=30
    let goal=breach?(tower||f.lane||home):nearest(f,[...s.players,...guards],focused?1.1:2.5)||prey||tower||farm||f.lane||home
    if(acrossWater(f,goal))goal=riverStep(f)
    const dx=goal.x-f.x,dy=goal.y-f.y,len=Math.hypot(dx,dy)||1
    const obstacle=obstacleAt(cell(f.x+.55*dx/len,f.y+.55*dy/len))
    const target=obstacle||(goal.hp&&len<=1?goal:null)
    if(target){
     const damage=tower&&target===tower?78:farm&&target===farm?62:f.role==='breaker'?(obstacle?78:12):f.role==='mender'?5:f.siege?(f.kind==='Ogre'?34:15):escort?(boosted?14:9):obstacle?43:22
     const before=target.hp
     const force=f.horde?(obstacle?(breach?2:1):2)*(1+Math.min(1.1,Math.max(0,day-20)/24)):1
     hit(f,target,Math.round(force*damage)+attackBonus,f.role==='breaker'?30:20)
     if(f.counter==='healers'&&f.role==='raider'&&target.hp<before&&isSoldier(target))target.woundedUntil=Math.max(target.woundedUntil||0,t+60)
    }else move(f,dx,dy,speed*(f.horde ? .09 : f.role==='breaker' ? .043 : f.siege ? .075 : escort ? .052 : .058))
    continue
   }
   const wagon=f.intercept?s.freight.find(w=>w.hp&&w.id===f.intercept):s.cart?.hp&&f.raider===s.cart.id?s.cart:null
   const quarry=f.hunt&&s.players.find(p=>p.id===f.hunt&&p.hp&&dist(f,p)<11)
   if(f.hunt&&!quarry)delete f.hunt
   let goal=nearest(f,[...s.players,...guards],wagon?1.4:3.5)||wagon||quarry||nearest(f,s.build.filter(b=>['Mine','Watchtower','Workshop','Blacksmith','Tower','Outpost','Barracks','Lodge','Farm','Sawmill','Warehouse','Market','Chapel','Frost'].includes(b.kind)),4)
   if(!goal||acrossWater(f,goal))goal=riverStep(f)
   const dx=goal.x-f.x,dy=goal.y-f.y,len=Math.hypot(dx,dy)
   const obstacle=len&&obstacleAt(cell(f.x+.55*dx/len,f.y+.55*dy/len))
   if(obstacle||goal.hp&&len<1)hit(f,obstacle||goal,(f.kind=='King'?35:f.kind=='Ogre'?21:9)+attackBonus,20)
   else move(f,dx,dy,speed*(wagon&&f.intercept ? .14 : f.kind=='Imp'?.061:f.kind=='King'?.057:.041))
  }
  if(s.players.length>1)progressRescues(t)
  wrecks(t)
  if(s.cart&&!s.cart.hp)advanceCaravan()
  s.camps=s.camps.filter(o=>o.hp)
  // Keep orders, never carry cargo or stale paths across a death.
  for(const u of s.units)if(!u.hp&&isVillager(u)){
   const queue=s.workerVacancies??=[]
   if(queue.length>=beds)break
   if(u.job&&!u.job.automatic)queue.push({k:u.job.k,preferred:u.job.preferred??u.job.target})
   else if(u.workSite&&!u.autoMine)queue.push({site:u.workSite})
   else if(u.fix&&!u.autoFix)queue.push({site:u.fix,repair:true})
  }
  s.units=s.units.filter(u=>u.hp);s.build=s.build.filter(b=>b.hp)
  survey()
  s.over=!home.hp
  if(!s.over&&beaconActive(s)&&t-s.beacon.start>=beaconDuration){
   s.beacon.wonDay=s.day
   s.beacon.wonAt=t
   s.beacon.kills=s.kills
   s.beacon.health=home.hp
   s.units=s.units.filter(u=>!u.siege)
   announce('The beacon shines · Pinewatch is safe')
  }
 }
 // Practice can reposition the hero without advancing raids or letting
 // nearby defenses finish a combat exercise on the player's behalf.
 function walkPractice(hero,direction=hero.input){
  if(network)return
  const {x,y}=direction
  move(hero,x||0,y||0,.116*(1+.08*hero.talents[0]+(hero.relic===0?.12:0))*trailSpeed(hero))
 }
 return {s,join,leave,connection,input,step,save,arriveCaravan,survey,publicView,configure,walkPractice,stageGarrison,stageCapital}
}
match.partySize=partySize
match.landscape=landscape
if(typeof module!='undefined')module.exports=match
