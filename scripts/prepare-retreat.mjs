// Optional asset production step. Requires ImageMagick 6 with WebP.
import {execFileSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'
const root='frontend/scenery', source='reference/robins-retreat'
const dest=root+'/robins-retreat/backgrounds'
mkdirSync(dest,{recursive:true})
mkdirSync(root+'/mascots',{recursive:true})
const convert=(args,input)=>execFileSync('convert',args,{input,maxBuffer:16000000})
// Two supplied cottage paintings contain fixed lunar disks. Reconstruct
// just those areas from nearby clear night sky before the final encoding.
// Coordinates refer to the resized canvas. Never change the master files.
function nightSky(args,[x,y,radius]){
  const raw=convert([...args,'-depth','8','rgb:-'])
  const extent=radius+42
  // Use median sky colour beyond the halo, rejecting lit foliage and stars.
  const samples=[[],[],[]]
  for(let n=0;n<128;n++){
    const angle=n*Math.PI/64
    const px=x+Math.round(Math.cos(angle)*extent),py=y+Math.round(Math.sin(angle)*extent)
    const i=(py*1536+px)*3
    if(raw[i]<raw[i+2] && raw[i+2]<100)
      samples.forEach((v,k)=>v.push(raw[i+k]))
  }
  const tone=samples.map(v=>v.sort((a,b)=>a-b)[Math.floor(v.length/2)])
  for(let dy=-extent;dy<=extent;dy++)for(let dx=-extent;dx<=extent;dx++){
    const weight=Math.max(0,Math.min(1,(extent-Math.hypot(dx,dy))/37))
    if(!weight)continue
    const index=((y+dy)*1536+x+dx)*3
    if(Math.hypot(dx,dy)>radius+3 && raw[index]>raw[index+2])continue
    const a=weight*weight*(3-2*weight)
    for(let k=0;k<3;k++)raw[index+k]=Math.round(raw[index+k]*(1-a)+tone[k]*a)
  }
  return raw
}
const disks={summer:[1117,132,16],autumn:[1214,158,22]}
if(!process.argv.includes('--sprites-only')){
  for(const place of ['cottage','meadow','lakeside']){
    for(const appearance of ['winter','snowy-winter','spring','summer','autumn']){
      const season=appearance==='winter' && place!=='lakeside'?'snowless-winter':appearance
      for(const light of ['day','twilight','night']){
        const args=[`${source}/${place}-${season}-${light}.webp`,'-resize','1536x864!']
        const output=['-strip','-quality','79',`${dest}/rr-${place}-${appearance}-${light}.webp`]
        const disk=place==='cottage' && light==='night' && disks[appearance]
        if(disk)convert(['-size','1536x864','-depth','8','rgb:-',...output],nightSky(args,disk))
        else convert([...args,...output])
      }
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
