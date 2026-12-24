function classTrim(c,job,level,ms){
 const color=heroClasses[job].color
 if(level>=10){
  for(const d of [-1,1]){
   stroke(c,[[d*.18,-.28],[d*.32,-.35],[d*.24,-.38]],'#40273b',.08)
   stroke(c,[[d*.18,-.28],[d*.32,-.35],[d*.24,-.38]],color,.045)
   if(level>=40)for(let i=0;i<3;i++)oval(c,d*(.32+i*.06),-.44-i*.08+.04*Math.sin(ms/240),.047,.095,color+'ba',d*.55)
  }
  if(level===50)stroke(c,[[-.16,-1.06],[-.09,-.99],[0,-1.12],[.09,-.99],[.16,-1.06]],'#ffdc70',.046)
 }
}
function royalTrim(c,lv,x,y,w,h){
 if(lv<4)return
 c.save();c.translate(x,y);c.scale(w,h)
 const cloth=lv<7?'#c64145':lv<10?'#146a93':lv<13?'#703492':'#0f9882'
 const gold=lv<11?'#ffd477':'#ffefad'
 for(const d of [-1,1]){
  c.save();c.translate(.5+d*.31,.43)
  stroke(c,[[0,.15],[0,-.24]],'#492636',.022)
  stroke(c,[[0,.15],[0,-.24]],gold,.009)
  oval(c,0,-.24,.016,.016,gold)
  c.beginPath();c.moveTo(0,-.219);c.lineTo(d*.13,-.194);c.lineTo(d*.104,-.142);c.lineTo(d*.135,-.085);c.lineTo(0,-.11);c.closePath()
  c.fillStyle=cloth;c.fill();c.lineWidth=.008;c.strokeStyle=gold;c.stroke()
  oval(c,d*.058,-.155,.019,.025,gold)
  if(lv>=7){
   c.translate(d*.075,.3)
   c.fillStyle='#493441';c.fillRect(-.081,-.15,.162,.283)
   c.fillStyle='#d5bb90';c.fillRect(-.072,-.15,.144,.27)
   c.fillStyle='#9f836b';c.fillRect(.02,-.15,.05,.27)
   c.beginPath();c.moveTo(-.102,-.12);c.lineTo(0,-.34-(lv-7)*.016);c.lineTo(.102,-.12);c.closePath()
   c.fillStyle=cloth;c.fill();c.strokeStyle=gold;c.stroke()
   for(const a of [-.039,.025]){c.fillStyle='#493441';c.fillRect(a,-.065,.028,.061);c.fillStyle=gold;c.fillRect(a+.006,-.056,.015,.04)}
   if(lv>=10)stroke(c,[[-.07,.03],[0,.09],[.07,.03]],gold,.019)
  }
  c.restore()
 }
 if(lv>=8){
  const cy=.135
  oval(c,.5,cy,.079,.079,'#3d2245')
  oval(c,.5,cy,.068,.068,gold)
  oval(c,.5,cy,.053,.053,cloth)
  for(let i=0;i<lv-7;i++){
   const a=i*Math.PI/4
   oval(c,.5+.091*Math.cos(a),cy+.091*Math.sin(a),.012,.012,gold)
  }
  if(lv>=14){c.shadowColor='#8dfaff';c.shadowBlur=12}
  stroke(c,[[.473,cy],[.5,cy-.033],[.527,cy],[.5,cy+.033],[.473,cy]],'#beffff',.014)
 }
 c.restore()
}

const heroSheetImage=new Image()
heroSheetImage.src='heroes.png'
function heroSprite(c,profession,step,x,y,w,h){
 if(profession>=4){
  c.save();c.translate(x+w/2,y+h*.86);c.scale(w*.86,h*.86)
  const ok=drawFigure(c,champions,profession-4,1,step)
  c.restore();return ok
 }
 if(!heroSheetImage.naturalWidth)return false
 const col=profession||0
 const row=[0,1,0,2][Math.floor(step||0)%4]
 const sw=heroSheetImage.naturalWidth/4,sh=heroSheetImage.naturalHeight/3
 c.drawImage(heroSheetImage,col*sw,row*sh,sw,sh,x,y,w,h)
 return true
}
// Artwork cells are 256px square. Each pair is the centre of the visible
// glove in that cell, before mirroring the entire actor toward its target.
const actionSheet=new Image()
actionSheet.src='generated_images/exec-fada3aff-261f-427b-bec8-7d540c197ce8.png'
const grips=[
 [192,150,201,148,195,147,230,136],
 [197,151,199,151,190,151,228,142],
 [194,160,196,157,190,158,228,145],
 [193,158,189,155,185,157,225,142],
 [192,155,196,147,193,149,227,139],
 [196,163,196,156,190,156,227,143]
]
function actionFrame(phase,age){
 if(age>=1.55&&age<3.65)return 3
 if(!phase)return 0
 // A short grounded passing pose between the two airborne strides.
 const step=phase/Math.PI
 return step%1<.38?0:1+Math.floor(step)%2
}
function actorWeapon(c,style,tier,aim,pulse,age){
 const ink='#321f24',gold='#ffc45a',metal=gradeColors[tier]||'#c7edff'
 const line=(points,color,width)=>stroke(c,points,color,width)
 c.save()
 if(style==='cut'){
  c.rotate(.44+pulse*(1.48+aim))
  line([[0,.115],[0,-.12]],ink,.072)
  line([[0,.105],[0,-.11]],'#a76531',.036)
  c.beginPath();c.moveTo(-.055,-.095);c.lineTo(-.047,-.49)
  c.lineTo(0,-.61);c.lineTo(.047,-.49);c.lineTo(.055,-.095);c.closePath()
  c.fillStyle=metal;c.fill();c.strokeStyle=ink;c.lineWidth=.026;c.stroke()
  line([[.022,-.13],[.015,-.475],[0,-.55]],'#fffbe1',.018)
  const guard=[[-.115,-.13],[-.07,-.095],[.07,-.095],[.115,-.13]]
  line(guard,ink,.067);line(guard,gold,.036)
  oval(c,0,-.095,.033,.033,'#b53239')
  oval(c,0,.1,.037,.037,gold)
 }else if(style==='arrow'){
  c.rotate(aim)
  const pull=age>=0&&age<2?Math.sin(age*Math.PI/2):0
  const bow=[[-.07,-.39],[.046,-.29],[.098,-.12],[.04,0],[.098,.12],[.046,.29],[-.07,.39]]
  line([bow[0],[-.13-pull*.29,0],bow[6]],'#fff1bd',.016)
  line(bow,ink,.071);line(bow,'#db9044',.042)
  line([[.04,-.085],[.04,.085]],tier?metal:gold,.046)
  if(age<2||age>=5||!Number.isFinite(age)){
   const tip=.45-pull*.29
   line([[tip-.59,0],[tip,0]],'#ffebba',.027)
   line([[tip-.08,-.045],[tip,0],[tip-.08,.045]],metal,.04)
  }
 }else if(style==='dagger'){
  c.rotate(.8+pulse*(.8+aim))
  line([[0,.09],[0,-.32]],ink,.088)
  line([[0,0],[0,-.32]],metal,.05)
  line([[-.09,-.055],[.09,-.055]],gold,.042)
 }else if(style==='oak'||style==='storm'){
  const oak=style==='oak',glow=oak?'#80ff8d':'#77deff'
  c.rotate(.18+pulse*(.82+aim*.48))
  const shaft=[[0,.32],[0,-.46]]
  line(shaft,ink,.076);line(shaft,oak?'#ac6a39':'#7361ba',.042)
  line([[-.106,-.56],[0,-.42],[.106,-.56]],tier?metal:gold,.045)
  oval(c,0,-.565,.085,.117,'#29233d')
  oval(c,0,-.565,.064,.096,glow)
  if(oak)oval(c,-.105,-.45,.078,.032,'#94df53',.6)
  else line([[.02,-.64],[-.028,-.55],[.024,-.55],[-.02,-.49]],'#fff',.023)
  if(pulse>0)oval(c,0,-.565,.17*pulse,.17*pulse,glow+'66')
 }
 c.restore()
}
function actionActor(c,o,row,phase,age,pulse,aim){
 if(!actionSheet.naturalWidth)return false
 const frame=actionFrame(phase,age),hero=row<4
 const style=hero?heroWeapons[row][4+Number(!!o.gun)]:row===5?'arrow':'cut'
 const tier=hero?worn(o,Number(!!o.gun)):0
 const scale=(hero?1.16:1.08)/256
 const x=-[141,156,150,135][frame]*scale
 const rise=phase&&frame!==3?.044*Math.abs(Math.sin(phase)):0
 const y=.11-[240,244,248,244,241,246][row]*scale-rise
 c.drawImage(actionSheet,frame*256+1,row*256+1,254,254,x+scale,y+scale,254*scale,254*scale)

 const grip=grips[row]
 c.save()
 c.translate(x+grip[frame*2]*scale,y+grip[frame*2+1]*scale)
 actorWeapon(c,style,tier,aim,pulse,age)
 c.restore()
 return true
}
function heroPortrait(profession){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=180
 canvas.setAttribute('aria-label',heroClasses[profession].name)
 const paint=()=>heroSprite(canvas.getContext('2d'),profession,0,0,0,180,180)
 if(!paint())(profession>=4?champions.image:heroSheetImage).addEventListener('load',paint,{once:true})
 return canvas
}
const allies=new Image(),monsters=new Image(),royal=new Image()
allies.src='allies.png';monsters.src='monsters.png';royal.src='royal.png'
const runRows={Hero:0,Guard:1,Archer:2,Healer:3,Imp:4,Slime:4,Ogre:5,King:6,Flare:7}
const tiers=['Keep','Barracks','Tower','Gate','Wall','Lodge','Farm','Frost','Chapel','Sawmill']
// Timber hall and lookout share the existing day, night and royal artwork.
function drawOutpost(c,lv,x,y,w,h,night=false){
 c.save();c.translate(x,y);c.scale(w,h)
 function part(kind,x,y,w,h){
  if(night)moonSprite(c,kind,lv,x,y,w,h)
  else if(lv===1||!upgraded(c,kind,lv,x,y,w,h))sprite(c,kind,x,y,w,h)
 }
 part('Tower',.36,.035,.66,.89)
 part('Barracks',0,.32,.75,.67)
 stroke(c,[[.25,.56],[.25,.055]],'#533328',.029)
 stroke(c,[[.244,.52],[.244,.055]],'#f3c775',.012)
 c.beginPath();c.moveTo(.25,.08);c.lineTo(.53,.12);c.lineTo(.45,.21);c.lineTo(.53,.31);c.lineTo(.25,.27);c.closePath()
 c.fillStyle='#107f81';c.fill();c.strokeStyle='#ffe4a2';c.lineWidth=.014;c.stroke()
 c.fillStyle='#fff0ab';c.fillRect(.31,.16,.104,.032);c.fillRect(.346,.124,.032,.104)
 oval(c,.25,.052,.028,.028,'#ffdc75')
 c.restore()
 return true
}
function upgraded(c,k,lv,x,y,w,h){
 if(civicKinds.includes(k)){civicArt(c,k,x,y,w,h);return true}
 if(defenseKinds.includes(k))return defenseArt(c,k,lv,x,y,w,h)
 if(k==='Market')return marketArt(c,lv,x,y,w,h)
 if(k==='Warehouse')return drawWarehouse(c,lv,x,y,w,h)
 if(k==='Outpost')return drawOutpost(c,lv,x,y,w,h)
 let i=k=='Camp'?11:k=='Wall'&&lv>=3?10:tiers.indexOf(k)
 if(i<0||!royal.naturalWidth)return false
 const row=Math.floor(i/4),top=[0,357,708][row]
 c.drawImage(royal,i%4*362+1,top,360,[356,347,372][row],x,y,w,h)
 if(k==='Keep')royalTrim(c,lv,x,y,w,h)
 return true
}
function walk(c,k,step,w,h){
 let row=runRows[k],sheet=row<4?allies:monsters
 if(!sheet.naturalWidth||row==null)return false
 let frame=Math.floor(step)%4
 let bounds=row<4?[0,311,628,938,1254]:[0,307,620,935,1254]
 row%=4
 c.drawImage(sheet,frame*313.5,bounds[row],313.5,bounds[row+1]-bounds[row],-w/2,.22-h,w,h)
 return true
}
// Timber portal, ore seams and a team flag share the same silhouette in the panel and world.
function mineArt(c,o,x,y,t){
 c.save();c.translate(x,y);c.scale(t,t)
 const owned=o.kind==='Mine',large=o.ore>=2
 oval(c,0,.07,.8,.19,'#20393877')
 for(let i=-2;i<=2;i++){
  const h=(large?1.24:.94)-Math.abs(i)*.25
  oval(c,i*.25,-h/2,.29,h*.57,'#394052')
  oval(c,i*.25-.035,-h*.59,.235,h*.42,i%2?'#787586':'#96919a')
 }
 oval(c,0,-.28,.35,.42,'#241f2a')
 for(let i of [-1,1]){
  stroke(c,[[i*.31,.08],[i*.27,-.59]],'#472c29',.15)
  stroke(c,[[i*.31,.08],[i*.27,-.59]],'#bd7847',.085)
  sprite(c,o.ore===4?(i<0?'Silver':'Gold'):o.ore%2?'Silver':'Gold',i*.5-.27,-.41,.54,.54)
 }
 stroke(c,[[-.42,-.61],[.42,-.61]],'#4d312a',.18)
 stroke(c,[[-.41,-.64],[.41,-.64]],'#e2a365',.1)
 if(owned||o.guarded||o.faction){
  stroke(c,[[.24,-.7],[.24,-1.42]],'#4e3530',.05)
  c.fillStyle=owned?'#56e4bd':o.faction?factions[o.faction][2]:'#f25645'
  c.beginPath();c.moveTo(.24,-1.43);c.lineTo(.72,-1.29);c.lineTo(.24,-1.15);c.fill()
 }
 if(o.lv>1)rank(c,o.lv,1.5,1.3)
 c.restore()
}
// Stone courses, a reinforced parapet and a weapon silhouette mark the tower tiers.
function towerTrim(c,b){
 if(b.lv<3)return
 c.save()
 for(let row=0;row<2;row++){
  for(let i=-1;i<=1;i++){
   const x=i*.23+(row ? .045 : 0),y=-.07-row*.14
   c.fillStyle='#313142';c.fillRect(x-.12,y-.08,.24,.16)
   c.fillStyle=(row+i)%2?'#858999':'#aa9c92';c.fillRect(x-.105,y-.066,.21,.124)
   c.fillStyle='#dfd1ae';c.fillRect(x-.105,y-.066,.21,.023)
  }
 }
 if(b.lv>=4){
  stroke(c,[[-.42,-.59],[-.31,-.48],[.32,-.48],[.42,-.59]],'#303344',.14)
  stroke(c,[[-.4,-.6],[-.31,-.51],[.32,-.51],[.4,-.6]],'#ba9160',.065)
  for(const x of [-.28,0,.28])oval(c,x,-.5,.035,.035,'#ffe683')
 }
 c.translate(0,-.88)
 if(b.pathType==='Cannon'){
  stroke(c,[[0,0],[.58,-.27]],'#252534',.24)
  stroke(c,[[0,-.04],[.56,-.31]],'#666782',.1)
  oval(c,.59,-.27,.1,.16,'#dda35b',.42)
  oval(c,.6,-.27,.065,.11,'#272537',.42)
 }else if(b.pathType==='Marksman'){
  stroke(c,[[0,-.24],[.22,0],[0,.24]],'#ffe5a5',.06)
  stroke(c,[[-.13,0],[.52,0]],'#4e3025',.07)
  stroke(c,[[.37,-.09],[.53,0],[.37,.09]],'#fff7ce',.05)
 }else if(b.pathType==='Ice'){
  for(let i=0;i<6;i++){
   c.rotate(Math.PI/3)
   stroke(c,[[0,0],[0,-.3]],'#9df6ff',.055)
   stroke(c,[[-.075,-.22],[0,-.16],[.075,-.22]],'#e2fcff',.035)
  }
 }else if(b.pathType==='Fire'){
  for(const d of [-1,1]){
   oval(c,d*.28,0,.11,.22,'#ed5623',d*.22)
   oval(c,d*.28,.06,.058,.13,'#fff196')
  }
 }else if(b.pathType==='Lightning'){
  stroke(c,[[.13,-.32],[-.12,0],[.09,0],[-.13,.27]],'#603cb8',.15)
  stroke(c,[[.13,-.32],[-.12,0],[.09,0],[-.13,.27]],'#fdf3a2',.075)
 }
 c.restore()
}
function buildingIcon(b){
 const canvas=b.kind==='Mine'?document.createElement('canvas'):icon(b.kind,b.lv)
 if(b.kind==='Mine'){
  canvas.width=canvas.height=128
  mineArt(canvas.getContext('2d'),b,64,110,70)
 }else if(b.lv>1){
  const ctx=canvas.getContext('2d')
  ctx.save();ctx.translate(64,106);ctx.scale(78,78)
  if(b.kind==='Tower')towerTrim(ctx,b)
  rank(ctx,b.lv,1,1,b.pathType);ctx.restore()
 }
 return canvas
}
function rank(c,lv,w,h,pathType){
 let color=['#e4b85c','#77eddf','#e2a3ff','#ff8160'][Math.min(3,lv-2)]
 c.save()
 let x=w*.31,y=-h*.55
 if(lv>=3){
  for(let dir of [-1,1]){
   if(dir<0&&lv<4)continue
   let u=dir*w*.35
   stroke(c,[[u,y],[u,-h*.97]],'#513427',.035)
   c.fillStyle=color;c.beginPath();c.moveTo(u,-h*.97);c.lineTo(u+dir*.25,-h*.89);c.lineTo(u,-h*.81);c.fill()
   oval(c,u,-h*.98,.04,.04,'#ffdf8a')
  }
 }
 if(lv>=5){
  const jewel={Fire:'#ff764b',Ice:'#9deaff',Lightning:'#c7a0ff',Marksman:'#85efac',Cannon:'#feaa78'}[pathType]||color
  const top=-h*.91
  c.save();c.translate(0,top)
  if(lv>=6){
   for(const d of [-1,1]){
    for(let j=0;j<(lv===7?3:2);j++)
     stroke(c,[[0,.08],[d*(.29-j*.04),-.1+j*.11]],'#ffd571',.055)
   }
  }
  c.beginPath();c.moveTo(0,-.23);c.lineTo(.15,0);c.lineTo(0,.2);c.lineTo(-.15,0);c.closePath()
  c.fillStyle=jewel;c.fill();c.lineWidth=.04;c.strokeStyle='#533a39';c.stroke()
  stroke(c,[[-.055,-.01],[0,-.13]],'#fff7cf',.032)
  if(lv>=7)stroke(c,[[-.16,-.28],[-.11,-.18],[0,-.32],[.11,-.18],[.16,-.28]],'#ffcc58',.06)
  c.restore()
 }
 oval(c,x,y,.16,.16,'#203b42');c.lineWidth=.025;c.strokeStyle=color;c.stroke()
 c.fillStyle='#ffefbf';c.font='bold 20px sans-serif';c.textAlign='center'
 c.translate(x,y);c.scale(.01,.01);c.fillText(lv,0,7);c.restore()
}
const frontier=new Image()
frontier.src='frontier.png'
const extra=['King','Chest','Camp','Farm','Frost','Chapel','Healer','Flare','Sawmill']
const atlas=new Image()
atlas.src='atlas.png'
const sprites={Watchtower:29,Snare:30,Workshop:31,Market:27,Villager:28,Warehouse:26,Outpost:25,Hero:0,Guard:1,Archer:2,Imp:3,Slime:3,Keep:4,Barracks:5,Tower:6,Gate:7,Wood:8,Gold:9,Silver:10,Food:11,Water:12,Wall:13,Lodge:14,Ogre:15}
extra.forEach((k,i)=>sprites[k]=16+i)
const dims={Stable:[1.9,1.6],Academy:[1.85,2],'Trading Port':[2,1.7],Tavern:[1.7,1.75],Citadel:[2.45,2.5],'Signal Beacon':[1.25,2.4],Well:[1.35,1.4],Windmill:[1.75,2.15],Infirmary:[1.7,1.65],Refinery:[1.65,1.7],Ballista:[1.6,1.55],Guardian:[2,2.2],Rabbit:[.84,.8],Hen:[.88,.78],Deer:[1.52,1.48],Blacksmith:[1.65,1.65],Watchtower:[1.45,2.17],Workshop:[1.82,1.68],Snare:[1,.94],Market:[1.65,1.5],Villager:[.79,.87],Warehouse:[1.7,1.7],Outpost:[2.05,2.12],King:[2.2,2.2],Camp:[1.95,1.95],Farm:[1.55,1.55],Chapel:[1.6,1.6],Sawmill:[1.5,1.5],Frost:[1.5,1.65],Healer:[.8,.8],Hero:[1.18,1.18],Guard:[.82,.82],Archer:[.85,.85],Keep:[2.9,2.65],Tower:[1.38,1.65],Gate:[1.63,1.55],Wall:[1.21,1.12],Lodge:[1.65,1.65],Barracks:[1.68,1.7],Ogre:[1.3,1.3],Wood:[1.45,1.5],Water:[1.23,1.13],Slime:[.72,.72]}
const size=k=>dims[k]||[1,1]
// Suppress faint rectangular fringes on transparent sprites against dark grass.
// Composite the small tile twice with its own silhouette, then reuse it.
const tileCache=new Map()
function sprite(ctx,k,x,y,w,h){
 if(civicKinds.includes(k))return civicArt(ctx,k,x,y,w,h)
 if(k==='Blacksmith')return smithArt(ctx,x,y,w,h)
 if(defenseKinds.includes(k))return defenseArt(ctx,k,1,x,y,w,h)
 if(k==='Villager')return villagerArt(ctx,x,y,w,h,0)
 if(k==='Market')return marketArt(ctx,1,x,y,w,h)
 if(k==='Warehouse')return drawWarehouse(ctx,1,x,y,w,h)
 if(k==='Outpost')return drawOutpost(ctx,1,x,y,w,h)
 const image=extra.includes(k)?frontier:atlas
 if(!image.complete||!image.naturalWidth)return
 if(!tileCache.has(k)){
  const a=document.createElement('canvas')
  a.width=a.height=256
  const g=a.getContext('2d')
  rawSprite(g,k,0,0,256,256)
  g.globalCompositeOperation='destination-in'
  rawSprite(g,k,0,0,256,256)
  g.globalCompositeOperation='source-over'
  g.drawImage(a,0,0)
  tileCache.set(k,a)
 }
 ctx.drawImage(tileCache.get(k),x,y,w,h)
}
function rawSprite(ctx,k,x,y,w,h){
 if(extra.includes(k)){
  if(!frontier.naturalWidth)return
  let n=extra.indexOf(k),row=Math.floor(n/3)
  ctx.drawImage(frontier,n%3*418,[0,399,830][row],418,[399,431,424][row],x,y,w,h)
  return
 }
 if(!atlas.naturalWidth)return
 let n=sprites[k],a=313.5
 ctx.drawImage(atlas,n%4*a+2,Math.floor(n/4)*a+2,a-4,a-4,x,y,w,h)
}
// Small, high-contrast equipment and spell symbols for talents and research.
function drawUpgradeIcon(c,key,profession){
 c.scale(2,2)
 c.lineJoin=c.lineCap='round'
 const ink='#102136',cream='#fff3c4'
 function shape(d,top,bottom=top,width=3){
  const path=new Path2D(d),g=c.createLinearGradient(0,10,0,55)
  g.addColorStop(0,top);g.addColorStop(1,bottom)
  if(width){c.lineWidth=width;c.strokeStyle=ink;c.stroke(path)}
  c.fillStyle=g;c.fill(path)
 }
 function line(d,color=cream,w=3){
  c.strokeStyle=color;c.lineWidth=w;c.stroke(new Path2D(d))
 }
 const star='M32 4L40 21L59 24L45 38L49 57L32 48L15 57L19 38L5 24L24 21Z'
 switch(key){
  case 'ResearchStone':
   shape('M4 31H40V45H4ZM8 45H55V59H8Z','#fff2cd','#a37557')
   line('M20 32V44M34 46V58',ink,2)
   shape('M12 41L40 11L47 18L20 48Z','#ffdb83','#b35a2e')
   shape('M29 9L39 3L60 23L49 34L34 19Z','#f2ffff','#7392ad')
   line('M37 10L52 24',cream,2)
   break
  case 'ResearchWatch':
   shape('M28 3Q9 25 38 31A20 20 0 1 1 28 3Z','#fff8af','#ffb132')
   shape('M7 57V29H16V36H25V29H35V37H45V29H55V57Z','#d9e5ee','#7987aa')
   shape('M24 57V46Q31 36 38 46V57Z',ink)
   line('M48 9V25M40 17H56',ink,10);line('M48 9V25M40 17H56','#8bffc1',6)
   break
  case 'ResearchMeal':
   for(const x of [18,31,44])line('M'+x+' 20q6 -4 1 -8q-4 -3 1 -7','#fff4d2',3)
   shape('M20 49H44V58H20Z','#fff5b8','#a75632')
   shape('M4 30Q7 55 32 54Q57 55 60 30Z','#f8844f','#922d37')
   shape('M4 30C4 19 60 19 60 30C60 41 4 41 4 30Z','#fff4a8','#ed9723')
   line('M17 29L21 31M36 28L42 29','#639635',4)
   line('M13 41Q32 51 51 41',cream,2)
   break
  case 'ResearchWater':
   shape('M32 3C27 14 17 20 17 28A15 15 0 0 0 47 28C47 20 37 14 32 3Z','#9ffaff','#1889e1')
   line('M29 19Q20 28 27 33','#eaffff')
   shape('M31 57Q9 59 4 36Q25 36 31 57ZM33 57Q39 36 60 36Q55 59 33 57Z','#b4f776','#3caa57')
   line('M17 45L32 57L47 45','#dcff9b',2)
   break
  case 'ResearchCoach':
   shape('M9 39V24Q10 6 26 6H43Q57 6 57 24V39Z','#fff0bb','#dc9c58')
   shape('M10 33V23Q11 11 20 11Q30 11 30 23V33Z','#77412c','#402632')
   line('M33 9Q41 13 41 30','#ae693d')
   shape('M5 30H60L56 45H9Z','#f4b150','#b45427')
   line('M10 36H54','#ffd983',2)
   for(const x of [18,47]){
    c.save();c.translate(x,47)
    shape('M-11 0A11 11 0 1 0 11 0A11 11 0 1 0 -11 0','#875542','#46293b')
    line('M-6 0H6M0 -6V6','#ffcf75')
    c.restore()
   }
   break
  case 'ResearchRange':
   shape('M32 60Q10 35 10 24A22 22 0 1 1 54 24Q54 35 32 60Z','#fff5ae','#e58331')
   shape('M20 35V14H26V20H30V14H35V20H39V14H45V35Z','#286878','#163844',1)
   line('M32 35V29',cream,5)
   break
  case 'TalentPoint':
   shape(star,'#fff6b1','#ed8b23')
   shape('M32 16L36 28L46 31L36 35L32 46L28 35L18 31L28 28Z','#fffbe5','#fff2ae',0)
   break
  case 'TalentSpeed':
   line('M5 20H19M3 29H16M8 38H19','#8bf5ff',4)
   shape('M22 10H46L40 34Q41 39 52 40Q60 42 59 52H14L16 40L24 31Z','#ffcb78','#a54924')
   shape('M20 9H48L46 18H21ZM14 49H59V55H13Z','#fff3b1','#efae44')
   shape('M30 36Q15 37 8 15L31 23Q38 26 30 36Z','#ffffff','#6edbff')
   line('M18 25L29 30M38 24L43 25',cream,2)
   break
  case 'TalentArmor':
   shape('M32 4Q43 12 57 13Q58 46 32 60Q6 46 7 13Q21 12 32 4Z','#fff5be','#cf8225')
   shape('M32 12L50 19Q49 40 32 51Q15 40 14 19Z','#96eaff','#2763af')
   shape('M32 13L49 20Q47 39 32 50Z','#548ed0','#1a3978',0)
   line('M20 23L32 18L44 23M32 19V42',cream)
   break
  case 'TalentHeal':
   shape('M32 57C25 51 3 37 4 22C5 7 22 3 32 16C42 3 59 7 60 22C61 37 39 52 32 57Z','#ff929d','#cd234a')
   line('M12 22Q13 15 20 15','#ffe3cb')
   line('M32 22V40M23 31H41','#fff9d6',7)
   break
  case 'TalentMastery':{
   const glyph=[
    'M32 8L52 16Q51 42 32 54Q13 42 12 16ZM32 17V44M21 26H43',
    'M12 47L49 10M30 11L50 9L48 28M20 39L9 38L5 47L14 46L13 56L24 51Z',
    'M12 50Q4 14 52 8Q54 52 12 50ZM9 54L39 23M25 38L25 27',
    'M34 5L11 35H28L23 59L54 23H36L43 5Z',
    'M13 54L43 12M20 12Q35 18 47 8L55 32Q38 39 20 12Z',
    'M10 10L41 30L33 39ZM54 10L23 30L31 39ZM13 48L27 34M51 48L37 34M16 30L30 44M48 30L34 44',
    'M26 9H38V22H51V34H38V51H26V34H13V22H26Z',
    'M32 54Q2 48 18 20L24 30Q35 20 30 5Q60 25 48 44Q42 53 32 54ZM32 50L31 37L39 44Z',
    'M11 49L36 24L44 32L19 57ZM15 23L32 6L57 30L42 45Z'
   ][profession]
   shape(glyph,heroClasses[profession].color,'#8b70db',5)
   line(glyph,heroClasses[profession].color,2)
   c.translate(32,31);c.scale(.5,.5);shape(star,'#fffbd0','#ffb12b',5)
   break
  }
  case 'TalentDuration':
   shape('M13 9H47Q47 23 35 31Q47 41 47 55H13Q13 41 25 31Q13 23 13 9Z','#d9ffff','#48adbf')
   shape('M19 18H41L30 31ZM17 51L30 39L43 51Z','#fff3ab','#ffac29',0)
   shape('M9 5H51V12H9ZM9 52H51V59H9Z','#ffe891','#c27c31')
   line('M49 23V39M41 31H57',ink,10);line('M49 23V39M41 31H57','#94ffb8',6)
   break
  case 'TalentCooldown':
   line('M50 19A23 23 0 1 0 54 39',ink,12)
   line('M50 19A23 23 0 1 0 54 39','#68e4f4',7)
   shape('M53 4L56 26L34 22Z','#c5ffff','#48b6f1')
   shape('M32 15L19 36H29L26 51L44 28H34L38 15Z','#fffabc','#ffad27',2)
 }
}
function icon(k,lv=1){
 let el=document.createElement('canvas');el.width=el.height=128
 if(k.startsWith('Talent')||k.startsWith('Research')){
  el.setAttribute('aria-hidden','true')
  drawUpgradeIcon(el.getContext('2d'),k,lv-1)
  return el
 }
 if(k==='Road'){
  const c=el.getContext('2d')
  c.lineCap='round'
  for(const [color,width] of [['#915632',46],['#e3ad6c',38],['#efc891',26]]){
   c.beginPath();c.moveTo(28,104);c.bezierCurveTo(20,52,102,90,97,24)
   c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  for(const [x,y] of [[40,87],[61,69],[92,50],[102,33]])oval(c,x,y,7,4,'#bc874b',-.32)
  return el
 }
 if(k==='Bridge'){
  drawBridge(el.getContext('2d'),{x:0,y:0,half:1,vertical:true},64,64,31)
  return el
 }
 function paint(){if(lv>1&&upgraded(el.getContext("2d"),k,lv,0,0,128,128))return;sprite(el.getContext('2d'),k,0,0,128,128)}
 let image=lv>1?royal:extra.includes(k)?frontier:atlas
 if(image.complete&&image.naturalWidth)paint();else image.addEventListener('load',paint,{once:true})
 return el
}
function oval(c,x,y,w,h,color,rot=0){
 c.beginPath();c.ellipse(x,y,w,h,rot,0,Math.PI*2);c.fillStyle=color;c.fill()
}
function stroke(c,points,color,width){
 c.beginPath();for(let [x,y] of points)c.lineTo(x,y)
 c.lineWidth=width;c.strokeStyle=color;c.lineCap='round';c.stroke()
}
function paintRegions(c,r){
 const scale=2400/terrainSpan
 for(const [i,region] of regions.entries()){
  c.save()
  c.rotate(i*Math.PI/2)
  const rim=18*scale
  c.beginPath();c.moveTo(-rim,-rim);c.lineTo(-1200,-1200);c.lineTo(1200,-1200);c.lineTo(rim,-rim);c.closePath();c.clip()
  const blend=c.createLinearGradient(0,-rim,0,-23*scale)
  blend.addColorStop(0,region.color+'00');blend.addColorStop(1,region.color+'ec')
  c.fillStyle=blend;c.fillRect(-1200,-1200,2400,1200)
  for(let j=0;j<1800;j++){
   const y=-rim-r()*(1200-rim),x=(r()*2-1)*y
   c.save();c.translate(x,y);c.rotate(-i*Math.PI/2)
   c.globalAlpha=Math.min(1,(-y-rim)/95)
   if(i===0){
    oval(c,0,0,r()*24+2,r()*6+1,'#faffff72',-.18)
   }else if(i===1){
    oval(c,0,0,6+r()*25,2+r()*4,j%2?'#ffe4a250':'#a153332e',.15)
    if(j%14===0)for(let n=0;n<3;n++)oval(c,r()*10,-r()*5,4,3,'#af6349')
   }else if(i===2){
    oval(c,0,0,r()*35,3+r()*8,'#175e7b40')
    stroke(c,[[-7,1],[0,0],[7,1]],'#a7efe966',1.7)
   }else{
    oval(c,0,0,r()*24,r()*13,'#13443635')
   }
   c.restore()
  }
  c.restore()
 }
}
// Lay the original sandy brush along smooth curves, pinned at gates and decks.
function paintFrontier(c,s){
 const land=landscape(s),scale=2400/terrainSpan
 let seed=s.waterSeed
 const random=()=> (seed=seed*16807%2147483647)/2147483647
 c.save();c.scale(scale,scale)
 function road(a,b,radius,bend){
  const length=dist(a,b)
  if(!length)return
  const dx=(b.x-a.x)/length,dy=(b.y-a.y)/length
  bend=Math.sign(bend)*Math.min(Math.abs(bend),length*.18)
  const count=Math.ceil(length*10)
  for(let i=0;i<=count;i++){
   const t=i/count,u=t*length
   const sway=bend*Math.sin(Math.PI*t)**2
   const slope=bend*Math.PI*Math.sin(2*Math.PI*t)/length
   const x=a.x+dx*u-dy*sway,y=a.y+dy*u+dx*sway
   const w=radius*(.96+.05*Math.sin(u*1.3)+.06*random())
   const turn=Math.atan2(dy,dx)+Math.atan(slope)
   oval(c,x,y,.32,w,'#eaca85',turn)
   oval(c,x,y,.28,w*.84,'#f6d69555',turn)
   const off=(random()-.5)*w*1.65
   oval(c,x-Math.sin(turn)*off,y+Math.cos(turn)*off,.04+random()*.19,random()*.09,random()>.6?'#fff4bd99':'#c1945350',turn)
  }
 }
 for(const [i,d] of raidSides.entries()){
  const at=(depth,lateral=0)=>({x:d.x*depth+d.y*lateral,y:d.y*depth+d.x*lateral})
  const gate=at(d.x?7:4)
  road(at(0),gate,1.1,0)
  const bridge=land.bridges.find(b=>b.stone&&b.vertical===!!d.x&&b.x*d.x+b.y*d.y>0)
  const fork=bridge||at(19,s.setting===4?0:random()*5-2.5)
  const bend=(random()<.5?-1:1)*(1.4+random()*1.45)
  if(s.setting===4){
   road(gate,at(18),1.02,bend*.7)
   road(at(18),fork,1.02,0)
  }else road(gate,fork,1.02,bend)
  const end=at(edge-5,random()*8-4)
  road(fork,end,.78,-bend)
  const village=s.roads?.[i]
  if(village){
   // Turn onto the village path on the bank that actually holds the village.
   let junction=fork
   if(bridge){
    const river=land.rivers.find(r=>r.vertical===bridge.vertical&&r.sign===(d.x||d.y))
    const row=river.rows[edge+(d.x?village.y:village.x)]
    const side=Math.sign((village.x-row.x)*d.x+(village.y-row.y)*d.y)
    junction=at((d.x*fork.x+d.y*fork.y)+side*(bridge.half+1.7),d.x?fork.y:fork.x)
   }
   road(junction,village,.51,bend*.46)
  }
  if(s.roads?.[i+4])road(end,s.roads[i+4],.45,-bend*.4)
 }
 for(const river of land.rivers){
  const decks=land.bridges.filter(b=>!b.stone&&!b.moat&&Math.sign(b.vertical?b.x:b.y)===river.sign)
  for(const b of decks){
   const inland=river.vertical?{x:0,y:b.y}:{x:b.x,y:0}
   road(inland,b,.52,random()*4-2)
   road(b,river.vertical?{x:river.sign*(edge-3),y:b.y}:{x:b.x,y:river.sign*(edge-3)},.46,1.35)
  }
 }
 // Keep collision tiles exact, but trace and soften the whole bank as one curve.
 const banks=riverBanks(land.water)
 const path=new Path2D()
 for(const loop of banks){
  const prev=loop.at(-1)
  path.moveTo((prev.x+loop[0].x)/2,(prev.y+loop[0].y)/2)
  for(let i=0;i<loop.length;i++){
   const p=loop[i],next=loop[(i+1)%loop.length]
   path.quadraticCurveTo(p.x,p.y,(p.x+next.x)/2,(p.y+next.y)/2)
  }
  path.closePath()
 }
 c.lineJoin='round'
 for(const [width,color] of [[.64,'#385a3940'],[.46,'#719750'],[.32,'#a99761'],[.22,'#dfbf80']]){
  c.lineWidth=width;c.strokeStyle=color;c.stroke(path)
 }
 c.save();c.clip(path,'evenodd')
 c.fillStyle='#247f91';c.fillRect(-terrainSpan/2,-terrainSpan/2,terrainSpan,terrainSpan)
 // Translucent glazes fade from green shallows into the deeper current.
 for(let i=24;i>0;i--){
  c.lineWidth=i*.154
  c.strokeStyle=i>12?'#39b5ac10':'#89d6ad18'
  c.stroke(path)
 }
 for(const k of land.water){
  const y=Math.round(k/stride),x=k-y*stride
  for(let j=0;j<5;j++){
   const px=x+random()-.5,py=y+random()-.5
   oval(c,px,py,.14+random()*.66,.025+random()*.12,j%2?'#174c7213':'#b6ffe310',-.14)
  }
 }
 c.lineWidth=.085;c.strokeStyle='#d8ffd898';c.stroke(path)
 c.restore()
 for(const loop of banks)for(let i=0;i<loop.length;i++){
  const {x,y}=loop[i],next=loop[(i+1)%loop.length]
  const a=Math.atan2(next.y-y,next.x-x),nx=Math.sin(a),ny=-Math.cos(a)
  if(land.bridges.some(b=>Math.abs(b.vertical?y-b.y:x-b.x)<.84&&dist(b,{x,y})<4))continue
  if(random()<.52){
   for(let j=0;j<3;j++){
    const u=random()*.58,v=.08+random()*.12
    const px=x+u*Math.cos(a)+nx*v,py=y+u*Math.sin(a)+ny*v,r=.045+random()*.115
    oval(c,px,py+.04,r*1.26,r*.83,'#3949428c')
    oval(c,px,py,r,r*.86,'#68746b')
    oval(c,px-r*.13,py-r*.26,r*.86,r*.59,j===0?'#caba91':'#a8ae91')
   }
  }else{
   const px=x+nx*.21,py=y+ny*.21
   for(let j=-2;j<=2;j++){
    const h=.14+random()*.35
    stroke(c,[[px,py],[px+j*.063,py-h*.72],[px+j*.102,py-h]],j%2?'#3e7643':'#86ad42',.043)
    if(j===0&&random()<.42)oval(c,px,py-h,.044,.1,'#97522f')
   }
  }
  if(random()<.18){
   const px=x-nx*.35,py=y-ny*.35
   oval(c,px,py,.17,.108,'#205f51')
   oval(c,px,py-.04,.158,.09,'#7bb74e')
   oval(c,px+.19,py+.11,.09,.06,'#a0c955')
   if(random()<.45)for(let j=-1;j<=1;j++)oval(c,px+j*.045,py-.114,.045,.078,j?'#f6a2ae':'#fff4cf',j*.7)
  }
 }
 c.restore()
}
// Directed boundary edges keep the water on the right, including around islands.
function riverBanks(water){
 const edges=new Map()
 for(const k of water){
  for(const [neighbor,start,end] of [[-stride,0,1],[1,1,stride+1],[stride,stride+1,stride],[-1,stride,0]]){
   if(water.has(k+neighbor))continue
   if(!edges.has(k+start))edges.set(k+start,[])
   edges.get(k+start).push(k+end)
  }
 }
 const loops=[]
 while(edges.size){
  const first=edges.keys().next().value
  let k=first,loop=[]
  do{
   const y=Math.round(k/stride)
   loop.push({x:k-y*stride-.5,y:y-.5})
   const out=edges.get(k)
   if(out.length===1)edges.delete(k)
   k=out.pop()
  }while(k!==first)
  // Smooth corners without losing the narrow tributaries.
  for(let pass=0;pass<2;pass++)loop=loop.map((p,i)=>{
   const a=loop.at(i-1),b=loop[(i+1)%loop.length]
   return {x:(a.x+p.x*2+b.x)/4,y:(a.y+p.y*2+b.y)/4}
  })
  loops.push(loop)
 }
 return loops
}
function drawBridge(c,b,cx,cy,t,mini=false){
 const r=b.half+.96,stone=b.stone
 c.save();c.translate(cx+b.x*t,cy+b.y*t);c.scale(t,t)
 if(!b.vertical)c.rotate(Math.PI/2)
 if(mini||t<12){
  stroke(c,[[-r,0],[r,0]],'#49352b',1.44)
  stroke(c,[[-r,0],[r,0]],stone?'#eacfa0':'#db934c',1)
  c.restore();return
 }
 let seed=100000+(b.x*173+b.y*293)
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 function shape(points,fill,line='#503226',width=.025){
  c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.closePath();c.fillStyle=fill;c.fill()
  c.strokeStyle=line;c.lineWidth=width;c.stroke()
 }
 function rock(x,y,w,h){
  const notch=.04+rand()*.04
  shape([[x+notch,y],[x+w-.045,y+.012],[x+w,y+.08],[x+w-.025,y+h-.05],[x+w-.085,y+h],[x+.04,y+h-.016],[x,y+h-.08],[x+.012,y+.06]],
   ['#b4a283','#c9b591','#978e7e','#b6ac96'][Math.floor(rand()*4)],'#594837',.022)
  stroke(c,[[x+.04,y+h-.055],[x+w-.066,y+h-.042]],'#7763508c',.047)
  stroke(c,[[x+.036,y+.09],[x+notch,y+.035],[x+w-.07,y+.044]],'#f6e2b298',.035)
  if(rand()<.55)oval(c,x+w*.68,y+h*.47,.045,.019,'#62553f61',-.26)
 }
 c.lineJoin='round'
 oval(c,0,.18,r+.18,.86,'#133d408c')
 for(const side of [-1,1]){
  const y=side*.48
  stroke(c,[[-r,y+.11],[r,y+.11]],'#402824',.29)
  stroke(c,[[-r,y],[r,y]],'#875334',.2)
 }
 c.fillStyle=stone?'#594939':'#45281d';c.fillRect(-r,-.55,r*2,1.17)
 if(stone){
  // Staggered courses and broken capstones on the old causeway.
  for(let j=0;j<4;j++){
   let x=-r
   while(x<r-.03){
    let w=.41+rand()*.33
    if(j%2&&x===-r)w=.27
    if(r-x-w<.22)w=r-x
    rock(x,-.56+j*.28,w,.28)
    x+=w
   }
  }
  for(const side of [-1,1]){
   const y=side*.6,n=Math.ceil(2*r/.59)
   for(let i=0;i<n;i++){
    const x=-r+i*2*r/n
    rock(x,y-.17+rand()*.04,2*r/n,.31)
    if(rand()<.45)for(let j=0;j<4;j++)oval(c,x+j*.06,y+side*(.11+rand()*.06),.055,.043,j%2?'#697e36':'#89a849')
   }
   for(const end of [-1,1]){
    const x=end*(r-.19)
    rock(x-.23,y-.18,.46,.47)
    rock(x-.21,y-.29,.42,.38)
    oval(c,x,y-.11,.108,.082,'#66513a')
    oval(c,x,y-.14,.076,.06,'#edba58')
   }
  }
 }else{
  const n=Math.round(r*6.5),w=2*r/n
  for(let i=0;i<n;i++){
   const x=-r+i*w,y=-.62-rand()*.09,h=.61+rand()*.11
   const skew=(rand()-.5)*.064
   shape([[x+.02,y],[x+w-.03,y+.025],[x+w+skew,h-.045],[x+w-.06,h],[x+skew,h-.02]],
    ['#b66c34','#ce8845','#dc9b50','#c47a38'][Math.floor(rand()*4)])
   stroke(c,[[x+.052,y+.055],[x+.064+skew,h-.1]],'#ffda8799',.031)
   for(let j=0;j<3;j++){
    const q=x+w*(.32+j*.2),start=rand()*.65-.52
    stroke(c,[[q,start],[q+.024,start+.15],[q+skew,start+.31]],'#763b2480',.015)
   }
   for(const side of [-1,1])oval(c,x+w/2,side*.43,.032,.031,'#482f26')
  }
  for(const side of [-1,1]){
   const y=side*.59
   for(const d of [-1,1]){
    c.beginPath();c.moveTo(0,y-.21);c.quadraticCurveTo(d*r*.5,y+.08,d*(r-.12),y-.21)
    c.strokeStyle='#512f20';c.lineWidth=.088;c.stroke()
    c.strokeStyle='#e2b568';c.lineWidth=.043;c.stroke()
   }
   for(const d of [-1,0,1]){
    const x=d*(r-.12)
    shape([[x-.11,y],[x-.1,y-.34],[x+.1,y-.34],[x+.12,y]],'#855130')
    for(const dy of [-.21,-.15])stroke(c,[[x-.11,y+dy],[x+.11,y+dy+.027]],'#efbf74',.044)
    oval(c,x,y-.34,.139,.103,'#4b3022')
    oval(c,x,y-.351,.112,.079,'#edb564')
    oval(c,x,y-.355,.06,.04,'#aa6335')
   }
  }
 }
 if(b.hp&&!mini){
  c.fillStyle='#4d3033';c.fillRect(-.8,-1.18,1.6,.11)
  c.fillStyle='#9ef898';c.fillRect(-.8,-1.18,1.6*b.hp/160,.11)
 }
 c.restore()
}
function drawWaterLife(c,s,cx,cy,t,w,h,ms){
 const land=landscape(s)
 if(reduceNature.matches)ms=0
 c.save()
 c.globalAlpha=1-.48*moonlight
 for(const river of land.rivers){
  for(let i=0;i<river.rows.length;i++){
   const row=river.rows[i],x=cx+t*row.x,y=cy+t*row.y
   if(x< -4*t||y< -4*t||x>w+4*t||y>h+4*t)continue
   const a=i*5.71+ms*.002,b=Math.sin(i*11.3)*.65
   const next=river.rows[i+1]||row,flow=(ms*.00052+i*.31)%1
   const dx=(next.x-row.x)*flow+(river.vertical?b:0)
   const dy=(next.y-row.y)*flow+(river.vertical?0:b)
   oval(c,x+dx*t,y+dy*t,t*(.2+.09*Math.cos(a))*Math.sin(flow*Math.PI),t*.034,'#caffff9c')
  }
 }
 for(const lake of land.lakes){
  const phase=(ms*.00048+lake.x+200)%1
  const x=cx+lake.x*t,y=cy+lake.y*t
  for(let i=0;i<3;i++){
   const a=ms*.00044+i*.31+lake.y,dir=Math.cos(a)>0?1:-1
   const px=x+t*1.9*Math.sin(a),py=y+t*(.88+.34*Math.cos(a)+.13*i)
   const size=t*(i===2?.29:.2)
   oval(c,px,py+size*.25,size*1.2,size*.33,'#e5ffff99')
   oval(c,px,py,size*.79,size*.46,i===2?'#fff7da':'#ffce54')
   oval(c,px+dir*size*.82,py-size*.46,size*.44,size*.14,'#ee9237')
   oval(c,px+dir*size*.56,py-size*.52,size*.41,size*.42,i===2?'#f9ffed':'#ffe171')
   oval(c,px+dir*size*.68,py-size*.62,size*.084,size*.09,'#342f3b')
  }
  oval(c,x,y,t*phase,t*phase*.46,'#ffffff00')
  c.strokeStyle='rgba(207,255,247,'+(1-phase)+')';c.lineWidth=1.5;c.stroke()
  if(phase<.44){
   const jump=Math.sin(phase/.44*Math.PI),px=x+(phase-.22)*t*2
   oval(c,px,y-jump*t*.7,t*.2,t*.086,'#ffe0a1',phase*5-1.1)
  }
 }
 for(const b of [...land.bridges,...s.crossings]){
  const x=cx+b.x*t,y=cy+b.y*t
  if(x< -4*t||y< -4*t||x>w+4*t||y>h+4*t)continue
  drawBridge(c,b,cx,cy,t)
 }
 c.restore()
}
function meadow(s){
 let a=document.createElement('canvas'),c=a.getContext('2d'),seed=13
 a.width=a.height=2400;c.translate(1200,1200)
 const r=()=> (seed=seed*16807%2147483647)/2147483647
 let wash=c.createRadialGradient(0,0,90,0,0,990)
 wash.addColorStop(0,'#bdd470');wash.addColorStop(.46,'#8dbf65');wash.addColorStop(1,'#429673')
 c.fillStyle=wash;c.fillRect(-1200,-1200,2400,2400)
 for(let i=0;i<18000;i++)oval(c,r()*2400-1200,r()*2400-1200,r()*67,r()*18,i%2?'#ffdf540d':'#005c600a',-.3)
 paintRegions(c,r)
 if(!s.waterSeed)for(let j of [0,1]){
  c.save();c.rotate(j*Math.PI/2)
  for(let x=-800;x<800;x+=3){
   let w=30+Math.sin(x*.04)*2+r()*5
   oval(c,x,0,9,w,'#eaca85')
   oval(c,x,0,8,w-5,'#f6d69555')
   oval(c,x,(r()-.5)*54,1+r()*6,r()*3,r()>.6?'#fff4bd99':'#c1945350')
  }
  c.restore()
 }
 for(let i=0;i<74000;i++){
  let x=r()*2400-1200,y=r()*2400-1200
  oval(c,x,y,r()*5,r()*1.4,i%2?'#fffec82b':'#193c4712',-.38)
 }
 // Grass and flowers belong in meadowLife so their size stays relative to heroes.
 if(s.waterSeed)paintFrontier(c,s)
 return a
}
let terrain,terrainKey
function prepareLandscape(s){
 const key=s.width+':'+s.waterSeed
 if(key===terrainKey)return
 terrain=meadow(s)
 moonTerrain=moonMeadow(terrain)
 terrainKey=key
}
const companyColors={Knight:'#4697da',Spearman:'#e78b47',Cavalry:'#c75046',Engineer:'#ddab52',Catapult:'#c28349',Crossbowman:'#6dbb83',Mage:'#a475df',Priest:'#fff0b6'}
// Trace the staggered cell boundaries once at load time. The axe and
// spear cross the nominal grid, so uniform thirds would cut off weapons.
const champions={image:new Image(),tiles:[]}
const houseSlot={Guard:5,Archer:6,Healer:7}
champions.image.onload=()=>{
 const image=champions.image,texture=document.createElement('canvas')
 texture.width=texture.height=1536
 const c=texture.getContext('2d')
 const shapes=[
  [0,0,163,0,163,78,141,105,141,150,0,150],
  [163,0,300,0,300,150,142,150,142,106,164,78],
  [300,0,450,0,450,149,300,149],
  [0,150,150,150,150,295,0,295],
  [150,150,301,150,301,296,150,296],
  [302,149,450,149,450,293,302,293],
  [0,295,149,295,149,450,0,450],
  [150,297,300,297,300,450,150,450],
  [302,293,450,293,450,450,302,450]
 ]
 shapes.forEach((points,i)=>{
  const x=i%3*512,y=Math.floor(i/3)*512
  const xs=points.filter((_,j)=>!(j%2)),ys=points.filter((_,j)=>j%2)
  const left=Math.min(...xs),top=Math.min(...ys)
  c.save();c.translate(x,y);c.scale(3,3);c.translate(-left,-top)
  c.beginPath();xs.forEach((v,j)=>c.lineTo(v,ys[j]));c.clip()
  c.drawImage(image,0,0,450,450);c.restore()
  champions.tiles.push([x,y,3*(Math.max(...xs)-left),3*(Math.max(...ys)-top)])
 })
 champions.texture=texture
}
champions.image.src='champions.png'
// Source rectangles follow the illustrated gutters, which are slightly uneven.
// Prepare the two textures once. Only remove pale matte pixels connected to
// the outer background, preserving white fur inside the ink outlines.
function figureSheet(src,xs,ys,light,cells){
 const image=new Image(),sheet={image,tiles:[],cols:xs.length-1,texture:null}
 image.onload=()=>{
  const texture=document.createElement('canvas')
  const w=texture.width=image.naturalWidth,h=texture.height=image.naturalHeight
  const c=texture.getContext('2d')
  c.drawImage(image,0,0)
  const data=c.getImageData(0,0,w,h),rgba=data.data
  if(light){
   const queue=new Int32Array(w*h)
   let end=0
   function clear(i){
    const j=i*4
    if(!rgba[j+3]||Math.min(rgba[j],rgba[j+1],rgba[j+2])<228)return
    rgba[j+3]=0;queue[end++]=i
   }
   for(let x=0;x<w;x++){clear(x);clear((h-1)*w+x)}
   for(let y=0;y<h;y++){clear(y*w);clear(y*w+w-1)}
   for(let i=0;i<end;i++){
    const k=queue[i]
    if(k%w)clear(k-1)
    if(k%w<w-1)clear(k+1)
    if(k>=w)clear(k-w)
    if(k<w*(h-1))clear(k+w)
   }
  }
  for(let j=3;j<rgba.length;j+=4){
   const a=rgba[j]
   rgba[j]=light?(a?255:0):Math.min(255,Math.max(0,(a-155)*3.5))
  }
  c.putImageData(data,0,0)
  for(let row=0;row<ys.length-1;row++)for(let col=0;col<xs.length-1;col++){
   let left=w,right=0,top=h,bottom=0
   const [x0,y0,x1,y1]=cells?.[sheet.tiles.length]||[xs[col],ys[row],xs[col+1],ys[row+1]]
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    if(rgba[(y*w+x)*4+3]<100)continue
    left=Math.min(left,x);right=Math.max(right,x)
    top=Math.min(top,y);bottom=Math.max(bottom,y)
   }
   sheet.tiles.push([left,top,right-left+1,bottom-top+1])
  }
  sheet.texture=texture
 }
 image.src=src
 return sheet
}
// Wildlife follows the shared simulation clock, without extra network entities.
// The mate, two young and companion accompany the live adult unit.
function familyScene(site,tick,night){
 const t=tick/20,group=site.index,slow=group===3?.42:1
 const alarm=site.active?Math.min(1,Math.max(0,(tick-site.alarmAt)/35)):0
 const returning=site.cleared?Math.max(0,1-(tick-site.peaceAt)/95):0
 const retreat=site.active?(Number.isFinite(alarm)?alarm:1):(returning||0)
 const residents=[]
 for(let i=1;i<5;i++){
  const child=i===2||i===3,friend=i===4
  const slot=group*4+(child?2:friend?3:i)
  const phase=t*slow*(friend?1.05:.56)+(child?1-(i-1)*.5:i)
  const rest=night&&!friend
  const range=rest?.14:friend?1.05:.66
  const dx=Math.cos(phase)
  let x=[0,-1.52,-1.94,-.94,1.84][i]+range*Math.sin(phase)
  let y=[.12,.25,1.15,1.48,.85][i]+range*.43*Math.cos(phase*2)
  const refuge=friend?2.35:-3.05+i*.82
  x+=(refuge-x)*retreat
  y+=(-1.32+(i%2)*.46-y)*retreat
  const airborne=group===2&&(friend||!child&&!rest)
  const hop=friend&&group===3?Math.max(0,Math.sin(phase*3))*.27:0
  const lift=airborne?.28+.12*Math.sin(t*3+i):hop
  const height=[2.08,1.25,.78,.67,.83][i]*(group===3?.82:1)
  residents.push({slot,x,y,height,lift,face:retreat>.5?(x<0?1:-1):dx<0?-1:1,
   wing:airborne?.18*Math.sin(t*(friend?18:5)):0,
   stride:!airborne&&!rest&&retreat<.9&&Math.abs(dx)>.36?phase*9:0})
 }
 return residents.sort((a,b)=>a.y-b.y)
}
const wildPoses=figureSheet('generated_images/exec-d8e8ebeb-f8e5-4470-b317-ea54ed1374ee.png',[0,418,836,1254],[0,418,836,1254],false,[
 [0,0,421,425],[421,0,779,422],[779,0,1254,420],
 [0,425,375,855],[375,422,778,855],[778,420,1254,855],
 [0,855,386,1254],[386,855,814,1254],[814,855,1254,1254]
])
const familyFigures=figureSheet('families.png',[0,360,654,943,1254],[0,337,636,946,1254],false)
// Small drifting snowflakes, embers, petals and fireflies above the native terrain.
const habitatLight=['#f4fcff','#ffad50','#ffbbef','#eaff86']
function drawHabitat(c,site,x,y,T,tick,night){
 const index=site.index
 c.save();c.translate(x,y);c.scale(T,T)
 if(!reduceNature.matches&&!site.active){
  const time=tick/20
  for(let i=0;i<14;i++){
   const seed=i*17.32+site.x*.71+site.y*.53
   const age=(time*(.12+.03*(i%3))+Math.abs(seed))%1
   const dx=3.3*Math.sin(seed)+.48*Math.sin(time+seed)
   const dy=1.45*Math.cos(seed*3)+(index%2?1-age:age)*2.6-1.85
   c.globalAlpha=Math.sin(age*Math.PI)*(night?.91:.7)
   oval(c,dx,dy,index===2?.075:.036,.031,habitatLight[index],seed+time)
  }
  c.globalAlpha=1
 }
 for(const a of familyScene(site,tick,night)){
  c.save();c.translate(a.x,a.y);c.scale(a.face,1)
  oval(c,0,.04,a.height*.43,a.height*.1,'#17233051')
  drawFigure(c,familyFigures,a.slot,a.height,a.stride,a.lift,a.wing)
  c.restore()
 }
 c.restore()
}

const armyFigures=figureSheet('generated_images/exec-986400e3-8958-499f-a24c-574f416d0cb6.png',
 [0,250,503,751,999,1254],[0,253,498,747,996,1254],true)
const frontierFigures=figureSheet('generated_images/exec-85be3efb-240d-4f00-b6a7-87fb4b7c15b4.png',
 [0,312,625,938,1254],[0,308,628,934,1254],false)
const courtRows={goblin:0,orc:1,undead:2,demon:3,ice:4}
const armySlots={Sunblade:3,Legionary:4,Hawkeye:8,Knight:9,Spearman:13,Cavalry:14,Engineer:18,Crossbowman:19,Mage:23,Priest:24}
function paintWhenReady(sheet,c,paint){
 if(sheet.texture||sheet.image.complete)paint()
 else{
  const transform=c.getTransform()
  const draw=()=>{c.save();c.setTransform(transform);paint();c.restore()}
  sheet.image.addEventListener('load',draw,{once:true})
  sheet.image.addEventListener('error',draw,{once:true})
 }
}
// Bounds in a 500-unit design grid, followed by the grounded foot
// anchor and body scale. Raised weapons extend above the normal silhouette.
const strikeSheet=new Image()
strikeSheet.src='strikes.png'
const strikeCells=[
 [10,0,114,125,64,95],[126,36,248,125,173,91],
 [251,44,356,125,305,87],[371,47,500,125,417,87],
 [6,126,108,244,60,108],[126,132,252,244,171,108],
 [255,140,350,242,302,101],[357,145,500,242,405,101],
 [10,244,113,362,65,99],[121,264,249,362,172,99],
 [252,253,344,362,298,104],[355,254,500,362,402,104],
 [0,370,114,486,58,112],[121,370,236,486,179,112],
 [251,374,343,486,298,109],[361,374,497,486,413,109]
]
function paintStrike(c,slot,age,height){
 if(!(age>=0&&age<4.1)||!strikeSheet.naturalWidth||reduceNature.matches)return false
 const [left,top,right,bottom,foot,body]=strikeCells[slot*2+(age>=1.5?1:0)]
 const src=strikeSheet.naturalWidth/500,scale=height/body
 c.drawImage(strikeSheet,left*src,top*src,(right-left)*src,(bottom-top)*src,
  (left-foot)*scale,.1-(bottom-top)*scale,(right-left)*scale,(bottom-top)*scale)
 return true
}
// Keep the upper body registered to the hips. The planted foot sweeps
// back with the ground while the other foot clears it on the return.
function drawFigure(c,sheet,index,height,phase=0,lift=0,wing=0){
 const tile=sheet.tiles[index]
 if(!sheet.texture||!tile||tile[3]<=0)return false
 const [x,y,sw,sh]=tile,w=height*sw/sh,base=.1-lift
 const texture=sheet.texture
 if(wing){
  const side=Math.floor(sw*.29),span=w*side/sw
  c.drawImage(texture,x+side,y,sw-2*side,sh,span-w/2,base-height,w-2*span,height)
  for(const sign of [-1,1]){
   c.save()
   c.translate(sign*(w/2-span),base-height)
   c.transform(1,sign*wing*.47,0,1,0,0)
   c.drawImage(texture,x+(sign>0?sw-side:0),y,side,sh,sign>0?0:-span,0,span,height)
   c.restore()
  }
 }else if(!phase||index===15&&sheet===frontierFigures||sheet===frontierFigures&&[1,7,8,11,14].includes(index)){
  c.drawImage(texture,x,y,sw,sh,-w/2,base-height,w,height)
 }else if(sheet===frontierFigures&&(index===4||index===5)){
  const hop=Math.abs(Math.sin(phase))
  const h=height*(.91+.09*hop)
  c.drawImage(texture,x,y,sw,sh,-w/2,base-h-hop*(index===4?.19:.045),w,h)
 }else{
  const animal=sheet===frontierFigures||index===14
  const split=Math.round(sh*(animal?.81:.78)),leg=height*(sh-split)/sh
  const swing=Math.sin(phase),rise=Math.abs(swing)*.035
  const hip=base-leg-rise
  c.drawImage(texture,x,y,sw,split,-w/2,hip-height+leg,w,height-leg)
  const mid=Math.floor(sw/2)
  for(const side of [-1,1]){
   const start=side<0?0:mid,width=side<0?mid:sw-mid
   const step=side*swing*(animal?.064:.083)
   const clearance=Math.max(0,side*Math.cos(phase))*.075*Math.min(1,phase*2)
   c.save()
   c.translate(0,hip)
   c.transform(1,0,step/leg,1+(rise-clearance)/leg,0,0)
   c.drawImage(texture,x+start,y+split-1,width,sh-split+1,w*(start/sw-.5),-height/sh,w*width/sw,leg+height/sh)
   c.restore()
  }
 }
 return true
}
function regimentArt(c,type,stride,pulse=0,aim=0,age=NaN){
 if(houseSlot[type]!=null)return paintStrike(c,houseSlot[type],age,.98)||drawFigure(c,champions,houseSlot[type],.98,stride)
 // Separate the upright spear at the grip so its tip follows the target.
 if(type==='Legionary'&&pulse&&armyFigures.texture){
  const [x,y,sw,sh]=armyFigures.tiles[armySlots[type]]
  const h=1.05,w=h*sw/sh
  c.save()
  c.beginPath()
  c.rect(-1,-1.4,1+w*.35,1.8)
  c.clip()
  drawFigure(c,armyFigures,armySlots[type],h,stride)
  c.restore()
  c.save()
  c.translate(w*.42,-.34)
  c.rotate(pulse*(Math.PI/2+aim-.16))
  c.drawImage(armyFigures.texture,x+sw*.85,y,sw*.15,sh,-w*.07,.44-h,w*.15,h)
  c.restore()
  return true
 }
 if(type==='Catapult')return drawFigure(c,frontierFigures,15,1.05)
 return drawFigure(c,armyFigures,armySlots[type],type==='Cavalry'?1.18:1.05,stride)
}
function regimentPortrait(u){
 const type=soldierRole(u)
 if(houseSlot[type]==null&&armySlots[type]==null&&type!=='Catapult')return null
 const el=document.createElement('canvas');el.width=el.height=112
 const c=el.getContext('2d')
 c.translate(56,93);c.scale(78,78)
 paintWhenReady(houseSlot[type]!=null?champions:type==='Catapult'?frontierFigures:armyFigures,c,()=>{
  if(!regimentArt(c,type,0)&&u.specialty)specialistArt(c,type)
 })
 return el
}
function specialistArt(c,type,step=0,pulse=0,aim=0){
 const ink='#302637',gold='#ffcf70',steel='#c9e6f0',cloth=companyColors[type]
 const line=(points,color,width)=>{stroke(c,points,ink,width+.045);stroke(c,points,color,width)}
 const gem=(x,y,r,color)=>{oval(c,x,y,r+.025,r+.025,ink);oval(c,x,y,r,r,color);oval(c,x-r*.23,y-r*.32,r*.38,r*.29,'#ffffffaa')}
 const poly=(points,color)=>{
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y)
  c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=.026;c.stroke()
 }
 c.save();c.lineCap='round';c.lineJoin='round'
 if(type==='Catapult'){
  line([[-.55,-.23],[.55,-.23]],'#bc703b',.15)
  line([[-.35,-.24],[0,-.68],[.32,-.24]],'#ecac54',.09)
  for(const d of [-1,1]){
   c.save();c.translate(d*.34,-.1);c.rotate(step*.35)
   gem(0,0,.19,'#824a34')
   for(let i=0;i<3;i++){c.rotate(Math.PI/3);stroke(c,[[-.16,0],[.16,0]],'#dea35c',.044)}
   gem(0,0,.055,steel);c.restore()
  }
  c.save();c.translate(0,-.65);c.rotate(.52+1.3*pulse)
  line([[0,.31],[0,-.56]],'#b8743e',.085)
  line([[-.14,-.56],[0,-.48],[.14,-.56]],gold,.065)
  if(pulse<.4)gem(0,-.67,.13,'#66778b')
  c.restore();gem(0,-.65,.09,steel);c.restore();return
 }
 const mounted=type==='Cavalry',caster=type==='Mage'||type==='Priest'
 if(mounted){
  for(const d of [-1,1])for(const j of [-1,1]){
   const x=.27*d+j*.08
   line([[x,-.28],[x+.13*j*d*step,.1]],j<0?'#683c32':'#995336',.078)
  }
  line([[-.43,-.32],[-.59,-.22],[-.7,-.32+.08*step]],'#56343a',.11)
  oval(c,0,-.31,.47,.22,'#a55836')
  line([[.32,-.33],[.45,-.63],[.65,-.5]],'#be7043',.21)
  poly([[.34,-.6],[.36,-.84],[.48,-.65]],'#ac5b40')
  gem(.5,-.63,.027,ink)
  stroke(c,[[.62,-.6],[.56,-.46],[.08,-.5]],gold,.04)
  c.translate(-.06,-.41);c.scale(.79,.79)
 }else for(const d of [-1,1])line([[d*.11,-.17],[d*(.14+.045*step),.06+d*.06*step]],'#613d36',.098)
 c.translate(0,-.035*Math.abs(step))
 poly([[-.16,-.48],[.16,-.48],[.25,-.04],[-.25,-.04]],cloth)
 stroke(c,[[-.19,-.16],[.19,-.16]],ink,.06)
 gem(0,-.16,.04,gold)
 oval(c,0,-.6,.266,.247,ink);oval(c,0,-.6,.24,.225,cloth)
 oval(c,.028,-.57,.195,.15,caster?ink:'#f1b684')
 for(const x of [-.04,.121])oval(c,x,-.575,.029,.048,caster?gold:ink)
 if(type==='Knight'||mounted){
  poly([[-.23,-.65],[-.18,-.82],[0,-.9],[.21,-.81],[.25,-.65]],steel)
  line([[0,-.86],[-.08,-1],[-.27,-.96]],mounted?cloth:'#df574a',.08)
 }else if(type==='Mage'){
  poly([[-.34,-.69],[-.16,-.85],[-.21,-1.1],[.04,-1.03],[.32,-.69]],cloth)
  gem(.04,-.82,.055,'#72edff')
 }else if(type==='Engineer')line([[-.25,-.69],[.28,-.69]],gold,.062)
 c.save();c.translate(.2+.06*pulse,-.29);c.rotate(aim*.58)
 if(caster){
  line([[.12,.28],[.2,-.53]],gold,.052)
  if(type==='Priest')line([[.06,-.37],[.32,-.37]],gold,.07)
  gem(.2,-.54,.094+.034*pulse,type==='Mage'?'#b78bff':'#58efb1')
 }else if(type==='Crossbowman'){
  line([[-.23,.08],[.45,-.05]],'#a16539',.09)
  line([[.16,-.27],[.32,-.04],[.23,.19]],steel,.044)
  stroke(c,[[.16,-.27],[-.1,0],[.23,.19]],gold,.025)
 }else if(type==='Engineer'){
  c.rotate(.88*pulse);line([[0,.18],[.11,-.4]],'#a96535',.06)
  line([[-.04,-.43],[.25,-.36]],steel,.14)
 }else if(type==='Knight'){
  line([[.05,.1],[.27,-.51]],steel,.08)
  line([[-.04,-.14],[.25,-.05]],gold,.044)
  poly([[-.52,-.13],[-.34,-.2],[-.15,-.13],[-.2,.12],[-.34,.25],[-.48,.12]],'#29649e')
  gem(-.34,0,.074,gold)
 }else{
  line([[-.16,.28],[.38+.15*pulse,-.65]],'#cb8b46',.043)
  poly([[.3+.15*pulse,-.58],[.47+.15*pulse,-.83],[.43+.15*pulse,-.56]],steel)
 }
 c.restore();c.restore()
}
function specialistPortrait(type){
 return regimentPortrait({specialty:type})
}
function courtCitizen(c,key,ms,walking,armed,archer=false,royal=false,phase=0,scout=false){
 const slot=courtRows[key]*5+(armed?(archer?2:1):0)
 if(!scout&&!royal&&drawFigure(c,armyFigures,slot,royal?1.05:armed?1.02:.92,phase))return
 const {color,fur}=courts[key],ink='#342637',cream='#ffebc8'
 const owl=key==='undead',hare=key==='ice',fox=key==='goblin',panda=key==='demon'
 const leg=walking?.078*Math.sin(ms/90):0
 function patch(x,y,w,h,tone,angle=0){
  oval(c,x,y,w+.022,h+.022,ink,angle);oval(c,x,y,w,h,tone,angle)
 }
 function shape(points,tone){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y)
  c.closePath();c.fillStyle=tone;c.fill();c.strokeStyle=ink;c.lineWidth=.022;c.stroke()
 }
 c.save();c.lineJoin='round'
 if(scout){
  const flutter=.07*Math.sin(ms/122)
  shape([[-.15,-.55],[-.65,-.48+flutter],[-.49,-.32],[-.63,-.15+flutter],[0,-.28]],color)
  c.rotate(walking?.14:.04*Math.sin(ms/320))
 }
 if(fox||panda){
  const tail=-.65+.12*Math.sin(ms/300)
  patch(-.34,-.24,.135,.31,fur,tail)
  oval(c,-.46,-.4,.108,.106,cream)
  if(panda)oval(c,-.39,-.31,.13,.055,'#56333a',tail)
 }
 for(const d of [-1,1])patch(d*.112,.033+d*leg,.093,.066,'#72452d')
 c.translate(0,walking?-Math.abs(leg)*.55:Math.sin(ms/360)*.013)
 shape([[-.17,-.49],[.17,-.49],[.26,-.04],[0,.014],[-.26,-.04]],color)
 stroke(c,[[-.215,-.135],[.215,-.135]],'#6d3829',.066)
 oval(c,.025,-.14,.052,.048,'#ffcb5d')
 for(const d of [-1,1])patch(d*.225,-.25-d*leg,.074,.129,fur,d*.35)
 if(armed){
  if(archer){
   stroke(c,[[.26,-.63],[.42,-.31],[.26,.01],[.26,-.63]],'#9c662d',.035)
  }else{
   stroke(c,[[.32,.1],[.32,-.81]],'#624230',.05)
   shape([[.32,-1.03],[.397,-.8],[.32,-.72],[.243,-.8]],'#d7ebee')
   patch(-.24,-.18,.15,.186,'#c88c3c');oval(c,-.24,-.18,.115,.15,color)
  }
 }else{
  patch(.182,-.195,.115,.1,'#a66332');oval(c,.18,-.224,.03,.03,'#ffe074')
 }
 c.translate(.018,-.626)
 for(const d of [-1,1]){
  if(hare){
   patch(.135*d,-.27,.084,.211,fur,.2*d)
   oval(c,.14*d,-.288,.038,.142,'#efac9b',.2*d)
  }else if(fox||owl){
   shape([[.06*d,-.192],[.292*d,-.387],[.287*d,-.048]],fur)
   oval(c,.22*d,-.202,.04,.073,'#724039',d*.4)
  }else patch(.232*d,-.19,.105,.098,panda?cream:fur)
 }
 patch(0,0,.31,.26,fur)
 for(const d of [-1,1]){
  oval(c,.142*d,.065,.143,owl?.15:.102,cream,d*-.34)
  if(!fox&&!hare&&!owl)oval(c,.13*d,-.01,.073,.135,'#392934',-.34*d)
  oval(c,.124*d,-.025,.049,.066,'#211b2a')
  oval(c,.124*d+.012,-.051,.017,.019,'#fff9d8')
 }
 if(owl)shape([[-.05,.055],[0,.145],[.05,.055]],'#ffb658')
 else{
  oval(c,0,.099,.106,.071,cream)
  oval(c,.012,.056,.047,.032,ink)
 }
 if(scout){
  if(fox)shape([[-.38,-.13],[-.11,-.38],[.32,-.14]],'#236047')
  else if(owl)for(const d of [-1,1])patch(d*.132,-.028,.107,.095,'#7857a4aa')
  else if(hare)patch(0,-.17,.32,.07,'#57bbd9')
  else if(panda)shape([[-.42,-.12],[0,-.39],[.42,-.12]],'#edac50')
  else{
   patch(0,-.19,.34,.12,'#ac6c32')
   patch(.02,-.16,.085,.085,'#ffec93')
  }
  stroke(c,[[-.25,.16],[0,.27],[.24,.18]],'#ad3031',.09)
 }else if(royal){
  shape([[-.154,-.19],[-.215,-.35],[-.082,-.291],[0,-.431],[.092,-.29],[.217,-.35],[.154,-.19]],'#ffcb48')
  oval(c,0,-.27,.039,.045,'#d34532')
 }else{
  stroke(c,[[-.21,.206],[0,.265],[.2,.203]],color,.062)
  oval(c,0,.255,.037,.037,'#ffd66a')
 }
 c.restore()
}
// Foreign masonry and timberwork, drawn in hundredths of a tile.
function realmArchitecture(c,key,tick,night){
 const {color,sigil}=courts[key],ink='#392b34',gold='#ffcf73'
 const [roof,stone,trim]=[
  ['#216348','#dba777','#96cb75'],['#80502d','#a59388','#e5bd77'],
  ['#55427b','#a098bb','#c9aefa'],['#a83632','#e2a372','#ff9863'],['#316a94','#c4dce1','#f4fcff']
 ][houses.indexOf(key)]
 function paint(fill,w=3){c.fillStyle=fill;c.fill();c.lineWidth=w;c.strokeStyle=ink;c.stroke()}
 function box(x,y,w,h,fill,r=3){
  c.beginPath();c.roundRect(x,y,w,h,r);paint(fill)
 }
 function shape(fill,...points){
  c.beginPath();for(const p of points)c.lineTo(...p)
  c.closePath();paint(fill)
 }
 function cap(y,r){
  if(key==='ice'){
   c.beginPath();c.arc(0,y,r*.85,Math.PI,2*Math.PI);paint(roof)
   for(const d of [-1,1])stroke(c,[[0,y-r*.8],[d*r*.4,y-r*.45],[d*r*.48,y]],trim,5)
  }else if(key==='orc'){
   box(-r,y-28,2*r,28,roof)
   for(let j=-1;j<=1;j++)box(j*r*.76-r*.2,y-40,r*.4,19,stone)
  }else if(key==='demon'){
   shape(roof,[-r,y-20],[-r*.57,y-23],[0,y-59],[r*.57,y-23],[r,y-20],[r-12,y],[-r+12,y])
  }else{
   const h=key==='undead'?r*1.42:r*.84
   shape(roof,[-r,y],[0,y-h],[r,y])
   shape(trim,[-r,y],[0,y-h],[-r*.51,y])
   if(key==='undead')oval(c,0,y-h,6,6,gold)
  }
  box(-r,y-6,2*r,10,trim)
 }
 function pennant(x,y){
  stroke(c,[[x,y],[x,y-48]],ink,4)
  shape(color,[x,y-46],[x+43,y-42+4*Math.sin(tick*.12+x)],[x+33,y-31],[x+42,y-17],[x,y-20])
  c.textAlign='center';c.font='bold 19px serif';c.fillStyle=ink;c.fillText(sigil,x+16,y-25)
 }
 function turret(x,y,r){
  c.save();c.translate(x,y)
  box(-r,-92,r*2,104,stone)
  box(-r-4,-4,2*r+8,16,roof)
  box(-6,-67,12,31,night?gold:ink,6)
  cap(-86,r+10);c.restore()
 }
 function piece(kind,x,y,scale=1,locked=false){
  c.save();c.translate(x,y);c.scale(scale/100,scale/100)
  oval(c,0,7,kind==='Wall'?55:83,15,'#34262947')
  if(kind==='Wall'){
   box(-52,-67,104,90,stone,1)
   for(let i=0;i<3;i++){
    const y=-50+i*24
    stroke(c,[[-51,y],[51,y]],'#5d414777',3)
    for(const x of i%2?[0]:[-25,25])stroke(c,[[x,y],[x,y+23]],'#5d414777',3)
   }
   box(-53,-78,106,16,trim)
   for(const x of [-35,0,35])box(x-12,-95,24,23,stone)
  }else if(kind==='Tower'){
   turret(0,0,46);pennant(0,-139)
  }else if(kind==='Gate'){
   box(-61,-94,122,106,stone)
   box(-36,-74,72,91,ink,34)
   for(const d of [-1,1])turret(62*d,0,24)
   box(-51,-101,102,19,roof);pennant(0,-101)
   for(let i=-2;i<=2;i++)stroke(c,[[i*11,-67],[i*11,locked?8:-47]],gold,4)
  }else{
   const farm=kind==='Farm',market=kind==='Market',armory=kind==='Barracks'
   if(armory)for(const d of [-1,1])turret(d*55,-16,24)
   box(-60,-82,120,87,stone)
   box(-58,-14,116,20,roof)
   for(const d of [-1,1])box(d*45-9,-59,18,27,night?gold:ink,8)
   box(-18,-47,36,52,ink,15)
   cap(-78,72)
   if(market){
    for(let i=-3;i<=3;i++)box(21*i-11,-67,22,30,i%2?color:'#fff0b7',6)
    box(-72,-20,144,26,'#945039')
    for(let i=-3;i<=3;i++)oval(c,i*19,-26,9,10,i%2?'#ec6942':'#bdd45d')
   }else if(farm){
    for(const d of [-1,1])for(let i=0;i<5;i++){
     const x=d*(26+i*12)
     stroke(c,[[x,7],[x,-25]],'#776424',4)
     oval(c,x,-24,6,14,gold,d*.25)
    }
    c.save();c.translate(-27,-94);c.rotate(tick*.022)
    for(let i=0;i<4;i++){c.rotate(Math.PI/2);box(-6,-53,15,46,'#f4cf8a')}
    oval(c,0,0,10,10,ink);c.restore()
   }else if(armory){
    for(const d of [-1,1])stroke(c,[[d*27,-43],[-d*27,-99]],'#f9ecd2',8)
    shape(color,[-21,-83],[21,-83],[17,-56],[0,-44],[-17,-56])
   }else if(kind==='Chapel'){
    turret(0,-49,21);oval(c,0,-55,15,15,gold)
   }else if(kind==='Warehouse'){
    for(const x of [-61,-31,35]){box(x,-25,29,29,'#af6f39');stroke(c,[[x,-24],[x+27,2]],gold,3)}
   }else pennant(30,-106)
  }
  c.restore()
 }
 return {piece,turret,pennant}
}
// Residents commute along the same dry streets on every client.
function kingdomStreets(c,city,X,Y,T,tick,night,hero){
 const {piece}=realmArchitecture(c,city.faction,tick,night)
 c.save();c.translate(X,Y);c.scale(T,T)
 const streets=city.town.map(b=>({...b,dx:b.x-city.x,dy:b.y-city.y}))
 const land=landscape(s),edge=(s.width-1)/2
 const open=(x,y)=>Math.max(Math.abs(city.x+x),Math.abs(city.y+y))<=edge&&!land.water.has(cell(city.x+x,city.y+y))
 const radius=6
 const sides=[[1,0],[0,1],[-1,0],[0,-1]]
 const built=side=>citySide(city,side)
 for(const [side,[dx,dy]] of sides.entries()){
  if(!built(side))continue
  let n=0
  while(n<radius&&open(dx*(n+1),dy*(n+1)))n++
  stroke(c,[[0,0],[dx*n,dy*n]],'#cf9d5db0',1.55)
  stroke(c,[[0,0],[dx*n,dy*n]],'#ebc483',1.4)
 }
 for(const b of streets){
  stroke(c,[[0,0],[b.dx,b.dy]],'#ebc483',.68)
 }
 oval(c,0,0,1.85,1.24,'#ddbd82')
 if(city.project){
  const b=city.project,x=b.x-city.x,y=b.y-city.y
  const pct=Math.min(1,Math.max(0,(tick-b.start)/(b.finish-b.start)))
  stroke(c,[[0,0],[x,y]],'#dbb97e',.48)
  c.save();c.translate(x,y)
  c.fillStyle='#916948';c.fillRect(-.76,-.15,1.52,.33)
  const top=-.3-pct
  for(const d of [-1,1]){
   stroke(c,[[d*.68,0],[d*.68,top-.12]],'#56372b',.1)
   stroke(c,[[d*.68,0],[-d*.68,top]],'#b78247',.08)
  }
  for(let i=0;i<=Math.floor(pct*4);i++)stroke(c,[[-.75,-.22*i],[.75,-.22*i]],'#efc077',.14)
  stroke(c,[[-.72,-1.64],[.72,-1.64]],'#382934',.14)
  stroke(c,[[-.72,-1.64],[-.72+1.44*pct,-1.64]],'#ffe488',.09)
  c.translate(.65,.06);c.scale(-.72,.72)
  courtCitizen(c,city.faction,tick*50,true,false,false,false,tick*.28)
  c.rotate(.48*Math.sin(tick*.45))
  stroke(c,[[.2,-.2],[.53,-.74]],'#674329',.07)
  stroke(c,[[.39,-.82],[.67,-.66]],'#475262',.14)
  c.restore()
 }
 const perimeter=ramparts(s,city)
 for(const kind of ['Wall','Gate','Tower'])for(const b of perimeter)if(b.kind===kind){
  const x=b.x-city.x,y=b.y-city.y
  if(!b.hp){
   for(let i=-1;i<=1;i++)oval(c,x+i*.31,y+.08*i,.17,.12,'#826b62')
   continue
  }
  piece(kind,x,y,1,closedRampart(city,b))
  if(b.hp<b.max){
   stroke(c,[[x-.43,y-1.2],[x+.43,y-1.2]],'#352133',.13)
   stroke(c,[[x-.43,y-1.2],[x-.43+.86*b.hp/b.max,y-1.2]],'#ff966b',.082)
  }
 }
 if(city.alarm?.until>tick){
  const {x,y}=city.alarm,dx=x-city.x,dy=y-city.y
  const bob=.1*Math.sin(tick*.32)
  for(const d of [-1,1]){
   const top=-2.55+bob+(d+1)*.18
   const points=[[dx-.3,dy+top],[dx,dy+top+.2],[dx+.3,dy+top]]
   stroke(c,points,'#5a2423',.17);stroke(c,points,'#ffbb54',.09)
  }
 }
 for(const [i,b] of streets.entries()){
  const x=b.dx,y=b.dy,angle=Math.atan2(y,x)
  if(b.kind==='Gate')continue
  c.save()
  if(b.disabled)c.globalAlpha=.48
  piece(b.kind,x,y)
  c.restore()
  if(!b.disabled&&b.kind!=='Gate'){
   const cycle=(tick+i*61)%300
   const progress=night?.89:Math.min(.9,.13+Math.abs(cycle-150)/140)
   c.save();c.translate(x*progress-.28*Math.sin(angle),y*progress+.28*Math.cos(angle))
   c.scale((cycle<150?-1:1)*Math.sign(x||1)*.72,.72)
   oval(c,0,.11,.38,.12,'#33252157')
   courtCitizen(c,city.faction,tick*50,!night,false,false,false,night?0:tick*.32+i)
   if(b.kind==='Farm'||b.kind==='Market')oval(c,.26,-.2,.14,.12,b.kind==='Farm'?'#ffc346':'#ac562c')
   c.restore()
  }
 }
 for(const w of city.crew||[]){
  if(w.rest||!w.route.length)continue
  const elapsed=Math.max(0,tick-w.start),back=elapsed>=w.span
  const step=Math.max(0,Math.min(w.route.length,(back?2*w.span-elapsed:elapsed)/12))
  const j=Math.floor(step),a=w.route[j-1]||city,b=w.route[j]||a
  const x=a.x+(b.x-a.x)*(step-j),y=a.y+(b.y-a.y)*(step-j)
  c.save();c.translate(x-city.x,y-city.y)
  c.scale((back?-1:1)*(b.x<a.x?-.8:.8),.8)
  courtCitizen(c,city.faction,tick*50,true,false,false,false,tick*.31)
  if(w.carry)oval(c,.27,-.3,.19,.13,{wood:'#ad6635',gold:'#ffdb52',food:'#e96a45'}[w.type])
  c.restore()
 }
 c.restore()
 c.save();c.textAlign='center';c.font='bold 13px sans-serif';c.lineWidth=4;c.strokeStyle='#1d3037'
 for(const b of streets){
  if(!['Farm','Market','Barracks'].includes(b.kind)||peaceful(city)&&!b.occupied)continue
  const near=dist(hero,b)<1.25
  const label=uiText(b.kind)+' · '+(b.occupied?'⚑ +2 '+uiText(b.kind==='Farm'?'Food':b.kind==='Market'?'Gold':'Wood'):b.disabled?'×':near?Math.max(0,4-Math.floor((tick-(b.since??tick))/20))+'s':uiText('Occupy for 4s'))
  const x=X+b.dx*T,y=Y+b.dy*T+18
  c.fillStyle=b.disabled?'#ccc':near?'#ffeb86':'#ffbc98'
  c.strokeText(label,x,y);c.fillText(label,x,y)
 }
 c.restore()
}
// Architecture in hundredths of a tile. Outposts and convoys share the capital's craft.
function courtHall(c,o,x,y,t,ms){
 const key=o.faction||o.house,{color,sigil}=courts[key],lv=o.level||1
 const ink='#41283a',gold='#ffce71',light='#ffefbc',wood='#a45331'
 const clock=ms/500+(o.id||0),sway=Math.sin(clock)
 const cart=o.role==='supply',post=o.bastion
 c.save();c.translate(x,y);c.scale(t/100,t/100);c.lineJoin='round'
 function finish(fill){
  c.fillStyle=fill;c.fill();c.lineWidth=3;c.strokeStyle=ink;c.stroke()
 }
 function box(x,y,w,h,fill,r=4){
  c.beginPath();c.roundRect(x,y,w,h,r);finish(fill)
 }
 function poly(fill,...pts){
  c.beginPath();for(const [x,y] of pts)c.lineTo(x,y)
  c.closePath();finish(fill)
 }
 function wheel(x,y,r,a){
  c.save();c.translate(x,y);c.rotate(a)
  for(const [radius,tone] of [[r+3,ink],[r,wood],[r-6,'#553332']])oval(c,0,0,radius,radius,tone)
  for(let i=0;i<4;i++){c.rotate(Math.PI/4);stroke(c,[[-r,0],[r,0]],gold,4)}
  oval(c,0,0,6,6,light);c.restore()
 }
 function spire(x,y,w,h){
  poly('#4499b6',[x-w,y],[x-w,y-h*.58],[x,y-h],[x+w,y-h*.58],[x+w,y])
  poly('#cafaff',[x-w,y-h*.58],[x,y-h],[x,y-6])
 }
 function eaves(x,y,w){
  poly('#a73434',[x-w,y-12],[x-w*.53,y-17],[x,y-45],[x+w*.53,y-17],[x+w,y-12],[x+w-10,y],[x-w+10,y])
  stroke(c,[[x-w+5,y-9],[x,y-6],[x+w-5,y-9]],gold,4)
 }
 function stone(x,y,w,h){
  box(x,y,w,h,'#948587')
  for(let i=0;i<3;i++)box(x+i*w*.38,y-14,w*.24,20,'#d2b497')
  for(let j=1;j<h/22;j++)stroke(c,[[x+2,y+j*21],[x+w-2,y+j*21]],'#675664',3)
 }
 if(cart){c.translate(0,-22);c.scale(.56,.56)}
 else if(post)c.scale(.46,.68)
 oval(c,0,8,134,25,'#16233955')
 if(!post&&(o.stage??0)>=2){
  const {turret}=realmArchitecture(c,key,ms/50,typeof s!=='undefined'&&s.night)
  for(const d of [-1,1])turret(d*104,-65,32)
  box(-126,-99,252,100,'#907579')
 }
 if(lv>1)box(-129,-10,258,27,'#9e7970')
 if(cart){
  box(-116,-69,232,70,wood)
  if(key==='orc')wheel(0,-76,54,0)
  else if(key==='ice')for(let i=-2;i<=2;i++)spire(i*40,-45,21,93-17*Math.abs(i))
  else if(key==='demon')eaves(0,-62,131)
  else if(key==='undead'){
   oval(c,0,-62,68,68,'#644991')
   oval(c,0,-95,26,26,gold);oval(c,10,-101,23,23,'#644991')
  }else for(let i=-2;i<=2;i++)box(i*43-21,-110,43,64,i%2?light:color,14)
  box(-134,-28,268,44,'#b43638')
  box(-30,-52,60,58,color)
  c.fillStyle=ink;c.textAlign='center';c.font='bold 38px serif';c.fillText(sigil,0,-10)
  for(const d of [-1,1])wheel(d*78,23,30,o.travel*3||0)
  c.restore();return
 }
 if(post){
  poly('#865342',[-73,10],[-47,-135],[47,-135],[73,10])
  for(const d of [-1,1])stroke(c,[[d*51,0],[-d*41,-90]],gold,9)
  box(-84,-135,168,46,color)
  if(key==='orc')stone(-90,-153,180,38)
  else if(key==='ice')for(const i of [-1,0,1])spire(i*56,-130,29,i?42:68)
  else if(key==='demon')eaves(0,-135,109)
  else if(key==='undead'){
   oval(c,0,-139,48,45,'#6c4987')
   oval(c,0,-146,22,22,light);oval(c,10,-152,19,19,'#6c4987')
  }else poly('#267558',[-101,-131],[0,-193],[101,-131])
  stroke(c,[[0,-112],[65*Math.sin(clock*.6),-96]],ink,15)
  c.restore();return
 }
 let peak=-150,door=0
 if(key==='goblin'){
  door=44
  box(-108,-77,127,80,wood)
  box(-20,-95,129,99,'#df994e')
  poly('#257158',[-38,-78],[44,-153],[127,-78],[108,-70],[44,-121],[-19,-70])
  poly(light,[-16,-78],[44,-125],[105,-78])
  oval(c,44,-93,13,13,ink);oval(c,44,-93,9,9,gold)
  for(let j=0;j<6;j++){
   const a=-122+j*19
   box(a,-92,19,42+sway*3,j%2?light:'#ce5332',8)
   oval(c,a+9,-19,10,10,j%2?'#f69436':'#b0d960')
  }
  box(-121,-13,116,14,'#f5b86a')
  stroke(c,[[-64,-94],[-64,-133]],ink,5)
  for(const d of [-1,1]){
   const a=-64+d*30,b=-130+d*8*sway
   stroke(c,[[-64,-130],[a,b]],gold,5)
   stroke(c,[[a-13,b+23],[a,b],[a+13,b+23]],ink,2)
   oval(c,a,b+23,16,6,gold)
  }
 }else if(key==='orc'){
  peak=-106
  stone(-119,-115,57,122);stone(62,-115,57,122);stone(-65,-88,130,92)
  box(-48,-67,96,17,'#c47942')
  wheel(-84,-33,42,clock*.36)
  for(let i=0;i<3;i++)box(78,-27-i*20,26,19,wood)
 }else if(key==='undead'){
  peak=-178
  poly('#675285',[-51,3],[-29,-128],[29,-128],[51,3])
  poly('#443260',[-70,-91],[0,-177],[70,-91])
  for(const d of [-1,1]){
   const a=d*80
   oval(c,a,-48,39,39,'#8066ae')
   box(a-38,-49,76,52,'#b095bd')
   box(a-44,-57,88,12,gold)
   const angle=clock*d
   c.beginPath();c.ellipse(0,-117,68,18,d*.37,0,7);c.strokeStyle=gold;c.lineWidth=3;c.stroke()
   oval(c,63*Math.cos(angle),-117+d*24*Math.cos(angle)+17*Math.sin(angle),7,7,light)
  }
  oval(c,0,-121,18,18,gold);oval(c,7,-126,15,15,'#443260')
 }else if(key==='demon'){
  box(-90,-76,180,80,wood);box(-53,-116,106,48,'#e28144')
  eaves(0,-111,84);eaves(0,-66,129)
  for(const d of [-1,1]){
   const a=d*105+6*sway
   stroke(c,[[d*106,-67],[a,-35]],ink,4)
   box(a-14,-51,28,36,'#eb4731',13);box(a-7,-47,14,27,gold,6)
   stroke(c,[[a,-15],[a,-5]],gold,5)
  }
 }else{
  peak=-135
  for(const d of [-1,1]){
   spire(94*d,0,24,108);spire(124*d,4,14,61)
   for(let i=0;i<4;i++){
    const p=(ms/2100+i*.25)%1
    oval(c,d*(94+18*Math.sin(clock+i)),-85-p*70,4*(1-p),4*(1-p),light)
   }
  }
  oval(c,0,-57,75,75,'#397a9c');oval(c,-12,-64,56,62,'#93deec')
  box(-75,-63,150,66,'#e9e4de');box(-83,-72,166,16,'#fffefa')
  spire(0,-65,15,49)
 }
 for(const d of [-1,1]){
  const a=door+d*(key==='goblin'?42:37)
  box(a-7,-42,14,24,light,6)
  if(lv>=3)box(d*114-8,-61,16,57,color)
  if(lv>=4)spire(d*114,-60,12,31)
 }
 if(!post&&(o.stage??0)>=5){
  const {turret}=realmArchitecture(c,key,ms/50,false)
  for(const d of [-1,1])turret(d*122,5,22)
 }
 box(door-21,-52,42,58,ink,18);box(door-15,-44,30,48,wood,14)
 stroke(c,[[door,-41],[door,3]],ink,3);oval(c,door+6,-16,3,3,gold)
  stroke(c,[[0,peak+10],[0,peak-48]],ink,5)
  poly(color,[0,peak-48],[63,peak-44+sway*5],[50,peak-30],[63,peak-14+sway*5],[0,peak-17])
  c.fillStyle=ink;c.textAlign='center';c.font='bold 24px serif';c.fillText(sigil,24,peak-23)
  if(o.hp<o.max){
   stroke(c,[[-49,39],[49,39]],ink,9)
   stroke(c,[[-49,39],[-49+98*o.hp/o.max,39]],peaceful(o)?'#89ecc1':'#ff937e',6)
  }
 c.restore()
}
// In simulation ticks. Anticipate briefly, strike on tick two, then ease out.
function strikePose(age){
 if(age<=0||age>=7)return 0
 if(age<1)return -.32*Math.sin(age*Math.PI/2)
 if(age<2)return -.32+1.32*Math.sin((age-1)*Math.PI/2)
 return ((7-age)/5)**2
}
function drawItem(c,o,x,y,T,ms,walking,motion={},joined=false){
 let k=o.kind||goods[o.k],[w,h]=size(k),unit=o.aid||o.enemy&&k!='Camp'||o.owner&&!o.period||k=='Hero'
 c.save();c.translate(x,y);c.scale(T,T)
 // Extend adjoining wall art upward while keeping its foot on the same tile.
 if(joined){c.translate(0,.13);c.scale(1,1.31);c.translate(0,-.13)}
 if(k==='Villager'){
  ambientPose(c,o,k,ms,walking)
  const tool=workerTool(o,s)
  const cycle=reduceNature.matches?.3:(s.tick+subTick)/(tool==='hammer'?20:24)+o.id*.37
  if(tool){
   const site=s.build.find(b=>b.id===(o.fix||o.workSite||o.station))
   if(site&&site.x<o.x)c.scale(-1,1)
  }
  villagerArt(c,-w/2,.22-h,w,h,walking?motion.stride:0,tool,cycle)
  c.restore()
  if(o.hp<o.max){
   stroke(c,[[x-.3*T,y-.69*T],[x+.3*T,y-.69*T]],'#16383b',6)
   stroke(c,[[x-.3*T,y-.69*T],[x+(.6*o.hp/o.max-.3)*T,y-.69*T]],'#a7f698',4)
  }
  return
 }
 if(k!='Wall')oval(c,-.06,.12,w*.42,.115,'#1845394d',-.05)
 ambientPose(c,o,k,ms,walking)
 const age=s.tick-o.attack+subTick
 const attacking=unit&&age>=0&&age<7
 const angle=Number.isFinite(o.angle)?o.angle:0
 const aim=attacking?Math.atan2(Math.sin(angle),Math.abs(Math.cos(angle))):0
 const active=unit&&(walking||k=='Flare')&&!(o.frozenUntil>s.tick)
 const phase=active&&!reduceNature.matches?(motion.stride||0)*Math.PI/2:0
 const pulse=attacking?strikePose(age):0
 if(o.chilled>s.tick)oval(c,0,0,.51,.18,'#7cdfffaa')
 if(unit){
  if(o.lift)c.translate(0,-o.lift)
  if(k=='Flare')c.translate(0,-.25)
  const direction=attacking||o.cast||o.lord&&!o.roaming?Math.cos(angle):motion.face||o.face||1
  if(direction<0)c.scale(-1,1)
  const magic=k==='Healer'||o.role==='mender'||o.specialty==='Mage'
  const ranged=o.gun||k==='Archer'||o.specialty==='Catapult'
  const spear=o.specialty==='Spearman'||o.company==='Legion Hall'||o.specialty==='Cavalry'
  const lunge=pulse*(magic?0:ranged?-.095:spear?.31:.2)
  c.translate(lunge*Math.cos(aim),lunge*Math.sin(aim)-(magic?.11:k==='Imp'?.13:0)*pulse)
  c.rotate(pulse*(magic?-.055:ranged?-.105:k==='Ogre'?.29:spear?.095:.17))
  if(k==='Slime')c.scale(1+.3*pulse,1-.28*pulse)
  if(o.wind>s.tick)c.rotate(-.32*(1-(o.wind-s.tick)/30))
 }
 if(o.faction&&!courtKey(o)){
  c.strokeStyle=factions[o.faction][2];c.lineWidth=.043
  oval(c,0,.07,.43,.14,c.strokeStyle+'4d');c.stroke()
  if(o.faction==='wing'){
   c.translate(0,-.22+.06*Math.sin(ms/130))
   for(const d of [-1,1])oval(c,d*.4,-.4,.29,.11,'#c5f4ff',d*.7*Math.sin(ms/95))
  }
  if(o.faction==='burrow'&&!o.surfaced)c.globalAlpha=.48
 }
 const house=courtKey(o)||((o.sponsor||o.role==='scout')&&o.house)
 if(courts[house]&&!o.bastion&&k!=='Camp'){
  const armed=!!(o.war||o.aid||o.conquest||o.relief||!peaceful(o)||o.attack!=null||k==='Ogre'||k==='Archer'||k==='Guard')
  const scout=o.role==='scout',heavy=k==='Ogre',bow=k==='Archer'||o.role==='forager'
  c.save()
  if(heavy)c.scale(1.24,1.18)
  if(o.role==='mender')c.translate(0,-.09+.05*Math.sin(ms/190))
  if(!(house==='undead'&&armed&&!scout&&!o.sponsor&&actionActor(c,o,bow?5:4,phase,age,pulse,aim)))
   courtCitizen(c,house,ms,walking,armed&&!scout&&!['mender','artillery'].includes(o.role),bow,false,phase,scout)
  if(o.conquest||o.war||o.relief||o.siege){
   stroke(c,[[-.36,-.12],[-.36,-1.19]],'#553125',.04)
   stroke(c,[[-.36,-1.08],[-.72,-1.05+.05*Math.sin(ms/180)]],courts[house].color,.19)
  }
  c.restore()
  h=1.22
 }else if((o.specialty||o.company||isSoldier(o))&&regimentArt(c,soldierRole(o),phase,pulse,aim,age)){
  h=o.specialty==='Cavalry'?1.4:1.25
  if(o.lv>1&&!isSoldier(o))rank(c,o.lv,w,h)
 }else if(o.specialty){
  specialistArt(c,o.specialty,Math.sin(phase),pulse,aim)
  h=1.46
 }else{
 const dressed=k==='Hero'&&(o.profession>=4
  ?(paintStrike(c,o.profession-4,age,1.12))||drawFigure(c,champions,o.profession-4,1.12,phase)
  :actionActor(c,o,o.profession??0,phase,age,pulse,aim))
 if(dressed){
  classTrim(c,o.profession??0,heroRank(o,s),ms)
  // A small, class-coloured accent shows the active set without covering the face.
  if(skillActive(o,s.tick)){
   const color=heroClasses[o.profession].color
   oval(c,0,.115,.44,.1,color+'45')
   oval(c,0,.1,.36,.09,color+'38')
  }
 }else if(o.role==='artillery'||o.battery&&(o.captain||o.siege))siegeEngine(c,o,phase,s.tick+subTick)
 else if(o.lord)lordBody(c,o,ms,walking)
 else if(o.boss&&o.boss!=='bear'){
  if(!bossActor(c,o,ms,phase,s.tick+subTick))championArt(c,o.boss,ms,walking)
 }
 else if(o.mirror||o.shade){
  c.globalAlpha=.78
  sprite(c,o.mirror?'Hero':'Guard',-.5,-.85,1,1)
  oval(c,0,-.35,.43,.57,'#9848ef55')
 }else if(o.wolf){
  oval(c,0,-.22,.42,.23,'#667688')
  for(const d of [-1,1]){
   const dx=d*.2
   stroke(c,[[dx,-.17],[dx+d*.08*Math.sin(phase),.1]],'#34465a',.11)
   stroke(c,[[.27+dx,-.43],[.22+dx,-.74],[.34+dx,-.55]],'#49596c',.08)
  }
  oval(c,.26,-.4,.29,.25,'#9aafbe')
  oval(c,.31,-.43,.05,.05,'#172b41')
  oval(c,.54,-.31,.09,.07,'#15263d')
 }else if(civicKinds.includes(k))civicArt(c,k,-w/2,.22-h,w,h,o,ms)
 else if(o.species!=null){wildernessArt(c,o,ms,walking,phase);h=1.3}
 else if(o.beast){beastArt(c,o,ms,walking,phase);h=1.45}
 else{
 const elite=k=='Camp'||o.lv>1
 const alternate=defenseKinds.includes(k)||k==='Market'||k==='Warehouse'||k==='Outpost'||tiers.includes(k)||k=='Camp'||k=='Wood'||k=='Water'
 const ready=alternate&&moonlight>0&&moonSheets[+(!!elite)]?.complete&&moonSheets[+(!!elite)].naturalWidth
 if(!ready||moonlight<1){
  c.save()
  if(ready)c.globalAlpha=1-moonlight
  if(k=='Wall'){c.fillStyle='#997747';c.fillRect(-.49,-.62,.98,.74)}
  if(!(elite&&upgraded(c,k,o.lv,-w/2,.22-h,w,h))&&!(active&&walk(c,k,k=='Flare'?ms/105:motion.stride,w,h)))
   sprite(c,k,-w/2,.22-h,w,h)
  c.restore()
 }
 if(ready){
  c.save();c.globalAlpha=moonlight
  moonSprite(c,k,o.lv,-w/2,.22-h,w,h);c.restore()
 }
 }
 if(o.burning>=s.tick||o.ignited>=s.tick){
  for(let i=-1;i<=1;i++){
   const h=.29+.11*Math.sin(ms/110+i*2)
   oval(c,i*.24,-.48-h,.19,h,'#fe5f27',i*.2)
   oval(c,i*.24,-.46-h*.7,.1,h*.74,'#ffdf56')
  }
 }
 if(o.bandit){
  oval(c,0,-.5,.35,.065,'#ae3545')
  oval(c,-.27,-.24,.16,.17,'#ffd151')
 }
 if(k==='Tower')towerTrim(c,o)
 if(o.lv>1&&!isSoldier(o))rank(c,o.lv,w,h,o.pathType)
 if(k==='Archer'&&attacking){
  c.save();c.translate(.23,-.29);c.rotate(aim)
  const pull=attacking?Math.max(0,1-Math.abs(age-1)):0
  c.beginPath();c.arc(-.16,0,.39,-1.13,1.13);c.strokeStyle='#e4a850';c.lineWidth=.05;c.stroke()
  stroke(c,[[0,-.35],[-pull*.26,0],[0,.35]],'#ffefd4',.023)
  if(pull)stroke(c,[[-pull*.26,0],[.38,0]],'#fff1ba',.035)
  c.restore()
 }
 if((k==='Healer'||o.role==='mender')&&attacking){
  stroke(c,[[.24,0],[.34,-.6-pulse*.24]],'#deb474',.05)
  oval(c,.34,-.6-pulse*.24,.09+.08*pulse,.09+.08*pulse,'#6bffbd')
 }
 if(k==='Guard'){
  c.save();c.translate(.18,-.23);c.rotate(aim)
  oval(c,.05,0,.16,.23,'#ffd26d');oval(c,.05,0,.12,.19,'#215b78')
  c.translate(.46*pulse,0);stroke(c,[[-.22,.1],[.48,.1]],'#9d673a',.055)
  stroke(c,[[.4,.04],[.59,.1],[.4,.16]],'#ffefcd',.06)
  c.restore()
 }
 if(k==='Hero'&&worn(o,3)){
  oval(c,-.22,-.18,.145,.19,'#29394d')
  c.strokeStyle=gradeColors[worn(o,3)];c.lineWidth=.032;c.stroke()
  oval(c,-.22,-.18,.043,.043,gradeColors[worn(o,3)])
 }
 if(k==='Hero'&&!dressed){
  const hand=weaponKit(o)[4+Number(!!o.gun)]
  if(hand){
   c.save();c.translate(w*.28,-.27)
   actorWeapon(c,hand,worn(o,Number(!!o.gun)),aim,pulse,age)
   c.restore()
  }
 }
 }
 c.restore()
 if(o.hp<o.max||k=='Hero'){
  let top=y-(h-.15)*T
  if(o.woundedUntil>s.tick){
   // A crossed healing symbol lasts exactly as long as the healer lockout.
   const cx=x+.42*T,r=.075*T
   oval(c,cx,top,r*1.6,r*1.6,'#471d30')
   stroke(c,[[cx-r,top],[cx+r,top]],'#ffefcc',r*.68)
   stroke(c,[[cx,top-r],[cx,top+r]],'#ffefcc',r*.68)
   stroke(c,[[cx-r,top+r],[cx+r,top-r]],'#ff5757',r*.62)
  }
  stroke(c,[[x-.32*T,top],[x+.32*T,top]],'#12353b',7)
  stroke(c,[[x-.32*T,top],[x+(-.32+.64*o.hp/o.max)*T,top]],peaceful(o)||o.aid?'#7ceec4':o.enemy||wounded(o)?'#ff8266':'#9fec88',4)
 }
}

// A two-tailed standard with a gold diamond marks the raid leader at any zoom.
function siegeEngine(c,o,phase,t){
 const progress=o.rockfall?Math.max(0,Math.min(1,1-(o.rockfall-t)/40)):0
 const pull=progress<.4?progress/.4:Math.max(0,1-(progress-.4)*7)
 const wood='#985535',ink='#341e27',brass='#ffd075'
 function beam(x,y,X,Y,width,color=wood){
  stroke(c,[[x,y],[X,Y]],ink,width+.045)
  stroke(c,[[x,y],[X,Y]],color,width)
 }
 oval(c,0,.05,.79,.14,'#17162c66')
 sprite(c,o.battery?'Ogre':'Imp',-.84,-.98,.82,.87)
 beam(-.55,-.26,.63,-.26,.19)
 beam(-.21,-.3,.11,-.77,.11)
 beam(.43,-.3,.11,-.77,.11)
 c.save();c.translate(.11,-.74);c.rotate(.54-1.52*pull)
 beam(-.46,0,.61,0,.083,'#dd9350')
 oval(c,-.43,0,.15,.13,ink);oval(c,-.43,-.02,.12,.09,brass)
 if(progress<.42){
  oval(c,.58,-.1,.14,.14,ink);oval(c,.56,-.13,.099,.092,'#8792a4')
 }
 beam(.45,0,.69,0,.08)
 c.restore()
 oval(c,.11,-.74,.09,.09,brass)
 for(const x of [-.39,.4]){
  c.save();c.translate(x,-.115);c.rotate(phase)
  oval(c,0,0,.213,.213,ink);oval(c,0,0,.175,.175,'#b67141')
  oval(c,0,0,.132,.132,'#57302c')
  for(let i=0;i<3;i++){c.rotate(Math.PI/3);stroke(c,[[-.15,0],[.15,0]],'#d5925a',.04)}
  oval(c,0,0,.065,.065,brass);c.restore()
 }
}
function battleDamage(c,o,x,y,T,ms){
 const ratio=o.hp/o.max
 if(ratio>=.72||!o.hp)return
 c.save();c.translate(x,y);c.scale(T,T)
 const sign=o.id%2?1:-1
 c.scale(sign,1)
 const crack=[[.07,-.62],[-.04,-.46],[.08,-.38],[-.13,-.18]]
 stroke(c,crack,'#f9cf9266',.062);stroke(c,crack,'#352334cb',.034)
 if(ratio<.4){
  for(let i=0;i<3;i++){
   const a=(ms/1700+o.id*.31+i/3)%1
   c.globalAlpha=.54*(1-a)
   oval(c,.04+.22*a*a,-.55-.98*a,.08+.14*a,.09+.15*a,'#423646')
  }
 }
 c.restore()
}
function banner(c,x,y,t,ms,tint='#ae234e'){
 c.save();c.translate(x,y);c.scale(t,t)
 const wave=Math.sin(ms*.005)*.06
 stroke(c,[[0,.04],[0,-1.39]],'#2c182a',.066)
 stroke(c,[[0,.04],[0,-1.39]],'#e4a759',.03)
 oval(c,0,-1.4,.065,.065,'#ffdf80')
 c.beginPath();c.moveTo(.02,-1.32)
 c.quadraticCurveTo(.33,-1.39,.75,-1.28+wave)
 c.lineTo(.56,-1.05+wave);c.lineTo(.74,-.8+wave)
 c.quadraticCurveTo(.33,-.91,.02,-.8);c.closePath()
 c.fillStyle=tint;c.fill();c.strokeStyle='#ffd195';c.lineWidth=.027;c.stroke()
 c.translate(.29,-1.08+wave*.35);c.rotate(Math.PI/4)
 c.fillStyle='#ffdc84';c.fillRect(-.107,-.107,.214,.214)
 c.fillStyle='#782246';c.fillRect(-.05,-.05,.1,.1)
 c.restore()
}

// Rising sparks mark the signal above the keep throughout the defense.
function drawBeacon(c,x,y,T,ms,won){
 c.save();c.translate(x,y-2.28*T);c.scale(T,T)
 const color=won?'#64ffe3':'#ffc74a'
 const beam=c.createLinearGradient(0,0,0,-5)
 beam.addColorStop(0,color+'cb');beam.addColorStop(1,color+'00')
 c.fillStyle=beam;c.beginPath();c.moveTo(-.09,0);c.lineTo(-.52,-5);c.lineTo(.52,-5);c.lineTo(.09,0);c.fill()
 for(let i=0;i<18;i++){
  const t=(ms/1800+i*.618)%1
  c.globalAlpha=1-t
  oval(c,Math.sin(t*6+i)*(.16+t*.4),-t*3,.033,.055,'#fff8cd')
 }
 c.globalAlpha=1
 c.rotate(Math.PI/4);c.fillStyle=color;c.fillRect(-.14,-.14,.28,.28)
 c.fillStyle='#fffbea';c.fillRect(-.085,-.085,.17,.17)
 c.restore()
}

// The canopy colors match the three contracts. Wheel rotation uses distance traveled.
function wagonArt(c,x,y,T,job,travel=0){
 c.save();c.translate(x,y);c.scale(T,T)
 const ink='#442c2a'
 function panel(x,y,w,h,r,color){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()
  c.lineWidth=.032;c.strokeStyle=ink;c.stroke()
 }
 oval(c,0,.09,.82,.18,'#0a232c66')
 stroke(c,[[-.52,-.13],[-.97,-.08]],ink,.08)
 panel(-.65,-.53,1.29,.46,.06,'#a65730')
 panel(-.68,-.49,1.37,.13,.03,'#e19845')
 panel(-.7,-.22,1.4,.12,.03,'#db8743')
 for(const dx of [-.51,.5])panel(dx-.045,-.52,.09,.4,.02,'#684337')
 // Curved canvas roof with striped awning and brass trim.
 c.beginPath();c.moveTo(-.7,-.51);c.quadraticCurveTo(-.7,-1.13,-.38,-1.13)
 c.lineTo(.35,-1.13);c.quadraticCurveTo(.68,-1.13,.68,-.51);c.closePath()
 c.save();c.clip()
 const cloth=c.createLinearGradient(0,-1.13,0,-.51)
 cloth.addColorStop(0,'#fff9ce');cloth.addColorStop(.26,'#f6d59d');cloth.addColorStop(1,'#bb7954')
 c.fillStyle=cloth;c.fillRect(-.73,-1.15,1.5,.7)
 c.fillStyle=job.color
 for(let i=-2;i<=2;i++)c.fillRect(.32*i-.084,-1.15,.168,.71)
 c.restore();c.lineWidth=.046;c.strokeStyle=ink;c.stroke()
 for(let i=0;i<8;i++)panel(-.7+i*.174,-.58,.174,.16,.06,i%2?'#ffda95':job.color)
 panel(-.15,-.5,.3,.32,.055,job.color)
 c.fillStyle='#ffe39b';c.save();c.translate(0,-.34);c.rotate(Math.PI/4);c.fillRect(-.07,-.07,.14,.14);c.restore()
 for(const dx of [-.42,.42]){
  c.save();c.translate(dx,-.065);c.rotate(travel/.23)
  oval(c,0,0,.24,.24,ink);oval(c,0,0,.195,.195,'#e1a456');oval(c,0,0,.146,.146,'#674232')
  for(let i=0;i<3;i++){c.rotate(Math.PI/3);stroke(c,[[-.17,0],[.17,0]],'#e2a357',.035)}
  oval(c,0,0,.066,.066,ink);oval(c,0,0,.038,.038,'#ffe899')
  c.restore()
 }
 c.restore()
}
function wagonIcon(job){
 const el=document.createElement('canvas');el.width=144;el.height=124
 wagonArt(el.getContext('2d'),78,99,75,job)
 return el
}
// Heraldry stays legible at a distance, even when a raider turns.
function raidInsignia(c,o,x,y,T,ms){
 c.save()
 c.translate(x,y);c.scale(T,T)
 if(o.role==='scout'){
  c.translate(.16,-.63)
  c.rotate(o.reportAt?-.22:.23+.24*Math.sin(ms/420))
  stroke(c,[[-.15,.06],[.39,-.17]],'#39243a',.17)
  stroke(c,[[-.14,.05],[.39,-.17]],'#e1a451',.1)
  oval(c,.39,-.17,.082,.105,'#7bf8fc')
  oval(c,0,-.6,.15,.15,'#703349')
  stroke(c,[[0,-.68],[0,-.59]],'#ffe388',.045)
  oval(c,0,-.535,.024,.024,'#ffe388')
 }else if(o.role==='artillery'){
  c.translate(.12,-.08)
  stroke(c,[[-.3,0],[.44,0]],'#482831',.21)
  stroke(c,[[-.24,0],[.41,0]],'#b56b37',.12)
  stroke(c,[[-.16,-.07],[.38,-.68]],'#472534',.15)
  stroke(c,[[-.16,-.07],[.38,-.68]],'#f4b24e',.08)
  oval(c,.38,-.7,.19,.15,'#412630')
  oval(c,.38,-.75,.14,.14,'#ff7038')
  oval(c,.38,-.76,.08,.08,'#ffdb79')
  for(const dx of [-.23,.32]){
   oval(c,dx,.04,.15,.15,'#392537')
   oval(c,dx,.04,.095,.095,'#cb8551')
   oval(c,dx,.04,.045,.045,'#604040')
  }
 }else if(o.role==='shield'){
  c.translate(.23,-.28)
  c.beginPath();c.moveTo(0,-.34);c.lineTo(.29,-.23);c.quadraticCurveTo(.3,.17,0,.34)
  c.quadraticCurveTo(-.3,.17,-.29,-.23);c.closePath()
  const metal=c.createLinearGradient(-.3,0,.3,0)
  metal.addColorStop(0,'#1a284d');metal.addColorStop(.5,'#6179ad');metal.addColorStop(1,'#101a3a')
  c.fillStyle=metal;c.fill();c.lineWidth=.045;c.strokeStyle='#ffcb74';c.stroke()
  stroke(c,[[-.15,.04],[0,-.14],[.15,.04]],'#fff1be',.06)
 }else if(o.role==='mender'){
  c.translate(.33,-.94+Math.sin(ms*.005)*.045)
  oval(c,0,0,.21,.21,'#123747');c.lineWidth=.03;c.strokeStyle='#94ffda';c.stroke()
  stroke(c,[[-.13,0],[.13,0]],'#70ffc2',.07);stroke(c,[[0,-.13],[0,.13]],'#70ffc2',.07)
 }else{
  c.translate(0,-.54)
  for(const side of [-1,1]){
   c.save();c.scale(side,1)
   stroke(c,[[.28,-.27],[.54,-.18],[.62,.02]],'#411f30',.2)
   stroke(c,[[.28,-.27],[.54,-.18],[.62,.02]],'#dd673b',.14)
   oval(c,.52,-.17,.049,.049,'#ffcf79')
   c.restore()
  }
  stroke(c,[[-.19,.07],[0,.21],[.19,.07]],'#ffae4f',.084)
 }
 c.restore()
}

// A timber depot with a striped awning and stacks of bound crates.
function drawWarehouse(c,lv,x,y,w,h,night=false){
 c.save();c.translate(x,y);c.scale(w,h)
 if(night)moonSprite(c,'Lodge',lv,.04,.01,.91,.9)
 else if(lv===1||!upgraded(c,'Lodge',lv,.04,.01,.91,.9))sprite(c,'Lodge',.04,.01,.91,.9)
 for(let i=0;i<7;i++){
  const left=.16+i*.095
  c.fillStyle=i%2?(night?'#a58d75':'#ffe2a2'):(night?'#85363b':'#b84835')
  c.beginPath();c.moveTo(left,.43);c.lineTo(left+.096,.43)
  c.lineTo(left+.096,.58);c.quadraticCurveTo(left+.048,.65,left,.58);c.fill()
 }
 for(const [a,b] of [[.06,.75],[.26,.75],[.16,.56],[.74,.74]]){
  c.fillStyle=night?'#69472f':'#ae6a35';c.fillRect(a,b,.19,.19)
  c.strokeStyle=night?'#b88251':'#ffca79';c.lineWidth=.016;c.strokeRect(a,b,.19,.19)
  stroke(c,[[a+.015,b+.015],[a+.175,b+.175]],c.strokeStyle,.02)
  stroke(c,[[a+.175,b+.015],[a+.015,b+.175]],c.strokeStyle,.02)
 }
 c.restore()
 return true
}
function workerTool(u,state){
 if(u.marching||u.follow)return
 if(u.job)return u.job.state==='Gathering'?['axe','pick','pick','bucket','basket'][u.job.k]:undefined
 const siteId=u.fix||u.workSite||u.station
 if(!siteId)return
 const b=state.build.find(b=>b.id===siteId)
 if(!b?.hp||dist(u,b)>workRadius)return
 if(u.fix)return b.hp<b.max?'hammer':undefined
 if(b.kind==='Mine')return 'pick'
 if(b.harvest)return 'basket'
 if(b.gatherAt)return 'axe'
}
function workToolArt(c,tool,cycle){
 const ink='#392c2c',metal='#c7e9ed',wood='#dfa05b'
 const progress=cycle%1
 const lift=progress<.6?progress/.6:progress<.78?1-(progress-.6)/.18:0
 const carrying=tool==='bucket'||tool==='basket'
 const grip=.16+.06*(1-lift),height=-.09-lift*(carrying?.08:.14)
 stroke(c,[[.08,-.14],[grip,height]],'#116562',.073)
 c.save();c.translate(grip,height)
 if(carrying){
  stroke(c,[[-.065,.06],[-.04,-.035],[.04,-.035],[.065,.06]],ink,.026)
  oval(c,0,.064,.091,.068,ink)
  oval(c,0,.064,.08,.054,wood)
  oval(c,0,.035,.076,.026,tool==='bucket'?'#6edfff':'#85a539')
  if(tool==='basket')for(const x of [-.04,0,.04])oval(c,x,.02-Math.abs(x),.025,.025,'#fb5845')
 }else{
  c.rotate(1.27-1.68*lift)
  const line=(pts,color,width)=>{stroke(c,pts,ink,width+.023);stroke(c,pts,color,width)}
  line([[0,.07],[0,-.26]],wood,.032)
  if(tool==='pick'){
   line([[-.14,-.184],[-.084,-.23],[0,-.253],[.085,-.23],[.14,-.184]],metal,.031)
   oval(c,0,-.24,.035,.032,'#99754d')
  }else if(tool==='hammer'){
   line([[-.077,-.23],[.077,-.23]],metal,.074)
   stroke(c,[[.064,-.265],[.064,-.195]],'#637e91',.023)
  }else{
   line([[0,-.221],[.074,-.22]],metal,.055)
   line([[.084,-.28],[.1,-.223],[.084,-.16]],metal,.035)
  }
 }
 c.restore()
 oval(c,grip,height,.045,.047,'#ffe0a0')
 if(!carrying&&progress>=.78&&progress<.96){
  const f=(progress-.78)/.18
  for(const dx of [-.1,.025,.115])oval(c,.45+dx*f,-.13-.11*f,.017*(1-f),.026*(1-f),tool==='pick'?metal:'#ffdc77')
 }
}
function villagerArt(c,x,y,w,h,t,tool,cycle=0){
 c.save();c.translate(x+w*.5,y+h*.8);c.scale(w*1.55,h*1.45)
 oval(c,0,.04,.2,.058,'#1e2b3288')
 for(const sign of [-1,1])oval(c,sign*.07,.01+sign*.027*Math.sin(t),.06,.046,'#653929')
 c.translate(0,-.025*Math.abs(Math.sin(t)))
 oval(c,0,-.11,.126,.14,'#146066')
 stroke(c,[[-.1,-.08],[.1,-.08]],'#e4a65e',.035)
 oval(c,0,-.29,.148,.13,'#e89d56')
 oval(c,0,-.24,.078,.047,'#fff2bd')
 oval(c,0,-.255,.02,.014,'#723836')
 for(const sign of [-1,1]){
  oval(c,sign*.06,-.29,.018,.025,'#342336')
  if(!tool||sign<0)oval(c,sign*.12,-.13+sign*.04*Math.sin(t),.045,.048,'#ffe0a0')
 }
 oval(c,0,-.38,.205,.055,'#915129')
 oval(c,0,-.405,.20,.055,'#ffdb7a')
 oval(c,0,-.45,.117,.075,'#eeb34b')
 stroke(c,[[-.1,-.424],[.1,-.424]],'#a14631',.025)
 if(tool)workToolArt(c,tool,cycle)
 c.restore()
}
function marketArt(c,lv,x,y,w,h,night=false){
 c.save();c.translate(x,y);c.scale(w,h)
 if(night)moonSprite(c,'Farm',lv,.12,.01,.8,.85)
 else if(lv===1||!upgraded(c,'Farm',lv,.12,.01,.8,.85))sprite(c,'Farm',.12,.01,.8,.85)
 for(const x of [.12,.85])stroke(c,[[x,.43],[x,.93]],'#703922',.056)
 for(let i=0;i<9;i++){
  const a=.05+.1*i
  c.fillStyle=i%2?'#fff1ba':night?'#317c86':'#179090'
  c.beginPath();c.moveTo(.12+i*.085,.31);c.lineTo(.207+i*.085,.31)
  c.lineTo(a+.102,.56);c.quadraticCurveTo(a+.05,.69,a,.56);c.fill()
 }
 c.fillStyle='#663620';c.fillRect(.08,.78,.84,.17)
 stroke(c,[[.07,.78],[.93,.78]],'#e5a357',.046)
 for(let i=0;i<3;i++)sprite(c,['Food','Gold','Water'][i],.085+.28*i,.555,.26,.26)
 c.restore()
 return true
}

// Small inventory illustrations rendered at double resolution.
function relicIcon(index){
 const el=document.createElement('canvas')
 el.width=el.height=96
 const c=el.getContext('2d')
 c.scale(2,2)
 function shape(points,fill,edge='#432939',width=1.5){
  c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.closePath();c.fillStyle=fill;c.fill()
  c.strokeStyle=edge;c.lineWidth=width;c.lineJoin='round';c.stroke()
 }
 const gold='#ffda88'
 if(index===0){
  c.translate(3,0)
  shape([[8,6],[29,6],[25,24],[40,32],[41,39],[9,39],[12,21]],'#ad5937')
  shape([[10,11],[21,10],[17,28],[12,33]],'#723a35')
  shape([[6,5],[31,5],[29,13],[8,13]],gold)
  stroke(c,[[10,36],[39,36]],'#ffbf61',3)
  stroke(c,[[20,27],[25,21]],gold,3)
  shape([[15,29],[0,14],[12,18],[7,11],[20,19]],'#b5f5e5','#3b6d75')
  stroke(c,[[6,19],[14,24]],'#fffce8',2)
 }else if(index===1){
  shape([[14,10],[35,12],[32,26],[24,36],[9,44],[17,27]],'#e88127')
  shape([[17,17],[25,15],[24,27],[12,40],[19,26]],'#fff6be','#ffce6e')
  shape([[13,6],[37,9],[36,17],[12,15]],gold)
  oval(c,24,7,5,5,'#513941');c.strokeStyle=gold;c.lineWidth=3;c.stroke()
  shape([[23,8],[29,13],[23,19],[18,12]],'#d6522b')
 }else if(index===3){
  shape([[3,9],[24,15],[45,9],[38,30],[24,43],[10,30]],'#613994')
  shape([[5,12],[24,18],[43,12],[38,24],[24,29],[10,24]],'#281f4b')
  for(const x of [15,33])oval(c,x,21,5,2,'#b4fbfa',x<24?.28:-.28)
  shape([[24,5],[28,12],[24,20],[20,12]],gold)
 }else{
  shape([[24,2],[41,13],[43,29],[24,46],[5,29],[7,13]],gold)
  shape([[24,6],[38,15],[39,27],[24,42],[9,27],[10,15]],'#5478c4')
  shape([[24,6],[32,20],[24,42],[14,21]],'#73deff','#a6f5ff')
  shape([[10,15],[24,6],[14,21]],'#ddfdff','#ddfdff')
  shape([[32,5],[34,13],[42,15],[34,17],[32,25],[30,17],[22,15],[30,13]],'#fff','#fff')
 }
 return el
}

// Keep the same lighting and rank art as the other fortress buildings.
function defenseArt(c,k,lv,x,y,w,h,night=false){
 c.save();c.translate(x,y);c.scale(w,h)
 function part(name,x,y,w,h){
  if(night)moonSprite(c,name,lv,x,y,w,h)
  else if(lv===1||!upgraded(c,name,lv,x,y,w,h))sprite(c,name,x,y,w,h)
 }
 const brass=night?'#ce9454':'#ffc971'
 if(k==='Watchtower'){
  part('Tower',.08,.01,.84,.99)
  c.translate(.5,.31);c.scale(1,.69)
  for(const r of [.3,.245,.18,.115])oval(c,0,0,r,r,r===.3?'#402634':r===.245?brass:r===.18?'#1f375a':'#66efff')
  oval(c,-.039,-.05,.045,.045,'#fff')
  for(const sign of [-1,1])stroke(c,[[sign*.29,0],[sign*.43,-.09],[sign*.38,.06],[sign*.25,.13]],brass,.042)
 }else if(k==='Workshop'){
  part('Sawmill',.3,.05,.72,.88)
  part('Barracks',-.02,.27,.78,.73)
  c.translate(.63,.64)
  for(let n=0;n<8;n++){
   c.rotate(Math.PI/4);stroke(c,[[0,.14],[0,.225]],'#633d27',.105)
   stroke(c,[[0,.16],[0,.214]],brass,.074)
  }
  oval(c,0,0,.196,.196,'#553027');oval(c,0,0,.168,.168,brass)
  oval(c,0,0,.105,.105,'#225353');oval(c,0,0,.056,.056,'#9affe1')
 }else{
  c.translate(.5,.55);c.scale(1,.7)
  oval(c,0,0,.48,.48,'#182341');c.strokeStyle='#654c89';c.lineWidth=.055;c.stroke()
  const glow=lv>1?'#ffe293':'#e8acff'
  oval(c,0,0,.37,.37,'#47306b');c.strokeStyle=glow;c.lineWidth=.028;c.stroke()
  for(let i=0;i<6;i++){
   c.rotate(Math.PI/3)
   stroke(c,[[-.15,.08],[0,.32],[.15,.08]],glow,.033)
   oval(c,0,.44,.032,.032,glow)
  }
  oval(c,0,0,.086,.086,'#fff0fe')
 }
 c.restore()
 return true
}
function fortBadge(c,x,y,T){
 c.save();c.translate(x,y-T*.28);c.scale(T,T)
 c.beginPath();c.moveTo(-.17,-.16);c.lineTo(.17,-.16);c.quadraticCurveTo(.18,.12,0,.21)
 c.quadraticCurveTo(-.18,.12,-.17,-.16);c.fillStyle='#173b53';c.fill()
 c.strokeStyle='#ffda83';c.lineWidth=.035;c.stroke()
 stroke(c,[[0,-.1],[0,.12]],'#ffda83',.04)
 c.restore()
}

const projectileTint={sunwave:'#ffcd61',longbow:'#80deff',thorn:'#9deb62',stormBolt:'#b390ff',axeThrow:'#ff9956',knifeThrow:'#c5aeff',radiance:'#fff196',soulFire:'#70ffae',soulBolt:'#36efbc',cogThrow:'#f7ad4d'}
// Coordinates are in tiles along the attack axis. Rotate gravity and upright
// symbols back into world space, including when the target is behind the hero.
function classProjectile(c,style,d,age,angle=0){
 if(age<0||age>=7)return
 const tint=projectileTint[style],t=Math.max(0,Math.min(1,(age-1)/4)),hit=Math.max(0,(age-5)/2)
 const x=d*t,bend=Math.sin(Math.PI*t),ink='#342039'
 const line=(pts,color,width)=>stroke(c,pts,color,width)
 const ray=(a,b,color,width)=>line([[a,0],[b,0]],color,width)
 const radial=(count,draw)=>{
  c.save()
  for(let i=0;i<count;i++){draw(i);c.rotate(Math.PI*2/count)}
  c.restore()
 }
 c.save()
 c.globalAlpha=1-hit*hit
 if(age<1){
  oval(c,Math.min(.4,d),0,.09+age*.07,.09+age*.07,tint+'98')
  c.restore();return
 }
 if(style==='stormBolt'){
  const pts=[[0,0]]
  for(let i=1;i<12;i++){
   const a=d*i/12,b=.16*Math.sin(i*4+Math.floor(age*2))
   pts.push([a,b])
   if(i%4===0)line([[a,b],[a+.08,b*2],[a+.35,b*2.6]],tint,.038)
  }
  pts.push([d,0])
  line(pts,'#724cff66',.22);line(pts,tint,.105);line(pts,'#faffff',.043)
  c.translate(d,0)
  radial(6,()=>line([[0,0],[.18,.07],[.29+hit*.21,0]],'#e4deff',.04))
 }else if(style==='thorn'){
  // A bramble grows from the caster to the target, then flowers.
  const steps=Math.min(15,Math.ceil(d*2.4)),vine=[[0,0]]
  for(let i=1;i<=steps;i++){
   const u=i/steps
   if(u>t)break
   const a=u*d,b=Math.sin(i*2.4)*.085,side=i%2?1:-1
   vine.push([a,b])
   oval(c,a-.05,b+side*.11,.15,.063,i%2?'#479945':tint,side*.87)
   line([[a,b],[a+.08,b-side*.125]],'#e8ff8a',.044)
  }
  vine.push([x,0]);line(vine,'#245838',.092);line(vine,tint,.038)
  c.translate(x,0)
  if(t===1)radial(6,()=>oval(c,.15+hit*.1,0,.15,.08,'#ff94ac'))
  oval(c,0,0,.11,.11,'#fff8a1')
 }else if(style==='knifeThrow'){
  for(const side of [-1,1]){
   c.save();c.translate(x,side*bend*.31)
   c.rotate(Math.atan2(side*.98*Math.cos(t*Math.PI),d))
   if(t===1)c.translate(hit*.18,0)
   ray(-.69,-.16,'#ac76ff88',.07);ray(-.36,.07,ink,.105)
   line([[-.2,-.05],[.1,0],[-.2,.05]],'#f2efff',.052)
   line([[-.21,-.1],[-.21,.1]],tint,.044);c.restore()
  }
 }else if(style==='radiance'){
  ray(0,x,'#ffbe4266',.14);ray(0,x,'#fff9d7',.047)
  c.translate(x,0);c.rotate(-angle)
  const r=.18+hit*.27
  oval(c,0,0,r*1.4,r*1.4,'#ffe38055')
  radial(8,i=>ray(.04,i%2?r*.66:r,'#fff4ac',i%2?.036:.074))
  oval(c,0,0,.079,.079,'#fff')
 }else if(style==='soulBolt'||style==='soulFire'){
  for(let i=5;i>=0;i--){
   const u=Math.max(0,t-i*.036),r=(.22-i*.031)*(1-hit*.65)
   const b=Math.sin(u*Math.PI)*Math.sin(u*7)*.24
   oval(c,d*u,b,r,r,i?'#22ebbc88':tint)
  }
  c.translate(x,bend*Math.sin(t*7)*.24);c.rotate(-angle)
  for(const sign of [-1,1])oval(c,.079*sign,-.03,.036,.065,ink,sign*.28)
  if(hit)radial(5,()=>oval(c,.16+hit*.34,0,.09,.052,'#a7ffe4'))
 }else{
  const arc=style==='axeThrow'?.78:style==='longbow'?.35:0
  const drop=-Math.min(arc,d*.2)*4*t*(1-t)
  c.translate(x+drop*Math.sin(angle),drop*Math.cos(angle))
  if(style==='sunwave'){
   c.rotate(-angle)
   oval(c,0,0,.26,.26,'#ffa12966')
   radial(8,()=>ray(.15,.31+hit*.19,tint,.036))
   const shield=[[-.17,-.15],[0,-.22],[.17,-.15],[.14,.08],[0,.23],[-.14,.08],[-.17,-.15]]
   line(shield,ink,.085);line(shield,tint,.048)
   oval(c,0,0,.089,.089,'#fff5af')
  }else if(style==='longbow'){
   const slope=4*Math.min(arc,d*.2)*(2*t-1)
   c.rotate(Math.atan2(slope*Math.cos(angle),d+slope*Math.sin(angle)))
   ray(-.9,-.1,'#7de8ff69',.066);ray(-.69,0,ink,.08);ray(-.69,0,'#ffda85',.039)
   for(const side of [-1,1]){
    line([[-.19,side*.09],[.025,0]],'#efffff',.055)
    line([[-.68,side*.073],[-.51,0]],tint,.059)
    if(hit)line([[0,0],[.27*hit,side*.27]],tint,.042)
   }
  }else if(style==='axeThrow'){
   c.rotate(t*12)
   line([[0,.32],[0,-.2]],ink,.11);line([[0,.32],[0,-.2]],'#d67b38',.056)
   const blade=[[-.21,-.27],[0,-.17],[.21,-.27]]
   line(blade,ink,.2);line(blade,'#ff9a36',.15);line(blade,'#fff4c1',.075)
   if(hit)radial(5,()=>ray(.23,.3+hit*.3,tint,.06))
  }else if(style==='cogThrow'){
   c.rotate(t*15)
   radial(8,()=>ray(.15,.28+hit*.19,tint,.093))
   oval(c,0,0,.223,.223,'#75432d');oval(c,0,0,.19,.19,'#ffce6c')
   oval(c,0,0,.103,.103,ink);oval(c,0,0,.056,.056,'#82edff')
  }
 }
 c.restore()
}
function combatEffect(c,f,x,y,X,Y,T,fraction=0){
 const p=Math.min(1,Math.max(0,1-(f.t-fraction)/(f.heal?10:8))),style=f.style
 const color=f.heal?'#73ffbd':style==='freeze'||style==='frostWave'?'#94efff':style==='splash'?'#c5ff5b':f.red?'#ff9566':'#fff1b2'
 c.globalAlpha=1-p*p
 c.translate(x,y);c.rotate(Math.atan2(Y-y,X-x));c.scale(T,T)
 const d=Math.hypot(X-x,Y-y)/T
 if(wildLords.includes(style)){
  const tint=bosses[style][2]
  if(style==='jadeback'){
   for(let i=0;i<5;i++)oval(c,d*(1-p),Math.sin(p*6+i*1.26)*.35,.18,.07,tint)
  }else{
   c.translate(d,0)
   for(let i=0;i<7;i++){
    c.rotate(Math.PI*2/7)
    lordGlyph(c,style,.2+p*.85,0,.4*(1-p),tint,p)
   }
  }
 }else if(projectileTint[style])classProjectile(c,style,d,7-f.t+fraction,Math.atan2(Y-y,X-x))
 else if(style==='lightning'){
  const bolt=[[0,0]]
  for(let i=1;i<8;i++)bolt.push([d*i/8,.16*Math.sin(i*4.2+d+f.t*.32)])
  bolt.push([d,0])
  stroke(c,bolt,'#9250ff66',.2)
  stroke(c,bolt,'#c2a5ff',.087)
  stroke(c,bolt,'#efffff',.037)
  oval(c,d,0,.21*(1-p),.21*(1-p),'#ebddff')
 }else if(style==='arrow'||style==='shot'||style==='boulder'){
  const flight=Math.min(1,Math.max(0,(7-f.t+fraction-1)/4))
  if(!flight)return
  const rock=style==='boulder'
  // Cancel the aim rotation for gravity, even when firing to the left.
  const arc=style==='shot'?0:Math.min(rock?1.4:.48,d*(rock?.2:.08))
  const a=Math.atan2(Y-y,X-x),drop=4*arc*flight*(flight-1)
  c.translate(d*flight+drop*Math.sin(a),drop*Math.cos(a))
  const slope=4*arc*(2*flight-1)
  c.rotate(Math.atan2(slope*Math.cos(a),d+slope*Math.sin(a)))
  if(flight===1){
   const burst=Math.max(0,7-f.t+fraction-5)
   for(let i=0;i<5;i++){
    c.rotate(Math.PI*.4)
    stroke(c,[[burst*.09,0],[burst*.19+.05,0]],color,.035)
   }
  }else if(rock){
   c.rotate(flight*7)
   oval(c,0,0,.16,.135,'#584448')
   oval(c,-.035,-.035,.105,.08,'#ba9e81')
  }else if(style==='shot'){
   stroke(c,[[-.38,0],[0,0]],'#ffbd6155',.066)
   oval(c,0,0,.12,.055,'#ffb54b');oval(c,0,0,.07,.03,'white')
  }else{
   stroke(c,[[-.42,0],[0,0]],'#efc27f',.04)
   stroke(c,[[-.12,-.07],[0,0],[-.12,.07]],'#fffddd',.045)
   stroke(c,[[-.48,-.05],[-.37,0],[-.48,.05]],'#ef8451',.05)
  }
 }else if(style==='cut'||style==='claw'||style==='thrust'){
  const age=7-f.t+fraction
  if(age<1)return
  const progress=Math.min(1,(age-1)/2.6)
  const reach=Math.max(.55,d)
  if(style==='thrust'){
   const tip=reach*Math.min(1,progress*2)
   stroke(c,[[tip*.38,0],[tip,0]],color+'77',.088)
   stroke(c,[[tip*.57,0],[tip,0]],color,.031)
  }else{
   const claw=style==='claw'
   for(let i=0;i<(claw?3:1);i++){
    const r=Math.min(1.22,reach)*(.63+progress*.37)
    c.beginPath()
    c.arc(0,claw?(i-1)*.115:0,r,progress*2.25-1.62,progress*2.25-.67)
    c.strokeStyle=color;c.lineWidth=(claw?.058:.12)*(1-p);c.stroke()
   }
  }
  if(age>=2){
   const burst=(age-2)/5
   c.translate(d,0)
   for(let i=0;i<6;i++){
    c.rotate(Math.PI/3)
    stroke(c,[[burst*.32,0],[burst*.45+.08,0]],color,.043*(1-burst))
   }
  }
 }else{
  c.translate(d,0)
  if(style==='frostWave')c.scale(3.6,6.25)
  oval(c,0,0,p*.84,p*.48,color+'33');c.strokeStyle=color;c.lineWidth=.05;c.stroke()
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4
   oval(c,Math.cos(a)*p*.7,Math.sin(a)*p*.55-Math.sin(p*Math.PI)*.36,.055,.08,color,a)
  }
  if(f.heal){stroke(c,[[-.15,0],[.15,0]],color,.09);stroke(c,[[0,-.15],[0,.15]],color,.09)}
 }
}
// Ground tint fills the actual hit area. Drifting flecks converge as impact approaches.
function spellGround(c,x,y,r,color,progress,inner=0){
 if(!(r>0))return
 const p=Math.min(1,Math.max(0,progress)),hole=inner/r
 const tint=c.createRadialGradient(x,y,0,x,y,r)
 tint.addColorStop(0,color+(hole?'00':'35'))
 if(hole){tint.addColorStop(hole,color+'00');tint.addColorStop(hole+.08,color+'68')}
 tint.addColorStop(hole+.74*(1-hole),color+'66');tint.addColorStop(hole+.9*(1-hole),color+'50');tint.addColorStop(1,color+'00')
 c.save()
 c.globalAlpha*=.66+.34*p
 c.fillStyle=tint;c.fillRect(x-r,y-r,r*2,r*2)
 const n=Math.min(22,Math.ceil(r/6)+3)
 for(let i=0;i<n;i++){
  const a=i*2.4+p*.48,d=r*(hole+(1-hole)*(.93-.76*p))*(.95+.05*Math.sin(3*i+p*6))
  const u=x+d*Math.cos(a),v=y+d*Math.sin(a)
  oval(c,u,v,Math.min(4,r*.1),Math.min(2,r*.05),i%3?color+'cb':'#fff6c6c9',a+.6)
 }
 c.restore()
}
// Draw the elemental cue inside the same marks the simulation resolves.
function lordGlyph(c,key,x,y,size,tint,p){
 c.save();c.translate(x,y);c.scale(size,size)
 if(key==='rimehart'){
  c.rotate(.24)
  stroke(c,[[-.36,.45],[0,-1],[.36,.45],[0,.78],[-.36,.45]],'#296a94',.22)
  c.fillStyle=tint;c.fill()
  stroke(c,[[0,-.84],[0,.49]],'#efffff',.14)
 }else if(key==='caldera'){
  for(let i=0;i<3;i++){
   c.rotate(2.094)
   const crack=[[0,0],[.25,-.42],[.15,-.55],[.55,-1]]
   stroke(c,crack,'#673031',.35)
   stroke(c,crack,'#ffbe54',.13)
  }
 }else if(key==='vesper'){
  c.rotate(.6+p*.65)
  oval(c,0,-.18,.37,.89,'#903359')
  oval(c,.08,-.24,.28,.78,tint)
  stroke(c,[[0,.84],[0,-.74]],'#fff1bc',.1)
  for(let i=0;i<3;i++)stroke(c,[[0,.32-i*.27],[-.31,.05-i*.27]],'#ffc487',.08)
 }else{
  c.rotate(p*1.6)
  for(let i=0;i<5;i++){
   c.rotate(1.257)
   oval(c,0,-.48,.23,.49,'#176a59')
   oval(c,0,-.49,.15,.39,tint)
  }
  oval(c,0,0,.23,.23,'#fff3a8')
 }
 c.restore()
}
function castEffect(c,u,cx,cy,T){
 const m=u.cast,p=Math.max(0,Math.min(1,(s.tick-m.start)/(m.end-m.start)))
 const wild=wildKinds[u.species]
 const color=wild?wild[2]:u.boss?bosses[u.boss][2]:u.beast==='Ram'?'#ff9851':u.beast==='Spitter'?'#cafa56':'#8ceaff'
 for(const mark of m.marks||[m]){
  const x=cx+mark.x*T,y=cy+mark.y*T
  spellGround(c,x,y,T*mark.radius,color,p,(mark.inner||0)*T)
  if(u.lord&&m.spell!=='barrage'){
   const size=T*(.26+.16*p)
   if(mark.inner){
    const r=T*(mark.inner+mark.radius)/2
    for(let i=0;i<12;i++){
     const a=i*Math.PI/6+p*.32
     lordGlyph(c,u.boss,x+r*Math.cos(a),y+r*Math.sin(a),size,color,p)
    }
   }else lordGlyph(c,u.boss,x,y,size,mark.ember?'#ff934d':color,p)
  }
  if(u.beast&&u.beast!=='Ram'||u.species===4||u.species===1){
   const a=cx+u.x*T,b=cy+(u.y-.45)*T
   if(!m.pulse)oval(c,a+(x-a)*p,b+(y-b)*p-T*Math.sin(p*Math.PI),T*.12,T*.12,color)
  }
 }
}
function wildernessArt(c,o,ms,walking,phase=0){
 const flying=[1,7,8,11].includes(o.species)
 const lift=(flying?.12+.055*Math.sin(ms/170):0)+(o.cast?.07:0)
 if(drawFigure(c,frontierFigures,o.species,[0,3,6].includes(o.species)?1.09:.91,phase,lift,flying&&o.species!==7&&ms&&!reduceNature.matches?Math.sin(ms/105+o.id):0))return
 const n=o.species,accent=wildKinds[n][2],ink='#20283b'
 const fur=['#729cbe','#7283ad','#a54935','#996537','#659848','#843a62','#a46237','#268268','#596db4','#ca5131','#278aa1','#9652a5'][n]
 const stride=walking?Math.sin(ms/72)*.09:0,breath=Math.sin(ms/210)*.025
 const lump=(x,y,w,h,color,a=0)=>{oval(c,x,y,w+.028,h+.028,ink,a);oval(c,x,y,w,h,color,a)}
 const point=(x,y,dx,dy,w,color)=>{
  c.beginPath();c.moveTo(x-w,y);c.lineTo(x+dx,y+dy);c.lineTo(x+w,y)
  c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=.025;c.stroke()
 }
 const eyes=(x,y,spread)=>{
  for(const d of [-1,1]){
   oval(c,x+d*spread,y,.055,.072,ink)
   oval(c,x+d*spread+.014,y-.022,.023,.026,'#fff9c9')
  }
 }
 c.save()
 c.translate(0,breath+(o.cast?-.06:0))
 if(n>=8){
  const flutter=.11*Math.sin(ms/95)
  for(const d of [-1,1]){
   c.save();c.scale(d,1)
   if(n===8){
    point(.37,-.45,.36,-.47+flutter,.24,fur)
    point(.26,-.48,.17,.26+flutter,.19,accent)
    point(.15,-.65,.08,-.38,.11,fur)
   }else if(n===11){
    lump(.39,-.73,.22,.43+flutter,fur,.68)
    lump(.38,-.78,.11,.22,accent,.68)
    lump(.34,-.33,.2,.18,accent)
    stroke(c,[[.08,-.72],[.22,-1]],ink,.042)
    lump(.22,-1,.045,.045,accent)
   }else{
    for(let i=0;i<3;i++)lump(.36,-.27+i*.085+d*stride,.19,.047,fur,.22+i*.16)
    lump(.49,-.5+d*stride,.16,.18,accent)
    point(.5,-.55,.12,-.25,.09,accent)
   }
   c.restore()
  }
  if(n===9){
   for(let i=0;i<6;i++)lump(-.36*Math.sin(i*.65),-.53-i*.1,.1,.1,fur)
   point(.06,-1,.17,.25,.1,accent)
  }
  const y=n===10||n===9?-.37:-.56
  lump(0,y,n===10?.37:.25,.25,fur)
  lump(0,y+.04,.21,.125,accent)
  eyes(0,y+.03,.105)
 }else if(n===0||n===6){
  const stag=n===6
  for(let i=0;i<4;i++){
   const x=i*.17-.29
   stroke(c,[[x,-.27],[x+stride*(i%2?1:-1),.1]],ink,.105)
   oval(c,x,-.18,.06,.16,fur)
  }
  stroke(c,[[-.32,-.35],[-.56,-.46],[-.63,-.61+stride]],ink,.13)
  stroke(c,[[-.32,-.35],[-.56,-.46],[-.63,-.61+stride]],accent,.075)
  lump(-.06,-.36,.41,.225,fur)
  for(let j=0;j<3;j++)oval(c,-.33+.14*j,-.42,.042,.062,accent,-.42)
  for(const d of [-1,1]){
   const x=.26+d*.17
   point(x,-.69,.08*d,-.27,.1,fur)
   if(stag){
    stroke(c,[[x,-.78],[x+.11*d,-1.04],[x+.08*d,-1.26]],'#573530',.07)
    stroke(c,[[x+.1*d,-1.02],[x+.23*d,-1.16]],accent,.055)
    oval(c,x+.14*d,-1.19,.1,.04,'#9ace59',-.7*d)
   }
  }
  lump(.26,-.59,.296,.245,fur)
  oval(c,.29,-.48,.19,.11,'#f7e1c5')
  eyes(.3,-.61,.116);oval(c,.33,-.51,.056,.036,ink)
 }else if(n===1||n===7){
  c.translate(0,-.49+Math.sin(ms/175)*.075)
  for(const d of [-1,1]){
   const flap=d*.55*Math.sin(ms/85)
   for(let j=0;j<3;j++)lump(d*(.39-j*.045),.02+j*.09,.26,.074,j===0?accent:fur,flap)
   if(n===7)lump(d*.11,-.36,.077,.19,'#a4dc58',d*.64)
   else point(d*.17,-.2,d*.13,-.27,.11,fur)
  }
  lump(0,.08,.225,.31,fur)
  oval(c,0,.14,.14,.18,accent)
  lump(0,-.13,.32,.235,fur)
  for(const d of [-1,1])oval(c,d*.131,-.14,.12,.135,n===1?'#e5faff':accent)
  eyes(0,-.14,.13)
  if(n===1)point(0,-.07,0,.12,.065,'#ffbd52')
  else oval(c,0,-.28,.045,.07,'#fff2a1')
 }else if(n===2||n===3){
  for(let i=0;i<6;i++){
   const x=-.37+i*.14
   stroke(c,[[x,-.26],[x-.08,-.08],[x+stride*(i%2?1:-1),.08]],ink,.072)
  }
  lump(-.085,-.29,.43,.32,fur)
  for(let j=-1;j<=1;j++){
   if(n===3)point(-.14+j*.22,-.49,j*.055,-.19,.11,accent)
   lump(-.13+j*.19,-.36,.107,.18,j?fur:accent,j*.32)
  }
  lump(.29,-.18,.217,.18,n===3?'#9ea55f':fur)
  if(n===2)point(.36,-.32,.12,-.32,.083,'#ffcf77')
  eyes(.32,-.21,.094)
 }else if(n===4){
  for(const d of [-1,1]){
   lump(d*.33,-.11,.15,.18,fur,d*.46)
   lump(d*.23,-.44,.123,.13,'#fccc65')
  }
  lump(0,-.23,.36,.235,fur)
  oval(c,0,-.12,.25,.12,accent)
  eyes(0,-.455,.23)
  stroke(c,[[-.17,-.24],[0,-.21],[.17,-.24]],ink,.029)
  for(let j=-1;j<=1;j++)oval(c,j*.09,-.38,.032,.025,'#cee76d')
 }else{
  for(let j=0;j<6;j++){
   const y=-.13-.055*j+Math.sin(ms/120+j)*.065
   lump(-.42+j*.14,y,.14,.17,j%2?fur:'#ab4d72')
   oval(c,-.45+j*.14,y-.09,.042,.025,accent)
  }
  lump(.33,-.4,.216,.225,fur)
  oval(c,.41,-.35,.128,.123,ink)
  for(const d of [-1,1])point(.42+d*.053,-.416,0,.092,.027,'#ffecca')
  oval(c,.34,-.527,.055,.04,'#ffdb81')
 }
 c.restore()
}
function beastArt(c,o,ms,walking,phase=0){
 const ice=o.beast==='Frost Moth',ram=o.beast==='Ram'
 const charge=o.cast?(s.tick-o.cast.start)/(o.cast.end-o.cast.start):0
 const index=ice?14:ram?13:12
 if(drawFigure(c,frontierFigures,index,ice?1:1.12,phase,ice?.14+.08*Math.sin(ms/170):.07*charge,ice&&ms&&!reduceNature.matches?Math.sin(ms/110+o.id):0))return
 const stride=walking?Math.sin(ms/85)*.1:0
 c.save()
 c.translate(-charge*.18,ice?-.59+Math.sin(ms/170)*.09:-.28)
 if(ice){
  for(const side of [-1,1]){
   c.save();c.scale(side*(.78+.22*Math.sin(ms/55)),1)
   for(const [x,y,r] of [[.37,-.2,-.7],[.28,.16,.55]]){
    oval(c,x,y,.4,.19,'#23385b',r)
    oval(c,x,y,.36,.15,'#55cdf1',r)
    oval(c,x,y,.22,.1,'#87faff',r)
    oval(c,x,y,.11,.08,'#364983',r)
   }
   stroke(c,[[0,-.12],[.18,-.4]],'#cefaff',.035)
   c.restore()
  }
  oval(c,0,0,.14,.32,'#2c3566')
  oval(c,0,-.15,.09,.07,'#f8ffff')
 }else if(ram){
  for(let i=0;i<4;i++){
   const x=i*.23-.38
   stroke(c,[[x,0],[x+stride*(i%2?1:-1),.32]],'#312737',.13)
  }
  for(let i=0;i<5;i++)oval(c,-.38+i*.15,-.11,.23,.31,i%2?'#8f4836':'#b7693f')
  c.translate(.36,.16*charge);c.rotate(charge*.55)
  oval(c,.05,0,.31,.26,'#392a39')
  oval(c,.21,-.05,.07,.04,'#ffb13f')
  c.beginPath();c.arc(-.09,-.16,.23,.5,Math.PI*2);c.strokeStyle='#ffce83';c.lineWidth=.115;c.stroke()
  stroke(c,[[.19,.14],[.4,.08],[.46,-.04]],'#fff1cb',.07)
 }else{
  for(let i=0;i<4;i++)for(const side of [-1,1]){
   const x=side*(.31+.07*i)
   stroke(c,[[0,0],[x,-.22+i*.11],[x*1.28+stride*(i%2?1:-1),.26]],'#3e2556',.07)
  }
  oval(c,-.18,-.13,.34,.31,'#692e85')
  oval(c,-.2,-.19,.23,.18,'#a1df44')
  oval(c,.16,0,.28,.22,'#321e49')
  for(const y of [-.11,.04])oval(c,.31,y,.055,.05,'#fff37b')
  oval(c,.4,.09,.06+charge*.12,.07+charge*.12,'#aff650')
 }
 c.restore()
}

function smithArt(c,x,y,w,h){
 c.save();c.translate(x,y);c.scale(w,h)
 sprite(c,'Sawmill',.04,.12,.91,.84)
 c.fillStyle='#463445';c.fillRect(.68,.07,.15,.39)
 c.fillStyle='#977664';c.fillRect(.65,.04,.21,.065)
 c.fillStyle='#302635';c.beginPath();c.roundRect(.52,.44,.39,.49,[.19,.19,.04,.04]);c.fill()
 c.strokeStyle='#98766a';c.lineWidth=.042;c.stroke()
 c.shadowBlur=10;c.shadowColor='#ff7932'
 oval(c,.71,.74,.13,.135,'#f65a19')
 oval(c,.72,.78,.095,.09,'#ffdd75')
 c.shadowBlur=0
 c.fillStyle='#192d3c'
 c.beginPath();c.moveTo(.02,.65);c.lineTo(.5,.65);c.lineTo(.44,.75);c.lineTo(.33,.77);c.lineTo(.31,.86);c.lineTo(.4,.93);c.lineTo(.08,.93);c.lineTo(.18,.85);c.lineTo(.17,.77);c.closePath();c.fill()
 stroke(c,[[.035,.65],[.5,.65]],'#bcd4d5',.035)
 stroke(c,[[.08,.61],[.29,.36]],'#ffc07b',.04)
 stroke(c,[[.22,.29],[.37,.43]],'#354358',.12)
 stroke(c,[[.2,.26],[.4,.43]],'#cddae0',.035)
 c.restore()
}

// Layer articulated silhouettes around a common face so the tell stays readable at low zoom.
// Render above the thrower so the projectile clears the fingers before flight.
// Each row contains two bosses, each with idle, preparation and impact art.
const bossAtlasKeys=['warlord','spider','lich','dragon','titan','shadow','devourer','aurora',
 'sun','tide','bloom','forge','storm','eclipse','wyrm','nova']
const bossAtlases=['siege-bosses.png','astral-bosses.png'].map(src=>
 figureSheet(src,[0,192,384,576,768,960,1152],[0,192,384,576,768],false))
function bossActor(c,o,ms,phase,tick){
 const slot=bossAtlasKeys.indexOf(o.boss)
 if(slot<0)return false
 const sheet=bossAtlases[slot>>3],base=slot%8*3
 if(!sheet.texture)return false
 const hover=['lich','shadow','aurora','tide','storm','wyrm'].includes(o.boss)
 const heavy=['titan','forge','devourer'].includes(o.boss)
 const release=tick-Math.max(o.attack??-100,o.spellImpact??-100)
 const charging=o.cast||o.wind>tick||o.rockfall>tick
 const impact=release>=0&&release<(heavy?10:7)
 const pose=impact?2:charging?1:0
 const [x,y,w,h]=sheet.tiles[base+pose]
 // One scale across the three frames preserves raised weapons and crouches.
 const scale=(heavy?2.38:2.12)/Math.max(...sheet.tiles.slice(base,base+3).map(a=>a[3]))
 const motion=reduceNature.matches?0:1
 const lift=hover?.17+.09*Math.sin(ms/(180+slot*6)):.08*Math.abs(Math.sin(phase))
 const reach=impact?Math.sin(Math.PI*release/(heavy?10:7)):0
 c.save()
 c.translate(motion*reach*(hover?.08:heavy?.18:.32),.12-motion*(lift+(charging&&hover?.13:0)))
 if(!pose&&!hover)c.rotate(motion*Math.sin(phase)*(heavy?.045:.075))
 c.drawImage(sheet.texture,x,y,w,h,-w*scale/2,-h*scale,w*scale,h*scale)
 c.restore()
 return true
}
function airborneStone(c,m,x,y,T,t){
 if(t<m.go)return
 const q=Math.min(1,(t-m.go)/(m.end-m.go))
 const hand=Math.cos(m.a)<0?-1.55:1.55
 const dx=(hand*(1-q)+(m.X-m.x)*q)*T
 const dy=(m.Y-m.y)*q*T
 c.save()
 oval(c,x+dx,y+dy,.48*T,.13*T,'#34192a55')
 c.translate(x+dx,y+dy-T*(1.34*(1-q)+2.25*4*q*(1-q)))
 c.rotate(q*5)
 c.scale(T,T)
 drawFigure(c,wildPoses,6,.87,0,-.335)
 c.restore()
}
function lordActionArt(c,u,cx,cy,T){
 const m=u.motion,t=s.tick+subTick
 c.save();c.translate(cx,cy);c.scale(T,T)
 for(const ice of u.ice||[]){
  c.globalAlpha=Math.min(.7,(ice.end-t)/25)
  oval(c,ice.x,ice.y,.71,.48,'#9ae9fb')
  stroke(c,[[ice.x-.32,ice.y],[ice.x+.06,ice.y-.19]],'#f4ffff',.06)
 }
 c.globalAlpha=1
 if(m){
  const age=t-m.go,dx=Math.cos(m.a),dy=Math.sin(m.a)
  const wind=Math.max(0,Math.min(1,(t-m.start)/(m.go-m.start||1)))
  if(m.kind==='charge'||m.kind==='roll'||m.kind==='herd'){
   for(const d of m.kind==='herd'?[-2.8,0,2.8]:[0]){
    const x=m.x-dy*d,y=m.y+dx*d
    if(age<0){
     for(let i=1;i<=6;i++){
      c.save();c.translate(x+i*dx,y+i*dy);c.rotate(m.a)
      stroke(c,[[-.23,-.19],[0,0],[-.23,.19]],bosses[u.boss][2],.09)
      c.restore()
     }
    }
    if(m.kind==='herd'){
     const r=Math.max(0,age)*.35-3
     c.save();c.translate(x+dx*r,y+dy*r);c.scale(dx<0?-1:1,1)
     oval(c,0,0,.61,.16,'#19334766')
     drawFigure(c,familyFigures,0,1.42,age*.45)
     c.restore()
    }
   }
  }else if(m.kind==='boulder'){
   const q=Math.max(0,Math.min(1,age/(m.end-m.go)))
   spellGround(c,m.X,m.Y,2.3,'#ff8947',Math.max(q,.1))
  }else if(m.kind==='flight'){
   for(const b of m.feathers||[])lordGlyph(c,'vesper',b.x,b.y,.51,'#ff8a45',age*.12)
   if(age>=29)spellGround(c,m.X,m.Y,1.9,'#f690ff',(age-29)/25)
  }else if(m.kind==='jet'){
   const a=m.a+Math.max(0,age)*.114
   const line=[[u.x,u.y],[u.x+9*Math.cos(a),u.y+9*Math.sin(a)]]
   stroke(c,line,'#155d8066',age<0?.12:1.1)
   stroke(c,line,'#73efffcc',age<0?.06:.66)
   if(age>=0)for(let i=0;i<14;i++){
    const r=(i*.65+t*.25)%9
    oval(c,u.x+r*Math.cos(a),u.y+r*Math.sin(a)+.16*Math.sin(i+t),.14,.1,'#eeffff')
   }
  }
 }
 c.restore()
}
function lordBody(c,o,ms,walking){
 const m=o.motion,t=s.tick+subTick,age=t-m?.go
 if(o.eggUntil){
  oval(c,0,-.57,.69,.88,'#732456')
  oval(c,0,-.57,.59,.81,'#ff9953')
  oval(c,-.12,-.76,.36,.55,'#ffeeb0')
  stroke(c,[[-.58,-.62],[-.24,-.45],[0,-.7],[.2,-.4],[.6,-.6]],'#b64a3a',.068)
  return
 }
 const wind=m?Math.min(1,Math.max(0,(t-m.start)/(m.go-m.start))):0
 if(m?.kind==='roll'||o.unfoldUntil>t){
  const unfolding=!m
  const tuck=unfolding?(o.unfoldUntil-t)/12:wind
  if(tuck>.14&&tuck<.58&&drawFigure(c,wildPoses,7,1.55))return
  if(tuck>=.58){
   // Stand the domed shell on its rim, then roll about its center of mass.
   const travel=unfolding?54:Math.max(0,age)
   const tilt=unfolding?0:Math.max(0,wind-.64)*.6
   c.save()
   c.translate(0,-.68-.15*Math.abs(Math.sin(travel*.34)))
   c.rotate(tilt+travel*Math.PI*6/54)
   const painted=drawFigure(c,wildPoses,8,1.36,0,-.58)
   c.restore()
   if(painted)return
  }
 }
 if(m?.kind==='boulder'){
  // Feet remain planted while the shoulders lift and hold the stone.
  const frame=age>=0?2:wind<.36?0:1
  if(age<9){
   c.save()
   c.translate(frame===2?.45:frame===0?.12:0,0)
   c.rotate(frame===1?-.1*Math.sin((wind-.36)*4.91):0)
   const painted=drawFigure(c,wildPoses,frame,[1.94,3.05,2.06][frame])
   c.restore()
   if(painted)return
  }
 }
 if(m?.kind==='club'){
  const frame=age<23?3:age<37?4:5
  c.save()
  c.translate(frame===5?.92:0,0)
  c.rotate(frame===4?-.12*Math.sin((age-23)*.22):frame===5?.08*Math.sin((age-37)*.35):0)
  const painted=drawFigure(c,wildPoses,frame,[2.53,2.94,2.19][frame-3],walking&&frame===3?ms/140:0)
  c.restore()
  if(painted)return
 }
 c.save()
 if(m?.kind==='flight')c.translate(0,-1.45*Math.min(1,Math.max(0,age/8),(54-age)/15))
 if(m?.kind==='charge')c.rotate(age<0?-.15:.25)

 if(o.resting)c.scale(1,.78)
 if(o.grazing)c.rotate(.16+.05*Math.sin(ms/155))
 championArt(c,o.boss,ms,walking)
 c.restore()
}
function championArt(c,key,ms,walking){
 const index=wildLords.indexOf(key)
 if(index>=0&&drawFigure(c,familyFigures,index*4,index===3?1.8:2.15,walking&&index!==2?ms/(index===3?340:190):0,.045*Math.sin(ms/250),key==='vesper'?.2*Math.sin(ms/190):0))return
 const color=bosses[key][2],ink='#222039',gold='#ffce65'
 const beat=Math.sin(ms/145),stride=walking?Math.sin(ms/85):0
 const wings=['dragon','devourer','storm','wyrm'].includes(key)
 const hood=['lich','shadow','eclipse','tide','aurora'].includes(key)
 const shell=key==='titan'||key==='forge'
 const shape=(points,fill)=>{
  c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.closePath();c.fillStyle=fill;c.fill()
  c.lineJoin='round';c.lineWidth=.055;c.strokeStyle=ink;c.stroke()
 }
 const gem=(x,y,r,fill)=>{
  shape([[x,y-r],[x+r*.68,y],[x,y+r],[x-r*.68,y]],fill)
 }
 c.save()
 c.translate(0,hood||wings?-.2+.055*beat:-.05*Math.abs(stride))
 for(const sign of [-1,1]){
  c.save();c.scale(sign,1)
  if(wings){
   c.save();c.translate(.32,-.76);c.rotate(.24*beat)
   shape([[0,0],[.58,-.89],[1.16,-1.02],[.92,-.54],[1.05,-.13],[.66,-.2],[.52,.14]],color)
   stroke(c,[[.2,-.12],[.6,-.72],[.93,-.19]],ink,.046)
   c.restore()
  }else if(key==='spider'){
   for(let j=0;j<4;j++){
    const pts=[[.31,-.56],[.82+.09*j,-1.25+.3*j],[1.34-j*.14,-.65+.25*j+.14*stride*sign*(j%2?1:-1)]]
    stroke(c,pts,ink,.15);stroke(c,pts,color,.064)
   }
  }else if(hood){
   shape([[.18,-1.1],[.72,-.88],[.91,.05],[.54,-.18],[.34,.1],[.13,-.06]],'#483765')
   gem(.74,-.61+.1*beat,.15,color)
  }else{
   const y=-.49+sign*.12*stride
   oval(c,.66,y,.31,.36,ink);oval(c,.66,y-.04,.25,.27,color)
   if(shell)shape([[.35,-.75],[.55,-1.26],[.99,-1.07],[.92,-.57],[.6,-.49]],'#61708e')
   oval(c,.31,-.03+.1*stride*sign,.28,.16,ink)
  }
  c.restore()
 }
 oval(c,0,-.56,.57,.58,ink)
 oval(c,0,-.59,.49,.46,hood?'#493965':color)
 gem(0,-.36,.14,hood?color:gold)
 if(key==='warlord')for(const sign of [-1,1])shape([[.28*sign,-1.14],[1.02*sign,-1.48],[.77*sign,-.88],[.41*sign,-.78]],color)
 if(hood)shape([[-.62,-.88],[-.48,-1.47],[.06,-1.94],[.51,-1.51],[.62,-.86]],color)
 else if(shell)shape([[-.54,-.72],[-.65,-1.35],[-.38,-1.62],[.41,-1.57],[.64,-1.15],[.53,-.72]],'#76869d')
 else oval(c,0,-1.05,.63,.58,ink)
 oval(c,0,-1.06,.56,.47,color)
 oval(c,0,-1.02,.5,.33,ink)
 for(const sign of [-1,1]){
  if(wings)shape([[.28*sign,-1.42],[.76*sign,-1.81],[.56*sign,-1.28]],'#ffdb9c')
  oval(c,.22*sign,-1.04,.145,.083,hood?color:'#fff5ae',-.38*sign)
  if(key==='spider')oval(c,sign*.36,-1.25,.065,.062,'#fff')
  if(key==='warlord'||key==='spider')shape([[.13*sign,-.77],[.25*sign,-.52],[.32*sign,-.8]],'#fff3cb')
 }
 if(key==='devourer')oval(c,0,-1.31,.11,.13,'#fffadb')
 if(bossPatterns[key]){
  for(const d of [-1,1]){
   c.save();c.scale(d,1)
   if(key==='bloom'||key==='sun'||key==='nova'){
    for(let i=0;i<4;i++){
     c.save();c.translate(0,-1.05);c.rotate(.22+i*.48+.035*beat)
     if(key==='bloom')oval(c,0,-.69,.14,.26,i%2?'#a63c73':color)
     else gem(0,-.75,key==='sun'?.19:i%2?.13:.31,i%2?gold:color)
     c.restore()
    }
   }else if(key==='forge'){
    shape([[.4,-.85],[.58,-1.44],[1,-1.34],[1,-.75]],'#454051')
    for(let i=0;i<3;i++)oval(c,.65+i*.12,-1.1,.032,.15,color)
   }else if(key==='tide'){
    stroke(c,[[.78,-.18],[.78,-1.59]],gold,.062)
    for(const i of [-1,0,1])gem(.78+i*.14,-1.55,.17,color)
   }else if(key==='aurora'){
    for(let i=0;i<3;i++)gem(.25+i*.22,-1.62+i*.13+.06*beat,.34-i*.04,color)
   }else if(key==='eclipse'){
    shape([[.32,-1.4],[.91,-1.95],[.73,-1.36],[.37,-1.17]],gold)
   }else if(key==='storm')shape([[0,-1.42],[.65,-2.01],[.39,-1.42]],'#f6f9ff')
   else if(key==='wyrm')shape([[.12,-.86],[.32,-.5],[.35,-.91]],'#fff3df')
   c.restore()
  }
  if(key==='storm')shape([[-.19,-.92],[0,-.64],[.19,-.92]],gold)
  gem(0,-1.4,.14,gold)
 }else if(!wings&&!hood){
  shape([[-.32,-1.46],[-.42,-1.79],[-.14,-1.65],[0,-1.92],[.15,-1.65],[.42,-1.79],[.32,-1.46]],gold)
  gem(0,-1.58,.097,'#f65162')
 }else if(hood)gem(0,-1.5,.14,key==='lich'?'#edffcf':'#fff4a3')
 c.restore()
}

function shrineArt(c,x,y,size,site,ms){
 const tint=site.cleared?'#a1b5ac':bosses[site.boss][2]
 c.save();c.translate(x,y);c.scale(size,size)
 if(site.lord){
  oval(c,0,0,1,.92,'#182c31')
  drawFigure(c,familyFigures,site.index*4,1.76,0,-.66)
  c.restore();return
 }
 oval(c,0,.04,1,.32,'#20344660')
 oval(c,0,-.08,.87,.29,'#404057')
 oval(c,0,-.17,.79,.24,'#818099')
 oval(c,0,-.17,.55,.15,tint)
 for(const d of [-1,1]){
  c.fillStyle='#393753';c.fillRect(d*.65-.14,-.86,.28,.72)
  c.fillStyle='#78769a';c.fillRect(d*.65-.18,-.93,.36,.16)
  oval(c,d*.65,-.94,.17,.06,'#bbb3bb')
  oval(c,d*.65,-.56,.037,.14,tint)
 }
 if(!site.active&&!site.cleared){
  c.translate(0,-.87+.07*Math.sin(ms/310))
  c.shadowColor=tint;c.shadowBlur=12
  stroke(c,[[0,-.44],[.28,0],[0,.41],[-.28,0],[0,-.44]],'#35324e',.16)
  stroke(c,[[0,-.44],[.28,0],[0,.41],[-.28,0],[0,-.44]],tint,.085)
  oval(c,0,0,.085,.16,'#fff9cb')
 }
 c.restore()
}

function civicArt(c,k,x,y,w,h,o={},ms=0){
 c.save();c.translate(x,y);c.scale(w/100,h/100);c.lineJoin='round'
 const ink='#493044',wood='#ae6031',gold='#ffcd68',stone='#b4b1a3'
 function shape(color,...points){
  c.beginPath()
  for(const [a,b] of points)c.lineTo(a,b)
  c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke()
 }
 const box=(color,l,t,r,b)=>shape(color,[l,t],[r,t],[r,b],[l,b])
 const roof=(color,t,b)=>{shape(color,[4,b],[48,t],[70,t+4],[96,b],[70,b+4]);stroke(c,[[6,b],[48,t],[71,b+2]],gold,3)}
 oval(c,50,91,43,6,'#49304444')
 if(k==='Signal Beacon'){
  shape(stone,[22,92],[39,38],[61,38],[78,92])
  for(const t of [45,61,79])box(wood,31-(t-45)/5,t,69+(t-45)/5,t+4)
  shape(ink,[17,31],[83,31],[67,44],[33,44])
  shape('#f07827',[29,31],[34,14],[43,20],[54,2],[69,20],[70,31])
  oval(c,50,25,8,7+2*Math.sin(ms/130),gold)
 }else if(k==='Citadel'){
  box(stone,10,47,90,91)
  for(const i of [5,67,36]){
   const top=i===36?20:39
   box('#e4ceb0',i,top,i+27,91)
   shape('#446592',[i-4,top],[i+13,top-19],[i+31,top])
   box(ink,i+11,top+7,i+16,top+18)
   box(gold,i,top+20,i+27,top+23)
  }
  oval(c,50,68,12,12,ink);box(wood,38,68,62,92)
  for(const i of [43,50,57])stroke(c,[[i,70],[i,90]],ink,2)
 }else if(frontierKinds.includes(k)){
  const port=k==='Trading Port',stable=k==='Stable',school=k==='Academy'
  box(school?'#ece1c8':'#d5985a',13,43,87,90)
  if(school){
   oval(c,50,31,30,25,'#504381');oval(c,50,6,5,5,gold)
   for(const i of [15,29,64,78])box('#fff2cb',i,47,i+7,89)
  }
  if(k==='Tavern')box(stone,68,10,79,40)
  roof(port?'#267885':school?'#6250a1':stable?'#537148':'#b34e36',school?22:14,45)
  box(ink,36,55,63,90)
  if(stable){
   shape('#bf7041',[41,76],[42,47],[45,35],[51,46],[59,39],[60,55],[71,66],[62,73],[54,69],[54,77])
   oval(c,54,54,2,2,ink)
   for(const j of [74,84])box(wood,4,j,96,j+6)
  }else if(port){
   for(const i of [5,27,69]){
    box(wood,i,70,i+22,91);stroke(c,[[i,70],[i+22,91]],gold,3)
   }
   merchantShip(c,53,63,51)
  }else if(school){
   for(const d of [-1,1])shape('#fff7d8',[50,34],[50+d*16,30],[50+d*16,44],[50,48])
  }else{
   for(const i of [17,67])box(gold,i,57,i+13,73)
   oval(c,61,42,7,8,ink);oval(c,61,42,4,5,gold)
   box('#e79929',39,32,57,53);box('#fff4cf',37,28,59,36)
  }
 }else if(k==='Well'||k==='Ballista'){
  box(stone,16,66,84,86);oval(c,50,85,34,8,stone)
  for(let i=25;i<84;i+=15)stroke(c,[[i,70],[i,88]],'#777081',2)
  oval(c,50,66,37,12,ink);oval(c,50,65,36,11,'#ede0ba')
  if(k==='Well'){
   oval(c,50,65,29,8,'#298aa5');oval(c,44,65,16,3,'#79e8df')
   for(const i of [19,74])box(wood,i,27,i+7,67)
   box(wood,12,41,88,47);stroke(c,[[50,44],[50,59]],gold,3)
   box('#91532e',43,54,57,65);roof('#387c9b',4,32)
  }else{
   box(wood,40,40,60,72)
   c.translate(50,43);c.rotate(o.angle||-.6)
   box(wood,-38,-6,25,6)
   stroke(c,[[0,-40],[-30,0],[0,40]],'#f3dda0',2)
   for(const [color,width] of [[ink,11],[wood,7],[gold,2]])stroke(c,[[0,-40],[16,-26],[20,0],[16,26],[0,40]],color,width)
   stroke(c,[[-30,0],[32,0]],'#faf1cb',4);shape('#accad6',[25,-8],[45,0],[25,8])
  }
 }else{
  const mill=k==='Windmill',forge=k==='Refinery'
  if(forge){box('#685565',65,9,82,53);box(stone,61,5,86,14)}
  shape(forge?'#796579':'#ffebbf',[mill?30:14,41],[mill?70:86,41],[88,91],[12,91])
  box(wood,39,65,60,91);box(gold,10,84,90,90)
  roof(mill?'#bb4836':forge?'#444661':'#188e89',mill?4:12,45)
  if(mill){
   c.translate(50,41);c.rotate(ms*.00048+.6)
   for(let i=0;i<4;i++){c.rotate(Math.PI/2);shape('#fff4cf',[0,0],[0,-40],[12,-40],[7,-11]);box(wood,-2,-41,2,0)}
   oval(c,0,0,7,7,ink);oval(c,0,0,5,5,gold)
  }else if(forge){
   box(ink,23,55,61,83);shape('#ff7626',[26,80],[32,63],[40,71],[49,56],[58,80])
   oval(c,42,78,12,4,gold)
   for(const [i,j] of [[55,85],[73,85],[64,77]])shape('#ceedff',[i,j+7],[i+4,j],[i+14,j],[i+18,j+7])
  }else{
   for(const i of [19,65])box('#44889b',i,57,i+15,73)
   oval(c,49,42,15,15,'#fffcea');stroke(c,[[49,32],[49,52]],'#168567',7);stroke(c,[[39,42],[59,42]],'#168567',7)
  }
 }
 c.restore()
}

function merchantShip(c,x,y,t){
 c.save();c.translate(x,y);c.scale(t/100,t/100)
 stroke(c,[[0,0],[0,-65]],'#503041',5)
 for(const [points,color] of [[[[4,-61],[34,-20],[4,-20]],'#fff2bf'],[[[-5,-51],[-28,-21],[-5,-21]],'#e05034'],[[[-44,-12],[43,-12],[29,7],[-29,7]],'#ab592b']]){
  c.beginPath();for(const [a,b] of points)c.lineTo(a,b)
  c.closePath();c.fillStyle=color;c.fill();c.strokeStyle='#503041';c.lineWidth=3;c.stroke()
 }
 stroke(c,[[-33,9],[32,9]],'#9decef',4);c.restore()
}
