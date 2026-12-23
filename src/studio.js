import { indices, tracks, tempos, accents, genreOf } from './genres.js'
import { move, steps, styles, formations, routineID, mod } from './steps.js'
import { cue, rhythms, matches } from './score.js'
const $ = (id) => document.getElementById(id)
// A small orthographic rehearsal sketch for each move tile, sampled from the same
// floor marks and hand targets as the full skinned characters.
function figure(canvas, k, t) {
  const g = canvas.getContext('2d')
  const p = move(k, t, 1, 1),
    a = move(k, t, -1, 1)
  g.clearRect(0, 0, 150, 118)
  g.save()
  g.translate(75, 109)
  const point = (x, y, z) => [
    49 * (x * Math.cos(p.turn + 0.21) + z * Math.sin(p.turn + 0.21)),
    -49 * y + 7 * z,
  ]
  const line = (points, w, col) => {
    g.beginPath()
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.strokeStyle = col
    g.lineWidth = w
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.stroke()
  }
  const shadow = g.createRadialGradient(0, 0, 1, 0, 0, 45)
  shadow.addColorStop(0, '#ffffff44')
  shadow.addColorStop(1, '#ffffff00')
  g.save()
  g.scale(1, 0.086)
  g.fillStyle = shadow
  g.fillRect(-45, -45, 90, 90)
  g.restore()
  const main = canvas.closest('.chosen') ? '#ffb84c' : '#ecedf6',
    far = '#9397ab'
  const h = 0.951 - p.bend + p.jump
  const hip = point(p.hip, h, p.depth)
  const shoulder = point(
    p.hip - 0.396 * p.tilt,
    h + 0.411 * Math.cos(p.lean),
    p.depth + 0.41 * Math.sin(p.lean),
  )
  const head = point(
    p.hip - 0.57 * p.tilt,
    h + 0.627 * Math.cos(p.lean),
    p.depth + 0.598 * Math.sin(p.lean),
  )
  function limb(A, B, l, bend, w, color) {
    const x = B[0] - A[0],
      y = B[1] - A[1],
      len = Math.max(0.001, Math.hypot(x, y))
    const d = (Math.sqrt(Math.max(0, l * l - 0.25 * len * len)) * bend) / len
    const joint = [A[0] + x * 0.5 - y * d, A[1] + y * 0.5 + x * d]
    line([A, joint, B], w, color)
  }
  for (const [s, j] of [
    [-1, a],
    [1, p],
  ]) {
    const col = s > 0 ? main : far
    const foot = point(j.x, j.y + 0.086, j.z)
    limb([hip[0] + s * 4, hip[1]], foot, 21.2, s * 0.56, 6.9, col)
    line([foot, [foot[0] + s * 4.4 + 1, foot[1] + j.pitch * 4]], 5.9, col)
    const hand = point(...j.arm.toArray())
    limb([shoulder[0] + s * 8, shoulder[1]], hand, 15.1, s * (1 - j.elbow * 1.72), 5.8, col)
    line([hand, [hand[0], hand[1] + 0.3]], 6.9, col)
  }
  line([hip, shoulder], 14, main)
  line(
    [
      [shoulder[0] - 7, shoulder[1]],
      [shoulder[0] + 7, shoulder[1]],
    ],
    8,
    main,
  )
  line([head, [head[0], head[1] - 1]], 12.4, main)
  g.restore()
}
const storage = 'cypher.choreo.v1'
export function danceStudio(s, drawer, heading, icon, notify, describe, now, paused, fire, showSet) {
  const pageSize = 6
  let page = 0,
    query = ''
  const simplify = (x) =>
    x
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '')
  const results = () =>
    !query
      ? indices(tab)
      : steps.map((_, i) => i).filter((k) => simplify(steps[k]).includes(simplify(query)))
  let tab = 6,
    edit = false,
    stamp = '',
    last = 0,
    lastTick = -1,
    taps = [],
    demo = null
  let current = 0,
    lastCue = null,
    history = [],
    lastSlot = null,
    effects = []
  const fxOptions = ['No FX', 'Sparks', 'Confetti', 'Both']
  function remember() {
    history.push({ moves: [...s.routine], fx: [...effects], counts: s.counts })
    if (history.length > 24) history.shift()
  }
  function undo() {
    const item = history.pop()
    if (!item) return
    effects = item.fx
    s.routine = item.moves
    s.counts = item.counts
    persist()
  }
  function shuffle() {
    let deck = indices(tab)
    for (let i = deck.length - 1; i > 0; i--) {
      let j = Math.floor(Math.random() * (i + 1))
      ;[deck[i], deck[j]] = [deck[j], deck[i]]
    }
    s.routine = deck.slice(0, 12)
    effects = [1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 3]
  }
  const options = (array, index) =>
    array
      .map(
        (n, i) => '<option value="' + i + '" ' + (i === index ? 'selected' : '') + '>' + n + '</option>',
      )
      .join('')
  const field = (key, label, choices, index) =>
    '<label>' + label + '<select id="lab-' + key + '">' + options(choices, index) + '</select></label>'
  const iconBtn = (key, name, label) =>
    '<button data-lab="' +
    key +
    '" aria-label="' +
    label +
    '" title="' +
    label +
    '">' +
    icon(name) +
    '</button>'
  const silent = () => !drawer.hidden && drawer.classList.contains('studio') && paused()
  try {
    const info = JSON.parse(localStorage.getItem(storage))
    if (
      info?.moves?.length &&
      info.moves.length <= 48 &&
      info.moves.every((k) => Number.isInteger(k) && k >= 0 && k < steps.length)
    ) {
      s.routine = info.moves
      effects = Array.isArray(info.fx) ? info.fx.map((k) => ([0, 1, 2, 3].includes(k) ? k : 0)) : []
      if ([4, 8, 16].includes(info.counts)) s.counts = info.counts
    }
  } catch {}
  const persist = () => {
    try {
      localStorage.setItem(storage, JSON.stringify({ moves: s.routine, counts: s.counts, fx: effects }))
    } catch {
      notify('Saved in this tab only')
    }
  }
  const live = () => !drawer.hidden && drawer.classList.contains('studio')
  function select(dance) {
    s.dance = dance
    s.set = -1
    if (dance === routineID) {
      s.anchor = current
      lastSlot = null
      edit = true
    } else if (dance) {
      const k = dance - 1
      if (!query || !results().includes(k)) {
        tab = genreOf(k)
        query = ''
      }
      page = Math.floor(results().indexOf(k) / pageSize)
    }
    if (silent()) demo = null
    if (live()) paint()
  }
  function cycle(n) {
    const k = mod(
      (s.dance > 0 && s.dance !== routineID ? s.dance - 1 : (lastCue?.k ?? 0)) + n,
      steps.length,
    )
    select(k + 1)
    if (!live()) notify(steps[k])
  }
  function sync() {
    if (!s.custom) return
    const time = performance.now()
    if (taps.length && time - taps.at(-1) > 1700) taps = []
    taps.push(time)
    taps = taps.slice(-8)
    if (taps.length > 1) {
      const unit = (taps.at(-1) - taps[0]) / (taps.length - 1)
      s.bpm = Math.max(55, Math.min(200, Math.round(60000 / unit)))
      s.offset = now()
      s.anchor = 0
      describe()
    }
    $('tempoText').textContent = s.bpm + ' BPM · ' + taps.length + ' taps'
  }
  function paint() {
    const track = tab === 6 ? 5 : tab
    const scroll = drawer.scrollTop
    drawer.className = 'studio'
    drawer.hidden = false
    const tabNames = styles
      .map(
        (name, i) =>
          '<button data-lab="tab" data-v="' +
          i +
          '" class="' +
          (i === tab ? 'on' : '') +
          '">' +
          name +
          '</button>',
      )
      .join('')
    drawer.style.setProperty('--accent', accents[tab] || '#ffc968')
    const list = results(),
      start = page * pageSize
    const tiles = list
      .slice(start, start + pageSize)
      .map((k) => {
        const name = steps[k]
        return (
          '<div class="tile" data-step="' +
          k +
          '"><button class="tileMain" data-lab="move" data-v="' +
          k +
          '"><canvas width="150" height="118" aria-hidden="true"></canvas><span>' +
          name +
          '</span></button><button class="append" data-lab="add" data-v="' +
          k +
          '" title="Append ' +
          name +
          '" aria-label="Add ' +
          name +
          ' to routine">' +
          icon('Plus') +
          '</button></div>'
        )
      })
      .join('')
    const seq = s.routine
      .map(
        (k, i) =>
          '<li><span>' +
          (i + 1) +
          '</span><b>' +
          steps[k] +
          '</b>' +
          '<select aria-label="Effect on move ' +
          (i + 1) +
          '" data-fx="' +
          i +
          '">' +
          options(fxOptions, effects[i] || 0) +
          '</select>' +
          '<button data-lab="up" data-v="' +
          i +
          '" aria-label="Move ' +
          steps[k] +
          ' earlier" ' +
          (!i ? 'disabled' : '') +
          '>' +
          icon('ChevronUp') +
          '</button>' +
          '<button data-lab="down" data-v="' +
          i +
          '" aria-label="Move ' +
          steps[k] +
          ' later" ' +
          (i === s.routine.length - 1 ? 'disabled' : '') +
          '>' +
          icon('ChevronDown') +
          '</button>' +
          '<button data-lab="remove" data-v="' +
          i +
          '" aria-label="Remove ' +
          steps[k] +
          '" ' +
          (s.routine.length === 1 ? 'disabled' : '') +
          '>' +
          icon('X') +
          '</button></li>',
      )
      .join('')
    drawer.innerHTML =
      heading('Dance studio') +
      '<div class="meterBox"><div class="row between"><div><small id="playKind"></small><strong id="playStep"></strong></div><div class="row">' +
      iconBtn('prev', 'SkipBack', 'Previous move  [') +
      iconBtn('play', 'Play', 'Play or pause') +
      iconBtn('next', 'SkipForward', 'Next move  ]') +
      '</div></div>' +
      '<div class="beatRail">' +
      Array.from({ length: s.set >= 0 ? 4 : s.counts }, () => '<i></i>').join('') +
      '</div></div>' +
      '<div class="studioTabs"><button class="' +
      (!s.dance && s.set < 0 ? 'on' : '') +
      '" data-lab="free">' +
      icon('Shuffle') +
      'Freestyle</button><button class="' +
      (s.dance === routineID ? 'on' : '') +
      '" data-lab="routine">' +
      icon('ListMusic') +
      'My routine</button>' +
      iconBtn('random', 'Dices', 'Pick a random move') +
      '</div>' +
      '<div class="categories">' +
      tabNames +
      '</div>' +
      (tab !== 5 && !query
        ? '<div class="genreBar"><button data-lab="show" title="Start a choreographed show with original music and dance cues">' +
          icon('Play') +
          ' ' +
          tracks[track] +
          ' <small>' +
          tempos[track] +
          ' BPM</small></button><button data-lab="here" title="Play these moves over the current track or video">' +
          icon('Music2') +
          ' Use current audio</button></div>'
        : '') +
      '<div class="finder"><input type="search" id="danceQuery" aria-label="Search all moves" placeholder="Search ' +
      steps.length +
      ' moves"><span>' +
      (list.length
        ? start + 1 + '–' + Math.min(list.length, start + pageSize) + ' / ' + list.length
        : '0 matches') +
      '</span><button data-lab="back" aria-label="Previous page" ' +
      (start === 0 ? 'disabled' : '') +
      '>‹</button><button data-lab="more" aria-label="Next page" ' +
      (start + pageSize >= list.length ? 'disabled' : '') +
      '>›</button></div><div class="tiles">' +
      (tiles || '<p class="noResults">Try a shorter name or clear the search.</p>') +
      '</div>' +
      '<button class="editRoutine row between" data-lab="edit"><span>Routine · ' +
      s.routine.length +
      ' / 48</span><span>' +
      s.counts +
      ' beats per move ' +
      icon(edit ? 'ChevronUp' : 'ChevronDown') +
      '</span></button>' +
      (edit
        ? '<div class="editor"><div class="row between" id="seqControls"><button data-lab="start" class="gold">' +
          icon('Repeat') +
          'Run loop</button><button data-lab="new">Start fresh</button><select aria-label="Beats per move" id="lengthBar">' +
          options(['4 beats', '8 beats', '16 beats'], [4, 8, 16].indexOf(s.counts)) +
          '</select></div><div class="row editActions"><button data-lab="shuffle">' +
          icon('Shuffle') +
          'Shuffle 12</button>' +
          '<button data-lab="arrange" title="Copy this set to the routine editor">Edit set</button>' +
          '<button data-lab="undo" ' +
          (history.length ? '' : 'disabled') +
          '>' +
          icon('RotateCcw') +
          'Undo</button></div><ol>' +
          seq +
          '</ol><p>Use + to append a move. Each effect fires as its move starts. Your routine saves in this browser.</p></div>'
        : '') +
      '<div class="studioOptions">' +
      field('formation', 'Formation', formations, s.formation) +
      field('mode', 'Timing', rhythms, s.mode) +
      field('match', 'Lead', matches, s.match) +
      field(
        'rate',
        'Dance speed',
        ['Half time', 'On beat', '1.5×', 'Double time'],
        [0.5, 1, 1.5, 2].indexOf(s.rate),
      ) +
      '</div>' +
      (s.custom
        ? '<div class="row syncRow"><span id="tempoText">' +
          s.bpm +
          ' BPM</span><button data-lab="tap">Tap tempo</button><button data-lab="mark">Beat 1 here</button><button data-lab="clear">Reset</button></div>'
        : '') +
      '<p class="labNote">Adaptive timing alternates unison, ripples, solos and replies. Auto spacing moves the crew between formations. Select a tile to repeat it or press + to add it to your routine.</p>'
    $('danceQuery').value = query
    $('danceQuery').oninput = (e) => {
      query = e.target.value
      const pos = e.target.selectionStart
      page = 0
      paint()
      const box = $('danceQuery')
      box.focus({ preventScroll: true })
      box.setSelectionRange(pos, pos)
    }
    for (const id of ['formation', 'mode', 'match', 'rate']) {
      $('lab-' + id).onchange = (e) => {
        s[id] = id === 'rate' ? [0.5, 1, 1.5, 2][+e.target.value] : +e.target.value
      }
    }
    for (const fx of drawer.querySelectorAll('[data-fx]')) {
      fx.onchange = () => {
        remember()
        effects[+fx.dataset.fx] = +fx.value
        persist()
        drawer.querySelector('[data-lab=undo]').disabled = false
      }
    }
    if ($('lengthBar'))
      $('lengthBar').onchange = (e) => {
        remember()
        s.counts = [4, 8, 16][+e.target.value]
        persist()
        paint()
      }
    drawer.scrollTop = scroll
    stamp = ''
    lastTick = -1
    last = -1
  }
  drawer.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lab]')
    if (!b || !live()) return
    const action = b.dataset.lab,
      i = Number(b.dataset.v)
    if (e.detail) b.blur()
    if (action === 'play') {
      $('playKind').textContent = ''
      document.querySelector('[data-id="play"]').click()
      return
    }
    if (action === 'move') {
      select(i + 1)
      return
    }
    if (action === 'prev' || action === 'next') {
      cycle(action === 'prev' ? -1 : 1)
      return
    }
    if (action === 'free') {
      edit = false
      select(0)
      return
    }
    if (action === 'random') {
      cycle(1 + Math.floor(Math.random() * (steps.length - 1)))
      return
    }
    if (action === 'tab') {
      tab = i
      page = 0
      query = ''
    }
    if (action === 'back') page = Math.max(0, page - 1)
    if (action === 'more') page = Math.min(page + 1, Math.ceil(results().length / pageSize) - 1)
    if (action === 'show' || action === 'here') {
      edit = false
      page = 0
      demo = null
      showSet(tab === 6 ? 5 : tab, action === 'show')
    }
    if (action === 'edit') edit = !edit
    if (action === 'undo') undo()
    if (action === 'arrange') {
      remember()
      s.routine = indices(tab)
      s.counts = 4
      effects = s.routine.map((_, i) => (i === s.routine.length - 1 ? 3 : i === 8 ? 2 : i === 0 ? 1 : 0))
      persist()
      select(routineID)
      notify(styles[tab] + ' copied to My routine')
      return
    }
    if (action === 'shuffle') {
      remember()
      shuffle()
      persist()
      select(routineID)
      return
    }
    if (action === 'start' || action === 'routine') {
      select(routineID)
      if (action === 'start' && paused()) {
        s.anchor = Math.max(0, ((now() - s.offset) * s.bpm) / 60)
        document.querySelector('[data-id="play"]').click()
      }
      return
    }
    if (action === 'add') {
      if (s.routine.length >= 48) {
        notify('48 moves saved. Remove one to make room.')
        return
      }
      remember()
      effects[s.routine.length] = 0
      s.routine.push(i)
      persist()
      edit = true
      notify(steps[i] + ' added to routine')
    }
    if (action === 'new') {
      remember()
      effects = []
      s.routine = [lastCue?.k ?? 0]
      persist()
      select(routineID)
      return
    }
    if (action === 'remove' && s.routine.length > 1) {
      remember()
      s.routine.splice(i, 1)
      effects.splice(i, 1)
      persist()
    }
    if (action === 'up' || action === 'down') {
      const j = action === 'up' ? i - 1 : i + 1
      remember()
      ;[effects[i], effects[j]] = [effects[j], effects[i]]
      ;[s.routine[i], s.routine[j]] = [s.routine[j], s.routine[i]]
      persist()
    }
    if (action === 'tap') {
      sync()
      return
    }
    if (action === 'mark' || action === 'clear') {
      s.offset = action === 'mark' ? now() : 0
      s.anchor = 0
      taps = []
      notify(action === 'mark' ? 'Beat 1 set at ' + s.offset.toFixed(2) + ' s' : 'Beat offset cleared')
      return
    }
    paint()
  })
  function clock(t, sec, plan, duel) {
    current = t
    if (duel) {
      demo = null
      return t
    }
    const practice = silent()
    if (practice) {
      if (demo === null) demo = sec
      t = plan.anchor + ((sec - demo) * s.bpm) / 60
    } else demo = null
    const pos = (lastCue = cue(t, plan))
    if (s.dance === routineID && !practice && !paused()) {
      const slot = Math.floor(pos.beat / plan.per)
      if (slot !== lastSlot && pos.phase < 0.85) {
        const fx = effects[pos.index] || 0
        if (fx) fire(fx)
      }
      lastSlot = slot
    } else if (s.dance !== routineID) lastSlot = null
    if (!live()) return t
    const playing = !paused()
    const value = [playing, pos.k, pos.index, s.dance, s.counts].join('|')
    if (stamp !== value) {
      stamp = value
      $('playStep').textContent = steps[pos.k]
      $('playKind').textContent =
        (practice ? 'Rehearsal' : 'Playing') +
        '  /  ' +
        (s.dance === routineID
          ? 'Step ' + (pos.index + 1) + ' of ' + s.routine.length
          : s.dance
            ? 'Repeat'
            : s.set >= 0
              ? styles[s.set === 5 ? 6 : s.set] + ' · ' + (pos.index + 1) + ' / ' + plan.list.length
              : 'Freestyle')
      drawer.querySelector('[data-lab=play]').innerHTML = icon(playing ? 'Pause' : 'Play')
      for (const tile of drawer.querySelectorAll('.tile'))
        tile.classList.toggle('chosen', +tile.dataset.step === pos.k)
      drawer
        .querySelectorAll('.editor li')
        .forEach((li, i) => li.classList.toggle('now', s.dance === routineID && i === pos.index))
    }
    if (lastTick !== Math.floor(pos.phase)) {
      lastTick = Math.floor(pos.phase)
      drawer.querySelectorAll('.beatRail i').forEach((el, i) => {
        el.className = i === lastTick ? 'lit' : i < lastTick ? 'past' : ''
      })
    }
    if (sec - last > 0.057) {
      last = sec
      for (const el of drawer.querySelectorAll('canvas'))
        figure(el, +el.closest('.tile').dataset.step, pos.beat)
    }
    return t
  }
  return {
    paint,
    clock,
    select,
    cycle,
    silent,
    browse(g) {
      query = ''
      page = 0
      tab = g === 5 ? 6 : g
      edit = false
    },
    reset() {
      lastSlot = null
      demo = null
      taps = []
      s.anchor = s.offset = 0
      s.set = -1
    },
  }
}
