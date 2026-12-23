import { beatSeconds as sec, relayScore, endBeats } from './relay-score.js'
export const beats = ['Night Shift', 'Aftershock', 'Low end', 'Skyline']
export function relayAudio() {
  let ctx,
    master,
    meter,
    bed,
    at = 0,
    run,
    token = 0,
    timer = 0,
    paused = false
  const playing = new Set(),
    cache = new Map()
  const musicGain = 0.61
  function decode(id, uri) {
    if (!cache.has(id)) {
      const bytes = Uint8Array.from(atob(uri.split(',')[1]), (ch) => ch.charCodeAt(0))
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
  const mute = (v) => {
    if (master) master.gain.value = 0.81 * v
  }
  function stop() {
    ++token
    run = null
    clearInterval(timer)
    for (const node of playing) {
      try {
        node.stop()
      } catch {}
    }
    playing.clear()
    paused = false
  }
  function launch(buffer, beat, offset, duration, volume, fade = 0.015, loop = false) {
    const node = ctx.createBufferSource(),
      gain = ctx.createGain()
    node.buffer = buffer
    node.connect(gain)
    gain.connect(master)
    const time = at + beat * sec
    const late = Math.max(0, ctx.currentTime - time)
    const when = time + late
    if (!loop && duration <= late) return
    node.onended = () => {
      playing.delete(node)
      node.disconnect()
      gain.disconnect()
    }
    playing.add(node)
    gain.gain.setValueAtTime(volume, when)
    if (loop) {
      node.loop = true
      node.loopStart = offset
      node.loopEnd = offset + 32 * sec
      node.start(when, offset + (late % (32 * sec)))
    } else {
      gain.gain.setValueAtTime(volume, Math.max(when, time + duration - fade))
      gain.gain.linearRampToValueAtTime(0, time + duration)
      node.start(when, offset + late, duration - late)
    }
    return { node, gain: gain.gain }
  }
  function cheer(intensity = 0.16) {
    if (!run || paused) return
    launch(run.crowd, (ctx.currentTime - at) / sec, 0, 1.64, intensity, 0.98)
  }
  async function start(config, volume, capture) {
    stop()
    const stamp = token
    if (!ctx) {
      ctx = new AudioContext()
      master = ctx.createGain()
      meter = ctx.createAnalyser()
      meter.fftSize = 512
      master.connect(meter)
      meter.connect(ctx.destination)
    }
    await ctx.resume()
    const id = config.beat
    const [music, mc, crowd, ...lines] = await Promise.all([
      decode('beat' + id, id === 0 ? MEDIA.night : MEDIA.beds[id - 1]),
      decode('host', MEDIA.knox),
      decode('crowd', MEDIA.crowd),
      ...config.order.map((i) => decode('v' + i, MEDIA.verses[i])),
    ])
    if (stamp !== token) return
    const solos = new Map(config.order.map((artist, i) => [artist, lines[i]]))
    mute(volume())
    // Hold the opening slate while the encoder starts and Knox's rig warms up.
    at = ctx.currentTime + (capture ? 0.95 : 0.19)
    bed = launch(music, 0, id === 0 ? 0 : 4 * sec, 0, 0.26, 0, true)
    bed.gain.setValueAtTime(0.26, at + 7.5 * sec)
    bed.gain.linearRampToValueAtTime(musicGain, at + 8 * sec)
    const talk = (key, beat) => {
      const clip = MEDIA.calls[key]
      launch(mc, beat, clip.at, clip.len, 1.21)
    }
    talk('intro', 0.15)
    talk('drop', 5.25)
    launch(crowd, 0, 0, 1.75, 0.19, 0.75)
    const score = relayScore(
      config.order,
      config.loop,
      ({ artist, beat }) => {
        if (artist !== null) {
          launch(solos.get(artist), beat, 0, 16 * sec, 1.04, 0.023)
          if (config.breaks) {
            const breakAt = at + (beat + 16) * sec
            bed.gain.setValueAtTime(musicGain, breakAt)
            bed.gain.linearRampToValueAtTime(0.78, breakAt + 0.14)
            bed.gain.setValueAtTime(0.78, breakAt + 15 * sec)
            bed.gain.linearRampToValueAtTime(musicGain, breakAt + 16 * sec)
            launch(crowd, beat + 16, 0, 1.5, 0.23, 0.71)
          }
          if (beat % 32 === 8) launch(crowd, beat, 0, 1.3, 0.12, 0.81)
        } else {
          const cut = at + beat * sec,
            finish = at + (beat + endBeats) * sec
          bed.gain.setValueAtTime(musicGain, cut)
          bed.gain.linearRampToValueAtTime(0.21, cut + 0.3)
          bed.gain.linearRampToValueAtTime(0, finish)
          bed.node.stop(finish)
          talk('rush', beat + 0.29)
          launch(crowd, beat, 0, 2.43, 0.36, 0.68)
        }
      },
      { breaks: config.breaks },
    )
    run = { score, crowd }
    timer = setInterval(() => {
      if (run && !paused) score.frame(clock())
    }, 80)
    return master
  }
  function clock() {
    return Math.max(0, ctx.currentTime - at - (ctx.outputLatency || 0)) / sec
  }
  function frame() {
    if (!run) return null
    const beat = clock()
    return { ...run.score.frame(beat), beat, paused }
  }
  function pause() {
    if (!run) return
    paused = !paused
    if (paused) ctx.suspend()
    else ctx.resume()
  }
  return {
    start,
    stop,
    pause,
    frame,
    cheer,
    mute,
    get meter() {
      return meter
    },
    get paused() {
      return paused
    },
    pin: (id, pos) => run?.score.pin(id, pos),
    receive: (id, votes) => run?.score.receive(id, votes),
  }
}
