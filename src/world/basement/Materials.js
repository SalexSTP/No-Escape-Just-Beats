import { wearLibrary } from './Weathering.js'
import * as T from 'three'

// Browser-only painting keeps geometry and Rapier tests usable in Node.
function canvas(width, height) {
  const image = document.createElement('canvas')
  image.width = width
  image.height = height
  return image.getContext('2d')
}

function texture(ctx) {
  const map = new T.CanvasTexture(ctx.canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function grain(kind, random) {
  const size = kind === 'concrete' ? 1024 : 512
  const ctx = canvas(size, size)
  ctx.fillStyle = '#e6e6e6'
  ctx.fillRect(0, 0, size, size)
  if (['brush','enamel','plush','cloth','paper','board','cast'].includes(kind)) {
    const textile = kind === 'plush' || kind === 'cloth'
    const metal = kind === 'brush' || kind === 'enamel'
    ctx.fillStyle = metal ? '#f3f4f4' : '#f0eee9'
    ctx.fillRect(0,0,size,size)
    if (kind === 'cloth') {
      ctx.fillStyle = '#d7d2ca'
      for (let i=0;i<size;i+=4) {
        ctx.fillRect(i,0,1,size)
        ctx.fillRect(0,i,size,1)
      }
    }
    const count = textile ? 34000 : kind === 'enamel' ? 160 : 7800
    for (let i=0;i<count;i++) {
      const x=random()*size, y=random()*size
      ctx.strokeStyle = random()<0.5 ? '#ffffff' : metal ? '#727a82' : '#594636'
      ctx.globalAlpha = random() * (textile ? 0.38 : kind === 'brush' ? 0.09 : 0.17)
      ctx.lineWidth = kind === 'cast' ? 1.8 : 0.85
      ctx.beginPath()
      ctx.moveTo(x,y)
      if (kind === 'brush') ctx.lineTo(x+random()*74,y)
      else if (textile) ctx.lineTo(x+Math.sin(y/38+x/15)*2+random()*3-1.5,y+random()*8)
      else if (kind === 'enamel') ctx.lineTo(x+random()*5,y+random()*4-2)
      else ctx.lineTo(x+random()*(kind === 'board' ? 7 : 2),y+random()*2)
      ctx.stroke()
    }
    const map = texture(ctx)
    map.wrapS = map.wrapT = T.RepeatWrapping
    return map
  }
  // Layer coarse stains, aggregate and pores at different spatial scales.
  for (const frequency of [5, 23, 100, size]) {
    const noise = canvas(frequency, frequency)
    const image = noise.createImageData(frequency, frequency)
    for (let i = 0; i < image.data.length; i += 4) {
      image.data[i] = image.data[i + 1] = image.data[i + 2] = random() * 255
      image.data[i + 3] = 255
    }
    noise.putImageData(image, 0, 0)
    ctx.globalAlpha = (kind === 'concrete' ? 0.21 : 0.095) * (frequency === size ? 1 : 0.72)
    ctx.drawImage(noise.canvas, 0, 0, size, size)
  }
  if (kind === 'wood') {
    for (let i = 0; i < 650; i++) {
      const row = random() * size
      ctx.strokeStyle = random() < 0.6 ? '#542d16' : '#fff4db'
      ctx.globalAlpha = random() * 0.42
      ctx.beginPath()
      for (let x = 0; x <= size; x += 4) {
        const knot = Math.exp(-(((x - 190) / 55) ** 2 + ((row - 130) / 38) ** 2))
        ctx.lineTo(x, row + 5 * Math.sin(x / 60 + row / 45) + 32 * knot + random() * 1.3)
      }
      ctx.stroke()
    }
  } else {
    for (let i = 0; i < 2400; i++) {
      const x = random() * size, y = random() * size
      ctx.fillStyle = random() > 0.25 ? '#482d1c' : '#fff'
      ctx.globalAlpha = random() * (kind === 'concrete' ? 0.46 : 0.22)
      ctx.fillRect(x, y, random() * 3, 0.3 + random() * 1.8)
    }
    for (let i = 0; i < 64; i++) {
      const x = random() * size, y = random() * size
      ctx.strokeStyle = '#412b1f'
      ctx.globalAlpha = 0.18
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + 14, y + 6)
      ctx.lineTo(x + random() * 56, y + 10)
      ctx.stroke()
    }
  }
  const map = texture(ctx)
  map.wrapS = map.wrapT = kind === 'wood' ? T.MirroredRepeatWrapping : T.RepeatWrapping
  return map
}

const finishes = {
  // roughness, metalness, grain, bump amplitude
  concrete: [0.87, 0, 'concrete', 0.014],
  paint: [0.46, 0.18, 'enamel', 0.00028],
  rust: [0.72, 0.46, 'concrete', 0.005],
  steel: [0.35, 0.78, 'brush', 0.00016],
  brass: [0.37, 0.73, 'brush', 0.00013],
  cast: [0.58, 0.19, 'cast', 0.00065],
  ceramic: [0.25, 0],
  lacquer: [0.4, 0, 'wood', 0.00035],
  plush: [1, 0, 'plush', 0.0014],
  wood: [0.59, 0, 'wood', 0.002],
  cardboard: [0.88, 0, 'board', 0.001],
  fabric: [0.99, 0, 'cloth', 0.0014],
  paper: [0.85, 0, 'paper', 0.00035],
  plastic: [0.41, 0],
  rubber: [0.87, 0],
  glass: [0.12, 0.48],
}

export function createMaterials() {
  const maps = new Map(), library = new Map()
  let seed = 19373
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  function material(kind, color) {
    const id = kind + color
    if (!library.has(id)) {
      const [roughness, metalness, pattern, bumpScale] = finishes[kind]
      const options = { color, roughness, metalness }
      if (pattern && typeof document !== 'undefined') {
        if (!maps.has(pattern)) maps.set(pattern, grain(pattern, random))
        options.map = options.bumpMap = maps.get(pattern)
        options.bumpScale = bumpScale
      }
      const finish = new T.MeshStandardMaterial(options)
      if (pattern === 'wood') finish.userData.timber = true
      library.set(id, finish)
    }
    return library.get(id)
  }
  function ink(id, width, height, paint, unlit = false) {
    if (!library.has(id)) {
      let map = null
      if (typeof document !== 'undefined') {
        const ctx = canvas(width, height)
        paint(ctx, width, height, random)
        map = texture(ctx)
      }
      const options = { map, alphaTest: 0.45 }
      library.set(id, unlit ? new T.MeshBasicMaterial(options) : new T.MeshStandardMaterial(options))
    }
    return library.get(id)
  }
  function glow(color) {
    if (!library.has(color)) library.set(color, new T.MeshBasicMaterial({ color, toneMapped: false }))
    return library.get(color)
  }
  const steel = material('steel', 0xc3bfb6), brass = material('brass', 0xf0af56)
  const black = material('rubber', 0x242326), iron = material('paint', 0x373f42)
  const oak = material('wood', 0xb47c50), walnut = material('wood', 0x75442d)
  const red = material('paint', 0xc63926), cream = material('ceramic', 0xe7dabe)
  return { worn:wearLibrary(), material, ink, glow, steel, brass, black, iron, oak, walnut, red, cream }
}
