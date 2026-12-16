const fs=require('node:fs')
const path=require('node:path')
const output=path.join(__dirname,'dist')
fs.mkdirSync(output,{recursive:true})
for(const name of [...require('./assets'),'assets.js','server.js']){
 fs.copyFileSync(path.join(__dirname,name),path.join(output,name))
}
console.log('Built Pinewatch. Run node dist/server.js to play.')
