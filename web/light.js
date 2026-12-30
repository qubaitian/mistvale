import * as T from 'three'

export function daylight(scene, { center = [0, 0, 0], span = 18, play = false } = {}) {
  const hemi = new T.HemisphereLight(0xfff7e7, 0xb4bdcf, play ? 1.72 : 1.27)
  const sun = new T.DirectionalLight(0xffedc2, play ? 2.35 : 3.18)
  const rim = new T.DirectionalLight(0xffdf9c, play ? 0.48 : 1.03)
  rim.position.set(2, 4, -6)
  sun.target.position.set(...center)
  sun.position.set(-span * 0.97, span * 1.06, span * 0.54).add(sun.target.position)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -span,
    right: span,
    bottom: -span,
    top: span,
    near: 0.5,
    far: span * 4.45,
  })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.022
  sun.shadow.bias = -0.00015
  sun.shadow.radius = 2.25
  scene.add(hemi, sun, sun.target, rim)
  return sun
}

export function renderer(canvas) {
  const context = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
  })
  if (!context) return null
  const r = new T.WebGLRenderer({ canvas, context })
  r.shadowMap.enabled = true
  r.shadowMap.type = T.PCFSoftShadowMap
  r.outputColorSpace = T.SRGBColorSpace
  return r
}

export function sky(scene) {
  const geom = new T.SphereGeometry(127, 36, 18)
  const mat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {},
    vertexShader:
      'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;void main(){
      vec3 p=normalize(v); float k=smoothstep(-.065,.122,p.y);
      vec3 tint=mix(vec3(1.,.875,.62),vec3(.067,.435,.83),k);
      tint+=vec3(.5,.25,.1)*smoothstep(.89,.999,dot(p,normalize(vec3(-.18,.1,-1.))));
      gl_FragColor=vec4(tint,1.);
      #include <colorspace_fragment>
    }`,
  })
  const s = new T.Mesh(geom, mat)
  s.frustumCulled = false
  scene.add(s)
}
export function contact(parent, x, y, z, size, opacity = 0.25) {
  const b = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { a: { value: opacity } },
      vertexShader:
        'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 v;uniform float a;void main(){gl_FragColor=vec4(.019,.058,.06,a*(1.-smoothstep(.04,.49,distance(v,vec2(.5)))));}',
    })
  )
  b.rotation.x = -Math.PI / 2
  b.scale.set(size, size * 0.73, 1)
  b.position.set(x, y, z)
  parent.add(b)
  return b
}
