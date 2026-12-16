// Optional asset production step. Requires ImageMagick 6 with WebP.
import {execFileSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'
const root='frontend/scenery', source='reference/robins-retreat'
const dest=root+'/robins-retreat/backgrounds'
mkdirSync(dest,{recursive:true})
mkdirSync(root+'/mascots',{recursive:true})
const convert=(args,input)=>execFileSync('convert',args,{input,maxBuffer:16000000})
if(!process.argv.includes('--sprites-only'))for(const place of ['cottage','meadow','lakeside']){
  for(const appearance of ['winter','snowy-winter']){
  const season=appearance==='snowy-winter'?appearance:place==='lakeside'?'winter':'snowless-winter'
  for(const light of ['day','twilight','night']){
    convert([`${source}/${place}-${season}-${light}.webp`,'-resize','1536x864','-strip','-quality','79',`${dest}/rr-${place}-${appearance}-${light}.webp`])
  }
}

}
// Flood from outside each silhouette. Enclosed highlights remain opaque.
// Remove white matte from the partially covered pixels at feather edges.
const sheet=convert([source+'/robin-sprite.png','-depth','8','rgba:-'])
const width=1448,size=320
const boxes=[[14,19,305,350],[399,26,712,350],[822,27,1010,350],[392,471,737,693],[742,451,1045,693],[1109,441,1400,695],[23,755,314,1046],[363,723,649,1035],[679,793,1114,999]]
const atlas=Buffer.alloc(size*size*4*boxes.length)
for(const [pose,[x0,y0,x1,y1]] of boxes.entries()){
  const w=x1-x0,h=y1-y0
  const pixels=Buffer.alloc(w*h*4)
  for(let y=0;y<h;y++)sheet.copy(pixels,y*w*4,((y+y0)*width+x0)*4,((y+y0)*width+x1)*4)
  const stack=[0],seen=new Uint8Array(w*h)
  if(pose===1)stack.push((290-y0)*w+510-x0)
  while(stack.length){
    const i=stack.pop()
    if(seen[i])continue
    seen[i]=1
    const j=i*4,min=Math.min(pixels[j],pixels[j+1],pixels[j+2])
    if(min<148)continue
    const a=Math.max(0,Math.min(1,(246-min)/98))
    pixels[j+3]=255*a
    if(a)for(let k=j;k<j+3;k++)pixels[k]=Math.max(0,255+(pixels[k]-255)/a)
    if(i%w)stack.push(i-1)
    if(i%w<w-1)stack.push(i+1)
    if(i>=w)stack.push(i-w)
    if(i<w*(h-1))stack.push(i+w)
  }
  const tile=convert(['-size',w+'x'+h,'-depth','8','rgba:-','-trim','+repage','-resize','312x312','-gravity','South','-background','none','-extent','320x320','rgba:-'],pixels)
  tile.copy(atlas,pose*size*size*4)
}
convert(['-size','320x'+size*boxes.length,'-depth','8','rgba:-','-resize','192x','-define','webp:lossless=true',root+'/mascots/robin.webp'],atlas)
