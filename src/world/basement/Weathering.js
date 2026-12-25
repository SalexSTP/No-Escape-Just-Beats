import * as T from 'three'

// Keep the art deterministic and independent of puzzle and print generation.
function seeded(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647
}

function paper(w,h) {
  const image = document.createElement('canvas')
  image.width = w
  image.height = h
  return image.getContext('2d')
}

function wash(ctx,x,y,w,h,color,opacity) {
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(w,h)
  const fade = ctx.createRadialGradient(0,0,0,0,0,1)
  fade.addColorStop(0,color)
  fade.addColorStop(1,color+'00')
  ctx.globalAlpha = opacity
  ctx.fillStyle = fade
  ctx.fillRect(-1,-1,2,2)
  ctx.restore()
}

// Overlapping tide lines and fine runs beneath a damp seam.
function seep(ctx,random,x,y,width,height) {
  wash(ctx,x,y,width*1.6,height*1.2,'#483929',0.32)
  for (let i=0;i<32;i++) {
    const t = random()*2-1
    const px = x+t*width
    const length = height*(1-t*t)*(0.22+random()*0.78)
    const w = 1+random()*width*0.25
    wash(ctx,px,y,w,length+3,'#49351c',0.17)
    if (i%4) continue
    ctx.strokeStyle = '#53331839'
    ctx.lineWidth = random()*1.7+0.4
    ctx.beginPath()
    ctx.moveTo(px,y)
    for (let step=0;step<length;step+=5) ctx.lineTo(px+random()*1.6,y+step)
    ctx.stroke()
  }
  const edge = Array.from({length:9},()=>random()*0.32)
  for (let i=0;i<3;i++) {
    ctx.beginPath()
    for (let j=-40;j<=40;j++) {
      const t=j/40
      const a=(j+40)/10, n=Math.min(7,Math.floor(a))
      const tide=edge[n]+(edge[n+1]-edge[n])*(a-n)
      const depth=height*(0.23+0.16*i+tide+0.06*Math.sin(t*16)+random()*0.08)*(1-t*t)
      if(random()<0.17) ctx.moveTo(x+t*width,y+depth)
      else ctx.lineTo(x+t*width,y+depth)
    }
    ctx.lineWidth = i===2 ? 1 : 2
    ctx.strokeStyle = i===2 ? '#f6e8c04a' : '#39281222'
    ctx.stroke()
  }
}

function scratches(ctx,random,x,y,count,span,color) {
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(random()*0.7-0.35)
  ctx.fillStyle=color
  for(let i=0;i<count;i++) {
    ctx.globalAlpha=0.15+random()*0.39
    ctx.fillRect((random()-0.7)*span,random()*span*0.42,random()**3*span*0.64+1,0.5+random())
  }
  ctx.restore()
}

function fracture(ctx,random,x,y,steps,angle) {
  ctx.beginPath()
  ctx.moveTo(x,y)
  const branch = []
  for(let i=0;i<steps;i++) {
    angle += (random()-0.5)*0.45
    x+=Math.sin(angle)*4+random()*4-2
    y+=Math.cos(angle)*4
    ctx.lineTo(x,y)
    if (steps>18 && i===10) branch.push(x,y)
  }
  ctx.strokeStyle = '#3a302582'
  ctx.lineWidth = steps>18 ? 1 : 0.6
  ctx.stroke()
  if (branch.length) fracture(ctx,random,...branch,10,angle-1)
}

function walls(ctx,random) {
  // North and east occupy one strip, south and west the other.
  for (let row=0;row<2;row++) {
    ctx.save()
    ctx.translate(0,row*512)
    ctx.beginPath()
    ctx.rect(0,0,2048,512)
    ctx.clip()
    ctx.fillStyle='#bab4a7'
    ctx.fillRect(0,0,2048,512)
    ctx.fillStyle='#426466'
    ctx.fillRect(0,323,2048,189)
    for (let i=0;i<115;i++) {
      wash(ctx,random()*2048,random()*512,30+random()*170,40+random()*180,
        random()<0.5?'#523f29':'#f9eacc',0.05+random()*0.12)
    }
    for (const x of [0,1103,2048]) {
      wash(ctx,x,280,102,580,'#302819',0.48)
      seep(ctx,random,x,0,79,283)
      seep(ctx,random,x,327,81,144)
    }
    for(const x of (row ? [53,1012,1503,1547,1688] : [85,113,1049,1801])) {
      seep(ctx,random,x,random()*58,42+random()*42,100+random()*156)
    }
    if (row) {
      // Supply risers, and the sill below the west vent.
      for (const x of [1503,1547]) seep(ctx,random,x,197,35,131)
      seep(ctx,random,1690,165,83,104)
    } else seep(ctx,random,1575,182,155,83)
    for(let i=0;i<10;i++) fracture(ctx,random,random()*2048,random()*224,18+Math.floor(random()*22),random()-0.5)
    for(let i=0;i<38;i++) {
      const x=random()*2048, y=344+random()*132
      wash(ctx,x,y,24+random()*90,9+random()*30,'#c7bd96',0.13)
      scratches(ctx,random,x,y,10,8+random()*32,'#d0c49f')
    }
    // Chipped paint concentrates where boards and pipe straps meet the wall.
    for(let i=0;i<64;i++) {
      const x=random()*2048, y=random()<0.48 ? 327+random()*5 : 488-random()*6
      const extent=5+random()*44
      for(let j=0;j<20;j++) {
        ctx.fillStyle = j%3 ? '#c1b3999e' : '#37433987'
        ctx.fillRect(x+random()*extent,y+(y<400?1:-1)*random()**4*17,0.8+random()*5,0.6+random()*1.7)
      }
    }
    ctx.restore()
  }
}

function horizontal(ctx,random,size,ceiling) {
  const u = x=>(0.5+x/7)*size, v = z=>(0.5+z/6)*size
  ctx.fillStyle=ceiling?'#a29b8c':'#908778'
  ctx.fillRect(0,0,size,size)
  for(let i=0;i<84;i++) wash(ctx,random()*size,random()*size,random()*140+10,random()*113+8,
    i%2?'#544332':'#e5d7b6',0.15)
  if (ceiling) {
    for (const x of [-2.98,-2.78,3.16]) for (const z of [-2.7,-1.6,-0.35,1.6,2.74]) {
      wash(ctx,u(x),v(z),24,32,'#5d3c21',0.46)
      wash(ctx,u(x),v(z),8,12,'#342b22',0.42)
    }
    wash(ctx,0,v(0.73),91,76,'#352f27',0.5)
    return
  }
  for (const edge of [0,size]) {
    wash(ctx,edge,512,122,1090,'#2b2218',0.62)
    wash(ctx,512,edge,1090,136,'#2b2218',0.62)
  }
  for(const x of [-3,-0.97,0.97,3]) for(const z of [-2.28,2.33]) {
    wash(ctx,u(x),v(z),57,43,'#453524',0.54)
    scratches(ctx,random,u(x),v(z),18,45,'#d2c2aa')
  }
  for(let n=0;n<36;n++) {
    const x=random()*size, y=random()*size
    wash(ctx,x,y,18+random()*49,10+random()*22,'#543d29',0.28)
    scratches(ctx,random,x,y,12,29,'#3f332d')
  }
  for(let i=0;i<22;i++) {
    ctx.strokeStyle='#322d262d'
    ctx.lineWidth=1+random()*3
    ctx.beginPath()
    ctx.arc(random()*size,random()*size,25+random()*38,0,0.2+random()*0.65)
    ctx.stroke()
  }
}

// Bake once into existing surfaces. The original slab UVs retain fine pore relief.
function masonry(source,kind) {
  const mat = source.clone()
  mat.name = kind
  if (typeof document === 'undefined') return mat
  const wall = kind==='walls', size = kind==='ceiling'?512:1024
  const w = wall?2048:size
  const ctx=paper(w,size), random=seeded(w+size)
  if (wall) walls(ctx,random)
  else horizontal(ctx,random,size,kind==='ceiling')
  ctx.globalCompositeOperation='multiply'
  ctx.globalAlpha=0.59
  for (let x=0;x<w;x+=512) for(let y=0;y<size;y+=512) {
    ctx.save()
    ctx.translate(x+256,y+256)
    ctx.rotate(Math.floor(random()*4)*Math.PI/2)
    ctx.drawImage(source.map.image,-256,-256,512,512)
    ctx.restore()
  }
  ctx.globalCompositeOperation='source-over'
  ctx.globalAlpha=1
  // Small pits vary in size, density and value.
  for(let i=0;i<w*8;i++) {
    ctx.fillStyle=random()<0.7?'#241b1240':'#fcf2d52b'
    ctx.fillRect(random()*w,random()*size,random()*1.9,random()*1.5)
  }
  mat.map = new T.CanvasTexture(ctx.canvas)
  mat.map.channel = 1
  mat.map.colorSpace = T.SRGBColorSpace
  mat.map.anisotropy = 4
  mat.color.setHex(0xffffff)
  mat.bumpScale = 0.008
  // A low-resolution linear mask makes damp patches a little smoother.
  const mask=paper(w/4,size/4)
  mask.drawImage(ctx.canvas,0,0,w/4,size/4)
  mask.globalAlpha=0.77
  mask.fillStyle='#ffffff'
  mask.fillRect(0,0,w/4,size/4)
  mat.roughnessMap = new T.CanvasTexture(mask.canvas)
  mat.roughnessMap.channel=1
  mat.roughness=0.94
  return mat
}

export function masonryKit(source) {
  const surfaces = {}
  return (part,kind,offset=0,row=0)=>{
    part.material = surfaces[kind] ??= masonry(source,kind)
    const geometry = part.geometry = part.geometry.clone()
    const {position,uv} = geometry.attributes
    const uv1=uv.clone()
    for(let i=0;i<position.count;i++) {
      const x=position.getX(i)+part.position.x
      if(kind==='walls') {
        const y=position.getY(i)+part.position.y
        uv1.setXY(i,(x+offset)/13,1-(row*512+2+(2.6-y)*195)/1024)
      } else {
        const z=position.getZ(i)+part.position.z
        uv1.setXY(i,0.5+x/7,0.5-z/6)
      }
    }
    geometry.setAttribute('uv1',uv1)
  }
}

function rim(ctx,random,color,amount) {
  for (let side=0;side<4;side++) {
    for(let i=0;i<amount;i++) {
      const x=random()*512
      for(let j=0;j<20;j++) {
        ctx.fillStyle=color
        ctx.globalAlpha=0.15+random()*0.55
        ctx.fillRect(x+random()*27,random()**3*6,random()*7+1,random()*3+0.5)
      }
    }
    ctx.translate(512,0)
    ctx.rotate(Math.PI/2)
  }
  ctx.globalAlpha=1
}

function distress(ctx,style,random) {
  if (style==='timber' || style==='bench') {
    for(let i=0;i<32;i++) {
      const x=random()*512, y=random()*512
      wash(ctx,x,y,95,24,i%3?'#dac9ac':'#624736',0.17)
      scratches(ctx,random,x,y,13,random()*42+8,i%2?'#fff5ce':'#6a4328')
    }
    if(style==='bench') {
      wash(ctx,211,353,153,67,'#493724',0.25)
      for(let i=0;i<15;i++) scratches(ctx,random,115+random()*150,298+random()*93,10,57,'#523d2d')
    }
  } else if (style==='plush') {
    for(let i=0;i<54;i++) {
      wash(ctx,random()*512,random()*512,45,79,i%2?'#886a52':'#fff4cf',0.19)
    }
  } else if (style==='cast') {
    for (const y of [63,405,471]) wash(ctx,256,y,505,44,'#825336',0.27)
    for(let i=0;i<210;i++) wash(ctx,random()*512,382+random()*123,random()*4,random()*8,'#87512b',0.41)
  } else if (style==='carton') {
    rim(ctx,random,'#a0825b',16)
    for (const x of [5,507]) {
      wash(ctx,x,444,47,193,'#6d4e35',0.35)
      for(let i=0;i<6;i++) {
        ctx.strokeStyle='#6b513543'
        ctx.beginPath()
        ctx.moveTo(x,512-random()*94)
        ctx.lineTo(x+(x<256?1:-1)*random()*82,487-random()*28)
        ctx.stroke()
      }
    }
    wash(ctx,240,512,332,26,'#6a5842',0.24)
  } else if (style==='pipe') {
    for(const y of [6,503,287]) {
      wash(ctx,266,y,640,14,'#75472b',0.26)
      for(let i=0;i<110;i++) wash(ctx,random()*512,y+random()*14-7,random()*15,random()*3,'#905133',0.28)
    }
  } else {
    const door=style==='door'
    rim(ctx,random,'#765139',door?14:7)
    for(let i=0;i<(door?38:14);i++) {
      const x=random()*512, y=random()*512
      if (door && y>338) {
        wash(ctx,x,y,115,13,'#66503d',0.09)
        scratches(ctx,random,x,y,14,42,'#847462')
      }
      scratches(ctx,random,x,y,7,9+random()*31,'#645142')
    }
    if(door) {
      wash(ctx,66,256,99,66,'#49392b',0.25)
      wash(ctx,254,505,400,114,'#634637',0.18)
    }
  }
}

const treatments = {
  // roughness floor, faded tint, amount
  door:[0.59,0x897863,0.07], enamel:[0.58,0xbdaa8a,0.055],
  bench:[0.78,0xc0ad8e,0.18], timber:[0.71,0xd3be96,0.12],
  pipe:[0.57,0x945829,0.14], cast:[0.73,0xbf995c,0.22],
  plush:[1,0xc4ad89,0.15], carton:[0.94,0xdaa972,0],
  toy:[0.57,0xe6c598,0.09],
}

// Only explicit callers get a worn variant. Keep the clean material and its
// bump data intact even when both workbenches use the same source finish.
export function wearLibrary() {
  const finishes=new Map(), maps=new Map()
  return (source,style)=>{
    const key=style+source.uuid
    if (finishes.has(key)) return finishes.get(key)
    const result=source.clone()
    const [roughness,tint,fraction]=treatments[style]
    result.name='worn.'+style
    result.color.lerp(new T.Color(tint),fraction)
    result.roughness=Math.max(result.roughness,roughness)
    if (source.map) {
      const id=style+source.map.uuid
      if (!maps.has(id)) {
        const ctx=paper(512,512)
        ctx.drawImage(source.map.image,0,0,512,512)
        distress(ctx,style,seeded(7123+Object.keys(treatments).indexOf(style)*173))
        const map=new T.CanvasTexture(ctx.canvas)
        map.colorSpace=T.SRGBColorSpace
        map.wrapS=source.map.wrapS
        map.wrapT=source.map.wrapT
        map.anisotropy=source.map.anisotropy
        maps.set(id,map)
      }
      result.map=maps.get(id)
    }
    finishes.set(key,result)
    return result
  }
}

export function fray(ctx,w,h) {
  const random=seeded(837)
  wash(ctx,w*0.52,h*0.56,w*0.3,h*0.75,'#dfba90',0.24)
  for (let i=0;i<66;i++) {
    const x=random()*w, y=random()*h
    wash(ctx,x,y,76,45,i%2?'#281911':'#b9a489',0.12)
    for(let j=0;j<27;j++) {
      ctx.fillStyle='#ffddb43d'
      ctx.fillRect(x+random()*33,y+random()*9,1,random()*6)
    }
  }
}

// Dedicated 1024 px maps for the storage wardrobe. U follows the grain.
export function agedTimber() {
  const material = new T.MeshStandardMaterial({ color:0xffffff, roughness:0.86, metalness:0, vertexColors:true })
  material.name = 'worn.wardrobe'
  if (typeof document === 'undefined') {
    material.color.setHex(0x7a4b2b)
    return material
  }
  const size = 1024, random = seeded(66107)
  const color = paper(size,size), relief = paper(size,size), gloss = paper(size,size)
  color.fillStyle = '#80502e'
  relief.fillStyle = '#b4b4b4'
  gloss.fillStyle = '#c4c4c4'
  for (const ctx of [color,relief,gloss]) ctx.fillRect(0,0,size,size)
  for (let i=0;i<70;i++) wash(color,random()*size,random()*size,130+random()*260,14+random()*40,i%2 ? '#a06b40' : '#4a2a18',0.3)
  // Growth rings bend around a few knots and leave open pores behind.
  const knots = Array.from({length:4},() => [random()*size,random()*size,28+random()*24])
  for (let i=0;i<760;i++) {
    const row = random()*size, dark = random()<0.68, width = 0.5+random()*1.5
    const path = new Path2D()
    for (let x=0;x<=size;x+=8) {
      let y = row+4*Math.sin(x*Math.PI/256+row/70)
      for (const [kx,ky,r] of knots) y += Math.sign(row-ky)*r*0.75*Math.exp(-(((x-kx)/(r*2.4))**2+((row-ky)/(r*1.3))**2))
      path.lineTo(x,y)
    }
    color.globalAlpha = 0.07+random()*0.3
    color.strokeStyle = dark ? '#331a0d' : '#c58d58'
    color.lineWidth = relief.lineWidth = width
    color.stroke(path)
    if (!dark) continue
    relief.globalAlpha = 0.2+random()*0.35
    relief.strokeStyle = '#3a3a3a'
    relief.stroke(path)
  }
  for (const [x,y,r] of knots) {
    wash(color,x,y,r*0.9,r*0.5,'#1f0f07',0.85)
    wash(relief,x,y,r*0.8,r*0.45,'#404040',0.6)
  }
  for (let i=0;i<3600;i++) {
    const x = random()*size, y = random()*size, length = 3+random()*15
    color.globalAlpha = 0.18+random()*0.3
    color.fillStyle = '#25120a'
    color.fillRect(x,y,length,0.9)
    relief.globalAlpha = 0.5
    relief.fillStyle = '#303030'
    relief.fillRect(x,y,length,1)
  }
  // Old varnish has rubbed dull in patches. Scratches expose paler, rougher wood.
  for (let i=0;i<30;i++) wash(gloss,random()*size,random()*size,50+random()*130,30+random()*70,i%3 ? '#f2f2f2' : '#8d8d8d',0.6)
  for (let i=0;i<26;i++) wash(color,random()*size,random()*size,30+random()*110,12+random()*34,'#b98d62',0.3)
  for (let i=0;i<120;i++) {
    const x = random()*size, y = random()*size, angle = random()*1.3-0.65, length = 10+random()**2*110
    for (const [ctx,tint,alpha] of [[color,'#e2ba8a',0.22+random()*0.45],[relief,'#505050',0.7],[gloss,'#ffffff',0.7]]) {
      ctx.globalAlpha = alpha
      ctx.strokeStyle = tint
      ctx.lineWidth = i%7 ? 0.8 : 1.7
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.lineTo(x+Math.cos(angle)*length,y+Math.sin(angle)*length)
      ctx.stroke()
    }
  }
  const agedMaps = [color,relief,gloss].map(ctx => {
    const map = new T.CanvasTexture(ctx.canvas)
    map.wrapS = map.wrapT = T.MirroredRepeatWrapping
    map.anisotropy = 8
    return map
  })
  agedMaps[0].colorSpace = T.SRGBColorSpace
  Object.assign(material,{ map:agedMaps[0], bumpMap:agedMaps[1], bumpScale:0.9, roughnessMap:agedMaps[2], roughness:0.98 })
  return material
}
