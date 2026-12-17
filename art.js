// The four columns follow heroClasses. Each row contains a complete pose.
const heroSheetImage=new Image()
heroSheetImage.src='heroes.png'
function heroSprite(c,profession,step,x,y,w,h){
 if(!heroSheetImage.naturalWidth)return false
 const col=heroClasses[profession]?profession:0
 const row=[0,1,0,2][Math.floor(step||0)%4]
 const sw=heroSheetImage.naturalWidth/4,sh=heroSheetImage.naturalHeight/3
 c.drawImage(heroSheetImage,col*sw,row*sh,sw,sh,x,y,w,h)
 return true
}
function heroPortrait(profession){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=180
 canvas.setAttribute('aria-label',heroClasses[profession].name)
 const paint=()=>heroSprite(canvas.getContext('2d'),profession,0,0,0,180,180)
 if(!paint())heroSheetImage.addEventListener('load',paint,{once:true})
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
 if(defenseKinds.includes(k))return defenseArt(c,k,lv,x,y,w,h)
 if(k==='Market')return marketArt(c,lv,x,y,w,h)
 if(k==='Warehouse')return drawWarehouse(c,lv,x,y,w,h)
 if(k==='Outpost')return drawOutpost(c,lv,x,y,w,h)
 let i=k=='Camp'?11:k=='Wall'&&lv>=3?10:tiers.indexOf(k)
 if(i<0||!royal.naturalWidth)return false
 const row=Math.floor(i/4),top=[0,357,708][row]
 c.drawImage(royal,i%4*362+1,top,360,[356,347,372][row],x,y,w,h)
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
const dims={Rabbit:[.84,.8],Hen:[.88,.78],Deer:[1.52,1.48],Blacksmith:[1.65,1.65],Watchtower:[1.45,2.17],Workshop:[1.82,1.68],Snare:[1,.94],Market:[1.65,1.5],Villager:[.79,.87],Warehouse:[1.7,1.7],Outpost:[2.05,2.12],King:[2.2,2.2],Camp:[1.95,1.95],Farm:[1.55,1.55],Chapel:[1.6,1.6],Sawmill:[1.5,1.5],Frost:[1.5,1.65],Healer:[.8,.8],Hero:[1.18,1.18],Guard:[.82,.82],Archer:[.85,.85],Keep:[2.9,2.65],Tower:[1.38,1.65],Gate:[1.63,1.55],Wall:[1.21,1.12],Lodge:[1.65,1.65],Barracks:[1.68,1.7],Ogre:[1.3,1.3],Wood:[1.45,1.5],Water:[1.23,1.13],Slime:[.72,.72]}
const size=k=>dims[k]||[1,1]
// Suppress faint rectangular fringes on transparent sprites against dark grass.
// Composite the small tile twice with its own silhouette, then reuse it.
const tileCache=new Map()
function sprite(ctx,k,x,y,w,h){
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
function icon(k,lv=1){
 let el=document.createElement('canvas');el.width=el.height=128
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
    if(j%12===0)stroke(c,[[-7,1],[0,-4],[7,1]],'#649dbd77',2)
   }else if(i===1){
    oval(c,0,0,6+r()*25,2+r()*4,j%2?'#ffe4a250':'#a153332e',.15)
    if(j%14===0)for(let n=0;n<3;n++)oval(c,r()*10,-r()*5,4,3,'#af6349')
   }else if(i===2){
    oval(c,0,0,r()*35,3+r()*8,'#175e7b40')
    stroke(c,[[-7,1],[0,0],[7,1]],'#a7efe966',1.7)
    if(j%12===0)for(let n=-1;n<=1;n++)stroke(c,[[0,0],[6*n,-10-r()*5]],'#527943',2)
   }else{
    oval(c,0,0,r()*24,r()*13,'#13443635')
    for(let n=-1;n<=1;n++)oval(c,n*4,-5,2,6,j%2?'#a4ce78aa':'#254f3d99',n*.65)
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
  if(Math.min(Math.abs(x),Math.abs(y))<33||i%9)continue
  for(let j=-1;j<2;j++)stroke(c,[[x,y],[x+j*4+1,y-2-r()*5]],j?'#34755369':'#f4ef7999',1.6)
  if(i%63==0)for(let j=0;j<3;j++)oval(c,x+j*4,y-r()*6,2,1.7,i%2?'#ffef9e':'#fff9d9')
 }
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
 const el=document.createElement('canvas');el.width=el.height=112
 const c=el.getContext('2d');c.translate(54,95);c.scale(65,65);specialistArt(c,type)
 return el
}
function drawItem(c,o,x,y,T,ms,walking,motion={},joined=false){
 let k=o.kind||goods[o.k],[w,h]=size(k),unit=o.enemy&&k!='Camp'||o.owner&&!o.period||k=='Hero'
 c.save();c.translate(x,y);c.scale(T,T)
 // Extend adjoining wall art upward while keeping its foot on the same tile.
 if(joined){c.translate(0,.13);c.scale(1,1.31);c.translate(0,-.13)}
 if(k==='Villager'){
  ambientPose(c,o,k,ms,walking)
  villagerArt(c,-w/2,.22-h,w,h,walking?motion.stride:0)
  c.restore()
  if(o.hp<o.max){
   stroke(c,[[x-.3*T,y-.69*T],[x+.3*T,y-.69*T]],'#16383b',6)
   stroke(c,[[x-.3*T,y-.69*T],[x+(.6*o.hp/o.max-.3)*T,y-.69*T]],'#a7f698',4)
  }
  return
 }
 if(k!='Wall')oval(c,-.06,.12,w*.42,.115,'#1845394d',-.05)
 ambientPose(c,o,k,ms,walking)
 const age=s.tick-o.attack
 const attacking=age>=0&&age<8
 const pulse=attacking?Math.sin((age+1)*Math.PI/9):0
 const aim=attacking?Math.atan2(Math.sin(o.angle),Math.abs(Math.cos(o.angle))):0
 let active=unit&&(walking||k=='Flare')&&!attacking
 if(o.chilled>s.tick)oval(c,0,0,.51,.18,'#7cdfffaa')
 if(unit){
  if(k=='Flare')c.translate(0,-.25)
  const direction=attacking||o.cast?Math.cos(o.angle):motion.face||o.face||1
  if(direction<0)c.scale(-1,1)
  const ranged=o.gun||k==='Archer'||k==='Healer'||o.role==='mender'
  const lunge=pulse*(ranged?-.12:.22)
  c.translate(lunge*Math.cos(aim),lunge*Math.sin(aim)-(k==='Imp'?.16*pulse:0))
  c.rotate(pulse*(ranged?-.14:k==='Ogre'?.34:.19))
  if(k==='Slime')c.scale(1+.3*pulse,1-.28*pulse)
  if(o.wind>s.tick)c.rotate(-.32*(1-(o.wind-s.tick)/30))
 }
 if(o.faction){
  c.strokeStyle=factions[o.faction][2];c.lineWidth=.043
  oval(c,0,.07,.43,.14,c.strokeStyle+'4d');c.stroke()
  if(o.faction==='wing'){
   c.translate(0,-.22+.06*Math.sin(ms/130))
   for(const d of [-1,1])oval(c,d*.4,-.4,.29,.11,'#c5f4ff',d*.7*Math.sin(ms/95))
  }
  if(o.faction==='burrow'&&!o.surfaced)c.globalAlpha=.48
 }
 if(o.specialty){
  specialistArt(c,o.specialty,walking?Math.sin(ms/78):0,pulse,aim)
  h=1.46
 }else{
 const dressed=k==='Hero'&&heroSprite(c,o.profession,active?motion.stride:0,-w/2,.22-h,w,h)
 if(dressed){
  // A small, class-coloured accent shows the active set without covering the face.
  if(skillActive(o,s.tick)){
   const color=heroClasses[o.profession].color
   oval(c,0,.115,.44,.1,color+'45')
   c.strokeStyle=color;c.lineWidth=.025;c.stroke()
  }
 }else if(o.boss&&o.boss!=='bear')championArt(c,o.boss,ms,walking)
 else if(o.mirror||o.shade){
  c.globalAlpha=.78
  sprite(c,o.mirror?'Hero':'Guard',-.5,-.85,1,1)
  oval(c,0,-.35,.43,.57,'#9848ef55')
 }else if(o.wolf){
  oval(c,0,-.22,.42,.23,'#667688')
  for(const d of [-1,1]){
   const dx=d*.2
   stroke(c,[[dx,-.17],[dx+d*.08*Math.sin(ms/80),.1]],'#34465a',.11)
   stroke(c,[[.27+dx,-.43],[.22+dx,-.74],[.34+dx,-.55]],'#49596c',.08)
  }
  oval(c,.26,-.4,.29,.25,'#9aafbe')
  oval(c,.31,-.43,.05,.05,'#172b41')
  oval(c,.54,-.31,.09,.07,'#15263d')
 }else if(o.beast)beastArt(c,o,ms,walking)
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
 if(o.lv>1)rank(c,o.lv,w,h,o.pathType)
 const bow=k==='Hero'&&!dressed&&o.gun&&worn(o,1)
 if(k==='Archer'&&attacking||bow){
  c.save();c.translate(.23,-.29);c.rotate(aim)
  const pull=attacking?Math.max(0,1-age/3):0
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
 if(k==='Hero'&&!dressed&&worn(o,3)){
  oval(c,-.22,-.18,.145,.19,'#29394d')
  c.strokeStyle=gradeColors[worn(o,3)];c.lineWidth=.032;c.stroke()
  oval(c,-.22,-.18,.043,.043,gradeColors[worn(o,3)])
 }
 if(k==='Hero'&&!dressed&&!bow){
  c.save();c.translate(w*.28,-.17)
  const swing=pulse
  c.rotate(o.work?Math.sin(ms*.022)*.8:o.gun?aim-.22*swing:.43+(attacking?aim+2.25*swing:0))
  if(o.gun&&swing)c.translate(-.09*swing,0)
  if(o.gun){
   stroke(c,[[0,.08],[0,-.06],[.38,-.06]],'#253449',.12)
   stroke(c,[[.05,-.09],[.35,-.09]],'#e4c09b',.045)
  }else{
   stroke(c,[[0,.08],[0,-.44]],'#26374a',.087)
   stroke(c,[[0,-.11],[0,-.43]],gradeColors[worn(o,0)],.049)
   stroke(c,[[-.105,-.08],[.105,-.08]],o.work?'#343f52':'#ffbd4d',o.work?.17:.057)
  }
  c.restore()
 }
 }
 c.restore()
 if(o.hp<o.max||k=='Hero'){
  let top=y-(h-.15)*T
  stroke(c,[[x-.32*T,top],[x+.32*T,top]],'#12353b',7)
  stroke(c,[[x-.32*T,top],[x+(-.32+.64*o.hp/o.max)*T,top]],o.enemy||wounded(o)?'#ff8266':'#9fec88',4)
 }
}

// A two-tailed standard with a gold diamond marks the raid leader at any zoom.
function banner(c,x,y,t,ms){
 c.save();c.translate(x,y);c.scale(t,t)
 const wave=Math.sin(ms*.005)*.06
 stroke(c,[[0,.04],[0,-1.39]],'#2c182a',.066)
 stroke(c,[[0,.04],[0,-1.39]],'#e4a759',.03)
 oval(c,0,-1.4,.065,.065,'#ffdf80')
 c.beginPath();c.moveTo(.02,-1.32)
 c.quadraticCurveTo(.33,-1.39,.75,-1.28+wave)
 c.lineTo(.56,-1.05+wave);c.lineTo(.74,-.8+wave)
 c.quadraticCurveTo(.33,-.91,.02,-.8);c.closePath()
 c.fillStyle='#ae234e';c.fill();c.strokeStyle='#ffd195';c.lineWidth=.027;c.stroke()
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
 if(o.role==='shield'){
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
function villagerArt(c,x,y,w,h,t){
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
  oval(c,sign*.12,-.13+sign*.04*Math.sin(t),.045,.048,'#ffe0a0')
 }
 oval(c,0,-.38,.205,.055,'#915129')
 oval(c,0,-.405,.20,.055,'#ffdb7a')
 oval(c,0,-.45,.117,.075,'#eeb34b')
 stroke(c,[[-.1,-.424],[.1,-.424]],'#a14631',.025)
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

function combatEffect(c,f,x,y,X,Y,T){
 const p=Math.max(0,1-f.t/(f.heal?10:8)),style=f.style
 const color=f.heal?'#73ffbd':style==='freeze'||style==='frostWave'?'#94efff':style==='splash'?'#c5ff5b':f.red?'#ff9566':'#fff1b2'
 c.globalAlpha=1-p*p
 c.translate(x,y);c.rotate(Math.atan2(Y-y,X-x));c.scale(T,T)
 const d=Math.hypot(X-x,Y-y)/T
 if(style==='lightning'){
  const bolt=[[0,0]]
  for(let i=1;i<8;i++)bolt.push([d*i/8,.16*Math.sin(i*4.2+d+f.t*.32)])
  bolt.push([d,0])
  stroke(c,bolt,'#9250ff66',.2)
  stroke(c,bolt,'#c2a5ff',.087)
  stroke(c,bolt,'#efffff',.037)
  oval(c,d,0,.21*(1-p),.21*(1-p),'#ebddff')
 }else if(style==='arrow'||style==='shot'){
  c.translate(d*Math.min(1,p*1.4),0)
  if(style==='shot'){
   oval(c,0,0,.12,.055,'#ffb54b');oval(c,0,0,.07,.03,'white')
  }else{
   stroke(c,[[-.42,0],[0,0]],'#efc27f',.04)
   stroke(c,[[-.12,-.07],[0,0],[-.12,.07]],'#fffddd',.045)
   stroke(c,[[-.48,-.05],[-.37,0],[-.48,.05]],'#ef8451',.05)
  }
 }else if(style==='cut'||style==='claw'){
  for(let i=0;i<(style==='cut'?1:3);i++){
   c.beginPath();c.arc(0,i*.11-.08,.78+p*.25,p*2.8-2,p*2.8-.7)
   c.strokeStyle=color;c.lineWidth=.09*(1-p);c.stroke()
  }
 }else if(style==='thrust'){
  c.translate(d,0);c.rotate(p)
  for(let i=0;i<6;i++){c.rotate(Math.PI/3);stroke(c,[[p*.28,0],[p*.5,0]],color,.04)}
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
function castEffect(c,u,cx,cy,T){
 const m=u.cast,p=(s.tick-m.start)/(m.end-m.start),x=cx+m.x*T,y=cy+m.y*T
 const color=u.beast==='Ram'?'#ff9851':u.beast==='Spitter'?'#cafa56':'#8ceaff'
 c.save()
 oval(c,x,y,T*m.radius,T*m.radius,color+'33')
 c.strokeStyle=color;c.lineWidth=2;c.stroke()
 c.beginPath();c.arc(x,y,T*m.radius,-Math.PI/2,Math.PI*(2*p-.5));c.lineWidth=5;c.stroke()
 if(u.beast!=='Ram'){
  const a=cx+u.x*T,b=cy+(u.y-.45)*T
  oval(c,a+(x-a)*p,b+(y-b)*p-T*Math.sin(p*Math.PI),T*.14,T*.14,color)
 }
 c.restore()
}
function beastArt(c,o,ms,walking){
 const ice=o.beast==='Frost Moth',ram=o.beast==='Ram'
 const charge=o.cast?(s.tick-o.cast.start)/(o.cast.end-o.cast.start):0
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
function championArt(c,key,ms,walking){
 const color=bosses[key][2],ink='#222039',gold='#ffce65'
 const beat=Math.sin(ms/145),stride=walking?Math.sin(ms/85):0
 const wings=key==='dragon'||key==='devourer'
 const hood=key==='lich'||key==='shadow'
 const shell=key==='titan'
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
 if(!wings&&!hood){
  shape([[-.32,-1.46],[-.42,-1.79],[-.14,-1.65],[0,-1.92],[.15,-1.65],[.42,-1.79],[.32,-1.46]],gold)
  gem(0,-1.58,.097,'#f65162')
 }else if(hood)gem(0,-1.5,.14,key==='lich'?'#edffcf':'#fff4a3')
 c.restore()
}
