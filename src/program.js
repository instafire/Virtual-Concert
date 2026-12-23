import * as T from 'three'
import { artists } from './artists.js'

const W = 720,
  H = 1280
const amber = '#ffba45',
  ice = '#82ffe6',
  violet = '#c3a2ff'
const black = '#090815'
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))

// Lay the extra view sideways on a landscape drawing buffer to use the long
// edge for portrait resolution. The compositor rotates it back before display.
export function programCamera() {
  const eye = new T.PerspectiveCamera(43, 1, 0.012, 500)
  return (actors, opts, host, portrait) => {
    const { bout, preview } = opts,
      beat = opts.choreo
    let vfov
    if (portrait.layout === 'host') {
      eye.copy(host)
      eye.clearViewOffset()
      vfov = host.fov
    } else {
      const solo = actors.slice(1, 7).find((o) => o.userData.featured)
      const talk = bout?.onFloor && actors[8]?.visible && actors[8].position.z > 1.55
      const focus = talk ? actors[8] : !bout && solo ? solo : actors[0]
      const { x, z } = focus.position
      const swing = Math.sin(((preview ? opts.time * 0.64 : beat) * Math.PI) / 8)
      const a = preview ? 0.22 : swing
      const dual = portrait.layout === 'duo'
      const low = focus.userData.floorWeight || 0
      const height = focus.scale.y * (dual ? 1.07 : 1.02) - low * 0.28
      const dist = dual ? 3.86 : 4.64
      const offset = bout ? Math.sign(x) * 0.82 : solo ? 0.23 : 0.5
      eye.position.set(x + offset + a * 0.69, 1.31 + 0.18 * a, z + dist)
      eye.lookAt(x + 0.069, height, z)
      vfov = dual ? 33.8 : 39.6
    }
    const aspect = opts.outputAspect
    // A two-up program reserves its top band for the main stage.
    const goal = portrait.layout === 'duo' ? (H - 405) / W : H / W
    const sideways = aspect > 1
    const fovScale = sideways ? Math.max(1 / goal, 1 / aspect) : Math.max(1, 1 / (goal * aspect))
    if (sideways) eye.rotateZ(Math.PI / 2)
    eye.aspect = aspect
    eye.fov = (2 * Math.atan(Math.tan((vfov * Math.PI) / 360) * fovScale) * 180) / Math.PI
    eye.updateProjectionMatrix()
    eye.updateMatrixWorld()
    return eye
  }
}
function cover(c, from, x, y, w, h) {
  const scale = Math.max(w / from.width, h / from.height)
  const sw = w / scale,
    sh = h / scale
  c.drawImage(from, (from.width - sw) / 2, (from.height - sh) / 2, sw, sh, x, y, w, h)
}

export function compositor() {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const c = canvas.getContext('2d', { alpha: false })
  const white = '#fffdf8'
  function rect(x, y, w, h, col, r = 0) {
    c.fillStyle = col
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
  function words(str, x, y, size, color = white, cap = 600, display = false, align = 'left') {
    c.fillStyle = color
    c.textAlign = align
    c.font = display ? size + 'px Anton' : '800 ' + size + 'px Inter'
    c.fillText(str, x, y, cap)
  }
  function shade(top, bottom, a, b) {
    const g = c.createLinearGradient(0, top, 0, bottom)
    g.addColorStop(0, a)
    g.addColorStop(1, b)
    rect(0, top, W, bottom - top, g)
  }
  function logo(x, y) {
    c.save()
    c.translate(x, y)
    c.transform(1, 0, -0.21, 1, 0, 0)
    for (let i = 0; i < 5; i++) {
      const v = [13, 24, 33, 21, 12][i]
      rect(i * 7, -v / 2, 4.7, v, amber)
    }
    words('CYPHER', 42, 11, 26, white, 120, true)
    c.restore()
  }
  function score(bout) {
    const [a, b] = bout.players.map((k) => artists[k].name)
    const label = bout.paused
      ? 'PAUSED'
      : bout.status === 'done'
        ? bout.scores[0] === bout.scores[1]
          ? 'DRAW'
          : (bout.scores[0] > bout.scores[1] ? a : b).toUpperCase() + ' WINS'
        : bout.status === 'running'
          ? 'ROUND 0' + (1 + Math.floor(bout.t / 8))
          : 'MC KNOX'
    rect(48, 168, 568, 96, '#0c0917e8', 14)
    for (let i = 0; i < 2; i++) {
      const n = i ? 472 : 76,
        col = i ? violet : amber
      words((i ? 'B   ' : 'A   ') + (i ? b : a).toUpperCase(), n, 198, 19, col, 126)
      words(String(bout.scores[i]), n, 246, 39, white, 116, true)
      rect(i ? 600 : 60, 188, 4, 56, col, 2)
    }
    words(label, 332, 222, 21, white, 211, false, 'center')
  }
  function vote(data) {
    const { votes, remaining, pick, open } = data.poll
    if (!open && !data.poll.final) return
    const battle = data.bout
    const [a, b] = battle ? battle.players.map((i) => artists[i].name) : ['Wave', 'Spin']
    const label = battle
      ? 'FAN VOTE'
      : pick >= 0
        ? pick === 0
          ? 'WAVE WINS'
          : 'SPIN WINS'
        : 'NEXT MOVE'
    const ratio = votes[0] + votes[1] ? votes[0] / (votes[0] + votes[1]) : 0.5
    rect(48, 885, 520, 116, '#090814e8', 18)
    words(label, 68, 916, 17, ice, 170)
    const result = votes[0] === votes[1] ? 'DRAW' : votes[0] > votes[1] ? 'A WINS' : 'B WINS'
    words(
      data.poll.final
        ? votes[0] + votes[1] === 0
          ? 'CLOSED'
          : result
        : 'CHAT   A   /   B' + (battle ? '' : '     ·     ' + remaining + ' BEATS'),
      546,
      916,
      17,
      white,
      271,
      false,
      'right',
    )
    words('A   ' + a.toUpperCase() + '   ' + votes[0], 68, 961, 25, amber, 220)
    words(votes[1] + '   ' + b.toUpperCase() + '   B', 546, 961, 25, violet, 220, false, 'right')
    const split = clamp(478 * ratio, 0, 478)
    rect(68, 977, 478, 6, violet, 3)
    if (split > 0) rect(68, 977, split, 6, amber, 3)
  }
  function standby(t, delay) {
    rect(0, 0, W, H, black)
    const g = c.createRadialGradient(500, 678, 20, 500, 678, 700)
    g.addColorStop(0, '#4d185c')
    g.addColorStop(1, '#090819')
    rect(0, 0, W, H, g)
    c.save()
    c.translate(355, 604)
    c.rotate(0.7854)
    for (let j = 0; j < 17; j++) {
      const n = (j * 61 + t * 21) % 1037
      c.lineWidth = j % 4 === 1 ? 5 : 1.6
      c.strokeStyle = j % 2 ? '#fcaa4039' : '#ed3aff50'
      c.strokeRect(-n / 2, -n / 2, n, n)
    }
    c.restore()
    logo(280, 427)
    words(delay ? 'GET READY' : 'INTERMISSION', 350, 628, 99, white, 575, true, 'center')
    words(
      delay ? 'THE SHOW STARTS SOON' : 'WE WILL BE RIGHT BACK',
      350,
      693,
      26,
      amber,
      530,
      false,
      'center',
    )
  }
  function portrait(source, layout) {
    const y = layout === 'duo' ? 405 : 0
    if (source.width > source.height) {
      c.save()
      c.translate(0, H)
      c.rotate(-Math.PI / 2)
      cover(c, source, 0, 0, H - y, W)
      c.restore()
    } else cover(c, source, 0, y, W, H - y)
  }
  function finish(source, data) {
    const { layout, bout, graphics, artist, title, poll, paused } = data
    if (layout === 'duo') {
      cover(c, source, 0, 0, W, 405)
      rect(0, 402, W, 3, amber)
    }
    if (data.demo) {
      rect(220, 112, 170, 35, '#ffb338', 7)
      words('REHEARSAL', 305, 136, 16, black, 162, false, 'center')
    }
    if (!graphics) return
    shade(0, layout === 'duo' ? 190 : 345, '#060612e3', '#06061200')
    shade(872, H, '#06061200', '#060612b5')
    logo(58, 131)
    const badge = bout ? bout.stage.toUpperCase() : paused ? 'SHOWCASE' : 'ON STAGE'
    words(badge, 615, 137, 18, amber, 214, false, 'right')
    if (bout) {
      c.save()
      if (layout === 'duo') c.translate(0, 261)
      score(bout)
      c.restore()
    } else {
      const y = layout === 'duo' ? 497 : 237
      if (layout === 'duo') shade(405, 580, '#060612b0', '#06061200')
      c.save()
      c.shadowBlur = 12
      c.shadowColor = black
      c.shadowOffsetY = 2
      words(artists[artist].name.toUpperCase(), 48, y, 65, white, 470, true)
      words(title, 51, y + 36, 22, white, 472)
      c.restore()
    }
    vote(data)
  }
  return { canvas, standby, portrait, finish }
}
