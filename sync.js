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
// Applies in place where possible; always use the return value.
function patch(a,p){
 if(!syncObject(p))return p
 if('=' in p)return p['=']
 if(Array.isArray(a)){
  if('#' in p){
   a.length=p['#']
   for(const k in p)if(k!=='#')a[k]=patch(a[k],p[k])
   return a
  }
  const map=new Map(a.map(o=>[String(o.id),o]))
  return (p['@']||a.map(o=>o.id)).map(id=>{const k=String(id);return k in p?patch(map.get(k),p[k]):map.get(k)})
 }
 for(const k in p){
  if(k==='-')for(const gone of p[k])delete a[gone]
  else a[k]=patch(a[k],p[k])
 }
 return a
}
if(typeof module!='undefined')module.exports={diff,patch}
