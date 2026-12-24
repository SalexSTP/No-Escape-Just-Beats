import * as T from 'three'

export function waterHeight(seconds) {
  return 1.68 * T.MathUtils.clamp(1 - seconds/30,0,1)
}

// Plane-local XY maps to room X and -Z. The same slopes drive both the
// displacement and the normals used by the room lights and environment map.
const waves = `
  float t = floodTime;
  vec2 p = position.xy;
  float a = dot(p, vec2(5.2, 8.3)) + t * 1.9;
  float b = dot(p, vec2(-11.7, 4.1)) - t * 2.4;
  float c = dot(p, vec2(17.2, 19.5)) + t * 2.8 + .6*sin(a);
  float d = dot(p, vec2(28.0,-13.7)) - t * 3.2 + .75*cos(b);
  float wave = dot(sin(vec4(a,b,c,d)), vec4(.006,.004,.002,.0016));
  vec2 slope = .006*cos(a)*vec2(5.2,8.3) + .004*cos(b)*vec2(-11.7,4.1)
    + .002*cos(c)*vec2(17.2,19.5) + .0016*cos(d)*vec2(28.0,-13.7);
  slope += .0012*cos(c)*cos(a)*vec2(5.2,8.3) - .0012*cos(d)*sin(b)*vec2(-11.7,4.1);
  objectNormal = normalize(vec3(-slope,1.0));
`

export class Flood {
  phase = {value:0}
  underwater = false
  flowing = false

  constructor(session) {
    this.session = session
    this.root = session.room.flood
    this.root.visible = false
    this.fog = new T.FogExp2(0x244e52,0.22)
    this.dryFog = session.scene.fog
  }

  build() {
    const material = new T.MeshStandardMaterial({
      color:0x306269, transparent:true, opacity:0.43, side:T.DoubleSide,
      depthWrite:false, roughness:0.135, metalness:0.19, envMapIntensity:1.6,
    })
    material.forceSinglePass = true
    material.onBeforeCompile = shader => {
      shader.uniforms.floodTime = this.phase
      shader.vertexShader = 'uniform float floodTime;\n' + shader.vertexShader
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n'+waves)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.z += wave;')
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        float fresnel = pow(1.0 - clamp(abs(dot(normal,normalize(vViewPosition))),0.0,1.0), 3.0);
        diffuseColor.a *= 1.0 + fresnel * 0.8;
        outgoingLight += vec3(.12,.22,.24)*fresnel;
        #include <opaque_fragment>
      `)
    }
    const columns = this.session.game.settings.values.shadows <= 512 ? 80 : 112
    const surface = this.surface = new T.Mesh(new T.PlaneGeometry(6.998,5.998,columns,columns-16),material)
    surface.rotation.x = -Math.PI/2
    surface.raycast = () => {}
    surface.renderOrder = 2
    this.light = new T.PointLight(0xff2110,2,2.7,2)
    this.light.position.set(0.81,1.92,2.66)
    this.root.add(surface,this.light)
    this.root.visible = true
  }

  audio(type,value) {
    this.session.game.viewport.dispatchEvent(new CustomEvent('basement-audio',{detail:{type,value}}))
  }

  flow(active,remaining) {
    if (active === this.flowing) return
    this.flowing = active
    this.audio('flow',active)
    if (active) this.audio('rising',remaining)
  }

  update(remaining, camera, reduced) {
    if (remaining === null) return
    if (!this.surface) this.build()
    const elapsed = 30-remaining
    const height = waterHeight(remaining)
    this.phase.value = reduced ? 0 : elapsed
    this.surface.position.y = height
    this.surface.material.opacity = (this.session.ui.rootObject ? 0.17 : 0.4) * Math.min(1,elapsed*2)
    this.light.intensity = reduced ? 2.4 : 2.4+0.65*Math.sin(elapsed*2.1)
    const submerged = camera.position.y < height
    if (submerged !== this.underwater) {
      this.underwater = submerged
      this.session.scene.fog = submerged ? this.fog : this.dryFog
      this.audio('underwater',submerged)
    }
  }
}
