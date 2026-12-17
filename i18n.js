// Localize only rendered text. Network commands, save keys, player names and form
// values must keep the exact identifiers shared with the simulation.
const uiText=(()=>{
 const preference='pinewatch.language'
 let language='vi'
 try{if(localStorage.getItem(preference)==='en')language='en'}catch{}
 const dictionary=new Map()
 for(const [key,value] of Object.entries(vietnamese)){
  const lower=key.toLowerCase()
  if(!dictionary.has(lower))dictionary.set(lower,value)
 }
 const escape=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
 // Try complete sentences before fragments around dynamic amounts and timers.
 const phrases=Array.from(dictionary.keys()).sort((a,b)=>b.length-a.length).map(escape)
 const tokens=new RegExp('(?<![a-z])(?:'+phrases.join('|')+')(?![a-z])','gi')
 const cache=new Map()
 function translate(text){
  if(language==='en'||typeof text!=='string'||text.includes('://')||!/[a-z]/i.test(text))return text
  if(cache.has(text))return cache.get(text)
  const result=text.replace(tokens,(phrase,index)=>{
   const translated=dictionary.get(phrase.toLowerCase())
   const lower=phrase[0]===phrase[0].toLowerCase()&&/[a-z]/.test(phrase[0])
   const prefix=index&&phrase.startsWith('s ')&&/\d/.test(text[index-1])?' ':''
   return prefix+(lower?translated[0].toLowerCase()+translated.slice(1):translated)
  })
  if(cache.size>=2500)cache.clear()
  cache.set(text,result)
  return result
 }
 if(typeof document==='undefined')return translate
 const button=document.getElementById('language')
 const originals=new WeakMap()
 const attrs=['title','aria-label','placeholder']
 function render(node,key,current){
  if(!current)return
  let fields=originals.get(node)
  const last=fields?.[key]
  const source=last?.output===current?last.source:current
  const output=translate(source)
  if(current===output)return
  if(!fields){fields={};originals.set(node,fields)}
  fields[key]={source,output}
  if(key==='text')node.data=output
  else node.setAttribute(key,output)
 }
 function localize(node){
  if(node.nodeType===3){
   render(node,'text',node.data)
   return
  }
  if(node.nodeType!==1||node.matches('script,style,svg,[translate=no]'))return
  for(const key of attrs)if(node.hasAttribute(key))render(node,key,node.getAttribute(key))
  for(const child of node.childNodes)localize(child)
 }
 function refresh(){
  document.documentElement.lang=language
  button.textContent=language==='vi'?'EN':'VI'
  button.title=language==='vi'?'Switch to English':'Chuyển sang tiếng Việt'
  button.setAttribute('aria-label',button.title)
  localize(document.documentElement)
 }
 refresh()
 // Most panels and combat notices are generated after the initial page load.
 // Process changed subtrees before paint without replacing controls or listeners.
 const observer=new MutationObserver(records=>{
  const changed=new Set()
  for(const record of records){
   if(record.type==='childList')for(const node of record.addedNodes)changed.add(node)
   else changed.add(record.target)
  }
  for(const node of changed){
   if(!node.isConnected||changed.has(node.parentNode))continue
   if(node.parentElement?.closest('script,style,svg,[translate=no]'))continue
   localize(node)
  }
 })
 observer.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributeFilter:attrs})
 button.onclick=()=>{
  language=language==='vi'?'en':'vi'
  try{localStorage.setItem(preference,language)}catch{}
  refresh()
 }
 return translate
})()
