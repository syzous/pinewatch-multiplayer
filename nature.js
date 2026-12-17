// Decorative motion uses world coordinates so panning never slides the ground.
const reduceNature=matchMedia('(prefers-reduced-motion: reduce)')
function breeze(x,y,t){
 const gust=.5+.5*Math.sin(x*.48+y*.23-t*1.7)
 return .27+.8*gust*gust+.3*Math.sin(x*1.4-y*.85-t*3.1)
}
function meadowLife(c,cx,cy,scale,w,h,ms,light,climate){
 const t=reduceNature.matches?0:ms/1000
 const storm=['Rain','Blizzard'].includes(climate.name),snow=climate.season==='Winter'
 const left=Math.max(-edge,Math.floor(-cx/scale)-1),right=Math.min(edge,Math.ceil((w-cx)/scale)+1)
 const top=Math.max(-edge,Math.floor(-cy/scale)-1),bottom=Math.min(edge,Math.ceil((h-cy)/scale)+1)
 const fall=climate.season==='Autumn'
 const colors=light>.55?['#194050','#47867e','#94bc93']:snow?['#4b7866','#9bb698','#e8f3cb']:fall?['#73732d','#b7b64c','#ffda74']:['#357646','#74ab42','#d3e66d']
 c.save();c.translate(cx,cy);c.scale(scale,scale)
 // A broad cloud shadow and its trailing edge move across the turf.
 if(light<.75&&!storm){
  const x=20*Math.sin(t*.073),y=8*Math.cos(t*.12)
  const shade=c.createRadialGradient(x,y,.7,x,y,8)
  shade.addColorStop(0,'#1d46552a');shade.addColorStop(1,'#1d465500')
  c.fillStyle=shade;c.fillRect(x-8,y-8,16,16)
 }
 const water=landscape(s).water
 const insects=[]
 c.globalAlpha=.8-light*.2
 const blades=[new Path2D(),new Path2D(),new Path2D()]
 for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
  if(!x||!y||water.has(cell(x,y)))continue
  const hash=Math.imul((x+37)*1237+(y+41)*727,1597334677)>>>0
  if(hash%5<3)continue
  const px=x+(hash%101-50)*.009,py=y+((hash>>>8)%101-50)*.009
  const wild=Math.abs(x)>7||Math.abs(y)>4
  const size=(wild?.095:.07)+((hash>>>16)%11)*.005
  const wind=breeze(px,py,t)*(storm?.95:.62)
  const count=scale<30?3:3+(hash>>>17)%3
  for(let i=0;i<count;i++){
   const blade=blades[i%3],dx=(i-(count-1)*.5)*.038
   const height=size*(.65+((hash>>>(i+5))%7)*.067)
   const base=px+dx,tip=base+dx*.9+wind*height
   blade.moveTo(base-.014,py)
   blade.quadraticCurveTo(base,py-height*.72,tip,py-height)
   blade.quadraticCurveTo(base+.024,py-height*.38,base+.014,py)
  }
  if(hash%13===0&&!snow){
   const fx=px+wind*size,fy=py-size
   stroke(c,[[px,py],[fx,fy]],colors[0],.017)
   for(let i=0;i<4;i++)oval(c,fx+Math.cos(i*1.57)*.042,fy+Math.sin(i*1.57)*.042,.039,.035,light>.5?'#99abb9':hash%2?'#fff4cc':'#ffac89')
   oval(c,fx,fy,.026,.028,'#e8a430')
  }
  if(hash%29===0&&!storm)insects.push([px,py,hash%97])
 }
 blades.forEach((path,i)=>{c.fillStyle=colors[i];c.fill(path)})
 for(const [px,py,seed] of insects){
  const a=t*(.72+seed%5*.1)+seed,x=px+.7*Math.sin(a)+.22*Math.cos(3*a),y=py-.34+.43*Math.cos(a*1.7)
  if(light>.48){
   const pulse=.6+.4*Math.sin(a*3)
   c.globalAlpha=.12*pulse;oval(c,x,y,.135,.135,'#edff74')
   c.globalAlpha=pulse;oval(c,x,y,.036,.036,'#fbffab')
  }else if(!snow){
   const bee=seed%3===0,wing=.018+Math.abs(Math.sin(t*(bee?22:10)+seed))*.061
   c.globalAlpha=.24;oval(c,x-.05,y+.26,.075,.024,'#19372a')
   c.globalAlpha=.96
   for(const d of [-1,1]){
    const color=bee?'#f0ffff':seed%2?'#ffb44d':'#84e8ff'
    oval(c,x+d*wing*.72,y-.028,wing,bee?.036:.085,'#394458',d*.44)
    oval(c,x+d*wing*.72,y-.028,wing*.78,bee?.028:.066,color,d*.44)
   }
   oval(c,x,y,.019,.067,'#293639')
   if(bee)oval(c,x,y,.025,.031,'#ffd33d')
  }
 }
 // A few loose leaves ride each gust. No screen-relative particle spawning.
 if(!reduceNature.matches)for(let row=top;row<=bottom;row++){
  if(row%3)continue
  const along=t*(storm?3.8:1.65)+row*7.41
  for(let i=Math.floor((left-along)/12);i<=(right-along)/12;i++){
   const x=i*12+along,y=row+Math.sin(t*1.9+row)*.38
   if(Math.abs(x)>edge)continue
   c.globalAlpha=.55
   oval(c,x,y,.092,.036*Math.abs(Math.cos(t*4+row)),fall?'#f8af4d':light>.5?'#84afbf':'#eaf3a2',.7*Math.sin(t*3+i))
   c.globalAlpha=.14
   c.beginPath();c.moveTo(x-.18,y);c.quadraticCurveTo(x-.55,y-.12,x-1.08,y+.08)
   c.lineWidth=.018;c.strokeStyle='#f5ffe4';c.stroke()
  }
 }
 c.restore()
}

// Small flocks pass over the valley intermittently, with shadows on the ground.
function swallows(c,cx,cy,scale,ms,light){
 if(reduceNature.matches||light>.38||['Rain','Blizzard'].includes(weatherFor(s).name))return
 const t=ms/1000,flight=Math.floor((t+6)/23),across=((t+6)%23)*3.2-30
 if(across>34)return
 const d=flight%2?1:-1
 c.save();c.translate(cx,cy);c.scale(scale,scale)
 for(let i=0;i<5;i++){
  const x=d*(across-i*.62),y=.26*across+Math.sin(flight*1.7)*9+Math.sin(i*4.2)*.72+.19*Math.sin(t*2+i)
  if(Math.abs(x)>edge||Math.abs(y)>edge)continue
  oval(c,x-.5,y+1,.21,.07,'#162e382a')
  c.save();c.translate(x,y);c.scale(d,1);c.rotate(.22)
  const span=.16+.12*Math.sin(t*10+i*3)
  stroke(c,[[-.14,-span],[.04,-span*.56],[0,0],[.04,span*.56],[-.14,span]],'#203b48',.048)
  oval(c,0,0,.136,.046,'#172f40')
  stroke(c,[[-.18,-.055],[-.09,0],[-.18,.055]],'#172f40',.03)
  c.restore()
 }
 c.restore()
}

function ambientPose(c,o,k,ms,walking){
 if(reduceNature.matches||o.frozenUntil>s.tick)return
 const t=ms/1000
 if(k==='Wood'||k==='Food'){
  const wind=breeze(o.x,o.y,t)
  c.transform(1,0,-wind*(k==='Wood'?.058:.095),1,0,0)
 }else if(!walking&&(k==='Hero'||o.enemy&&k!=='Camp'||isSoldier(o)||isVillager(o))){
  const breath=Math.sin(t*(2.25+o.id%5*.19)+o.id*2.4)
  c.scale(1-.012*breath,1+.032*breath)
  c.rotate(.021*Math.sin(t*1.45+o.id))
 }
}

function settlementLife(c,o,x,y,T,ms,townSeed=0){
 if(reduceNature.matches)return
 const t=ms/1000
 c.save();c.translate(x,y);c.scale(T,T)
 if(o.k===3){
  for(let i=0;i<2;i++){
   const phase=(t*.67+i*.5)%1
   c.globalAlpha=.84*(1-phase)
   oval(c,.12*Math.sin(o.x+i*2),-.06,.06+.28*phase,.03+.095*phase,'transparent')
   c.lineWidth=.018;c.strokeStyle='#edffff';c.stroke()
  }
 }else if(o.kind==='Keep'||o.kind==='Blacksmith'||o.kind==='Sawmill'){
  const keep=o.kind==='Keep'
  const wind=breeze(o.x,o.y,t)
  for(let j=0;j<6;j++){
   const f=(t*.34+j/6)%1
   c.globalAlpha=(1-f)*.34
   oval(c,(keep?.66:.33)+f*(.76+.35*wind)+Math.sin(7*f+t)*.06,(keep?-1.63:-1)-1.18*f,.075+.13*f,.09+.11*f,'#f7ead6')
  }
  if(keep){
   c.globalAlpha=1
   stroke(c,[[0,-1.98],[0,-2.72]],'#593839',.042)
   const tip=-2.44+.065*Math.sin(6*t)
   c.beginPath();c.moveTo(0,-2.69);c.quadraticCurveTo(.29,-2.74+.1*wind,.54,tip-.12)
   c.lineTo(.38,tip);c.lineTo(.55,tip+.1);c.quadraticCurveTo(.23,-2.34,0,-2.4)
   c.fillStyle=['#cf4650','#8350b5','#138e94'][townSeed%3];c.fill();c.strokeStyle='#663540';c.lineWidth=.024;c.stroke()
   oval(c,.15,-2.54,.055,.065,'#ffda70');oval(c,0,-2.74,.052,.052,'#ffdf89')
  }
 }
 c.restore()
}

function drawWildlife(c,o,x,y,T,ms,motion,walking){
 const deer=o.kind==='Deer',hen=o.kind==='Hen'
 const t=reduceNature.matches?0:ms/1000
 const phase=t*2.6+o.id
 const step=walking?Math.sin(motion.stride*1.55):0
 const peek=reduceNature.matches?0:Math.max(0,Math.sin(phase*.67))**5
 const blink=Math.sin(phase*.83)>.994
 const fur=deer?'#c8783e':hen?'#fff0bc':'#e5c8a2',ink=deer?'#542f2a':hen?'#884228':'#694938'
 const patch=(x,y,a,b,color,angle=0)=>{
  oval(c,x,y,a,b,color,angle)
  c.lineWidth=.022;c.strokeStyle=ink;c.stroke()
 }
 c.save();c.translate(x,y);c.scale(T,T)
 oval(c,0,.075,deer?.56:.32,deer?.14:.09,'#24382655')
 if(hen&&!(o.eggAt>s.tick)){
  patch(-.3,.01,.077,.102,'#fff6dc',.35)
  oval(c,-.32,-.03,.016,.025,'white')
 }
 c.scale(motion.face||o.face,1)
 if(deer){
  for(const d of [-1,1])for(const back of [-1,1]){
   const foot=d*.29+back*.065
   stroke(c,[[foot,-.4],[foot-d*.06,-.2],[foot+back*d*.12*step,.055-Math.max(0,step*d*back)*.09]],back===1?'#77432c':'#573c30',.069)
  }
  c.translate(0,-.035*Math.abs(step))
  patch(-.44,-.54,.145,.065,'#fff2db',.65+.18*Math.sin(phase*2))
  patch(-.05,-.45,.435,.238,fur)
  oval(c,-.03,-.36,.31,.122,'#f1b477')
  for(let i=0;i<5;i++)oval(c,-.32+i*.086,-.54+(i%2)*.06,.026,.021,'#ffebbd')
  c.translate(.24,-.5);c.rotate(.04*Math.sin(phase)+peek*1.38)
  patch(.09,-.16,.13,.28,fur,.43)
  c.translate(.22,-.37)
  for(const d of [-1,1]){
   stroke(c,[[d*.07,-.09],[d*.13,-.26],[d*.19,-.39]],'#603f31',.037)
   stroke(c,[[d*.13,-.26],[d*.055,-.36]],'#603f31',.031)
   patch(d*.16,-.13,.13,.057,fur,-d*.63)
  }
  patch(0,0,.191,.174,fur)
  patch(.15,.069,.124,.081,'#ffe3b4',.21)
  oval(c,.262,.074,.044,.04,'#39282a')
 }else if(hen){
  for(const d of [-1,1])stroke(c,[[d*.07,-.15],[d*.085+d*.05*step,.05],[d*.085+d*.05*step+.055,.06]],'#d28a29',.033)
  c.translate(0,-.022*Math.abs(step))
  for(let i=0;i<3;i++)patch(-.245,-.26+i*.054,.14,.057,i===1?'#ce7946':fur,.91-i*.42)
  patch(-.03,-.19,.255,.177,fur)
  patch(-.085,-.181,.15,.094,'#f4c572',-.28)
  c.translate(.15,-.36);c.rotate(.09*Math.sin(phase)+1.26*peek)
  for(let i=0;i<3;i++)oval(c,-.06+.057*i,-.124,.044,.066,'#d63e33')
  patch(0,0,.128,.138,fur)
  stroke(c,[[.108,-.012],[.209,.023],[.106,.04]],'#ee9129',.035)
 }else{
  c.translate(0,-Math.abs(step)*.13)
  patch(-.254,-.134,.093,.092,'#fffbeb')
  patch(-.06,-.15,.222,.18,fur)
  patch(-.123,-.09,.122,.11,'#c8a47d')
  for(const d of [-1,1])patch(.025+d*.124+step*.04,.002,.103,.047,'#fff2db')
  c.translate(.15,-.223+.043*peek)
  for(const d of [-1,1]){
   const angle=d*.23-.22+.14*Math.sin(phase+d)
   patch(.056*d,-.222,.057,.183,fur,angle)
   oval(c,.056*d,-.23,.028,.119,'#e9988c',angle)
  }
  patch(0,0,.158,.144,fur)
  oval(c,.083,.064,.083,.067,'#fff6de')
  oval(c,.15,.033,.024,.019,'#ab5f5c')
 }
 oval(c,.045,-.026,.027,blink?.005:.039,'#291d24')
 if(!blink)oval(c,.052,-.04,.009,.012,'#fff')
 c.restore()
}
function wildlifeTip(o){
 const remaining=Math.ceil((o.eggAt-s.tick)/20)
 const action=remaining>0?'Eggs in '+remaining+'s':s.bag[4]>=storageLimit(s,4)?'Food storage full':
  (o.kind==='Hen'?'Click to collect eggs':'Click to hunt')+' · +'+Math.min(animalFood[o.kind],storageLimit(s,4)-s.bag[4])+' food · '+animalRange(p,o)+' tiles'
 return o.kind+'<small>'+action+'</small>'
}
