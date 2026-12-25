import { storey, origin } from './Layout.js'

// Local -Z climbs the left flight. The return flight meets the hall at Z=0.
export function staircase(parent,k,{x,z,yaw,run,span,depth,rise=storey/2,id,topLanding}) {
  const root=k.group(parent,[x,0,z],[0,yaw,0])
  const lane=(span-0.1)/2
  const half=(lane+0.1)/2
  const service=id==='utility'
  const returnDepth=0.07
  const landing=depth-run
  k.solid(root,[span,rise,landing],[0,rise/2,-run-landing/2],k.oak)
  k.box(root,[span,0.11,0.018],[0,rise+0.055,-depth+0.009],k.cream)
  for(const sign of [-1,1]){
    k.box(root,[0.018,0.11,landing-0.018],[sign*(span/2-0.009),rise+0.055,-run-(landing-0.018)/2],k.cream)
    const bottom=sign<0?0:rise
    const apron=service && sign>0 ? topLanding : 0
    const travel=run-apron
    if(apron){
      // A level place to operate the door from the stair side.
      k.collider(root,[lane,0.2,apron],[half,2*rise-0.1,-apron/2])
      const step=k.box(root,[lane,0.2,apron],[half,2*rise-0.1,-apron/2],k.oak)
      step.geometry=step.geometry.clone()
      const {position,uv}=step.geometry.attributes
      for(let i=0;i<position.count;i++){
        const u=x-origin.x+apron/2-position.getZ(i)
        const v=z-origin.z+half+position.getX(i)
        uv.setXY(i,u/2.7+0.5,v/1.34+0.5)
      }
    }
    const slope=Math.atan2(rise,travel)
    const length=Math.hypot(travel,rise)
    const ramp=k.group(root,[sign*half,bottom+rise/2,-run+travel/2],[-sign*slope,0,0])
    k.collider(ramp,[lane,0.12,length],[0,-0.06,0])
    const count=Math.max(8,Math.round(travel/0.32))
    const pitch=travel/count
    const railHeight=0.87
    for(const side of [-1,1]){
      const offset=side*(lane/2-0.068)
      k.box(ramp,[0.055,0.059,length],[offset,railHeight*Math.cos(slope),sign*railHeight*Math.sin(slope)],k.walnut,0.012)
      // End posts seat on the treads and meet the inclined rail at its centerline.
      for(let i=0;i<=count;i++){
        const distance=Math.min(travel-0.032,Math.max(0.032,i*pitch-0.032))
        const foot=bottom+Math.max(i,1)*rise/count
        const top=bottom+rise*distance/travel+railHeight
        const w=i===0||i===count?0.052:0.029
        k.box(root,[w,top-foot,w],[sign*half+offset,(foot+top)/2,sign<0?-distance:-run+distance],k.iron)
      }
    }
    for(let i=0;i<count;i++){
      const d=(i+0.5)*pitch
      const center=sign<0?-d:-run+d
      const top=bottom+(i+1)*rise/count
      // The hall wall occupies the last 7 cm under the top tread.
      const inset=!service && sign>0 && i===count-1 ? returnDepth : 0
      k.box(root,[lane,top-0.03,pitch-inset],[sign*half,(top-0.03)/2,center-inset/2],k.walnut)
      k.box(root,[lane,0.03,pitch],[sign*half,top-0.015,center],k.oak,0.003)
    }
  }
  const ceiling=2*rise-0.2
  if(service){
    k.solid(root,[lane,ceiling,0.14],[half,ceiling/2,0.07],k.plaster)
  }else{
    // Both hall corners meet the divider at local Z=0, including the slab edge.
    k.solid(root,[lane+0.1,ceiling,returnDepth],[0.05-half,2*rise+ceiling/2,returnDepth/2],k.plaster)
    // Leave the sloped walking surface to the ramp collider.
    k.collider(root,[lane,ceiling,returnDepth],[half,ceiling/2,-returnDepth/2])
    k.box(root,[lane,2*rise-0.03,returnDepth],[half,rise-0.015,-returnDepth/2],k.plaster)
  }
  k.solid(root,[0.1,2*rise,run],[0,rise,-run/2],k.plaster)
  k.solid(root,[0.1,0.9,run],[0,2*rise+0.45,-run/2],k.plaster)
  k.box(root,[0.1,0.038,run],[0,2*rise+0.919,-run/2],k.walnut,0.005)
}
