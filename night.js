// The room clock drives all light transitions. The last twelve seconds of
// daylight are dusk. Dawn begins eight seconds before the end of a wave.
function nightLevel(tick,daylight=1800,night=1200){
 const phase=tick%(daylight+night)
 const dusk=Math.min(240,daylight/2),dawn=Math.min(160,night/2)
 const value=Math.max(0,Math.min(1,(phase-daylight+dusk)/dusk,(daylight+night-phase)/dawn))
 return value*value*(3-2*value)
}
if(typeof module!='undefined')module.exports=nightLevel
const moonSheets=[]
const materials=new Map()
let moonTerrain,moonlight=0
if(typeof document!='undefined'){
 for(const name of ['moon','moon-royal']){
  let img=new Image()
  img.src=name+'.png'
  moonSheets.push(img)
 }
}
function moonMeadow(terrain){
 // Reuse the same terrain geometry and paint paths and grass in separate
 // palettes once. Never read back the live game canvas.
 const surface=document.createElement('canvas')
 surface.width=terrain.width;surface.height=terrain.height
 const ctx=surface.getContext('2d')
 ctx.drawImage(terrain,0,0)
 const pixels=ctx.getImageData(0,0,surface.width,surface.height),rgba=pixels.data
 for(let i=0;i<rgba.length;i+=4){
  const r=rgba[i],g=rgba[i+1],b=rgba[i+2]
  if(b>r+45&&g>r+50){rgba[i]=r*.29;rgba[i+1]=g*.42;rgba[i+2]=b*.69;continue}
  const road=Math.min(1,Math.max(0,(r-g+6)/29))
  const l=(.35*r+.53*g+.12*b)-155
  rgba[i]=19+.25*l+36*road
  rgba[i+1]=52+.49*l+5*road
  rgba[i+2]=85+.58*l+17*road
 }
 ctx.putImageData(pixels,0,0)
 return surface
}
function moonSprite(c,k,level,x,y,w,h){
 if(defenseKinds.includes(k))return defenseArt(c,k,level||1,x,y,w,h,true)
 if(k==='Market')return marketArt(c,level||1,x,y,w,h,true)
 if(k==='Warehouse')return drawWarehouse(c,level||1,x,y,w,h,true)
 if(k==='Outpost')return drawOutpost(c,level||1,x,y,w,h,true)
 const upgraded=level>1||k=='Camp'
 const img=moonSheets[+upgraded]
 const n=k=='Camp'?11:k=='Wood'?10:k=='Water'?11:k=='Wall'&&level>=3?10:tiers.indexOf(k)
 if(n<0||!img?.naturalWidth)return false
 const row=Math.floor(n/4)
 const bounds=upgraded?[0,355,705,1060]:[0,360,705,1050]
 let sx=n%4*362,sy=bounds[row],sw=362,sh=bounds[row+1]-sy
 if(k=='Wall'){
  if(!upgraded){sx=56;sy=449;sw=271;sh=226}
  else if(n==4){sx=17;sy=416;sw=337;sh=263}
  else {sx=732;sy=760;sw=343;sh=296}
  x=-.51;y=-.72;w=1.02;h=.9
 }
 c.drawImage(img,sx,sy,sw,sh,x,y,w,h)
 if(k==='Keep')royalTrim(c,level,x,y,w,h)
 return true
}
// Cache small silhouettes so projecting a shadow costs one transformed blit.
function shadowMask(k,lv,profession){
 const key=k==='Hero'?'hero-'+profession:k+Math.min(3,lv||1)
 if(materials.has(key))return materials.get(key)
 let a=document.createElement('canvas');a.width=a.height=96
 let ctx=a.getContext('2d')
 ctx.setTransform(96,0,0,96,48,76)
 if(k==='Hero'&&heroSheetImage.naturalWidth)heroSprite(ctx,profession,0,-.5,-.8,1,1)
 else if(!moonSprite(ctx,k,lv,-.5,-.8,1,1))sprite(ctx,k,-.5,-.8,1,1)
 ctx.setTransform(1,0,0,1,0,0)
 ctx.globalCompositeOperation='source-in'
 ctx.fillStyle='#040d29';ctx.fillRect(0,0,96,96)
 if((k!=='Hero'||heroSheetImage.naturalWidth)&&[atlas,frontier,...moonSheets].every(a=>a.complete&&a.naturalWidth))materials.set(key,a)
 return a
}
function groundLight(c,x,y,width,length,direction,cold,flicker){
 c.save();c.translate(x,y);c.rotate(direction)
 const g=c.createLinearGradient(0,0,0,length)
 g.addColorStop(0,cold?'#45edffbf':'#ffb136db')
 g.addColorStop(.36,cold?'#25ccff48':'#ff8a284d')
 g.addColorStop(1,cold?'#197ad000':'#ff762000')
 c.globalAlpha*=flicker*.24
 c.fillStyle=g
 // Overlapping strips taper the sides while keeping the threshold bright.
 for(let band=0;band<6;band++){
  const mouth=width*(.15+.045*band),end=width*(.42+.19*band)
  c.beginPath();c.moveTo(-mouth,0);c.lineTo(mouth,0)
  c.lineTo(end,length);c.lineTo(-end,length);c.closePath();c.fill()
 }
 c.restore()
}
// Reflect the meadow at its edges and fade it beyond the playable frontier.
function drawMeadow(c,texture,T,w,h){
 const size=T*terrainSpan
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const x=camX+size*i,y=camY+size*j
  if(x-size/2>w||x+size/2<0||y-size/2>h||y+size/2<0)continue
  c.save();c.translate(x,y);c.scale(i?-1:1,j?-1:1)
  c.drawImage(texture,-size/2,-size/2,size,size)
  c.restore()
 }
}
function frontierShade(c,T,w,h){
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const x=camX+dx*(edge+.5)*T,y=camY+dy*(edge+.5)*T
  if(dx>0&&x>w||dx<0&&x<0||dy>0&&y>h||dy<0&&y<0)continue
  const shade=c.createLinearGradient(x,y,x+dx*T*6,y+dy*T*6)
  shade.addColorStop(0,'#0b293500');shade.addColorStop(1,'#0b2935eb')
  c.fillStyle=shade;c.fillRect(0,0,w,h)
 }
}
function darkGround(c,targets,T,ms,w,h,amount){
 if(!amount)return
 c.save();c.globalAlpha=amount
 drawMeadow(c,moonTerrain,T,w,h)
 // Wide bands of reflected moonlight moving through cloud shadows.
 const sweep=c.createLinearGradient(0,0,w*.85,h*.5)
 for(let i=0;i<=12;i++){
  const a=.045+.04*Math.cos(i*1.7+ms*.00026+camX*.003)
  sweep.addColorStop(i/12,'rgba(98,173,255,'+a+')')
 }
 c.fillStyle=sweep;c.fillRect(0,0,w,h)
 for(let {o,x,y,w:width,h:height} of targets){
  const k=o.kind||goods[o.k]
  if(o.animal||o.ore!=null||o.cargo||k=='Water'||k==='Wagon'||k==='Snare')continue
  const unit=k in runRows
  c.save();c.translate(x,y+.16*T)
  c.globalAlpha*=unit?.6:k=='Wall'?.27:.38
  const len=T*height*(unit?.55:k=='Wall'?.48:.66)
  c.transform(T*width/96,0,-len*.83/96,-len*.53/96,0,0)
  c.drawImage(shadowMask(k,o.lv,o.profession),-48,-96)
  c.restore()
 }
 c.save();c.globalCompositeOperation='screen'
 for(let {o,x,y} of targets){
  const k=o.kind
  if(!k||k=='Wall'||!tiers.includes(k)&&k!='Camp'&&k!='Outpost')continue
  let flicker=.91+.05*Math.cos(ms*.007+o.id)+.04*Math.sin(ms*.017+o.id)
  c.save();c.translate(x,y);c.scale(T,T)
  if(k=='Gate'){
   for(let dir of [-1,1])groundLight(c,dir*.46,.07,.63,1.32,-dir*.14,false,flicker)
  }else if(k=='Keep'){
   groundLight(c,.05,.1,1,2.65,0,false,flicker)
   for(let d of [-1,1])groundLight(c,d*1.05,.14,.57,1.44,-d*.57,false,flicker)
  }else if(k=='Frost'){
   for(let i=0;i<6;i++)groundLight(c,0,0,.55,1.55,i*Math.PI/3,true,flicker)
  }else groundLight(c,0,.06,.66,k=='Tower'?1.5:1.1,-.17,false,flicker)
  c.restore()
 }
 c.restore()
 let vignette=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.22,w/2,h/2,Math.hypot(w,h)*.52)
 vignette.addColorStop(0,'#02082900');vignette.addColorStop(1,'#01042399')
 c.fillStyle=vignette;c.fillRect(0,0,w,h)
 c.restore()
}
function torch(c,x,y,T,ms,seed,amount){
 const t=ms*.009+seed
 c.save();c.translate(x,y);c.scale(T,T);c.globalAlpha=amount
 stroke(c,[[0,0],[0,-.44]],'#13152e',.055)
 stroke(c,[[-.078,-.41],[.078,-.41]],'#bd6b29',.06)
 const flame=(height,r,color)=>{
  c.fillStyle=color;c.beginPath();c.moveTo(0,-.43)
  c.bezierCurveTo(-r*1.7,-.45,-r*.7,-.55,.054*Math.sin(t),-.43-height)
  c.bezierCurveTo(r*.42,-.56,r*1.8,-.44,0,-.43);c.fill()
 }
 flame(.29+.053*Math.sin(t*1.6),.11,'#ff651e')
 flame(.2+.036*Math.sin(t),.075,'#ffc343')
 flame(.13,.042,'#fffed0')
 for(let i=0;i<3;i++){
  let z=(ms*.00091+i/3+seed)%1
  c.globalAlpha=amount*(1-z)
  oval(c,.09*Math.sin(8*z+t*.4),-.63-z*.47,.016,.023,'#ffce52')
 }
 c.restore()
}
function nightDetail(c,v,T,ms,amount){
 if(!amount)return
 const {x,y,o}=v,k=o.kind||goods[o.k]
 if(k=='Keep'||k=='Camp'||k=='Outpost'){
  for(let d of [-1,1])torch(c,x+d*T*(k=='Keep'?1.08:.68),y+T*.17,T,ms,o.id+d,amount)
 }
 if(k=='Tower')torch(c,x+T*.29,y+T*.13,T,ms,o.id,amount)
 if(k=='Wood'||k=='Water'){
  const seed=o.x*123+o.y*37
  c.save()
  for(let i=0;i<3;i++){
   const phase=seed+i*1.6+ms*.0021
   c.globalAlpha=amount*(.5+.5*Math.sin(phase))
   const px=x+T*(Math.cos(phase*.37)*.73),py=y+T*(Math.sin(phase*.53)*.39-.25)
   if(k=='Wood')oval(c,px,py,1.6,1.6,'#f5ff9f')
   else stroke(c,[[x+Math.sin(phase)*T*.2,y-i*T*.08],[x+Math.sin(phase)*T*.2+T*.12,y-i*T*.08]],'#dbfbff',1.4)
  }
  c.restore()
 }
}
