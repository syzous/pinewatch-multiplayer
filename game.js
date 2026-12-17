const partySize=8
const playerName=value=>typeof value==='string'?Array.from(value.normalize('NFC').replace(/[\p{Cc}\p{Cf}<>]/gu,'').replace(/\s+/g,' ').trim()).slice(0,16).join(''):''
const goods=['Wood','Gold','Silver','Water','Food']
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
const revealed=(s,o)=>o.animal?!(o.back>s.tick)&&surveyed(s.sight,o):o.enemy&&o.kind!=='Camp'?!!o.captain||o.kind==='King'||surveyed(s.sight,o):
 o.k!=null||o.kind==='Camp'||o.kind==='Chest'?surveyed(s.chart,o):true
const gatherTicks=16,regrowTicks=2000,mealTicks=600
const trainingSeconds={Barracks:30,Lodge:35,Chapel:40}
const trainPeriod=b=>(trainingSeconds[b.kind]-5*(b.lv-1))*20
const capacity=b=>b.lv+1+(b.plan==="Legion Hall"?2:0)
const ages=['Frontier','Bronze','Iron','Imperial']
const ageOf=s=>Math.floor(s.studies.length/2)
const ranks=['Recruit','Regular','Veteran','Elite']
const rankOf=g=>[3,9,18].filter(n=>g.xp>=n).length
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
const troopPower=g=>1+.15*rankOf(g)+(g.veteran?.25:0)+.25*((g.lv||1)-1)
// Shared by the simulation and the council panel. Each draft offers unique effects.
const blessings={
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
const blessingCap=k=>['armor','shelter'].includes(k)?35:60
const boon=(s,k)=>s.blessings?.[k]||0
const boosted=(n,percent)=>Math.round(n*(100+percent)/100)
const worldEvents={
 moon:['Blood moon','Enemies deal 15% more damage. Kills give double gold and crafting materials.'],
 meteor:['Meteor shower','Gather gold or silver for 3 extra iron and 1 essence per harvest.'],
 merchant:['Wandering merchant','Exchange 25 team gold for 15 iron, 15 leather and 5 essence.','Trade · 25 gold'],
 refugees:['Refugees at the gate','Spend 12 team food to take in two villagers. They arrive with their own beds.','Welcome · 12 food'],
 wolves:['Wolf migration','A fast pack approaches the east gate. Each wolf drops 3 food.'],
 fire:['Wildfire','A fire threatens one building every 15 seconds. Spend 5 water to put it out for the day.','Extinguish · 5 water'],
 bandits:['Bandit raid','Raiders take up to 30 gold. Defeat the marked thieves to recover it.'],
 fallen:['Fallen army','Fallen soldiers return as shades. Keep healers near the front.']
}
const hasEvent=(s,key)=>s.worldEvent?.key===key&&!s.worldEvent.done
const factions={
 goblin:['Goblin clans','Quick, fragile escorts. Slow them with frost.','#bce867'],
 undead:['Hollow legion','Marked escorts rise once at half health. Hold the line.','#c5a2ff'],
 orc:['Iron tusks','Heavy escorts deal extra damage to walls. Reinforce the approach.','#f8b16d'],
 elf:['Dusk elves','Archers shoot from range. Rush them or build towers.','#7ce9cb'],
 demon:['Ember host','Their hits ignite buildings for 3 seconds. Repair after the flames fade.','#ff7655'],
 burrow:['Deep miners','Diggers tunnel under the perimeter. Watchtowers force them up.','#ffd65f'],
 wing:['Sky brood','Flyers cross walls. Keep archers and towers near the keep.','#92dfff']
}
const bosses={
 bear:['Bear King','Dodge the slam and rockfall. Strike during recovery.','#e2a350'],
 warlord:['Goblin Warlord','Summons fast goblins. Clear them with frost.','#a7d84e'],
 spider:['Spider Queen','Webs slow anyone caught in marked circles. Dash away.','#cc85ef'],
 lich:['Necromancer','Raises fallen raiders as shades. Focus the summoner.','#75edc1'],
 dragon:['Cinder Dragon','Flies over walls and scorches marked buildings.','#ff8046'],
 titan:['Mountain Titan','Cracks clusters of walls. Repair between slams.','#8cb9d1'],
 shadow:['Shadow Emperor','Summons hostile copies of nearby heroes.','#aa84ff'],
 devourer:['World Devourer','Calls minions, then webs, then fire as its health falls.','#fe5d92']
}
const crownGifts={bear:'armor',warlord:'steel',spider:'swift',lich:'grace',dragon:'volley',titan:'shelter',shadow:'valor',devourer:'harvest'}
const milestones={5:'bear',10:'warlord',15:'spider',20:'lich',30:'dragon',50:'titan',75:'shadow',100:'devourer'}
const bossFor=day=>milestones[day]||(day>100&&day%5===0?Object.keys(bosses)[(day/5-21)%8]:day%2?'bear':null)
const bossMods=['Haste','Armored','Fury']
const countVotes=vote=>vote.cards.map((_,i)=>Object.values(vote.votes).filter(v=>v===i).length)

const studies=[
 {name:'Stonework',icon:'Wall',cost:[30,10],effect:'Repair 45 HP per wood instead of 30.'},
 {name:'Night watch',icon:'Gate',cost:[50,25,5],goal:'banners',need:'Capture a raid banner',effect:'Each dawn restores 60 HP to every wall and gate.'},
 {name:'Hot meals',icon:'Food',cost:[15,10,0,2],effect:'Fed troops regain 4 strength per second instead of 2.'},
 {name:'Irrigation',icon:'Farm',cost:[30,20,3,6],goal:'caches',need:'Loot a camp cache',effect:'Each farm produces 1 extra food per harvest.'},
 {name:'Trail boots',icon:'Hero',cost:[20,15],effect:'Heroes and troops move 15% faster beyond 8 tiles from the keep.'},
 {name:'Coachworks',icon:'Outpost',cost:[40,20,4],goal:'deliveries',need:'Deliver a caravan',effect:'Escorted wagons move at 1.2 tiles per second instead of 0.9.'}
]
const studyTime=i=>i%2?800:400
const repairPower=s=>boosted(s.studies?.includes(0)?45:30,boon(s,'mend'))
const storageBase=[160,100,40,40,40],storageBonus=[100,60,30,30,30]
const warehouseLevels=s=>s.build.reduce((n,b)=>n+(b.kind==='Warehouse'&&b.hp?b.lv:0),0)
const storageLimit=(s,k,levels=warehouseLevels(s))=>storageBase[k]+levels*storageBonus[k]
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
  n.ready=s.tick+(s.rules?.regrow?20*s.rules.regrow:regrowTicks)
 }
 return amount
}
const villagerLimit=s=>2+2*warehouseLevels(s)+(s.extraBeds||0)
const isSoldier=u=>!!u.owner&&!u.period&&!u.enemy
const isVillager=u=>u.kind==='Villager'
const villagers=s=>s.units.filter(u=>isVillager(u)&&u.hp)
const hasMarket=s=>s.build.some(b=>b.kind==='Market'&&b.hp)
const recallLead=s=>Math.min(20,Math.floor((s.rules?.daySeconds??90)/4))
const workerGatherTime=s=>2*gatherTime(s)
const workRadius=2
const workSpeed=b=>1+(b.helpers||0)*.25
const hireCost=[0,12,0,0,4]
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
function production(b,s){return baseOutput(b,s)*(100+boon(s,'harvest')+10*ageOf(s))+(b.remainder||0)}
function output(b,s){return Math.floor(production(b,s)/100)}
function baseOutput(b,s){
 if(b.kind!=='Farm')return (b.plan==='Timber Yard'?8:4)*b.lv
 const base=weatherFor(s).food
 return (b.plan==="Orchard"?2:0)+(s.protectedDay===s.day?Math.max(2,base):base)*b.lv+(s.studies?.includes(3)?1:0)
}
function studyLock(s,p,i){
 if(s.studies.includes(i))return 'Complete'
 if(s.research?.index===i)return 'In progress'
 const item=studies[i]
 if(i%2&&!s.studies.includes(i-1))return 'Finish '+studies[i-1].name
 if(item.goal&&!s[item.goal])return item.need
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
const raidSides=[
 {name:'North',x:0,y:-1},{name:'East',x:1,y:0},
 {name:'South',x:0,y:1},{name:'West',x:-1,y:0}
]
const heroClasses=[
 {name:'Warden',mastery:'+1 tile of protection',outfit:'Suncrest',attire:'Gilded plate, crimson cape and sun shield',skill:'Sanctuary',color:'#ffce79',desc:'Halve incoming damage to allies and buildings within 4 tiles.'},
 {name:'Ranger',mastery:'+5 damage during Quickdraw',outfit:'Greenwood',attire:'Leaf hood, leather jerkin and recurved bow',skill:'Quickdraw',color:'#8ecaff',desc:'Cut attack delays roughly in half and gain 2 tiles of ranged reach.'},
 {name:'Druid',mastery:'+3 HP per Bloom pulse',outfit:'Wildbloom',attire:'Antler crown, layered leaves and emerald staff',skill:'Bloom',color:'#7df5c0',desc:'Restore 8 HP each second to heroes, troops and villagers within 4 tiles.'},
 {name:'Stormcaller',mastery:'+4 damage per lightning strike',outfit:'Starfall',attire:'Star hat, indigo robes and lightning staff',skill:'Chain Storm',color:'#cfadff',desc:'Every second, lightning hits up to 3 foes for 18 damage each. First target within 5 tiles, jumps within 3.'}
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
const heroStyle=p=>p.gun?(worn(p,1)?'arrow':'shot'):'cut'
const unitBonus=(s,g)=>1+.1*(s.armory?.[troopKinds.indexOf(g.kind)]||0)
function lootFor(b){
 if(b.kind==='King')return [8,8,4]
 if(b.captain)return [5,3,2]
 if(b.beast)return [3,3,1]
 if(b.kind==='Ogre'||b.role)return [2,1,0]
 return b.kind==='Imp'?[1,0,0]:[0,1,0]
}
const heroPower=(p,s)=>(p.gun?4*worn(p,1):6*worn(p,0))+(p.gun?11:24)+8*p.blade+s.heroLevel-1+(p.relic===1?5:0)+(p.profession===1&&skillActive(p,s.tick)?5*mastery(p):0)
const skillActive=(p,t)=>p.hp>0&&p.skillEnd>t
const talents=[
 {name:'Swiftfoot',icon:'Hero',desc:'+8% movement speed'},
 {name:'Ironhide',icon:'Guard',desc:'Take 10% less damage'},
 {name:'Second Wind',icon:'Healer',desc:'Heal 4 HP per personal kill'},
 {name:'Class mastery',icon:'Frost'},
 {name:'Endurance',icon:'Chapel',desc:'+1 second of ability duration'},
 {name:'Focus',icon:'Lodge',desc:'Reduce cooldown by 1 second'}
]
const mastery=p=>p.talents[3]||0
const abilitySeconds=p=>6+(p.talents[4]||0)
const abilityCooldown=p=>(p.relic===2?15:20)-(p.talents[5]||0)
const abilityRange=p=>[4+mastery(p),p.gun?8:1.35,4,5][p.profession]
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
const escortCount=(s,pressure,major)=>Math.min(14,2*s.players.length+Math.floor(threatLevel(s.day)/3)+pressure+(major?2:0))
const reserveDelay=28*20
const reserveSize=r=>r.cleared?Math.floor(r.reserves/2):r.reserves
const raidVisible=s=>s.rules?.waves!==0&&s.raid&&s.tick>=s.raid.start-600&&(!s.raid.cleared||
 !!s.raid.reserves||(s.raid.major||s.raid.sent)&&s.units.some(u=>u.hp&&u.escort===s.raid.leader))
const raidRoles={shield:'Shield guard',mender:'Spirit mender',breaker:'Siege brute'}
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
const towerRange=(s,b)=>(b.plan==="High Tower"?2:0)+(s.build.some(o=>o.kind==='Watchtower'&&o.hp&&dist(o,b)<=4)?7:5)
const defenseRadius={Watchtower:4,Workshop:5,Snare:1.6}
const snareDamage=b=>24+12*b.lv
const costs={Bridge:[30],Watchtower:[35,15],Workshop:[45,20,3],Snare:[12,4],Reinforce:[10,4,1],Market:[30,15],Warehouse:[40,15],Outpost:[45,20],Farm:[25,5,0,3],Sawmill:[30,10],Chapel:[35,15,0,0,4],Frost:[30,15,4],Tower:[25,10],Barracks:[40,15],Wall:[8],Gate:[16,5],Lodge:[40,20],Upgrade:[20,10],Blade:[0,10,3],Vitality:[0,5,0,4,2]}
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
 const open=new Set(bridges.flatMap(deckTiles)),seen=new Set([0]),queue=[0]
 for(const k of queue)for(const n of [k+1,k-1,k+stride,k-stride]){
  if(seen.has(n)||water.has(n)&&!open.has(n))continue
  const y=Math.round(n/stride)
  if(Math.abs(y)>limit||Math.abs(n-y*stride)>limit)continue
  seen.add(n);queue.push(n)
 }
 for(let y=-limit;y<=limit;y++)for(let x=-limit;x<=limit;x++){
  const k=cell(x,y)
  if(!seen.has(k))water.add(k)
 }
 return land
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
function upgradeCost(b){
 if(b.kind!=='Keep')return costs.Upgrade
 return b.lv===1?[70,35]:b.lv===2?[110,55,5]:[140,75,10]
}
const plans=new Map([
 ['Hawkeye Lodge',['Lodge',2,[70,35,4],'Veteran archers · +25% HP and damage','warlord']],
 ['Ember Tower',['Tower',3,[85,50,8],'Deals half damage to nearby enemies on impact','dragon']],
 ['Blacksmith',['Blacksmith',2,[45,25,3],'Forge equipment and upgrade troop groups · I']],
 ['Orchard',['Farm',2,[45,20,0,5],'Farm with +2 food per harvest']],
 ['Twin Tower',['Tower',2,[45,25,3],'Fires at two enemies at once']],
 ['Veteran Hall',['Barracks',2,[60,30,3],'Guards gain +25% base HP and damage']],
 ['Timber Yard',['Sawmill',3,[60,35,5],'Produces 8 wood per level every 20s']],
 ['High Tower',['Tower',3,[55,35,6],'Range 7, or 9 with a Watchtower']],
 ['Legion Hall',['Barracks',3,[70,40,6],'Trains guards with two extra slots']]
])
for(const [name,[,,cost]] of plans)costs[name]=cost
function blueprintLock(s,a){
 const key=plans.get(a)?.[4]
 return key&&!s.relicsWon?.includes(key)?'Defeat '+bosses[key][0]:''
}
function placementError(s,p,a,{x,y}){
 const edge=(s.width-1)/2
 const lock=blueprintLock(s,a)
 if(lock)return lock
 if(plans.has(a)&&s.build[0].lv<plans.get(a)[1])return 'Requires Keep Lv '+plans.get(a)[1]
 if(!Number.isInteger(x)||!Number.isInteger(y)||Math.max(Math.abs(x),Math.abs(y))>edge-1)return 'Outside build area'
 if(dist(p,{x,y})>5){
  if(a==='Outpost')return 'Build within 5 tiles of your hero'
  if(!s.build.some(b=>b.kind==='Outpost'&&b.hp&&dist(b,{x,y})<=5))return 'Build within 5 tiles of your hero or an outpost'
 }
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
 if(a!=='Wall'&&a!=='Gate'&&s.nodes.some(here))return 'Reserved for resources'
 if(s.cart&&here(s.cart))return 'Caravan on tile'
 if(s.treasures?.some(o=>!o.restored&&here(o)))return 'Abandoned village'
 if(s.chests.some(here)||s.camps.some(here))return 'Chest or camp here'
 if(s.units.some(u=>u.enemy&&u.hp&&here(u)))return 'Enemy on tile'
 const cost=costs[a],i=cost.findIndex((v,i)=>v>s.bag[i])
 return i<0?'':'Need '+(cost[i]-s.bag[i])+' more '+goods[i]
}
// The preview and server resolve the same axis, gaps and total price.
function wallPlan(s,p,start,end){
 const edge=(s.width-1)/2
 const tiles=[]
 if(![start.x,start.y,end.x,end.y].every(n=>Number.isInteger(n)&&Math.abs(n)<edge))
  return {tiles,error:'Outside build area'}
 const dx=end.x-start.x,dy=end.y-start.y,horizontal=Math.abs(dx)>=Math.abs(dy)
 let error=''
 for(let i=0;i<=Math.max(Math.abs(dx),Math.abs(dy));i++){
  const x=start.x+(horizontal?i*Math.sign(dx):0),y=start.y+(horizontal?0:i*Math.sign(dy))
  if(s.build.some(b=>b.x===x&&b.y===y&&(b.kind==='Wall'||b.kind==='Gate')))continue
  const tile={x,y}
  tile.error=placementError(s,p,'Wall',tile)
  error ||= tile.error
  tiles.push(tile)
 }
 const wood=tiles.length*costs.Wall[0]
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
function match(random=Math.random,checkpoint=null,allowDev=false,size=87){
 const saved=checkpoint?JSON.parse(checkpoint):null
 const width=mapWidth(saved?saved.state?.width:size),edge=(width-1)/2,chartWords=Math.ceil(width/32)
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
  blocks.set(cell(x,y),b);s.build.push(b);routes=null
  return b
 }
 function coverResource(b){
  const index=s.nodes.findIndex(n=>n.x===b.x&&n.y===b.y)
  if(index>=0)b.coveredNode=s.nodes.splice(index,1)[0]
 }
 function buildWalls(tiles){
  for(const {x,y} of tiles)coverResource(build('Wall',x,y,240))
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
  for(let x=-7;x<=7;x++)for(let y=-4;y<=4;y++){
   if(Math.abs(x)==7||Math.abs(y)==4)build(x*y?'Wall':'Gate',x,y,x*y?240:720)
  }
  // Four starting towers around the keep, each within range of the enemies at one gate.
  const roll=random()
  s.townSeed=Math.floor(roll*1000000)
  s.setting=s.townSeed%surroundings.length
  s.waterSeed=1+s.townSeed
  flooded=closedWater(s)
  const towers=townTowers(s.townSeed)
  for(const [x,y] of towers)build('Tower',x,y,400).starter=true
  // A nearby spring and berry bush give each map a route to the first farm.
  const side=roll<.5?-1:1
  s.nodes.push({x:side*10,y:2,k:3,ready:0},{x:-side*10,y:-2,k:4,ready:0})
  for(let i=0;i<260;i++){
   let x=Math.round(random()*42)-21,y=Math.round(random()*42)-21
   if(Math.abs(x)<=8&&Math.abs(y)<=5||s.nodes.some(n=>Math.abs(n.x-x)<=1&&Math.abs(n.y-y)<=1))continue
   s.nodes.push({x,y,k:i%2?0:1+i/2%4,ready:0})
  }
  expedition();planRaid()
 }
 // Camps launch raiders until the squad clears them. Each drops a shared cache.
 function expedition(){
  for(let [x,y] of [[0,10],[-14,-8],[14,-8]]){
   const pos=freeSpot(x,y,new Set(s.chests.map(o=>cell(o.x,o.y))))
   if(!pos)continue
   s.nodes=s.nodes.filter(n=>dist(n,pos)>2.3)
   let camp={...make('Camp',pos.x,pos.y,150+30*threatLevel(s.day)),enemy:true,next:s.tick+1200,defenders:0}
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
 // Commit the forecast once. Construction after the warning can counter the attack.
 function scoutRaid(){
  const r=s.raid
  if(r.pattern||r.leader)return
  const major=s.day%5===0
  if(s.day>=2){
   const pool=Object.keys(factions).slice(0,Math.min(7,Math.ceil(s.day/2)))
   r.faction=pick(pool.length>1?pool.filter(k=>k!==s.lastFaction):pool)
   s.lastFaction=r.faction
  }
  const wealth=s.bag.reduce((sum,v,i)=>sum+v*[1,2,5,2,2][i],0)
  // Initial walls, keep, towers and supplies contribute no extra threat.
  const expansion=s.build.reduce((n,b)=>n+(b.starter?0:['Wall','Gate'].includes(b.kind)?1:5)+2*(b.lv-1),0)-49
  const pressure=Math.min(4,Math.floor(Math.max(0,wealth-192+expansion*7)/250))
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
  const count=s.rules?.escortCount||escortCount(s,pressure,major)
  if(s.day>=9&&clockAt(s).night>=reserveDelay+400){
   r.reserves=Math.min(12,2+Math.floor(threatLevel(s.day)/4)+Math.floor(s.players.length/2)+Math.floor(pressure/2)+(major?1:0))
  }
  r.beasts=trophies.map(t=>t.beast).slice(0,Math.floor(s.day/2))
  Object.assign(r,{side:main.side,offset:main.offset,pattern,pressure,roles,count,major})
  if(major){
   const flank=lanes.find(l=>l.side!==r.side)
   r.flank={side:flank.side,offset:flank.offset,count:2+s.players.length+Math.floor(pressure/2)}
  }
 }
 function launchRaid(){
  scoutRaid()
  const r=s.raid,{name}=raidSides[r.side]
  const hp=190+35*threatLevel(s.day)+95*Math.max(0,s.players.length-1)+25*r.pressure
  const start=raidPoint(r,edge)
  const captain={...make('Ogre',start.x,start.y,hp),enemy:true,captain:true,lane:s.day>1?rallyPoint(r):null}
  s.units.push(captain)
  r.leader=captain.id
  for(const lane of [r,r.flank].filter(Boolean)){
   sendEscorts(lane,lane.count)
  }
  for(const [i,beast] of (r.beasts||[]).entries()){
   const d=raidSides[r.side],offset=[-2,2,0][i]
   const unit=make(beast==='Ram'?'Ogre':'Imp',start.x+d.y*offset,start.y+d.x*offset,[55,150,65][i]+5*threatLevel(s.day))
   s.units.push({...unit,beast,enemy:true,lane:rallyPoint(r)})
  }
  announce(name+' · '+r.pattern+(r.flank?' + '+raidSides[r.flank.side].name+' flank':' · Defeat the captain'))
 }
 function sendEscorts(lane,count){
  const r=s.raid,d=raidSides[lane.side],origin=raidPoint(lane,edge)
  for(let i=0;i<count;i++){
   const offset=(1+Math.floor(i/2))*(i%2?1:-1)
   const role=r.roles[i%4]
   const kind=role==='breaker'?'Ogre':role?'Imp':i%2?'Imp':'Slime'
   const health=role==='breaker'?145:role==='shield'?95:role==='mender'?55:50
   const faction=i%2===0?r.faction:undefined
   const hp=health+8*threatLevel(s.day)
   const escort=make(kind,origin.x+d.y*offset,origin.y+d.x*offset,Math.round(hp*(['goblin','wing','burrow','undead'].includes(faction)?.7:1)))
   s.units.push({...escort,enemy:true,faction,escort:r.leader,role,lane:s.day>1?rallyPoint(lane):null,flank:lane!==r})
  }
 }
 function pick(list){return list[Math.floor(random()*list.length)]}
 function startDay(){
  if(s.calendarDay===s.day)return
  if(s.ballot)settleVote()
  s.calendarDay=s.day
  delete s.worldEvent
  if(s.day%5===0){
   const pool=Object.keys(blessings).filter(k=>boon(s,k)<blessingCap(k))
   const cards=[]
   while(cards.length<3&&pool.length){
    const key=pick(pool),roll=random()
    pool.splice(pool.indexOf(key),1)
    const rank=roll<.45?0:roll<.75?1:roll<.92?2:roll<.985?3:4
    cards.push({key,rank,value:Math.min([6,9,12,16,20][rank],blessingCap(key)-boon(s,key))})
   }
   // Once permanent bonuses are full, offer supplies instead.
   for(let i=0;cards.length<3;i++)cards.push({supply:i,rank:2,value:[100,80,40][i]})
   s.ballot={id:++seq,cards,votes:{},end:s.tick+Math.min(1200,clockAt(s).daylight)}
   announce('Council vote · Press K to choose a blessing')
  }
  if(s.day%3===0){
   const key=pick(Object.keys(worldEvents).filter(k=>k!==s.lastEvent))
   s.lastEvent=key
   s.worldEvent={key,id:++seq,next:s.tick+300}
   if(key==='wolves'||key==='bandits'){
    const count=3+Math.min(3,s.players.length)
    const loot=key==='bandits'?Math.min(30,s.bag[1]):0
    s.bag[1]-=loot
    for(let i=0;i<count;i++){
     const u=make('Imp',key==='wolves'?18:-18,i-2,40+4*threatLevel(s.day))
     s.units.push({...u,enemy:true,wolf:key==='wolves',bandit:key==='bandits',loot:Math.floor(loot/count)+(i<loot%count?1:0)})
    }
   }
   announce(worldEvents[key][0]+' · Press K for details')
  }
 }
 function settleVote(){
  const vote=s.ballot,counts=countVotes(vote)
  const card=vote.cards[counts.indexOf(Math.max(...counts))]
  delete s.ballot
  if(card.supply!=null){
   s.bag[card.supply]+=card.value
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
   if(s.players.every(u=>v.votes[u.id]!=null))settleVote()
   return
  }
  const e=s.worldEvent
  if(!e||e.id!==data.target||e.done||!p.hp)return
  if(e.key==='merchant'&&pay(p,[0,25])){
   s.materials??=[0,0,0]
   const crate=[15,15,5]
   crate.forEach((n,i)=>s.materials[i]+=n)
  }else if(e.key==='refugees'&&pay(p,[0,0,0,0,12])){
   s.extraBeds=(s.extraBeds||0)+2
   spawnVillager(0);spawnVillager(1)
  }else if(e.key==='fire'&&pay(p,[0,0,0,5])){
   for(const b of s.build)delete b.burning
  }else return
  e.done=true
  announce(worldEvents[e.key][0]+' · Resolved')
 }
 function raiseShade(o){
  if(s.units.length>=200)return
  s.units.push({...make('Imp',o.x,o.y,35+3*threatLevel(s.day)),shade:true,enemy:true})
 }
 function bossPower(f,t,guards){
  const key=f.boss
  if(!key||key==='bear'||t<f.powerAt||!nearest(f,[...s.build,...s.players,...guards],9))return
  const stage=f.hp>f.max*.66?1:f.hp>f.max*.33?2:3
  const skill=key==='devourer'?['warlord','spider','dragon'][stage-1]:key
  f.powerAt=t+200
  if(skill==='warlord'||skill==='shadow'){
   const copies=skill==='shadow'?s.players.filter(p=>p.hp).slice(0,4):[null,null,null]
   for(const [i,hero] of copies.entries()){
    if(s.units.length>=200)break
    const u=make('Imp',f.x+i-1,f.y,55+4*threatLevel(s.day))
    s.units.push({...u,enemy:true,mirror:hero?.id,faction:'goblin'})
   }
  }else if(skill==='lich'){
   for(const corpse of (f.graves||[]).splice(0,4))raiseShade(corpse)
  }else{
   const sites=s.build.filter(b=>b.hp&&dist(b,f)<=8).sort((a,b)=>dist(a,f)-dist(b,f))
   const targets=skill==='spider'?[...s.players,...guards].filter(u=>u.hp&&dist(u,f)<=9):sites
   f.marks=targets.slice(0,skill==='titan'?4:3).map(({x,y})=>({x,y}))
   if(f.marks.length){f.rockfall=t+40;f.spell=skill}
  }
 }
 function announce(msg){s.event=msg;s.until=s.tick+72}
 // Keep the unrounded health fraction between consecutive strength changes.
 const healthFractions=new WeakMap()
 // Checkpoints are local to a solo game. Rebuild lookup tables and release held keys.
 function save(){
  const fractions=s.units.filter(u=>healthFractions.has(u)).map(u=>[u.id,healthFractions.get(u)])
  return JSON.stringify({version:27,seq,state:s,fractions},(key,value)=>key==='input'?undefined:value)
 }
 if(checkpoint){
  const data=saved,state=data?.state
  if(![9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27].includes(data?.version)||!Number.isSafeInteger(data.seq)||!state?.started||state.over||state.practice||
     state.players?.length!==1||state.players[0].id!==1||state.build?.[0]?.kind!=='Keep'||
     !state.build[0].hp||!state.raid||!Number.isSafeInteger(state.tick)||
     !['units','nodes','chests','camps','bag','pings','fx'].every(k=>Array.isArray(state[k])))throw Error('Invalid solo save')
  Object.assign(s,state);seq=data.seq;home=s.build[0]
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
  Object.assign(s.players[0],{input:{},gather:null,work:'',swing:false})
  for(const b of s.build)blocks.set(cell(b.x,b.y),b)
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
   if(o.kind!=='Watchtower'&&o!==home)r=Math.max(2,r-loss)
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
  for(const hero of s.players)if(hero.hp)reveal(hero,9+(ageOf(s)>=2?2:0))
  for(const u of s.units)if(!u.enemy&&u.hp)reveal(u,5)
  for(const b of s.build)if(b.hp&&b!==home)reveal(b,b.kind==='Watchtower'?watchSight(b):b.kind==='Outpost'?9:['Tower','Frost'].includes(b.kind)?6:2)
  s.sight=sight
  for(let i=0;i<sight.length;i++)s.chart[i]|=sight[i]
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
  for(const [i,d] of raidSides.entries()){
   const point=(r,l)=>({x:d.x*r+d.y*l,y:d.y*r+d.x*l})
   const site=point(edge-6,Math.floor(random()*45)-22)
   s.camps.push({...make('Camp',site.x,site.y,240),enemy:true,vault:i,room:0,defenders:0})
   for(let j=0;j<42+Math.floor((edge*edge-1849)/28);j++){
    const n=point(31+Math.floor(random()*(edge-31)),Math.floor(random()*(2*edge-1))-edge+1)
    if(dist(n,site)>4&&!s.nodes.some(o=>dist(n,o)<2))s.nodes.push({...n,k:j%4?regions[i].k:4,ready:0})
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
 survey()
 function publicView(){
  const view={...s}
  for(const key of ['nodes','camps','units','chests','treasures','wildlife'])view[key]=s[key].filter(o=>revealed(s,o))
  view.fx=s.fx.filter(f=>surveyed(s.sight,f))
  return view
 }
 function adjustTroop(g){
  const base=g.kind==='Archer'?70:100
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
   const food=Math.min(s.bag[4],troops.length)
   s.bag[4]-=food
   s.rationTarget=60+Math.round(40*food/troops.length)
  }
  const change=Math.max(-1,Math.min(s.studies.includes(2)?4:2,s.rationTarget-s.strength))
  if(change){
   s.strength+=change
   for(const g of troops)adjustTroop(g)
  }
 }
 function spawnVillager(index){
  const taken=new Set([...s.units,...s.players].map(o=>cell(o.x,o.y)))
  const pos=freeSpot(index%2?2:-2,-1,taken)||{x:0,y:0}
  s.units.push({...make('Villager',pos.x,pos.y,65),post:pos})
 }
 // Grant starter guards only when the party reaches a new peak.
 let peakPlayers=s.players.length
 function join(id){
  const [x,y]=[[0,2],[-2,0],[2,0],[0,-2],[-3,2],[3,2],[-3,-2],[3,-2]][id-1]
  let p=make('Hero',x,y,120+8*(s.heroLevel-1))
  let occupied=new Set([...s.units,...s.players].map(u=>cell(u.x,u.y)))
  let start=freeSpot(p.x,p.y,occupied)||{x:0,y:2}
  Object.assign(p,start,{id,profession:0,relic:-1,input:{},blade:1,auto:true,points:Math.min(talentCap,s.banners+talentLevels.filter(lv=>s.heroLevel>=lv).length),talents:talents.map(()=>0),msg:'Protect the keep',until:s.tick+60})
  s.players.push(p)
  if(allowDev)s.devHost??=id
  for(let b of s.build)if(b.period&&!b.owner)b.owner=id
  occupied.add(cell(p.x,p.y))
  if(s.players.length>peakPlayers)for(let j of [-1,1]){
   let slot=freeSpot(p.x+j,p.y,occupied)
   if(slot){
    occupied.add(cell(slot.x,slot.y))
    const g={...make('Guard',slot.x,slot.y,100),owner:id}
    adjustTroop(g);s.units.push(g)
   }
  }
  peakPlayers=Math.max(peakPlayers,s.players.length)
  if(!s.settled){
   s.settled=true
   spawnVillager(0);spawnVillager(1)
  }
  survey()
 }
 function leave(id){
  s.players=s.players.filter(p=>p.id!=id)
  if(s.ballot){
   delete s.ballot.votes[id]
   if(s.players.length&&s.players.every(u=>s.ballot.votes[u.id]!=null))settleVote()
  }
  if(s.devHost===id)s.devHost=s.players[0]?.id
  for(const u of s.units){
   if(u.owner===id)u.owner=s.players[0]?.id??id
   if(u.guide===id){
    delete u.guide
    if(u.follow){u.follow=false;u.post={x:u.x,y:u.y};u.path=[]}
   }
  }
  for(let b of s.build)if(b.owner==id)b.owner=s.players[0]?.id
  if(s.players.length)survey()
 }
 function nearest(p,list,range){
  let target
  for(let b of list)if((b.hp===undefined||b.hp>0)&&dist(b,p)<range){target=b;range=dist(b,p)}
  return target
 }
 function note(p,msg){p.msg=msg;p.until=s.tick+40}
 function awardXP(amount){
  if(s.heroLevel>=maxHeroLevel)return
  s.xp+=amount
  while(s.heroLevel<maxHeroLevel&&s.xp>=xpGoal(s.heroLevel)){
   s.xp-=xpGoal(s.heroLevel)
   s.heroLevel++
   if(s.heroLevel===maxHeroLevel)s.xp=0
   const unlock=relics.find(r=>r.level===s.heroLevel)
   for(const p of s.players){
    p.max+=8
    if(p.hp)p.hp+=8
    p.levelAt=s.tick
    const point=talentLevels.includes(s.heroLevel)&&grantTalent(p)
    note(p,'Level '+s.heroLevel+(point?' · +1 talent':'')+(unlock?' · '+unlock.name+' unlocked · H':' · +8 HP · +1 attack'))
   }
  }
 }
 function collect(p,items){
  items.forEach((v,k)=>s.bag[k]+=v)
  p.pickups=(p.pickups||[]).filter(o=>o.end>s.tick)
  p.pickups.push({items,end:s.tick+40})
 }
 function pay(p,c){
  let i=c.findIndex((v,i)=>v>s.bag[i])
  if(i>=0){note(p,'Need '+(c[i]-s.bag[i])+' more '+goods[i]);return false}
  c.forEach((v,i)=>s.bag[i]-=v);return true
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
  const duration=v.night?v.nightSeconds:v.daySeconds
  if(v.limit&&v.limit<v.day||changes.left!=null&&v.left>duration)return note(p,'Check the final day and time remaining')
  const before=clockAt(s)
  if(!Object.keys(changes).length)return
  s.started=true
  s.rules??={}
  for(const k of ['daySeconds','nightSeconds','limit','climate','gather','regrow','damage','enemyDamage','waves','patrols','boss','escortCount'])s.rules[k]=v[k]
  goods.forEach((key,i)=>s.bag[i]=v[key])
  if(changes.level!=null){
   const bonus=8*(v.level-s.heroLevel)
   s.heroLevel=v.level;s.xp=0
   for(const hero of s.players){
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
    startDay()
    for(const u of s.units)delete u.captain
    if(enterForecast)s.raid.start=s.tick+daylight-phase
    else planRaid()
    if(s.night&&v.waves)launchRaid()
   }else s.raid.start=s.tick+daylight-phase
   if(!s.cart)scheduleCaravan(phase>=daylight?1:0)
  }
  // Preserve the scouted lane when the host changes only the escort count.
  if(!s.night&&changes.escortCount!=null&&s.raid.pattern){
   s.raid.count=v.escortCount||escortCount(s,s.raid.pressure,s.raid.major)
  }
  if(!s.night&&s.rules.waves&&s.left<=30&&!s.raid.pattern)scoutRaid()
  survey()
  announce('Developer settings applied')
 }
 function input(id,data){
  let p=s.players.find(p=>p.id==id)
  if(!p||!data||typeof data!='object'||s.over)return
  if(data.a==='Vote'||data.a==='Event'){councilAction(p,data);return}
  if(data.a==='Dev'){if(allowDev&&id===s.devHost)configure(p,data.changes);return}
  if(data.a==='Rename'){
   const name=playerName(data.name)
   if(name)p.displayName=name
   return
  }
  p.input=data
  if(!p.hp)return
  if(data.x||data.y||data.a==='Dash'||(!data.e&&!p.gather?.automatic))p.gather=null
  if(data.start||data.a||data.x||data.y||data.e||data.r||data.fire)s.started=true
  let {a,x1:x,y1:y}=data
  if(!a)return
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
   note(p,grades[tier]+' '+gearNames[i]+' equipped')
   return
  }
  if(a==='Surge'){
   const i=p.trophy,item=trophies[i]
   if(!item||!s.trophies?.includes(i)||!(p.energy?.[i]>=surgeCost))return
   const targets=(i===1?s.build:s.units).filter(o=>o.hp&&dist(o,p)<=surgeRadius&&
    (i===1?['Wall','Gate'].includes(o.kind)&&o.hp<o.max:o.enemy&&o.kind!=='Camp'&&(i!==2||o.kind!=='King'&&!(o.frozenUntil>s.tick))))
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
   if(a==='Profession'&&i<heroClasses.length)p.profession=i
   if(a==='Relic'&&relics[i]?.level<=s.heroLevel&&(!relics[i].boss||s.relicsWon?.includes(relics[i].boss)))p.relic=i
   return
  }
  if(a==='Skill'){
   if(p.skillAt>s.tick)return
   p.skillEnd=s.tick+20*abilitySeconds(p)
   p.skillAt=s.tick+20*abilityCooldown(p)
   if(p.profession===1)p.cd=0
   note(p,heroClasses[p.profession].skill+' · '+abilitySeconds(p)+'s')
   return
  }
  if(a==='RestoreVillage'){
   const site=s.treasures.find(o=>o.id===data.target&&o.looted&&!o.restored)
   if(!site||blocks.has(cell(site.x,site.y)))return
   if(dist(p,site)>3)return note(p,'Move within 3 tiles of the village')
   if(!pay(p,[20,10]))return
   const post=build('Outpost',site.x,site.y,600)
   post.gatherAt=s.tick+postInterval(1)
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
  if(a==='Hire'){
   const n=villagers(s).length
   if(n>=villagerLimit(s))return note(p,'Expand your warehouse first')
   if(pay(p,hireCost))spawnVillager(n)
   return
  }
  if(a==='Exchange'){
   const deal=Number.isInteger(data.index)&&exchanges[data.index]
   if(!deal)return
   const reason=tradeLock(s,deal)
   if(reason)return note(p,reason)
   s.bag[deal.from]-=deal.cost
   s.bag[deal.to]+=deal.amount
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
  if(a==='Rally'){
   if(!raidVisible(s))return
   const lane=data.flank&&s.raid.flank||s.raid
   const dest=rallyPoint(lane)
   a='Move';x=dest.x;y=dest.y
   const troops=s.units.filter(isSoldier)
   if(!troops.length)return note(p,'No soldiers to rally')
   data.ids=troops.map(g=>g.id)
   note(p,'Rallying at the '+raidSides[lane.side].name.toLowerCase()+' approach')
  }
  if(a=='Ping'){
   if(Number.isInteger(x)&&Number.isInteger(y)&&Math.max(Math.abs(x),Math.abs(y))<=edge){
    s.pings=s.pings.filter(o=>o.id!=id)
    s.pings.push({id,x,y,end:s.tick+140})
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
  if(a=='Switch'){p.gun=!p.gun;p.cd=Math.max(p.cd,3);return}
  if(a==='Forage'){forage(p,data.target);return}
  if(a=='Strike'){p.swing=true;return}
  if(a==='RecallWorkers'){
   if(typeof data.recall==='boolean')s.recallWorkers=data.recall
   return
  }
  if(a==='Assign'){
   const k=data.resource
   if(!Number.isInteger(k)||k< -1||k>=goods.length||!Array.isArray(data.ids))return
   const preferred=s.nodes.find(n=>n.k===k&&n.x===data.nodeX&&n.y===data.nodeY&&surveyed(s.chart,n))
   for(const u of villagers(s)){
    if(!data.ids.includes(u.id)||u.job?.k===k&&!preferred)continue
    delete u.fix;delete u.autoFix;delete u.returnPost;delete u.workSite
    u.follow=false;u.hold=false;u.marching=false;u.path=[];u.post={x:u.x,y:u.y}
    if(k===-1)delete u.job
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
   for(let g of squad){
    g.guide=id
    g.hold=a=='Hold';g.follow=a=='Follow';g.path=[];g.marching=false
    g.post={x:g.x,y:g.y}
    if(isVillager(g)){
     delete g.job;delete g.autoFix;delete g.returnPost;delete g.workSite
     delete g.fix
     const site=a==='Move'&&s.build.find(b=>b.id===data.target&&b.hp&&b.x===x&&b.y===y)
     if(site){
      const taken=new Set([...spots,...villagers(s).filter(u=>u!==g).map(u=>cell(u.x,u.y))])
      const route=pathTo(g,site,taken)
      if(!route){note(p,'No clear route to building');continue}
      g.path=route;g.post=route.at(-1)||g.post
      g.marching=!!route.length
      spots.add(cell(g.post.x,g.post.y))
      if(site.harvest||site.gatherAt)g.workSite=site.id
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
    flooded=closedWater(s);routes=exterior=null
    announce('Wooden bridge built')
   }
   return
  }
  if(a==='Wall'){
   const end=data.x2===undefined&&data.y2===undefined?{x,y}:{x:data.x2,y:data.y2}
   const plan=wallPlan(s,p,{x,y},end)
   if(plan.error)return note(p,plan.error)
   if(pay(p,[plan.wood]))buildWalls(plan.tiles)
   return
  }
  if(plans.has(a)||[...defenseKinds,'Tower','Barracks','Outpost','Gate','Lodge','Farm','Sawmill','Warehouse','Market','Chapel','Frost'].includes(a)){
   const error=placementError(s,p,a,{x,y})
   if(error)return note(p,error)
   let old=blocks.get(cell(x,y))
   if(a=='Gate'&&old?.kind=='Wall'){
    if(pay(p,costs.Gate)){old.kind='Gate';old.max+=480;old.hp+=480;routes=null}
    return
   }

   if(pay(p,costs[a])){
    const plan=plans.has(a)?a:null
    if(plan)a=plans.get(plan)[0]
    let b=build(a,x,y,a=='Gate'?720:a=='Outpost'?600:400)
    if(plan)b.plan=plan
    if(a==='Workshop')b.serviceAt=s.tick+workshopDelay(b)
    if(a==='Gate')coverResource(b)
    if(a==='Outpost')b.gatherAt=s.tick+postInterval(b.lv)
    if(a=='Farm'||a=='Sawmill'){
     b.harvest=s.tick+400
    }
    if(a=='Barracks'||a=='Lodge'||a=='Chapel'){
     b.owner=id;b.period=trainPeriod(b);b.next=s.tick+b.period
    }
   }
   return
  }
  if(a=='Blade'&&pay(p,costs.Blade))p.blade++
  if(a=='Vitality'&&pay(p,costs.Vitality)){p.max+=40;p.hp=p.max}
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
    b.reinforced=true;b.max+=240;b.hp+=240;routes=null
    note(p,'Reinforced · +240 HP · 25% less damage')
   }
   return
  }
  if(a==='Maintenance'){
   const b=s.build.find(o=>o.id===data.target&&o.kind==='Workshop')
   if(b&&typeof data.paused==='boolean')b.paused=data.paused
   return
  }
  if(a=='Upgrade'){
   let b=s.build.find(b=>b.id===data.target)
   if(!b)return note(p,'Select a building')
   if(b.kind==='Blacksmith'&&b.lv>=4)return note(p,'Blacksmith at maximum level')
   if(b.period&&b.lv>=4)return note(p,'Training at maximum level')
   if(data.level!=null&&data.level!==b.lv)return note(p,'Already upgraded · Check the new price')
   if(pay(p,upgradeCost(b))){
    b.lv++;b.max+=120;b.hp+=120;routes=null
    if(b.kind==='Outpost')b.gatherAt=Math.min(b.gatherAt,s.tick+postInterval(b.lv))
    if(b.period){
     const remaining=b.paused?b.remaining:Math.max(0,b.next-s.tick)
     const nextPeriod=trainPeriod(b)
     b.remaining=Math.ceil(remaining*nextPeriod/b.period)
     b.period=nextPeriod;b.next=s.tick+b.remaining
     for(const g of s.units)if(g.source===b.id){g.lv=b.lv;adjustTroop(g)}
    }
    note(p,b.kind+' level '+b.lv)
   }
  }
  if(a=='Repair'){
   let b=s.build.find(b=>b.id===data.target)
   if(!b||dist(b,p)>2)return note(p,'Move within two tiles')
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
 function pathTo(g,target,workSpots=null){
  let root={x:Math.round(g.x),y:Math.round(g.y)},q=[root],seen=new Set([cell(root.x,root.y)])
  function reached(v){
   const key=cell(v.x,v.y)
   if(target instanceof Set)return target.has(key)
   if(workSpots)return dist(v,target)<=workRadius&&!blocks.has(key)&&!workSpots.has(key)
   return key===cell(target.x,target.y)
  }
  for(let v of q){
   if(reached(v)){
    let path=[]
    for(;v.prev;v=v.prev)path.push({x:v.x,y:v.y})
    return path.reverse()
   }
   for(let [x,y] of [[v.x+1,v.y],[v.x-1,v.y],[v.x,v.y+1],[v.x,v.y-1]]){
    if(!pass(x,y)||seen.has(cell(x,y)))continue
    seen.add(cell(x,y));q.push({x,y,prev:v})
   }
  }
  return workSpots||target instanceof Set?null:[]
 }
 // Snares occupy a construction tile but do not obstruct a path.
 function obstacleAt(key){
  const b=blocks.get(key)
  return b?.kind==='Snare'?undefined:b
 }
 function move(p,x,y,v){
  let len=Math.hypot(x,y)
  if(!len)return
  function ok(a,b){
   let t=obstacleAt(cell(a,b))
   return !flooded.has(cell(a,b))&&Math.max(Math.abs(a),Math.abs(b))<edge+.49&&(!t||!p.enemy&&t.kind!='Wall')
  }
  if(ok(p.x+x*v/len,p.y))p.x+=x*v/len
  if(ok(p.x,p.y+y*v/len))p.y+=y*v/len
 }
 function riverStep(f){
  routes??=field()
  const k=cell(f.x,f.y)
  const n=[k-1,k+1,k-stride,k+stride].sort((a,b)=>(routes.get(a)??Infinity)-(routes.get(b)??Infinity))[0]
  const y=Math.round(n/stride)
  return {x:n-y*stride,y}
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
  f.cd=20;f.attack=s.tick
  b.hp=Math.max(0,b.hp-20)
  if(b.hp)return true
  s.crossings.splice(s.crossings.indexOf(b),1)
  flooded=closedWater(s);routes=exterior=null
  const tiles=new Set(deckTiles(b))
  for(const u of [...s.players,...s.units,...s.wildlife,...(s.cart?[s.cart]:[])]){
   if(!tiles.has(cell(u.x,u.y)))continue
   const sign=(b.vertical?u.x-b.x:u.y-b.y)<0?-1:1
   const d=sign*(b.half+1)
   const bank=freeSpot(b.x+(b.vertical?d:0),b.y+(b.vertical?0:d),new Set())
   if(bank)Object.assign(u,bank)
   if(u.path){u.path=[];u.marching=false}
   if(u===s.cart)u.route=[]
  }
  announce('Bridge lost · Find another crossing')
  return true
 }
 // Flood outward from the keep. Breaking a structure adds a traversal penalty.
 function field(){
  let d=new Map([[0,0]]),q=[0]
  for(let k of q){
   let cost=d.get(k)+(obstacleAt(k)?.hp||0)/36+1
   for(let n of [k+1,k-1,k+stride,k-stride]){
    let y=Math.round(n/stride)
    if(Math.abs(y)>edge||Math.abs(n-y*stride)>edge||flooded.has(n)||d.get(n)<=cost)continue
    d.set(n,cost);q.push(n)
   }
  }
  return d
 }
 function hit(a,b,damage,cd,direct=true){
  if((direct&&a.cd>0)||!b.hp||b.defenders>0||b.dash?.end>=s.tick)return
  const charged=direct&&a.kind==='Hero'&&b.enemy&&b.kind!=='Camp'&&trophies[a.trophy]
  if(charged){
   a.charge=((a.charge||0)+1)%5
   if(!a.charge&&a.trophy===1)damage+=40
  }
  if(b.kind==='King'&&b.exposedUntil>s.tick)damage*=2
  if(a.enemy){
   if(hasEvent(s,'moon')||a.mod==='Fury')damage=boosted(damage,15)
   if(a.faction==='orc'&&['Gate','Wall'].includes(b.kind))damage=boosted(damage,40)
   if(a.faction==='demon'&&s.build.includes(b))b.burning=s.tick+60
   damage=boosted(damage,-boon(s,s.build.includes(b)?'shelter':'armor'))
  }else{
   if(b.mod==='Armored')damage=boosted(damage,-15)
   if(a.kind==='Hero'||isSoldier(a)||a.kind==='Tower')damage=boosted(damage,boon(s,a.kind==='Hero'?'valor':a.kind==='Tower'?'volley':'steel'))
  }
  if(a.enemy&&b.reinforced)damage=Math.ceil(damage*.75)
  if(b.role==='shield'&&(a.kind==='Tower'||a.kind==='Archer'||a.kind==='Hero'&&a.gun))damage=Math.ceil(damage/2)
  if(a.enemy&&!b.enemy&&s.players.some(p=>p.profession===0&&skillActive(p,s.tick)&&dist(p,b)<=abilityRange(p)))damage=Math.ceil(damage/2)
  if(b.kind==='Hero')damage=Math.max(1,Math.round(damage*(1-.1*b.talents[1])*(1-.05*worn(b,2)))-worn(b,3))
  if(s.rules)damage=Math.round(damage*(a.enemy?s.rules.enemyDamage:s.rules.damage)/100)
  b.hp=Math.max(0,b.hp-damage)
  if(direct){
   if(a.kind==='Hero'&&a.relic===3&&damage>0)a.hp=Math.min(a.max,a.hp+5)
   a.cd=cd;a.attack=s.tick;a.angle=Math.atan2(b.y-a.y,b.x-a.x)
   const style=a.kind==='Hero'?heroStyle(a):a.kind==='Guard'?'thrust':a.kind==='Archer'||a.kind==='Tower'?'arrow':a.kind==='Ogre'||a.kind==='King'?'smash':a.kind==='Slime'?'splash':'claw'
   s.fx.push({x:a.x,y:a.y,X:b.x,Y:b.y,t:7,style,red:a.enemy})
  }
  if(b.kind=='Hero'){b.hurt=s.tick;if(!b.hp){b.back=s.tick+160;b.skillEnd=0}}
  if(!b.hp){
   if(isSoldier(b)&&hasEvent(s,'fallen'))raiseShade(b)
   if(b.camp){
    let camp=s.camps.find(c=>c.id==b.camp)
    if(camp&&--camp.defenders===0)announce(camp.room<3?'Return to the vault for the next chamber':'Destroy the exposed stronghold')
   }
   if(b.kind=='Camp'){
    if(b.vault!=null){
     s.vaults++
     s.chests.push({kind:'Chest',relicCache:true,x:b.x,y:b.y,id:++seq})
     announce('Vault breached · Hold E to recover relics')
     return
    }
    s.cleared++;s.chests.push({kind:'Chest',x:b.x,y:b.y,id:++seq})
    announce('Camp cleared · Hold E beside the chest')
   }else if(b.enemy){
    if(b.faction==='undead'&&!b.risen){
     b.risen=true;b.hp=Math.ceil(b.max/2);b.frozenUntil=s.tick+30
     return
    }
    if(!b.shade&&b.kind!=='King'){
     const lich=s.units.find(u=>u.boss==='lich'&&u.hp&&dist(u,b)<10)
     if(lich){
      lich.graves??=[]
      if(lich.graves.length<4)lich.graves.push({x:b.x,y:b.y})
     }
    }
    for(const g of s.units)if(isSoldier(g)&&g.hp&&(g===a||dist(g,b)<=6)){
     const before=rankOf(g)
     g.xp=Math.min(18,(g.xp||0)+(g===a?2:1))
     if(rankOf(g)>before)adjustTroop(g)
    }
    const lootMultiplier=hasEvent(s,'moon')?2:1
    s.kills++;s.bag[1]+=lootMultiplier+(b.loot||0)
    if(b.wolf)s.bag[4]+=3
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
    awardXP(b.kind==='King'?40:b.captain?20:5)
    if(a.kind==='Hero')a.hp=Math.min(a.max,a.hp+4*a.talents[2])
    if(b.captain&&s.raid.leader===b.id&&!s.raid.cleared){
     s.raid.cleared=true;s.banners++
     for(const hero of s.players){
      grantTalent(hero)
     }
     announce('Banner captured · Hero talents available with H')
    }
    if(b.kind=='King'){
     s.crowns++;s.bag[1]+=40;s.bag[2]+=10
     const key=b.boss||'bear'
     s.relicsWon??=[]
     if(!s.relicsWon.includes(key)){
      s.relicsWon.push(key)
      const gift=crownGifts[key]
      s.blessings??={}
      s.blessings[gift]=Math.min(blessingCap(gift),boon(s,gift)+5)
     }
     announce(bosses[key][0]+' defeated · +40 gold and +10 silver')
    }
   }
   if(blocks.get(cell(b.x,b.y))===b){
    blocks.delete(cell(b.x,b.y));routes=null
    if(b.kind==='Wall'||b.kind==='Gate')exterior=null
    if(b.coveredNode)s.nodes.push(b.coveredNode)
   }
  }
  if(charged&&!a.charge){
   const nearby=s.units.filter(u=>u.enemy&&u.hp&&dist(u,b)<=3)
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
  const seen=new Set(),queue=[[-edge,-edge]]
  for(let i=0;i<queue.length;i++){
   const [x,y]=queue[i],key=cell(x,y)
   if(Math.abs(x)>edge||Math.abs(y)>edge||seen.has(key)||flooded.has(key))continue
   const kind=blocks.get(key)?.kind
   if(kind==='Wall'||kind==='Gate')continue
   seen.add(key)
   queue.push([x+1,y],[x-1,y],[x,y+1],[x,y-1])
  }
  return seen
 }
 function wilderness(){
  exterior??=exposedTiles()
  const walls=s.build.filter(b=>b.kind==='Wall'||b.kind==='Gate')
  const clearance=o=>walls.reduce((d,b)=>Math.min(d,dist(o,b)),dist(o,home))
  for(const p of s.players){
   const outside=Math.max(Math.abs(p.x),Math.abs(p.y))>edge+.5||exterior.has(cell(p.x,p.y))
   const d=p.hp&&outside?clearance(p):0
   p.danger=d>=12?3:d>=8?2:d>=4?1:0
   if(!p.danger){p.exposure=0;continue}
   p.exposure=(p.exposure||0)+1
   if(p.exposure<[0,14,10,7][p.danger])continue
   p.exposure=0
   const occupied=new Set([...s.units,...s.camps,...s.chests,...s.treasures].map(o=>cell(o.x,o.y)))
   const foes=s.units.filter(u=>u.enemy)
   const count=Math.min(p.danger,160-foes.length,8-foes.filter(u=>dist(p,u)<9).length)
   for(let i=0;i<count;i++){
    for(let attempt=0;attempt<32;attempt++){
     const angle=random()*Math.PI*2,r=5+random()*2
     const x=Math.round(p.x+r*Math.cos(angle)),y=Math.round(p.y+r*Math.sin(angle))
     const k=cell(x,y)
     if(Math.abs(x)>edge||Math.abs(y)>edge||!exterior.has(k)||blocks.has(k)||occupied.has(k))continue
     if(clearance({x,y})<3||s.players.some(h=>dist(h,{x,y})<4))continue
     const kind=p.danger===3&&i===0?'Ogre':random()<.6?'Imp':'Slime'
     s.units.push({...make(kind,x,y,(kind==='Ogre'?115:50)+8*threatLevel(s.day)),enemy:true,hunt:p.id})
     occupied.add(k);break
    }
   }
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
  for(let i=0;i<Math.min(5,s.players.length+1);i++){
   const d=(i%2?-1:1)*(4+Math.floor(i/2))
   const clamp=n=>Math.max(-edge,Math.min(edge,Math.round(n)))
   const spot=freeSpot(clamp(cart.x+(horizontal?0:d)),clamp(cart.y+(horizontal?d:0)),taken)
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
   s.deliveries++;awardXP(25)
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
  const n=cart.route[0],step=Math.min(s.studies.includes(5) ? .06 : .045,dist(cart,n))
  move(cart,n.x-cart.x,n.y-cart.y,step)
  cart.travel+=step
  if(dist(cart,n)<.001)cart.route.shift()
 }
 function beaconWave(){
  const wave=s.beacon.wave++
  // Attacks enter at the map edge, beyond the buildable area.
  for(const {x,y} of raidSides){
   const count=Math.min(5,s.players.length+(wave>0?1:0))
   for(let i=0;i<count;i++){
    const offset=[0,2,-2,4,-4][i]
    const kind=i===0&&wave>=2?'Ogre':i===1&&wave===3?'Flare':'Imp'
    const hp=(kind==='Ogre'?150:60)+8*threatLevel(s.day)
    s.units.push({...make(kind,x*edge+y*offset,y*edge+x*offset,hp),enemy:true,siege:true})
   }
  }
  announce('Beacon wave '+(wave+1)+' of 4 · All gates under attack')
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
 function mend(site,t){
  s.bag[0]--
  const amount=Math.min(site.max-site.hp,repairPower(s))
  site.hp+=amount
  site.healed=amount+(site.repaired===t?site.healed:0)
  site.repaired=t
 }
 function finishRepair(u){
  delete u.fix
  if(!u.autoFix)return
  delete u.autoFix
  u.post=u.returnPost;delete u.returnPost
  u.path=pathTo(u,u.post);u.marching=!!u.path.length
 }
 // Each job stores a tile key, not a node reference, so it survives JSON saves
 // and can be invalidated when a player harvests or covers the same tile.
 function scheduleGatherers(workers,t){
  const assigned=workers.filter(u=>u.job)
  if(!assigned.length)return
  const nodes=new Map(s.nodes.map(n=>[cell(n.x,n.y),n]))
  const claimed=new Set(assigned.map(u=>u.job.target))
  const threats=s.units.filter(u=>u.enemy&&u.hp&&surveyed(s.sight,u))
  const unsafe=point=>threats.some(f=>dist(f,point)<3.5)
  const shelterSpots=new Set(workers.map(u=>cell(u.post?.x??u.x,u.post?.y??u.y)))
  const rest=s.recallWorkers?'Recalled':s.night||s.left<=recallLead(s)?'Sheltering':''
  const levels=warehouseLevels(s)
  for(const u of assigned){
   const job=u.job,k=job.k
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
      if(n.k!==k||n.ready>t||claimed.has(key)||!surveyed(s.chart,n))continue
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
   if(++job.progress<workerGatherTime(s))continue
   const amount=takeHarvest(s,node,levels)
   s.bag[k]+=amount
   job.total+=amount
   job.progress=0
   delete job.target
   job.state='Searching'
  }
 }
 function dispatchRepairs(workers){
  if(s.bag[0]<=woodReserve)return
  const claimed=new Set(workers.map(u=>u.fix))
  const sites=s.build.filter(b=>b.hp&&b.hp<b.max&&['Wall','Gate'].includes(b.kind)&&!claimed.has(b.id))
  for(const u of workers){
   if(!sites.length)break
   if(u.job||u.fix||u.hold||u.follow||u.marching||u.workSite&&s.build.some(b=>b.id===u.workSite&&b.hp))continue
   sites.sort((a,b)=>a.hp/a.max-b.hp/b.max||dist(u,a)-dist(u,b))
   for(const site of sites){
    const route=pathTo(u,site,new Set())
    if(!route)continue
    u.returnPost=u.post||{x:u.x,y:u.y}
    u.fix=site.id;u.autoFix=true
    u.path=route;u.marching=!!route.length;u.post=route.at(-1)||{x:u.x,y:u.y}
    sites.splice(sites.indexOf(site),1)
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
   mend(target,t)
   shop.serviceAt=t+workshopDelay(shop)
   s.fx.push({x:shop.x,y:shop.y,X:target.x,Y:target.y,t:9,heal:true})
  }
 }
 function step(){
  if(!s.started||s.over)return
  const t=++s.tick,{phase,daylight,cycle,day}=clockAt(s)
  if(s.rules?.limit&&day>s.rules.limit){s.completed=s.over=true;return}
  s.day=day;s.night=phase>=daylight;s.left=Math.ceil(((s.night?cycle:daylight)-phase)/20)
  if(s.calendarDay!==day)startDay()
  if(s.ballot&&t>=s.ballot.end)settleVote()
  if(hasEvent(s,'fire')&&t>=s.worldEvent.next){
   const sites=s.build.filter(b=>b.hp&&b!==home)
   if(sites.length)pick(sites).burning=t+100
   s.worldEvent.next=t+300
  }
  if(t%20===0)for(const b of [...s.build])if(b.burning>=t)hit({enemy:true},b,8,0,false)
  if(!phase){
   const climate=weatherFor(s)
   if(climate.name==='Rain')s.bag[3]+=Math.max(0,Math.min(3,storageLimit(s,3)-s.bag[3]))
   announce(climate.season+' · '+climate.name+' · N for forecast')
  }
  if(s.research&&t>=s.research.end){
   const i=s.research.index
   s.studies.push(i)
   if(ageOf(s)===3)for(const g of s.units.filter(isSoldier))adjustTroop(g)
   delete s.research
   announce(studies[i].name+' complete'+(s.studies.length%2===0?' · '+ages[ageOf(s)]+' Age':'')+(s.studies.length===3?' · Recall unlocked · X':''))
  }
  if(!phase&&s.studies.includes(1)){
   for(const b of s.build)if(b.kind==='Wall'||b.kind==='Gate')b.hp=Math.min(b.max,b.hp+60)
  }
  s.pings=s.pings.filter(o=>o.end>t)
  if(!phase&&!s.camps.some(c=>c.vault==null)&&!s.chests.some(c=>!c.relicCache)){expedition();announce('New camps have appeared')}
  if(!phase){
   if(s.raid.leader&&!s.raid.cleared){
    const survivor=s.units.find(u=>u.id===s.raid.leader)
    if(survivor)delete survivor.captain
    announce('Dawn · The banner escaped')
   }
   planRaid()
  }
  if(s.rules?.waves!==0&&phase>=daylight-600&&phase<=daylight&&!s.raid.pattern)scoutRaid()
  if(s.rules?.waves!==0&&phase===daylight)launchRaid()
  const raid=s.raid
  if(s.night&&raid.reserves&&raid.leader&&s.rules?.waves!==0&&t-raid.start>=reserveDelay){
   const lane=raid.flank||raid
   raid.sent=reserveSize(raid)
   delete raid.reserves
   sendEscorts(lane,raid.sent)
   announce(raidSides[lane.side].name+' · '+raid.sent+' reinforcements'+(raid.cleared?' · Banner captured, force halved':''))
  }
  if(beaconActive(s)&&t-s.beacon.start>=surgeTimes[s.beacon.wave])beaconWave()
  const boss=bossFor(s.day)
  if(s.rules?.boss!==0&&phase===daylight+360&&boss&&!s.units.some(u=>u.kind==='King'&&u.hp)){
   const side=s.day%4===1?1:-1
   const hp=(430+threatLevel(s.day)*80)*(s.players.length+1)/2
   const mod=s.day>100&&s.day%5===0?pick(bossMods):undefined
   s.units.push({...make('King',0,side*edge,hp),enemy:true,boss,mod,roar:t+100,powerAt:t+100})
   announce(bosses[boss][0]+' approaching from the '+(side>0?'south':'north'))
  }
  for(let camp of s.camps){
   if(camp.vault!=null){
    if(!camp.defenders&&camp.room<3&&nearest(camp,s.players,4)&&s.units.length<175){
     camp.room++
     for(let j=0;j<=camp.room;j++){
      const post={x:camp.x+[2,-2,0,0][j],y:camp.y+[0,0,2,-2][j]}
      const elite=j===3
      s.units.push({...make(elite?'Ogre':'Imp',post.x,post.y,elite?320:50+12*camp.room),enemy:true,camp:camp.id,post})
      camp.defenders++
     }
     announce(regions[camp.vault].name+' vault · Chamber '+camp.room+'/3')
    }
    continue
   }
   camp.level??=1
   camp.growthDay??=day
   if(day>camp.growthDay&&camp.level<3&&camp.defenders&&s.units.length<180){
    camp.level++;camp.growthDay=day;camp.hp+=75;camp.max+=75
    const post=freeSpot(camp.x+2,camp.y+(camp.level===2?2:-2),new Set())||{x:camp.x,y:camp.y}
    s.units.push({...make('Ogre',post.x,post.y,135),enemy:true,camp:camp.id,post})
    camp.defenders++
   }
   if(camp.next<=t&&s.units.length<180){
    s.units.push({...make('Imp',camp.x,camp.y,45+5*threatLevel(s.day)),enemy:true})
    camp.next=t+900-150*(camp.level-1)
   }
  }
  wildlifeStep(t)
  maintain(t)
  const workers=villagers(s)
  scheduleGatherers(workers,t)
  if(t%20===0)dispatchRepairs(workers)
  for(const u of workers){
   if(!u.fix)continue
   const site=s.build.find(b=>b.id===u.fix&&b.hp&&b.hp<b.max)
   if(!site||u.autoFix&&(s.bag[0]<=woodReserve||!u.marching&&dist(u,site)>workRadius)){finishRepair(u);continue}
   if(dist(u,site)<=workRadius&&t>=(u.fixAt||0)&&s.bag[0]){
    mend(site,t);u.fixAt=t+40
    if(site.hp===site.max)finishRepair(u)
   }
  }
  for(const b of s.build)if(b.harvest||b.gatherAt){
   b.helpers=Math.min(2,workers.filter(u=>!u.job&&!u.fix&&dist(u,b)<=workRadius).length)
   const key=b.harvest?'harvest':'gatherAt'
   if(b[key]>=t)b[key]-=workSpeed(b)-1
  }
  const levels=warehouseLevels(s)
  const fits=n=>harvestAmount(s,n,levels)>0
  const posts=s.build.filter(b=>b.kind==='Outpost')
  for(const b of posts)if(t>=b.gatherAt){
   const node=nearest(b,s.nodes.filter(n=>n.ready<=t&&dist(n,b)<=postRadius&&fits(n)),Infinity)
   if(node){
    b.lastYield=takeHarvest(s,node,levels);s.bag[node.k]+=b.lastYield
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
   s.bag[k]+=amount
   b.lastYield=amount
   b.harvest=t+400
   b.yieldAt=t
  }
  rations(t)
  if(s.rules?.patrols!==0&&t%20===0)wilderness()
  s.fx=s.fx.filter(f=>--f.t)
  // The assault replaces the first twelve seconds of scattered night spawns.
  const elapsed=phase-daylight
  const interval=Math.max(30,85-threatLevel(s.day)*5)
  const opening=s.day<=8
  const spawn=s.night?elapsed>=240&&elapsed%interval===0&&(opening||cycle-phase>160):phase%320===100
  if(s.rules?.patrols!==0&&spawn){
   // Fractional batches alternate sizes so a second hero increases pressure
   // without doubling it. Leave the last eight seconds for cleanup.
   const extraHero=Math.max(.65,1-.07*Math.max(0,s.day-8))
   const size=s.night?1+extraHero*(s.players.length-1):1
   const batch=s.night?Math.floor(elapsed/interval):0
   const count=Math.floor((batch+1)*size)-Math.floor(batch*size)
   const room=160-s.units.filter(u=>u.enemy).length
   for(let i=0;i<Math.min(count,room);i++){
    let axis=random()<.5,a=random()<.5?-13:13,b=Math.floor(random()*17)-8
    if(blocks.has(cell(axis?a:b,axis?b:a)))continue
    let kind=random()<.18?'Ogre':random()<.5?'Slime':'Imp'
    if(s.night&&(opening?elapsed%400===0:i===0&&elapsed%400<interval))kind='Flare'
    s.units.push({...make(kind,axis?a:b,axis?b:a,(kind=='Ogre'?115:50)+8*threatLevel(s.day)),enemy:true})
   }
  }
  for(const b of s.build)if(b.period&&b.owner&&!b.paused){
   if(s.units.filter(u=>u.source===b.id).length>=capacity(b)){b.next=t+b.period;continue}
   if(t<b.next)continue
   const pos=freeSpot(b.x,b.y,new Set([...s.units,...s.players].map(u=>cell(u.x,u.y))))
   if(!pos)continue
   const kind=b.kind==='Chapel'?'Healer':b.kind==='Lodge'?'Archer':'Guard'
   const g={...make(kind,pos.x,pos.y,kind==='Archer'?70:100),owner:b.owner,source:b.id,lv:b.lv,veteran:b.plan==='Veteran Hall'||b.plan==='Hawkeye Lodge'}
   adjustTroop(g);s.units.push(g)
   b.next=t+b.period
  }
  if(t>=s.nextCaravan&&!s.cart&&!s.night&&!beaconActive(s)&&!s.practice){
   if(phase>daylight*2/3)scheduleCaravan(1)
   else if(!arriveCaravan())s.nextCaravan=t+200
  }
  advanceCaravan()
  let foes=[...s.units.filter(u=>u.enemy),...s.camps.filter(c=>!c.defenders&&(c.vault==null||c.room===3))],guards=s.units.filter(u=>!u.enemy)
  for(let p of s.players){
   if(p.recalling)recall(p,t)
   if(!p.hp){p.gather=null;if(t>=p.back)Object.assign(p,{hp:p.max,x:0,y:2});continue}
   let i=p.input;p.cd--;p.work=''
   if(p.dash?.end>=t)move(p,p.dash.x,p.dash.y,.42)
   else move(p,Math.sign(+i.x||0),Math.sign(+i.y||0),.116*(p.chilled>t?.55:1)*(1+.08*p.talents[0]+(p.relic===0 ? .12 : 0))*trailSpeed(p))
   const pulse=skillActive(p,t)&&(p.skillEnd-t)%20===19
   if(p.profession===3&&pulse){
    let from=p
    const struck=new Set()
    for(let jump=0;jump<3;jump++){
     const target=nearest(from,foes.filter(u=>u.kind!=='Camp'&&!struck.has(u)),(jump?3:abilityRange(p))+.0001)
     if(!target)break
     struck.add(target)
     s.fx.push({x:from.x,y:from.y,X:target.x,Y:target.y,t:8,style:'lightning'})
     hit(p,target,18+4*mastery(p),0,false)
     from=target
    }
   }
   if(p.profession===2&&pulse){
    for(const ally of [...s.players,...guards]){
     if(!ally.hp||ally.hp>=ally.max||dist(p,ally)>4)continue
     ally.hp=Math.min(ally.max,ally.hp+8+3*mastery(p))
     s.fx.push({x:p.x,y:p.y,X:ally.x,Y:ally.y,t:6,heal:true})
    }
   }
   if(i.x||i.y||i.fire||i.e)p.repair=null
   if(i.x)p.face=Math.sign(i.x)
   if(i.x||i.y)p.heading=i.x?{x:p.face,y:0}:{x:0,y:Math.sign(i.y)}
   if(t%20==0&&dist(p,home)<3)p.hp=Math.min(p.max,p.hp+6)
   // Idle auto mode uses the normal harvest timer, never the chest interaction.
   const idle=p.auto&&!i.e&&!i.x&&!i.y&&!i.fire&&!p.swing&&!i.r&&!p.repair&&!p.recalling&&
    !(p.dash?.end>=t)&&!nearest(p,foes,6.01)
   const nearby=idle||i.e?s.nodes.filter(n=>n.ready<=t&&Math.abs(n.x-p.x)<1.5&&dist(n,p)<1.5):[]
   const resource=nearest(p,nearby.filter(fits),1.5)
   const fishing=i.e&&!resource&&!i.x&&!i.y&&!(p.dash?.end>=t)&&onShore(s,p)
   const drinking=idle&&!resource&&onShore(s,p)&&s.bag[3]<storageLimit(s,3)
   if(!resource&&!i.e&&!drinking)p.gather=null
   if(i.e||resource||drinking){
    const treasure=i.e&&nearest(p,s.treasures.filter(o=>!o.looted),1.6)
    if(treasure){
     treasure.looted=true;p.gather=null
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
      announce('Vault relics · +100 XP · +3 of each forge material')
      continue
     }
     s.caches++;awardXP(25)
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
      const amount=takeHarvest(s,n,levels)
      collect(p,goods.map((_,k)=>k===n.k?amount:0))
      p.gather=null;p.work=''
     }
    }
   }else if(i.r||p.repair){
    let b=i.r&&s.cart?.hp&&s.cart.hp<s.cart.max&&dist(p,s.cart)<=2?s.cart:nearest(p,s.build.filter(b=>b.hp<b.max&&(!p.repair||b.id==p.repair)),2.01)
    if(!b||!s.bag[0])p.repair=null
    if(b){p.work='Repairing';if(t%8==0&&t-(p.hurt||-20)>10&&pay(p,[1]))b.hp=Math.min(b.max,b.hp+repairPower(s))}
    else note(p,'No damage nearby')
   }else if(i.fire||p.auto||p.swing){
    const quick=p.profession===1&&skillActive(p,t)
    let range=p.gun?(quick?8:6):1.35,manual=i.fire||p.swing
    let b=nearest(p,foes,range)
    if(manual)b=nearest({x:i.x1,y:i.y1},foes.filter(f=>dist(p,f)<range),1.4)||b
    if(p.cd<=0){
     p.swing=false
     if(b)hit(p,b,heroPower(p,s),quick?(p.gun?5:3):(p.gun?9:6))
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
  for(let b of s.build)if(b.kind=='Tower'){
   if(--b.cd>0)continue
   const f=nearest(b,foes,towerRange(s,b))
   if(f){
    hit(b,f,14*b.lv,18)
    if(b.plan==='Ember Tower'){
     for(const other of foes)if(other!==f&&other.hp&&dist(other,f)<=1.6)hit(b,other,7*b.lv,0,false)
     s.fx.push({x:f.x,y:f.y,X:f.x,Y:f.y,t:8,style:'smash'})
    }
    if(b.plan==='Twin Tower'){
     const second=nearest(b,foes.filter(o=>o!==f),towerRange(s,b))
     if(second)hit({...b,cd:0},second,14*b.lv,18)
    }
   }
  }
  const escorts=new Map()
  for(const g of guards)if(g.follow&&isSoldier(g)){
   const id=g.guide??g.owner
   if(!escorts.has(id))escorts.set(id,[])
   escorts.get(id).push(g)
  }
  for(let g of guards){
   let p=s.players.find(p=>p.id===(g.guide??g.owner)),ranged=g.kind=='Archer'
   g.cd--
   if(g.chilled>t&&t%2)continue
   if(g.hold)continue
   g.post??={x:g.x,y:g.y}
   const squad=escorts.get(p?.id)
   let anchor=g.follow&&p?.hp?p:g.post
   if(anchor===p&&p.formation&&isSoldier(g)){
    const slot=formationSlot(p,squad.indexOf(g),squad.length,edge)
    anchor=freeSpot(slot.x,slot.y,new Set())||p
   }
   const power=troopPower(g)*(ageOf(s)===3?1.2:1)*unitBonus(s,g)*s.strength/100
   const healer=g.kind=='Healer'
   const reach=healer?4:ranged?5:1.3
   const candidates=isVillager(g)?[]:healer?[...s.players,...guards].filter(o=>o.hp<o.max):foes
   const inReach=nearest(g,candidates,reach)
   if(inReach&&g.cd<=0){
    if(healer){
     inReach.hp=Math.min(inReach.max,inReach.hp+boosted(18*power,boon(s,'grace')));g.cd=32
     g.attack=t;g.angle=Math.atan2(inReach.y-g.y,inReach.x-g.x)
     s.fx.push({x:g.x,y:g.y,X:inReach.x,Y:inReach.y,t:5,heal:true})
    }else hit(g,inReach,Math.round((ranged?14:19)*power),ranged?16:10)
   }
   // Complete explicit moves, then intercept threats near the assigned post.
   if(!g.marching){
    const regroup=g.follow&&dist(g,anchor)>5
    if(inReach&&!regroup){g.path=[];continue}
    const target=!regroup&&nearest(g,candidates.filter(o=>dist(o,anchor)<=6),6)
    const dest=target||anchor
    if(!target&&dist(g,anchor)<(anchor===p?1.25:g.follow?.1:.65)){g.path=[];continue}
    const key=cell(dest.x,dest.y)
    if(!g.path?.length||g.goal!==key){
     if(g.unreachable===key&&g.retry>t)continue
     g.path=pathTo(g,dest);g.goal=key
     if(!g.path.length||target&&g.path.length>9){
      g.path=[];g.unreachable=key;g.retry=t+10;continue
     }
     g.unreachable=null
    }
   }
   if(g.path?.length){
    let n=g.path[0]
    if(!pass(n.x,n.y)){
     g.path=pathTo(g,g.path.at(-1))
     if(!g.path.length)g.marching=false
     continue
    }
    const speed=isVillager(g) ? .105 : .128*s.strength/100*trailSpeed(g)
    if(dist(g,n)<=speed){g.x=n.x;g.y=n.y;g.path.shift();if(!g.path.length)g.marching=false}
    else move(g,n.x-g.x,n.y-g.y,speed)
   }
  }
  if(t%80==0)routes=null
  const attackBonus=Math.min(15,threatLevel(s.day))
  const commander=foes.find(f=>f.captain)
  for(let f of foes){
   if(!f.hp||f.kind=='Camp'||f.frozenUntil>t)continue
   let speed=(f.slow>t?.42:1)
   // Keep the opening raid and final wave travel times close to the original.
   if((f.beast||f.captain||f.escort||f.siege||f.kind==='King')&&Math.max(Math.abs(f.x),Math.abs(f.y))>19)speed*=1.65
   if((f.captain||f.escort||f.siege||f.beast||f.kind==='King')&&Math.max(Math.abs(f.x),Math.abs(f.y))>30)speed*=edge/43
   if(f.faction==='goblin'||f.wolf||f.mod==='Haste')speed*=1.3
   if(f.faction!=='wing'&&f.boss!=='dragon'&&f.faction!=='burrow'&&attackBridge(f))continue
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
       hit({...f,cd:0},o,ram?(s.build.includes(o)?52:22):ice?8:13,1,false)
       if(ice&&!s.build.includes(o))o.chilled=t+50
      }
      f.attack=t;f.cd=ram?32:44
      s.fx.push({x:mark.x,y:mark.y,X:mark.x,Y:mark.y,t:7,style:ram?'smash':ice?'freeze':'splash'})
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
   if(f.kind=='King'){
    if(f.exposedUntil>t)continue
    if(!f.rockfall&&!f.wind)bossPower(f,t,guards)
    if(f.rockfall){
     if(t>=f.rockfall){
      // One hit per target, even when several heroes stand together.
      for(const o of [...s.players,...guards,...s.build]){
       if(f.marks.some(m=>dist(m,o)<1.6)&&!(o.dash?.end>=t)){
        if(f.spell==='spider'&&!s.build.includes(o))o.chilled=t+70
        if(f.spell==='dragon'&&s.build.includes(o))o.burning=t+80
        const damage=f.spell==='titan'&&s.build.includes(o)?95:f.spell==='spider'?10:o.kind==='Hero'?32:24
        hit({...f,cd:0},o,damage,1)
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
    if(t>=f.rocksAt){
     const heroes=s.players.filter(p=>p.hp&&dist(p,f)<=10)
     if(heroes.length){
      f.marks=heroes.map(({x,y})=>({x,y}))
      f.rockfall=t+40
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
   if(f.camp){
    let base=s.camps.find(o=>o.id===f.camp)
    if(base){
     // Defenders intercept even long-range attackers but never join regular raids.
     let target=nearest(base,[...s.players,...guards,...s.build.filter(b=>b.kind=='Tower'||b.kind=='Frost')],6.5)
     let dest=target||f.post
     let dx=dest.x-f.x,dy=dest.y-f.y,len=Math.hypot(dx,dy)
     if(target&&len<1.1)hit(f,target,f.kind=='Ogre'?17:8,23)
     else if(len>.12){
      let obstacle=obstacleAt(cell(f.x+.55*dx/len,f.y+.55*dy/len))
      if(obstacle)hit(f,obstacle,12,20)
      else move(f,dx,dy,speed*(f.kind=='Imp'?.081:.057))
     }
     continue
    }
   }
   if(f.role==='mender'&&!(f.healAt>t)){
    const ally=nearest(f,foes.filter(u=>u!==f&&u.hp<u.max&&u.role!=='mender'&&(u.id===f.escort||u.escort===f.escort)),4.01)
    if(ally){
     ally.hp=Math.min(ally.max,ally.hp+18)
     f.healAt=t+50;f.attack=t;f.angle=Math.atan2(ally.y-f.y,ally.x-f.x)
     s.fx.push({x:f.x,y:f.y,X:ally.x,Y:ally.y,t:9,heal:true})
    }
   }
   if(f.siege||f.captain||f.role||f.flank||f.escort&&(f.lane||commander?.hp&&f.escort===commander.id)){
    const escort=!f.captain
    const boosted=commander?.hp&&f.escort===commander.id&&dist(f,commander)<=4
    if(f.lane&&dist(f,f.lane)<.65)delete f.lane
    let goal=nearest(f,[...s.players,...guards],f.role==='breaker'?1.1:2.5)||f.lane||home
    if(acrossWater(f,goal))goal=riverStep(f)
    const dx=goal.x-f.x,dy=goal.y-f.y,len=Math.hypot(dx,dy)||1
    const obstacle=obstacleAt(cell(f.x+.55*dx/len,f.y+.55*dy/len))
    const target=obstacle||(goal.hp&&len<=1?goal:null)
    if(target){
     const damage=f.role==='breaker'?(obstacle?78:12):f.role==='mender'?5:f.siege?(f.kind==='Ogre'?34:15):escort?(boosted?14:9):obstacle?43:22
     hit(f,target,damage+attackBonus,f.role==='breaker'?30:20)
    }else move(f,dx,dy,speed*(f.role==='breaker' ? .043 : f.siege ? .075 : escort ? .052 : .058))
    continue
   }
   const wagon=s.cart?.hp&&f.raider===s.cart.id?s.cart:null
   const quarry=f.hunt&&s.players.find(p=>p.id===f.hunt&&p.hp&&dist(f,p)<11)
   if(f.hunt&&!quarry)delete f.hunt
   let goal=nearest(f,[...s.players,...guards],wagon?1.4:3.5)||wagon||quarry||nearest(f,s.build.filter(b=>['Watchtower','Workshop','Blacksmith','Tower','Outpost','Barracks','Lodge','Farm','Sawmill','Warehouse','Market','Chapel','Frost'].includes(b.kind)),4)
   if(!goal||acrossWater(f,goal))goal=riverStep(f)
   let dx=goal.x-f.x,dy=goal.y-f.y,len=Math.hypot(dx,dy)||1
   let obstacle=obstacleAt(cell(f.x+.55*dx/len,f.y+.55*dy/len))
   if(obstacle||goal.hp&&len<1)hit(f,obstacle||goal,(f.kind=='King'?35:f.kind=='Ogre'?21:9)+attackBonus,20)
   else move(f,dx,dy,speed*(f.kind=='Imp'?.061:f.kind=='King'?.057:.041))
  }
  if(s.cart&&!s.cart.hp)advanceCaravan()
  s.camps=s.camps.filter(o=>o.hp)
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
 return {s,join,leave,input,step,save,arriveCaravan,survey,publicView,configure}
}
match.partySize=partySize
match.landscape=landscape
if(typeof module!='undefined')module.exports=match
