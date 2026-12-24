const test=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const match=require('./game')
const source=['game','vi','i18n','guidance'].map(file=>fs.readFileSync(require.resolve('./'+file),'utf8')).join('\n')
function setup(){
 const m=match(()=>.54)
 m.join(1)
 const {s}=m,p=s.players[0],b=s.build.find(o=>o.kind==='Tower')
 m.input(1,{a:'Upgrade',target:b.id})
 const make=tag=>({tag,dataset:{},children:[],setAttribute(){},append(...nodes){this.children.push(...nodes)},replaceChildren(){this.children=[]}})
 const root=make('aside'),section=make('section')
 section.prepend=node=>section.children.unshift(node)
 root.dataset.context='upgrade'
 const ctx={s,p,focus:b.id,panel:{open:true,close(){this.open=false},querySelector:()=>section},
  $:key=>key==='unlockHelp'?root:null,
  icon:kind=>make(kind),price:cost=>cost.join('/'),guildView:()=>{ctx.panel.open=true;root.dataset.context='hall'},
  inspect:o=>{ctx.inspected=o}}
 const api=vm.runInNewContext(source+';({ageAdvice,guideContent,refreshGuidance,studyHint,resourceAdvice,uiText})',ctx)
 ctx.document={createElement:make}
 return {m,s,p,b,root,section,ctx,...api}
}
test('level 2 explains Bronze in Vietnamese, opens research and returns to the same tower',()=>{
 const {root,ctx,section,b,refreshGuidance,uiText}=setup()
 refreshGuidance()
 const [progress,location,one,two,action]=root.children
 assert.equal(progress.children[0].tag,'Keep')
 assert.equal(location.children[0].tag,'ResearchRange')
 assert.equal(one.children[0].tag,'ResearchStone')
 assert.equal(two.children[0].tag,'ResearchMeal')
 assert.match(uiText(progress.children[1].children[0].textContent),/Thời đồ đồng · 0 \/ 2 nghiên cứu/)
 assert.match(uiText(action.textContent),/Hội quán.*U/)
 assert.equal(ctx.s.research,undefined)
 action.onclick()
 assert.equal(root.dataset.context,'hall')
 assert.equal(ctx.s.research,undefined)
 section.children[0].onclick()
 assert.equal(ctx.inspected,b)
})
test('shared progress handles an active project and switches to remaining material costs when Bronze unlocks',()=>{
 const {m,s,p,root,refreshGuidance,ageAdvice}=setup()
 m.join(2)
 Object.assign(s.players[1],{x:0,y:1})
 m.input(2,{a:'Research',index:0})
 refreshGuidance()
 assert.ok(root.children.some(o=>o.children[1]?.children[0].textContent==='Researching · Stonework'))
 assert.deepEqual([...ageAdvice(s,p,1).choices],[2])
 s.tick=s.research.end-1;m.step()
 refreshGuidance()
 assert.equal(root.children[0].children[1].children[2].value,1)
 m.input(2,{a:'Research',index:2})
 s.tick=s.research.end-1;m.step()
 refreshGuidance()
 assert.deepEqual(s.studies,[0,2])
 assert.equal(root.children[0].children[0].tag,'Wood')
 assert.match(root.children[0].children[1].children[0].textContent,/Missing · 15 Wood/)
 assert.equal(root.children[1].children[0].tag,'Gold')
 s.bag[0]+=15;s.bag[1]+=10
 refreshGuidance()
 assert.equal(root.hidden,true)
})
test('higher ages, unfinished prerequisites, range, shortages and storage have actionable hints',()=>{
 const {s,p,b,guideContent,resourceAdvice,studyHint}=setup()
 s.studies=[0,2];b.lv=3
 assert.deepEqual([...guideContent('upgrade').rows[0].progress],[2,4])
 assert.match(studyHint(s,p,1),/captain/)
 assert.match(studyHint(s,p,3),/chest/)
 assert.match(studyHint(s,p,5),/Trail boots/)
 s.studies.push(4,3);b.lv=5
 assert.deepEqual([...guideContent('upgrade').rows[0].progress],[4,6])
 assert.match(studyHint(s,p,5),/escort/)
 s.banners=1;p.x=12
 assert.match(studyHint(s,p,1),/3 tiles/)
 p.x=0;p.y=1;s.bag[0]=0
 assert.match(studyHint(s,p,1),/Missing/)
 const rows=resourceAdvice(s,[200,0,20])
 assert.deepEqual(rows.map(o=>o.art).join(','),'Warehouse,Wood,Silver')
 assert.match(rows[1].body,/Sawmill/)
})

test('keep 5 shows the exact storage gap and offers the missing field projects after expansion',()=>{
 const {s,p,ctx,guideContent,ageAdvice,uiText}=setup()
 const keep=s.build[0]
 keep.lv=5;ctx.focus=keep.id;s.studies=[0,1,2,4]
 s.bag=[160,100,40,40,40]
 const rows=guideContent('upgrade').rows
 assert.ok(rows.some(r=>r.title==='Additional Warehouse levels needed · 3'))
 assert.ok(rows.some(r=>r.title==='Imperial logistics · 0 / 3'))
 assert.equal(ageAdvice(s,p,3).choices.length,0)
 for(let id=1;id<=3;id++)s.build.push({id:-id,kind:'Warehouse',lv:1,hp:100})
 assert.deepEqual([...ageAdvice(s,p,3).choices],[3,5])
 assert.match(uiText('Additional Warehouse levels needed · 3'),/nhà kho.*3/)
})
