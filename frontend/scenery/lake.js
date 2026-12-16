// Refract the entire painted reflection field. Two intersecting wave trains
// shorten towards the distant bank. Sample only inside the protected mask.
export function lake(texture,mask,work){
  const {width:w,height:h}=texture.canvas
  const pixels=texture.getImageData(0,0,w,h).data
  const alpha=mask.getImageData(0,0,w,h).data
  const frame=work.createImageData(w,h),out=frame.data
  const sin=Float32Array.from({length:4096},(_,i)=>Math.sin(i*Math.PI/2048))
  return (time,wind,force)=>{
    const t=time*(460+Math.min(wind.speed,15)*54)
    const direction=wind.cross
    for(let y=1;y<h-1;y++){
      const depth=y/h
      const scale=.32+.68*depth
      const phase=170* y/(.54+depth*.46)
      const amplitude=scale*(.48+force*3.1)
      for(let x=1;x<w-1;x++){
        const i=(y*w+x)*4
        if(!alpha[i+3])continue
        const a=sin[(phase+x*14-t*(.45+direction))&4095]
        const b=sin[(phase*1.83-x*29+t*.92)&4095]
        const c=sin[(phase*3.4+x*32-t*1.8)&4095]
        const sy=Math.max(0,Math.min(h-1.01,y+amplitude*(a+.58*b+.23*c)))
        const sx=Math.max(0,Math.min(w-1.01,x+amplitude*direction*b*.55))
        const j=((sy|0)*w+(sx|0))*4
        const u=sx%1,v=sy%1
        const shine=(wind.night?.36:1)*amplitude*(a+b+c*.6+6*Math.max(0,a+b+c-1.7))
        const safe=alpha[j+3]>180 && alpha[j+w*4+7]>180
        for(let k=0;k<3;k++){
          const m=j+k,n=m+w*4
          const color=safe?(pixels[m]*(1-u)+pixels[m+4]*u)*(1-v)+(pixels[n]*(1-u)+pixels[n+4]*u)*v:pixels[i+k]
          out[i+k]=color+shine
        }
        out[i+3]=255
      }
    }
    work.putImageData(frame,0,0)
  }
}
