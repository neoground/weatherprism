// Transport the painting itself in calibrated sky regions. Keep fixed
// silhouettes out of both the sampling texture and the destination.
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

// Reconstruct scanlines through fine twig and star exclusions, using only
// neighbouring clean sky. Larger occlusions belong outside the bank limits.
function extract(image,scene,scale){
  const [width,height]=scene.grid
  const w=Math.round(width*scale),h=Math.ceil(scene.horizon*scale)
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  const g=canvas.getContext('2d')
  g.drawImage(image,0,0,w,height*scale)
  const pixels=g.getImageData(0,0,w,h).data
  const frame=g.createImageData(w,h)
  const [left,right]=scene.skyBanks
  const ceiling=scene.skyline?.map(([x,y])=>[y,x])??[[scene.horizon,0]]
  // The leafy crown cuts into the sky from above, independently of the ridge.
  const crown=scene.canopy?.map(([x,y])=>[y,x])??[[-20,0]]
  const top=Float32Array.from({length:w},(_,x)=>edge(crown,x/scale))
  const ridge=Float32Array.from({length:w},(_,x)=>edge(ceiling,x/scale))
  const light=Float32Array.from({length:w*h},(_,i)=>pixels[i*4]*.25+pixels[i*4+1]*.6+pixels[i*4+2]*.15)
  const limit=scene.light==='night'?10:scene.light==='twilight'?24:33
  // Exclude foliage and its antialiased fringe before reconstructing scanlines.
  // Both the moving source and destination must be free of leaf colors.
  const leaves=scene.protectLeaves?new Uint8Array(w*h):null
  if(leaves){
    const r=Math.ceil(2*scale)
    for(let i=0;i<w*h;i++){
      const red=pixels[i*4],green=pixels[i*4+1],blue=pixels[i*4+2]
      if(blue>=green-4 && blue>=red-8 && blue>110)continue
      const x=i%w,y=Math.floor(i/w)
      for(let j=Math.max(0,y-r);j<=Math.min(h-1,y+r);j++)
        leaves.fill(1,j*w+Math.max(0,x-r),j*w+Math.min(w,x+r+1))
    }
  }
  const rows=[]
  for(let y=0;y<h;y++){
    const lo=edge(left,y/scale),hi=edge(right,y/scale)
    let first=-1,last=-1
    for(let x=0;x<w;x++){
      const i=y*w+x
      const clearance=Math.min(y/scale-top[x],x/scale-lo,hi-x/scale,ridge[x]-y/scale)
      if(clearance<=0 || leaves?.[i])continue
      const l=light[i]
      let contrast=0
      for(const d of [1,3]){
        if(x>=d)contrast=Math.max(contrast,Math.abs(l-light[i-d]))
        if(x+d<w)contrast=Math.max(contrast,Math.abs(l-light[i+d]))
        if(y>=d)contrast=Math.max(contrast,Math.abs(l-light[i-w*d]))
        if(y+d<h)contrast=Math.max(contrast,Math.abs(l-light[i+w*d]))
      }
      // Inside known open sky a bright cloud edge belongs to the moving
      // texture too. Preserve the high-contrast guard around limbs and stars.
      const clear=scene.openSkyFrom!=null && scene.light!=='night'
        ?ease((x/scale-scene.openSkyFrom)/12):0
      const weight=ease(clearance/14)*Math.max(clear,ease(1.48-contrast/limit))
      frame.data[i*4+3]=252*weight
      if(weight<.42)continue
      if(first<0)first=x
      if(last>=0 && x>last+1){
        const a=(y*w+last)*4,b=i*4
        for(let k=a+4;k<b;k+=4){
          const u=(k-a)/(b-a)
          for(let c=0;c<3;c++)pixels[k+c]=pixels[a+c]*(1-u)+pixels[b+c]*u
        }
      }
      last=x
    }
    if(last-first<18){
      frame.data.fill(0,y*w*4,(y+1)*w*4)
      continue
    }
    // Fade into the foreground. Mirrored padding prevents a moving sample
    // from crossing a bank, even when wind reverses.
    for(let x=0;x<w;x++){
      const i=(y*w+x)*4
      frame.data[i+3]*=ease(Math.min(x-first,last-x)/(7*scale))
      if(x<first||x>last){
        const source=x<first?Math.min(last,first*2-x):Math.max(first,last*2-x)
        for(let c=0;c<3;c++)pixels[i+c]=pixels[(y*w+source)*4+c]
      }
    }
    rows.push({y,first,last})
  }
  return {canvas,g,pixels,frame,rows,w,h}
}

export function cloudField(image,scene,resolution){
  const scale=Math.min(2,resolution)
  const {canvas,g,pixels,frame,rows,w,h}=extract(image,scene,scale)
  const out=frame.data,field=texture()
  let sampled=-1,coverage
  const paint=(ctx,t,air)=>{
    if(!air.speed)return
    if(t-sampled>=.065 || coverage!==air.cloud){
      sampled=t
      coverage=air.cloud
      const strength=air.night?5:10+air.cloud*9
      // Cycle the whole texture together. Letting each row accumulate its
      // own phase would eventually shear the painting into horizontal strips.
      const offset=air.travel*9
      const phase=((offset+80)%160+160)%160-80
      const blend=smooth(Math.abs(phase)/80)
      const flow=air.advance*.19
      for(const {y,first,last} of rows){
        const depth=1-y/h
        const base=y/scale
        const depthScale=.34+.7*depth+.036*Math.sin(base*.08)
        const distance=offset*(.35+.7*depth)+Math.sin(base*.08)*3
        const shift=phase*scale*depthScale
        const second=shift+(phase<0?80:-80)*scale*depthScale
        // A wind down the viewing axis changes the apparent size of cloud
        // details about the vanishing point. No bearing means no translation.
        const divergence=(Math.sin(flow)+.45*Math.sin(flow*.57))*.085*depth
        const bend=air.advance*(1+depth*4)
        const v=base*(2.5+2*y/h)+9*Math.sin(base*.065)-bend
        const row=(Math.floor(v)&255)*1024,next=(row+1024)&262143
        const fy=v-Math.floor(v)
        const far=(Math.floor(base*1.94+51)&255)*1024
        for(let x=first;x<=last;x++){
          const i=4*(y*w+x)
          if(!out[i+3])continue
          const projected=(x-w*.5)*divergence
          const x1=x-shift-projected,x2=x-second-projected
          const sx=Math.ceil(x1),tx=Math.ceil(x2)
          const f=sx-x1,f2=tx-x2
          // Mirror beyond image edges, where there are no off-canvas pixels.
          const flipA=sx<=0||sx>=w,flipB=tx<=0||tx>=w
          const a=4*(y*w+(flipA?(sx<=0?1-sx:2*w-1-sx):sx))
          const b=4*(y*w+(flipB?(tx<=0?1-tx:2*w-1-tx):tx))
          const fa=flipA?1-f:f,fb=flipB?1-f2:f2
          const u=x/scale-distance*1.34
          const m=Math.floor(u)&1023,n=(m+1)&1023,fx=u-Math.floor(u)
          const high=(field[row+m]*(1-fx)+field[row+n]*fx)*(1-fy)+(field[next+m]*(1-fx)+field[next+n]*fx)*fy
          const q=x/scale-distance*.58+17
          const low=field[far+(Math.floor(q)&1023)]*(1-(q-Math.floor(q)))+field[far+((Math.floor(q)+1)&1023)]*(q-Math.floor(q))
          const delta=(high*.72+low*.45)*strength
          for(let c=0;c<3;c++){
            const l=pixels[a+c]+fa*(pixels[a+c-4]-pixels[a+c])
            const r=pixels[b+c]+fb*(pixels[b+c-4]-pixels[b+c])
            out[i+c]=l+(r-l)*blend+delta
          }
        }
      }
      g.putImageData(frame,0,0)
    }
    ctx.drawImage(canvas,0,0,w/scale,h/scale)
  }
  paint.kind='sky'
  return paint
}
