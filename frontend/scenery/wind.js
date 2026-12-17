// Painted distances and response times are artistic. Integrate velocity so
// a new observation changes the flow without relocating every wave or cloud.
export function windField(){
  let travel=0,advance=0,ripple=0,last=0
  let rainFall=0,rainDrift=0,snowDrift=0
  return (weather,time,animate)=>{
    const dt=Math.max(0,Math.min(.15,time-last))
    last=time
    const {speed,cross,gust,along}=weather
    const breeze=1-Math.exp(-speed/5)
    travel+=dt*breeze*cross
    advance+=dt*breeze*along
    ripple+=dt*(.68+.72*breeze)
    const drift=cross*Math.tanh(speed/7)
    const fall=dt*(.56+weather.intensity*.52)
    rainFall+=fall
    rainDrift+=fall*drift
    snowDrift+=dt*drift
    const pressure=(x,y)=>{
      if(!speed)return 0
      // Long gust fronts followed by shorter eddies. Depth delays each crest.
      const phase=time*1.17-x*cross*.021-y*along*.032
      const peak=.5+.31*Math.sin(phase)+.19*Math.sin(phase*1.73+time*.19)
      const velocity=speed*(.84+.24*peak)+Math.max(0,gust-speed)*peak*peak
      return 1-Math.exp(-velocity/5)
    }
    if(!animate)return {...weather,pressure,travel:0,advance:0,ripple:0,rainFall:0,rainDrift:0,snowDrift:0}
    return {...weather,travel,advance,ripple,pressure,rainFall,rainDrift,snowDrift}
  }
}
