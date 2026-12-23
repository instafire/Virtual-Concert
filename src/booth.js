// One Web Audio graph feeds both the speakers and the clean recording bus.
// The referee, mouth shapes, subtitles and camera all read this graph's clock.
import { beat } from './referee.js'
export function booth(media) {
  let ctx,
    master,
    meter,
    tracks = {},
    at = 0,
    sources = [],
    calls = [],
    duration = 0
  const cache = new Map(),
    gains = [1, 1, 1, 0.88]
  const channel = (i) => {
    if (!tracks[i]) {
      const bus = ctx.createGain()
      bus.connect(master)
      bus.gain.value = gains[i]
      tracks[i] = bus
    }
    return tracks[i]
  }
  function fader(i, v) {
    gains[i] = v
    if (tracks[i]) tracks[i].gain.setTargetAtTime(v, ctx.currentTime, 0.015)
  }
  function mute(volume) {
    if (master) master.gain.value = volume * 0.79
  }
  function load(id, url) {
    if (!cache.has(id)) {
      const bytes = Uint8Array.from(atob(url.split(',')[1]), (ch) => ch.charCodeAt(0))
      cache.set(
        id,
        ctx.decodeAudioData(bytes.buffer).catch((e) => {
          cache.delete(id)
          throw e
        }),
      )
    }
    return cache.get(id)
  }
  const buffers = new Map()
  async function prepare(volume, pair, bed) {
    if (!ctx) {
      ctx = new AudioContext()
      master = ctx.createGain()
      master.connect(ctx.destination)
      meter = ctx.createAnalyser()
      meter.fftSize = 512
      master.connect(meter)
    }
    mute(volume)
    await ctx.resume()
    const items = [
      ['crowd', media.crowd],
      ['knox', media.knox],
      ['music' + bed, media.beds[bed]],
      ...pair.map((i) => ['v' + i, media.verses[i]]),
    ]
    await Promise.all(items.map(async ([id, url]) => buffers.set(id, await load(id, url))))
    return master
  }
  function stop() {
    for (const s of sources) {
      try {
        s.stop()
      } catch {}
    }
    sources = []
    calls = []
  }
  function cue(id, bus, when, offset, len, volume = 1, fade = 0) {
    const src = ctx.createBufferSource(),
      amp = ctx.createGain()
    src.buffer = buffers.get(id)
    src.connect(amp)
    amp.connect(channel(bus))
    amp.gain.setValueAtTime(volume, when)
    if (fade) {
      amp.gain.setValueAtTime(volume, when + len - fade)
      amp.gain.linearRampToValueAtTime(0, when + len)
    }
    src.start(when, offset, len)
    sources.push(src)
  }
  function cheer(level = 0.18, len = 1.1) {
    cue('crowd', 3, ctx.currentTime, 0, len, level, len * 0.67)
  }
  function start() {
    stop()
    at = ctx.currentTime + 0.065
  }
  function talk(keys, bed) {
    start()
    let pos = 0.075
    for (const key of keys) {
      const clip = media.calls[key]
      calls.push({ ...clip, key, from: pos })
      cue('knox', 2, at + pos, clip.at, clip.len, 1.35)
      pos += clip.len + 0.14
    }
    duration = pos + 0.22
    cue('music' + bed, 3, at, 4 * beat, duration, 0.33, 0.4)
    cue('crowd', 3, at, 0, 1.8, 0.19, 1)
  }
  function sing(pair, half, bed) {
    start()
    // Count in again after the halftime ruling. Only these 16 beats are scoreable.
    const count = beat * 4
    cue('music' + bed, 3, at, 0, count)
    cue('music' + bed, 3, at + count, count + half * 16 * beat, 16 * beat, 1, 0.06)
    for (let i = 0; i < 4; i++)
      cue(
        'v' + pair[i % 2],
        i % 2,
        at + count + 4 * beat * i,
        (half * 8 + Math.floor(i / 2) * 4) * beat,
        beat * 4,
      )
    duration = count + beat * 16
  }
  const now = () => (ctx ? ctx.currentTime - (ctx.outputLatency || 0) : 0)
  function mc(t) {
    const clip = calls.find((c) => t >= c.from && t < c.from + c.len + 0.13)
    if (!clip) return {}
    const f = (t - clip.from) * 60,
      n = Math.floor(f),
      q = f - n
    const mouth = [0, 1, 2].map(
      (i) => ((clip.mouth[n * 3 + i] || 0) * (1 - q) + (clip.mouth[n * 3 + i + 3] || 0) * q) / 255,
    )
    return { hostMouth: mouth, caption: clip.text, line: clip.key }
  }
  return {
    talk,
    sing,
    prepare,
    get meter() {
      return meter
    },
    mute,
    fader,
    gains,
    stop,
    cheer,
    now,
    mc,
    elapsed: () => now() - at,
    end: () => duration,
    pause: (value) => (value ? ctx.suspend() : ctx.resume()),
  }
}
