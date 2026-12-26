import * as T from 'three'
import { screenWidth, screenTop, screenBase, screenZ } from './video-frame.js'
export function parseYouTube(input) {
  const value = input.trim()
  const valid = (id) => /^[\w-]{11}$/.test(id || '')
  if (valid(value)) return { id: value, start: 0 }
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : 'https://' + value)
    const name = url.hostname.toLowerCase().replace(/^(www\.|m\.|music\.)/, '')
    const [first, second] = url.pathname.split('/').filter(Boolean)
    if (!['youtube.com', 'youtube-nocookie.com', 'youtu.be'].includes(name)) return null
    const id =
      name === 'youtu.be'
        ? first
        : first === 'watch'
          ? url.searchParams.get('v')
          : ['shorts', 'embed', 'live', 'v'].includes(first)
            ? second
            : null
    if (!valid(id)) return null
    const time = url.searchParams.get('t') || url.searchParams.get('start') || '0'
    const start =
      Number(time) ||
      [...time.matchAll(/(\d+)(h|m|s)/g)].reduce((a, [, n, k]) => a + n * { h: 3600, m: 60, s: 1 }[k], 0)
    return { id, start: Number.isFinite(start) ? Math.max(0, Math.floor(start)) : 0 }
  } catch {
    return null
  }
}
let pending
function getAPI() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (!pending)
    pending = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      const fail = () => {
        clearTimeout(timer)
        script.remove()
        pending = null
        reject(new Error('YouTube did not load. Check your connection and browser content settings.'))
      }
      const timer = setTimeout(fail, 15000)
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timer)
        resolve(window.YT)
      }
      script.onerror = fail
      script.src = 'https://www.youtube.com/iframe_api'
      document.head.append(script)
    })
  return pending
}
export function youtube(update, fail, notify) {
  const mount = document.getElementById('ytSurface')
  let player = null,
    enabled = false,
    ready = false,
    playing = false,
    version = 0,
    watchdog,
    lastSeconds = 0,
    resumeAt = null,
    vol = 0.76,
    title = '',
    repeat = false
  function stop() {
    version++
    clearTimeout(watchdog)
    enabled = playing = ready = false
    lastSeconds = 0
    resumeAt = null
    player?.destroy?.()
    player = null
    mount.replaceChildren()
    mount.hidden = true
  }
  async function start({ id, start }, onPlaying) {
    stop()
    const request = version
    let retried = false,
      continueOnError = false
    enabled = true
    title = 'YouTube'
    mount.hidden = false
    const el = document.createElement('div')
    mount.append(el)
    try {
      const api = await getAPI()
      if (version !== request) return
      watchdog = setTimeout(() => {
        if (request === version && !ready)
          fail('YouTube did not respond. Check your connection and try another video.')
      }, 20000)
      player = new api.Player(el, {
        width: '100%',
        height: '100%',
        videoId: id,
        playerVars: { playsinline: 1, enablejsapi: 1, origin: location.origin, controls: 1, start },
        events: {
          onReady: ({ target }) => {
            if (request !== version) return
            clearTimeout(watchdog)
            ready = true
            target.setVolume(Math.round(vol * 100))
            title = target.getVideoData?.().title || 'YouTube'
            update()
            target.playVideo()
          },
          onStateChange: ({ data, target }) => {
            if (request !== version) return
            // Ready and buffering can both precede an embedding error.
            if (data === 1 && onPlaying) {
              onPlaying()
              onPlaying = null
            }
            if (data === 1) continueOnError = true
            if (data === 0 || data === 2) continueOnError = false
            playing = data === 1 || (data === 3 && playing)
            title = target.getVideoData?.().title || title
            if (data === 0 && repeat && resumeAt === null) {
              target.seekTo(0, true)
              target.playVideo()
            }
            update()
          },
          onAutoplayBlocked: () => {
            if (request === version) {
              playing = false
              update()
              notify('Press Play on the YouTube screen to start.')
            }
          },
          onError: ({ data, target }) => {
            if (request !== version) return
            // A mid-song HTML5 media error can be transient. Retry once in
            // the same iframe, without changing the selected song or camera.
            if (data === 5 && continueOnError && !retried && lastSeconds >= 2 && target?.loadVideoById) {
              retried = true
              resumeAt = lastSeconds
              clearTimeout(watchdog)
              watchdog = setTimeout(() => {
                if (request === version && resumeAt !== null)
                  fail('YouTube could not resume this video (5). Try another upload or a local file.')
              }, 18000)
              try {
                target.loadVideoById({ videoId: id, startSeconds: resumeAt })
                notify('Reconnecting the YouTube video…')
                return
              } catch {
                // Fall back to the normal provider error controls.
              }
            }
            const reason = {
              2: 'Check the video address.',
              5: 'YouTube could not play this video (5). Try another upload or use a local file.',
              100: 'That video is private or unavailable.',
              101: 'YouTube blocked this video on the stage (101). Try another upload or use a local file.',
              150: 'YouTube blocked this video on the stage (150). Try another upload or use a local file.',
              153: 'YouTube could not identify this page (153). Open the launcher and allow site referrers in your browser.',
            }
            fail(reason[data] || 'YouTube playback error ' + data + '. Try another video.')
          },
        },
      })
    } catch (e) {
      if (request === version) fail(e.message)
    }
  }
  const drawer = document.getElementById('drawer')
  const popup = document.getElementById('popup')
  const header = document.querySelector('header')
  const nav = document.querySelector('header nav')
  const deck = document.querySelector('.transport')
  const bounds = {}
  function area() {
    const w = innerWidth,
      h = innerHeight
    const clean = document.body.classList.contains('clean')
    const stacked = w < 760
    bounds.left = !stacked && !popup.hidden ? popup.getBoundingClientRect().right + 10 : 7
    bounds.right = !stacked && !drawer.hidden ? drawer.getBoundingClientRect().left - 10 : w - 7
    bounds.top = clean
      ? 8
      : Math.max(header.getBoundingClientRect().bottom, nav.getBoundingClientRect().bottom) + 7
    bounds.bottom = clean ? h - 14 : Math.max(bounds.top + 80, deck.getBoundingClientRect().top - 8)
    return bounds
  }
  // Project the four corners of a single live player, preserving its timeline,
  // controls and 16:9 aspect through every camera move.
  const vp = new T.Matrix4(),
    point = new T.Vector4()
  function align(cam, framed) {
    if (!enabled) return
    const W = innerWidth,
      H = innerHeight
    vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    function project(x, y) {
      point.set(x, y, screenZ, 1).applyMatrix4(vp)
      return [((point.w + point.x) * W) / 2, ((point.w - point.y) * H) / 2, point.w]
    }
    const a = project(-screenWidth / 2, screenTop),
      b = project(screenWidth / 2, screenTop),
      c = project(-screenWidth / 2, screenBase),
      d = project(screenWidth / 2, screenBase)
    const outside = ([x, y, w]) =>
      w <= 0.1 ||
      x / w < bounds.left - 1 ||
      x / w > bounds.right + 1 ||
      y / w < bounds.top - 1 ||
      y / w > bounds.bottom + 1
    // A manual host can still turn completely away from the stage.
    const dock =
      !framed &&
      (cam.position.z <= screenZ ||
        [a, b, c, d].some(outside) ||
        Math.min(c[1] / c[2] - a[1] / a[2], d[1] / d[2] - b[1] / b[2]) < 200)
    if (dock) {
      const wid = Math.max(200, Math.min(384, bounds.right - bounds.left))
      const ht = Math.max(201, (wid * 9) / 16)
      mount.style.width = wid + 'px'
      mount.style.height = ht + 'px'
      const left = !drawer.hidden ? 10 : W - wid - 12
      mount.style.transform = 'translate(' + left + 'px,' + (W < 700 ? 111 : 87) + 'px)'
    } else {
      const w = H >= 1000 ? 960 : W < 570 ? 384 : 640,
        h = (w * 9) / 16
      mount.style.width = w + 'px'
      mount.style.height = h + 'px'
      const x = b.map((v, i) => (v - a[i]) / w),
        y = c.map((v, i) => (v - a[i]) / h)
      const m = [x[0], x[1], 0, x[2], y[0], y[1], 0, y[2], 0, 0, 1, 0, a[0], a[1], 0, a[2]].map(
        (z) => z / a[2],
      )
      mount.style.transform = 'matrix3d(' + m.join(',') + ')'
      if (W < 760 && (!drawer.hidden || !popup.hidden)) {
        const below = Math.ceil(Math.max(c[1] / c[2], d[1] / d[2])) + 9
        document.body.style.setProperty('--wall-bottom', below + 'px')
      }
    }
    const destination = dock ? 'monitor' : 'wall'
    if (mount.dataset.position !== destination) mount.dataset.position = destination
  }
  return {
    start,
    stop,
    area,
    align,
    play() {
      if (ready) player.playVideo()
    },
    pause() {
      if (ready) player.pauseVideo()
    },
    seek(n) {
      if (ready) {
        if (resumeAt !== null) clearTimeout(watchdog)
        resumeAt = null
        lastSeconds = n
        player.seekTo(n, true)
      }
    },
    volume(n) {
      vol = n
      if (ready) {
        player.setVolume(Math.round(n * 100))
        if (n) player.unMute()
        else player.mute()
      }
    },
    loop(on) {
      repeat = on
    },
    get active() {
      return enabled
    },
    get title() {
      return title
    },
    get paused() {
      return !playing
    },
    get seconds() {
      if (!ready) return 0
      const current = player.getCurrentTime() || 0
      if (resumeAt !== null) {
        // While the provider refills its buffer it may briefly report 0.
        if (!playing || current < resumeAt) return resumeAt
        resumeAt = null
        clearTimeout(watchdog)
      }
      if (current > 0) lastSeconds = current
      return current
    },
    get duration() {
      return ready ? player.getDuration() || 0 : 0
    },
  }
}
