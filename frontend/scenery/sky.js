// A continuous light field advects across the painting. Only low-frequency
// luminance from verified sky pixels can travel. Fine painted edges stay put.
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>x*x*(3-2*x)
const ease=x=>smooth(clamp(x))
let turbulence
function texture(){
  if(turbulence)return turbulence
  const field=new Float32Array(1024*256)
  let seed=72931
  for(const size of [128,64,32,16,8]){
    const stride=1024/size,rows=256/size
    const values=Float32Array.from({length:stride*rows},()=>{
      seed=Math.imul(seed,1664525)+1013904223|0
      return seed/2147483648
    })
    for(let y=0;y<256;y++){
      const row=Math.floor(y/size)*stride,next=(row+stride)%values.length
      const v=smooth(y%size/size)
      for(let x=0;x<1024;x++){
        const a=Math.floor(x/size),b=(a+1)%stride,u=smooth(x%size/size)
        const top=values[row+a]*(1-u)+values[row+b]*u
        const base=values[next+a]*(1-u)+values[next+b]*u
        field[y*1024+x]+=(top*(1-v)+base*v)*Math.sqrt(size/128)
      }
    }
  }
  return turbulence=field
}
function edge(line,y){
  const j=line.findIndex(p=>p[1]>=y)
  if(j<=0)return line[j===0?0:line.length-1][0]
  const [a,b]=line[j-1],[c,d]=line[j]
  return a+(c-a)*(y-b)/(d-b)
}

export function cloudField(image,scene){
  const [w,height]=scene.grid,h=Math.ceil(scene.horizon)
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  const g=canvas.getContext('2d')
  g.drawImage(image,0,0,w,height)
  const pixels=g.getImageData(0,0,w,h).data
  const frame=g.createImageData(w,h),out=frame.data
  const shade=new Float32Array(w*h),mask=new Float32Array(w*h)
  const [left,right]=scene.skyBanks
  const field=texture()
  const light=i=>pixels[i*4]*.25+pixels[i*4+1]*.6+pixels[i*4+2]*.15
  const limit=scene.light==='night'?10:29
  for(let y=0;y<h;y++){
    const lo=edge(left,y),hi=edge(right,y)
    for(let x=2;x<w-2;x++){
      const i=y*w+x,value=light(i)
      const contrast=Math.max(Math.abs(value-light(i-2)),Math.abs(value-light(i+2)),
        Math.abs(value-light(y>1?i-2*w:i)),Math.abs(value-light(y<h-2?i+2*w:i)))
      mask[i]=ease(Math.min(x-lo,hi-x)/18)*ease((h-y)/20)*ease(1-contrast/limit)
      shade[i]=value
    }
  }
  const softened=new Float32Array(w*h)
  for(let i=0;i<shade.length;i++){
    if(!mask[i])continue
    let sum=0,weight=0
    for(let j=Math.max(i-i%w,i-6);j<=Math.min(i-i%w+w-1,i+6);j++){
      const k=mask[j]*(7-Math.abs(j-i))
      weight+=k
      sum+=shade[j]*k
    }
    softened[i]=sum/weight
  }

  // At this projected speed a tenth of a second moves less than one
  // grid pixel. Reuse the cloud field between samples on faster displays.
  let sampled=-1,coverage
  const paint=(ctx,t,air)=>{
    if(!air.speed)return
    if(t>=sampled && t-sampled<.09 && coverage===air.cloud){
      ctx.drawImage(canvas,0,0)
      return
    }
    sampled=t
    coverage=air.cloud
    const intensity=air.night?3.5:7+6*air.cloud
    for(let y=0;y<h;y++){
      const depth=1-y/h
      const offset=air.travel*(1.1+4.4*depth)
      // Broad, slow cloud bases and faster filaments, with foreshortening.
      const row=2.2*y+26*Math.sin(y*.029)+3*y*y/h
      const v=row-air.advance*(1+6*depth)
      const r0=(Math.floor(v)&255)*1024,r1=(r0+1024)&262143
      const f=v-Math.floor(v)
      const near=offset*1.28+11*Math.sin(y*.058)
      const a=Math.floor(near),u=near-a
      const far=offset*.49+51+5*Math.sin(y*.098+air.advance*.09)
      const b=Math.floor(far),q=far-b
      const r2=(Math.floor(row*.52+113)&255)*1024
      // Transport a bounded amount of original painted contrast. The
      // two sampling windows overlap, with zero slope at each handover.
      const shift=((offset+54)%108+108)%108-54
      const blend=smooth(Math.abs(shift)/54),other=shift<0?54:-54
      const dx=Math.floor(shift),p=shift-dx
      for(let x=0;x<w;x++){
        const i=y*w+x
        if(!mask[i])continue
        const j=i-dx,k=j-other
        const first=x-dx>0 && x-dx<w?((1-p)*softened[j]+p*softened[j-1]-softened[i])*Math.min(mask[j],mask[j-1]):0
        const second=x-dx-other>0 && x-dx-other<w?((1-p)*softened[k]+p*softened[k-1]-softened[i])*Math.min(mask[k],mask[k-1]):0
        const m=(x-a)&1023,n=(m-1)&1023
        const high=(field[r0+m]*(1-u)+field[r0+n]*u)*(1-f)+(field[r1+m]*(1-u)+field[r1+n]*u)*f
        const low=field[r2+((x-b)&1023)]*(1-q)+field[r2+((x-b-1)&1023)]*q
        const change=mask[i]*((first*(1-blend)+second*blend)*.94+(high*.63+low*.54)*intensity)
        const index=i*4
        out[index]=change>0?255:24
        out[index+1]=change>0?242:39
        out[index+2]=change>0?223:68
        out[index+3]=Math.min(110,Math.abs(change)*1.95)
      }
    }
    g.putImageData(frame,0,0)
    ctx.drawImage(canvas,0,0)
  }
  paint.kind='sky'
  return paint
}
