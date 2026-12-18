const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const scripts=['vi.js','i18n.js'].map(file=>fs.readFileSync(require.resolve('./'+file),'utf8')).join('\n')

test('Vietnamese is the default for HUD, combat, map and multiplayer',()=>{
 const translate=vm.runInNewContext(scripts+';uiText')
 for(const [source,target] of [
  ['Party 1/16','Tổ đội 1/16'],['Stormcaller','Pháp sư sấm'],
  ['+20 Wood · 30 Food','+20 Gỗ · 30 Lương thực'],
  ['Frostpine','Rừng Thông Tuyết'],['20s left','20 giây còn lại'],
  ['Room full','Phòng đầy'],['3/3 bursts','3/3 lần bộc phá'],
  ['https://example.com/?room=GUARD','https://example.com/?room=GUARD']
 ])assert.equal(translate(source),target)
})

test('live changes translate, names stay intact and language survives reload',()=>{
 const text=data=>({nodeType:3,data,isConnected:true})
 const element=(skip,...childNodes)=>({
  nodeType:1,childNodes,matches:()=>skip,hasAttribute:key=>key==='title',
  getAttribute(key){return this[key]},setAttribute(key,value){this[key]=value}
 })
 const label=text('Build'),name=text('Wood'),button=element(true)
 const root=element(false,button,label,element(true,name))
 root.title='Wood'
 let notify
 const storage=new Map()
 const context={
  document:{documentElement:root,getElementById:()=>button},
  localStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)},
  MutationObserver:class{constructor(callback){notify=callback}observe(){}}
 }
 vm.runInNewContext(scripts,context)
 assert.equal(root.lang,'vi')
 assert.equal(label.data,'Xây')
 assert.equal(root.title,'Gỗ')
 assert.equal(name.data,'Wood')
 label.data='Food'
 notify([{type:'characterData',target:label}])
 assert.equal(label.data,'Lương thực')
 button.onclick()
 assert.equal(root.lang,'en')
 assert.equal(label.data,'Food')
 assert.equal(root.title,'Wood')
 assert.equal(vm.runInNewContext(scripts+";uiText('Build')",{localStorage:context.localStorage}),'Build')
 button.onclick()
 assert.equal(label.data,'Lương thực')
 assert.equal(storage.get('pinewatch.language'),'vi')
})
