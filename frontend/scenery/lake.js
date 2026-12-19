// Reflect the painted shore through a wind-driven slope field. The
// perspective compression increases towards the far bank. Rings from
// falling rain are a separate layer and can appear on otherwise flat water.
export function lake(texture,mask,work,resolution){
  const {width:w,height:h}=texture.canvas
  const pixels=texture.getImageData(0,0,w,h).data
  const alpha=mask.getImageData(0,0,w,h).data
  const frame=work.createImageData(w,h),out=frame.data
  const sin=Float32Array.from({length:4096},(_,i)=>Math.sin(i*Math.PI/2048))
  const stride=w*4
  return (_,air,force)=>{
    // Short capillary ripples stay legible in a light breeze even when
    // individual reflections are smaller than a pixel in the overview.
    const response=Math.sqrt(force)
    const t=air.ripple*1150
    const lateral=air.travel*770
    const axial=air.advance*940
    const exposure=air.night?.4:1-.39*air.cloud
    for(let y=1;y<h-1;y++){
      const depth=y/h
      const scale=.24+.76*depth
      const phase=230*(y/resolution)/(.47+depth*.53)
      const amplitude=scale*response*5.9*resolution
      const yaw=air.cross*(21+12*depth)
      for(let x=1;x<w-1;x++){
        const i=(y*w+x)*4
        if(!alpha[i+3])continue
        const uScene=x/resolution,vScene=y/resolution
        const packet=.77+.23*sin[(uScene*6+vScene*12-lateral+axial)&4095]
        const warp=430*sin[(uScene*13+vScene*23-lateral-t*.32)&4095]+280*sin[(uScene*33-vScene*17+t*.53)&4095]
        const a=sin[(phase+warp+uScene*yaw-t-axial*.54)&4095]
        const b=sin[(phase*1.74-warp*.71-uScene*(31-yaw*.33)+t*1.21-axial*.83)&4095]
        const c=sin[(phase*3.79+warp+uScene*48-t*1.97-lateral)&4095]
        const slope=a+.56*b+.26*c
        const strength=amplitude*packet*alpha[i+3]/255
        const sy=Math.max(0,Math.min(h-1.01,y+strength*slope))
        const sx=Math.max(0,Math.min(w-1.01,x+strength*(air.cross*.47*b+.22*c)))
        const j=((sy|0)*w+(sx|0))*4
        const u=sx-(sx|0),v=sy-(sy|0)
        // All four source taps must be in open water. Attenuate continuously
        // instead of snapping back to the original at an exclusion edge.
        const safe=Math.min(alpha[j+3],alpha[j+7],alpha[j+stride+3],alpha[j+stride+7])/255
        const crest=Math.max(0,a*.6+b*.66+c*.57-1.13)
        const glints=Math.max(0,.64*b+.54*c+.31*a-.59)
        const shine=exposure*strength/resolution*(1.9*slope+27*crest*crest+
          (1-force)*(16*glints+2.6*b))
        for(let k=0;k<3;k++){
          const m=j+k,n=m+stride
          const color=(pixels[m]*(1-u)+pixels[m+4]*u)*(1-v)+(pixels[n]*(1-u)+pixels[n+4]*u)*v
          out[i+k]=pixels[i+k]+(color-pixels[i+k])*safe+shine
        }
        out[i+3]=255
      }
    }
    work.putImageData(frame,0,0)
  }
}
