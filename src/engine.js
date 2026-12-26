import { formationPlot } from './formation-plot.js'
import { dolly } from './dolly.js'
import { programCamera } from './program.js'
import { section, traits } from './director.js'
import { genreOf } from './genres.js'
import { effects } from './effects.js'
import { cue } from './score.js'
import { steps } from './steps.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { hostCamera } from './lens.js'
import { loadWardrobe } from './wardrobe.js'
import * as T from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { V, PI, cos, sin, sat, max, min } from './parts.js'
import { loadFaces } from './cast.js'
import { cast } from './motion.js'
import { stage } from './stage.js'
import { gig, colors } from './gig.js'
import { videoWall } from './wall.js'
import { fitWall, wallShot } from './video-frame.js'
export const cameras = [
  'Front row',
  'Close-up',
  'Stage left',
  'Stage right',
  'Crane',
  'Director',
  'From backstage',
  'Pit cam',
  'Crew left',
  'Crew right',
  'Dance floor',
  'Crew director',
  'One take',
]
export async function engine(canvas, data) {
  const gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  gl.shadowMap.enabled = true
  gl.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  scene.background = new T.Color(0x060512)
  scene.fog = new T.FogExp2(0x090915, 0.011)
  const env = new RoomEnvironment()
  const pmrem = new T.PMREMGenerator(gl)
  scene.environment = pmrem.fromScene(env, 0.038).texture
  scene.environmentIntensity = 0.245
  pmrem.dispose()
  env.dispose()
  gl.toneMapping = T.ACESFilmicToneMapping
  gl.toneMappingExposure = 1.065
  const cam = new T.PerspectiveCamera(42, 1, 0.012, 500)
  const rt = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 })
  const comp = new EffectComposer(gl, rt)
  const bloom = new UnrealBloomPass(new T.Vector2(512, 296), 0.32, 0.38, 0.888)
  const hero = cam.clone(),
    mainPass = new RenderPass(scene, cam)
  comp.addPass(mainPass)
  // Protect the bloom pyramid from isolated high-energy specular samples.
  const ceiling = new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D tDiffuse;varying vec2 v;void main(){
       vec3 c=texture2D(tDiffuse,v).rgb;
       c=clamp(c,0.,7.0);
       gl_FragColor=vec4(c,1.);
    }`,
  })
  comp.addPass(ceiling)
  comp.addPass(bloom)
  const finish = new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D tDiffuse;varying vec2 v;void main(){
      vec2 px=.92/vec2(textureSize(tDiffuse,0));
      vec3 c=texture2D(tDiffuse,v).rgb;
      vec3 blur=(texture2D(tDiffuse,v+vec2(px.x,0.)).rgb+texture2D(tDiffuse,v-vec2(px.x,0.)).rgb+
       texture2D(tDiffuse,v+vec2(0.,px.y)).rgb+texture2D(tDiffuse,v-vec2(0.,px.y)).rgb)*.25;
      c+=clamp(.22*(c-blur),-.15*c,.18*c);
      float l=dot(c,vec3(.2126,.7152,.0722));
      c*=mix(vec3(.943,.969,1.037),vec3(1.033,1.012,1.),smoothstep(.013,.29,l));
      vec2 r=(v-.5)*vec2(1.,.88);
      c*=1.-.225*smoothstep(.103,.421,dot(r,r));
      gl_FragColor=vec4(c,1.);
    }`,
  })
  comp.addPass(finish)
  comp.addPass(new OutputPass())
  await Promise.all([
    loadFaces(data),
    loadWardrobe(data),
    document.fonts.load('48px Anton'),
    document.fonts.load('500 13px Inter'),
  ])
  const wall = await videoWall(scene, data)
  // This camera only sees the live performers, so the video cannot sample itself.
  const wallBlack = new T.Color(0)
  const videoCam = new T.PerspectiveCamera(35, 2.333, 0.04, 50)
  videoCam.layers.set(1)
  const videoRT = new T.WebGLRenderTarget(1008, 432, { samples: 2 })
  const floor = stage(scene),
    people = cast(scene),
    fx = effects(scene),
    lights = gig(scene)
  let quality = 1
  function resize(q = quality) {
    quality = q
    const w = innerWidth,
      h = innerHeight,
      r = min(devicePixelRatio * (q === 2 ? 1.2 : 1), [1120, 1920, 2560][q] / max(w, h))
    cam.aspect = w / h
    gl.setSize(w * r, h * r, false)
    comp.setSize(w * r, h * r)
    comp.renderTarget1.samples = comp.renderTarget2.samples = q === 0 ? 0 : 4
    finish.enabled = ceiling.enabled = bloom.enabled = q !== 0
    gl.shadowMap.enabled = q !== 0
  }
  resize()
  addEventListener('resize', () => resize())
  const phone = programCamera()
  const host = hostCamera(cam, canvas, scene)
  let lastShot = null, wallFramed = false
  let first = true,
    sidebar = 0
  function render(opts) {
    const { t, artist, voice, preview, energy, formation, dt, look, burst, smoke, video, camera, time } =
      opts
    const beat = preview ? (opts.bout ? time * 0.48 : 0.34 + 0.055 * sin(time * 1.1)) : t
    const f = preview ? 0.53 + time * 0.135 : t
    const pulse = preview ? 0.265 : 0.85 * Math.pow(0.5 + 0.5 * cos(2 * PI * t), 4) + 0.15 * energy
    const actors = people(
      preview && !opts.practice ? beat : opts.choreo,
      artist,
      opts.plan,
      voice,
      preview && !opts.practice,
      energy,
      formation,
      first ? -1 : dt,
      {
        ...opts.dressing,
        bout: opts.bout,
        relay: opts.relay,
        looks: opts.looks,
        speech: opts.speech,
        fit: opts.costume,
        clock: opts.clock,
      },
    )
    if (opts.studio && !opts.bout && !opts.relay) {
      const map = document.getElementById('blockingMap')
      if (map && !map.hidden) formationPlot(map.querySelector('canvas'), actors, opts.clock)
    }
    const info = cue(opts.choreo, opts.plan)
    const col = lights(
      f,
      pulse,
      look,
      energy,
      burst,
      smoke,
      actors,
      opts.lasers,
      info.beat,
      opts.production,
    )
    floor(col, f, pulse, colors[look][1], opts.production, !!opts.videoArea)
    fx(opts.confetti, actors, opts.practice ? opts.choreo : f, pulse, col, opts.rings)
    const { kind, solo } = section(info.beat, opts.plan)
    const caption =
      opts.plan.mode === 4 && opts.plan.dance === 0
        ? kind === 'Spotlight'
          ? traits[solo].name + '  /  Solo'
          : kind === 'Answer'
            ? 'Call & response'
            : kind
        : ''
    const after = cue(opts.choreo + opts.plan.per / opts.plan.rate, opts.plan)
    const calls =
      opts.screen === 4
        ? {
            genre: genreOf(info.k),
            caption,
            name: steps[info.k],
            next: steps[after.k],
            count: Math.floor(info.phase),
            length: opts.plan.per,
          }
        : null
    const cut = Math.floor(t / 8) % 6
    const live = !video && (opts.screen === 1 || (!preview && opts.screen === 0 && cut !== 0))
    let side = 0
    // Prime the wall target on the loading frame. Reuse the same material
    // variants as the main pass, including the fog shader with zero density.
    if (live || first) {
      const x = actors[0].position.x
      const u = sin((f * PI) / 8)
      const wide = opts.screen === 1 ? cut % 2 === 1 : cut === 3
      if (!wide && opts.screen === 0 && opts.track >= 0) side = (cut % 2 ? 1 : -1) * 0.238
      if (wide) {
        videoCam.position.set(2.42 * u, 1.72, 8.07)
        videoCam.lookAt(0, 1.12, 0.32)
        videoCam.fov = 31
      } else {
        videoCam.position.set(x + 0.625 * sin(f * 0.31), 1.42 + 0.156 * u, 4.625 + 0.14 * u)
        videoCam.lookAt(x, 1.38, 2.82)
        videoCam.fov = 39
      }
      videoCam.far = wide ? 50 : 3.65
      videoCam.updateProjectionMatrix()
      const sky = scene.background,
        density = scene.fog.density
      scene.background = wallBlack
      scene.fog.density = 0
      gl.setRenderTarget(videoRT)
      gl.render(scene, videoCam)
      gl.setRenderTarget(null)
      scene.background = sky
      scene.fog.density = density
    }
    wall(
      f,
      artist,
      preview,
      pulse,
      col,
      video,
      live ? videoRT.texture : null,
      side,
      opts.track,
      opts.screen === 3,
      calls,
      opts.bout,
      opts.relay,
    )
    const x = actors[0].position.x
    const mode = camera === 5 ? [0, 1, 2, 0, 4, 3, 1, 0][Math.floor(beat / 8) % 8] : camera
    const frames = [
      [0, 1.395, 9.74, 0, 1.551, 2.8, 42],
      [x + 0.465 * sin(f * 0.19), 1.47, 5.68, x, 1.203, 2.85, 37],
      [-5.32, 1.62, 7.58, -0.23, 1.34, 1.46, 45],
      [5.32, 1.62, 7.58, 0.23, 1.34, 1.46, 45],
      [sin(f * 0.135) * 4.6, 5.65, 10.96, 0, 1.02, 0, 44],
      null,
      [0.51 * sin(f * 0.21), 2.9, -2.06, 0, 1.48, 3.12, 47],
      [-0.78, 0.752, 6.21, x, 1.28, 2.79, 44],
      ...[-1, 1].map((side) => {
        const target = actors[side < 0 ? 2 : 5].position
        return [
          side * (2.88 + 0.51 * sin(f * 0.28)),
          1.16,
          4.71 + target.z,
          target.x,
          1.025,
          target.z,
          32,
        ]
      }),
      [0, 5.86, 8.61, 0, 1.07, 0.87, 49],
      [0, 1.395, 9.74, 0, 1.551, 2.8, 42],
    ]
    if (camera === 12) frames[12] = dolly(f, x, !!opts.bout)
    if (opts.bout) {
      frames[0] = opts.bout.onFloor
        ? [0, 1.69, 9.82, 0, 1.13, 2.75, 39]
        : [0, 1.84, 9.38, 0, 1.31, 2.75, 39]
      if (opts.bout.onFloor) {
        const hostZ = actors[8].position.z
        frames[1] = [0.32, 1.54, hostZ + 2.47, 0, 1.409, hostZ, 34]
      }
    }
    // Director uses the exact verse boundaries. Manual host movement always takes priority.
    let shot = null
    if (opts.bout && (camera === 5 || camera === 11)) {
      const verse = preview ? -1 : Math.floor(t / 4)
      const s = opts.bout.players[0] === artist ? -1 : 1,
        a = (t % 4) / 4
      const close = [s * (0.26 - 0.65 * a), 1.35 + 0.149 * a, 5.7 - 0.24 * a, x, 1.255, 2.82, 35]
      const low = [s * 2.91, 0.854 + 0.21 * a, 6.94, -0.104 * s, 1.115, 2.61, 39]
      const reverse = [-s * 1.99, 1.52 - 0.19 * a, 4.25 + 0.41 * a, x, 1.29, 2.8, 32]
      const shots = [frames[0], close, reverse, low, close, reverse, low, frames[0]]
      if (verse >= 0) frames[mode] = shots[verse]
      else if (['intro', 'break', 'decision'].includes(opts.bout.status)) {
        const to = opts.bout.point
        frames[mode] = to ? [to * 0.68, 1.62, 6.34, to * 0.76, 1.33, 2.73, 36] : frames[1]
      } else frames[mode] = frames[0]
      shot = verse < 0 ? opts.bout.status : verse
    }
    if (camera === 11 && !opts.bout) {
      const u = info.beat / 4
      const bar = Math.floor(u),
        part = ((bar % 4) + 4) % 4
      const picked = actors.slice(1, 7).find((actor) => actor.userData.featured)
      const slide = 2 * (u - bar) - 1
      const group = Math.floor(bar / 4) % 3
      const side = Math.floor(bar / 4) % 2 === 0 ? -1 : 1
      if (opts.bout || preview || cam.aspect < 1.12) frames[11] = frames[0]
      else if (picked) {
        const { x, z } = picked.position
        const flank = Math.sign(x)
        const offset = group === 1 ? -0.3 : 0.49
        const base = group === 2 ? 0.92 : 1.33
        frames[11] = [
          x + offset * flank + 0.51 * slide,
          base + 0.142 * slide,
          z + 4.89 + 0.23 * slide,
          x,
          1.053,
          z,
          35,
        ]
      } else if (part === 1 || part === 2) {
        const center = actors[side < 0 ? 2 : 5].position
        frames[11] = [
          side * 3.27 + slide * 0.62,
          group === 2 ? 0.99 : 1.46,
          6.12,
          center.x,
          1.09,
          center.z,
          35,
        ]
      } else if (part === 3) {
        if (group === 2) frames[11] = [slide * 1.46, 4.89 - slide * 0.57, 9.68, 0, 1.08, 0.89, 45]
        else
          frames[11] = [
            -side * 3.23 + slide * 0.67,
            2.42 - slide * 0.64,
            9.81,
            -side * 0.13,
            1.24,
            0.76,
            42,
          ]
      } else {
        frames[11] = [0.78 * slide, group === 1 ? 1.14 : 1.652, 9.59 - 0.3 * slide, 0, 1.48, 1.58, 41]
      }
      shot = opts.bout || preview ? -1 : bar
    }
    if (opts.relay && camera === 5) {
      const r = opts.relay
      const i = Math.floor(r.phase / 4),
        u = (r.phase % 4) / 4
      const dir = r.index % 2 === 0 ? 1 : -1
      const shotList = [
        [dir * (0.66 - 1.13 * u), 1.35, 5.86 - 0.25 * u, x, 1.23, 2.8, 39],
        [dir * (-4.41 + 0.89 * u), 1.88 - 0.49 * u, 8.45, 0, 1.32, 1.31, 44],
        [dir * (0.95 - u * 1.88), 1.88 - u * 0.42, 10.31 - 0.78 * u, 0, 1.53, 1.51, 42],
        [dir * (1.72 - u), 0.92 + u * 0.34, 6.39 - u * 0.33, x, 1.23, 2.83, 35],
      ]
      frames[mode] =
        r.part === 'verse'
          ? shotList[i % 4]
          : r.part === 'intro'
            ? i === 0
              ? shotList[0]
              : frames[0]
            : frames[0]
      if (r.dancer) {
        const { x, z } = actors[r.spot + 1].position
        const side = Math.sign(x)
        frames[mode] =
          i % 2 === 0
            ? [x + 0.65 * side + 0.49 * u, 1.27, z + 4.55, x, 1.02, z, 35]
            : [x * 1.13, 2.02 - 0.68 * u, z + 6.26, x * 0.72, 1.12, z, 41]
      }
      shot = r.part + '-' + r.id + '-' + i + '-' + r.dancer
    }
    // Decide from the selected preset, not the current director cut. A close
    // shot in an automatic sequence must never switch the player to a monitor.
    const framed = !!opts.videoArea && !host.active && !opts.dressing && ![1, 6, 7].includes(camera)
    const cutNow = (shot !== null && shot !== lastShot) || (framed && !wallFramed)
    wallFramed = framed
    lastShot = shot
    const [cx, cy, cz, tx, ty, tz, fov] = framed ? wallShot(frames[mode]) : frames[mode]
    const adapt = max(1, (mode === 0 ? 1.51 : 1.06) / cam.aspect)
    host.frame(
      dt,
      [
        cx,
        cy,
        cz,
        tx,
        ty,
        tz,
        min(103, (2 * Math.atan(Math.tan((PI * fov) / 360) * min(3.15, adapt)) * 180) / PI),
      ],
      cutNow,
    )
    const setup = opts.relay?.part === 'setup'
    const sidePanel = setup
      ? document.querySelector('.relayCard')
      : opts.studio
        ? document.getElementById('drawer')
        : null
    const goal = sidePanel && innerWidth >= 900 ? innerWidth - sidePanel.getBoundingClientRect().left : 0
    sidebar += (goal - sidebar) * (1 - Math.exp(-dt * 11))
    if (framed) fitWall(cam, opts.videoArea)
    else if (sidebar > 0.5) {
      const ratio = 1 - (sidebar / innerWidth) * 0.715
      cam.setViewOffset(
        innerWidth * ratio,
        innerHeight * ratio,
        0.1425 * sidebar,
        (-innerHeight * (1 - ratio)) / 2,
        innerWidth,
        innerHeight,
      )
    } else if (cam.view?.enabled) cam.clearViewOffset()
    bloom.strength = opts.dressing ? 0.123 : 0.267
    mainPass.camera = cam
    if (opts.dressing) {
      const { closeUp, still } = opts.dressing
      const a = actors[0]
      const p = a.userData.face.getWorldPosition(V())
      const small = innerWidth < 800
      const left = small ? innerWidth : document.getElementById('drawer').getBoundingClientRect().left
      const height = small ? innerHeight * 0.347 : innerHeight * (innerHeight < 690 ? 0.65 : 0.749)
      const center = small ? innerHeight * 0.251 : innerHeight * 0.466
      const y = closeUp ? p.y - 0.093 : a.scale.y * 0.914
      const h = (closeUp ? 0.68 : 2.03) * a.scale.y * (still ? 1 : 1.13)
      const visible = Math.max(
        (h * innerHeight) / height,
        (innerHeight / left) * (closeUp ? 0.864 : 1.52),
      )
      const dist = closeUp ? 1.71 : 4.59
      hero.fov = (360 / PI) * Math.atan((visible * 0.5) / dist)
      hero.position.set(x + 0.09, y + 0.039, dist + 2.78)
      hero.lookAt(x, y, 2.78)
      hero.setViewOffset(
        innerWidth,
        innerHeight,
        (innerWidth - left) / 2,
        innerHeight * 0.5 - center,
        innerWidth,
        innerHeight,
      )
      mainPass.camera = hero
    }
    // Draw into the same high-quality pipeline. Copy while the WebGL buffer is
    // valid and restore the operator's view before yielding to the browser.
    if (opts.program) {
      const original = mainPass.camera
      opts.outputAspect = canvas.width / canvas.height
      mainPass.camera = phone(actors, opts, cam, opts.program)
      comp.render()
      opts.program.portrait(canvas)
      mainPass.camera = original
    }
    // Both views share this frame's performers, lights and shadow casters.
    if (opts.program) gl.shadowMap.autoUpdate = false
    comp.render()
    gl.shadowMap.autoUpdate = true
    opts.program?.finish(canvas)
    first = false
  }
  return {
    render,
    resize,
    reset: host.reset,
    host,
    gl,
    get wallFramed() {
      return wallFramed
    },
    get viewCamera() {
      return mainPass.camera
    },
  }
}
