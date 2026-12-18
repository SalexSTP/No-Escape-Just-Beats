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
      ctx.fillRect(x, y, random() * (kind === 'steel' ? 95 : 3), 0.3 + random() * 1.8)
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
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}

const finishes = {
  // roughness, metalness, grain, bump amplitude
  concrete: [0.87, 0, 'concrete', 0.014],
  paint: [0.47, 0.26, 'steel', 0.001],
  rust: [0.72, 0.46, 'concrete', 0.005],
  steel: [0.32, 0.76, 'steel', 0.0007],
  wood: [0.59, 0, 'wood', 0.002],
  cardboard: [0.88, 0, 'fiber', 0.001],
  fabric: [0.99, 0, 'fiber', 0.005],
  paper: [0.85, 0, 'fiber', 0.0005],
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
      library.set(id, new T.MeshStandardMaterial(options))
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
  const steel = material('steel', 0xc3bfb6), brass = material('steel', 0xf0af56)
  const black = material('rubber', 0x242326), iron = material('paint', 0x373f42)
  const oak = material('wood', 0xb47c50), walnut = material('wood', 0x75442d)
  const red = material('paint', 0xc63926), cream = material('plastic', 0xe7dabe)
  return { material, ink, glow, steel, brass, black, iron, oak, walnut, red, cream }
}
