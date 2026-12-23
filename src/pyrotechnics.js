import * as T from 'three'
import {
  sin,
  rng,
  sat,
  group,
  cyl,
  box,
  metal,
  basic,
  bake,
  glowMap,
  sheet,
  randomCloud,
} from './parts.js'

// A repeatable, tileable density field. Sampling in 3D keeps the plume solid from
// both cameras, including from above the stage and in the deck mirror.
function turbulence() {
  const n = 48,
    data = new Uint8Array(n ** 3),
    rnd = rng(3998)
  for (let j = 0; j < data.length; j++) data[j] = Math.floor(rnd() * 256)
  const tex = new T.Data3DTexture(data, n, n, n)
  tex.format = T.RedFormat
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.wrapS = tex.wrapT = tex.wrapR = T.RepeatWrapping
  tex.needsUpdate = true
  return tex
}

function furnace(scene, nozzles) {
  const density = turbulence()
  const geo = new T.BoxGeometry(1.8, 4.5, 1.8).translate(0, 2.25, 0)
  const passes = { value: 14 }
  const fires = nozzles.map(([x, y, z], i) => {
    const uniforms = {
      field: { value: density },
      time: { value: 0 },
      passes,
      rand: { value: 4.27 * i },
      power: { value: 1 },
    }
    const fire = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.BackSide,
      vertexShader: `
       varying vec3 localEye, point;
       void main(){
        // The nozzles are translated in world space but stay upright.
        localEye=cameraPosition-modelMatrix[3].xyz;
        point=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
       }`,
      fragmentShader: `
       precision highp sampler3D;
       uniform sampler3D field;
       uniform float rand, time, power, passes;
       varying vec3 localEye,point;
       float cloud(vec3 v) {return texture(field,v*(1./48.)).r;}
       void main(){
         vec3 dir=normalize(point-localEye);
         vec3 hit=(mix(vec3(-.9,0.,-.9),vec3(.9,4.5,.9),step(dir,vec3(0.)))-localEye)/(dir+vec3(.000001));
         float start=max(0.,max(hit.x,max(hit.y,hit.z)));
         float stepSize=(length(point-localEye)-start)/passes;
         if(stepSize<=.0) discard;
         vec3 p=localEye+dir*(start+stepSize*.5);
         vec4 outputFire=vec4(0.);
         for(int k=0;k<20;k++){
           if(float(k)>=passes||outputFire.a>.98)break;
           float h=p.y, age=time-h*.097;
           float nozzle=smoothstep(0.,.086,age)*(1.-smoothstep(.76,1.04,age));
           if(nozzle>0.){
             vec3 q=p*vec3(4.,2.4,4.)+vec3(rand,-time*8.,rand*.75);
             float body=cloud(q);
             float detail=.65*cloud(q*2.24+vec3(.7,time,0.))+.35*cloud(q*5.7);
             float height=h/(power*(.62+.38*nozzle));
             vec2 off=vec2(sin(h*3.8-time*6.+rand),cos(h*4.6-time*4.+rand))*.037*h;
             float radius=.068+(.17+.113*body)*min(h,1.8);
             float dist=length(p.xz+off)/radius;
             float heat=(1.-dist*.83)-height*.74+(.47*body+.53*detail-.43)*1.83;
             float envelope=nozzle*(1.-smoothstep(.68,1.18,height))*(1.-smoothstep(.59,.88,length(p.xz)));
             float flame=1.-exp(-max(0.,heat+.14)*stepSize*10.8*envelope);
             vec3 col=mix(vec3(1.55,.042,.002),vec3(5.,.92,.026),smoothstep(.0,.33,heat));
             col=mix(col,vec3(7.,4.7,1.15),smoothstep(.32,.83,heat));
             outputFire+=vec4(col*flame,flame)*(1.-outputFire.a);
           }
           p+=dir*stepSize;
         }
         if(outputFire.a<.005)discard;
         gl_FragColor=vec4(outputFire.rgb/outputFire.a,outputFire.a);
         #include <colorspace_fragment>
       }`,
    })
    const m = new T.Mesh(geo, fire)
    scene.add(m)
    m.position.set(x, y, z)
    m.renderOrder = 3
    return m
  })
  let warmup = true
  return (age, quality) => {
    passes.value = [8, 14, 20][quality]
    let light = 0
    for (const m of fires) {
      const outer = Math.abs(m.position.x) > 3
      const local = age - (outer ? 0.25 : 0)
      m.visible = warmup || (local > 0 && local < 1.51)
      if (!m.visible) continue
      const u = m.material.uniforms
      u.time.value = local
      u.power.value = (outer ? 3.54 : 2.84) * (0.93 + 0.07 * sin(local * 14 + u.rand.value))
      light = Math.max(light, sat(local * 9) * sat((1.44 - local) * 2.3))
    }
    warmup = false
    return light
  }
}

// Elongated sparks with individual flight times, gravity and hot to cool trails.
export function fountains(scene) {
  const n = 1450,
    rnd = rng(98)
  const geom = new T.PlaneGeometry(1, 1)
  const seed = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)
  for (let i = 0; i < n; i++) seed.setXYZW(i, rnd(), rnd(), rnd(), rnd())
  geom.setAttribute('seed', seed)
  const mat = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { age: { value: 0 } },
    vertexShader: `
   attribute vec4 seed;
   uniform float age;
   varying vec2 v;
   varying float heat;
   void main(){
     float t=age-seed.x*1.28;
     v=uv;
     float theta=seed.w*6.283185;
     float speed=3.25+seed.y*4.2;
     vec3 velocity=vec3(cos(theta)*seed.z*1.55,speed,sin(theta)*seed.z*.94);
     vec3 p=vec3((mod(float(gl_InstanceID),2.)-.5)*6.54,.306,3.84)+velocity*t;
     p.y-=6.8*t*t;
     float life=1.-t/(.71+seed.w*.54);
     if(t<0.||life<=0.||p.y<.05) {gl_Position=vec4(2.,2.,2.,1.);return;}
     vec4 head=modelViewMatrix*vec4(p,1.);
     vec3 vel=mat3(modelViewMatrix)*(velocity-vec3(0.,13.6*t,0.));
     vec2 side=normalize(vec2(-vel.y,vel.x)+vec2(.001));
     head.xy+=side*position.x*(.008+.02*seed.y)-vel.xy*(1.-v.y)*(.007+.021*seed.w);
     gl_Position=projectionMatrix*head;
     heat=life;
   }`,
    fragmentShader: `
    varying vec2 v;varying float heat;
    void main(){
      float core=pow(1.-abs(v.x*2.-1.),1.55)*v.y;
      vec3 tint=mix(vec3(2.,.22,.042),vec3(6.,3.9,1.43),heat*heat*v.y);
      gl_FragColor=vec4(tint,core*min(1.,heat*3.));
      #include <colorspace_fragment>
    }`,
  })
  mat.forceSinglePass = true
  const sparks = new T.InstancedMesh(geom, mat, n)
  sparks.frustumCulled = false
  sparks.renderOrder = 4
  scene.add(sparks)
  let warmup = true
  return (age, quality) => {
    sparks.visible = warmup || (age >= 0 && age < 2.54)
    warmup = false
    sparks.count = quality === 0 ? 720 : n
    mat.uniforms.age.value = age
  }
}

// Billows disperse and slow down as they rise. Their centers exist in world space.
// All the puffs share one mesh, including the smoke left behind after a flame cue.
function plumes(scene, nozzles) {
  const count = 54,
    n = count * nozzles.length
  const geom = new T.PlaneGeometry(1, 1),
    rnd = rng(615)
  const seed = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)
  const port = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3)
  for (let j = 0; j < n; j++) {
    seed.setXYZW(j, (j % count) / count, rnd(), rnd(), rnd())
    port.setXYZ(j, ...nozzles[Math.floor(j / count)])
  }
  geom.setAttribute('port', port)
  geom.setAttribute('seed', seed)
  const uniforms = {
    mist: { value: randomCloud(505) },
    age: { value: 0 },
    steam: { value: 0 },
    wash: { value: new T.Color() },
    strength: { value: 1 },
  }
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
    uniform float age, steam;
    attribute vec4 seed;
    attribute vec3 port;
    varying vec2 v;
    varying float opacity,height;
    void main(){
      v=uv;
      float t=age-seed.x*1.1-(abs(port.x)>3. ? .18 : 0.);
      if(t<0.||t>2.9){gl_Position=vec4(2.,2.,2.,1.);return;}
      float angle=seed.z*6.28+t*(seed.y-.5)*3.;
      float h=mix(1.54,0.,steam)+(3.3+1.15*seed.y)*(1.-exp(-t*mix(.49,2.06,steam)))+.14*t;
      height=h;
      vec3 p=port+vec3(sin(angle)*.37,h,cos(angle)*.28)*vec3(t,1.,t);
      p.x+=sign(port.x)*h*(.062+.039*sin(t*2.71+seed.z))+.154*t*t;
      float extent=(.16+h*(.24+.14*seed.w)+.65*t)*(.76+.32*seed.y);
      vec4 center=modelViewMatrix*vec4(p,1.);
      center.xy+=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*(position.xy*extent);
      gl_Position=projectionMatrix*center;
      opacity=(1.-smoothstep(.18,2.87,t))*mix(.045,.31,steam)*smoothstep(0.,.083,t);
    }`,
    fragmentShader: `
    uniform sampler2D mist;
    uniform vec3 wash;
    uniform float strength,steam;
    varying vec2 v;varying float opacity,height;
    void main(){
      float a=texture2D(mist,v).a;
      vec3 silver=mix(wash,.9*vec3(1.,1.08,1.18),.42);
      vec3 color=mix(vec3(.105,.084,.079),silver,steam)*(.56+.55*a+.22*cos(height*2.6));
      gl_FragColor=vec4(color,opacity*a*strength);
      #include <colorspace_fragment>
    }`,
  })
  mat.forceSinglePass = true
  const system = new T.InstancedMesh(geom, mat, n)
  system.frustumCulled = false
  system.renderOrder = 2
  scene.add(system)
  let warmup = true
  return (hot, cold, color, amount) => {
    const ice = cold <= hot && cold >= 0
    const t = ice ? cold : hot - 0.37
    system.visible = warmup || (t >= 0 && t < 4.18 && amount > 0)
    warmup = false
    uniforms.steam.value = ice ? 1 : 0
    uniforms.age.value = t
    uniforms.wash.value.copy(color)
    uniforms.strength.value = amount
  }
}

export function productionFX(scene) {
  const ports = [
    [-3.61, 0.35, -2.49],
    [-1.23, 0.35, -2.49],
    [1.23, 0.35, -2.49],
    [3.61, 0.35, -2.49],
  ]
  const rig = group(scene),
    steel = metal(0x70717d),
    indicator = basic(0x45ffcf)
  for (const [x, y, z] of ports) {
    box(rig, 0x12111a, x, 0.111, z, 0.34, 0.215, 0.331, 0.023)
    cyl(rig, steel, x, 0.229, z, 0.108, 0.074, 0.132, 24)
    cyl(rig, 0x19151f, x, 0.271, z, 0.089, 0.088)
    cyl(rig, steel, x, 0.316, z, 0.095, 0.024)
    cyl(rig, 0x080811, x, 0.33, z, 0.069, 0.012)
    box(rig, indicator, x + 0.097, 0.126, z + 0.167, 0.047, 0.017, 0.012)
    for (let k = -2; k <= 2; k++)
      box(rig, steel, x - 0.07 + 0.024 * k, 0.112, z + 0.167, 0.009, 0.084, 0.009)
  }
  bake(rig)
  const flame = furnace(scene, ports),
    mist = plumes(scene, ports)
  const pools = ports.map(([x, y, z]) => {
    const mat = basic(0xff5117, {
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      map: glowMap,
    })
    const pool = sheet(scene, mat, x, 0.008, z, 4.7, 3.65)
    pool.rotation.x = -Math.PI / 2
    return pool
  })
  return (hot, cold, color, amount, quality) => {
    const light = flame(hot, quality)
    mist(hot, cold, color, amount)
    for (const pool of pools) {
      pool.material.opacity = light * 1.03
      pool.visible = light > 0
    }
    return light
  }
}
