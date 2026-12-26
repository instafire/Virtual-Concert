import { artists } from './artists.js'
import { screenTop, screenWidth } from './video-frame.js'
import { genres, accents } from './genres.js'
import * as T from 'three'
import { canvas, TAU, rng, sheet, mesh, group, PI, box, bake } from './parts.js'
const vs = `varying vec2 v;
void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const fs = `varying vec2 v;
uniform sampler2D city, title, clip, feed, lyrics;
uniform float live, side, stream, cueMode, styleId;uniform sampler2D cues;
uniform float t, playing, video, aspect, theme, pulse;
uniform vec3 tint;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54);}
void main(){
 vec2 uv=v;
 vec3 c;
 if(video>.5){
   uv-=.5;
   uv*=max(vec2(1.),vec2(2.33/aspect,aspect/2.33));
   c=max(abs(uv.x),abs(uv.y))>.5?vec3(.002):texture2D(clip,uv+.5).rgb;
 }else{
   float beat=mod(t,8.);
   float glitch=step(7.77,beat)*playing*(1.-step(1.5,cueMode));
   uv.x+=glitch*(hash(vec2(floor(uv.y*32.),floor(t*14.)))-.5)*.094;
   vec2 j=(uv-.5)*(.95-.024*pulse-.024*sin(t*.37))+.5;
   if(theme>1.5) j.x=1.-j.x;
   vec3 pic=texture2D(city,j).rgb;
   float l=pic.b*.84+pic.r*.16;
   c=mix(tint*l*1.19,vec3(l),.025+.94*pic.g);
   c*=.77+pulse*.38;
   // Scanning video lines, depth rays and moving dust.
   float ray=pow(max(0.,cos(atan(uv.y-.22,(uv.x-.5)*2.33)*26.+t*.61)),28.);
   c+=ray*tint*.07*playing;
   vec2 g=uv*vec2(82.,35.)+vec2(t*.54,-t*.83);
   c+=.62*vec3(1.)*step(.963,hash(floor(g)))*(1.-smoothstep(.0,.127,length(fract(g)-.5)));
   vec2 art=vec2(uv.x,(uv.y-.216)/.784);
   art.y=abs(art.y);
   art=(art-.5)*(.972-.012*pulse-.011*sin(t*.48))+.5;
   vec3 label=texture2D(title,art).rgb;
   float streak=exp(-100.*pow(abs(uv.x-.23*uv.y-fract(t*.13)*1.8+.5),2.));
   label*=.92+.14*pulse+.36*streak;
   label*=.28+.73*smoothstep(.055,.30,uv.y);
   if(cueMode>2.5){
     // Symmetric light tunnels flank the entry titles and pulse with each handoff.
     vec2 p=vec2(abs(uv.x-.5)*2.333,uv.y-.50);
     vec2 van=p-vec2(.96,.026);
     float d=length(van);
     float angle=atan(van.y,van.x);
     float phase=log(.077+d)*6.3-t*.34;
     float ring=abs(fract(phase)-.5);
     float veil=smoothstep(.22,.93,p.x);
     float band=1.-smoothstep(.024,.084,ring);
     float ray=pow(max(0.,cos(angle*17.+sin(t*.46)*2.+d*6.)),13.);
     float track=pow(.5+.5*cos(angle*3.+t*1.35+d*5.),3.);
     vec3 cold=mix(vec3(.088,.072,.94),vec3(1.,.048,.269),.5+.5*sin(t*.196));
     vec3 hue=mix(cold,tint,.37+.36*sin(d*8.+t*.43));
     float shape=abs(p.y+.013*sin(t+p.x*6.));
     c=vec3(.014,.006,.025)+hue*(.062+.067*pic.b);
     c+=veil*hue*(.29+.62*band+.30*ray+.79*band*track)*(.69+.33*pulse);
     c+=veil*vec3(.82,.78,1.)*band*ray*.42;
     c+=tint*exp(-d*10.)*(1.22+.64*pulse);
     c+=tint*exp(-shape*27.)*.16;
     vec4 type=texture2D(cues,uv);
     c=mix(c,type.rgb*(1.02+.12*pulse),type.a);
   }else if(cueMode>1.5){
     c=texture2D(cues,uv).rgb*(.89+.11*pulse);
   }else if(cueMode>.5){
     vec4 words=texture2D(cues,uv);
     float bars=floor(uv.x*91.);
     float gain=.044+.39*pow(.5+.5*sin(bars*7.+t*2.1),2.)*(.52+.43*cos(t*1.42+bars*.78))+.07*pulse;
     float scale=step(.14,fract(uv.x*91.))*step(.1,fract(uv.y*44.))*step(uv.y,gain);
     c=(pic.b*.138+.022+tint*.004)*tint+tint*(.146+.531*pulse)*scale;
     
     vec2 offset=vec2(abs(uv.x-.5)*2.333,uv.y);
     vec2 ring=offset-vec2(.99,.46);
     float radius=length(ring);
     float polar=atan(ring.y,ring.x);
     float rim=smoothstep(.56,1.11,offset.x);
     float detail=0.;
     if(styleId<.5){
       // Vinyl grooves and a rotating label
       float labelRing=1.-smoothstep(.128,.135,radius);
       detail=.155+.122*cos(radius*211.)+.135*sin(polar*2.+t);
       detail+=.38*smoothstep(.65,.93,sin(radius*43.-t))+.36*labelRing*(1.+cos(polar+t*1.96));
       detail*=1.-smoothstep(.394,.415,radius);
     }else if(styleId<1.5){
       // Nested stars
       float star=radius/(.76+.24*cos(5.*polar+t*.74));
       detail=.78*pow(.5+.5*cos(36.*star-t*1.62),9.);
       detail+=.3*exp(-4.*radius);
     }else if(styleId<2.5){
       // Fan of brass light
       float fan=atan(offset.x-.828,offset.y+.09);
       detail=.42*pow(.5+.5*cos(51.*fan+.43*sin(t)),14.);
       detail+=.37*pow(.5+.5*cos(37.*length(offset-vec2(.83,-.09))-t),6.);
     }else if(styleId<3.5){
       // Serrated electric arcs
       float bolt=offset.x+.066*abs(fract(uv.y*4.38+t*.132)-.6)*3.3;
       detail=.81*pow(.5+.5*sin(bolt*38.+t),11.)+.19*sin(uv.y*55.-t*4.);
       detail+=.18*pulse;
     }else if(styleId<4.5){
       float arc=step(-.45,sin(polar*6.+t*1.572+floor(radius*12.)));
       detail=arc*pow(.5+.5*cos(76.*radius),3.)*.76;
       detail+=.23*pow(.5+.5*cos(polar*72.-t*5.),4.);
     }
     if(styleId<4.5)c+=rim*(.68+.32*pulse)*max(0.,detail)*tint;
     else if(styleId>5.5){
       // Nested, bevelled diamonds recede towards the vanishing point.
       float span=offset.x+.81*abs(uv.y-.518);
       float tunnel=log(span+.052)*4.85-t*.24;
       float line=abs(fract(tunnel)-.5);
       float band=1.-smoothstep(.012,.054,line);
       float facet=1.-smoothstep(.016,.259,line);
       float energy=.5+.5*cos(1.43*floor(tunnel)+t*.77);
       vec3 gold=mix(vec3(1.,.038,.215),tint,energy);
       c=vec3(.012,.004,.031)+.105*scale*tint;
       c+=smoothstep(.5,1.21,span)*(gold*(.072+.18*energy+1.36*band+.366*facet)+.128*band)*(.6+.41*pulse);
       c+=smoothstep(.04,.57,abs(uv.y-.5))*.084*vec3(.68,.16,1.);
     }
     else c+=.28*label*max(0.,abs(uv.x-.5)*4.-1.);
     c*=.81;
 
     c=mix(c,words.rgb*(1.04+.11*pulse),words.a);
   }else if(stream>.5) {
     // LED strips below the native video, also visible in the floor reflection.
     float lane=floor(uv.x*112.);
     float amp=.06+.10*pow(.5+.5*sin(lane*.43+t*2.8),2.)+.053*pulse;
     float bars=step(uv.y,amp)*step(.16,fract(uv.x*112.))*step(.19,fract(uv.y*91.));
     c=tint*(.014+.033*pulse+bars*(.33+.48*pulse));
     c+=tint*(.24+.44*pulse)*exp(-abs(uv.y-.192)*142.);
   }else
   if(live>.5){
     vec2 q=uv-vec2(side,.0);
     if(q.x>0.&&q.x<1.){
       vec3 cam=texture2D(feed,q).rgb;
       float luma=dot(cam,vec3(.27,.64,.09));
       float matte=smoothstep(.00004,.0007,cam.r+cam.g+cam.b);
       vec3 concert=mix(cam,vec3(luma),.45);
       c=mix(c,concert*1.1+vec3(.016)+tint*.065,matte);
     }
     if(live>1.5){
       vec4 words=texture2D(lyrics,uv);
       c=mix(c,words.rgb,words.a);
     }
   }else c=label+ray*.009*tint;
   c+=vec3(.0015,.001,.0018);
   c+=glitch*vec3(.07,.03,.12);
 }
 vec2 dots=uv*vec2(690.,296.);
 vec2 lwidth=fwidth(dots);
 vec2 lines=smoothstep(.2,.48,abs(fract(dots)-.5))*(1.-smoothstep(.25,1.,lwidth));
 c*=1.-.25*(lines.x+lines.y);
 c*=(.954+.046*sin(uv.y*911.+t*3.));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`
export async function videoWall(scene, data) {
  const city = await new T.TextureLoader().loadAsync(data.city)
  city.colorSpace = T.SRGBColorSpace
  city.anisotropy = 4
  const titles = await Promise.all(
    data.posters.map(async (url) => {
      const tex = await new T.TextureLoader().loadAsync(url)
      tex.colorSpace = T.SRGBColorSpace
      tex.anisotropy = 8
      return tex
    }),
  )
  for (let i = 4; i < artists.length; i++) {
    const artist = artists[i]
    const hue = '#' + artist.accent.toString(16).padStart(6, '0')
    const art = canvas(1792, 768, (g, w, h) => {
      g.translate(w * 0.5, h * 0.48)
      const shade = g.createRadialGradient(0, 0, 49, 0, 0, 941)
      shade.addColorStop(0, hue + '88')
      shade.addColorStop(0.84, '#130f25')
      shade.addColorStop(1, hue)
      g.fillStyle = shade
      g.fillRect(-w, -h, w * 2, h * 2)
      g.strokeStyle = hue
      g.save()
      for (let a = 0; a < 110; a++) {
        g.rotate(PI / 55)
        g.lineWidth = 1.6 + (a % 5)
        g.globalAlpha = 0.22 + (0.52 * (a % 3)) / 3
        g.beginPath()
        g.moveTo(80 + (a % 5) * 30, 0)
        g.lineTo(1143, ((i % 4) - 1.5) * 334)
        g.stroke()
      }
      g.restore()
      g.transform(1, -0.038, -0.17, 1, 0, 0)
      const metal = g.createLinearGradient(0, -166, 0, 137)
      ;['#f5feff', hue, '#32283a', '#c4d0f4', '#ffffff'].forEach((color, k) =>
        metal.addColorStop([0, 0.45, 0.47, 0.69, 1][k], color),
      )
      g.font = '332px Anton'
      g.textAlign = 'center'
      g.shadowColor = '#090810'
      g.shadowBlur = 27
      g.lineWidth = 16
      g.strokeStyle = '#161020'
      for (let j = 18; j >= 0; j -= 6) g.strokeText(artist.name.toUpperCase(), 0, 114 + j, 1160)
      g.strokeStyle = hue
      g.lineWidth = 7
      g.strokeText(artist.name.toUpperCase(), 0, 114, 1160)
      g.fillStyle = metal
      g.fillText(artist.name.toUpperCase(), 0, 114, 1160)
    })
    titles.push(art)
  }
  const lyric = canvas(1512, 648, () => {})
  let shown = ''
  function printLine(line, side) {
    if (shown === line + side) return
    shown = line + side
    const g = lyric.image.getContext('2d')
    g.clearRect(0, 0, 1512, 648)
    if (line) {
      const words = line
          .replace(/[!?.,]/g, '')
          .toUpperCase()
          .split(' '),
        at = Math.ceil(words.length / 2)
      g.save()
      g.translate(side > 0 ? 373 : 1139, 284)
      g.rotate(-0.06)
      g.transform(1, 0, -0.09, 1, 0, 0)
      g.textAlign = 'center'
      g.font = '126px Anton'
      g.shadowBlur = 13
      g.shadowColor = '#0d001e'
      g.fillStyle = 'white'
      g.fillText(words.slice(0, at).join(' '), 0, -14, 638)
      g.fillStyle = '#ffb847'
      g.fillText(words.slice(at).join(' '), 0, 129, 633)
      g.restore()
    }
    lyric.needsUpdate = true
  }
  let stamp = ''
  // Score graphics are drawn into the LED material, so they also appear in recordings.
  const fightTex = canvas(1680, 720, () => {})
  let previous
  function drawFight({ players, scores, status, artist, t, stage, point, preview }) {
    const beat = Math.floor(t)
    const key = [...players, ...scores, status, artist, beat, stage, point, preview].join('/')
    if (previous === key) return
    previous = key
    const g = fightTex.image.getContext('2d'),
      live = status === 'running' && !preview,
      done = status === 'done'
    const word = (str, x, y, color, font, w) => {
      g.font = font
      g.fillStyle = color
      g.fillText(str, x, y, w)
    }
    const open = ['intro', 'setup', 'loading'].includes(status)
    const finale = stage === 'Final' && done && scores[0] !== scores[1]
    g.textAlign = 'center'
    g.fillStyle = '#090917'
    g.fillRect(0, 0, 1680, 720)
    for (let k = 0; k < 2; k++) {
      const active = players[k] === artist,
        accent = k ? '#bb94ff' : '#ffb346'
      const x = k ? 1242 : 438
      g.save()
      g.beginPath()
      g.moveTo(k * 1680, 0)
      g.lineTo(905, 0)
      g.lineTo(759, 720)
      g.lineTo(k * 1680, 720)
      g.clip()
      const grad = g.createLinearGradient(0, 0, 0, 720)
      grad.addColorStop(0, k ? '#562aaf' : '#a63b0c')
      grad.addColorStop(0.54, k ? '#23114e' : '#48120e')
      grad.addColorStop(1, '#0b0811')
      g.fillStyle = grad
      g.globalAlpha = live && !active ? 0.56 : 1
      g.fillRect(0, 0, 1680, 720)
      g.transform(1, 0, -0.2, 1, 0, 0)
      for (let i = -1; i < 30; i++) {
        g.fillStyle = accent + '12'
        g.fillRect(i * 86, 0, 42, 720)
      }
      g.restore()
      const label = done
        ? scores[k] === scores[1 - k]
          ? 'D R A W'
          : active
            ? finale
              ? 'C H A M P I O N'
              : 'W I N N E R'
            : 'F I N A L'
        : k
          ? 'V I O L E T'
          : 'A M B E R'
      word(label, x, 76, accent, '800 34px Inter', 500)
      word(
        artists[players[k]].name.toUpperCase(),
        x,
        269,
        (live && !active) || (open && point && point !== (k ? 1 : -1)) ? accent : '#fffcf4',
        '178px Anton',
        611,
      )
      for (let i = 0; i < 4; i++) {
        g.fillStyle = live && active && i <= beat % 4 ? '#fffdf6' : accent + '62'
        g.fillRect(x - 272 + i * 140, 308, 124, 12)
      }
      if (!open) word(String(scores[k]).padStart(4, '0'), x, 494, accent, '145px Anton', 520)
      g.fillStyle = accent
      g.fillRect(k ? 1655 : 0, 0, 25, 720)
    }
    g.beginPath()
    g.moveTo(905, 0)
    g.lineTo(760, 720)
    g.strokeStyle = '#fff9de'
    g.lineWidth = 6
    g.stroke()
    g.save()
    g.translate(860, 209)
    g.rotate(-0.1)
    g.transform(1, 0, -0.15, 1, 0, 0)
    g.fillStyle = '#0b0914'
    g.fillRect(-101, -87, 202, 171)
    word('VS', 0, 50, '#fff7e6', '118px Anton', 170)
    g.restore()
    if (open) {
      g.fillStyle = '#0a0c14'
      g.fillRect(236, 354, 1208, 147)
      g.fillStyle = '#86ffce'
      for (let i = 0; i < 9; i++) {
        const h = 22 + 64 * Math.abs(Math.cos(i * 1.93))
        for (const s of [-1, 1]) g.fillRect(836 + s * (432 + i * 15), 430 - h * 0.5, 8, h)
      }
      word(
        stage === 'Head to head' ? 'CYPHER LIVE' : 'CYPHER CUP   /   ' + stage.toUpperCase(),
        840,
        466,
        '#faf8f0',
        '91px Anton',
        794,
      )
      word('H O S T E D    B Y    M C    K N O X', 840, 560, '#91f9ce', '800 31px Inter', 780)
    }
    fightTex.needsUpdate = true
  }
  const cueTex = canvas(1680, 720, () => {})
  function drawCue({ name, next, count, length, genre, caption }) {
    const key = [name, next, count, length, genre, caption].join('|')
    if (stamp === key) return
    stamp = key
    const g = cueTex.image.getContext('2d')
    g.clearRect(0, 0, 1680, 720)
    g.save()
    g.translate(840, 244)
    g.transform(1, 0, -0.105, 1, 0, 0)
    g.fillStyle = '#f8f7f4'
    g.font = '188px Anton'
    g.textAlign = 'center'
    g.shadowBlur = 24
    g.shadowColor = 'rgba(0,0,0,.8)'
    g.fillText(name.toUpperCase(), 0, 45, 1310)
    g.restore()
    g.textAlign = 'center'
    g.fillStyle = accents[genre] || '#ffd081'
    g.font = '800 31px Inter'
    const prefix = caption
      ? caption.toUpperCase() + '    /    '
      : genre < 5
        ? genres[genre].toUpperCase() + '    /    '
        : ''
    g.fillText(prefix + (next === name ? 'ON REPEAT' : 'NEXT    ' + next.toUpperCase()), 840, 96, 1160)
    const w = 946 / length
    for (let i = 0; i < length; i++) {
      const x = 840 - 473 + i * w
      g.fillStyle = i === count ? '#ffffff' : i < count ? accents[genre] || '#ffb02e' : '#65626b'
      g.fillRect(x + 6, 341, w - 12, 14)
      g.fillStyle = i === count ? '#ffffff' : '#c3b7aa'
      g.font = '700 26px Inter'
      g.fillText(i + 1, x + w * 0.5, 399)
    }
    cueTex.needsUpdate = true
  }
  const relayTex = canvas(1680, 720, () => {})
  let relayKey = ''
  function relayArt(r) {
    const key = [r.part, r.current, r.total, r.index, r.lap, Math.floor(r.phase), r.next, r.locked].join(
      '/',
    )
    if (key === relayKey) return
    relayKey = key
    const g = relayTex.image.getContext('2d')
    const intro = r.part === 'intro',
      setup = r.part === 'setup'
    const finish = r.part === 'done' || r.part === 'outro'
    const title = r.dancer
      ? r.dancer.toUpperCase()
      : setup
        ? 'MIC RELAY'
        : finish
          ? 'ONE LOVE'
          : intro
            ? 'MC KNOX'
            : artists[r.current].name.toUpperCase()
    const count = intro ? 8 : finish ? 4 : 16
    g.clearRect(0, 0, 1680, 720)
    g.save()
    g.translate(840, 277)
    g.transform(1, 0, -0.108, 1, 0, 0)
    g.textAlign = 'center'
    g.font = '235px Anton'
    g.lineWidth = 3
    g.strokeStyle = '#faffff55'
    g.strokeText(title, 0, 56, 1100)
    g.shadowBlur = 34
    g.shadowColor = '#09041b'
    const ramp = g.createLinearGradient(0, -149, 0, 47)
    ramp.addColorStop(0, '#fff')
    ramp.addColorStop(0.6, '#fff7e1')
    ramp.addColorStop(1, '#efa978')
    g.fillStyle = ramp
    g.fillText(title, 0, 42, 1100)
    g.restore()
    g.textAlign = 'center'
    g.font = '800 32px Inter'
    g.fillStyle = '#b1fff6'
    const label = r.dancer
      ? 'DANCE BREAK    /    ' + artists[r.current].name.toUpperCase()
      : setup
        ? 'ON DECK    /    ' + r.total + ' ARTISTS'
        : finish
          ? 'MIC RELAY    /    FINALE'
          : intro
            ? 'WELCOME TO THE MIC RELAY'
            : 'MIC RELAY    /    VERSE ' +
              String(r.index + 1).padStart(2, '0') +
              ' OF ' +
              String(r.total).padStart(2, '0')
    g.fillText(label, 840, 81, 1110)
    const width = 888 / count
    for (let k = 0; k < count; k++) {
      g.fillStyle = k === Math.floor(r.phase) ? '#ffffff' : k < r.phase ? '#ffbd62' : '#ffffff42'
      g.fillRect(396 + k * width, 376, width - 7, 10)
    }
    if (r.locked && r.next != null) {
      g.font = '800 32px Inter'
      g.fillStyle = '#fff'
      g.fillText('NEXT   /   ' + artists[r.next].name.toUpperCase(), 840, 446)
    }
    relayTex.needsUpdate = true
  }
  const uniforms = {
    cues: { value: cueTex },
    cueMode: { value: 0 },
    styleId: { value: 5 },
    feed: { value: city },
    lyrics: { value: lyric },
    live: { value: 0 },
    stream: { value: 0 },
    side: { value: 0 },
    city: { value: city },
    title: { value: titles[0] },
    clip: { value: city },
    t: { value: 0 },
    playing: { value: 0 },
    pulse: { value: 0 },
    video: { value: 0 },
    theme: { value: 0 },
    aspect: { value: 1 },
    tint: { value: new T.Color() },
  }
  const wall = sheet(
    scene,
    new T.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: fs }),
    0,
    3.206,
    -4.41,
    screenWidth,
    4.83,
  )
  const sideMat = new T.ShaderMaterial({
    vertexShader: vs,
    uniforms,
    fragmentShader: `varying vec2 v;
  uniform float t, pulse, stream;uniform vec3 tint;uniform sampler2D title;
  void main(){
   vec2 uv=v;
   float y=uv.y-.1*abs(uv.x-.5)+.105*t;
   vec3 photo=texture2D(title,vec2(.019+uv.x*.106+.01*sin(t),uv.y)).rgb;
   vec3 c=photo*.66*(1.-stream)+tint*.055;
   c+=tint*step(.875,fract(y*3.))*(.19+.66*pulse);
   c+=vec3(.76,.69,.52)*step(.975,fract(y*3.));
   c*=.81+.19*sin(v.y*510.);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`,
  })
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const h = 4.94 - i * 0.63
      const p = group(scene, s * (6.22 + i * 0.605), 0.69 + h / 2, -4.04 + i * 0.43)
      p.rotation.y = -s * 0.39
      sheet(p, sideMat, 0, 0, 0, 0.456, h)
      box(p, 0x11121d, 0, 0, -0.08, 0.49, h + 0.054, 0.124)
    }
  let clip = null,
    source = null
  return function (t, a, preview, pulse, color, media, feed, side, track, stream, calls, bout, relay) {
    const u = uniforms
    if (calls) drawCue(calls)
    if (bout) drawFight(bout)
    if (relay) relayArt(relay)
    u.cues.value = relay ? relayTex : bout ? fightTex : cueTex
    u.cueMode.value = relay ? 3 : bout ? 2 : calls ? 1 : 0
    u.styleId.value = calls?.genre ?? 5
    const index = Math.floor(t / 2) % 48
    const line = side && track >= 0 && ![7, 43, 47].includes(index) ? data.lyrics[track][index] : null
    if (line) printLine(line, side)
    u.stream.value = stream ? 1 : 0
    const height = stream ? screenTop - 0.791 : 4.83
    wall.scale.y = height / 4.83
    wall.position.y = 0.791 + height / 2
    u.live.value = feed ? (line ? 2 : 1) : 0
    u.feed.value = feed || city
    u.side.value = line ? side : 0
    u.t.value = t
    u.pulse.value = pulse
    u.title.value = titles[a]
    u.theme.value = a
    u.playing.value = preview ? 0 : 1
    u.tint.value.copy(color)
    if (media !== source) {
      if (clip) clip.dispose()
      source = media
      clip = media ? new T.VideoTexture(media) : null
      if (clip) clip.colorSpace = T.SRGBColorSpace
      u.clip.value = clip || city
    }
    u.video.value = media ? 1 : 0
    if (media) u.aspect.value = media.videoWidth / media.videoHeight
  }
}
