import { micRelay } from './relay.js'
import { liveDesk } from './live.js'
import { lineup } from './lineup.js'
import { tracks, tempos, genres, accents } from './genres.js'
import { danceStudio } from './studio.js'
import { score, defaults, rhythms, relayPlan } from './score.js'
import { parseYouTube, youtube } from './youtube.js'
import {
  Mic,
  Flame,
  Wind,
  Waves,
  Radio,
  AudioLines,
  Move3d,
  Shirt,
  ScanFace,
  Swords,
  Volume2,
  VolumeX,
  Settings,
  Maximize,
  Minimize,
  SlidersHorizontal,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Video,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat,
  Upload,
  X,
  Check,
  Eye,
  EyeOff,
  RotateCcw,
  Music2,
  Plus,
  Dices,
  ListMusic,
  Shuffle,
  Footprints,
  PartyPopper,
} from 'lucide'
import { roster } from './cast.js'
import { engine, cameras } from './engine.js'
import { formations, dances } from './motion.js'
import { looks } from './gig.js'
import { battle } from './battle.js'
import { recorder } from './recorder.js'
const icons = {
  Flame,
  Wind,
  Waves,
  Mic,
  Radio,
  AudioLines,
  Move3d,
  Shirt,
  ScanFace,
  Swords,
  Volume2,
  VolumeX,
  Settings,
  Maximize,
  Minimize,
  SlidersHorizontal,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Video,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat,
  Upload,
  X,
  Check,
  Eye,
  EyeOff,
  RotateCcw,
  Music2,
  Plus,
  Dices,
  ListMusic,
  Shuffle,
  Footprints,
  PartyPopper,
}
function icon(name) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    icons[name]
      .map(
        ([tag, props]) =>
          '<' +
          tag +
          ' ' +
          Object.entries(props)
            .map(([k, v]) => k + '="' + v + '"')
            .join(' ') +
          '/>',
      )
      .join('') +
    '</svg>'
  )
}
const $ = (id) => document.getElementById(id),
  btn = (id) => document.querySelector('[data-id="' + id + '"]')
const { min, max, sin, PI } = Math
document.querySelectorAll('[data-icon]').forEach((i) => (i.outerHTML = icon(i.dataset.icon)))
const p = $('player'),
  drawer = $('drawer'),
  pop = $('popup'),
  stage = $('world')
const s = {
  artist: 0,
  pin: false,
  track: 0,
  look: 0,
  dance: 0,
  ...defaults(),
  formation: 9,
  camera: 0,
  smoke: 0.85,
  lasers: 0.52,
  rings: true,
  quality: 1,
  deck: 1,
  automation: 1,
  marquees: true,
  screen: 0,
  volume: 0.76,
  muted: false,
  custom: null,
  bpm: 96,
  started: false,
}
let cheerGain, sample, cheerSource
let E,
  toastTimeout,
  burst = -10,
  flameAt = -10,
  iceAt = -10,
  previousBeat = -1,
  previousShow = '',
  menu = '',
  lastTime = 0,
  frozen = 0,
  analyser,
  audioCtx,
  bin,
  hover = -1,
  cleanTimeout,
  energy = 0,
  voice = 0,
  seekStamp = ''
const closet = lineup(s, drawer, heading, icon, showMenu)
const lab = danceStudio(
  s,
  drawer,
  heading,
  icon,
  notify,
  describe,
  now,
  paused,
  (fx) => {
    if (fx & 1) jets()
    if (fx & 2) actions.confetti()
  },
  showSet,
)
let confetti = -10
const audio = new Map()
let ytInput = '',
  ytReason = '',
  resumeLocal = false
const yt = youtube(
  () => {
    if (!yt.active) return
    if (!yt.paused) s.started = true
    playing()
    describe()
  },
  (msg) => {
    ytReason = msg
    yt.stop()
    if (s.custom?.youtube) choose(s.artist)
    else {
      playing()
      describe()
      if (resumeLocal) play()
    }
    close()
    menu = 'youtube'
    showMenu()
  },
  notify,
)
function youtubeError(message) {
  $('ytError').textContent = message
  const video = message && parseYouTube($('ytLink').value)
  $('ytOptions').hidden = !video
  if (video) {
    const url = new URL('https://www.youtube.com/watch')
    url.searchParams.set('v', video.id)
    if (video.start) url.searchParams.set('t', video.start + 's')
    $('ytWatch').href = url.href
  } else $('ytWatch').removeAttribute('href')
}
function playYoutube() {
  const link = $('ytLink').value.trim()
  const parsed = parseYouTube(link)
  if (!parsed) return youtubeError('Paste a YouTube video link or its 11-character ID.')
  if (location.protocol === 'file:')
    return youtubeError('Open the Windows launcher or run the local server to play YouTube on stage.')
  ytInput = link
  ytReason = ''
  if (duel.active) duel.quit()
  record.stop()
  if (!yt.active) resumeLocal = !p.paused
  p.pause()
  close()
  // Keep the local source and the shot intact until YouTube actually starts.
  yt.start(parsed, () => {
    resumeLocal = false
    lab.reset()
    if (s.custom?.url) URL.revokeObjectURL(s.custom.url)
    s.custom = { youtube: true, file: { name: 'YouTube' } }
    s.track = -1
    if (!menu && (E.host.active || ![5, 11, 12].includes(s.camera))) camera(0)
  })
  yt.volume(s.muted || live.hold ? 0 : s.volume)
  yt.loop(p.loop)
  playing()
  describe()
}
function now() {
  return yt.active ? yt.seconds : p.currentTime
}
function paused() {
  return yt.active ? yt.paused : p.paused
}
function seek(t) {
  if (yt.active) {
    yt.seek(t)
    seekStamp = ''
  } else p.currentTime = t
}
function hostLabel() {
  if (menu === 'host' && $('views')) $('views').value = E.host.active ? -1 : s.camera
  $('camName').textContent = E.host.active ? 'Manual' : cameras[s.camera]
  for (const b of document.querySelectorAll('[data-id=host]'))
    b.classList.toggle('inHost', E.host.active)
}
function hostPanel() {
  const lens = E.host
  const { x, y, z } = lens.cam.position
  drawer.className = 'host'
  drawer.innerHTML =
    heading('Host camera') +
    sub('Camera presets') +
    '<select id="views" aria-label="Camera presets"><option value="-1">Manual shot</option>' +
    cameras.map((x, i) => '<option value="' + i + '">' + x + '</option>').join('') +
    '</select>' +
    sub('Drag to') +
    '<div class="rail">' +
    ['orbit', 'fly', 'pan', 'dolly']
      .map(
        (m, i) =>
          '<button class="' +
          (lens.mode === m ? 'active' : '') +
          '" data-id="mode" data-number="' +
          i +
          '">' +
          ['Orbit', 'Look around', 'Pan', 'Move in / out'][i] +
          '</button>',
      )
      .join('') +
    '</div>' +
    '<div class="subhead row between"><label for="zoom">Field of view</label><span id="lensMeter">' +
    Math.round(lens.cam.fov) +
    '°</span></div><input id="zoom" aria-label="Field of view" type="range" min="4" max="122" value="' +
    Math.round(lens.cam.fov) +
    '">' +
    '<div class="keypad">' +
    ['Rise', 'Forward', 'Roll left', 'Left', 'Back', 'Right', 'Lower', 'Level', 'Roll right']
      .map((n, i) => '<button data-move="' + i + '">' + n + '</button>')
      .join('') +
    '</div>' +
    '<p id="coords">X ' +
    x.toFixed(1) +
    '    Y ' +
    y.toFixed(1) +
    '    Z ' +
    z.toFixed(1) +
    '</p><div class="row between subhead"><span>Save and recall</span><span>1 – 4</span></div><div class="views">' +
    Array.from(
      { length: 4 },
      (_, i) =>
        '<button data-id="recall" data-number="' +
        i +
        '" ' +
        (!lens.saves[i] ? 'disabled' : '') +
        '>Shot ' +
        (i + 1) +
        '</button>',
    ).join('') +
    Array.from(
      { length: 4 },
      (_, i) => '<button data-id="save" data-number="' + i + '">Save ' + (i + 1) + '</button>',
    ).join('') +
    '</div>' +
    '<div class="subhead row between"><label for="travel">Camera speed</label><span id="travelVal">' +
    Math.round((lens.speed / 3.7) * 100) +
    '%</span></div><input type="range" id="travel" min="5" max="300" step="5" value="' +
    Math.round((lens.speed / 3.7) * 100) +
    '">' +
    '<p id="hostNote">Fly with WASD. Use Q and E for height, Z and X to roll, and Shift for speed. Shift + 1–4 saves a shot. Right-drag to look around. Scroll to zoom. Double-click to aim.</p><button class="secondary" data-id="resetCam">Reset to preset</button>'
  $('travel').oninput = (e) => {
    lens.speed = (3.7 * e.target.value) / 100
    $('travelVal').textContent = e.target.value + '%'
  }
  $('travel').onchange = (e) => e.target.blur()
  $('views').value = lens.active ? -1 : s.camera
  $('views').onchange = (e) => {
    let n = +e.target.value
    if (n < 0) lens.take()
    else {
      s.camera = n
      E.reset()
      hostLabel()
    }
    e.target.blur()
  }
  $('zoom').onchange = (e) => e.target.blur()
  $('zoom').oninput = (e) => lens.fov(+e.target.value)
  for (const b of drawer.querySelectorAll('[data-move]')) {
    const k = ['e', 'w', 'z', 'a', 's', 'd', 'q', 'level', 'x'][+b.dataset.move]
    b.onpointerdown = (e) => {
      e.preventDefault()
      if (k === 'level') {
        lens.take()
        lens.cam.lookAt(
          lens.cam.position.clone().add(lens.cam.getWorldDirection(lens.cam.position.clone())),
        )
        return
      }
      b.setPointerCapture(e.pointerId)
      lens.key({ key: k })
    }
    b.onlostpointercapture = () => window.dispatchEvent(new KeyboardEvent('keyup', { key: k }))
  }
}
const tabColor = ['#ff8537', '#ff3c9a', '#ffe589', '#09dfff', '#c537ff', '#42f0d7', '#5e85ff']
const palettes = [0, 1, 2, 3, 3, 2, 3, 4, 0, 2, 4, 0, 1, 0, 3, 4]
const live = liveDesk({
  drawer,
  heading,
  getMeter: () => (relay.active ? relay.meter : duel.active ? duel.meter : analyser),
  relayVotes: (id, counts) => relay.receive(id, counts),
  volume,
  sparks: jets,
  confetti: () => actions.confetti(),
  isYouTube: () => yt.active,
  stopCapture: (target) => record.stopIfUsing(target),
})
const record = recorder(
  () => live.canvas || stage,
  () => {
    prepareAnalysis()
    audioCtx.resume()
    return analyser
  },
  notify,
)
let previousCamera = 0
const relay = micRelay({
  record,
  icon,
  notify,
  closePanel: close,
  volume: () => (s.muted || live.hold ? 0 : s.volume),
  fx(big) {
    jets()
    if (big) confetti = performance.now() / 1000
  },
})
function leaveRelay() {
  if (!relay.active) return
  relay.quit()
  s.camera = previousCamera
  hostLabel()
  mode(false)
}
function enterRelay() {
  if (relay.active) return
  if (duel.active) duel.quit()
  record.stop()
  p.pause()
  close()
  if (document.body.classList.contains('clean')) clean()
  previousCamera = s.camera
  if (!E.host.active && s.camera === 0) {
    s.camera = 5
    hostLabel()
  }
  relay.setup()
  mode(true)
}
const duel = battle({
  record,
  icon,
  volume: () => (s.muted || live.hold ? 0 : s.volume),
  stop() {
    record.stop()
    p.pause()
    close()
    mode(true)
    E.reset()
  },
  restore() {
    mode(false)
  },
  notify,
  fx(winner) {
    jets()
    if (winner) confetti = performance.now() / 1000
  },
})
function notify(text) {
  clearTimeout(toastTimeout)
  $('toast').textContent = text
  $('toast').classList.add('visible')
  toastTimeout = setTimeout(() => $('toast').classList.remove('visible'), 2300)
}
function mode(on) {
  if (on) {
    cheerSource?.stop()
    if (yt.active) {
      yt.stop()
      choose(s.artist)
    }
  }
  $('battleCam').hidden = !on
  $('hud').hidden = on
  const selected = on ? (relay.active ? 'relay' : 'versus') : 'show'
  for (const k of ['show', 'versus', 'relay']) {
    btn(k).classList.toggle('active', k === selected)
    btn(k).setAttribute('aria-pressed', k === selected)
  }
}
function clock(n) {
  return Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0')
}
function label(button, what) {
  btn(button).setAttribute('aria-label', what)
  btn(button).title = what
}
function source(b64) {
  if (!audio.has(b64))
    audio.set(
      b64,
      URL.createObjectURL(
        new Blob([Uint8Array.from(atob(b64.split(',')[1]), (a) => a.charCodeAt(0))], {
          type: 'audio/mpeg',
        }),
      ),
    )
  return audio.get(b64)
}
function volume() {
  const v = s.muted || live.hold ? 0 : s.volume
  p.volume = v
  yt.volume(v)
  duel.mute(v)
  relay.mute(v)
  if (cheerGain) cheerGain.gain.value = v * 0.32
  btn('sound').innerHTML = icon(v ? 'Volume2' : 'VolumeX')
  label('sound', v ? 'Mute (M)' : 'Unmute (M)')
}
function cover() {
  const g = $('cover').getContext('2d'),
    a = s.track >= 0 ? s.track : s.artist
  if (s.custom?.style != null) {
    const i = s.custom.style
    const hue = accents[i]
    const shade = g.createRadialGradient(96, 96, 8, 96, 96, 140)
    shade.addColorStop(0, hue + '70')
    shade.addColorStop(1, '#08080a')
    g.fillStyle = '#0a0a0f'
    g.fillRect(0, 0, 192, 192)
    g.fillStyle = shade
    g.fillRect(0, 0, 192, 192)
    g.save()
    g.translate(96, 96)
    g.strokeStyle = hue
    g.lineWidth = 3.3
    for (let j = 0; j < 11; j++) {
      const r = 37 + j * 10
      g.globalAlpha = 0.94 - j * 0.059
      g.beginPath()
      if (i === 0) g.arc(0, 0, r, 0, 2 * PI)
      if (i === 1)
        for (let h = 0; h <= 10; h++) {
          const d = (h * PI) / 5 - PI / 2,
            r0 = h % 2 ? r * 0.5 : r
          g.lineTo(r0 * Math.cos(d), r0 * sin(d))
        }
      if (i === 2) {
        g.moveTo(0, 110)
        g.lineTo((j - 5) * 34, -100)
      }
      if (i === 3) {
        g.moveTo(r - 109, -110)
        g.lineTo(r - 163, 12)
        g.lineTo(r - 113, -13)
        g.lineTo(r - 177, 110)
      }
      if (i === 4)
        for (let n = 0; n < 4; n++) {
          const start = (PI / 2) * n + j * 0.25
          g.moveTo(r * Math.cos(start), r * sin(start))
          g.arc(0, 0, r, start, start + 1.19)
        }
      if (i === 5) {
        g.strokeStyle = j % 2 ? '#ff5687' : hue
        g.moveTo(0, -r)
        g.lineTo(r, 0)
        g.lineTo(0, r)
        g.lineTo(-r, 0)
        g.closePath()
      }
      g.stroke()
    }
    g.globalAlpha = 1
    g.rotate(-0.128)
    g.fillStyle = '#0b0b0e'
    g.fillRect(-97, -29, 194, 58)
    g.fillStyle = '#fff'
    g.textAlign = 'center'
    g.font = '42px Anton'
    g.fillText(tracks[i].toUpperCase(), 0, 18, 180)
    g.restore()
    return
  }
  const img = art[a],
    y = img.height * 0.075
  g.drawImage(img, img.width * 0.146, y, img.width * 0.708, img.height - 2 * y, 0, 0, 192, 192)
}
const art = [...MEDIA.posters, ...MEDIA.portraits.slice(4)].map((url) => {
  const el = new Image()
  el.src = url
  return el
})
function describe() {
  $('track').textContent = yt.active
    ? yt.title
    : s.custom
      ? s.custom.file.name.replace(/\.[^.]*$/, '')
      : roster[s.track].track
  $('by').innerHTML = roster[s.artist].name + ' <b>·</b> ' + s.bpm + ' BPM'
  $('length').textContent = clock(duration())
  if (art[0].naturalWidth) cover()
  seekStamp = ''
}
function duration() {
  return yt.active
    ? yt.duration
    : Number.isFinite(p.duration)
      ? p.duration
      : s.custom
        ? 0
        : 5760 / roster[s.track].bpm
}
function drawSeek() {
  const wave = $('wave'),
    durationSec = duration(),
    frac = durationSec ? now() / durationSec : 0
  const width = wave.clientWidth,
    height = wave.clientHeight
  const stamp = [width, height, Math.round(frac * width), Math.floor(now()), hover].join('-')
  if (stamp === seekStamp) return
  seekStamp = stamp
  $('now').textContent = clock(now())
  $('length').textContent = clock(durationSec)
  $('scrub').value = frac * 1000
  $('scrub').setAttribute('aria-valuetext', clock(now()) + ' of ' + clock(durationSec))
  wave.width = width * 2
  wave.height = height * 2
  const g = wave.getContext('2d')
  g.scale(2, 2)
  const bars = Math.floor(width / 4),
    meter = s.custom ? s.custom.meter : MEDIA.meter[s.track].wave
  for (let i = 0; i < bars; i++) {
    const u = i / bars,
      x = i * 4,
      h = meter ? max(3, (meter[Math.floor(u * meter.length)] / 255) ** 1.95 * height * 0.91) : 4
    g.fillStyle = u < frac ? '#ffb135' : u < hover ? '#cfcedb' : '#777682'
    g.beginPath()
    g.roundRect(x, (height - h) / 2, 2.35, h, 1.16)
    g.fill()
  }
  g.fillStyle = '#ffb135'
  g.fillRect(max(0, frac * width - 1), 2, 2.2, height - 4)
}
function playing() {
  const paused = yt.active ? yt.paused : p.paused
  btn('play').innerHTML = icon(paused ? 'Play' : 'Pause')
  label('play', paused ? 'Play' : 'Pause')
  btn('play').title = (paused ? 'Play' : 'Pause') + ' (Space)'
}
function showSet(g, withMusic) {
  if (duel.active) duel.quit()
  if (withMusic) {
    p.pause()
    yt.stop()
    lab.reset()
    if (s.custom?.url) URL.revokeObjectURL(s.custom.url)
    s.track = -1
    s.custom = { file: { name: tracks[g] }, style: g, meter: MEDIA.setMeter[g] }
    p.src = source(MEDIA.sets[g])
    s.bpm = tempos[g]
    s.started = false
    s.screen = 3
    s.look = [0, 1, 2, 0, 3, 5][g]
    s.formation = [2, 6, 3, 1, 8, 9][g]
    s.match = 2
    s.mode = 4
    s.rate = 1
    frozen = voice = 0
    describe()
  }
  s.dance = 0
  s.set = g
  if (g === 5) {
    s.mode = 4
    s.formation = 9
    if (withMusic && s.camera === 0 && !E.host.active) {
      s.camera = 11
      hostLabel()
    }
  }
  s.anchor = withMusic ? 0 : Math.floor(Math.max(0, ((now() - s.offset) * s.bpm) / 60))
  if (withMusic || paused()) play()
  notify(
    (g === 5 ? 'Crew · 36 moves' : genres[g] + ' · 20 moves') +
      (withMusic ? ' · ' + tracks[g] : ' · current audio'),
  )
}
function choose(i, autoplay = false) {
  lab.reset()
  yt.stop()
  if (s.custom?.url) URL.revokeObjectURL(s.custom.url)
  s.custom = null
  s.track = (i + 4) % 4
  if (!s.pin) s.artist = s.track
  s.bpm = roster[s.track].bpm
  s.look = palettes[s.artist]
  p.src = source(MEDIA.audio[s.track])
  playing()
  s.started = false
  frozen = 0
  voice = 0
  describe()
  close()
  if (autoplay) play()
}
function play() {
  if (duel.active || relay.active) return
  if (yt.active) {
    yt.play()
    return
  }
  prepareAnalysis()
  if (audioCtx.state === 'suspended') audioCtx.resume()
  p.play().catch((err) => {
    if (err.name !== 'AbortError') notify('This file could not play. Try an MP4, WebM or MP3.')
  })
}
function toggle() {
  if (paused()) play()
  else if (yt.active) yt.pause()
  else p.pause()
}
function prepareAnalysis() {
  if (audioCtx) return
  audioCtx = new AudioContext()
  analyser = audioCtx.createAnalyser()
  const input = audioCtx.createMediaElementSource(p)
  analyser.fftSize = 512
  bin = new Uint8Array(analyser.frequencyBinCount)
  input.connect(analyser)
  analyser.connect(audioCtx.destination)
  cheerGain = audioCtx.createGain()
  cheerGain.connect(analyser)
  audioCtx
    .decodeAudioData(Uint8Array.from(atob(MEDIA.crowd.split(',')[1]), (a) => a.charCodeAt(0)).buffer)
    .then((z) => {
      sample = z
    })
}
async function load(file) {
  leaveRelay()
  if (!file) return
  if (duel.active) duel.quit()
  close()
  p.pause()
  prepareAnalysis()
  audioCtx.resume()
  yt.stop()
  if (s.custom?.url) URL.revokeObjectURL(s.custom.url)
  const local = { file, url: URL.createObjectURL(file), meter: null }
  s.started = false
  s.track = -1
  lab.reset()
  s.custom = local
  p.src = local.url
  frozen = 0
  describe()
  play()
  notify('Set the tempo in Show controls to match your track.')
  if (file.size < 42000000 && !file.type.startsWith('video')) {
    try {
      const ctx = new OfflineAudioContext(1, 1, 12000)
      const decoded = await ctx.decodeAudioData(await file.arrayBuffer())
      const wave = decoded.getChannelData(0),
        n = 240,
        d = wave.length / n
      local.meter = Array.from({ length: n }, (_, i) => {
        let v = 0
        for (let j = Math.floor(d * i); j < d * (i + 1); j += 8) v = max(v, Math.abs(wave[j]))
        return min(255, v * 248)
      })
      seekStamp = ''
    } catch {}
  }
}
p.addEventListener('play', () => {
  s.started = true
  playing()
})
p.addEventListener('pause', playing)
p.addEventListener('loadedmetadata', describe)
p.addEventListener('ended', () => {
  if (record.active) {
    record.stop()
    playing()
    return
  }
  if (!s.custom && !duel.active && !relay.active) choose(s.track + 1, true)
  else playing()
})
p.addEventListener('error', () => {
  if (yt.active) return
  if (!s.custom) {
    notify('Could not load the song.')
    return
  }
  choose(s.artist)
  notify('Can’t play this format. Try H.264 MP4, WebM, MP3 or WAV.')
})
$('file').onchange = (e) => {
  load(e.target.files[0])
  e.target.value = ''
}
document.addEventListener('dragover', (e) => e.preventDefault())
document.addEventListener('drop', (e) => {
  e.preventDefault()
  load(e.dataTransfer.files[0])
})
$('scrub').oninput = (e) => {
  if (yt.active || p.readyState) {
    s.started = true
    seek((duration() * e.target.value) / 1000)
  }
}
$('scrub').onpointermove = (e) => {
  hover = e.offsetX / e.target.clientWidth
}
$('scrub').onpointerleave = () => {
  hover = -1
}
function close() {
  pop.hidden = drawer.hidden = true
  menu = ''
}
function toggleMenu(name) {
  if (duel.active) duel.dismiss()
  if (menu === name) {
    close()
    return
  }
  close()
  menu = name
  showMenu()
}
function heading(text) {
  return (
    '<div class="row between"><h2>' +
    text +
    '</h2><button data-id="close" aria-label="Close">' +
    icon('X') +
    '</button></div>'
  )
}
function sub(text) {
  return '<div class="subhead">' + text + '</div>'
}
function choice(action, i, label, selected, cls = 'opt') {
  return (
    '<button class="' +
    cls +
    (selected ? ' selected' : '') +
    '" data-id="' +
    action +
    '" data-number="' +
    i +
    '" aria-pressed="' +
    selected +
    '">' +
    label +
    (selected && cls !== 'opt' ? icon('Check') : '') +
    '</button>'
  )
}
function select(label, key, entries) {
  return (
    sub(label) +
    '<select aria-label="' +
    label +
    '" id="' +
    key +
    '">' +
    entries
      .map(
        (n, i) =>
          '<option value="' + i + '" ' + (s[key] === i ? 'selected' : '') + '>' + n + '</option>',
      )
      .join('') +
    '</select>'
  )
}
function range(label, key, lo, hi, val, step, units) {
  return (
    '<div class="subhead row between"><label for="' +
    key +
    '">' +
    label +
    '</label><span id="' +
    key +
    'Val">' +
    Math.round(val) +
    units +
    '</span></div><input id="' +
    key +
    '" type="range" min="' +
    lo +
    '" max="' +
    hi +
    '" step="' +
    step +
    '" value="' +
    val +
    '">'
  )
}
function trigger(kind) {
  const at = performance.now() / 1000
  if (kind === 'fire') {
    flameAt = at
    iceAt = -10
  } else if (kind === 'ice') {
    iceAt = at
    flameAt = -10
  } else if (kind === 'blackout') flameAt = iceAt = burst = confetti = -10
}
function cueShow(time, t, pass, bout, preview) {
  const playing = pass
    ? pass.part === 'verse' && !pass.paused
    : bout
      ? bout.status === 'running' && !bout.paused
      : !paused() && !preview
  if (!playing) return
  const song = pass ? 'r' + pass.session : bout ? 'b' + bout.match : 's' + s.track
  const beat = pass ? t - 8 : t
  if (previousShow !== song || beat < previousBeat - 0.1) previousBeat = -1
  const bar = Math.floor(beat / 16)
  if (
    s.automation &&
    bar >= 0 &&
    Math.floor(previousBeat / 16) !== bar &&
    beat - bar * 16 < 0.85 &&
    time - Math.max(flameAt, iceAt) > 3.5
  ) {
    trigger(s.automation === 2 || bar % 2 ? 'ice' : 'fire')
  }
  previousBeat = beat
  previousShow = song
}
function showMenu() {
  let last = drawer.scrollTop
  drawer.className = ''
  if (menu === 'live') {
    live.paint()
    return
  }
  if (menu === 'cast') {
    closet.paint()
    drawer.scrollTop = last
    return
  }
  if (menu === 'studio') {
    lab.paint()
    return
  }
  if (menu === 'host') {
    drawer.hidden = false
    hostPanel()
    return
  }
  if (menu === 'youtube') {
    drawer.hidden = false
    drawer.innerHTML =
      heading('YouTube on stage') +
      '<p>Paste a video link to play it on the rear screen. Its audio replaces the current track.</p>' +
      '<form id="ytForm"><label for="ytLink">Video link</label><input id="ytLink" autocomplete="off" spellcheck="false" placeholder="youtube.com/watch?v=…" required aria-describedby="ytError"><p id="ytError" role="alert"></p><button class="primary" type="submit">Play on stage</button></form>' +
      '<div id="ytOptions" class="grid" hidden><a id="ytWatch" class="secondary" target="_blank" rel="noopener">Open on YouTube ↗</a><button class="secondary" data-id="load">Use local file</button></div>' +
      (yt.active ? '<button class="secondary" data-id="unload">Return to built-in music</button>' : '') +
      '<p>Crew director, Director and One take keep the full video wall in view. Set the tempo in Show controls. Recording is available for local and built-in tracks.</p>'
    $('ytLink').value = ytInput
    youtubeError(ytReason)
    $('ytLink').oninput = () => youtubeError('')
    $('ytForm').onsubmit = (e) => {
      e.preventDefault()
      playYoutube()
    }
    $('ytLink').focus()
    $('ytLink').select()
    return
  }
  if (menu === 'camera' || menu === 'songs') {
    const camera = menu === 'camera'
    pop.hidden = false
    pop.className = camera ? 'cams' : ''
    pop.innerHTML = camera
      ? sub('Camera') +
        cameras.map((n, i) => choice('angle', i, n, i === s.camera, '')).join('') +
        '<div class="line"></div><button data-id="resetCam">Reset view' +
        icon('RotateCcw') +
        '</button>'
      : sub('Setlist') +
        roster
          .slice(0, 4)
          .map((n, i) =>
            choice(
              'song',
              i,
              '<span class="row"><span class="dot" style="background:' +
                tabColor[i] +
                '"></span><span><strong>' +
                n.track +
                '</strong><small>' +
                n.name +
                ' · ' +
                n.bpm +
                ' BPM</small></span></span>',
              i === s.track,
              '',
            ),
          )
          .join('') +
        sub('Dance shows') +
        tracks
          .map((title, i) =>
            choice(
              'setTrack',
              i,
              '<span class="row"><span class="dot" style="background:' +
                accents[i] +
                '"></span><span><strong>' +
                title +
                '</strong><small>' +
                (genres[i] ? genres[i] + ' · 20 moves' : 'Crew · 36 moves') +
                ' · ' +
                tempos[i] +
                ' BPM</small></span></span>',
              s.custom?.style === i,
              '',
            ),
          )
          .join('') +
        '<button data-id="load" class="row">' +
        icon('Upload') +
        'Load media</button>'
    return
  }
  drawer.hidden = false
  if (menu === 'effects') {
    drawer.innerHTML =
      heading('Stage effects') +
      sub('Live cues') +
      '<div class="cueGrid">' +
      [
        ['fire', 'Flame', 'Flame jets', 'Y'],
        ['ice', 'Wind', 'CO₂ jets', 'N'],
        ['pyro', 'Sparkles', 'Sparks', 'J'],
        ['confetti', 'PartyPopper', 'Confetti', 'K'],
      ]
        .map(
          ([id, sym, label, key]) =>
            '<button data-id="' +
            id +
            '">' +
            icon(sym) +
            '<b>' +
            label +
            '</b><kbd>' +
            key +
            '</kbd></button>',
        )
        .join('') +
      '</div><button data-id="blackout" class="secondary">Clear bursts</button>' +
      select('Automatic cues', 'automation', [
        'Manual only',
        'Alternate every 16 beats',
        'CO₂ every 16 beats',
      ]) +
      select('LED floor', 'deck', ['Classic mirror', 'Pulse tiles', 'Orbit', 'Runway']) +
      '<label class="ringlight"><input id="marquees" type="checkbox" ' +
      (s.marquees ? 'checked' : '') +
      '>Animated stage lights and meters</label>' +
      range('Laser fans', 'lasers', 0, 100, s.lasers * 100, 1, '%') +
      range('Stage haze and CO₂', 'smoke', 0, 150, s.smoke * 100, 5, '%') +
      '<p>Use these shortcuts in Showcase, Battle or Mic Relay. Press I to open or close this panel.</p>'
    for (const k of ['deck', 'automation']) $(k).onchange = (e) => (s[k] = +e.target.value)
    $('marquees').onchange = (e) => (s.marquees = e.target.checked)
    for (const k of ['lasers', 'smoke'])
      $(k).oninput = (e) => {
        s[k] = e.target.value / 100
        $(k + 'Val').textContent = e.target.value + '%'
      }
    drawer.scrollTop = last
    return
  }
  if (menu === 'custom') {
    drawer.innerHTML =
      heading('Show controls') +
      '<button class="openArtists" data-id="cast">' +
      icon('Shirt') +
      ' Artists & outfits</button>' +
      sub('Lead artist') +
      '<div class="grid">' +
      roster
        .map((d, i) =>
          choice(
            'artist',
            i,
            '<span class="dot" style="--c:#' +
              d.accent.toString(16).padStart(6, '0') +
              '"></span>' +
              d.name,
            i === s.artist,
          ),
        )
        .join('') +
      '</div>' +
      (s.custom ? range('Tempo', 'tempo', 55, 200, s.bpm, 1, ' BPM') : '') +
      select('Choreography', 'dance', dances) +
      select('Formation', 'formation', formations) +
      select('Crew timing', 'mode', rhythms) +
      (!yt.active && (!s.custom || !p.videoWidth)
        ? select('Video wall', 'screen', ['Music video', 'Live camera', 'Artist graphic', 'Dance cues'])
        : '') +
      '<label class="ringlight"><input type="checkbox" id="ringlight" ' +
      (s.rings ? 'checked' : '') +
      '>Light the dancers’ floor rings</label>' +
      sub('Lighting · ' + looks[s.look]) +
      '<div class="row swatches">' +
      looks
        .map(
          (n, i) =>
            '<button class="swatch ' +
            (i === s.look ? 'selected' : '') +
            '" style="--c:' +
            tabColor[i] +
            ';--b:' +
            ['#eb2507', '#9525ec', '#ff7b0a', '#155cff', '#4235ed', '#fc286f', '#ff990a'][i] +
            '" aria-label="' +
            n +
            '" title="' +
            n +
            '" data-id="look" data-number="' +
            i +
            '"></button>',
        )
        .join('') +
      '</div>' +
      range('Laser fans', 'lasers', 0, 100, s.lasers * 100, 1, '%') +
      range('Stage haze', 'smoke', 0, 150, 100 * s.smoke, 5, '%') +
      '<div class="line"></div><button class="primary" data-id="record">' +
      icon('Video') +
      (yt.active
        ? 'Recording unavailable for YouTube'
        : record.active
          ? 'Stop &amp; save'
          : 'Record show') +
      '</button><button class="secondary" data-id="clean">' +
      icon('EyeOff') +
      'Hide interface</button><button class="secondary" data-id="defaults">' +
      icon('RotateCcw') +
      'Reset show controls</button>'
    $('dance').onchange = (e) => {
      lab.select(+e.target.value)
      s.started = true
    }
    $('ringlight').onchange = (e) => (s.rings = e.target.checked)
    $('mode').onchange = (e) => (s.mode = +e.target.value)
    $('formation').onchange = (e) => (s.formation = +e.target.value)
    if ($('screen')) $('screen').onchange = (e) => (s.screen = +e.target.value)
    $('lasers').oninput = (e) => {
      s.lasers = e.target.value / 100
      $('lasersVal').textContent = e.target.value + '%'
    }
    $('smoke').oninput = (e) => {
      s.smoke = e.target.value / 100
      $('smokeVal').textContent = e.target.value + '%'
    }
    if ($('tempo'))
      $('tempo').oninput = (e) => {
        s.bpm = +e.target.value
        $('tempoVal').textContent = s.bpm + ' BPM'
        describe()
      }
  } else {
    drawer.innerHTML =
      heading('Settings') +
      range('Volume', 'volume', 0, 100, s.muted ? 0 : s.volume * 100, 1, '%') +
      select('Graphics quality', 'quality', ['Performance', 'Balanced', 'High']) +
      '<div class="line"></div>' +
      sub('Shortcuts') +
      '<div class="hints">' +
      [
        ['Play / pause or hit beat', 'Space'],
        ['Change camera', 'C'],
        ['Orbit / zoom', 'Drag / scroll'],
        ['Host camera', 'G'],
        ['TikTok LIVE output', 'L'],
        ['Mic Relay', 'T'],
        ['Reset camera', 'Home'],
        ['Show controls', 'O'],
        ['Artists & outfits', 'V'],
        ['Dance studio', 'B'],
        ['Change move', '[ / ]'],
        ['Confetti', 'K'],
        ['Stage effects', 'I'],
        ['Flame jets', 'Y'],
        ['CO₂ jets', 'N'],
        ['Spark jets', 'J'],
        ['Record / save', 'R'],
        ['Mute', 'M'],
        ['Full screen', 'F'],
        ['Hide interface', 'H'],
        ['Back to showcase', 'Esc'],
      ]
        .map(([a, b]) => '<div class="row between">' + a + '<kbd>' + b + '</kbd></div>')
        .join('') +
      '</div><div class="line"></div><p>Play a local video or paste a YouTube link in Showcase. Set the tempo in Show controls to sync the dancers.</p>'
    $('volume').oninput = (e) => {
      s.volume = e.target.value / 100
      s.muted = false
      volume()
      $('volumeVal').textContent = e.target.value + '%'
    }
    $('quality').onchange = (e) => {
      s.quality = +e.target.value
      E.resize(s.quality)
    }
  }
  drawer.scrollTop = last
}
function camera(i) {
  s.camera = i
  E.reset()
  $('camName').textContent = cameras[i]
  close()
}
function jets() {
  burst = performance.now() / 1000
  if (duel.active || !s.volume || s.muted || live.hold) return
  if (relay.active) {
    relay.cheer()
    return
  }
  prepareAnalysis()
  audioCtx.resume()
  if (!sample) {
    audioCtx
      .decodeAudioData(Uint8Array.from(atob(MEDIA.crowd.split(',')[1]), (a) => a.charCodeAt(0)).buffer)
      .then((z) => {
        sample = z
        jets()
      })
    return
  }
  if (cheerSource) cheerSource.stop()
  const node = audioCtx.createBufferSource()
  node.buffer = sample
  cheerSource = node
  cheerGain.gain.value = s.volume * 0.32
  node.connect(cheerGain)
  node.start()
}
async function full() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    notify('Use your browser’s full-screen shortcut.')
  }
}
document.addEventListener('fullscreenchange', () => {
  let active = !!document.fullscreenElement
  btn('fullscreen').innerHTML = icon(active ? 'Minimize' : 'Maximize')
  label('fullscreen', active ? 'Exit full screen' : 'Full screen (F)')
})
function reveal() {
  if ($('restore').hidden) return
  clearTimeout(cleanTimeout)
  $('restore').classList.add('reveal')
  cleanTimeout = setTimeout(() => $('restore').classList.remove('reveal'), 1700)
}
function clean() {
  if (duel.active) return
  close()
  const active = document.body.classList.toggle('clean')
  $('restore').hidden = !active
  reveal()
}
document.addEventListener('pointermove', reveal)
const actions = {
  ...closet.actions,
  live: () => toggleMenu('live'),
  cast: () => {
    closet.reset()
    toggleMenu('cast')
    if (menu === 'cast') drawer.scrollTop = 0
  },
  studio: () => toggleMenu('studio'),
  effects: () => toggleMenu('effects'),
  fire: () => trigger('fire'),
  ice: () => trigger('ice'),
  blackout: () => trigger('blackout'),
  confetti: () => {
    confetti = performance.now() / 1000
  },
  youtube: () => {
    ytReason = ''
    toggleMenu('youtube')
  },
  unload: () => choose(s.artist),
  host: () => toggleMenu('host'),
  mode: (i) => {
    E.host.mode = ['orbit', 'fly', 'pan', 'dolly'][i]
    hostPanel()
  },
  save: (i) => {
    E.host.save(i)
    if (menu === 'host') hostPanel()
    notify('Shot ' + (i + 1) + ' saved')
  },
  recall: (i) => {
    if (E.host.recall(i) && menu === 'host') hostPanel()
  },
  play: toggle,
  prev: () => choose((s.custom ? s.artist : s.track) - 1, !paused()),
  next: () => choose((s.custom ? s.artist : s.track) + 1, !paused()),
  song: (i) => choose(i, true),
  setTrack: (i) => {
    close()
    lab.browse(i)
    showSet(i, true)
  },
  load: () => {
    close()
    $('file').click()
  },
  repeat: () => {
    p.loop = !p.loop
    yt.loop(p.loop)
    btn('repeat').setAttribute('aria-pressed', p.loop)
    notify(p.loop ? 'Loop on' : 'Loop off')
  },
  camera: () => toggleMenu('camera'),
  angle: camera,
  resetCam: () => {
    E.reset()
    close()
  },
  settings: () => toggleMenu('settings'),
  custom: () => toggleMenu('custom'),
  songs: () => toggleMenu('songs'),
  look: (i) => {
    s.look = i
    showMenu()
  },
  artist: (i) => {
    s.artist = i
    describe()
    showMenu()
  },
  defaults: () => {
    s.look = palettes[s.track < 0 ? s.artist : s.track]
    s.screen = s.dance = 0
    s.formation = 9
    s.mode = 4
    s.match = 1
    s.rate = 1
    lab.reset()
    s.deck = 1
    s.automation = 1
    s.marquees = true
    s.smoke = 0.85
    s.lasers = 0.52
    s.rings = true
    s.pin = false
    s.artist = s.track < 0 ? 0 : s.track
    s.bpm = tempos[s.custom?.style] ?? roster[s.artist].bpm
    E.reset()
    describe()
    showMenu()
  },
  record: () => {
    if (yt.active) {
      notify('YouTube cannot be captured. Choose a local file to record.')
      return
    }
    if (menu !== 'live') close()
    if (record.active) record.stop()
    else if (record.start(roster[s.artist].name)) play()
  },
  stop: () => record.stop(),
  clean,
  restore: clean,
  pyro: jets,
  fullscreen: full,
  close,
  sound: () => {
    if (!s.volume) {
      s.volume = 0.76
      s.muted = false
    } else s.muted = !s.muted
    volume()
    if (menu === 'settings') showMenu()
  },
  relay: enterRelay,
  versus: () => {
    leaveRelay()
    if (!duel.active) duel.setup(s.artist)
  },
  show: () => {
    leaveRelay()
    if (duel.active) duel.quit()
    close()
  },
  fight: () => duel.fight(s.muted || live.hold ? 0 : s.volume),
  change: () => duel.setup(s.artist),
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-id]')
  if (!b) return
  const key = b.dataset.id
  if (
    menu &&
    !b.closest('aside') &&
    menu !== key &&
    !(
      menu === 'live' &&
      ['play', 'pyro', 'confetti', 'sound', 'repeat', 'next', 'prev', 'stop'].includes(key)
    ) &&
    !(menu === 'effects' && ['play', 'pyro', 'confetti', 'sound', 'repeat', 'stop'].includes(key)) &&
    !(menu === 'studio' && ['play', 'pyro', 'confetti', 'sound', 'repeat'].includes(key))
  )
    close()
  actions[key]?.(Number(b.dataset.number))
  if (e.detail > 0) b.blur()
})
stage.addEventListener('pointerdown', () => {
  if (menu !== 'host' && menu !== 'live') close()
  reveal()
  document.activeElement?.blur()
})
document.addEventListener('change', (e) => {
  if (e.target.matches?.('input[type=range],input[type=color],input[type=checkbox],select'))
    e.target.blur()
})
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey) return
  const k = e.key.toLowerCase()
  if (k === 'escape') {
    if (menu) close()
    else if (relay.active) leaveRelay()
    else if (duel.active) {
      if (!duel.dismiss()) duel.quit()
    } else if (!$('restore').hidden) clean()
    else E.reset()
    return
  }
  if (
    e.target.matches?.('select,input') &&
    !(duel.running && [' ', 'f', 'j', 'p'].includes(k)) &&
    !(e.target === $('scrub') && k === ' ')
  )
    return
  if (k === 't' && !e.repeat && !duel.active) {
    enterRelay()
    return
  }
  if (relay.active && (k === 'p' || k === ' ')) {
    if (k === ' ' && e.target.matches?.('button')) return
    e.preventDefault()
    if (!e.repeat) relay.pause()
    return
  }
  if (duel.running && ['f', 'j', 'p'].includes(k)) {
    e.preventDefault()
    if (!e.repeat) {
      if (k === 'p') duel.pause()
      else duel.hit(k === 'f' ? 0 : 1)
    }
    return
  }
  if (k === ' ') {
    if (e.target.matches?.('button') && !duel.running) return
    e.preventDefault()
    if (!e.repeat) {
      if (duel.running) duel.hit()
      else if (!duel.active) toggle()
    }
    return
  }
  if (!e.repeat && ['i', 'y', 'n'].includes(k)) {
    if (k === 'i') actions.effects()
    else trigger(k === 'y' ? 'fire' : 'ice')
    return
  }
  if (k === 'l' && !e.repeat) {
    actions.live()
    return
  }
  if (k === 'g' && !e.repeat) {
    actions.host()
    return
  }
  if (/^Digit[1234]$/.test(e.code) && !e.repeat) {
    const i = Number(e.code.slice(-1)) - 1
    if (e.shiftKey) actions.save(i)
    else actions.recall(i)
    return
  }
  if (E?.host.key(e)) {
    e.preventDefault()
    return
  }
  if (e.repeat) return
  if (k === 'r' && !duel.active && !relay.active) actions.record()
  if (k === 'm') actions.sound()
  if (k === 'f') full()
  if (k === 'j') jets()
  if (k === 'k') actions.confetti()
  if (duel.active || relay.active) return
  if (k === 'v') actions.cast()
  if (k === 'b') actions.studio()
  if (k === '[' || k === ']') lab.cycle(k === '[' ? -1 : 1)
  if (k === 'h') clean()
  if (k === 'c') camera((s.camera + 1) % cameras.length)
  if (k === 'o') actions.custom()
  if (k === 'arrowright' || k === 'arrowleft')
    seek(max(0, min(duration(), now() + (k === 'arrowright' ? 5 : -5))))
})
// 60 Hz analysis of each isolated vocal. Sample against playback time, including after seeks.
function readMouth(row, seconds) {
  const x = Math.max(0, seconds * 60),
    n = Math.floor(x),
    f = x - n
  return [0, 1, 2].map((j) => ((row[3 * n + j] || 0) * (1 - f) + (row[3 * n + j + 3] || 0) * f) / 255)
}
const relayBins = new Uint8Array(256)
let drive = 0.4,
  air = 0.24
function render(ms) {
  const time = ms / 1000,
    dt = Math.min(0.11, time - lastTime)
  lastTime = time
  if (!paused()) frozen = time
  let t = (now() * s.bpm) / 60,
    artist = s.artist,
    preview = !s.started,
    look = s.look,
    camera = s.camera,
    video = null,
    speech = null,
    bout = null
  const pass = relay.frame(live.connected)
  if (pass) {
    t = pass.beat
    artist = pass.current
    preview = pass.part === 'setup'
    look = [5, 6, 1, 3, 0, 4, 2][(pass.index + (pass.lap ?? 1) - 1) % 7]
    if (pass.part === 'intro' || pass.part === 'outro') {
      const call = pass.part === 'intro' ? (pass.phase < 5.25 ? 'intro' : 'drop') : 'rush'
      const offset = call === 'intro' ? 0.15 : call === 'drop' ? 5.25 : 0.29
      const pos = (pass.phase - offset) * 0.625
      pass.hostMouth = pos < 0 ? [0, 0, 0] : readMouth(MEDIA.calls[call].mouth, pos)
    }
    speech =
      pass.part === 'verse' && !pass.dancer
        ? readMouth(MEDIA.mouths.verses[artist], pass.phase * 0.625)
        : [0, 0, 0]
    voice = speech[0]
    energy = 0.42 + 0.4 * voice
  } else if (duel.active) {
    const frame = (bout = duel.frame())
    artist = frame.artist
    t = frame.t
    preview = frame.preview
    energy = frame.energy
    look = palettes[artist]
    camera = s.camera
    const line = Math.floor(t / 8) * 4 + (t % 4)
    speech = preview ? [0, 0, 0] : readMouth(MEDIA.mouths.verses[artist], line * 0.625)
    voice = speech[0]
  } else {
    if (yt.active) {
      energy = 0.51
      voice = 0.48 + 0.37 * sin(t * PI * 2.4)
    } else if (s.custom) {
      if (p.videoWidth && p.readyState >= 2) video = p
      analyser.getByteFrequencyData(bin)
      let v = 0
      for (let i = 5; i < 57; i++) v += bin[i]
      energy = bin[1] / 255
      voice = Math.min(1, v / 6500) * (0.42 + 0.58 * Math.abs(sin(t * PI * 2.47)))
    } else {
      if (!preview) speech = readMouth(MEDIA.mouths.songs[s.track], p.currentTime)
      const env = MEDIA.meter[s.track].voice
      const q = p.currentTime * 30,
        j = Math.floor(q)
      voice = preview ? 0.29 : ((env[j] || 0) * (1 - q + j) + (env[j + 1] || 0) * (q - j)) / 255
      energy = 0.32 + voice * 0.52
    }
    drawSeek()
  }
  if (!pass && !duel.active && s.custom) t = Math.max(0, t - (s.offset * s.bpm) / 60)
  const plan = pass ? relayPlan(pass) : score(s, artist, duel.active)
  const choreo = pass
    ? pass.part === 'outro' || pass.part === 'done'
      ? Math.min(t, 8 + pass.lap * pass.total * pass.span + 3.06)
      : t
    : lab.clock(t, time, plan, duel.active)
  // Use the current audio bus. The embedded player never exposes raw audio.
  if (pass && relay.meter && !pass.paused) {
    relay.meter.getByteFrequencyData(relayBins)
    drive = relayBins[1] / 255
    air = relayBins[40] / 255
    energy = 0.27 + 0.55 * drive + 0.18 * voice
  } else if (!duel.active && !relay.active && !yt.active && analyser && !preview && !p.paused) {
    if (!s.custom) analyser.getByteFrequencyData(bin)
    let high = 0
    for (let i = 27; i < 98; i++) high += bin[i]
    const bass = (bin[1] * 0.62 + bin[2] * 0.38) / 255
    drive += (bass - drive) * (1 - Math.exp(-dt * (bass > drive ? 21 : 6)))
    air += (Math.min(1, high / (71 * 141)) - air) * (1 - Math.exp(-dt * 10))
  } else if (preview || duel.active || yt.active) {
    drive = 0.25 + 0.59 * energy
    air = 0.39
  }
  plan.drive = drive
  plan.air = air
  const program = live.frame(ms, {
    relay: pass,
    plan,
    beat: choreo,
    bout,
    artist,
    paused: paused(),
    slot: s.custom?.style ?? 'track' + s.track,
    title: yt.active
      ? 'On stage'
      : s.custom
        ? tracks[s.custom.style] || 'Live performance'
        : roster[s.track]?.track || 'Showcase',
  })
  cueShow(time, t, pass, bout, preview)
  E.render({
    production: {
      fire: time - flameAt,
      ice: time - iceAt,
      deck: s.deck,
      marquees: s.marquees,
      quality: s.quality,
      drive,
      air,
    },
    relay: pass,
    program,
    plan,
    choreo,
    confetti: time - confetti,
    studio: menu === 'studio',
    dressing: menu === 'cast' ? closet.view() : null,
    costume: closet.fit(artist),
    looks: closet.looks,
    bout,
    speech,
    clock: pass ? t * 0.625 : (bout?.clock ?? time),
    practice: !duel.active && lab.silent(),
    t,
    artist,
    track: s.track,
    screen: pass ? 5 : yt.active ? 3 : duel.active ? 2 : s.screen === 3 ? 4 : s.screen,
    rings: s.rings,
    videoArea: yt.active ? yt.area() : null,
    voice,
    preview,
    energy,
    formation: pass ? 9 : duel.active ? 3 : s.formation,
    dt: bout?.paused || pass?.paused ? 0 : dt,
    look,
    burst: time - burst,
    smoke: s.smoke,
    lasers: s.lasers,
    video,
    camera,
    time: pass && !preview ? t * 0.625 : (bout?.clock ?? (preview ? time : frozen)),
  })
  if (yt.active) yt.align(E.viewCamera, E.wallFramed)
  if (!document.body.dataset.ready) {
    document.body.dataset.ready = 'yes'
    $('boot').hidden = true
  }
  requestAnimationFrame(render)
}
async function init() {
  E = await engine(stage, MEDIA)
  E.host.onChange(hostLabel)
  await Promise.all(art.map((el) => el.decode()))
  choose(0)
  volume()
  requestAnimationFrame(render)
}
init().catch((e) => {
  console.error(e)
  $('boot').querySelector('.meter').hidden = true
  $('boot').querySelector('small').textContent =
    'The stage couldn’t start. Open this file in Chrome or Edge with hardware acceleration and WebGL 2 enabled.'
})
if (location.hostname === 'localhost' && new URLSearchParams(location.search).get('studio') === '1') {
  setInterval(() => fetch('/ping', { cache: 'no-store' }).catch(() => {}), 20000)
}
