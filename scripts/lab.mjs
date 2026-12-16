// Development preview only. No extension build or changes to release inventory.
import {build} from 'vite'
import {readFileSync as read, writeFileSync, mkdirSync, readdirSync} from 'node:fs'
const root='frontend/scenery'
const assets=readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.webp'))
const [{output}]=await build({configFile:false,mode:'lab',build:{
  write:false,lib:{entry:'lab/main.js',name:'RetreatLab',formats:['iife']}
}})
const tags=assets.map(f=>`<meta id="${f.split(/[\\/]/).pop()}" content="data:image/webp;base64,${read(root+'/'+f).toString('base64')}">`).join('')
const html=read('lab/index.html','utf8').replace('<!--assets-->',()=>tags)
 .replace('<!--script-->',()=>'<script>'+output[0].code+'</script>')
mkdirSync('dist/preview',{recursive:true})
writeFileSync('dist/preview/scenery-lab.html',html)
console.log('Open dist/preview/scenery-lab.html')
