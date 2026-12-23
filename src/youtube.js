import * as T from 'three'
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
    vol = 0.76,
    title = '',
    repeat = false
  function stop() {
    version++
    clearTimeout(watchdog)
    enabled = playing = ready = false
    player?.destroy?.()
    player = null
    mount.replaceChildren()
    mount.hidden = true
  }
  async function start({ id, start }, onPlaying) {
    stop()
    const request = version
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
            playing = data === 1 || (data === 3 && playing)
            title = target.getVideoData?.().title || title
            if (data === 0 && repeat) {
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
          onError: ({ data }) => {
            if (request !== version) return
            const reason = {
              2: 'Check the video address.',
              5: 'This browser could not play that video.',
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
  // Place the actual, interactive player on the plane of the upstage screen. The native
  // iframe stays intact. No video frames or audio are read out of the cross-origin player.
  const vp = new T.Matrix4(),
    point = new T.Vector4()
  function align(cam) {
    if (!enabled) return
    const W = innerWidth,
      H = innerHeight
    vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    const width = 6.48,
      height = (width * 9) / 16,
      top = 5.55
    function project(x, y) {
      point.set(x, y, -4.39, 1).applyMatrix4(vp)
      return [((point.w + point.x) * W) / 2, ((point.w - point.y) * H) / 2, point.w]
    }
    const a = project(-width / 2, top),
      b = project(width / 2, top),
      c = project(-width / 2, top - height),
      d = project(width / 2, top - height)
    const pos = [a, b, c, d].map(([x, y, w]) => [x / w, y / w, w])
    const aside = document.getElementById('drawer'),
      popup = document.getElementById('popup')
    let right = aside.hidden ? W - 7 : aside.getBoundingClientRect().left - 9
    const x0 = Math.min(...pos.map((p) => p[0])),
      x1 = Math.max(...pos.map((p) => p[0]))
    const h = Math.min(pos[2][1] - pos[0][1], pos[3][1] - pos[1][1])
    const y0 = Math.min(...pos.map((p) => p[1])),
      y1 = Math.max(...pos.map((p) => p[1]))
    const blocked =
      !popup.hidden && x0 < popup.getBoundingClientRect().right && y1 > popup.getBoundingClientRect().top
    const dock =
      blocked ||
      cam.position.z <= -4.39 ||
      pos.some((p) => p[2] < 0.1) ||
      x0 < 6 ||
      x1 > right ||
      h < 199.5 ||
      x1 - x0 < 300 ||
      y0 < (document.body.classList.contains('clean') ? 5 : H < 680 ? 58 : 64) ||
      y1 > H * 0.625
    if (dock) {
      const wid = Math.max(200, Math.min(384, aside.hidden ? W - 20 : Math.max(211, right - 14)))
      const ht = Math.max(201, (wid * 9) / 16)
      mount.style.width = wid + 'px'
      mount.style.height = ht + 'px'
      const left = !aside.hidden ? 10 : W - wid - 12
      mount.style.transform = 'translate(' + left + 'px,' + (W < 700 ? 111 : 87) + 'px)'
    } else {
      const w = 640,
        h = 360
      mount.style.width = w + 'px'
      mount.style.height = h + 'px'
      const x = b.map((v, i) => (v - a[i]) / w),
        y = c.map((v, i) => (v - a[i]) / h)
      const m = [x[0], x[1], 0, x[2], y[0], y[1], 0, y[2], 0, 0, 1, 0, a[0], a[1], 0, a[2]].map(
        (z) => z / a[2],
      )
      mount.style.transform = 'matrix3d(' + m.join(',') + ')'
    }
    const destination = dock ? 'monitor' : 'wall'
    if (mount.dataset.position !== destination) mount.dataset.position = destination
  }
  return {
    start,
    stop,
    align,
    play() {
      if (ready) player.playVideo()
    },
    pause() {
      if (ready) player.pauseVideo()
    },
    seek(n) {
      if (ready) player.seekTo(n, true)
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
      return ready ? player.getCurrentTime() || 0 : 0
    },
    get duration() {
      return ready ? player.getDuration() || 0 : 0
    },
  }
}
