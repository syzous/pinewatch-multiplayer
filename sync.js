// State deltas for online play. A patch is one of:
// a primitive or array (replace), {'=':object} (replace),
// an object patch {key:patch,'-':[deleted keys]},
// an index patch for arrays {'#':length,index:patch},
// or a keyed patch for arrays of objects with unique ids {id:patch,'@':[ids in order]}.
// Reserved keys never appear in game state.
const syncObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
function syncKeyed(list){
 const map=new Map()
 for(const o of list){
  if(!syncObject(o)||typeof o.id!=='number'&&typeof o.id!=='string'||map.has(String(o.id)))return null
  map.set(String(o.id),o)
 }
 return map
}
function diff(a,b){
 if(a===b)return
 if(syncObject(b)){
  if(!syncObject(a))return {'=':b}
  const p={},gone=[]
  let n=0
  for(const k in b){const d=diff(a[k],b[k]);if(d!==undefined){p[k]=d;n++}}
  for(const k in a)if(!(k in b))gone.push(k)
  if(gone.length){p['-']=gone;n++}
  return n?p:undefined
 }
 if(!Array.isArray(a)||!Array.isArray(b))return b
 const before=b.length&&syncKeyed(a),after=before&&syncKeyed(b)
 if(after){
  const p={}
  let n=0
  for(const [k,o] of after){const d=diff(before.get(k),o);if(d!==undefined){p[k]=d;n++}}
  if(a.length!==b.length||b.some((o,i)=>a[i].id!==o.id)){p['@']=b.map(o=>o.id);n++}
  return n?p:undefined
 }
 const p={'#':b.length}
 let n=+(a.length!==b.length)
 for(let i=0;i<b.length;i++){const d=diff(a[i],b[i]);if(d!==undefined){p[i]=d;n++}}
 return n?p:undefined
}
// Keep previous playback frames immutable. Only copy changed branches.
function patch(a,p){
 if(!syncObject(p))return p
 if('=' in p)return p['=']
 if(Array.isArray(a)){
  if('#' in p){
   a=a.slice()
   a.length=p['#']
   for(const k in p)if(k!=='#')a[k]=patch(a[k],p[k])
   return a
  }
  if(!('@' in p))return a.map(o=>Object.hasOwn(p,o.id)?patch(o,p[o.id]):o)
  const map=new Map(a.map(o=>[String(o.id),o]))
  return p['@'].map(id=>{const k=String(id);return k in p?patch(map.get(k),p[k]):map.get(k)})
 }
 a={...a}
 for(const k in p){
  if(k==='-')for(const gone of p[k])delete a[gone]
  else a[k]=patch(a[k],p[k])
 }
 return a
}
// Server-only fields. Cooldowns count down every tick on every unit, even
// idle ones, so sending them would mark almost every entity as changed.
const serverOnly=k=>k==='input'||k==='path'||k==='cd'
// Snapshot mutable simulation data without a stringify/parse round trip.
// Keep the same omission and precision rules as the JSON transport.
function wireLeaf(value,key){
 if(typeof value!=='number')return value
 if(!Number.isFinite(value))return null
 if(Number.isInteger(value))return value||0
 const scale=key==='x'||key==='y'||key==='X'||key==='Y'?100:1000
 return Math.round(value*scale)/scale||0
}
function wireSnapshot(value,key=''){
 if(!value||typeof value!=='object')return wireLeaf(value,key)
 if(Array.isArray(value)){
  const out=new Array(value.length)
  for(let i=0;i<out.length;i++)out[i]=wireSnapshot(value[i])??null
  return out
 }
 const out={}
 for(const k of Object.keys(value)){
  if(serverOnly(k)||value[k]===undefined)continue
  out[k]=wireSnapshot(value[k],k)
 }
 return out
}
// Rebuild a wire tree from live state, keeping object identity for branches
// whose rounded values did not change. The patch matches diff(prev, state).
function wireUpdate(prev,value){
 const out=adopt(prev,value,'')
 return {state:out.node,patch:out.patch}
}
function adopt(prev,value,key){
 if(!value||typeof value!=='object'){
  const node=wireLeaf(value,key)
  return node===prev?{node:prev}:{node,patch:node}
 }
 if(Array.isArray(value))return adoptList(prev,value,key)
 if(!syncObject(prev)){
  const node=wireSnapshot(value)
  return {node,patch:{'=':node}}
 }
 // Copy only on the first change. Most entities and terrain are unchanged.
 let node=prev,patch
 for(const k of Object.keys(value)){
  const v=value[k]
  if(serverOnly(k)||v===undefined)continue
  if(v===prev[k])continue
  const child=adopt(prev[k],v,k)
  if(child.patch===undefined)continue
  if(!patch){node={...prev};patch={}}
  node[k]=child.node
  patch[k]=child.patch
 }
 for(const k in prev)if(!Object.hasOwn(value,k)||value[k]===undefined){
  if(!patch){node={...prev};patch={}}
  delete node[k]
  ;(patch['-']??=[]).push(k)
 }
 return {node,patch}
}
// Most defenses have only scalar properties. Use a direct comparison
// without allocating child patches. New, removed and nested fields fall
// through to the general encoder, including covered resources and orders.
function unchangedBuilding(old,b){
 if(!old||old.id!==b.id)return false
 for(const k in b)if(b[k]!==old[k]&&!serverOnly(k))return false
 for(const k in old)if(!Object.hasOwn(b,k))return false
 return true
}
function adoptList(prev,value,key){
 if(!Array.isArray(prev)){
  const node=wireSnapshot(value)
  return {node,patch:node}
 }
 const before=value.length&&syncKeyed(prev)
 const keyed=before&&syncKeyed(value)
 const reordered=prev.length!==value.length||keyed&&value.some((o,i)=>prev[i].id!==o.id)
 let node=prev,patch
 if(reordered){
  node=new Array(value.length)
  patch=keyed?{'@':value.map(o=>o.id)}:{'#':value.length}
 }
 for(let i=0;i<value.length;i++){
  const v=value[i]??null
  const old=keyed&&reordered?before.get(String(v.id)):prev[i]
  // Fog grids can contain thousands of unchanged integers per tick.
  if(v===old||key==='build'&&unchangedBuilding(old,v)){
   if(reordered)node[i]=old
   continue
  }
  const child=adopt(old,v,'')
  if(reordered)node[i]=child.node
  if(child.patch===undefined)continue
  if(!patch){node=prev.slice();patch=keyed?{}:{'#':value.length}}
  node[i]=child.node
  patch[keyed?v.id:i]=child.patch
 }
 return {node,patch}
}
// Bound speculative movement to a short gap in the authoritative stream.
function predictionWindow(rtt,jitter){
 return Math.min(450,Math.max(150,(rtt||0)+100+50*jitter))
}
function predictionCorrection(dx,dy,jitter,teleport){
 const distance=Math.hypot(dx,dy)
 if(teleport||distance>8)return null
 return Math.min(240,85+Math.min(4,jitter)*24+distance*15)
}
if(typeof module!='undefined')module.exports={diff,patch,wireSnapshot,wireUpdate,predictionWindow,predictionCorrection}
